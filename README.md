# DEV MK Tools

Pequenas ferramentas para desenvolvedores, uma por página, direto no navegador.

Endereço do site: <https://mkettermann.github.io/dev-tools/>

O que mudou em cada versão: [CHANGELOG.md](CHANGELOG.md)

## Ferramentas

| Ferramenta | Endereço | Situação |
| --- | --- | --- |
| Decodificador de JWT | `/dev-tools/jwt` | Disponível |

## Dados e rede

- O botão Salvar das ferramentas grava os campos de entrada no banco do navegador (IndexedDB `dev-tools`), sem
  criptografia. Eles só aparecem no mesmo navegador e somem se os dados do site forem apagados.
- O site é estático: não há backend, analytics, CDN nem fontes externas.
- Em produção, uma Content Security Policy faz o próprio navegador bloquear `fetch`, XHR e WebSocket.
- O service worker baixa e guarda no navegador somente os arquivos do próprio site, para ele abrir sem internet.
- O `localStorage` guarda somente o tema (`dev-tools:tema`) e as ferramentas fixadas (`dev-tools:fixadas`).

## Desenvolvimento

Requer Node `^22.22.3`, `^24.15.0` ou `>=26`.

```bash
npm ci
npm start      # http://localhost:4200
npm test       # testes unitários, uma execução
npm run build  # build de produção e páginas do GitHub Pages em dist/dev-tools/browser
```

A CSP, as páginas por ferramenta, o manifesto e o service worker são criados por
[scripts/gerar-paginas.ts](scripts/gerar-paginas.ts) no `npm run build`. Por isso, não existem no `npm start`.

## Aplicativo instalável e cache

O site é um PWA. O [service worker](src/service-worker/sw.js) segue esta política:

| Situação | Comportamento |
| --- | --- |
| Arquivos e páginas da versão instalada | Cache primeiro; a rede só responde se o cache tiver sido apagado |
| Endereço desconhecido | Rede primeiro; sem internet, mostra a página não encontrada |
| Outros sites, outros métodos e arquivos fora da lista | O service worker não interfere nem guarda |

- Cada versão tem o próprio cache (`dev-tools:app:<versão>-<hash>`), baixado por inteiro e conferido por SHA-256. Se um
  arquivo falhar, a versão nova é descartada, e a atual continua valendo.
- A versão nova só entra em uso quando a pessoa clica em Atualizar ou fecha todas as abas. Os caches antigos são
  apagados nessa hora.
- O navegador busca versão nova ao abrir o site e ao voltar para uma aba aberta, no máximo uma vez por hora.
- A lista de arquivos é gerada por [scripts/gerar-pwa.ts](scripts/gerar-pwa.ts): uma ferramenta nova entra no cache
  sem configuração.
- O arquivo `sw.js` não pode mudar de endereço nem deixar de ser publicado: é por ele que quem já visitou o site
  recebe as versões novas.

## Como adicionar uma ferramenta

1. Crie a pasta `src/app/ferramentas/<slug>/` com:
   - `<slug>.logica.ts`: funções puras, sem Angular;
   - `<slug>.logica.spec.ts`: testes da lógica, só com dados fictícios;
   - `<slug>.ts`: o componente, só com a interface, dentro de `<app-pagina-ferramenta slug="<slug>">`.
   Para salvar e carregar os campos, use `<app-salvos>`, como no Decodificador de JWT.
2. Adicione um item em [src/app/catalogo.ts](src/app/catalogo.ts). Menu, página inicial, título e HTML do GitHub
   Pages saem dele.
3. Adicione uma linha em `rotasDeFerramentas`, em [src/app/app.routes.ts](src/app/app.routes.ts).
4. Rode `npm test` e `npm run build`. Um teste falha se o catálogo e as rotas não baterem.

O slug faz parte da URL pública e não muda depois de publicado. Se for inevitável, o antigo precisa continuar
redirecionando.

## Versões

Cada iteração termina em uma versão nova, sempre na branch `master`:

1. Valide a versão publicada no site com a lista "A validar" do [CHANGELOG.md](CHANGELOG.md).
2. Faça a mudança. Se a validação encontrou um problema, a correção entra nesta versão nova, sem voltar à anterior.
3. Suba a versão com `npm version <patch|minor|major> --no-git-tag-version`. O rodapé do site lê o `package.json`.
4. Registre no changelog o que mudou, o resultado da validação e o que validar na próxima iteração.
5. Rode `npm test` e `npm run build`, e só então faça o commit, com o changelog incluído.
6. Faça o push da `master`, que inicia a publicação, e confira se o workflow passou.

## Publicação

Cada push na `master` executa [o workflow de publicação](.github/workflows/publicar.yml): testes, build e envio ao
GitHub Pages. Se um teste falhar, nada é publicado.

## Ideias

- Comunicação com API.
- Consultas recentes e favoritos, no banco do navegador.

## Licença

[MIT](LICENSE)
