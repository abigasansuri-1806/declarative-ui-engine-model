import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-text-area',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './text-area.component.html',
})
export class TextAreaComponent {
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
  get rows():       number  { return this.props.rows || 3;      }

  onChange(event: Event): void {
    const val = (event.target as HTMLTextAreaElement).value;
    this.valueChange.emit({ fieldId: this.fieldId, value: val || null });
  }

  onBlur(): void { this.blurred.emit(this.fieldId); }
}
