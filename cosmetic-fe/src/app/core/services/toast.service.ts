import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';
export interface ToastMessage { id: number; kind: ToastKind; message: string; exiting?: boolean; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<ToastMessage[]>([]);
  private nextId = 0;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private readonly exitTimers = new Map<number, ReturnType<typeof setTimeout>>();
  success(message: string): void { this.show('success', message); }
  error(message: string): void { this.show('error', message); }
  info(message: string): void { this.show('info', message); }
  dismiss(id: number): void {
    const item = this.toasts().find(toast => toast.id === id);
    if (!item || item.exiting) return;
    const timer = this.timers.get(id);
    if (timer) clearTimeout(timer);
    this.timers.delete(id);
    this.toasts.update(items => items.map(toast => toast.id === id ? { ...toast, exiting: true } : toast));
    this.exitTimers.set(id, setTimeout(() => {
      this.exitTimers.delete(id);
      this.toasts.update(items => items.filter(toast => toast.id !== id));
    }, 400));
  }
  private show(kind: ToastKind, message: string): void {
    const id = ++this.nextId;
    this.toasts.update(items => [...items, { id, kind, message }]);
    this.timers.set(id, setTimeout(() => this.dismiss(id), kind === 'error' ? 6000 : 4000));
  }
}
