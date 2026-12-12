import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService, PermissionAction, PermissionResource } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
  return false;
};

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated() && authService.isAdmin()) {
    return true;
  }

  router.navigate(['/products']);
  return false;
};

export const rootGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated() && authService.isRoot()) {
    return true;
  }

  router.navigate(['/products']);
  return false;
};

export function permissionGuard(resource: PermissionResource, action: PermissionAction): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (authService.isAuthenticated() && authService.hasPermission(resource, action)) {
      return true;
    }

    router.navigate(['/products']);
    return false;
  };
}
