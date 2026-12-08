import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// ─────────────────────────────────────────────
// text-input.component.ts
// Renders a single-line text input.
// Equivalent to React's TextInput.jsx —
// same prop contract, Angular idiom.
//
// Inputs:
//   fieldId   — field identifier
//   value     — current value from formValues
//   props     — render hints from components.json
//   i18n      — label, placeholder, helpText
//   error     — resolved error string or null
//   state     — visible | hidden | readonly | disabled
//
// Outputs:
//   valueChange — emits (fieldId, value) on input change
//   blurred     — emits fieldId on blur
// ─────────────────────────────────────────────

@Component({
  selector: 'app-text-input',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './text-input.component.html',
})
export class TextInputComponent implements OnInit {
  @Input() fieldId!: string;
  @Input() value: any = null;
  @Input() props: any = {};
  @Input() i18n: any = {};
  @Input() error: string | null = null;
  @Input() state: string = 'visible';

  @Output() valueChange = new EventEmitter<{ fieldId: string; value: any }>();
  @Output() blurred     = new EventEmitter<string>();

  displayValue: string = '';

  ngOnInit(): void {
    this.displayValue = this.value ?? '';
  }

  get isHidden():   boolean { return this.state === 'hidden';   }
  get isReadonly(): boolean { return this.state === 'readonly'; }
  get isDisabled(): boolean { return this.state === 'disabled'; }

  onInput(event: Event): void {
    let val = (event.target as HTMLInputElement).value;
    if (this.props.transform === 'uppercase') val = val.toUpperCase();
    if (this.props.transform === 'lowercase') val = val.toLowerCase();
    this.displayValue = val;
    this.valueChange.emit({ fieldId: this.fieldId, value: val || null });
  }

  onBlur(): void {
    this.blurred.emit(this.fieldId);
  }
}
