import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { hotelApi } from '../core/api';

interface Drawer {
  shiftId: string;
  revision: number;
  openedAt: string;
  openingPaise: number;
  cashPaise: number;
  upiPaise: number;
  expectedPaise: number;
}
interface Pending {
  kind: 'CASH' | 'STAY' | 'CLEANING';
  resourceId: string;
  roomNumber: string;
  label: string;
  amountPaise: number;
}
export interface Current {
  drawer: Drawer;
  pending: Pending[];
  asOf: string;
}
export interface Summary {
  id: string;
  closeEvent: number;
  closedAt: string;
  closedBy: string;
  openingPaise: number;
  expectedPaise: number;
  countedPaise: number;
}
export interface Item extends Pending {
  id: string;
  currentPaise: number;
  resolutionEvent: number | null;
  receiptId: string | null;
  acknowledgedBy: string | null;
  acknowledgedAt: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reason: string | null;
  recountPaise: number | null;
}
export interface Comparison {
  snapshot: Summary;
  items: Item[];
  raised: Pending[];
  asOf: string;
}

@Injectable({ providedIn: 'root' })
export class ShiftApi {
  private readonly http = inject(HttpClient);
  current(hotel: string) {
    return firstValueFrom(this.http.get<Current>(hotelApi(hotel) + '/shifts/current'));
  }
  history(hotel: string, cursor?: number) {
    return firstValueFrom(
      this.http.get<Summary[]>(hotelApi(hotel) + '/handovers', {
        params: cursor === undefined ? {} : { cursor },
      }),
    );
  }
  compare(hotel: string, id: string) {
    return firstValueFrom(this.http.get<Comparison>(hotelApi(hotel) + '/handovers/' + id));
  }
  close(hotel: string, drawer: Drawer, countedPaise: number) {
    return firstValueFrom(
      this.http.post<{ closedId: string }>(
        hotelApi(hotel) + '/shifts/' + drawer.shiftId + '/close',
        { revision: drawer.revision, countedPaise },
      ),
    );
  }
  acknowledge(hotel: string, id: string) {
    return firstValueFrom(this.http.post(hotelApi(hotel) + '/items/' + id + '/acknowledge', {}));
  }
  recount(hotel: string, id: string, countedPaise: number, reason: string) {
    return firstValueFrom(
      this.http.post(hotelApi(hotel) + '/items/' + id + '/recounts', { countedPaise, reason }),
    );
  }
}
