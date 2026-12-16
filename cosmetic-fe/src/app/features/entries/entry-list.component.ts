import { StatusBadgeComponent } from '../../shared/ui/status-badge.component';
import { statusKind } from '../../shared/ui/status-labels';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { statusLabel } from '../../shared/ui/status-labels';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EntryService } from '../../core/services/entry.service';
import { AuthService } from '../../core/services/auth.service';
import { Entry, StatusEntity } from '../../core/models/api.models';

@Component({
  selector: 'app-entry-list',
  imports: [RouterLink, DatePipe, DecimalPipe, IconComponent, SkeletonComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-serif font-bold text-boutique-primary">Historial de Entradas</h2>
          <p class="text-sm text-boutique-muted">Recepción de lotes, abastecimiento y compras a proveedores</p>
        </div>
        <a routerLink="/entries/new"
           class="inline-flex items-center justify-center gap-2 px-4 py-2.5 btn btn-primary text-white text-sm font-medium rounded-lg shadow-sm transition-colors">
          <span>+</span> Registrar Entrada
        </a>
      </div>

      <div class="card overflow-hidden" [attr.aria-busy]="isLoading()">
        @if (isLoading()) {
          <app-skeleton className="mx-auto mb-3 h-6 w-40" />
          <div class="p-12 text-center text-boutique-muted">Cargando entradas...</div>
        } @else if (entries().length === 0) {
          <app-empty-state icon="package" title="No hay entradas registradas" description="Registra la primera compra o lote para iniciar el historial." actionLabel="Registrar entrada" actionLink="/entries/new" />
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm text-boutique-text">
              <thead class="bg-boutique-surface-muted border-b border-boutique-border text-xs uppercase text-boutique-muted tracking-wider font-semibold">
                <tr>
                  <th scope="col" class="py-3 px-4">Lote / ID</th>
                  <th scope="col" class="py-3 px-4">Tipo de Entrada</th>
                  <th scope="col" class="py-3 px-4">Fecha</th>
                  <th scope="col" class="py-3 px-4 text-center">Estado</th>
                  <th scope="col" class="py-3 px-4 text-right">Total</th>
                  <th scope="col" class="py-3 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-boutique-border">
                @for (entry of entries(); track entry.id) {
                  <tr class="hover:bg-boutique-surface-muted/60 transition-colors">
                    <td class="py-3.5 px-4 font-mono text-xs text-boutique-muted">
                      <a [routerLink]="['/entries', entry.id]" class="hover:text-boutique-primary hover:underline">
                        #ENT-{{ entry.id }}
                      </a>
                    </td>
                    <td class="py-3.5 px-4 font-medium">
                      @if (entry.isInitial) {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-boutique-secondary/30 text-boutique-text">
                          <app-icon name="sparkles" /> Inventario Inicial
                        </span>
                      } @else {
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-boutique-muted">
                          Abastecimiento / Lote
                        </span>
                      }
                    </td>
                    <td class="py-3.5 px-4 text-boutique-muted">
                      {{ (entry.date | date:'dd/MM/yyyy HH:mm') || (entry.dateCreated | date:'dd/MM/yyyy HH:mm') || 'Reciente' }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <app-status-badge [kind]="statusKind(entry.status)" [text]="getStatusText(entry.status)" />
                    </td>
                    <td class="py-3.5 px-4 text-right font-semibold">
                      \${{ (entry.total || 0) | number:'1.2-2' }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <div class="inline-flex items-center gap-2">
                        <a [routerLink]="['/entries', entry.id]" class="text-xs text-boutique-muted hover:text-boutique-text font-medium">
                          Detalle
                        </a>
                        @if (authService.hasPermission('entries', 'delete')) {
                          <span class="text-boutique-border">|</span>
                          <button
                            (click)="deleteEntry(entry)"
                            class="text-xs text-rose-600 hover:text-rose-800 font-medium cursor-pointer"
                          >
                            Eliminar
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          <div class="p-4 border-t border-boutique-border flex items-center justify-between bg-boutique-surface-muted text-xs text-boutique-muted">
            <div>
              Página <span class="font-bold text-boutique-text">{{ currentPage() + 1 }}</span> de
              <span class="font-bold text-boutique-text">{{ totalPages() || 1 }}</span>
              (Total: <span class="font-bold text-boutique-text">{{ totalElements() }}</span> lotes)
            </div>
            <div class="flex items-center gap-2">
              <button
                (click)="goToPage(currentPage() - 1)"
                [disabled]="isFirst()"
                class="px-3 py-1.5 rounded border border-boutique-border bg-white text-boutique-text hover:bg-boutique-bg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                &larr; Anterior
              </button>
              <button
                (click)="goToPage(currentPage() + 1)"
                [disabled]="isLast()"
                class="px-3 py-1.5 rounded border border-boutique-border bg-white text-boutique-text hover:bg-boutique-bg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Siguiente &rarr;
              </button>
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class EntryListComponent implements OnInit {
  readonly statusKind = statusKind;
  readonly statusLabel = statusLabel;
  private readonly confirmation = inject(ConfirmationService);
  private readonly toastService = inject(ToastService);
  private entryService = inject(EntryService);
  authService = inject(AuthService);

  entries = signal<Entry[]>([]);
  isLoading = signal(true);

  currentPage = signal(0);
  pageSize = signal(20);
  totalPages = signal(0);
  totalElements = signal(0);
  isFirst = signal(true);
  isLast = signal(true);

  ngOnInit(): void {
    this.loadEntries();
  }

  loadEntries(page = 0): void {
    this.isLoading.set(true);
    this.entryService.getAll({
      page,
      size: this.pageSize(),
      sort: 'id,desc'
    }).subscribe({
      next: (resp) => {
        this.isLoading.set(false);
        if (resp.success && resp.data) {
          const pageData = resp.data;
          this.entries.set(pageData.content || []);
          this.currentPage.set(pageData.page);
          this.totalPages.set(pageData.totalPages);
          this.totalElements.set(pageData.totalElements);
          this.isFirst.set(pageData.first);
          this.isLast.set(pageData.last);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  getStatusText(status: StatusEntity | string | undefined): string {
    return statusLabel(status);
  }

  getStatusBadgeClass(status: StatusEntity | string | undefined): string {
    const text = this.getStatusText(status).toUpperCase();
    if (text.includes('DONE') || text.includes('COMPLET')) {
      return 'bg-emerald-100 text-emerald-800';
    }
    if (text.includes('PENDING') || text.includes('WAIT')) {
      return 'bg-amber-100 text-amber-800';
    }
    if (text.includes('CANCEL') || text.includes('FAIL')) {
      return 'bg-rose-100 text-rose-800';
    }
    return 'bg-blue-100 text-blue-800';
  }

  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages()) {
      this.loadEntries(page);
    }
  }

  async deleteEntry(entry: Entry): Promise<void> {
    if (!entry.id) return;
    const confirmed = await this.confirmation.confirm('Confirmar', `¿Estás seguro de que deseas eliminar la entrada #ENT-${entry.id}?`);
    if (confirmed) {
      this.entryService.delete(entry.id).subscribe({
        next: (resp) => {
          if (resp.success) {
            this.toastService.success('Registro eliminado correctamente.');
            this.loadEntries(this.currentPage());
          } else {
            this.toastService.error(resp.message || 'No se pudo eliminar la entrada.');
          }
        },
        error: (err) => {
          this.toastService.error(err.error?.message || 'Error al eliminar la entrada.');
        }
      });
    }
  }
}
