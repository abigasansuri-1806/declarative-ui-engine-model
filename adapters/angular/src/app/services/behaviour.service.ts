import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ConditionEvaluatorService } from './condition-evaluator.service';

// ─────────────────────────────────────────────
// behaviour.service.ts
// Angular service — evaluates behaviour rules
// from the AUT at runtime and manages field/section
// state via RxJS BehaviorSubjects.
//
// Equivalent to React's useBehaviour hook.
// Same trigger index, same rule evaluation logic,
// same action execution — just Angular idiom.
// ─────────────────────────────────────────────

export interface FieldStates {
  [fieldId: string]: 'visible' | 'hidden' | 'readonly' | 'disabled';
}

export interface SectionStates {
  [sectionId: string]: 'visible' | 'hidden';
}

@Injectable({ providedIn: 'root' })
export class BehaviourService {

  // ── State as observables ───────────────────
  private fieldStatesSubject  = new BehaviorSubject<FieldStates>({});
  private sectionStatesSubject = new BehaviorSubject<SectionStates>({});
  private maxOverridesSubject  = new BehaviorSubject<Record<string, number>>({});

  fieldStates$   = this.fieldStatesSubject.asObservable();
  sectionStates$ = this.sectionStatesSubject.asObservable();
  maxOverrides$  = this.maxOverridesSubject.asObservable();

  // ── Trigger indexes ────────────────────────
  private fieldTriggers: Record<string, any[]> = {};
  private stepTriggers:  Record<string, any[]> = {};

  constructor(private conditionEvaluator: ConditionEvaluatorService) {}

  // ── Initialise from AUT ────────────────────
  // Called by FormEngineComponent after AUT is loaded.
  // Builds trigger indexes and sets initial states.
  init(autSteps: any[], behaviourRules: any[]): void {
    this.buildTriggerIndex(behaviourRules);
    this.fieldStatesSubject.next(this.buildInitialFieldStates(autSteps));
    this.sectionStatesSubject.next(this.buildInitialSectionStates(autSteps));
  }

  // ── Build trigger index ────────────────────
  private buildTriggerIndex(rules: any[]): void {
    this.fieldTriggers = {};
    this.stepTriggers  = {};

    for (const rule of rules) {
      if (!rule.trigger) continue;

      if (rule.trigger.event === 'onStepEnter') {
        const stepId = rule.trigger.stepId;
        if (!this.stepTriggers[stepId]) this.stepTriggers[stepId] = [];
        this.stepTriggers[stepId].push(rule);
      } else if (rule.trigger.field) {
        const fieldId = rule.trigger.field;
        if (!this.fieldTriggers[fieldId]) this.fieldTriggers[fieldId] = [];
        this.fieldTriggers[fieldId].push(rule);
      }
    }
  }

  // ── Build initial states ───────────────────
  private buildInitialFieldStates(autSteps: any[]): FieldStates {
    const states: FieldStates = {};
    for (const step of autSteps)
      for (const section of step.sections)
        for (const field of section.fields)
          states[field.fieldId] = field.state || 'visible';
    return states;
  }

  private buildInitialSectionStates(autSteps: any[]): SectionStates {
    const states: SectionStates = {};
    for (const step of autSteps)
      for (const section of step.sections)
        states[section.sectionId] = section.state || 'visible';
    return states;
  }

  // ── Execute actions ────────────────────────
  private executeActions(actions: any[], formValues: Record<string, any>): {
    fieldStateUpdates:   FieldStates;
    sectionStateUpdates: SectionStates;
    valueUpdates:        Record<string, any>;
    maxUpdates:          Record<string, number>;
  } {
    const fieldStateUpdates:   FieldStates              = {};
    const sectionStateUpdates: SectionStates            = {};
    const valueUpdates:        Record<string, any>      = {};
    const maxUpdates:          Record<string, number>   = {};

    for (const action of actions) {
      const { type, target, value } = action;

      switch (type) {
        case 'show':
          target.startsWith('section_')
            ? (sectionStateUpdates[target] = 'visible')
            : (fieldStateUpdates[target]   = 'visible');
          break;

        case 'hide':
          target.startsWith('section_')
            ? (sectionStateUpdates[target] = 'hidden')
            : (fieldStateUpdates[target]   = 'hidden');
          break;

        case 'readonly':
          fieldStateUpdates[target] = 'readonly';
          break;

        case 'clear':
          valueUpdates[target] = null;
          break;

        case 'setValue':
          valueUpdates[target] = value;
          break;

        case 'setMax':
          if (value && typeof value === 'object' && value.field) {
            const base = Number(formValues[value.field]) || 0;
            maxUpdates[target] = value.multiply ? base * value.multiply : base;
          } else {
            maxUpdates[target] = value;
          }
          break;
      }
    }

    return { fieldStateUpdates, sectionStateUpdates, valueUpdates, maxUpdates };
  }

  // ── Evaluate single rule ───────────────────
  private evaluateRule(rule: any, formValues: Record<string, any>) {
    const conditionMet = rule.condition
      ? this.conditionEvaluator.evaluate(rule.condition, formValues)
      : true;

    const actions = conditionMet
      ? (rule.actions     || [])
      : (rule.elseActions || []);

    return this.executeActions(actions, formValues);
  }

  // ── onFieldChange ──────────────────────────
  // Called by FormEngineComponent on every field value change.
  // Returns value updates for FormEngine to apply.
  onFieldChange(fieldId: string, formValues: Record<string, any>): Record<string, any> {
    const triggered = this.fieldTriggers[fieldId] || [];
    if (triggered.length === 0) return {};

    const allFieldStates   = { ...this.fieldStatesSubject.getValue() };
    const allSectionStates = { ...this.sectionStatesSubject.getValue() };
    const allMaxOverrides  = { ...this.maxOverridesSubject.getValue() };
    const allValueUpdates: Record<string, any> = {};

    for (const rule of triggered) {
      const result = this.evaluateRule(rule, formValues);
      Object.assign(allFieldStates,   result.fieldStateUpdates);
      Object.assign(allSectionStates, result.sectionStateUpdates);
      Object.assign(allMaxOverrides,  result.maxUpdates);
      Object.assign(allValueUpdates,  result.valueUpdates);
    }

    this.fieldStatesSubject.next(allFieldStates);
    this.sectionStatesSubject.next(allSectionStates);
    this.maxOverridesSubject.next(allMaxOverrides);

    return allValueUpdates;
  }

  // ── onStepEnter ────────────────────────────
  // Called by FormEngineComponent on step navigation.
  onStepEnter(stepId: string, formValues: Record<string, any>): void {
    const triggered = this.stepTriggers[stepId] || [];
    if (triggered.length === 0) return;

    const allFieldStates   = { ...this.fieldStatesSubject.getValue() };
    const allSectionStates = { ...this.sectionStatesSubject.getValue() };

    for (const rule of triggered) {
      const result = this.evaluateRule(rule, formValues);
      Object.assign(allFieldStates,   result.fieldStateUpdates);
      Object.assign(allSectionStates, result.sectionStateUpdates);
    }

    this.fieldStatesSubject.next(allFieldStates);
    this.sectionStatesSubject.next(allSectionStates);
  }

  // ── Getters ────────────────────────────────
  getFieldStates():   FieldStates   { return this.fieldStatesSubject.getValue();   }
  getSectionStates(): SectionStates { return this.sectionStatesSubject.getValue(); }
  getMaxOverrides():  Record<string, number> { return this.maxOverridesSubject.getValue(); }
}
