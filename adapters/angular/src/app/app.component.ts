import { Component } from '@angular/core';
import { FormEngineComponent } from './components/form-engine/form-engine.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormEngineComponent],
  template: '<app-form-engine />',
})
export class AppComponent {}
