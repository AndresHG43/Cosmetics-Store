import { Injectable, signal } from '@angular/core';

export interface ConfirmationRequest { title: string; message: string; confirmLabel: string; id: number; }

@Injectable({ providedIn: 'root' })
export class ConfirmationService {
  readonly request = signal<ConfirmationRequest | null>(null);
  private resolver?: (confirmed: boolean) => void;
  private nextId = 0;
  confirm(title: string, message: string, confirmLabel = 'Eliminar'): Promise<boolean> {
    if (this.resolver) this.resolve(false);
    return new Promise(resolve => {
      this.resolver = resolve;
      this.request.set({ title, message, confirmLabel, id: ++this.nextId });
    });
  }
  resolve(confirmed: boolean): void {
    const resolver = this.resolver;
    this.resolver = undefined;
    this.request.set(null);
    resolver?.(confirmed);
  }
}
