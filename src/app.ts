import { ToastHost } from './feedback/toast-host';
import { ToastService } from './feedback/toast.service';
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { firstValueFrom } from 'rxjs';

type Hotel = { id: string; name: string; role: 'OWNER' | 'RECEPTIONIST' | 'HOUSEKEEPING' };
type Profile = { name: string; hotels: Hotel[]; selected: string | null };
type Room = { id: string; number: string; label: string };
const api = '/api/v1';

@Component({
  selector: 'app-root',
  imports: [MatButtonModule, ToastHost],
  templateUrl: './app.html',
})
export class App {
  private readonly toast = inject(ToastService);
  private readonly http = inject(HttpClient);
  readonly profile = signal<Profile | null>(null);
  readonly hotel = signal<Hotel | null>(null);
  readonly rooms = signal<Room[]>([]);
  readonly busy = signal(true);
  readonly retryNeeded = signal(false);
  readonly visible = signal(false);
  private generation = 0;

  constructor() {
    void this.restore();
  }

  private async headers() {
    const { token } = await firstValueFrom(
      this.http.get<{ token: string }>(api + '/csrf', { timeout: 6000 }),
    );
    return { 'X-CSRF-TOKEN': token };
  }

  private clear() {
    this.generation++;
    this.profile.set(null);
    this.rooms.set([]);
    this.hotel.set(null);
    this.visible.set(false);
  }

  async restore() {
    this.busy.set(true);
    this.retryNeeded.set(false);
    try {
      const profile = await firstValueFrom(this.http.get<Profile>(api + '/me', { timeout: 6000 }));
      this.profile.set(profile);
      const hotel = profile.hotels.find((h) => h.id === profile.selected) ?? profile.hotels[0];
      if (hotel) await this.open(hotel);
      else {
        this.retryNeeded.set(true);
        this.toast.show('error', 'No hotel is assigned. Contact your manager.');
      }
    } catch {
      this.clear();
    } finally {
      this.busy.set(false);
    }
  }

  async login(event: Event, username: string, password: HTMLInputElement) {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.retryNeeded.set(false);
    this.toast.clear();
    const body = new HttpParams().set('login', username.trim()).set('password', password.value);
    password.value = '';
    this.visible.set(false);
    try {
      await firstValueFrom(
        this.http.post(api + '/session', body, { headers: await this.headers(), timeout: 8000 }),
      );
      await this.restore();
    } catch {
      // The feedback interceptor reports the failed sign-in.
    } finally {
      this.busy.set(false);
    }
  }

  async open(hotel: Hotel, remember = false) {
    if (this.hotel() && this.hotel()?.id !== hotel.id) this.toast.clear();
    const current = ++this.generation;
    this.rooms.set([]);
    this.hotel.set(hotel);
    this.retryNeeded.set(false);
    this.busy.set(true);
    const base = api + '/hotels/' + hotel.id;
    try {
      if (remember) {
        await firstValueFrom(
          this.http.post(base + '/select', {}, { headers: await this.headers(), timeout: 6000 }),
        );
      }
      if (hotel.role !== 'HOUSEKEEPING') {
        const rooms = await firstValueFrom(
          this.http.get<Room[]>(base + '/directory', { timeout: 6000 }),
        );
        if (current === this.generation) this.rooms.set(rooms);
      }
    } catch (e) {
      if (current !== this.generation) return;
      if (e instanceof HttpErrorResponse && e.status === 401) {
        this.clear();

        this.busy.set(false);
      } else this.retryNeeded.set(true);
    } finally {
      if (current === this.generation) this.busy.set(false);
    }
  }

  async logout() {
    this.toast.clear();
    this.busy.set(true);
    this.retryNeeded.set(false);
    this.rooms.set([]);
    try {
      await firstValueFrom(
        this.http.delete(api + '/session', { headers: await this.headers(), timeout: 6000 }),
      );
      this.clear();
    } catch {
      this.retryNeeded.set(true);
    } finally {
      this.busy.set(false);
    }
  }
}
