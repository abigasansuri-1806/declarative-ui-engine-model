import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AUTLoaderService }       from '../../services/aut-loader.service';
import { BehaviourService }       from '../../services/behaviour.service';
import { ValidationService }      from '../../services/validation.service';
import { StepRendererComponent }  from '../step-renderer/step-renderer.component';

@Component({
  selector: 'app-form-engine',
  standalone: true,
  imports: [CommonModule, StepRendererComponent],
  templateUrl: './form-engine.component.html',
  styleUrls: ['./form-engine.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormEngineComponent implements OnInit {
  aut:              any     = null;
  i18n:             any     = null;
  loading:          boolean = true;
  error:            string | null = null;
  submitted:        boolean = false;
  formValues:       Record<string, any> = {};
  currentStepIndex: number = 0;

  get currentStep(): any   { return this.aut?.steps?.[this.currentStepIndex]; }
  get isFirst():     boolean { return this.currentStepIndex === 0; }
  get isLast():      boolean { return this.currentStepIndex === (this.aut?.steps?.length - 1); }
  get i18nErrors():  Record<string, string> { return this.i18n?.errors  || {}; }
  get i18nActions(): Record<string, string> { return this.i18n?.ui?.actions || {}; }

  constructor(
    private autLoader:  AUTLoaderService,
    private behaviour:  BehaviourService,
    private validation: ValidationService,
    private cdr:        ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.autLoader.load().subscribe({
      next: ({ aut, i18n }) => {
        this.aut  = aut;
        this.i18n = i18n;
        this.behaviour.init(aut.steps, aut.behaviourRules);
        this.validation.init(aut.steps);
        this.formValues = this.buildInitialValues(aut.steps);
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.error   = `Failed to load form: ${err.message}`;
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private buildInitialValues(steps: any[]): Record<string, any> {
    const values: Record<string, any> = {};
    for (const step of steps)
      for (const section of step.sections)
        for (const field of section.fields)
          values[field.fieldId] = field.dataType === 'boolean' ? false : null;
    return values;
  }

  onValueChange(event: { fieldId: string; value: any }): void {
    this.formValues = { ...this.formValues, [event.fieldId]: event.value };
    const valueUpdates = this.behaviour.onFieldChange(event.fieldId, this.formValues);
    if (Object.keys(valueUpdates).length > 0) {
      this.formValues = { ...this.formValues, ...valueUpdates };
    }
    this.cdr.markForCheck();
  }

  onBlurred(fieldId: string): void {
    this.validation.validate(fieldId, this.formValues[fieldId], this.formValues);
    this.cdr.markForCheck();
  }

  onNext(): void {
    if (this.currentStepIndex < this.aut.steps.length - 1) {
      this.currentStepIndex++;
      this.cdr.markForCheck();
    }
  }

  onBack(): void {
    if (this.currentStepIndex > 0) {
      this.currentStepIndex--;
      this.cdr.markForCheck();
    }
  }

  onStepEnter(stepId: string): void {
    this.behaviour.onStepEnter(stepId, this.formValues);
    this.cdr.markForCheck();
  }

  onSubmit(): void {
    if (this.aut.auditLog) {
      console.info('[AuditLog — Angular Adapter]', {
        formId:      this.aut.formId,
        submittedAt: new Date().toISOString(),
        domain:      this.aut.domain,
        values:      this.formValues,
      });
    }
    this.submitted = true;
    this.cdr.markForCheck();
  }

  onReset(): void {
    this.formValues       = this.buildInitialValues(this.aut.steps);
    this.currentStepIndex = 0;
    this.submitted        = false;
    this.cdr.markForCheck();
  }

  getFieldStates():   Record<string, string> { return this.behaviour.getFieldStates();   }
  getSectionStates(): Record<string, string> { return this.behaviour.getSectionStates(); }
  getMaxOverrides():  Record<string, number> { return this.behaviour.getMaxOverrides();  }
  getErrors():        Record<string, string[] | null> { return this.validation.getErrors(); }

  getStepClass(index: number): string {
    if (index === this.currentStepIndex) return 'step-progress__item--active';
    if (index < this.currentStepIndex)  return 'step-progress__item--completed';
    return 'step-progress__item--upcoming';
  }

  getDotLabel(index: number): string {
    return index < this.currentStepIndex ? '✓' : String(index + 1);
  }
}
