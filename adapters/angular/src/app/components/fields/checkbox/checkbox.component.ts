import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-checkbox',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './checkbox.component.html',
})
export class CheckboxComponent {
  @Input() fieldId!: string;
  @Input() value: any = false;
  @Input() props: any = {};
  @Input() i18n: any  = {};
  @Input() error: string | null = null;
  @Input() state: string = 'visible';

  @Output() valueChange = new EventEmitter<{ fieldId: string; value: any }>();
  @Output() blurred     = new EventEmitter<string>();

  get isHidden():    boolean { return this.state === 'hidden';    }
  get isReadonly():  boolean { return this.state === 'readonly';  }
  get isProminent(): boolean { return this.props.variant === 'prominent'; }

  onChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.valueChange.emit({ fieldId: this.fieldId, value: checked });
    this.blurred.emit(this.fieldId);
  }
}
