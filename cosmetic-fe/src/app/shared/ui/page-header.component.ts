import { Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  template: `<header class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div class="min-w-0"><h1 class="font-serif text-2xl font-bold text-boutique-primary">{{ title() }}</h1>@if (description()) { <p class="mt-1 text-sm text-boutique-muted">{{ description() }}</p> }</div><div class="flex shrink-0 items-center gap-2"><ng-content /></div></header>`,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input('');
}
