import { statusLabel } from '../../shared/ui/status-labels';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EntryService } from '../../core/services/entry.service';
import { ProductService } from '../../core/services/product.service';
import { Product, StatusEntity, EntryCreateRequest } from '../../core/models/api.models';

type EntryFormDetail = { productId: string | number | null; quantity: number | null; priceEntry: number | null };

@Component({
  selector: 'app-entry-form',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <div class="max-w-4xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-serif font-bold text-boutique-primary">Nueva Entrada de Inventario</h2>
          <p class="text-sm text-boutique-muted">Registra un lote de abastecimiento o corte inicial de inventario</p>
        </div>
        <a routerLink="/entries" class="text-sm text-boutique-muted hover:text-boutique-text">
          &larr; Volver
        </a>
      </div>

      <div class="card p-6 md:p-8">
        @if (errorMessage()) {
            <div role="alert" class="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="entryForm" (ngSubmit)="onSubmit()" class="space-y-6">
          <!-- Header controls: Date, Status, isInitial -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-boutique-surface-muted rounded-xl border border-boutique-border">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-boutique-text mb-1.5" for="field-date-1">
                Fecha Operativa (Opcional)
              </label>
              <input id="field-date-1"
                type="datetime-local"
                formControlName="date"
                class="w-full px-3 py-2 rounded-lg border border-boutique-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-boutique-primary/20 focus:border-boutique-primary"
              />
              <p class="text-[11px] text-boutique-muted mt-1">Si está vacío y el estado es DONE, toma la fecha actual.</p>
            </div>

            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-boutique-text mb-1.5" for="entry-status">
                Estado de la Entrada *
              </label>
              <select id="entry-status"
                formControlName="statusId"
                class="w-full px-3 py-2 rounded-lg border border-boutique-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-boutique-primary/20 focus:border-boutique-primary"
              >
                @for (st of statuses(); track st.id) {
                  <option [value]="st.id">{{ statusLabel(st.status) }}</option>
                }
                @if (statuses().length === 0) {
                  <option [value]="2">Completada (afecta el stock)</option>
                  <option [value]="1">En progreso</option>
                }
              </select>
              <p class="text-[11px] text-boutique-muted mt-1">Solo entradas DONE suman existencias al stock.</p>
            </div>

            <div class="flex flex-col justify-center">
              <p class="text-xs font-semibold uppercase tracking-wider text-boutique-text mb-2">
                Tipo de Entrada
              </p>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  formControlName="isInitial"
                  class="w-4 h-4 text-boutique-primary rounded border-boutique-border focus:ring-boutique-primary"
                />
                <span class="text-sm font-medium text-boutique-text">¿Es Inventario Inicial?</span>
              </label>
              <p class="text-[11px] text-boutique-muted mt-1">Marca el punto de partida (baseline) del stock.</p>
            </div>
          </div>

          <!-- Line items -->
          <div>
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-sm font-semibold uppercase tracking-wider text-boutique-muted">
                Detalle de Productos Recibidos
              </h3>
              <button type="button" (click)="addItem()"
                      class="text-xs text-boutique-primary hover:underline font-semibold cursor-pointer">
                + Añadir Producto
              </button>
            </div>

            <div class="hidden sm:grid grid-cols-12 gap-3 px-3 py-1.5 text-xs uppercase font-semibold text-boutique-muted">
              <div class="col-span-6">Producto</div>
              <div class="col-span-3">Cantidad</div>
              <div class="col-span-2">Precio de Compra ($)</div>
              <div class="col-span-1 text-center">Quitar</div>
            </div>

            <div formArrayName="details" class="space-y-3">
              @for (item of details.controls; track $index; let i = $index) {
                <div [formGroupName]="i" class="p-3 bg-boutique-surface-muted rounded-lg border border-boutique-border space-y-2 sm:space-y-0 sm:grid sm:grid-cols-12 sm:gap-3 sm:items-center">
                  <div class="sm:col-span-6">
                    <label class="block sm:hidden text-xs font-semibold text-boutique-muted mb-1" [for]="'entry-product-' + i">Producto</label>
                    <select [id]="'entry-product-' + i" formControlName="productId" class="w-full px-3 py-2 rounded-lg border border-boutique-border bg-white text-sm">
                      <option value="" disabled>Selecciona un producto</option>
                      @for (p of availableProducts(); track p.id) {
                        <option [value]="p.id">{{ p.name }} (#{{ p.id }})</option>
                      }
                    </select>
                  </div>
                  <div class="sm:col-span-3">
                    <label class="block sm:hidden text-xs font-semibold text-boutique-muted mb-1" [for]="'entry-quantity-' + i">Cantidad</label>
                    <input [id]="'entry-quantity-' + i" type="number" formControlName="quantity" placeholder="Cant." min="1"
                           class="w-full px-3 py-2 rounded-lg border border-boutique-border bg-white text-sm" />
                  </div>
                  <div class="sm:col-span-2">
                    <label class="block sm:hidden text-xs font-semibold text-boutique-muted mb-1" [for]="'entry-price-' + i">Precio de Compra ($)</label>
                    <input [id]="'entry-price-' + i" type="number" step="0.01" formControlName="priceEntry" placeholder="0.00" min="0.01"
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
            <a routerLink="/entries" class="px-5 py-2.5 text-sm font-medium text-boutique-muted hover:text-boutique-text">
              Cancelar
            </a>
            <button
              type="submit"
              [disabled]="isSubmitting()"
              class="px-6 py-2.5 btn btn-primary text-white text-sm font-medium rounded-lg shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              @if (isSubmitting()) { Guardando... } @else { Confirmar e Ingresar Lote }
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class EntryFormComponent implements OnInit {
  readonly statusLabel = statusLabel;
  private readonly toastService = inject(ToastService);
  private fb = inject(FormBuilder);
  private entryService = inject(EntryService);
  private productService = inject(ProductService);
  private router = inject(Router);

  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);
  availableProducts = signal<Product[]>([]);
  statuses = signal<StatusEntity[]>([]);

  entryForm = this.fb.group({
    date: [''],
    isInitial: [false],
    statusId: [2, Validators.required], // Default to 2 (DONE)
    details: this.fb.array([])
  });

  get details(): FormArray {
    return this.entryForm.get('details') as FormArray;
  }

  ngOnInit(): void {
    this.productService.getAll({ size: 100, active: true }).subscribe(resp => {
      if (resp.success && resp.data) {
        this.availableProducts.set(resp.data.content || []);
      }
    });

    this.entryService.getStatuses().subscribe(resp => {
      if (resp.success && resp.data) {
        this.statuses.set(resp.data);
      }
    });

    this.addItem();
  }

  addItem(): void {
    this.details.push(this.fb.group({
      productId: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      priceEntry: [null, [Validators.required, Validators.min(0.01)]]
    }));
  }

  removeItem(index: number): void {
    if (this.details.length > 1) {
      this.details.removeAt(index);
    }
  }

  onSubmit(): void {
    if (this.entryForm.invalid) {
      this.entryForm.markAllAsTouched();
      this.errorMessage.set('Revisa los campos obligatorios y corrige los errores indicados.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const val = this.entryForm.value;

    let formattedDate: string | null = null;
    if (val.date) {
      formattedDate = new Date(val.date).toISOString().replace('Z', '');
    }

    const payload: EntryCreateRequest = {
      date: formattedDate || undefined,
      isInitial: !!val.isInitial,
      statusId: Number(val.statusId),
      details: (this.details.getRawValue() as EntryFormDetail[]).map(detail => ({
        productId: Number(detail.productId),
        quantity: Number(detail.quantity),
        priceEntry: Number(detail.priceEntry)
      }))
    };

    this.entryService.create(payload).subscribe({
      next: (resp) => {
        this.isSubmitting.set(false);
        if (resp.success) {
            this.toastService.success('Entrada registrada correctamente.');
            this.router.navigate(['/entries']);
        } else {
          this.errorMessage.set(resp.message || 'Error al registrar la entrada');
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.message || 'Error al conectar con el servidor.');
      }
    });
  }
}
