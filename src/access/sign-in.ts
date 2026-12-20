import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Session } from '../core/session';

@Component({
  selector: 'sp-sign-in',
  imports: [MatButtonModule],
  templateUrl: './sign-in.html',
})
export class SignIn {
  readonly session = inject(Session);
  readonly visible = signal(false);
  login(event: Event, username: string, password: HTMLInputElement) {
    event.preventDefault();
    const value = password.value;
    password.value = '';
    this.visible.set(false);
    void this.session.login(username, value);
  }
}
