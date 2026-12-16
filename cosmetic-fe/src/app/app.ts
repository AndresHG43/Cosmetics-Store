import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialogComponent } from './shared/ui/confirm-dialog.component';
import { ToastContainerComponent } from './shared/ui/toast-container.component';

@Component({ imports: [RouterOutlet, ConfirmDialogComponent, ToastContainerComponent], selector: 'app-root', templateUrl: './app.html' })
export class App {}
