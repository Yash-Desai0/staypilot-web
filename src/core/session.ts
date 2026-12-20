import { HttpClient, HttpErrorResponse, HttpInterceptorFn, HttpParams } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, tap } from 'rxjs';
import { ToastService } from '../feedback/toast.service';
import { API, hotelApi } from './api';

export interface Hotel {
  id: string;
  name: string;
  role: 'OWNER' | 'RECEPTIONIST' | 'HOUSEKEEPING';
}
interface Profile {
  name: string;
  hotels: Hotel[];
  selected: string | null;
}

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly staff = signal<Profile | null>(null);
  readonly profile = this.staff.asReadonly();
  readonly hotel = computed(() => {
    const p = this.profile();
    return p?.hotels.find((h) => h.id === p.selected) ?? p?.hotels[0] ?? null;
  });
  readonly busy = signal(false);
  readonly writing = signal(false);
  readonly retryNeeded = signal(false);
  readonly destination = computed(() => {
    if (this.retryNeeded()) return 'retry';
    if (!this.profile()) return 'sign-in';
    switch (this.hotel()?.role) {
      case 'OWNER':
      case 'RECEPTIONIST':
        return 'desk';
      case 'HOUSEKEEPING':
        return 'cleaning';
      default:
        return 'unassigned';
    }
  });
  private generation = 0;
  get scope() {
    return this.generation;
  }
  private begin() {
    this.toast.clear();
    this.busy.set(true);
    this.retryNeeded.set(false);
    return ++this.generation;
  }
  expire() {
    ++this.generation;
    this.staff.set(null);
    this.writing.set(false);
    this.busy.set(false);
    this.retryNeeded.set(false);
  }
  async restore() {
    const scope = this.begin();
    try {
      const profile = await firstValueFrom(this.http.get<Profile>(API + '/me', { timeout: 6000 }));
      if (scope === this.scope) this.staff.set(profile);
    } catch (error) {
      if (scope !== this.scope) return;
      this.staff.set(null);
      this.retryNeeded.set(!(error instanceof HttpErrorResponse && error.status === 401));
    } finally {
      if (scope === this.scope) this.busy.set(false);
    }
  }
  async login(username: string, password: string) {
    if (this.busy() || this.profile()) return;
    const scope = this.begin();
    try {
      const body = new HttpParams().set('login', username.trim()).set('password', password);
      await firstValueFrom(this.http.post(API + '/session', body));
      if (scope === this.scope) await this.restore();
    } catch {
      /* Feedback interceptor owns sign-in errors. */
    } finally {
      if (scope === this.scope) this.busy.set(false);
    }
  }
  async select(id: string) {
    const profile = this.profile();
    if (this.busy() || this.writing() || !profile?.hotels.some((h) => h.id === id)) return;
    const scope = this.begin();
    try {
      await firstValueFrom(this.http.post(hotelApi(id) + '/select', {}));
      if (scope === this.scope) this.staff.set({ ...profile, selected: id });
    } catch {
      if (scope === this.scope) this.retryNeeded.set(true);
    } finally {
      if (scope === this.scope) this.busy.set(false);
    }
  }
  async logout() {
    if (this.busy() || this.writing()) return;
    const scope = this.begin();
    try {
      await firstValueFrom(this.http.delete(API + '/session'));
      if (scope === this.scope) this.expire();
    } catch {
      if (scope === this.scope) this.retryNeeded.set(true);
    } finally {
      if (scope === this.scope) this.busy.set(false);
    }
  }
}

export const expiryInterceptor: HttpInterceptorFn = (req, next) => {
  if (
    req.url !== API + '/csrf' &&
    !req.url.startsWith(API + '/hotels/') &&
    !(req.url === API + '/session' && req.method === 'DELETE')
  )
    return next(req);
  const session = inject(Session);
  const scope = session.scope;
  return next(req).pipe(
    tap({
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401 && session.scope === scope)
          session.expire();
      },
    }),
  );
};
