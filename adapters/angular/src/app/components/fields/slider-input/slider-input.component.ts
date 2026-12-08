import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-slider-input',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './slider-input.component.html',
})
export class SliderInputComponent {
  @Input() fieldId!: string;
  @Input() value: any = null;
  @Input() props: any = {};
  @Input() i18n: any  = {};
  @Input() error: string | null = null;
  @Input() state: string = 'visible';
  @Input() dataProps: any = {};

  @Output() valueChange = new EventEmitter<{ fieldId: string; value: any }>();
  @Output() blurred     = new EventEmitter<string>();

  get isHidden():   boolean { return this.state === 'hidden';   }
  get isReadonly(): boolean { return this.state === 'readonly'; }
  get min():    number { return this.dataProps.min || 0;   }
  get max():    number { return this.dataProps.max || 360; }
  get step():   number { return this.props.step    || 6;   }
  get current(): number { return this.value || this.min;  }

  formatLabel(val: number): string {
    if (!this.props.labelFormat) return String(val);
    return this.props.labelFormat.replace('{value}', val);
  }

  onChange(event: Event): void {
    const num = Number((event.target as HTMLInputElement).value);
    this.valueChange.emit({ fieldId: this.fieldId, value: num });
  }

  onBlur(): void { this.blurred.emit(this.fieldId); }
}
