import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The root. Everything on screen is inside the layout. */
@Component({
  selector: 'app-root',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<app-layout></app-layout>',
})
export class AppComponent {}
