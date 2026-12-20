import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';

export interface Room {
  id: string;
  number: string;
  label: string;
  capacity: number;
  ratePaise: number;
  readiness: 'READY' | 'DIRTY' | 'MAINTENANCE';
  available: boolean;
  occupied: boolean;
  version: number;
}

export interface Search {
  arrival: string;
  departure: string;
  guests: number;
}

export interface NewStay extends Search {
  roomId: string;
  guestName: string;
  arrivalTime: string;
}

export interface Stay extends NewStay {
  id: string;
  totalPaise: number;
  status: 'CONFIRMED' | 'CANCELLED' | 'CHECKED_IN' | 'CHECKED_OUT';
  version: number;
}

export type RoomUpdate = Pick<Room, 'version' | 'capacity' | 'readiness' | 'ratePaise'>;

@Injectable({providedIn: 'root'})
export class DeskApi {
  private readonly http = inject(HttpClient);

  load(hotel: string, search: Search) {
    const base = '/api/v1/hotels/' + hotel;
    return firstValueFrom(forkJoin({
      rooms: this.http.get<Room[]>(base + '/rooms', {params: {...search}, timeout: 8000}),
      stays: this.http.get<Stay[]>(base + '/stays', {params: {date: search.arrival}, timeout: 8000})
    }));
  }

  create(hotel: string, data: NewStay) {
    return this.write(hotel, '/stays', data);
  }

  change(hotel: string, stay: Stay, action: 'cancel' | 'check-in', reason?: string) {
    return this.write(hotel, '/stays/' + stay.id + '/' + action, {version: stay.version, reason});
  }

  edit(hotel: string, room: Room, data: RoomUpdate) {
    return this.write(hotel, '/rooms/' + room.id, data, 'PUT');
  }

  private async write(hotel: string, path: string, body: object, method = 'POST') {
    const {token} = await firstValueFrom(this.http.get<{token: string}>('/api/v1/csrf', {timeout: 6000}));
    return firstValueFrom(this.http.request(method, '/api/v1/hotels/' + hotel + path, {
      body, headers: {'X-CSRF-TOKEN': token}, timeout: 8000
    }));
  }
}
