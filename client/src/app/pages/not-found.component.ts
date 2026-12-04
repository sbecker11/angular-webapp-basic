import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-not-found',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="card">
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <p><a routerLink="/">Back to home</a></p>
    </section>
  `,
})
export class NotFoundComponent {}
