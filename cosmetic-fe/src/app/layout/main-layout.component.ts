import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { IconComponent } from '../shared/ui/icon.component';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  host: { '(document:keydown.escape)': 'closeMenu()' },
  template: `
    <div class="flex h-dvh overflow-hidden bg-boutique-bg text-boutique-text">
      @if (isMenuOpen()) { <button type="button" class="fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 lg:hidden" aria-label="Cerrar menú" (click)="closeMenu()"></button> }
      <aside id="sidebar-nav" class="fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between border-r border-boutique-border bg-white shadow-lg transition-transform duration-300 ease-[var(--ease-drawer)] lg:static lg:z-auto lg:w-64 lg:translate-x-0 lg:shadow-none" [class.-translate-x-full]="!isMenuOpen()" [class.translate-x-0]="isMenuOpen()" [attr.aria-hidden]="!isDesktop() && !isMenuOpen() ? 'true' : null" [attr.inert]="!isDesktop() && !isMenuOpen() ? '' : null">
        <div>
          <div class="border-b border-boutique-border p-6"><div class="flex items-center gap-3"><span class="grid h-10 w-10 place-items-center rounded-xl bg-boutique-primary text-white"><app-icon name="sparkles" [size]="22" /></span><div><h1 class="font-serif text-xl font-bold tracking-wide text-boutique-primary">Boutique</h1><p class="text-xs text-boutique-muted">Gestión de cosméticos</p></div></div></div>
          <nav class="space-y-1 p-4" aria-label="Navegación principal" (click)="closeMenu()">
            @if (authService.isAdmin()) { <a routerLink="/dashboard" routerLinkActive="bg-boutique-primary/10 text-boutique-primary font-semibold" ariaCurrentWhenActive="page" class="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-boutique-text hover:bg-boutique-surface-muted"><app-icon name="dashboard" /> Panel general</a> }
            <a routerLink="/products" routerLinkActive="bg-boutique-primary/10 text-boutique-primary font-semibold" ariaCurrentWhenActive="page" class="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-boutique-text hover:bg-boutique-surface-muted"><app-icon name="tag" /> Catálogo de productos</a>
            <a routerLink="/entries" routerLinkActive="bg-boutique-primary/10 text-boutique-primary font-semibold" ariaCurrentWhenActive="page" class="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-boutique-text hover:bg-boutique-surface-muted"><app-icon name="package" /> Entradas y compras</a>
            <a routerLink="/sales" routerLinkActive="bg-boutique-primary/10 text-boutique-primary font-semibold" ariaCurrentWhenActive="page" class="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-boutique-text hover:bg-boutique-surface-muted"><app-icon name="shopping-bag" /> Ventas</a>
            @if (authService.isAdmin()) { <p class="px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-wider text-boutique-muted">Administración</p><a routerLink="/users" routerLinkActive="bg-boutique-primary/10 text-boutique-primary font-semibold" ariaCurrentWhenActive="page" class="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-boutique-text hover:bg-boutique-surface-muted"><app-icon name="users" /> Usuarios</a>@if (authService.isRoot()) { <a routerLink="/roles" routerLinkActive="bg-boutique-primary/10 text-boutique-primary font-semibold" ariaCurrentWhenActive="page" class="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-boutique-text hover:bg-boutique-surface-muted"><app-icon name="shield" /> Roles y permisos</a> } }
          </nav>
        </div>
        <div class="border-t border-boutique-border bg-boutique-surface-muted p-4" style="padding-bottom: max(1rem, env(safe-area-inset-bottom))"><div class="flex items-center justify-between gap-2"><div class="min-w-0"><p class="text-xs text-boutique-muted">Conectado como</p><p class="truncate text-sm font-medium" [title]="authService.currentUser()?.email || 'Usuario'">{{ authService.currentUser()?.email || 'Usuario' }}</p></div><button type="button" (click)="logout()" aria-label="Cerrar sesión" class="btn btn-ghost btn-icon"><app-icon name="log-out" /></button></div></div>
      </aside>
      <div class="flex min-w-0 flex-1 flex-col overflow-hidden" [attr.inert]="isMenuOpen() && !isDesktop() ? '' : null">
        <header class="flex h-16 shrink-0 items-center justify-between border-b border-boutique-border bg-white px-4 sm:px-6 lg:px-8" style="padding-top: env(safe-area-inset-top)"><div class="flex min-w-0 items-center gap-3"><button #menuButton type="button" class="btn btn-ghost btn-icon lg:hidden" aria-label="Abrir menú" [attr.aria-expanded]="isMenuOpen()" aria-controls="sidebar-nav" (click)="toggleMenu()"><app-icon [name]="isMenuOpen() ? 'x' : 'menu'" /></button><span class="hidden truncate text-sm text-boutique-muted md:inline">Gestión de inventario y ventas</span><span class="text-sm font-semibold text-boutique-primary md:hidden">Boutique</span></div><span role="status" class="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800"><span class="h-2 w-2 rounded-full bg-emerald-600"></span><span class="hidden sm:inline">Sistema conectado</span><span class="sm:hidden">Conectado</span></span></header>
        <a class="skip-link" href="#contenido">Saltar al contenido</a>
        <main id="contenido" tabindex="-1" class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8"><router-outlet></router-outlet></main>
      </div>
    </div>
  `,
})
export class MainLayoutComponent implements OnInit, OnDestroy {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly isMenuOpen = signal(false);
  readonly isDesktop = signal(false);
  private mediaQuery?: MediaQueryList;
  private readonly onMediaChange = (event: MediaQueryListEvent): void => this.isDesktop.set(event.matches);
  @ViewChild('menuButton') private menuButton?: ElementRef<HTMLButtonElement>;

  ngOnInit(): void {
    if (typeof window === 'undefined') return;
    this.mediaQuery = window.matchMedia('(min-width: 1024px)');
    this.isDesktop.set(this.mediaQuery.matches);
    this.mediaQuery.addEventListener('change', this.onMediaChange);
  }
  toggleMenu(): void {
    this.isMenuOpen.update(open => !open);
    if (typeof document !== 'undefined') document.body.style.overflow = this.isMenuOpen() ? 'hidden' : '';
    if (this.isMenuOpen()) queueMicrotask(() => document.querySelector<HTMLElement>('#sidebar-nav a')?.focus());
    else this.menuButton?.nativeElement.focus();
  }
  closeMenu(): void {
    if (!this.isMenuOpen()) return;
    this.isMenuOpen.set(false);
    if (typeof document !== 'undefined') document.body.style.overflow = '';
    this.menuButton?.nativeElement.focus();
  }
  logout(): void { this.authService.logout(); void this.router.navigateByUrl('/login'); }
  ngOnDestroy(): void {
    this.mediaQuery?.removeEventListener('change', this.onMediaChange);
    if (typeof document !== 'undefined') document.body.style.overflow = '';
  }
}
