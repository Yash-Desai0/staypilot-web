import { Component, inject, computed } from '@angular/core';
import { ChartModule } from 'primeng/chart';
import { HotelStore } from '../core/hotel.store';
import { MoneyPipe } from '../shared/money.pipe';

@Component({ selector: 'sp-charts', imports: [ChartModule, MoneyPipe], templateUrl: './charts.html' })
export class Charts {
  readonly store = inject(HotelStore);
  readonly colors = ['#2563eb', '#10b981', '#8b5cf6', '#f59e0b', '#94a3b8'];
  readonly rooms = computed(() => {
    this.store.revision();
    const labels = ['Occupied', 'Available', 'Reserved', 'Needs cleaning', 'Maintenance'];
    return {
      labels,
      datasets: [
        {
          backgroundColor: this.colors,
          data: labels.map(
            (label) => this.store.data.rooms.filter((r) => this.store.status(r) === label).length,
          ),
        },
      ],
    };
  });
  readonly paid = computed(() => {
    this.store.revision();
    return this.store.active.reduce((sum, s) => sum + s.total - s.due, 0);
  });
  readonly payments = computed(() => {
    this.store.revision();
    const stays = this.store.active;
    return {
      labels: stays.map((s) => String(s.room.number)),
      datasets: [
        {
          label: 'Paid (₹)',
          data: stays.map((s) => (s.total - s.due) / 100),
          backgroundColor: '#2563eb',
          borderRadius: 4,
          maxBarThickness: 26,
        },
        {
          label: 'Due (₹)',
          data: stays.map((s) => s.due / 100),
          backgroundColor: '#f59e0b',
          borderRadius: 4,
          maxBarThickness: 26,
        },
      ],
    };
  });
  readonly ring = {
    maintainAspectRatio: false,
    animation: false,
    plugins: { legend: { display: false } },
    cutout: '74%',
  };
  readonly bars = {
    ...this.ring,
    scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true } },
  };
}
