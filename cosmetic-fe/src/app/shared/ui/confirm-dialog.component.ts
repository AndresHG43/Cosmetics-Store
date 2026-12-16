import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ConfirmationService } from '../../core/services/confirmation.service';

@Component({
  selector: 'app-confirm-dialog',
  template: `<dialog #dialog class="w-[min(28rem,calc(100%-2rem))] rounded-2xl border border-boutique-border bg-white p-0 text-boutique-text shadow-xl backdrop:bg-black/40 motion-safe:transition-[opacity,transform] motion-safe:duration-150" (cancel)="onCancel($event)" (click)="onBackdropClick($event)">@if (confirmation.request(); as request) { <section class="p-6" aria-labelledby="confirm-title" aria-describedby="confirm-message"><h2 id="confirm-title" class="font-serif text-xl font-bold">{{ request.title }}</h2><p id="confirm-message" class="mt-3 break-words text-sm text-boutique-muted">{{ request.message }}</p><div class="mt-6 flex justify-end gap-3"><button #cancelButton type="button" class="btn btn-secondary" (click)="confirmation.resolve(false)">Cancelar</button><button type="button" class="btn btn-danger" (click)="confirmation.resolve(true)">{{ request.confirmLabel }}</button></div></section> }</dialog>`,
  styles: [`dialog { opacity: 0; transform: scale(.96); transition: opacity 250ms var(--ease-out), transform 250ms var(--ease-out), display 250ms allow-discrete, overlay 250ms allow-discrete; } dialog[open] { opacity: 1; transform: scale(1); } @starting-style { dialog[open] { opacity: 0; transform: scale(.96); } } dialog::backdrop { background: rgb(0 0 0 / 40%); transition: background-color 250ms var(--ease-out); } @media (prefers-reduced-motion: reduce) { dialog { transition: none; } }`],
})
export class ConfirmDialogComponent {
  protected readonly confirmation = inject(ConfirmationService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly cancelButton = viewChild<ElementRef<HTMLButtonElement>>('cancelButton');
  private previousFocus: HTMLElement | null = null;
  constructor() {
    effect(() => {
      const request = this.confirmation.request();
      const dialog = this.dialog()?.nativeElement;
      if (!dialog) return;
      if (request && !dialog.open) {
        this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        dialog.showModal();
        queueMicrotask(() => this.cancelButton()?.nativeElement.focus());
      } else if (!request && dialog.open) {
        dialog.close();
        this.previousFocus?.focus();
      }
    });
  }
  onCancel(event: Event): void { event.preventDefault(); this.confirmation.resolve(false); }
  onBackdropClick(event: MouseEvent): void { if (event.target === this.dialog()?.nativeElement) this.confirmation.resolve(false); }
}
