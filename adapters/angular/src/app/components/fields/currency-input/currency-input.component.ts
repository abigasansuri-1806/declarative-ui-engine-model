import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-currency-input',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './currency-input.component.html',
})
export class CurrencyInputComponent implements OnInit {
  @Input() fieldId!: string;
  @Input() value: any = null;
  @Input() props: any = {};
  @Input() i18n: any  = {};
  @Input() error: string | null = null;
  @Input() state: string = 'visible';
  @Input() dataProps: any = {};
  @Input() maxOverride: number | null = null;

  @Output() valueChange = new EventEmitter<{ fieldId: string; value: any }>();
  @Output() blurred     = new EventEmitter<string>();

  displayValue: string = '';

  ngOnInit(): void {
    this.displayValue = this.value ? String(this.value) : '';
  }

  get isHidden():   boolean { return this.state === 'hidden';   }
  get isReadonly(): boolean { return this.state === 'readonly'; }
  get isDisabled(): boolean { return this.state === 'disabled'; }
  get symbol():     string  { return this.props.currencySymbol || '₹'; }
  get min():        number  { return this.dataProps.min || 0; }
  get max():        number  { return this.maxOverride || this.dataProps.max || 10000000; }
  get step():       number  { return this.props.sliderStep || 1000; }

  onInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value.replace(/[^0-9]/g, '');
    this.displayValue = raw;
    this.valueChange.emit({ fieldId: this.fieldId, value: raw ? Number(raw) : null });
  }

  onSliderChange(event: Event): void {
    const num = Number((event.target as HTMLInputElement).value);
    this.displayValue = String(num);
    this.valueChange.emit({ fieldId: this.fieldId, value: num });
  }

  onBlur(): void { this.blurred.emit(this.fieldId); }

  formatWithCommas(val: number): string {
    return val ? val.toLocaleString('en-IN') : '';
  }
}
