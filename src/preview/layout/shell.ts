import { DemoGuide } from '../features/demo-guide';
import { alternatePreview } from '../core/preview-mode';
import { ToastHost } from '../../feedback/toast-host';
import { ToastService } from '../../feedback/toast.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PageHeader } from './page-header';
import { Confirmations } from '../shared/confirmations';
import {
  Component,
  inject,
  ChangeDetectorRef,
  DestroyRef,
  HostListener,
  viewChild,
  ElementRef,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HotelStore } from '../core/hotel.store';
import { Navigation, groups } from '../core/navigation';
import { Preferences } from '../core/preferences.service';
import { DeskActions } from '../core/desk-actions.service';
import { ActionDialog } from '../shared/action-dialog';
import { Button } from '../shared/button';
@Component({
  selector: 'app-root',
  imports: [
    DemoGuide,
    ToastHost,
    PageHeader,
    Confirmations,
    RouterOutlet,
    FormsModule,
    ActionDialog,
    Button,
  ],
  templateUrl: './shell.html',
  host: { '[class.compact]': 'prefs.options().compact', '[class.narrow]': 'prefs.options().icons' },
})
export class Shell {
  readonly alternatePreview = alternatePreview;
  readonly store = inject(HotelStore);
  readonly nav = inject(Navigation);
  readonly prefs = inject(Preferences);
  readonly actions = inject(DeskActions);
  readonly groups = groups;
  readonly options = [
    ['icons', 'Icons-only sidebar'],
    ['compact', 'Compact layout'],
    ['confirmReady', 'Confirm room readiness'],
  ] as const;
  readonly settings = viewChild.required<ElementRef<HTMLDialogElement>>('settings');
  readonly profile = viewChild.required<ElementRef<HTMLDialogElement>>('profile');
  private change = inject(ChangeDetectorRef);
  private sidebar = viewChild.required<ElementRef<HTMLElement>>('sidebar');
  private trigger = viewChild.required('menuTrigger', { read: ElementRef<HTMLButtonElement> });
  private toast = inject(ToastService);
  constructor() {
    this.store.notifications
      .pipe(takeUntilDestroyed())
      .subscribe((message) => this.toast.show('success', message));
    const small = window.matchMedia('(max-width: 1000px)');
    const reset = () => {
      this.flyout = '';
      this.nav.menu = false;
      this.change.markForCheck();
    };
    small.addEventListener('change', reset);
    inject(DestroyRef).onDestroy(() => small.removeEventListener('change', reset));
  }
  openMenu() {
    this.nav.menu = true;
    this.change.detectChanges();
    this.sidebar().nativeElement.querySelector<HTMLButtonElement>('.module')?.focus();
  }
  expanded = new Set(groups.map((g) => g.label));
  flyout = '';
  toggle(label: string) {
    if (this.prefs.options().icons && !this.nav.menu) {
      this.flyout = this.flyout === label ? '' : label;
      return;
    }
    if (!this.expanded.delete(label)) this.expanded.add(label);
  }
  @HostListener('document:keydown.escape')
  close() {
    this.flyout = '';
    if (this.nav.menu) {
      this.nav.menu = false;
      this.change.detectChanges();
      this.trigger().nativeElement.focus();
    }
  }
  visit(p: string) {
    this.close();
    this.nav.go(p);
  }
  changeContext() {
    this.toast.clear();
    this.store.revision.update((n) => n + 1);
    this.profile().nativeElement.close();
    this.visit('Overview');
  }
}
