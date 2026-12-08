import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

// ─────────────────────────────────────────────
// date-picker.component.ts
// Renders a date input.
// Equivalent to React's DatePicker.jsx.
//
// Props:
//   maxDate          — upper bound ("today" or ISO string)
//   minDate          — lower bound (ISO string)
//   calendarStartDay — hint only for prototype
// ─────────────────────────────────────────────

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './date-picker.component.html',
})
export class DatePickerComponent {
  @Input() fieldId!: string;
  @Input() value: any = null;
  @Input() props: any = {};
  @Input() i18n: any  = {};
  @Input() error: string | null = null;
  @Input() state: string = 'visible';

  @Output() valueChange = new EventEmitter<{ fieldId: string; value: any }>();
  @Output() blurred     = new EventEmitter<string>();

  get isHidden():   boolean { return this.state === 'hidden';   }
  get isReadonly(): boolean { return this.state === 'readonly'; }
  get isDisabled(): boolean { return this.state === 'disabled'; }

  get maxDate(): string | null {
    if (!this.props.maxDate) return null;
    if (this.props.maxDate === 'today') return new Date().toISOString().split('T')[0];
    return this.props.maxDate;
  }

  get minDate(): string | null {
    return this.props.minDate || null;
  }

  onChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.valueChange.emit({ fieldId: this.fieldId, value: val || null });
  }

  onBlur(): void {
    this.blurred.emit(this.fieldId);
  }
}
