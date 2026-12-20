import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-root',
  imports: [MatButtonModule],
  templateUrl: './app.html'
})
export class App {
  private readonly http = inject(HttpClient);
  readonly status = signal<'checking' | 'ready' | 'offline'>('checking');

  constructor() {
    this.check();
  }

  check() {
    this.status.set('checking');
    this.http.get<{ ready: boolean }>('/api/v1/ready', { timeout: 6000 }).subscribe({
      next: result => this.status.set(result?.ready === true ? 'ready' : 'offline'),
      error: () => this.status.set('offline')
    });
  }
}
