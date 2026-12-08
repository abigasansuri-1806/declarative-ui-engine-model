import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ConditionEvaluatorService } from './condition-evaluator.service';

// ─────────────────────────────────────────────
// validation.service.ts
// Angular service — evaluates field constraints
// from the AUT and manages error state via RxJS
// BehaviorSubject so components can subscribe
// to error changes reactively.
//
// Equivalent to React's useValidation hook —
// same constraint evaluators, same logic.
// ─────────────────────────────────────────────

export interface FieldErrors {
  [fieldId: string]: string[] | null;
}

@Injectable({ providedIn: 'root' })
export class ValidationService {

  // ── Error state as observable ──────────────
  // Components subscribe to this to reactively
  // update when errors change
  private errorsSubject = new BehaviorSubject<FieldErrors>({});
  errors$ = this.errorsSubject.asObservable();

  // ── Constraint map ─────────────────────────
  // Built from AUT on init — fieldId → { required, constraints }
  private constraintMap: Record<string, { required: boolean; constraints: any[] }> = {};

  constructor(private conditionEvaluator: ConditionEvaluatorService) {}

  // ── Initialise from AUT ────────────────────
  // Called by FormEngineComponent after AUT is loaded
  init(autSteps: any[]): void {
    this.constraintMap = {};
    for (const step of autSteps) {
      for (const section of step.sections) {
        for (const field of section.fields) {
          this.constraintMap[field.fieldId] = {
            required:    field.required,
            constraints: field.constraints || [],
          };
        }
      }
    }
  }

  // ── Parse when string ──────────────────────
  // Converts "loan_type == HOME" → structured condition object
  private parseWhenString(when: string): any {
    if (!when || typeof when !== 'string') return null;
    for (const op of ['!=', '==', '>=', '<=', '>', '<']) {
      if (when.includes(op)) {
        const [left, right] = when.split(op).map(s => s.trim());
        return { field: left, op, value: right === 'null' ? null : right };
      }
    }
    return null;
  }

  // ── Constraint evaluators ──────────────────
  private evaluateConstraint(constraint: any, value: any, formValues: Record<string, any>): string | null {
    const v = value;

    switch (constraint.type) {

      case 'min':
        if (v === null || v === '') return null;
        return Number(v) < constraint.value ? constraint.message : null;

      case 'max':
        if (v === null || v === '') return null;
        return Number(v) > constraint.value ? constraint.message : null;

      case 'minLength':
        if (v === null || v === '') return null;
        return String(v).length < constraint.value ? constraint.message : null;

      case 'maxLength':
        if (v === null || v === '') return null;
        return String(v).length > constraint.value ? constraint.message : null;

      case 'exactLength':
        if (v === null || v === '') return null;
        return String(v).replace(/\s/g, '').length !== constraint.value ? constraint.message : null;

      case 'pattern':
        if (v === null || v === '') return null;
        return !new RegExp(constraint.value).test(String(v)) ? constraint.message : null;

      case 'mustBeTrue':
        return v !== true ? constraint.message : null;

      case 'minAge': {
        if (!v) return null;
        const dob   = new Date(v);
        const today = new Date();
        const age   = today.getFullYear() - dob.getFullYear();
        const hasBd = today.getMonth() > dob.getMonth() ||
          (today.getMonth() === dob.getMonth() && today.getDate() >= dob.getDate());
        return (hasBd ? age : age - 1) < constraint.value ? constraint.message : null;
      }

      case 'maxAge': {
        if (!v) return null;
        const dob   = new Date(v);
        const today = new Date();
        const age   = today.getFullYear() - dob.getFullYear();
        const hasBd = today.getMonth() > dob.getMonth() ||
          (today.getMonth() === dob.getMonth() && today.getDate() >= dob.getDate());
        return (hasBd ? age : age - 1) > constraint.value ? constraint.message : null;
      }

      case 'crossField': {
        if (v === null || v === '') return null;
        const { rule } = constraint;
        const right = rule.right?.field
          ? (Number(formValues[rule.right.field]) || 0) * (rule.right.multiply || 1)
          : rule.right;
        const left = Number(formValues[rule.left]) || 0;
        const ops: Record<string, (a: number, b: number) => boolean> = {
          '<=': (a, b) => a <= b, '>=': (a, b) => a >= b,
          '==': (a, b) => a === b, '!=': (a, b) => a !== b,
          '<':  (a, b) => a < b,  '>':  (a, b) => a > b,
        };
        return !(ops[rule.operator]?.(left, right)) ? constraint.message : null;
      }

      case 'notEqualTo':
        if (v === null || v === '') return null;
        return v === formValues[constraint.value] ? constraint.message : null;

      case 'requiredWhen': {
        const cond = this.parseWhenString(constraint.when);
        if (!cond || !this.conditionEvaluator.evaluate(cond, formValues)) return null;
        return (v === null || v === '' || v === undefined) ? constraint.message : null;
      }

      case 'conditional': {
        const cond = this.parseWhenString(constraint.when);
        if (!cond || !this.conditionEvaluator.evaluate(cond, formValues)) return null;
        return this.evaluateConstraint(constraint.then, v, formValues);
      }

      case 'luhn': {
        if (!v) return null;
        const digits = String(v).replace(/\D/g, '');
        let sum = 0, isEven = false;
        for (let i = digits.length - 1; i >= 0; i--) {
          let d = parseInt(digits[i], 10);
          if (isEven) { d *= 2; if (d > 9) d -= 9; }
          sum += d;
          isEven = !isEven;
        }
        return sum % 10 !== 0 ? constraint.message : null;
      }

      case 'remote':
        return null; // Deferred for prototype

      default:
        console.warn(`[ValidationService] No evaluator for constraint type "${constraint.type}"`);
        return null;
    }
  }

  // ── Validate single field ──────────────────
  // Called onBlur from field components
  validate(fieldId: string, value: any, formValues: Record<string, any>): boolean {
    const fieldDef = this.constraintMap[fieldId];
    if (!fieldDef) return true;

    const fieldErrors: string[] = [];
    const isEmpty = value === null || value === '' || value === undefined;

    // Boolean fields — false counts as not passing mustBeTrue
    const effectivelyEmpty = typeof value === 'boolean' ? value !== true : isEmpty;

    if (fieldDef.required && effectivelyEmpty) {
      fieldErrors.push(`${fieldId}.required`);
    }

    if (!isEmpty) {
      for (const constraint of fieldDef.constraints) {
        const error = this.evaluateConstraint(constraint, value, formValues);
        if (error) fieldErrors.push(error);
      }
    }

    const current = this.errorsSubject.getValue();
    this.errorsSubject.next({
      ...current,
      [fieldId]: fieldErrors.length > 0 ? fieldErrors : null,
    });

    return fieldErrors.length === 0;
  }

  // ── Validate a set of fields ───────────────
  // Called by step guards before navigation
  validateAll(fieldIds: string[], formValues: Record<string, any>): boolean {
    let allValid = true;
    const newErrors: FieldErrors = {};

    for (const fieldId of fieldIds) {
      const fieldDef = this.constraintMap[fieldId];
      if (!fieldDef) continue;

      const value    = formValues[fieldId];
      const isEmpty  = value === null || value === '' || value === undefined;
      const effectivelyEmpty = typeof value === 'boolean' ? value !== true : isEmpty;
      const fieldErrors: string[] = [];

      if (fieldDef.required && effectivelyEmpty) {
        fieldErrors.push(`${fieldId}.required`);
      }

      if (!isEmpty) {
        for (const constraint of fieldDef.constraints) {
          const error = this.evaluateConstraint(constraint, value, formValues);
          if (error) fieldErrors.push(error);
        }
      }

      if (fieldErrors.length > 0) {
        newErrors[fieldId] = fieldErrors;
        allValid = false;
      }
    }

    const current = this.errorsSubject.getValue();
    this.errorsSubject.next({ ...current, ...newErrors });
    return allValid;
  }

  // ── Get current errors ─────────────────────
  getErrors(): FieldErrors {
    return this.errorsSubject.getValue();
  }

  // ── Clear error for a field ────────────────
  clearError(fieldId: string): void {
    const current = this.errorsSubject.getValue();
    this.errorsSubject.next({ ...current, [fieldId]: null });
  }
}
