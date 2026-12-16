import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet],
  template: `
    <main class="min-h-dvh bg-boutique-bg flex items-center justify-center p-4">
      <router-outlet></router-outlet>
    </main>
  `
})
export class AuthLayoutComponent {}
