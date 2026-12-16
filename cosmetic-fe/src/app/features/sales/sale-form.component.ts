import { statusLabel } from '../../shared/ui/status-labels';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { SaleService } from '../../core/services/sale.service';
import { ProductService } from '../../core/services/product.service';
import { Product, StatusEntity, SaleCreateRequest } from '../../core/models/api.models';

type SaleFormDetail = { productId: string | number | null; quantity: number | null; priceSale: number | null };

@Component({
  selector: 'app-sale-form',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <div class="max-w-4xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-serif font-bold text-boutique-primary">Nueva Venta</h2>
          <p class="text-sm text-boutique-muted">Registra una orden de venta o pedido de mostrador</p>
        </div>
        <a routerLink="/sales" class="text-sm text-boutique-muted hover:text-boutique-text">
          &larr; Volver
        </a>
      </div>

      <div class="card p-6 md:p-8">
        @if (errorMessage()) {
            <div role="alert" class="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="saleForm" (ngSubmit)="onSubmit()" class="space-y-6">
          <!-- Header controls: Date, Status -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-boutique-surface-muted rounded-xl border border-boutique-border">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-boutique-text mb-1.5" for="field-date-1">
                Fecha de Venta (Opcional)
              </label>
              <input id="field-date-1"
                type="datetime-local"
                formControlName="date"
                class="w-full px-3 py-2 rounded-lg border border-boutique-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-boutique-primary/20 focus:border-boutique-primary"
              />
              <p class="text-[11px] text-boutique-muted mt-1">Si está vacío y el estado es PENDING DELIVERY o DONE, se autoasigna la fecha actual.</p>
            </div>

            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-boutique-text mb-1.5" for="sale-status">
                Estado de la Venta *
              </label>
              <select id="sale-status"
                formControlName="statusId"
                class="w-full px-3 py-2 rounded-lg border border-boutique-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-boutique-primary/20 focus:border-boutique-primary"
              >
                @for (st of statuses(); track st.id) {
                  <option [value]="st.id">{{ statusLabel(st.status) }}</option>
                }
                @if (statuses().length === 0) {
                  <option [value]="1">En progreso</option>
                  <option [value]="2">Pendiente de entrega</option>
                  <option [value]="3">Completada</option>
                }
              </select>
              <p class="text-[11px] text-boutique-muted mt-1">Define el ciclo de entrega y confirmación de la venta.</p>
            </div>
          </div>

          <!-- Items list -->
          <div>
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-sm font-semibold uppercase tracking-wider text-boutique-muted">
                Detalle de Productos a Vender
              </h3>
              <button type="button" (click)="addItem()"
                      class="text-xs text-boutique-primary hover:underline font-semibold cursor-pointer">
                + Añadir Producto
              </button>
            </div>

            <!-- Column headers for desktop -->
            <div class="hidden sm:grid grid-cols-12 gap-3 px-3 py-1.5 text-xs uppercase font-semibold text-boutique-muted">
              <div class="col-span-6">Producto</div>
              <div class="col-span-3">Cantidad</div>
              <div class="col-span-2">Precio de Venta ($)</div>
              <div class="col-span-1 text-center">Quitar</div>
            </div>

            <div formArrayName="details" class="space-y-3">
              @for (item of details.controls; track $index; let i = $index) {
                <div [formGroupName]="i" class="p-3 bg-boutique-surface-muted rounded-lg border border-boutique-border space-y-2 sm:space-y-0 sm:grid sm:grid-cols-12 sm:gap-3 sm:items-center">
                  <div class="sm:col-span-6">
                    <label class="block sm:hidden text-xs font-semibold text-boutique-muted mb-1" [for]="'sale-product-' + i">Producto</label>
                    <select [id]="'sale-product-' + i" formControlName="productId" (change)="onProductChange(i)"
                            class="w-full px-3 py-2 rounded-lg border border-boutique-border bg-white text-sm">
                      <option value="" disabled>Selecciona producto</option>
                      @for (p of availableProducts(); track p.id) {
                        <option [value]="p.id">{{ p.name }} (Stock: {{ p.stock || 0 }})</option>
                      }
                    </select>
                  </div>
                  <div class="sm:col-span-3">
                    <label class="block sm:hidden text-xs font-semibold text-boutique-muted mb-1" [for]="'sale-quantity-' + i">Cantidad</label>
                    <input [id]="'sale-quantity-' + i" type="number" formControlName="quantity" placeholder="Cant." min="1"
                           class="w-full px-3 py-2 rounded-lg border border-boutique-border bg-white text-sm" />
                  </div>
                  <div class="sm:col-span-2">
                    <label class="block sm:hidden text-xs font-semibold text-boutique-muted mb-1" [for]="'sale-price-' + i">Precio de Venta ($)</label>
                    <input [id]="'sale-price-' + i" type="number" step="0.01" formControlName="priceSale" placeholder="Precio" min="0.01"
                           class="w-full px-3 py-2 rounded-lg border border-boutique-border bg-white text-sm" />
                  </div>
                  <div class="sm:col-span-1 text-right sm:text-center">
                    <button type="button" (click)="removeItem(i)" class="text-rose-600 hover:text-rose-800 p-2 cursor-pointer font-bold" title="Eliminar fila" aria-label="Quitar producto de la fila">
                      <app-icon name="x" />
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>

          <div class="pt-4 border-t border-boutique-border flex items-center justify-end gap-3">
            <a routerLink="/sales" class="px-5 py-2.5 text-sm font-medium text-boutique-muted hover:text-boutique-text">
              Cancelar
            </a>
            <button
              type="submit"
              [disabled]="isSubmitting()"
              class="px-6 py-2.5 btn btn-primary text-white text-sm font-medium rounded-lg shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              @if (isSubmitting()) { Procesando... } @else { Registrar Venta }
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class SaleFormComponent implements OnInit {
  readonly statusLabel = statusLabel;
  private readonly toastService = inject(ToastService);
  private fb = inject(FormBuilder);
  private saleService = inject(SaleService);
  private productService = inject(ProductService);
  private router = inject(Router);

  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);
  availableProducts = signal<Product[]>([]);
  statuses = signal<StatusEntity[]>([]);

  saleForm = this.fb.group({
    date: [''],
    statusId: [1, Validators.required],
    details: this.fb.array([])
  });

  get details(): FormArray {
    return this.saleForm.get('details') as FormArray;
  }

  ngOnInit(): void {
    this.loadStatuses();
    this.loadProducts();
    this.addItem();
  }

  loadStatuses(): void {
    this.saleService.getStatuses().subscribe({
      next: (resp) => {
        if (resp.success && resp.data) {
          this.statuses.set(resp.data);
          if (resp.data.length > 0 && !this.saleForm.get('statusId')?.value) {
            this.saleForm.patchValue({ statusId: resp.data[0].id });
          }
        }
      }
    });
  }

  loadProducts(): void {
    this.productService.getAll({ size: 100, active: true }).subscribe(resp => {
      if (resp.success && resp.data) {
        const content = resp.data.content || [];
        if (content.length === 0) {
          this.availableProducts.set([]);
          return;
        }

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
            this.availableProducts.set(productsWithStock);
          },
          error: () => {
            this.availableProducts.set(content);
          }
        });
      }
    });
  }

  addItem(): void {
    this.details.push(this.fb.group({
      productId: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      priceSale: [null, [Validators.required, Validators.min(0.01)]]
    }));
  }

  removeItem(index: number): void {
    if (this.details.length > 1) {
      this.details.removeAt(index);
    }
  }

  onProductChange(index: number): void {
    const row = this.details.at(index);
    const prodId = Number(row.get('productId')?.value);
    const selected = this.availableProducts().find(p => p.id === prodId);
    if (selected) {
      row.patchValue({ priceSale: selected.price });
    }
  }

  onSubmit(): void {
    if (this.saleForm.invalid) {
      this.saleForm.markAllAsTouched();
      this.errorMessage.set('Por favor completa todos los campos requeridos correctamente.');
      return;
    }

    if (this.details.length === 0) {
      this.errorMessage.set('Debes agregar al menos un producto a la venta.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const val = this.saleForm.value;

    const payload: SaleCreateRequest = {
      date: val.date ? `${val.date}:00.000` : null,
      statusId: Number(val.statusId),
      details: (this.details.getRawValue() as SaleFormDetail[]).map(detail => ({
        productId: Number(detail.productId),
        quantity: Number(detail.quantity),
        priceSale: Number(detail.priceSale)
      }))
    };

    this.saleService.create(payload).subscribe({
      next: (resp) => {
        this.isSubmitting.set(false);
        if (resp.success) {
            this.toastService.success('Venta registrada correctamente.');
            this.router.navigate(['/sales']);
        } else {
          this.errorMessage.set(resp.message || 'No se pudo registrar la venta.');
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.message || 'Error al conectar con el servidor.');
      }
    });
  }
}
