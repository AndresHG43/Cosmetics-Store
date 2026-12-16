import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-toast-container',
  imports: [IconComponent],
  template: `<div class="pointer-events-none fixed inset-x-4 bottom-4 z-[80] flex flex-col items-center gap-2 sm:left-auto sm:right-4 sm:items-end" style="padding-bottom: env(safe-area-inset-bottom)">@for (toast of toastService.toasts(); track toast.id) { <div class="toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-boutique-border bg-white p-4 shadow-lg" [class.border-rose-200]="toast.kind === 'error'" [class.toast-exiting]="toast.exiting" [attr.role]="toast.kind === 'error' ? 'alert' : 'status'" aria-live="polite"><span class="min-w-0 flex-1 text-sm text-boutique-text">{{ toast.message }}</span><button type="button" class="btn btn-ghost btn-icon -mr-2 -mt-2" aria-label="Cerrar aviso" (click)="toastService.dismiss(toast.id)"><app-icon name="x" [size]="18" /></button></div> }</div>`,
  styles: [`
    .toast { opacity: 1; transform: translateY(0); transition: opacity 400ms ease, transform 400ms ease; }
    .toast-exiting { opacity: 0; transform: translateY(100%); }
    @starting-style { .toast { opacity: 0; transform: translateY(100%); } }
    @media (prefers-reduced-motion: reduce) { .toast { transition: none; } }
  `],
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);
}
