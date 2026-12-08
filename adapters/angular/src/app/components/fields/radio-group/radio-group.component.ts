import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-radio-group',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './radio-group.component.html',
})
export class RadioGroupComponent {
  @Input() fieldId!: string;
  @Input() value: any = null;
  @Input() props: any = {};
  @Input() i18n: any  = {};
  @Input() error: string | null = null;
  @Input() state: string = 'visible';
  @Input() dataProps: any = {};

  @Output() valueChange = new EventEmitter<{ fieldId: string; value: any }>();
  @Output() blurred     = new EventEmitter<string>();

  get isHidden():   boolean  { return this.state === 'hidden';   }
  get isReadonly(): boolean  { return this.state === 'readonly'; }
  get options():    any[]    { return this.dataProps.options || []; }
  get orientation(): string  { return this.props.orientation  || 'vertical'; }
  get displayStyle(): string { return this.props.displayStyle || 'default'; }

  select(optValue: string): void {
    if (this.isReadonly) return;
    this.valueChange.emit({ fieldId: this.fieldId, value: optValue });
    this.blurred.emit(this.fieldId);
  }
}
