import { Route, Routes } from '@angular/router';
import { ferramentaPorSlug, SITE, tituloDaPagina } from './catalogo';

function rotaDeFerramenta(slug: string, loadComponent: Route['loadComponent']): Route {
  return { path: slug, title: tituloDaPagina(ferramentaPorSlug(slug).titulo), loadComponent };
}

export const rotasDeFerramentas: Routes = [
  rotaDeFerramenta('jwt', () => import('./ferramentas/jwt/jwt').then((m) => m.Jwt)),
  rotaDeFerramenta('caminho-url', () =>
    import('./ferramentas/caminho-url/caminho-url').then((m) => m.CaminhoUrl),
  ),
  rotaDeFerramenta('base64', () => import('./ferramentas/base64/base64').then((m) => m.Base64)),
  rotaDeFerramenta('mapa-mundi', () =>
    import('./ferramentas/mapa-mundi/mapa-mundi').then((m) => m.MapaMundi),
  ),
  rotaDeFerramenta('mapa-pais', () =>
    import('./ferramentas/mapa-pais/mapa-pais').then((m) => m.MapaPais),
  ),
];

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: SITE.nome,
    loadComponent: () => import('./inicio/inicio').then((m) => m.Inicio),
  },
  ...rotasDeFerramentas,
  {
    path: '**',
    title: tituloDaPagina('Página não encontrada'),
    loadComponent: () => import('./layout/nao-encontrada').then((m) => m.NaoEncontrada),
  },
];
