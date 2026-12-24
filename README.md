# dev-tools

Pequenas ferramentas para desenvolvedores, uma por página, que rodam só no navegador. Nada do que você digita é
enviado ou salvo.

Endereço do site: <https://mkettermann.github.io/dev-tools/>

## Ferramentas

| Ferramenta | Endereço | Situação |
| --- | --- | --- |
| Decodificador de JWT | `/dev-tools/jwt` | Em construção |

## Privacidade

- O site é estático: não há backend, analytics, CDN nem fontes externas.
- Em produção, uma Content Security Policy faz o próprio navegador bloquear `fetch`, XHR e WebSocket.
- O `localStorage` guarda somente o tema (`dev-tools:tema`) e as ferramentas fixadas (`dev-tools:fixadas`).

## Desenvolvimento

Requer Node `^22.22.3`, `^24.15.0` ou `>=26`.

```bash
npm ci
npm start      # http://localhost:4200
npm test       # testes unitários, uma execução
npm run build  # build de produção e páginas do GitHub Pages em dist/dev-tools/browser
```

A CSP e as páginas por ferramenta são criadas por [scripts/gerar-paginas.ts](scripts/gerar-paginas.ts) no
`npm run build`. Por isso, não existem no `npm start`.

## Como adicionar uma ferramenta

1. Crie a pasta `src/app/ferramentas/<slug>/` com:
   - `<slug>.logica.ts`: funções puras, sem Angular;
   - `<slug>.logica.spec.ts`: testes da lógica, só com dados fictícios;
   - `<slug>.ts`: o componente, só com a interface, dentro de `<app-pagina-ferramenta slug="<slug>">`.
2. Adicione um item em [src/app/catalogo.ts](src/app/catalogo.ts). Menu, página inicial, título e HTML do GitHub
   Pages saem dele.
3. Adicione uma linha em `rotasDeFerramentas`, em [src/app/app.routes.ts](src/app/app.routes.ts).
4. Rode `npm test` e `npm run build`. Um teste falha se o catálogo e as rotas não baterem.

O slug faz parte da URL pública e não muda depois de publicado. Se for inevitável, o antigo precisa continuar
redirecionando.

## Publicação

Cada push na `master` executa [o workflow de publicação](.github/workflows/publicar.yml): testes, build e envio ao
GitHub Pages. Se um teste falhar, nada é publicado.

## Ideias

Nenhuma por enquanto.

## Licença

[MIT](LICENSE)
