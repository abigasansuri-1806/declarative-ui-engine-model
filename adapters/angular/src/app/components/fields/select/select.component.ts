import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-select',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './select.component.html',
})
export class SelectComponent {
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
  get options():    any[]   { return this.dataProps.options || []; }

  onChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.valueChange.emit({ fieldId: this.fieldId, value: val || null });
  }

  onBlur(): void { this.blurred.emit(this.fieldId); }
}
