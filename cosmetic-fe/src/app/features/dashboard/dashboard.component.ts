import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { statusLabel } from '../../shared/ui/status-labels';
import { IconComponent } from '../../shared/ui/icon.component';
import { DecimalPipe } from '@angular/common';
import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { InventoryAnalytics, TopProduct, SalesAnalytics } from '../../core/models/api.models';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DecimalPipe, IconComponent, SkeletonComponent],
  template: `
    <div class="space-y-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-3xl font-serif font-bold text-boutique-primary">Panel General & Analíticas</h2>
          <p class="text-sm text-boutique-muted mt-1">Métricas de inventario, productos más vendidos y rendimiento financiero</p>
        </div>
        <button
          (click)="reloadAll()"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-boutique-border text-xs font-medium text-boutique-text hover:bg-boutique-surface-muted rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
        >
          <app-icon name="refresh" /> Actualizar datos
        </button>
      </div>

      <!-- Quick KPI Cards from /analytics/inventory & /analytics/sales -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Total Products in catalog -->
        <div class="bg-white p-5 rounded-xl border border-boutique-border shadow-xs">
          <div class="flex items-center justify-between text-boutique-muted">
            <span class="text-xs uppercase font-semibold">Productos Registrados</span>
            <span class="text-lg"><app-icon name="sparkles" /></span>
          </div>
          <p class="text-3xl font-serif font-bold text-boutique-text mt-2">{{ totalProducts() }}</p>
          <a routerLink="/products" class="text-xs text-boutique-primary hover:underline mt-2 inline-block">Ver catálogo &rarr;</a>
        </div>

        <!-- Gross Revenue from Sales Analytics -->
        <div class="bg-white p-5 rounded-xl border border-boutique-border shadow-xs">
          <div class="flex items-center justify-between text-boutique-muted">
            <span class="text-xs uppercase font-semibold">Ingresos Brutos (Ventas)</span>
            <span class="text-lg"><app-icon name="tag" /></span>
          </div>
          <p class="text-3xl font-serif font-bold text-emerald-700 mt-2">
            \${{ (salesAnalytics()?.grossRevenue || 0) | number:'1.2-2' }}
          </p>
          <span class="text-xs text-boutique-muted mt-2 inline-block">
            Ticket Promedio: \${{ (salesAnalytics()?.averageSaleAmount || 0) | number:'1.2-2' }}
          </span>
        </div>

        <!-- Total Sales Count -->
        <div class="bg-white p-5 rounded-xl border border-boutique-border shadow-xs">
          <div class="flex items-center justify-between text-boutique-muted">
            <span class="text-xs uppercase font-semibold">Ventas Concretadas</span>
            <span class="text-lg"><app-icon name="shopping-bag" /></span>
          </div>
          <p class="text-3xl font-serif font-bold text-boutique-text mt-2">
            {{ salesAnalytics()?.totalSalesCount || 0 }}
          </p>
          <a routerLink="/sales" class="text-xs text-boutique-primary hover:underline mt-2 inline-block">Ver ventas &rarr;</a>
        </div>

        <!-- Inventory Expenditure -->
        <div class="bg-white p-5 rounded-xl border border-boutique-border shadow-xs">
          <div class="flex items-center justify-between text-boutique-muted">
            <span class="text-xs uppercase font-semibold">Gasto en Compras / Entradas</span>
            <span class="text-lg"><app-icon name="package" /></span>
          </div>
          <p class="text-3xl font-serif font-bold text-boutique-primary mt-2">
            \${{ (inventoryAnalytics()?.totalEntryExpenditure || 0) | number:'1.2-2' }}
          </p>
          <span class="text-xs text-boutique-muted mt-2 inline-block">
            Lotes procesados: {{ inventoryAnalytics()?.totalEntries || 0 }}
          </span>
        </div>
      </div>

      <!-- Sales Filter Toolbar -->
      <div class="bg-white p-5 rounded-xl border border-boutique-border shadow-xs space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 class="font-serif font-bold text-lg text-boutique-text">Filtro de Período para Analítica de Ventas</h3>
            <p class="text-xs text-boutique-muted">Consulta el ingreso bruto y ticket promedio por rango de fechas</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div>
              <label class="block text-[10px] font-semibold uppercase text-boutique-muted mb-0.5" for="analytics-start">Fecha Inicio</label>
              <input
                id="analytics-start" type="datetime-local"
                [value]="startDate()" (input)="setDate('start', $event)"
                class="px-2.5 py-1.5 text-xs bg-boutique-surface-muted border border-boutique-border rounded-lg focus:outline-none focus:ring-1 focus:ring-boutique-primary"
              />
            </div>
            <div>
              <label class="block text-[10px] font-semibold uppercase text-boutique-muted mb-0.5" for="analytics-end">Fecha Fin</label>
              <input
                id="analytics-end"
                type="datetime-local"
                [value]="endDate()" (input)="setDate('end', $event)"
                class="px-2.5 py-1.5 text-xs bg-boutique-surface-muted border border-boutique-border rounded-lg focus:outline-none focus:ring-1 focus:ring-boutique-primary"
              />
            </div>
            <button
              (click)="filterSalesAnalytics()"
              class="self-end px-3.5 py-1.5 btn btn-primary text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              Filtrar
            </button>
            <button
              (click)="resetSalesFilter()"
              class="self-end px-3.5 py-1.5 bg-boutique-surface-muted hover:bg-boutique-border text-boutique-text border border-boutique-border text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              Limpiar
            </button>
          </div>
        </div>
      </div>

      <!-- Inventory Status & Lifecycle Breakdown Cards -->
      @if (inventoryAnalytics()) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Entry Status Counts -->
          <div class="bg-white p-6 rounded-xl border border-boutique-border shadow-xs">
            <h3 class="font-serif font-bold text-base text-boutique-text mb-1">
              Desglose de Estados de Entradas
            </h3>
            <p class="text-xs text-boutique-muted mb-4">Conteo de lotes según su estado actual en el sistema</p>
            <div class="space-y-2.5">
              @for (item of getStatusEntries(inventoryAnalytics()?.entryStatusCounts); track item.status) {
                <div class="flex items-center justify-between p-3 rounded-lg bg-boutique-surface-muted border border-boutique-border/60">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold"
                        [class]="getEntryStatusBadge(item.status)">
                    {{ statusLabel(item.status) }}
                  </span>
                  <span class="font-bold text-sm text-boutique-text">{{ item.count }} lotes</span>
                </div>
              }
              @if (getStatusEntries(inventoryAnalytics()?.entryStatusCounts).length === 0) {
                <p class="text-xs text-boutique-muted italic">No hay registros de entradas.</p>
              }
            </div>
          </div>

          <!-- Sale Status Counts -->
          <div class="bg-white p-6 rounded-xl border border-boutique-border shadow-xs">
            <h3 class="font-serif font-bold text-base text-boutique-text mb-1">
              Desglose de Estados de Ventas
            </h3>
            <p class="text-xs text-boutique-muted mb-4">Conteo de transacciones por etapa de cobro o entrega</p>
            <div class="space-y-2.5">
              @for (item of getStatusEntries(inventoryAnalytics()?.saleStatusCounts); track item.status) {
                <div class="flex items-center justify-between p-3 rounded-lg bg-boutique-surface-muted border border-boutique-border/60">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold"
                        [class]="getSaleStatusBadge(item.status)">
                    {{ statusLabel(item.status) }}
                  </span>
                  <span class="font-bold text-sm text-boutique-text">{{ item.count }} ventas</span>
                </div>
              }
              @if (getStatusEntries(inventoryAnalytics()?.saleStatusCounts).length === 0) {
                <p class="text-xs text-boutique-muted italic">No hay registros de ventas.</p>
              }
            </div>
          </div>
        </div>
      }

      <!-- Top Selling Products Table -->
      <div class="card overflow-hidden">
        <div class="p-6 border-b border-boutique-border flex items-center justify-between">
          <div>
            <h3 class="font-serif font-bold text-lg text-boutique-primary">Productos Más Vendidos (Top Products)</h3>
            <p class="text-xs text-boutique-muted">Ranking de productos por unidades vendidas e ingresos generados</p>
          </div>
          <span class="text-xs bg-boutique-surface-muted border border-boutique-border px-2.5 py-1 rounded-md text-boutique-muted">
            Total: {{ topProducts().length }} artículos
          </span>
        </div>

        @if (isLoadingTopProducts()) {
          <app-skeleton className="mx-auto mb-3 h-6 w-40" />
          <div class="p-12 text-center text-boutique-muted">Cargando ranking de productos...</div>
        } @else if (topProducts().length === 0) {
          <div class="p-12 text-center text-boutique-muted">
            <p class="font-medium">No se han registrado ventas de productos todavía.</p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm text-boutique-text">
              <thead class="bg-boutique-surface-muted border-b border-boutique-border text-xs uppercase text-boutique-muted tracking-wider font-semibold">
                <tr>
                  <th scope="col" class="py-3 px-4 w-16 text-center">#</th>
                  <th scope="col" class="py-3 px-4">Producto</th>
                  <th scope="col" class="py-3 px-4 text-center">Unidades Vendidas</th>
                  <th scope="col" class="py-3 px-4 text-right">Ingresos Totales</th>
                  <th scope="col" class="py-3 px-4 text-center">Acción</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-boutique-border">
                @for (item of topProducts(); track item.productId; let idx = $index) {
                  <tr class="hover:bg-boutique-surface-muted/60 transition-colors">
                    <td class="py-3.5 px-4 text-center font-bold text-boutique-primary">
                      @if (idx === 0) { <app-icon name="sparkles" /> }
                      @else if (idx === 1) { <app-icon name="sparkles" /> }
                      @else if (idx === 2) { <app-icon name="sparkles" /> }
                      @else { #{{ idx + 1 }} }
                    </td>
                    <td class="py-3.5 px-4 font-medium text-boutique-text">
                      <a [routerLink]="['/products', item.productId]" class="hover:text-boutique-primary hover:underline">
                        {{ item.productName }}
                      </a>
                      <span class="block font-mono text-xs text-boutique-muted">ID: {{ item.productId }}</span>
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        {{ item.totalQuantitySold }} unidades
                      </span>
                    </td>
                    <td class="py-3.5 px-4 text-right font-serif font-bold text-boutique-text">
                      \${{ item.totalRevenue | number:'1.2-2' }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <a [routerLink]="['/products', item.productId]" class="text-xs text-boutique-primary hover:underline font-medium">
                        Ver Producto
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Quick Action shortcuts -->
      <div class="bg-boutique-surface-muted p-6 rounded-2xl border border-boutique-border flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 class="font-serif font-bold text-lg text-boutique-text">Acciones Rápidas</h3>
          <p class="text-xs text-boutique-muted">Operaciones frecuentes de mostrador e inventario</p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <a routerLink="/sales/new" class="px-4 py-2 btn btn-primary text-white text-sm font-medium rounded-lg shadow-sm transition-colors">
            + Cobrar Venta
          </a>
          <a routerLink="/entries/new" class="px-4 py-2 bg-white hover:bg-boutique-bg border border-boutique-border text-boutique-text text-sm font-medium rounded-lg transition-colors">
            + Ingresar Lote
          </a>
          <a routerLink="/products/new" class="px-4 py-2 bg-white hover:bg-boutique-bg border border-boutique-border text-boutique-text text-sm font-medium rounded-lg transition-colors">
            + Crear Producto
          </a>
        </div>
      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  readonly statusLabel = statusLabel;
  private productService = inject(ProductService);
  private analyticsService = inject(AnalyticsService);

  totalProducts = signal(0);
  inventoryAnalytics = signal<InventoryAnalytics | null>(null);
  salesAnalytics = signal<SalesAnalytics | null>(null);
  topProducts = signal<TopProduct[]>([]);
  isLoadingTopProducts = signal(true);

  startDate = signal('');
  endDate = signal('');

  ngOnInit(): void {
    this.reloadAll();
  }

  reloadAll(): void {
    this.loadCatalogCount();
    this.loadInventoryAnalytics();
    this.loadSalesAnalytics();
    this.loadTopProducts();
  }

  loadCatalogCount(): void {
    this.productService.getAll({ size: 1, active: true }).subscribe(resp => {
      if (resp.success && resp.data) {
        this.totalProducts.set(resp.data.totalElements);
      }
    });
  }

  loadInventoryAnalytics(): void {
    this.analyticsService.getInventory().subscribe({
      next: (resp) => {
        if (resp.success && resp.data) {
          this.inventoryAnalytics.set(resp.data);
        }
      }
    });
  }

  loadSalesAnalytics(): void {
    const sDate = this.startDate() ? `${this.startDate()}:00` : undefined;
    const eDate = this.endDate() ? `${this.endDate()}:00` : undefined;

    this.analyticsService.getSales(sDate, eDate).subscribe({
      next: (resp) => {
        if (resp.success && resp.data) {
          this.salesAnalytics.set(resp.data);
        }
      }
    });
  }

  loadTopProducts(): void {
    this.isLoadingTopProducts.set(true);
    this.analyticsService.getTopProducts({ page: 0, size: 20 }).subscribe({
      next: (resp) => {
        this.isLoadingTopProducts.set(false);
        if (resp.success && resp.data) {
          this.topProducts.set(resp.data.content || []);
        }
      },
      error: () => this.isLoadingTopProducts.set(false)
    });
  }

  setDate(field: 'start' | 'end', event: Event): void { const value = (event.target as HTMLInputElement).value; if (field === 'start') this.startDate.set(value); else this.endDate.set(value); }

  filterSalesAnalytics(): void {
    this.loadSalesAnalytics();
  }

  resetSalesFilter(): void {
    this.startDate.set('');
    this.endDate.set('');
    this.loadSalesAnalytics();
  }

  getStatusEntries(countsMap: Record<string, number> | undefined): { status: string; count: number }[] {
    if (!countsMap) return [];
    return Object.entries(countsMap).map(([status, count]) => ({ status, count }));
  }

  getEntryStatusBadge(status: string): string {
    const s = status.toUpperCase();
    if (s.includes('DONE')) return 'bg-emerald-100 text-emerald-800';
    if (s.includes('PROGRESS')) return 'bg-amber-100 text-amber-800';
    if (s.includes('CANCEL') || s.includes('DELETE')) return 'bg-rose-100 text-rose-800';
    return 'bg-blue-100 text-blue-800';
  }

  getSaleStatusBadge(status: string): string {
    const s = status.toUpperCase();
    if (s.includes('DONE')) return 'bg-emerald-100 text-emerald-800';
    if (s.includes('PENDING') || s.includes('PROGRESS')) return 'bg-amber-100 text-amber-800';
    if (s.includes('CANCEL') || s.includes('DELETE')) return 'bg-rose-100 text-rose-800';
    return 'bg-blue-100 text-blue-800';
  }
}
