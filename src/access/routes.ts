import { Component, inject, signal } from '@angular/core';
import { ToastService } from '../feedback/toast.service';
import { Handover } from '../shifts/handover';
import { OperationsPanel } from '../operations/operations-panel';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Session } from '../core/session';
import { Desk } from '../reservations/desk';
import { SignIn } from './sign-in';

type DeskView = 'desk' | 'shifts' | 'tasks' | 'events';

@Component({ imports: [Desk, Handover, OperationsPanel], templateUrl: './workspace.html' })
class Workspace {
  readonly view = signal<DeskView>('desk');
  private readonly toast = inject(ToastService);
  readonly session = inject(Session);

  open(view: DeskView) {
    if (view === this.view()) return;
    this.toast.dismissSuccesses();
    this.view.set(view);
  }
}

@Component({
  template: `<article>
    <h1>Workspace unavailable</h1>
    <p>Check your connection and refresh your session.</p>
    <button class="primary" [disabled]="session.busy()" (click)="session.restore()">Refresh</button>
  </article>`,
})
class Recovery {
  readonly session = inject(Session);
}

const assignedPage: CanActivateFn = (route) => {
  const session = inject(Session);
  if (session.busy()) return false;
  const target = session.destination();
  return route.routeConfig?.path === target || inject(Router).createUrlTree(['/', target]);
};

export const routes: Routes = [
  { path: 'sign-in', component: SignIn, canActivate: [assignedPage] },
  { path: 'retry', component: Recovery, canActivate: [assignedPage] },
  ...['desk', 'cleaning', 'unassigned'].map((path) => ({
    path,
    component: Workspace,
    canActivate: [assignedPage],
  })),
  { path: '**', redirectTo: 'sign-in' },
];
