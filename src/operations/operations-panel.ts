import { DatePipe, TitleCasePipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ToastService } from '../feedback/toast.service';
import { Activity, CleaningTask, OperationsApi } from './operations-api';
import { arrivalClock, urgency } from './arrival';

@Component({
  selector: 'sp-operations',
  imports: [DatePipe, TitleCasePipe],
  templateUrl: './operations-panel.html',
  styleUrl: './operations-panel.scss',
})
export class OperationsPanel implements OnInit {
  readonly hotel = input.required<string>();
  readonly activity = input(false);
  readonly writing = output<boolean>();
  readonly tasks = signal<CleaningTask[]>([]);
  readonly events = signal<Activity[]>([]);
  readonly search = signal('');
  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.events().filter((e) =>
      [e.action.replaceAll('_', ' '), e.actor, e.roomNumber].join(' ').toLowerCase().includes(term),
    );
  });
  readonly now = arrivalClock();
  readonly urgency = urgency;
  readonly busy = signal(false);
  readonly stale = signal(false);
  readonly updated = signal<number | null>(null);
  readonly more = signal(false);
  readonly selected = signal<string | null>(null);
  private readonly api = inject(OperationsApi);
  private readonly toast = inject(ToastService);
  private readonly life = inject(DestroyRef);

  ngOnInit() {
    void this.load();
  }
  private failed(error: unknown) {
    this.stale.set(true);
    if (error instanceof HttpErrorResponse && [401, 403].includes(error.status)) {
      this.events.set([]);
      this.tasks.set([]);
    }
  }
  async load(older = false) {
    if (this.busy()) return;
    this.busy.set(true);
    this.selected.set(null);
    try {
      if (this.activity()) {
        const rows = await this.api.events(
          this.hotel(),
          older ? this.events().at(-1)?.id : undefined,
        );
        this.events.set(older ? [...this.events(), ...rows] : rows);
        this.more.set(rows.length === 30);
      } else {
        this.tasks.set(await this.api.tasks(this.hotel()));
      }
      this.stale.set(false);
      if (!older) this.updated.set(Date.now());
    } catch (error) {
      this.failed(error);
    } finally {
      this.busy.set(false);
    }
  }

  async ready(task: CleaningTask) {
    if (this.busy() || this.stale() || task.state !== 'DIRTY') return;
    if (this.selected() !== task.taskId) {
      this.selected.set(task.taskId);
      return;
    }
    this.busy.set(true);
    this.writing.emit(true);
    try {
      const result = await this.api.ready(this.hotel(), task);
      if (this.life.destroyed) return;
      this.toast.show('success', 'Room ' + task.roomNumber + ' ready · Event #' + result.eventId);
      this.tasks.update((rows) => rows.filter((t) => t.taskId !== task.taskId));
      this.busy.set(false);
      await this.load();
    } catch (error) {
      this.failed(error);
    } finally {
      this.selected.set(null);
      this.busy.set(false);
      if (!this.life.destroyed) this.writing.emit(false);
    }
  }
}
