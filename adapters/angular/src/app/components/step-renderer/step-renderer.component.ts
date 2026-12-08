import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SectionRendererComponent } from '../section-renderer/section-renderer.component';

@Component({
  selector: 'app-step-renderer',
  standalone: true,
  imports: [CommonModule, SectionRendererComponent],
  templateUrl: './step-renderer.component.html',
})
export class StepRendererComponent implements OnInit {
  @Input() step!: any;
  @Input() isFirst: boolean = false;
  @Input() isLast:  boolean = false;
  @Input() formValues: Record<string, any> = {};
  @Input() fieldStates: Record<string, string> = {};
  @Input() sectionStates: Record<string, string> = {};
  @Input() errors: Record<string, string[] | null> = {};
  @Input() maxOverrides: Record<string, number> = {};
  @Input() i18nErrors:  Record<string, string> = {};
  @Input() i18nActions: Record<string, string> = {};

  @Output() valueChange = new EventEmitter<{ fieldId: string; value: any }>();
  @Output() blurred     = new EventEmitter<string>();
  @Output() next        = new EventEmitter<void>();
  @Output() back        = new EventEmitter<void>();
  @Output() submit      = new EventEmitter<void>();
  @Output() stepEnter   = new EventEmitter<string>();

  ngOnInit(): void {
    this.stepEnter.emit(this.step.stepId);
  }

  evaluateGuards(): boolean {
    for (const guard of this.step.guards || []) {
      if (guard.type === 'validationPass' || guard.type === 'conditionalValidationPass') {
        if (guard.type === 'conditionalValidationPass' && guard.when) {
          const [left, right] = guard.when.split('==').map((s: string) => s.trim());
          if (this.formValues[left] !== right) continue;
        }
        const failing = (guard.fields || []).filter((fieldId: string) => {
          if (this.fieldStates[fieldId] === 'hidden') return false;
          const val = this.formValues[fieldId];
          if (typeof val === 'boolean') return val !== true;
          return val === null || val === undefined || val === '';
        });
        if (failing.length > 0) return false;
      }
      if (guard.type === 'eligibilityCheck' && guard.rule) {
        const { field, op, value } = guard.rule;
        const actual = Number(this.formValues[field]) || 0;
        const ops: Record<string, (a: number, b: number) => boolean> = {
          '>=': (a, b) => a >= b, '>': (a, b) => a > b,
          '<=': (a, b) => a <= b, '<': (a, b) => a < b,
        };
        if (ops[op] && !ops[op](actual, value)) return false;
      }
    }
    return true;
  }

  onNext(): void {
    if (this.evaluateGuards()) this.next.emit();
  }

  onBack():   void { this.back.emit();   }
  onSubmit(): void {
    if (this.evaluateGuards()) this.submit.emit();
  }

  onValueChange(event: { fieldId: string; value: any }): void { this.valueChange.emit(event); }
  onBlurred(fieldId: string): void { this.blurred.emit(fieldId); }
}
