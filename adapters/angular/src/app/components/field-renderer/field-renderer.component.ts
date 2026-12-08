import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TextInputComponent }    from '../fields/text-input/text-input.component';
import { TextAreaComponent }     from '../fields/text-area/text-area.component';
import { DatePickerComponent }   from '../fields/date-picker/date-picker.component';
import { CurrencyInputComponent } from '../fields/currency-input/currency-input.component';
import { SliderInputComponent }  from '../fields/slider-input/slider-input.component';
import { SelectComponent }       from '../fields/select/select.component';
import { RadioGroupComponent }   from '../fields/radio-group/radio-group.component';
import { CheckboxComponent }     from '../fields/checkbox/checkbox.component';

@Component({
  selector: 'app-field-renderer',
  standalone: true,
  imports: [
    CommonModule,
    TextInputComponent,
    TextAreaComponent,
    DatePickerComponent,
    CurrencyInputComponent,
    SliderInputComponent,
    SelectComponent,
    RadioGroupComponent,
    CheckboxComponent,
  ],
  templateUrl: './field-renderer.component.html',
})
export class FieldRendererComponent {
  @Input() field!: any;
  @Input() value: any = null;
  @Input() fieldState: string = 'visible';
  @Input() errors: Record<string, string[] | null> = {};
  @Input() i18nErrors: Record<string, string> = {};
  @Input() maxOverride: number | null = null;

  @Output() valueChange = new EventEmitter<{ fieldId: string; value: any }>();
  @Output() blurred     = new EventEmitter<string>();

  get errorMessage(): string | null {
    const keys = this.errors?.[this.field?.fieldId];
    if (!keys || keys.length === 0) return null;
    return this.i18nErrors[keys[0]] || keys[0];
  }

  onValueChange(event: { fieldId: string; value: any }): void {
    this.valueChange.emit(event);
  }

  onBlurred(fieldId: string): void {
    this.blurred.emit(fieldId);
  }
}
