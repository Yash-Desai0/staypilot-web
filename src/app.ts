import { Component, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { ToastHost } from './feedback/toast-host';
import { Session } from './core/session';

@Component({
  selector: 'app-root',
  imports: [MatButtonModule, RouterOutlet, ToastHost],
  templateUrl: './app.html',
})
export class App {
  readonly session = inject(Session);
  private readonly router = inject(Router);
  readonly signingIn = signal(false);
  constructor() {
    void this.session.restore();
    effect(() => {
      if (this.session.busy()) return;
      const target = this.session.destination();
      this.signingIn.set(target === 'sign-in');
      untracked(() => void this.router.navigateByUrl('/' + target, { replaceUrl: true }));
    });
  }
}
