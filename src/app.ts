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
  imports: [MatButtonModule],
  templateUrl: './app.html'
})
export class App {
  private readonly http = inject(HttpClient);
  readonly profile = signal<Profile | null>(null);
  readonly hotel = signal<Hotel | null>(null);
  readonly rooms = signal<Room[]>([]);
  readonly busy = signal(true);
  readonly error = signal('');
  readonly visible = signal(false);
  private generation = 0;

  constructor() {
    void this.restore();
  }

  private async headers() {
    const { token } = await firstValueFrom(this.http.get<{token: string}>(api + '/csrf', {timeout: 6000}));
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
    this.error.set('');
    try {
      const profile = await firstValueFrom(this.http.get<Profile>(api + '/me', {timeout: 6000}));
      this.profile.set(profile);
      const hotel = profile.hotels.find(h => h.id === profile.selected) ?? profile.hotels[0];
      if (hotel) await this.open(hotel);
      else this.error.set('No hotel is assigned. Contact your manager.');
    } catch (e) {
      this.clear();
      if (!(e instanceof HttpErrorResponse && e.status === 401)) {
        this.error.set('Cannot reach the hotel service. Try again.');
      }
    } finally {
      this.busy.set(false);
    }
  }

  async login(event: Event, username: string, password: HTMLInputElement) {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    const body = new HttpParams().set('login', username.trim()).set('password', password.value);
    password.value = '';
    this.visible.set(false);
    try {
      await firstValueFrom(this.http.post(api + '/session', body, { headers: await this.headers(), timeout: 8000 }));
      await this.restore();
    } catch (e) {
      this.error.set(e instanceof HttpErrorResponse && e.status === 401
        ? 'Incorrect username or password.' : 'Sign-in unavailable. Please retry.');
    } finally {
      this.busy.set(false);
    }
  }

  async open(hotel: Hotel, remember = false) {
    const current = ++this.generation;
    this.rooms.set([]);
    this.hotel.set(hotel);
    this.error.set('');
    this.busy.set(true);
    const base = api + '/hotels/' + hotel.id;
    try {
      if (remember) {
        await firstValueFrom(this.http.post(base + '/select', {}, {headers: await this.headers(), timeout: 6000}));
      }
      if (hotel.role !== 'HOUSEKEEPING') {
        const rooms = await firstValueFrom(this.http.get<Room[]>(base + '/directory', {timeout: 6000}));
        if (current === this.generation) this.rooms.set(rooms);
      }
    } catch (e) {
      if (current !== this.generation) return;
      if (e instanceof HttpErrorResponse && e.status === 401) {
        this.clear();
        this.error.set('Session expired. Sign in again.');
        this.busy.set(false);
      } else this.error.set('Hotel unavailable. Refresh your access.');
    } finally {
      if (current === this.generation) this.busy.set(false);
    }
  }

  async logout() {
    this.busy.set(true);
    this.error.set('');
    this.rooms.set([]);
    try {
      await firstValueFrom(this.http.delete(api + '/session', {headers: await this.headers(), timeout: 6000}));
      this.clear();
    } catch {
      this.error.set('Sign-out failed. Please retry before leaving.');
    } finally {
      this.busy.set(false);
    }
  }
}
