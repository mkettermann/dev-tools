# DEV MK Tools

Site estático e público, em Angular, com pequenas ferramentas para desenvolvedores. Interface, documentação e commits
em português do Brasil, com acentuação correta.

## Regras inegociáveis

1. **Chamada de rede só quando o usuário do projeto pedir.** Sem analytics, CDN ou fontes externas. Hoje usam a
   rede o service worker, para baixar os arquivos do próprio site, o Mapa-múndi, o Mapa do país e o Caminho da URL, que
   consultam a API MasterKey, e o Mapa do país, que também busca os contornos no próprio site e as imagens das ruas no
   OpenStreetMap. O Caminho da URL só consulta pelo botão, e a URL vai sem query string nem fragmento.
   Cada API nova libera na CSP apenas o endereço de que precisa.
2. **Dados ficam no navegador, de preferência no IndexedDB**, só por `src/app/compartilhado/banco.ts`. O `localStorage` e
   o `sessionStorage` podem guardar estado da interface, como tema, filtro ou aba aberta, com o prefixo `dev-tools:` e só
   por `src/app/compartilhado/armazenamento.ts` (o tema também é lido pelo `tema-inicial.js` da biblioteca, copiado
   no build). Nunca guarde neles
   nada sensível, como token, senha, chave ou dado pessoal, nem o texto digitado nas ferramentas, que pode conter isso: ele
   só vai para o IndexedDB e nunca para URL, título, cookie ou console. A exceção na URL, pedida pelo usuário do projeto, é
   o lugar escolhido no Mapa do país, como em `/mapa-pais?pais=BR#cidade-PR-4106902`. O Cache Storage só guarda os arquivos
   publicados do site, com o prefixo `dev-tools:app:`, e só é acessado pelo service worker.
3. **O repositório é público.** Nunca inclua tokens, credenciais, nomes de empresas, URLs internas ou dados pessoais,
   nem em testes, exemplos ou commits. Use dados fictícios (`example.com`, `Fulano de Tal`).
4. **Poucas dependências.** Prefira APIs do navegador. Pergunte antes de adicionar dependência de runtime.
5. **As chaves da API vêm de variáveis, uma por uso:** `MASTERKEY` é a de produção, no Secret do GitHub Actions;
   `MK-DEV-TOOLS-TEST`, no `.env`, é a do `npm start`; `MK-DEV-TOOLS-TEST-DEV`, no `.env`, é de servidor, só para scripts, e
   nunca entra no build. As de navegador ficam legíveis no JavaScript: só podem ter os escopos `geografico.ler` e
   `diagnostico.ler`. Nunca exiba uma chave em saída de comando, nem o conteúdo do `.env`.
6. **URL publicada não muda.** Se um slug precisar mudar, o antigo continua redirecionando.

## Arquitetura

- `src/app/catalogo.ts`: fonte única do menu, da página inicial, dos títulos e das páginas geradas. Só dados, sem
  importar Angular, porque o script de build o lê direto no Node.
- `src/app/app.routes.ts`: uma rota lazy por ferramenta. Um teste garante que catálogo e rotas batem.
- `src/app/icones.ts`: os únicos ícones publicados. Um teste garante que são exatamente os usados.
- `src/app/layout/`: topo, menu e página não encontrada. O tema é o `UiTemaService`, configurado em `app.config.ts`.
- `src/app/inicio/`: busca, cartões e ferramentas fixadas.
- `src/app/compartilhado/`: moldura das páginas e código com pelo menos dois usos reais.
- `src/app/compartilhado/ficha.ts` e `api-masterkey.ts`: cartão de dados e cliente da API, usados pelas ferramentas de mapa.
- Os mapas são `ui-mapa`, `ui-globo` e `ui-mapa-ruas`, da biblioteca. O último usa o Leaflet, que fica em `dependencies` por isso.
- `src/app/compartilhado/pais.ts`: dados de um país na API, usados pelas duas ferramentas de mapa.
- `src/app/ferramentas/mapa-pais/`: a parte da URL depois do `#` é a única fonte do lugar escolhido e o `id` do título para
  onde a tela vai. `servidor-das-ruas.ts` tem o que todo mapa de ruas recebe, `outro-pais.ts` atende todos os países menos o Brasil, `contornos.ts` lê os arquivos
  de `public/contornos/` e `public/mapas/`, e `desenho-do-pais.ts` projeta e desenha os de `public/mapas/`.
- Limite das divisões no Mapa do país: o último nível é a cidade ou a metrópole. Não crie mapa de bairro, vila, território
  tribal nem de outra região menor. País ou divisão com menos de 500 km² não é subdividido: o clique leva direto às ruas.
- Cidades só sob demanda: fora do Brasil, todo país tem um mapa só, com as divisões, e o clique em uma delas abre as ruas. Outro
  país só recebe o nível das cidades se o usuário do projeto pedir.
- País sem divisões: o que tem menos de 500 km², só divisões menores que isso ou uma divisão só. Nível com um item só é pulado,
  como o do Distrito Federal, que vai direto a Brasília.
- Offline é prioridade: todos os mapas abrem sem internet. Só as imagens das ruas, os contornos das cidades e os dados da API
  precisam dela.
- Os 250 lugares do Mapa-múndi estão em `src/app/compartilhado/paises.ts`, e cada um tem o seu mapa. A fonte é o Natural Earth,
  menos no Brasil (IBGE) e nos lugares de `DO_OPENSTREETMAP`, em `contornos.ts`, que seguem a licença ODbL.
- `src/app/ferramentas/mapa-mundi/mapa-mundi.logica.ts`: lê o SVG plano e recupera dele a latitude e a longitude para o `ui-globo`.
- `src/app/ferramentas/caminho-url/`: `lerSaida` transforma o texto colado em uma `Coleta`, `lerDiagnostico` faz o mesmo com a resposta de
  `diagnostico-url`, da API, e `analisar` só conhece a `Coleta`. A API não alcança endereço interno: o modo do terminal continua necessário.
  Só marque como confirmado o que tem uma assinatura documentada ou vista em uma resposta real.
- `src/app/compartilhado/salvos.ts`: botões Salvar e Carregar de qualquer ferramenta. Ela informa os campos de entrada,
  nunca os resultados, e recebe os mesmos campos de volta.
- `src/app/ferramentas/<slug>/`: componente (só interface), `*.logica.ts` (funções puras, sem Angular) e testes. Uma
  ferramenta não importa outra.
- `scripts/ng.ts`: executa o Angular CLI com a chave da API, lida por `scripts/chave.ts`. É o que `npm start` e `npm run build` usam.
- `scripts/gerar-mapas.ts`: baixa do IBGE os mapas e os contornos do Brasil. Roda à mão, com `npm run mapas`: não edite os
  arquivos gerados. Depois, rode `npm run conferir-coordenadas`.
- `scripts/gerar-mapas-do-mundo.ts`: gera os arquivos de `public/mapas/` com o Natural Earth. Roda à mão, com
  `npm run mapas-do-mundo`: não edite os arquivos gerados. As correções vão em `mapas-do-mundo.tabelas.ts`.
- `scripts/gerar-mapas-do-osm.ts`: baixa do OpenStreetMap o contorno de Mônaco e de mais 14 lugares muito pequenos. Roda à mão,
  com `npm run mapas-do-osm`.
- `scripts/gerar-mapa-mundi.ts`: baixa do Natural Earth o Mapa-múndi e o simplifica com o `mapshaper`. Roda à mão, com
  `npm run mapa-mundi`: não edite o SVG gerado.
- `scripts/gerar-paginas.ts`: pós-build que insere a CSP e cria `<slug>/index.html` e `404.html`.
- `scripts/gerar-pwa.ts`: chamado pelo anterior, cria o manifesto e o `sw.js` com a lista de arquivos do cache.
- `src/service-worker/sw.js`: política de cache, descrita no [README](README.md#aplicativo-instalável-e-cache). Os
  testes estão em `scripts/service-worker.test.ts`.
- `src/app/layout/atualizacao.ts`: registra o service worker, oferece a versão nova em um toast com Atualizar e Depois e,
  após recarregar, mostra "Sistema Atualizado". Nunca recarregue sem a escolha da pessoa.

Para adicionar uma ferramenta, siga o passo a passo do [README](README.md#como-adicionar-uma-ferramenta).

## Interface

- Use `@masterkeymaterial/ui`, com a skill `masterkeymaterial-ui`: a documentação da versão instalada está em
  `node_modules/@masterkeymaterial/ui/docs/`, a começar por `indice.md` e `defeitos-conhecidos.md`. Só crie componente próprio se não
  houver equivalente, e avise. Ao atualizar a biblioteca, rode `npx @masterkeymaterial/ui skill`.
- Sempre que faltar um componente na biblioteca, ou houver uma sugestão para ela, registre em
  [SUGESTOES-UI.md](SUGESTOES-UI.md), com a explicação completa: problema, onde fez falta, entradas, saídas, aparência,
  acessibilidade, exemplo e critério de pronto.
- Em `ui-button`, use `(clicked)`. Em navegação, use um link com `uiButton`, e não um botão.
- Ícone novo entra em `src/app/icones.ts`. As fontes de ícones não são publicadas.
- Use tokens `--sys-*` para cor, espaçamento e raio. Texto em destaque usa `--sys-primary-texto`, que tem contraste AA.
- Página de ferramenta: entrada com foco automático, resultado imediato, botões Copiar e Limpar e erro em
  linguagem clara junto do campo. Os mapas não usam foco automático, porque a entrada principal é o clique.
- Tudo funciona por teclado, com foco visível, e cor nunca é a única informação.

## Cuidados com o build

- Não passe `--base-href` pela linha de comando: no Windows, o Git Bash altera o caminho. O valor está no
  `angular.json`.
- Não renomeie nem deixe de publicar o `sw.js`: quem já visitou o site ficaria preso na versão antiga.
- Não use script inline: a CSP de produção bloqueia.
- Mantenha `spellcheck="false"` e `translate="no"` no `<html>`: corretor e tradutor podem enviar o texto à nuvem.

## Fluxo de cada iteração

1. Valide no site publicado (<https://mkettermann.github.io/dev-tools/>) a lista "A validar" da última versão do
   `CHANGELOG.md`. Se ela ainda não foi publicada, registre isso e mantenha os itens na lista nova. O que falhar é corrigido na versão nova: não se volta a uma versão anterior.
2. Trabalhe direto na `master`: sem forks nem branches de tarefa.
3. Suba a versão a cada iteração com `npm version <patch|minor|major> --no-git-tag-version`.
   Se a ferramenta mudou e tem `atualizadaEm` no `catalogo.ts`, atualize o ano e mês: a data aparece na página.
4. Registre no `CHANGELOG.md`, que é público, o que mudou, o resultado da validação anterior e uma nova lista
   "A validar".
5. Teste localmente e, com a tarefa concluída, faça o commit na `master` sem esperar pedido, já com o changelog.
6. Não faça push: publicar é manual e cabe ao desenvolvedor. O push da `master` inicia a publicação pelo GitHub Actions.
   Termine avisando que o commit está pronto para publicar.

Se houver dúvida ou faltar contexto, pergunte no próprio chat, no início ou durante a execução.

O nome do sistema é **DEV MK Tools**. `dev-tools` continua no repositório, na URL, no `package.json` e no prefixo do
`localStorage`: não renomeie.

## Verificação

Antes de concluir uma mudança, rode `npm test` e `npm run build`.
