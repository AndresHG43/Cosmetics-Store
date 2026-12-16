import { ConfirmationService } from '../../core/services/confirmation.service';
import { ToastService } from '../../core/services/toast.service';
import { DecimalPipe } from '@angular/common';
import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { AuthService } from '../../core/services/auth.service';
import { Product } from '../../core/models/api.models';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, DecimalPipe],
  template: `
    <div class="max-w-3xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <a routerLink="/products" class="text-sm text-boutique-muted hover:text-boutique-text">
          &larr; Volver al catálogo
        </a>
        @if (product() && (authService.hasPermission('products', 'update') || authService.hasPermission('products', 'delete'))) {
          <div class="flex items-center gap-2">
            @if (authService.hasPermission('products', 'update')) {
              <a [routerLink]="['/products/edit', product()?.id]"
                 class="px-3.5 py-1.5 bg-white border border-boutique-border text-xs font-medium text-boutique-text hover:bg-boutique-surface-muted rounded-lg transition-colors">
                Editar
              </a>
            }
            @if (authService.hasPermission('products', 'delete')) {
              <button (click)="onDelete()"
                      class="px-3.5 py-1.5 bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer">
                Eliminar
              </button>
            }
          </div>
        }
      </div>

      @if (isLoading()) {
        <div class="card p-12 text-center text-boutique-muted">
          Cargando detalle del producto...
        </div>
      } @else if (product()) {
        <div class="card overflow-hidden">
          <div class="p-6 md:p-8 border-b border-boutique-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-boutique-surface-muted">
            <div>
              <span class="text-xs font-mono text-boutique-muted">#{{ product()?.id }}</span>
              <h2 class="text-2xl font-serif font-bold text-boutique-primary mt-1">{{ product()?.name }}</h2>
            </div>
            <div class="text-right">
              <p class="text-xs text-boutique-muted uppercase font-semibold">Precio al Público</p>
              <p class="text-3xl font-serif font-bold text-boutique-text">\${{ product()?.price | number:'1.2-2' }}</p>
            </div>
          </div>

          <div class="p-6 md:p-8 space-y-6">
            <div>
              <h3 class="text-xs font-semibold uppercase tracking-wider text-boutique-muted mb-2">Descripción</h3>
              <p class="text-sm text-boutique-text leading-relaxed">
                {{ product()?.description || 'Sin descripción disponible.' }}
              </p>
            </div>

            <div class="grid grid-cols-2 gap-4 pt-4 border-t border-boutique-border">
              <div class="bg-boutique-surface-muted p-4 rounded-lg">
                <p class="text-xs text-boutique-muted uppercase font-semibold">Existencias en Bodega</p>
                <p class="text-xl font-bold text-boutique-text mt-1">{{ product()?.stock || 0 }} unidades</p>
              </div>
              <div class="bg-boutique-surface-muted p-4 rounded-lg">
                <p class="text-xs text-boutique-muted uppercase font-semibold">Estado del Producto</p>
                <p class="text-xl font-bold text-emerald-700 mt-1">Activo</p>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class ProductDetailComponent implements OnInit {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toastService = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private productService = inject(ProductService);
  authService = inject(AuthService);

  product = signal<Product | null>(null);
  isLoading = signal(true);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.productService.getById(id).subscribe({
        next: (resp) => {
          if (resp.success && resp.data) {
            const prod = resp.data;
            this.productService.getStock(id).subscribe({
              next: (stockResp) => {
                this.isLoading.set(false);
                if (stockResp.success && stockResp.data) {
                  this.product.set({ ...prod, stock: stockResp.data.stock });
                } else {
                  this.product.set(prod);
                }
              },
              error: () => {
                this.isLoading.set(false);
                this.product.set(prod);
              }
            });
          } else {
            this.isLoading.set(false);
          }
        },
        error: () => this.isLoading.set(false)
      });
    }
  }

  async onDelete(): Promise<void> {
    const prod = this.product();
    if (!prod || !prod.id) return;

    const confirmed = await this.confirmation.confirm('Confirmar', `¿Estás seguro de que deseas eliminar el producto "${prod.name}" (#${prod.id})?`);
    if (confirmed) {
      this.productService.delete(prod.id).subscribe({
        next: (resp) => {
          if (resp.success) {
            this.toastService.success('Registro eliminado correctamente.');
            this.router.navigate(['/products']);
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
