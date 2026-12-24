import { Component } from '@angular/core';
import { UiToastContainer } from '@masterkeymaterial/ui';
import { Layout } from './layout/layout';

@Component({
  selector: 'app-root',
  imports: [Layout, UiToastContainer],
  template: `
    <app-layout />
    <ui-toast-container />
  `,
})
export class App {}
