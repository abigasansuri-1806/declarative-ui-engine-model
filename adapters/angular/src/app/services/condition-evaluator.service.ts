import { Injectable } from '@angular/core';

// ─────────────────────────────────────────────
// condition-evaluator.service.ts
// Angular service — evaluates structured condition
// objects from the AUT against current form values.
//
// Identical logic to React's conditionEvaluator.js —
// only difference is the @Injectable wrapper so Angular's
// DI system can inject it into other services and components.
//
// Two condition shapes (defined in metamodel.conditionOperators):
//
// Simple comparison:
//   { field: "loan_type", op: "==", value: "HOME" }
//
// Compound:
//   { operator: "AND", operands: [condition, condition, ...] }
//   { operator: "OR",  operands: [condition, condition, ...] }
// ─────────────────────────────────────────────

export interface SimpleCondition {
  field: string;
  op: '==' | '!=' | '>' | '<' | '>=' | '<=';
  value: any;
}

export interface CompoundCondition {
  operator: 'AND' | 'OR';
  operands: Condition[];
}

export type Condition = SimpleCondition | CompoundCondition;

@Injectable({ providedIn: 'root' })
export class ConditionEvaluatorService {

  // ── Comparison operators ───────────────────
  private operators: Record<string, (a: any, b: any) => boolean> = {
    '==': (a, b) => a == b,
    '!=': (a, b) => a != b,
    '>':  (a, b) => Number(a) >  Number(b),
    '<':  (a, b) => Number(a) <  Number(b),
    '>=': (a, b) => Number(a) >= Number(b),
    '<=': (a, b) => Number(a) <= Number(b),
  };

  // ── Resolve value ──────────────────────────
  // Empty string treated as null — same as React version
  private resolveValue(val: any): any {
    if (val === '' || val === undefined) return null;
    return val;
  }

  // ── Evaluate simple condition ──────────────
  private evaluateSimple(condition: SimpleCondition, formValues: Record<string, any>): boolean {
    const { field, op, value: expectedValue } = condition;
    const opFn = this.operators[op];

    if (!opFn) {
      console.warn(`[ConditionEvaluator] Unknown operator "${op}" — defaulting to false`);
      return false;
    }

    const actualValue      = this.resolveValue(formValues[field]);
    const resolvedExpected = this.resolveValue(expectedValue);

    return opFn(actualValue, resolvedExpected);
  }

  // ── Evaluate compound condition ────────────
  private evaluateCompound(condition: CompoundCondition, formValues: Record<string, any>): boolean {
    const { operator, operands } = condition;

    if (!operands || operands.length === 0) {
      console.warn('[ConditionEvaluator] Compound condition has no operands — defaulting to false');
      return false;
    }

    if (operator === 'AND') {
      return operands.every(op => this.evaluate(op, formValues));
    }

    if (operator === 'OR') {
      return operands.some(op => this.evaluate(op, formValues));
    }

    console.warn(`[ConditionEvaluator] Unknown compound operator "${operator}" — defaulting to false`);
    return false;
  }

  // ── Main evaluate function ─────────────────
  // Public entry point — dispatches to simple or compound evaluation.
  // Called by BehaviourService and ValidationService.
  evaluate(condition: Condition | null | undefined, formValues: Record<string, any>): boolean {
    if (!condition) return false;

    // Compound condition — has operator + operands
    if ('operator' in condition && 'operands' in condition) {
      return this.evaluateCompound(condition as CompoundCondition, formValues);
    }

    // Simple condition — has field + op + value
    if ('field' in condition && 'op' in condition) {
      return this.evaluateSimple(condition as SimpleCondition, formValues);
    }

    console.warn('[ConditionEvaluator] Unrecognised condition shape:', condition);
    return false;
  }
}
