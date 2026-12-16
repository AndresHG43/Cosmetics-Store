import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { UserService } from '../../core/services/admin.service';
import { User } from '../../core/models/api.models';

@Component({
  selector: 'app-user-list',
  imports: [RouterLink, IconComponent, SkeletonComponent, EmptyStateComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-serif font-bold text-boutique-primary">Usuarios del Sistema</h2>
          <p class="text-sm text-boutique-muted">Gestión de accesos, roles y cuentas autorizadas</p>
        </div>
        <a routerLink="/users/new"
           class="inline-flex items-center justify-center gap-2 px-4 py-2.5 btn btn-primary text-white text-sm font-medium rounded-lg shadow-sm transition-colors">
          <span>+</span> Nuevo Usuario
        </a>
      </div>

      <!-- Search Bar -->
      <div class="bg-white p-4 rounded-xl border border-boutique-border shadow-xs flex items-center gap-3">
        <div class="relative flex-1">
          <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-boutique-muted">
            <app-icon name="search" />
          </span>
          <input
            type="text"
            [value]="searchTerm()"
            (input)="onSearchInput($event)"
            aria-label="Buscar usuarios" placeholder="Buscar usuario automáticamente por correo o nombre..."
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
      </div>

      <div class="card overflow-hidden" [attr.aria-busy]="isLoading()">
        @if (isLoading()) {
          <app-skeleton className="mx-auto mb-3 h-6 w-40" />
          <div class="p-12 text-center text-boutique-muted">Cargando usuarios...</div>
        } @else if (users().length === 0) {
          <app-empty-state icon="users" title="No se encontraron usuarios" description="Ajusta los términos de búsqueda o crea una cuenta nueva." />
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm text-boutique-text">
              <thead class="bg-boutique-surface-muted border-b border-boutique-border text-xs uppercase text-boutique-muted tracking-wider font-semibold">
                <tr>
                  <th scope="col" class="py-3 px-4">ID</th>
                  <th scope="col" class="py-3 px-4">Nombre y Apellido</th>
                  <th scope="col" class="py-3 px-4">Correo Electrónico</th>
                  <th scope="col" class="py-3 px-4">Roles Asignados</th>
                  <th scope="col" class="py-3 px-4 text-center">Estado</th>
                  <th scope="col" class="py-3 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-boutique-border">
                @for (user of users(); track user.id) {
                  <tr class="hover:bg-boutique-surface-muted/60 transition-colors">
                    <td class="py-3.5 px-4 font-mono text-xs text-boutique-muted">
                      <a [routerLink]="['/users', user.id]" class="hover:text-boutique-primary hover:underline">
                        #{{ user.id }}
                      </a>
                    </td>
                    <td class="py-3.5 px-4 font-medium text-boutique-text" [title]="(user.name || '') + ' ' + (user.lastname || '')">
                      <a [routerLink]="['/users', user.id]" class="hover:text-boutique-primary hover:underline">
                        {{ user.name }} {{ user.lastname }}
                      </a>
                    </td>
                    <td class="py-3.5 px-4 text-boutique-muted" [title]="user.email">{{ user.email }}</td>
                    <td class="py-3.5 px-4">
                      <div class="flex flex-wrap gap-1">
                        @for (r of user.roles; track r.id) {
                          <span class="px-2 py-0.5 text-xs rounded bg-boutique-secondary/30 text-boutique-text font-medium">
                            {{ r.name }}
                          </span>
                        }
                      </div>
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                            [class]="user.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-800'">
                        {{ user.active ? 'Activo' : 'Inactivo' }}
                      </span>
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <div class="inline-flex items-center gap-2">
                        <a [routerLink]="['/users', user.id]" class="text-xs text-boutique-muted hover:text-boutique-text font-medium">
                          Detalle
                        </a>
                        <span class="text-boutique-border">|</span>
                        <a [routerLink]="['/users/edit', user.id]" class="text-xs text-boutique-primary hover:underline font-medium">
                          Editar
                        </a>
                        <span class="text-boutique-border">|</span>
                        <button (click)="confirmDelete(user)" class="text-xs text-rose-600 hover:text-rose-800 font-medium cursor-pointer">
                          Eliminar
                        </button>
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
              (Total: <span class="font-bold text-boutique-text">{{ totalElements() }}</span> usuarios)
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
export class UserListComponent implements OnInit, OnDestroy {
  private readonly confirmation = inject(ConfirmationService);
  private readonly toastService = inject(ToastService);
  private userService = inject(UserService);

  users = signal<User[]>([]);
  isLoading = signal(true);

  currentPage = signal(0);
  pageSize = signal(20);
  totalPages = signal(0);
  totalElements = signal(0);
  isFirst = signal(true);
  isLast = signal(true);

  searchTerm = signal('');
  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  ngOnInit(): void {
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(800),
        distinctUntilChanged()
      )
      .subscribe((term) => {
        this.searchTerm.set(term);
        this.loadUsers(0);
      });

    this.loadUsers();
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }

  onSearchInput(event: Event): void { this.onSearchChange((event.target as HTMLInputElement).value); }

  onSearchChange(term: string): void {
    this.searchTerm.set(term);
    this.searchSubject.next(term);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.searchSubject.next('');
  }

  loadUsers(page = 0): void {
    this.isLoading.set(true);
    this.userService.getAll({
      page,
      size: this.pageSize(),
      sort: 'id,desc',
      search: this.searchTerm().trim() || undefined
    }).subscribe({
      next: (resp) => {
        this.isLoading.set(false);
        if (resp.success && resp.data) {
          const pageData = resp.data;
          this.users.set(pageData.content || []);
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

  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages()) {
      this.loadUsers(page);
    }
  }

  async confirmDelete(user: User): Promise<void> {
    if (!user.id) return;
    const confirmed = await this.confirmation.confirm('Confirmar', `¿Estás seguro de que deseas eliminar al usuario ${user.email} (#${user.id})?`);
    if (confirmed) {
      this.userService.delete(user.id).subscribe({
        next: (resp) => {
          if (resp.success) {
            this.toastService.success('Registro eliminado correctamente.');
            this.loadUsers(this.currentPage());
          } else {
            this.toastService.error(resp.message || 'No se pudo eliminar el usuario.');
          }
        },
        error: (err) => {
          this.toastService.error(err.error?.message || 'Error al conectar con el servidor.');
        }
      });
    }
  }
}
