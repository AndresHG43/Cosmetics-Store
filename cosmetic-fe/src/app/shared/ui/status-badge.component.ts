import { Component, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge" [class.badge-success]="kind() === 'success'" [class.badge-warning]="kind() === 'warning'" [class.badge-danger]="kind() === 'danger'" [class.badge-info]="kind() === 'info'" [class.badge-neutral]="kind() === 'neutral'" [class.badge-brand]="kind() === 'brand'">{{ text() }}</span>`,
})
export class StatusBadgeComponent {
  readonly kind = input<'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand'>('neutral');
  readonly text = input.required<string>();
}
