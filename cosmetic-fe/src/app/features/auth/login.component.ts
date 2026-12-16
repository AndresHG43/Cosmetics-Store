import { IconComponent } from '../../shared/ui/icon.component';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, IconComponent],
  template: `
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-boutique-primary/5 border border-boutique-border p-8 md:p-10 text-center">
      <!-- Boutique Logo / Header -->
      <div class="mb-6">
        <span class="text-4xl text-boutique-primary"><app-icon name="sparkles" /></span>
        <h1 class="text-3xl font-serif text-boutique-primary mt-2 tracking-wide">Boutique</h1>
        <p class="text-sm text-boutique-muted mt-1">Gestión de Cosméticos & Inventario</p>
      </div>

      @if (errorMessage()) {
        <div class="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm text-left flex items-start gap-2">
          <span><app-icon name="alert-triangle" /></span>
          <span>{{ errorMessage() }}</span>
        </div>
      }

      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="text-left space-y-4">
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-boutique-text mb-1.5" for="field-email-1">
            Correo Electrónico
          </label>
          <input id="field-email-1"
            type="email" autocomplete="email"
            formControlName="email"
            placeholder="user@cosmetic.com"
            class="w-full px-4 py-2.5 rounded-lg border border-boutique-border bg-boutique-surface-muted text-boutique-text placeholder-boutique-placeholder focus:bg-white focus:outline-none focus:ring-2 focus:ring-boutique-primary/20 focus:border-boutique-primary transition-all text-sm"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-boutique-text mb-1.5" for="field-password-2">
            Contraseña
          </label>
          <input id="field-password-2"
            type="password" autocomplete="current-password"
            formControlName="password"
            placeholder="••••••••"
            class="w-full px-4 py-2.5 rounded-lg border border-boutique-border bg-boutique-surface-muted text-boutique-text placeholder-boutique-placeholder focus:bg-white focus:outline-none focus:ring-2 focus:ring-boutique-primary/20 focus:border-boutique-primary transition-all text-sm"
          />
        </div>

        <button
          type="submit"
          [disabled]="isLoading()"
          class="w-full mt-6 py-3 px-4 btn btn-primary text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
        >
          @if (isLoading()) {
            <span class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            <span>Verificando...</span>
          } @else {
            <span>Iniciar Sesión</span>
          }
        </button>
      </form>

      <div class="mt-8 pt-6 border-t border-boutique-border text-xs text-boutique-muted">
        CRM Boutique &bull; Conexión Segura con Spring Boot API
      </div>
    </div>
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(4)]]
  });

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.errorMessage.set('Revisa el correo y la contraseña antes de continuar.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.loginForm.value;
    this.authService.login({ email: email!, password: password! }).subscribe({
      next: (resp) => {
        this.isLoading.set(false);
        if (resp.success) {
          const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/products';
          this.router.navigateByUrl(returnUrl);
        } else {
          this.errorMessage.set(resp.message || 'Credenciales incorrectas');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || 'Error al conectar con el servidor.');
      }
    });
  }
}
