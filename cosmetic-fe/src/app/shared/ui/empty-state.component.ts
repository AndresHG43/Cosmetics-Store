import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-empty-state',
  imports: [RouterLink, IconComponent],
  template: `<section class="px-6 py-12 text-center" aria-live="polite"><app-icon [name]="icon()" [size]="32" /><h3 class="mt-3 font-semibold text-boutique-text">{{ title() }}</h3>@if (description()) { <p class="mx-auto mt-1 max-w-prose text-sm text-boutique-muted">{{ description() }}</p> }@if (actionLabel() && actionLink()) { <a class="btn btn-primary mt-5" [routerLink]="actionLink()">{{ actionLabel() }}</a> }</section>`,
})
export class EmptyStateComponent {
  readonly icon = input('box');
  readonly title = input.required<string>();
  readonly description = input('');
  readonly actionLabel = input('');
  readonly actionLink = input<string | unknown[]>('');
}
