import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { hotelApi } from '../core/api';

export interface CleaningTask {
  taskId: string;
  roomNumber: string;
  state: 'DIRTY' | 'MAINTENANCE';
  version: number;
  dueAt: string | null;
}
export interface Activity {
  id: number;
  action: string;
  actor: string;
  recordedAt: string;
  roomNumber: string | null;
}

@Injectable({ providedIn: 'root' })
export class OperationsApi {
  private readonly http = inject(HttpClient);
  tasks(hotel: string) {
    return firstValueFrom(this.http.get<CleaningTask[]>(hotelApi(hotel) + '/tasks'));
  }
  ready(hotel: string, task: CleaningTask) {
    return firstValueFrom(
      this.http.post<{ state: 'READY'; eventId: number }>(
        hotelApi(hotel) + '/tasks/' + task.taskId + '/ready',
        { version: task.version },
      ),
    );
  }
  checkout(hotel: string, stay: string, version: number) {
    return firstValueFrom(
      this.http.post<{ state: 'CHECKED_OUT'; taskId: string }>(
        hotelApi(hotel) + '/stays/' + stay + '/check-out',
        { version },
      ),
    );
  }
  async events(hotel: string, cursor?: string) {
    const response = await firstValueFrom(
      this.http.get<Activity[]>(hotelApi(hotel) + '/events', {
        observe: 'response',
        params: cursor === undefined ? {} : { cursor },
      }),
    );
    return { rows: response.body ?? [], nextCursor: response.headers.get('X-Next-Cursor') };
  }
}
