import { Injectable, signal } from '@angular/core';
const defaults = { icons: false, compact: true, confirmReady: false };
type Key = keyof typeof defaults;
const key = 'staypilot.preview.preferences.v1';
function load() {
  const values = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
    for (const name of Object.keys(values) as Key[])
      if (typeof saved?.[name] === 'boolean') values[name] = saved[name];
  } catch {}
  return values;
}
@Injectable({ providedIn: 'root' })
export class Preferences {
  readonly options = signal(load());
  toggle(name: Key) {
    this.options.update((v) => ({ ...v, [name]: !v[name] }));
    try {
      localStorage.setItem(key, JSON.stringify(this.options()));
    } catch {}
  }
}
