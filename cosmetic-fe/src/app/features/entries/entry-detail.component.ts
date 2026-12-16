import { StatusBadgeComponent } from '../../shared/ui/status-badge.component';
import { statusKind } from '../../shared/ui/status-labels';
import { statusLabel } from '../../shared/ui/status-labels';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EntryService } from '../../core/services/entry.service';
import { AuthService } from '../../core/services/auth.service';
import { Entry, StatusEntity } from '../../core/models/api.models';

@Component({
  selector: 'app-entry-detail',
  imports: [RouterLink, DatePipe, DecimalPipe, IconComponent, StatusBadgeComponent],
  template: `
    <div class="max-w-4xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <a routerLink="/entries" class="text-sm text-boutique-muted hover:text-boutique-text">
          &larr; Volver a Entradas
        </a>
        @if (entry() && authService.hasPermission('entries', 'delete')) {
          <div class="flex items-center gap-2">
            <button
              (click)="onDelete()"
              [disabled]="isDeleting()"
              class="px-3.5 py-1.5 bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              {{ isDeleting() ? 'Eliminando...' : 'Eliminar Entrada' }}
            </button>
          </div>
        }
      </div>

      @if (isLoading()) {
        <div class="card p-12 text-center text-boutique-muted">
          Cargando detalle de la entrada...
        </div>
      } @else if (entry()) {
        <div class="card overflow-hidden">
          <!-- Header -->
          <div class="p-6 md:p-8 border-b border-boutique-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-boutique-surface-muted">
            <div>
              <div class="flex items-center gap-2">
                <span class="font-mono text-xs text-boutique-muted">#ENT-{{ entry()?.id }}</span>
                @if (entry()?.isInitial) {
                  <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-boutique-secondary/30 text-boutique-text">
                    <app-icon name="sparkles" /> Inventario Inicial
                  </span>
                } @else {
                  <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-boutique-muted">
                    Abastecimiento / Lote
                  </span>
                }
              </div>
              <h2 class="text-2xl font-serif font-bold text-boutique-primary mt-1">
                Lote de Entrada #{{ entry()?.id }}
              </h2>
              <p class="text-xs text-boutique-muted mt-0.5">
                Registrado el {{ (entry()?.date || entry()?.dateCreated) | date:'dd/MM/yyyy HH:mm' }}
              </p>
            </div>

            <div class="text-right">
              <p class="text-xs text-boutique-muted uppercase font-semibold">Total de Entrada</p>
              <p class="text-3xl font-serif font-bold text-boutique-text">
                \${{ (entry()?.total || 0) | number:'1.2-2' }}
              </p>
            </div>
          </div>

          <!-- Status & Update Card -->
          <div class="p-6 border-b border-boutique-border bg-boutique-surface-muted/50">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider text-boutique-muted mb-1">Estado Actual</p>
                <app-status-badge [kind]="statusKind(entry()?.status)" [text]="getStatusText(entry()?.status)" />
              </div>

              <!-- Update Status Section -->
              @if (authService.hasPermission('entries', 'update')) {
                <div class="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label for="statusSelect" class="text-xs font-medium text-boutique-muted">Cambiar Estado:</label>
                  <div class="flex items-center gap-2">
                    <select
                      id="statusSelect"
                      [value]="selectedStatusId()" (change)="selectStatus($event)"
                      class="px-3 py-1.5 bg-white border border-boutique-border rounded-lg text-xs font-medium text-boutique-text focus:outline-none focus:ring-1 focus:ring-boutique-primary"
                    >
                      @for (st of statuses(); track st.id) {
                        <option [value]="st.id">{{ statusLabel(st.status) }}</option>
                      }
                    </select>
                    <button
                      (click)="onUpdateStatus()"
                      [disabled]="isUpdatingStatus() || selectedStatusId() === currentStatusId()"
                      class="px-3.5 py-1.5 btn btn-primary text-white text-xs font-medium rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      {{ isUpdatingStatus() ? 'Guardando...' : 'Actualizar' }}
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Details Table -->
          <div class="p-6 md:p-8 space-y-4">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-boutique-muted">
              Productos y Cantidades ({{ (entry()?.details || []).length }})
            </h3>

            <div class="overflow-x-auto border border-boutique-border rounded-lg">
              <table class="w-full text-left text-sm text-boutique-text">
                <thead class="bg-boutique-surface-muted border-b border-boutique-border text-xs uppercase text-boutique-muted tracking-wider font-semibold">
                  <tr>
                    <th scope="col" class="py-2.5 px-4">Producto</th>
                    <th scope="col" class="py-2.5 px-4 text-center">Cantidad</th>
                    <th scope="col" class="py-2.5 px-4 text-right">Precio Entrada</th>
                    <th scope="col" class="py-2.5 px-4 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-boutique-border">
                  @for (item of entry()?.details; track item.productId) {
                    <tr class="hover:bg-boutique-surface-muted/60">
                      <td class="py-3 px-4">
                        <span class="font-medium text-boutique-text">
                          {{ item.productName || 'Producto #' + item.productId }}
                        </span>
                        <span class="block text-xs font-mono text-boutique-muted">ID: {{ item.productId }}</span>
                      </td>
                      <td class="py-3 px-4 text-center font-medium">
                        {{ item.quantity }}
                      </td>
                      <td class="py-3 px-4 text-right text-boutique-muted">
                        \${{ (item.priceEntry ?? item.unitPrice ?? 0) | number:'1.2-2' }}
                      </td>
                      <td class="py-3 px-4 text-right font-semibold">
                        \${{ (item.subtotal ?? ((item.priceEntry ?? item.unitPrice ?? 0) * item.quantity)) | number:'1.2-2' }}
                      </td>
                    </tr>
                  }
                </tbody>
                <tfoot class="bg-boutique-surface-muted font-semibold border-t border-boutique-border">
                  <tr>
                    <td colspan="3" class="py-3 px-4 text-right text-xs uppercase text-boutique-muted">Total</td>
                    <td class="py-3 px-4 text-right font-serif text-base text-boutique-primary">
                      \${{ (entry()?.total || 0) | number:'1.2-2' }}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class EntryDetailComponent implements OnInit {
  readonly statusKind = statusKind;
  readonly statusLabel = statusLabel;
  private readonly confirmation = inject(ConfirmationService);
  private readonly toastService = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private entryService = inject(EntryService);
  authService = inject(AuthService);

  entry = signal<Entry | null>(null);
  statuses = signal<StatusEntity[]>([]);
  selectedStatusId = signal<number | null>(null);
  currentStatusId = signal<number | null>(null);

  isLoading = signal(true);
  isUpdatingStatus = signal(false);
  isDeleting = signal(false);

  ngOnInit(): void {
    this.loadStatuses();
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadEntry(id);
    }
  }

  loadStatuses(): void {
    this.entryService.getStatuses().subscribe({
      next: (resp) => {
        if (resp.success && resp.data) {
          this.statuses.set(resp.data);
        }
      }
    });
  }

  loadEntry(id: number): void {
    this.isLoading.set(true);
    this.entryService.getById(id).subscribe({
      next: (resp) => {
        this.isLoading.set(false);
        if (resp.success && resp.data) {
          const e = resp.data;
          this.entry.set(e);
          const stId = typeof e.status === 'object' && e.status ? e.status.id : null;
          this.selectedStatusId.set(stId);
          this.currentStatusId.set(stId);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  selectStatus(event: Event): void { const value = (event.target as HTMLSelectElement).value; this.selectedStatusId.set(value ? Number(value) : null); }

  onUpdateStatus(): void {
    const ent = this.entry();
    if (!ent || !ent.id || !this.selectedStatusId()) return;

    this.isUpdatingStatus.set(true);
    this.entryService.updateStatus(ent.id, { statusId: Number(this.selectedStatusId()) }).subscribe({
      next: (resp) => {
        this.isUpdatingStatus.set(false);
        if (resp.success && resp.data) {
          this.entry.set(resp.data);
          const stId = typeof resp.data.status === 'object' && resp.data.status ? resp.data.status.id : null;
          this.selectedStatusId.set(stId);
          this.currentStatusId.set(stId);
          this.toastService.success('Estado de la entrada actualizado correctamente.');
        }
      },
      error: (err) => {
        this.isUpdatingStatus.set(false);
        this.toastService.error(err.error?.message || 'Error al actualizar el estado de la entrada.');
      }
    });
  }

  async onDelete(): Promise<void> {
    const ent = this.entry();
    if (!ent || !ent.id) return;

    const confirmed = await this.confirmation.confirm('Confirmar', `¿Estás seguro de que deseas eliminar la entrada #ENT-${ent.id}?`);
    if (confirmed) {
      this.isDeleting.set(true);
      this.entryService.delete(ent.id).subscribe({
        next: (resp) => {
          this.isDeleting.set(false);
          if (resp.success) {
            this.toastService.success('Registro eliminado correctamente.');
            this.router.navigate(['/entries']);
          } else {
            this.toastService.error(resp.message || 'No se pudo eliminar la entrada.');
          }
        },
        error: (err) => {
          this.isDeleting.set(false);
          this.toastService.error(err.error?.message || 'Error al eliminar la entrada.');
        }
      });
    }
  }

  getStatusText(status: StatusEntity | string | undefined): string {
    return statusLabel(status);
  }

  getStatusBadgeClass(status: StatusEntity | string | undefined): string {
    const text = this.getStatusText(status).toUpperCase();
    if (text.includes('DONE') || text.includes('COMPLET')) {
      return 'bg-emerald-100 text-emerald-800';
    }
    if (text.includes('PENDING') || text.includes('WAIT') || text.includes('PROGRESS')) {
      return 'bg-amber-100 text-amber-800';
    }
    if (text.includes('CANCEL') || text.includes('FAIL') || text.includes('DELETE')) {
      return 'bg-rose-100 text-rose-800';
    }
    return 'bg-blue-100 text-blue-800';
  }
}
