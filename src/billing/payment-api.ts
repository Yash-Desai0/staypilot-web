import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { hotelApi } from '../core/api';

export interface Payment {
  amountPaise: number;
  method: 'CASH' | 'UPI';
  reference: string;
}
export interface Receipt extends Payment {
  id: string;
  stayId: string;
  shiftId: string;
  eventId: number;
  duePaise: number;
  actorName: string;
  recordedAt: string;
}
export interface Bill {
  totalPaise: number;
  duePaise: number;
  receipts: Receipt[];
}
@Injectable({ providedIn: 'root' })
export class PaymentApi {
  private readonly http = inject(HttpClient);
  private path(hotel: string, stay: string) {
    return hotelApi(hotel) + '/stays/' + encodeURIComponent(stay) + '/payments';
  }
  load(hotel: string, stay: string) {
    return firstValueFrom(this.http.get<Bill>(this.path(hotel, stay)));
  }
  post(hotel: string, stay: string, key: string, payment: Payment) {
    return firstValueFrom(
      this.http.post<Receipt>(this.path(hotel, stay), payment, {
        headers: { 'Idempotency-Key': key },
      }),
    );
  }
}
