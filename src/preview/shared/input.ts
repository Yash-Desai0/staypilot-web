import { Component } from '@angular/core';
import { InputText } from 'primeng/inputtext';
@Component({
  selector: 'input[spInput]',
  template: '',
  hostDirectives: [InputText],
  host: { class: 'sp-field' },
})
export class Input {}
