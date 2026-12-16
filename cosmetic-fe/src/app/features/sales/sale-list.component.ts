import { StatusBadgeComponent } from '../../shared/ui/status-badge.component';
import { statusKind } from '../../shared/ui/status-labels';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { statusLabel } from '../../shared/ui/status-labels';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { ToastService } from '../../core/services/toast.service';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SaleService } from '../../core/services/sale.service';
import { AuthService } from '../../core/services/auth.service';
import { Sale, StatusEntity } from '../../core/models/api.models';

@Component({
  selector: 'app-sale-list',
  imports: [RouterLink, DatePipe, DecimalPipe, SkeletonComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-serif font-bold text-boutique-primary">Registro de Ventas</h2>
          <p class="text-sm text-boutique-muted">Transacciones de mostrador, tickets y facturación</p>
        </div>
        <a routerLink="/sales/new"
           class="inline-flex items-center justify-center gap-2 px-4 py-2.5 btn btn-primary text-white text-sm font-medium rounded-lg shadow-sm transition-colors">
          <span>+</span> Nueva Venta
        </a>
      </div>

      <div class="card overflow-hidden" [attr.aria-busy]="isLoading()">
        @if (isLoading()) {
          <app-skeleton className="mx-auto mb-3 h-6 w-40" />
          <div class="p-12 text-center text-boutique-muted">Cargando ventas...</div>
        } @else if (sales().length === 0) {
          <app-empty-state icon="shopping-bag" title="No hay ventas registradas" description="Registra una venta para empezar a ver el historial." actionLabel="Registrar venta" actionLink="/sales/new" />
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm text-boutique-text">
              <thead class="bg-boutique-surface-muted border-b border-boutique-border text-xs uppercase text-boutique-muted tracking-wider font-semibold">
                <tr>
                  <th scope="col" class="py-3 px-4">Factura / ID</th>
                  <th scope="col" class="py-3 px-4">Fecha</th>
                  <th scope="col" class="py-3 px-4 text-center">Estado</th>
                  <th scope="col" class="py-3 px-4 text-right">Total Facturado</th>
                  <th scope="col" class="py-3 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-boutique-border">
                @for (sale of sales(); track sale.id) {
                  <tr class="hover:bg-boutique-surface-muted/60 transition-colors">
                    <td class="py-3.5 px-4 font-mono text-xs text-boutique-muted">
                      <a [routerLink]="['/sales', sale.id]" class="hover:text-boutique-primary hover:underline">
                        #FAC-{{ sale.id }}
                      </a>
                    </td>
                    <td class="py-3.5 px-4 text-boutique-muted">
                      {{ (sale.date | date:'dd/MM/yyyy HH:mm') || (sale.dateCreated | date:'dd/MM/yyyy HH:mm') || 'Reciente' }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <app-status-badge [kind]="statusKind(sale.status)" [text]="getStatusText(sale.status)" />
                    </td>
                    <td class="py-3.5 px-4 text-right font-semibold">
                      \${{ (sale.total || 0) | number:'1.2-2' }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <div class="inline-flex items-center gap-2">
                        <a [routerLink]="['/sales', sale.id]" class="text-xs text-boutique-muted hover:text-boutique-text font-medium">
                          Detalle
                        </a>
                        @if (authService.hasPermission('sales', 'delete')) {
                          <span class="text-boutique-border">|</span>
                          <button
                            (click)="deleteSale(sale)"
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
              (Total: <span class="font-bold text-boutique-text">{{ totalElements() }}</span> facturas)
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
export class SaleListComponent implements OnInit {
  readonly statusKind = statusKind;
  readonly statusLabel = statusLabel;
  private readonly confirmation = inject(ConfirmationService);
  private readonly toastService = inject(ToastService);
  private saleService = inject(SaleService);
  authService = inject(AuthService);

  sales = signal<Sale[]>([]);
  isLoading = signal(true);

  currentPage = signal(0);
  pageSize = signal(20);
  totalPages = signal(0);
  totalElements = signal(0);
  isFirst = signal(true);
  isLast = signal(true);

  ngOnInit(): void {
    this.loadSales();
  }

  loadSales(page = 0): void {
    this.isLoading.set(true);
    this.saleService.getAll({
      page,
      size: this.pageSize(),
      sort: 'id,desc'
    }).subscribe({
      next: (resp) => {
        this.isLoading.set(false);
        if (resp.success && resp.data) {
          const pageData = resp.data;
          this.sales.set(pageData.content || []);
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
    if (text.includes('DELIVERED') || text.includes('DONE') || text.includes('COMPLET')) {
      return 'bg-emerald-100 text-emerald-800';
    }
    if (text.includes('PENDING') || text.includes('PROGRESS')) {
      return 'bg-amber-100 text-amber-800';
    }
    if (text.includes('CANCEL') || text.includes('FAIL')) {
      return 'bg-rose-100 text-rose-800';
    }
    return 'bg-blue-100 text-blue-800';
  }

  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages()) {
      this.loadSales(page);
    }
  }

  async deleteSale(sale: Sale): Promise<void> {
    if (!sale.id) return;
    const confirmed = await this.confirmation.confirm('Confirmar', `¿Estás seguro de que deseas eliminar la venta #FAC-${sale.id}?`);
    if (confirmed) {
      this.saleService.delete(sale.id).subscribe({
        next: (resp) => {
          if (resp.success) {
            this.toastService.success('Registro eliminado correctamente.');
            this.loadSales(this.currentPage());
          } else {
            this.toastService.error(resp.message || 'No se pudo eliminar la venta.');
          }
        },
        error: (err) => {
          this.toastService.error(err.error?.message || 'Error al eliminar la venta.');
        }
      });
    }
  }
}
