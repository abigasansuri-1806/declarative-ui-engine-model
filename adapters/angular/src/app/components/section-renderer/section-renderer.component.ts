import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FieldRendererComponent } from '../field-renderer/field-renderer.component';

@Component({
  selector: 'app-section-renderer',
  standalone: true,
  imports: [CommonModule, FieldRendererComponent],
  templateUrl: './section-renderer.component.html',
})
export class SectionRendererComponent {
  @Input() section!: any;
  @Input() sectionState: string = 'visible';
  @Input() formValues: Record<string, any> = {};
  @Input() fieldStates: Record<string, string> = {};
  @Input() errors: Record<string, string[] | null> = {};
  @Input() maxOverrides: Record<string, number> = {};
  @Input() i18nErrors: Record<string, string> = {};

  @Output() valueChange = new EventEmitter<{ fieldId: string; value: any }>();
  @Output() blurred     = new EventEmitter<string>();

  collapsed = false;

  get isHidden(): boolean { return this.sectionState === 'hidden'; }

  get visibleFields(): any[] {
    return (this.section?.fields || []).filter(
      (f: any) => this.fieldStates[f.fieldId] !== 'hidden'
    );
  }

  toggleCollapse(): void { this.collapsed = !this.collapsed; }

  onValueChange(event: { fieldId: string; value: any }): void {
    this.valueChange.emit(event);
  }

  onBlurred(fieldId: string): void {
    this.blurred.emit(fieldId);
  }
}
