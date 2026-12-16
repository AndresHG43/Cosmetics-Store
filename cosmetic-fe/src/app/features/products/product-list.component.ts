import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { DecimalPipe } from '@angular/common';
import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of, Subject, Subscription } from 'rxjs';
import { catchError, map, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ProductService } from '../../core/services/product.service';
import { AuthService } from '../../core/services/auth.service';
import { Product } from '../../core/models/api.models';

@Component({
  selector: 'app-product-list',
  imports: [RouterLink, DecimalPipe, IconComponent, SkeletonComponent, PageHeaderComponent],
  template: `
    <div class="space-y-6">
      <!-- Header with Action -->
      <app-page-header title="Catálogo de Productos" description="Inventario, precios y existencias disponibles">
        @if (authService.hasPermission('products', 'create')) {
          <a routerLink="/products/new"
            class="inline-flex items-center justify-center gap-2 px-4 py-2.5 btn btn-primary text-white text-sm font-medium rounded-lg shadow-sm transition-colors">
            <span>+</span> Nuevo Producto
          </a>
        }
      </app-page-header>

      <!-- Search and Filter Bar -->
      <div class="bg-white p-4 rounded-xl border border-boutique-border shadow-xs flex flex-col sm:flex-row items-center gap-4">
        <div class="relative flex-1 w-full">
          <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-boutique-muted">
            <app-icon name="search" />
          </span>
          <input
            type="text"
            [value]="searchTerm()"
            (input)="onSearchInput($event)"
            aria-label="Buscar productos" placeholder="Buscar productos en tiempo real por nombre o descripción..."
            class="w-full pl-9 pr-9 py-2 bg-boutique-surface-muted border border-boutique-border rounded-lg text-sm text-boutique-text focus:bg-white focus:outline-none focus:ring-2 focus:ring-boutique-primary/20 focus:border-boutique-primary"
          />
          @if (searchTerm()) {
            <button
              (click)="clearSearch()"
              title="Borrar búsqueda" aria-label="Limpiar búsqueda"
              class="absolute inset-y-0 right-0 pr-3 flex items-center text-boutique-muted hover:text-boutique-text cursor-pointer"
            >
              <app-icon name="x" />
            </button>
          }
        </div>
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <select
            aria-label="Filtrar productos por estado"
            [value]="activeFilter()"
            (change)="onFilterSelect($event)"
            class="px-3 py-2 bg-boutique-surface-muted border border-boutique-border rounded-lg text-sm text-boutique-text focus:bg-white focus:outline-none"
          >
            <option value="true">Solo Activos</option>
            <option value="false">Inactivos</option>
          </select>
        </div>
      </div>

      <!-- Products Table -->
      <div class="card overflow-hidden" [attr.aria-busy]="isLoading()">
        @if (isLoading()) {
          <app-skeleton className="mx-auto mb-3 h-6 w-40" />
          <div class="p-12 text-center text-boutique-muted flex flex-col items-center justify-center">
            <span class="w-8 h-8 border-3 border-boutique-primary border-t-transparent rounded-full animate-spin mb-3"></span>
            <p>Consultando catálogo...</p>
          </div>
        } @else if (products().length === 0) {
          <div class="p-12 text-center text-boutique-muted">
            <span class="text-4xl block mb-2"><app-icon name="sparkles" /></span>
            <p class="font-medium">No se encontraron productos en esta página o búsqueda.</p>
            @if (searchTerm()) {
              <button (click)="clearSearch()" class="text-sm text-boutique-primary hover:underline mt-2 inline-block cursor-pointer">
                Limpiar búsqueda
              </button>
            }
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm text-boutique-text">
              <thead class="bg-boutique-surface-muted border-b border-boutique-border text-xs uppercase text-boutique-muted tracking-wider font-semibold">
                <tr>
                  <th scope="col" class="py-3 px-4">ID</th>
                  <th scope="col" class="py-3 px-4">Producto</th>
                  <th scope="col" class="py-3 px-4">Descripción</th>
                  <th scope="col" class="py-3 px-4 text-right">Precio</th>
                  <th scope="col" class="py-3 px-4 text-center">Stock</th>
                  <th scope="col" class="py-3 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-boutique-border">
                @for (product of products(); track product.id) {
                  <tr class="hover:bg-boutique-surface-muted/60 transition-colors">
                    <td class="py-3.5 px-4 font-mono text-xs text-boutique-muted">
                      #{{ product.id }}
                    </td>
                    <td class="py-3.5 px-4 font-medium text-boutique-text">
                      <a [routerLink]="['/products', product.id]" class="hover:text-boutique-primary hover:underline">
                        {{ product.name }}
                      </a>
                    </td>
                    <td class="py-3.5 px-4 text-boutique-muted max-w-xs truncate" [title]="product.description || ''">
                      {{ product.description || '—' }}
                    </td>
                    <td class="py-3.5 px-4 text-right font-semibold">
                      \${{ product.price | number:'1.2-2' }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                            [class]="{
                              'bg-emerald-100 text-emerald-800': (product.stock || 0) > 10,
                              'bg-amber-100 text-amber-800': (product.stock || 0) > 0 && (product.stock || 0) <= 10,
                              'bg-rose-100 text-rose-800': (product.stock || 0) === 0
                            }">
                        {{ product.stock || 0 }} uds
                      </span>
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <div class="inline-flex items-center gap-2">
                        <a [routerLink]="['/products', product.id]" class="text-xs text-boutique-muted hover:text-boutique-text font-medium">
                          Detalle
                        </a>
                        @if (authService.hasPermission('products', 'update')) {
                          <span class="text-boutique-border">|</span>
                          <a [routerLink]="['/products/edit', product.id]" class="text-xs text-boutique-primary hover:underline font-medium">
                            Editar
                          </a>
                        }
                        @if (authService.hasPermission('products', 'delete')) {
                          <span class="text-boutique-border">|</span>
                          <button (click)="confirmDelete(product)" class="text-xs text-rose-600 hover:text-rose-800 font-medium cursor-pointer">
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

          <!-- Pagination Controls -->
          <div class="p-4 border-t border-boutique-border flex items-center justify-between bg-boutique-surface-muted text-xs text-boutique-muted">
            <div>
              Mostrando página <span class="font-bold text-boutique-text">{{ currentPage() + 1 }}</span> de
              <span class="font-bold text-boutique-text">{{ totalPages() || 1 }}</span>
              (Total: <span class="font-bold text-boutique-text">{{ totalElements() }}</span> productos)
            </div>
            <div class="flex items-center gap-2">
              <button
                (click)="goToPage(currentPage() - 1)"
                [disabled]="isFirst()"
                class="px-3 py-1.5 rounded border border-boutique-border bg-white text-boutique-text hover:bg-boutique-bg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium"
              >
                &larr; Anterior
              </button>
              <button
                (click)="goToPage(currentPage() + 1)"
                [disabled]="isLast()"
                class="px-3 py-1.5 rounded border border-boutique-border bg-white text-boutique-text hover:bg-boutique-bg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium"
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
export class ProductListComponent implements OnInit, OnDestroy {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toastService = inject(ToastService);
  private productService = inject(ProductService);
  authService = inject(AuthService);

  products = signal<Product[]>([]);
  isLoading = signal(true);

  currentPage = signal(0);
  pageSize = signal(20);
  totalPages = signal(0);
  totalElements = signal(0);
  isFirst = signal(true);
  isLast = signal(true);

  searchTerm = signal('');
  activeFilter = signal('true');

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  ngOnInit(): void {
    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(800),
      distinctUntilChanged()
    ).subscribe(term => {
      this.searchTerm.set(term);
      this.loadProducts(0);
    });

    this.loadProducts();
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }

  onSearchInput(event: Event): void { this.onSearchChange((event.target as HTMLInputElement).value); }

  onSearchChange(term: string): void {
    this.searchTerm.set(term);
    this.searchSubject.next(term);
  }

  onFilterSelect(event: Event): void { this.activeFilter.set((event.target as HTMLSelectElement).value); this.onFilterChange(); }

  onFilterChange(): void {
    this.loadProducts(0);
  }

  loadProducts(page = 0): void {
    this.isLoading.set(true);
    this.productService.getAll({
      page,
      size: this.pageSize(),
      sort: 'id,desc',
      search: this.searchTerm() || undefined,
      active: this.activeFilter() !== '' ? this.activeFilter() : undefined
    }).subscribe({
      next: (resp) => {
        if (resp.success && resp.data) {
          const pageData = resp.data;
          const content = pageData.content || [];
          this.currentPage.set(pageData.page);
          this.totalPages.set(pageData.totalPages);
          this.totalElements.set(pageData.totalElements);
          this.isFirst.set(pageData.first);
          this.isLast.set(pageData.last);

          if (content.length === 0) {
            this.products.set([]);
            this.isLoading.set(false);
            return;
          }

          // Fetch real stock for each product on the current page in parallel
          const stockObservables = content.map(p =>
            p.id
              ? this.productService.getStock(p.id).pipe(
                  map(stockResp => ({
                    ...p,
                    stock: stockResp.success && stockResp.data ? stockResp.data.stock : 0
                  })),
                  catchError(() => of({ ...p, stock: 0 }))
                )
              : of({ ...p, stock: 0 })
          );

          forkJoin(stockObservables).subscribe({
            next: (productsWithStock) => {
              this.products.set(productsWithStock);
              this.isLoading.set(false);
            },
            error: () => {
              this.products.set(content);
              this.isLoading.set(false);
            }
          });
        } else {
          this.products.set([]);
          this.isLoading.set(false);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.searchSubject.next('');
  }

  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages()) {
      this.loadProducts(page);
    }
  }

  async confirmDelete(product: Product): Promise<void> {
    if (!product.id) return;
    const confirmed = await this.confirmation.confirm('Confirmar', `¿Estás seguro de que deseas eliminar el producto "${product.name}" (#${product.id})?`);
    if (confirmed) {
      this.productService.delete(product.id).subscribe({
        next: (resp) => {
          if (resp.success) {
            this.toastService.success('Registro eliminado correctamente.');
            this.loadProducts(this.currentPage());
          } else {
            this.toastService.error(resp.message || 'No se pudo eliminar el producto.');
          }
        },
        error: (err) => {
          this.toastService.error(err.error?.message || 'Error al conectar con el servidor.');
        }
      });
    }
  }
}
