import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideUiTema } from '@masterkeymaterial/ui';
import { provideUiIcones } from '@masterkeymaterial/ui/icones';
import { routes } from './app.routes';
import { guardarPreferencia, lerTema } from './compartilhado/armazenamento';
import { ICONES } from './icones';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideUiIcones(ICONES),
    provideUiTema({ ler: lerTema, guardar: (tema) => guardarPreferencia('tema', tema) }),
  ],
};
