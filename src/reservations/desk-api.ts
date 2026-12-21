import { hotelApi } from '../core/api';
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
  dueAt: string | null;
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

@Injectable({ providedIn: 'root' })
export class DeskApi {
  private readonly http = inject(HttpClient);

  load(hotel: string, search: Search) {
    const base = hotelApi(hotel);
    return firstValueFrom(
      forkJoin({
        rooms: this.http.get<Room[]>(base + '/rooms', {
          params: { ...search },
          timeout: 8000,
        }),
        stays: this.http.get<Stay[]>(base + '/stays', {
          params: { date: search.arrival, days: 7 },
          timeout: 8000,
        }),
      }),
    );
  }

  create(hotel: string, data: NewStay) {
    return this.write(hotel, '/stays', data);
  }

  change(hotel: string, stay: Stay, action: 'cancel' | 'check-in', reason?: string) {
    return this.write(hotel, '/stays/' + stay.id + '/' + action, {
      version: stay.version,
      reason,
    });
  }

  edit(hotel: string, room: Room, data: RoomUpdate) {
    return this.write(hotel, '/rooms/' + room.id, data, 'PUT');
  }

  private write(hotel: string, path: string, body: object, method = 'POST') {
    return firstValueFrom(
      this.http.request(method, hotelApi(hotel) + path, {
        body,
      }),
    );
  }
}
