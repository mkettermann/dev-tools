# Sugestões para a `@masterkeymaterial/ui`

Defeitos, componentes que faltaram e melhorias percebidas ao usar a biblioteca neste projeto, para quem a mantém. Versão
avaliada: **5.5.0**, em 25/12/2026.

Os itens marcados com **medido** foram reproduzidos no build de produção deste site, com o Chrome. Os demais vêm da leitura do
código publicado no pacote. Quando uma sugestão for atendida, registre a versão da biblioteca na tabela e retire a solução
local, listada em [O que sai daqui](#o-que-sai-daqui-quando-a-biblioteca-mudar).

## Resumo

Prioridade **alta**: perde dado, impede o uso ou falha sem avisar. **Média**: exige código ou CSS local. **Baixa**: conforto.

| Sugestão | Tipo | Prioridade | Situação |
| --- | --- | --- | --- |
| [`ui-copiar`: texto tratado como HTML](#ui-copiar-e-libutilcopy) | Correção | Alta | Aberta |
| [`ui-button`: Espaço, leitor de tela e desabilitado](#ui-button) | Correção | Alta | Aberta |
| [`ui-select`: teclado, foco, busca e ARIA](#ui-select) | Correção | Alta | Aberta |
| [`ui-check-box`: o rótulo não marca](#ui-check-box) | Correção | Alta | Aberta |
| [Modal: foco, largura e fechamento](#modal) | Correção | Alta | Aberta |
| [Foco visível em todos os componentes](#foco-visível) | Correção | Alta | Aberta |
| [Documentação no pacote e skill](#documentação-e-skill) | Documentação | Alta | Aberta |
| [`ui-drawer`: foco e sombra](#ui-drawer) | Correção | Média | Aberta |
| [`ui-skeleton`: anúncios repetidos](#ui-skeleton) | Correção | Média | Aberta |
| [`ui-procurar`: borda, largura e rótulo](#ui-procurar) | Correção | Média | Aberta |
| [Toast: ação, permanência e urgência](#toast) | Melhoria | Média | Aberta |
| [Ícones: peso e nome errado](#ícones) | Melhoria | Média | Aberta |
| [Tokens que faltam](#tokens) | Melhoria | Média | Aberta |
| [Serviço de tema](#serviço-de-tema) | Novo | Média | Aberta |
| [`ui-campo`](#ui-campo) | Componente novo | Média | Aberta |
| [`ui-aviso`](#ui-aviso) | Componente novo | Média | Aberta |
| [`ui-lista-descricao`](#ui-lista-descricao) | Componente novo | Média | Aberta |
| [Botão que é link](#botão-que-é-link) | Melhoria | Média | Aberta |
| [`ui-codigo`](#ui-codigo) | Componente novo | Baixa | Aberta |
| [`ui-button-toggle`: rótulo e tipo](#ui-button-toggle) | Melhoria | Baixa | Aberta |
| [`ui-mapa`](#ui-mapa) | Componente novo | Baixa | Aberta |
| [`ui-globo`](#ui-globo) | Componente novo | Baixa | Aberta |
| [`ui-mapa-ruas`](#ui-mapa-ruas) | Componente novo | Baixa | Aberta |
| [Garantias contra repetição](#garantias-contra-repetição) | Processo | Alta | Aberta |

## Do que este projeto precisa

Estas condições valem para todo componente que usamos. Um componente que não as cumpre acaba refeito aqui.

- **Teclado e leitor de tela.** Tudo funciona sem mouse, com foco visível, e a cor nunca é a única informação.
- **Sem internet.** O site é um aplicativo instalável. Fontes, ícones e estilos vêm do pacote, nunca de uma CDN.
- **CSP restrita.** A de produção tem `default-src 'none'` e `script-src 'self'`. Nenhum componente pode usar script inline,
  `eval` ou endereço externo. `style-src` aceita `'unsafe-inline'`, por causa dos estilos dos componentes.
- **Nada sensível fora da tela.** O usuário cola tokens e chaves. Um componente não pode escrever o conteúdo no console, em
  `title`, na URL nem em armazenamento do navegador, em nenhum nível de log.
- **Dois temas e celular.** Contraste AA nos temas claro e escuro, largura a partir de 320 px e nenhum destaque preso no toque.
- **Angular atual.** Signals, componentes standalone, sem Zone.js e testes com Vitest e jsdom.

## Dores que já tivemos

O que já custou correção ou código extra, segundo o [CHANGELOG](CHANGELOG.md) e o código, e o que evitaria a repetição.

| Versão | O que aconteceu | Como resolvemos | O que evita |
| --- | --- | --- | --- |
| 0.0.0 | O foco do teclado não aparecia nos botões | Regra global com `!important` | [Foco visível](#foco-visível) |
| 0.0.0 | `(clicked)` não responde a Espaço | `(click)` em todos os botões | [`ui-button`](#ui-button) |
| 0.0.0 | O menu do celular não devolve o foco, e a sombra dele aparece com o painel fechado | Código no layout e CSS global | [`ui-drawer`](#ui-drawer) |
| 0.0.0 | O tema piscava ao abrir e não havia serviço para trocá-lo | Script e serviço próprios | [Serviço de tema](#serviço-de-tema) |
| 1.1.0 | Faltavam campo com rótulo e erro, aviso na página e botão Copiar confiável | HTML e CSS próprios | [`ui-campo`](#ui-campo), [`ui-aviso`](#ui-aviso), [`ui-copiar`](#ui-copiar-e-libutilcopy) |
| 1.2.0 | O aviso de versão nova precisava de dois botões e de ficar na tela | Faixa própria, retirada na 1.12.0 | [Toast](#toast) |
| 1.3.0 | O modal abria estreito e fora do centro, e não devolvia o foco | CSS global e 20 linhas de código | [Modal](#modal) |
| 1.5.0 | O foco da lista contornava só o texto, e não o campo | CSS global | [`ui-select`](#ui-select) |
| 1.8.0 | O foco da busca aparecia quadrado e cortado | CSS global sobre classes internas | [`ui-select`](#ui-select) |
| 1.8.0 | Limpar com Enter abria a lista sozinha | [src/app/compartilhado/foco.ts](src/app/compartilhado/foco.ts), com testes | [`ui-select`](#ui-select) |

Quase todas têm a mesma origem: falta teste de teclado e de foco na biblioteca, e nós só descobrimos o comportamento lendo o
código compilado.

## Correções

### `ui-copiar` e `LibUtil.copy`

**Problema.** `LibUtil.copy` recebe um texto e o trata como HTML. O que parece uma tag some do texto copiado. **Medido**, com o
código da função que gera o texto puro:

| Texto original | O que vai para a área de transferência, em texto puro |
| --- | --- |
| `{"a":"<b>oi</b>"}` | `{"a":"oi"}` |
| `List<string> x` | `List x` |
| `a &lt; b` | `a < b` |

Além disso:

- A falha não é informada. Se a cópia alternativa por `execCommand` falhar, `copyPlainText` só registra no log, e o `ui-copiar`
  mostra "Copiado" e emite `copiado(true)`.
- A cópia alternativa seleciona no máximo 99.999 caracteres e corta o resto sem avisar.
- Com o nível de log 1, o texto copiado vai para o console.
- O botão interno usa `(clicked)`, com o defeito descrito em [`ui-button`](#ui-button).

**Onde fez falta.** Decodificador de JWT e fichas dos mapas. Uma ferramenta para desenvolvedores não pode alterar o que copia.
Usamos `ui-button` com `navigator.clipboard.writeText`.

**Sugestão.**

- `LibUtil.copy(texto)` usa `writeText` e nunca passa o texto por `innerHTML`. Copiar com formatação fica só em `copyHtml`, que
  recebe HTML de propósito, com o texto puro como segundo parâmetro.
- As funções rejeitam a promessa quando nada foi copiado, e o conteúdo não vai para o log em nenhum nível.
- `ui-copiar` ganha a entrada `tipo` (`ITipoBotao`), hoje fixa em `fill` ou `icon`, e `rotuloFalha`, mostrado e anunciado quando a
  cópia falha.
- `texto` aceita também `() => string | Promise<string>`, para montar textos grandes só no clique.

**Pronto quando.** O texto copiado é idêntico ao original, byte a byte, com `<`, `&`, aspas, emoji, quebras de linha e mais de
100.000 caracteres; e, com a permissão negada, `copiado` emite `false` e a tela mostra a falha.

### `ui-button`

**Problema.** `clicked` nasce de um `<span>` que cobre o botão, e não do próprio `<button>`. Por isso:

- **Espaço não dispara `clicked`.** **Medido** no X do modal: com Espaço, ele continua aberto.
- **Um clique programático não dispara `clicked`.** **Medido** com `button.click()`. É também o que leitores de tela e controle
  por voz costumam gerar: o botão recebe o clique, e nada acontece.
- **Enter dispara ao soltar a tecla**, e não ao pressionar, como no `click` nativo. Misturar os dois causa ações duplas ou
  adiantadas, como a do [`ui-select`](#ui-select).
- **O `(click)` nativo dispara com o botão desabilitado.** **Medido:** `disabled` põe `pointer-events: none` no `<button>`, o clique
  cai no `<ui-button>`, e quem usa `(click)` é avisado. Assim, nenhuma das duas saídas é segura: uma ignora o Espaço, a outra
  ignora o `disabled`. Aqui, repetimos a condição dentro de cada método.

O defeito se espalha para os componentes que usam `(clicked)` por dentro: `ui-copiar`, `ui-procurar`, `ui-toolbar`, `ui-arquivos`,
`ui-fases`, `ui-mapeamento`, `ui-datapicker`, `ui-timepicker`, `ui-data-nav`, `ui-agenda`, os três calendários e o modal.

**Sugestão.**

- Escutar `(click)` no `<button>` e emitir `clicked` a partir dele. O navegador já cobre mouse, toque, Enter, Espaço e tecnologia
  assistiva. Retirar o `(keyup.Enter)` e deixar o `<span>` só para o efeito visual.
- Com `disabled`, aplicar `pointer-events: none` ao `<ui-button>` inteiro.
- Métodos públicos `focus()` e `blur()`. Hoje buscamos o `<button>` interno com `querySelector` em três lugares.
- Entrada `type` (`'button' | 'submit' | 'reset'`), para enviar formulário com Enter.
- Entrada `carregando`, que mantém a largura e o foco, marca `aria-busy` e ignora novos cliques.
- Entradas `ariaExpanded`, `ariaControls`, `ariaHaspopup` e `ariaDescribedby`, no `<button>`, e não no elemento externo.
- Em desenvolvimento, avisar no console quando um botão `icon` não tiver `ariaLabel`.

**Pronto quando.** `clicked` e `(click)` disparam uma única vez com mouse, toque, Enter, Espaço e `button.click()`, e nenhuma vez com
o botão desabilitado.

### `ui-select`

É o componente mais importante para nós: nos mapas, a lista é o único caminho de quem não usa mouse. Ela tem de 250 itens, no
Mapa-múndi, a 853, nas cidades de Minas Gerais.

**Problemas de teclado e leitor de tela.**

- **Segurar a seta não percorre a lista.** O componente escuta `keyup`. **Medido:** 10 repetições avançam uma opção.
- **O leitor de tela não anuncia a opção marcada.** **Medido:** a busca não tem `role="combobox"`, `aria-controls` nem
  `aria-activedescendant`, e as opções não têm `id`. Não dá para saber o que o Enter vai escolher.
- **Enter com um só resultado não escolhe.** **Medido:** digitar "japao" deixa só o Japão, e Enter fecha a lista sem escolher nada.
- **Espaço não abre a lista.** **Medido.** É o esperado em um campo somente leitura com `role="combobox"`.
- **O fim de um Enter dado em outro lugar abre a lista.** O botão Limpar age ao pressionar e leva o foco ao campo. Ao soltar a
  mesma tecla, o `keyup` abre a lista. Contornamos com 40 linhas em [foco.ts](src/app/compartilhado/foco.ts).
- **Esc fecha mais do que deveria.** O evento segue até o documento, onde o `ui-modal-outlet` escuta. Dentro de um modal, um Esc
  fecha a lista e o modal.
- Faltam Home, End, Page Up e Page Down.

**Problemas visuais.**

- **O foco contorna só o texto.** O `<input>` interno não ocupa o campo todo, e a seta fica de fora.
- **Não há borda.** O campo se confunde com texto comum.
- **O foco da busca é cortado** pelo `overflow: hidden` do painel, que tem cantos arredondados.
- **A busca usa `--sys-surface-container-low`, que não existe** na folha de estilos. **Medido.** O fundo e a barra de rolagem perdem a
  cor prevista.
- **"Nada selecionado" parece um valor escolhido.** `textEmpty` entra como valor do campo, com a mesma cor, e `placeholder` nunca
  aparece. O padrão está fixo em português, fora do `UiI18nService`, que já tem o texto.

**Problemas de busca e desempenho.**

- **O destaque some com acento.** **Medido:** "japao" destaca "Japão"; "japão" encontra, mas não destaca. Só o texto do item perde os
  acentos antes da comparação.
- **O nome da opção é tratado como HTML**, por `[innerHTML]`. Um nome com `<` perde o trecho.
- **Todas as opções vão para o DOM.** **Medido:** 250 nós no Mapa-múndi. Cada seta refaz a lista inteira.

**Sugestão.**

| Entrada ou método | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `rotulo` | `string` | nenhum | Rótulo visível, ligado ao campo. Sem ele, `ariaLabel` é obrigatório |
| `limpavel` | `boolean` | `false` | Botão de limpar no campo, com nome próprio. Emite `undefined` e devolve o foco sem abrir a lista |
| `textEmpty` | `string` | texto do `UiI18nService` | Mostrado como dica, com cor própria, e não como valor |
| `erro` e `dica` | `string` | nenhum | Texto junto do campo, com `aria-describedby` e `aria-invalid` |
| `carregando` | `boolean` | `false` | Mostra que as opções estão chegando, sem trocar a altura |
| `focus()` | método | | Leva o foco ao campo sem abrir a lista |
| `opened` | `output<boolean>` | | A lista abriu ou fechou |

- Tratar as teclas em `keydown`, com `preventDefault` e `stopPropagation` só quando a tecla for usada.
- Marcar sozinho o primeiro resultado da busca, para Enter escolhê-lo.
- Seguir o padrão [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) do W3C, com `aria-activedescendant`.
- Desenhar borda e contorno no componente, em volta do campo inteiro. Na busca, contornar por dentro do painel, com a lupa.
- Destacar o trecho com nós de texto e `<mark>`, sem `innerHTML`, comparando os dois lados sem acento.
- Tornar o tipo genérico: `UiSelect<K extends string | number>`, com `valueChange` emitindo `K | undefined`. Hoje o tipo mistura texto,
  número e listas, limpar emite `''`, e cada tela precisa conferir o valor recebido.
- Desenhar só as opções visíveis a partir de 100 itens, mantendo `aria-setsize` e `aria-posinset`.
- No celular, não abrir o teclado sozinho: ele cobre metade da lista.

**Pronto quando.** Dá para escolher uma cidade entre 853 só com o teclado, ouvindo cada opção; segurar a seta percorre a lista; há um
único contorno de foco, sem cortes e com contraste de pelo menos 3:1 nos dois temas; focar por código nunca abre a lista; e quem
usa o componente não precisa de CSS nem de código para isso.

### `ui-check-box`

**Problema.** Clicar no texto não marca a opção. **Medido** em "O segredo está em Base64", no Decodificador de JWT: só a caixa, de
22 px, responde. No celular, o alvo é pequeno, e o texto parece quebrado.

Além disso, falta ligar uma explicação ao campo com `aria-describedby`, e `hasDash` só muda o desenho, sem
`aria-checked="mixed"`.

**Sugestão.** Usar um `<input type="checkbox">` dentro de um `<label>`, com o desenho por cima. O navegador resolve clique no texto,
Espaço, formulário e estado misto. Acrescentar as entradas `dica` e `erro` e área de toque de pelo menos 24 px, idealmente 44 px.

**Pronto quando.** Clicar em qualquer ponto do texto alterna a opção uma única vez, e um link dentro do texto continua sendo só
um link.

### Modal

**Problemas.**

- **O foco não volta** a quem abriu o modal, por nenhum dos caminhos de fechamento.
- **O modal encolhe e sai do centro.** **Medido:** com conteúdo curto, ele fica com 239 px, encostado à esquerda de um painel de
  520 px. O `ui-modal-box` não declara largura.
- **Esc depende do `ui-modal-outlet`.** Quem esquece o componente perde o Esc, sem aviso.
- **O X e as `acoes` ignoram Espaço e leitor de tela**, por usarem `(clicked)`. **Medido.** Por isso, pomos os botões no conteúdo.
- **`open()` devolve só um identificador.** Para saber que o modal fechou, observamos a lista `modais` com um `effect`.
- **O modal continua aberto ao trocar de rota.**

**Onde fez falta.** Botões Salvar e Carregar. A solução local está em
[src/app/compartilhado/salvos.ts](src/app/compartilhado/salvos.ts) e em [src/styles.css](src/styles.css).

**Sugestão.** Um método novo, `abrir()`, para não quebrar quem usa `open()`:

```ts
const modal = this.modal.abrir<string>({
  titulo: 'Salvar',
  conteudo: this.modalSalvar(),
  focoInicial: '#nome',
  devolverFoco: true, // padrão; aceita também um elemento ou uma função
  fecharAoNavegar: true, // padrão
});
const nome = await modal.fechado; // undefined por Esc, X ou clique fora
```

- `devolverFoco` com função cobre o caso em que o botão de origem ficou desabilitado ou sumiu. Aqui, acontece ao excluir tudo.
- Tratar Esc em `overlayRef.keydownEvents()`, só no modal de cima, sem depender do `ui-modal-outlet`.
- `rodape` como `TemplateRef`, para os botões ficarem fixos enquanto o conteúdo rola.
- `role="alertdialog"` em `confirmar()`, com o foco inicial em Cancelar quando o tema for `error`.
- `:host { display: block; width: 100% }` no `ui-modal-box`.

**Pronto quando.** Depois de fechar por Esc, X, clique fora, ação ou código, o foco volta ao lugar certo; Tab não sai do modal; ele
fica centralizado com qualquer conteúdo; e dois modais abertos fecham um por vez.

### Foco visível

**Problema.** O foco nativo da biblioteca é quase invisível. **Medido**, sem a nossa regra global: no botão `icon`, o contorno é
transparente e não há outra mudança perceptível; no `outlined`, é a mesma borda de sempre, com um leve brilho. `ui-select`,
`ui-select-async`, `ui-procurar`, `ui-drop-zone` e `ui-tree` usam `outline: none` em algum elemento.

A solução local é um `:focus-visible` com `!important`, que precisa de exceções para os campos compostos.

**Sugestão.** Uma regra única para toda a biblioteca, com tokens:

```css
:focus-visible {
  outline: var(--sys-foco-largura, 2px) solid var(--sys-foco-cor, var(--sys-primary-texto));
  outline-offset: var(--sys-foco-distancia, 2px);
}
```

Nos campos compostos, a regra vai para o elemento externo, com `:has(:focus-visible)`. Nenhum componente usa `outline` como borda:
hoje o `outlined` faz isso, e borda e foco disputam a mesma propriedade.

**Pronto quando.** Percorrer com Tab a página de demonstração mostra sempre um único contorno, com pelo menos 3:1 de contraste nos
dois temas e no modo de alto contraste do sistema.

### `ui-drawer`

**Problemas.**

- O foco não entra no painel ao abrir nem volta ao fechar, e o Tab alcança a página atrás, apesar do `aria-modal="true"`.
- A sombra do painel fechado aparece na borda da tela. **Medido:** ele termina na posição 0, com a sombra ativa.
- `fechado` não dispara quando `aberto` muda por código. Aqui, o botão Fechar menu precisa devolver o foco
  por conta própria.
- A página atrás continua rolando.

**Sugestão.** Prender o foco, como no modal, com as mesmas opções `focoInicial` e `devolverFoco`. Tirar a sombra com o painel fechado.
Emitir `fechado` em qualquer fechamento, uma única vez, com o motivo (`'esc' | 'fora' | 'codigo'`). Bloquear a rolagem. Oferecer um
título com botão de fechar já pronto.

**Pronto quando.** O layout deste site funciona sem `inert`, sem `afterNextRender` e sem CSS para o painel.

### `ui-skeleton`

**Problema.** Cada bloco tem `role="status"` e `aria-busy="true"`. A ficha de um país tem 19 campos e cria 19 regiões anunciadas,
sem texto nenhum.

**Sugestão.** `aria-hidden="true"` por padrão. Só com `ariaLabel` o bloco vira `role="status"`. A documentação explica que quem
anuncia é a região em volta, uma vez.

**Pronto quando.** Carregar uma ficha gera um único anúncio.

### `ui-procurar`

**Problemas.** O campo tem 200 px fixos e 19 px de altura (**medido**), não tem borda nem foco próprio, e o nome para leitores de tela
vem do `placeholder`. O X usa `(clicked)`. "Buscar" e "Limpar" estão fixos em português.

**Onde fez falta.** Busca da página inicial, com 8 linhas de CSS em [src/app/inicio/inicio.css](src/app/inicio/inicio.css).

**Sugestão.** Mesma aparência e altura do `ui-select`. Largura do espaço disponível. Entradas `rotulo`, `ariaLabel`, `atraso` (em ms,
para buscas remotas) e `total`, que anuncia "3 resultados". `type="search"` e método `focus()`. Esc só é consumido quando há texto
para limpar.

**Pronto quando.** A busca da página inicial funciona sem CSS local.

### Toast

**Problemas.** Todo toast usa `role="alert"`, que interrompe a leitura, até para "Dados copiados". O tempo só para com o mouse, e
não com o foco. Não há botão de ação, e por isso o aviso de versão nova da 1.2.0 virou uma faixa própria.

**Sugestão.**

- `role="status"` para `success` e `info`, e `role="alert"` para `error` e `warning`, em regiões que já existem na página antes da
  mensagem. Criar a região junto com o texto faz alguns leitores de tela ignorarem o primeiro aviso.
- `acoes: { label: string; callback: () => void }[]`, com até duas. Com ação, a duração padrão é `0`, que mantém o toast aberto.
- Pausar também com o foco e com a aba em segundo plano.
- `chave`, para substituir um toast em vez de empilhar cópias iguais.
- Respeitar `env(safe-area-inset-bottom)` e ocupar a largura toda no celular.
- Avisar no console, em desenvolvimento, se não houver `ui-toast-container`.

**Pronto quando.** Dá para refazer com o toast o aviso "Há uma versão nova", com Atualizar e Agora não, usável só com o teclado.

### `ui-button-toggle`

**Problema.** Não há entrada `ariaLabel`: funciona pôr `aria-label` no elemento, mas isso não está escrito em lugar nenhum. O valor é
`string | number | null`, e o signal da tela precisa do mesmo tipo largo, mesmo com só duas opções.

**Sugestão.** Entrada `ariaLabel`, tipo genérico pela `chave` das opções e ícone por opção.

**Pronto quando.** `signal<'esfera' | 'plano'>('esfera')` funciona em `[(valor)]` sem conversão.

## Fundação

### Ícones

**Problemas.**

- **Peso.** Usamos menos de 30 ícones e levamos os 3.459. O mapa de nomes ocupa 124 kB dos 659 kB do JavaScript inicial (24 kB dos
  180 kB comprimidos). O CSS dos ícones soma mais 159 kB, e as fontes, 438 kB. **Medido.** O `UiIcon` usa o mapa inteiro, e por isso
  o build não consegue descartar nada.
- **Duas famílias misturadas.** 1.409 nomes levam ao Font Awesome, que deixamos fora do cache para economizar 307 kB. Um nome errado
  funciona no desenvolvimento e some sem internet.
- **Nome inexistente não avisa.** `iconeNome` aceita qualquer texto e mostra um espaço vazio. Temos um teste só para isso.

**Sugestão.**

- Ícones em SVG, registrados por quem usa, como já fazem outras bibliotecas:

  ```ts
  import { iconeChave, iconeMapa } from '@masterkeymaterial/ui/icones';
  provideUiIcones([iconeChave, iconeMapa]);
  ```

- Os ícones usados dentro dos componentes vêm embutidos neles.
- As fontes continuam disponíveis em arquivos CSS separados: `css/masterkey.css` (só tokens), `css/icones-bi.css` e
  `css/icones-fa.css`.
- Em desenvolvimento, avisar no console quando o nome não existir. `iconeNome` usa um tipo com sugestão automática.

**Pronto quando.** Um site que usa 30 ícones publica só esses 30 e nenhuma fonte de ícones.

### Tokens

**Problema.** Não há cor para borda de campo, e as cores semânticas não servem para texto nem ícone em um dos temas. Contraste
calculado a partir da folha de estilos, sobre `--sys-background`:

| Token | Claro | Escuro | Mínimo |
| --- | --- | --- | --- |
| `--sys-outline`, como borda de campo | 1,14 | 1,19 | 3 |
| `--sys-primary`, usado na seta do `ui-select` | 4,74 | 2,25 | 3 |
| `--sys-error`, como ícone | 2,97 | 3,60 | 3 |
| `--sys-warning`, como ícone | 1,77 | 6,01 | 3 |
| `--sys-success`, como ícone | 1,65 | 6,46 | 3 |
| `--sys-info`, como ícone | 2,35 | 4,54 | 3 |
| `--sys-primary-texto` | 8,43 | 5,36 | 4,5 |
| `--sys-on-surface-variant`, que usamos como borda | 7,44 | 8,17 | 3 |

**Sugestão.**

- `--sys-borda-campo`, com pelo menos 3:1. Usamos `--sys-on-surface-variant` no lugar.
- `--sys-error-texto`, `--sys-warning-texto`, `--sys-success-texto` e `--sys-info-texto`, no molde do `--sys-primary-texto`.
- `--sys-warning-container`, `--sys-success-container` e `--sys-info-container`, com os pares `on-`, como já existe para erro.
- `--sys-foco-cor`, `--sys-foco-largura` e `--sys-foco-distancia`, descritos em [Foco visível](#foco-visível).
- `--sys-fonte-codigo`, para tokens, JSON e chaves.
- `--sys-camada-topo`, `--sys-camada-painel`, `--sys-camada-modal` e `--sys-camada-toast`, para topo fixo, mapa e painéis não
  disputarem `z-index`.
- Uma classe pública `sr-only`. Ela existe dentro de cinco componentes, e nós temos mais duas cópias.
- Definir ou trocar `--sys-surface-container-low`, usado e inexistente.

**Pronto quando.** Um teste calcula o contraste de cada par nos dois temas, e outro falha se um componente usar um token que não
existe.

### Serviço de tema

**Problema.** A biblioteca traz as classes `light-theme` e `dark-theme`, mas cada projeto refaz a troca, a preferência do sistema e
o script que evita a tela piscar. Aqui são [src/app/layout/tema.ts](src/app/layout/tema.ts) e
[public/tema-inicial.js](public/tema-inicial.js).

**Sugestão.**

- `UiTemaService`, com `preferencia` (`'claro' | 'escuro' | 'sistema'`), `atual` (signal somente leitura) e `alternar()`.
- O armazenamento vem de quem usa. Neste projeto, só um arquivo pode acessar o `localStorage`, com prefixo próprio:

  ```ts
  provideUiTema({ ler: () => lerPreferencia('tema'), guardar: (valor) => guardarPreferencia('tema', valor) });
  ```

- Um `tema-inicial.js` pronto no pacote, em arquivo separado, porque a CSP bloqueia script inline, com a chave configurável por
  atributo: `<script src="tema-inicial.js" data-chave="dev-tools:tema"></script>`.
- Sem classe no `<html>`, seguir `prefers-color-scheme` só com CSS. Hoje, o padrão é sempre o claro.

**Pronto quando.** A tela não pisca ao recarregar no tema escuro, também com o armazenamento bloqueado, e trocar o tema do sistema
com a página aberta tem efeito para quem não escolheu um.

## Componentes que faltam

### `ui-campo`

**Problema.** `mkm-field` e `mkm-textarea` já existem, mas `mkm-field` exige um campo do Signal Forms, demais para uma tela com um ou
dois textos. O `mkm-textarea` também não permite desligar o preenchimento automático nem o corretor, que podem guardar ou enviar
um token.

**Onde fez falta.** Token e chave no Decodificador de JWT, e nome no modal Salvar, cada um com o próprio rótulo, erro e CSS.

**O que faz.** Junta rótulo, controle, dica e erro. Recebe um `<input>`, um `<textarea>` ou um componente da biblioteca e cuida de
`id`, `for`, `aria-describedby` e `aria-invalid`.

| Entrada | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `rotulo` | `string` | obrigatória | Rótulo visível |
| `opcional` | `boolean` | `false` | Acrescenta "(opcional)" ao rótulo |
| `dica` | `string` | nenhum | Texto de apoio |
| `erro` | `string \| null` | `null` | Mensagem junto do campo, anunciada sem roubar o foco. Marca `aria-invalid` |
| `codigo` | `boolean` | `false` | Fonte monoespaçada e quebra de texto longo |
| `sensivel` | `boolean` | `false` | Aplica `autocomplete="off"`, `autocapitalize="off"`, `spellcheck="false"` e `translate="no"` |

**Exemplo.**

```html
<ui-campo rotulo="Token" [erro]="erro()" codigo sensivel>
  <textarea uiControle rows="5" [value]="token()" (input)="token.set($event.target.value)"></textarea>
</ui-campo>
```

As entradas `autocomplete`, `autocapitalize`, `spellcheck` e `rows` também devem existir em `mkm-text` e `mkm-textarea`.

**Pronto quando.** Clicar no rótulo foca o campo, o leitor de tela lê rótulo, dica e erro, a altura não pula quando o erro aparece e
um token de 5.000 caracteres não cria rolagem lateral.

### `ui-aviso`

**Problema.** Não há mensagem fixa na página. O toast some, e o `ui-empty-state` ocupa a tela.

**Onde fez falta.** Validade e assinatura no Decodificador de JWT, e erro da API nas fichas e nos mapas, com três soluções diferentes.

| Entrada | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `tipo` | `'info' \| 'success' \| 'warning' \| 'error'` | `'info'` | Cor e ícone, sempre juntos |
| `titulo` | `string` | nenhum | Primeira linha em destaque |
| `anunciar` | `'nao' \| 'educado' \| 'urgente'` | `'nao'` | Sem `role`, `status` ou `alert` |
| `fechavel` | `boolean` | `false` | Mostra o X e emite `fechado` |

O texto vai no conteúdo, e `[slot=acao]` recebe botões, como Tentar de novo.

**Exemplo.**

```html
<ui-aviso tipo="error" anunciar="urgente">
  {{ erro.message }}
  <ui-button slot="acao" iconeNome="arrow-clockwise" (clicked)="recarregar()">Tentar de novo</ui-button>
</ui-aviso>
```

**Pronto quando.** O tipo é entendido sem cor, também pelo leitor de tela ("Erro: ..."), e o contraste do texto é AA nos dois temas.

### `ui-lista-descricao`

**Problema.** Não há componente para mostrar pares de rótulo e valor, comuns em telas de detalhe. O `ui-table` serve para
várias linhas com as mesmas colunas, não para os campos de um único registro.

**Onde fez falta.** Resumo do Decodificador de JWT e fichas do Mapa-múndi e do Mapa do país
([src/app/compartilhado/ficha.ts](src/app/compartilhado/ficha.ts)), cada solução com o próprio `<dl>` e o próprio CSS.

**O que faz.** Mostra os pares em um `<dl>` semântico. Durante o carregamento, os rótulos continuam na tela, e cada valor
vira um `ui-skeleton` da mesma altura, para o conteúdo não pular quando chegar.

| Entrada | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `itens` | `{ rotulo: string; valor?: string \| number \| null; copiavel?: boolean }[]` | obrigatória | Pares, na ordem da tela |
| `disposicao` | `'empilhada' \| 'lado-a-lado'` | `'empilhada'` | `lado-a-lado` volta a empilhar se faltar largura |
| `loading` | `boolean` | `false` | Troca os valores por `ui-skeleton` e marca `aria-busy`, com um único anúncio para a lista toda |
| `textoVazio` | `string` | `'Não informado'` | Usado quando `valor` é nulo ou vazio |
| `larguraMinimaColuna` | `string` | nenhuma | Distribui os pares em colunas quando há largura. No Mapa-múndi, usamos `240px` |
| `divisoria` | `boolean` | `true` | Linha entre os pares |

Um template opcional, `#valorTemplate`, recebe o item, para valores com link, `ui-tag` ou ícone. Com `copiavel`, o valor
ganha um `ui-copiar`.

**Exemplo.**

```html
<ui-lista-descricao [itens]="campos()" [loading]="consulta.isLoading()" />
```

**Pronto quando.** Valores longos quebram a linha sem criar rolagem lateral, zero é mostrado como valor, e não como
vazio, e a altura não muda entre o carregamento e o resultado de uma linha.

### Botão que é link

**Problema.** `ui-button` só gera `<button>`. Uma navegação com aparência de botão não abre em nova aba, não mostra o endereço e é
anunciada errado. Por isso, o menu usa links com CSS próprio, e Ir para o país, no Mapa-múndi, é um botão que chama o roteador.

**Sugestão.** Uma diretiva com a mesma aparência, sobre o elemento nativo:

```html
<a uiButton tipo="outlined" iconeNome="arrow-right" routerLink="/mapa-pais" [queryParams]="{ pais: codigo() }">
  Ir para o país
</a>
```

Também resolve a lista de itens salvos, que hoje usa um `<button>` com duas linhas de texto e CSS próprio.

**Pronto quando.** Clique do meio, Ctrl+clique e "copiar endereço do link" funcionam, e `ariaCurrentWhenActive` do roteador é
respeitado no estilo.

### `ui-codigo`

**Problema.** Não há bloco de código ou JSON com botão de copiar, comum em ferramentas para desenvolvedores.

**Onde fez falta.** Conteúdo e cabeçalho do token. As próximas ferramentas de texto devem precisar do mesmo.

| Entrada | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `texto` | `string` | obrigatória | Mostrado como texto, nunca como HTML |
| `titulo` | `string` | nenhum | Cabeçalho, também usado no nome do botão: "Copiar cabeçalho" |
| `linguagem` | `'texto' \| 'json'` | `'texto'` | Realce simples, sem biblioteca externa |
| `quebrarLinha` | `boolean` | `true` | Quebra ou rolagem lateral. Com rolagem, o bloco recebe foco |
| `alturaMaxima` | `string` | `'none'` | Rolagem vertical para textos longos |

**Pronto quando.** O texto copiado é idêntico ao recebido, e 1 MB de JSON não trava a página.

### `ui-mapa`

**Problema.** Não há componente para mostrar um mapa com regiões clicáveis. O `ui-chart` não cobre mapas.

**Onde fez falta.** Ferramentas Mapa-múndi e Mapa do país, esta com três mapas na mesma tela e até 853 regiões em um deles.
A solução local é o componente [src/app/compartilhado/mapa.ts](src/app/compartilhado/mapa.ts), com um `ui-select` ao lado
para uso pelo teclado.

**O que faz.** Desenha regiões a partir dos caminhos recebidos, destaca a região sob o ponteiro e a escolhida, e avisa
qual foi escolhida. O desenho vem de quem usa: a biblioteca não precisa embutir mapas nem saber de países, e o mesmo
componente serve para estados, plantas de loja ou assentos.

| Entrada | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `regioes` | `{ codigo: string; nome: string; desenho: string; grupo?: string; tema?: ITiposTema; disabled?: boolean }[]` | obrigatória | `desenho` é o atributo `d` do `<path>`; `grupo` reúne regiões, como os países de um continente |
| `viewBox` | `string` | obrigatória | Área do desenho |
| `ariaLabel` | `string` | obrigatória | Nome do mapa para leitores de tela |
| `value` | `model<string \| undefined>` | `undefined` | Código da região escolhida |
| `grupoEscolhido` | `string \| undefined` | grupo da região escolhida | Destaca um grupo sem depender da região, como quando o lugar escolhido é só um ponto |
| `ponto` | `{ x: number; y: number } \| null` | `null` | Marca um lugar pequeno demais para se ver, no sistema do `viewBox` |
| `quadro` | `string \| null` | `null` | Moldura tracejada, no formato do atributo `d`, para partes desenhadas fora do lugar, como ilhas distantes |
| `alturaMaxima` | `string` | `'none'` | Limite de altura, para mapas quase quadrados caberem na tela |
| `valores` | `Record<string, number>` | nenhum | Colore as regiões por intensidade, com `--sys-chart-seq-*` |
| `zoom` | `boolean` | `false` | Botões de aproximar, afastar e voltar ao início, roda do mouse e gesto de pinça |
| `loading` | `boolean` | `false` | Mostra um `ui-skeleton` no formato do mapa |

| Saída | Tipo | Quando |
| --- | --- | --- |
| `valueChange` | `string \| undefined` | A região escolhida mudou |
| `regiaoClicada` | `string` | Houve um clique, mesmo na região já escolhida. Serve para avançar para outro mapa |
| `regiaoFocada` | `string \| undefined` | O ponteiro ou o foco entrou em uma região ou saiu dela |

**Aparência.** Só tokens `--sys-*`, para acompanhar os temas claro e escuro. A região escolhida tem cor e contorno, para
a cor não ser a única informação. O contorno é desenhado por cima, senão as regiões vizinhas o cobrem, e usa
`vector-effect: non-scaling-stroke`, para não engrossar com o zoom.

Com `grupo`, escolher uma região tinge o grupo dela com 15% da cor principal, e passar o ponteiro clareia o grupo em 15%, só em
`@media (hover: hover)`: no toque, o destaque ficaria preso depois de escolher. A região escolhida e a que está sob o ponteiro continuam com o destaque próprio.

**Acessibilidade.** O mapa é uma única parada do Tab. As setas vão para a região mais próxima naquela direção, digitar
vai para a região pelo nome, e Enter ou Espaço escolhe. O nome aparece em uma dica visual, também ao focar, e é lido pelo
leitor de tela. Regiões pequenas precisam de uma área de toque maior que o desenho. O `ponto` tem o mesmo tamanho em
pixels em qualquer escala.

**Exemplo.**

```html
<ui-mapa ariaLabel="Mapa-múndi" viewBox="0 0 900 441" [regioes]="paises" [(value)]="codigo" zoom />
```

**Pronto quando.** Escolher funciona por mouse, toque e teclado; 900 regiões não travam a página; o contraste entre
regiões e fundo é de pelo menos 3:1 nos dois temas; regiões minúsculas, como o Vaticano e o Distrito de Colúmbia, podem ser
escolhidas e ficam visíveis; e sem `regioes` aparece um `ui-empty-state`.

### `ui-globo`

**Problema.** Não há componente para mostrar regiões clicáveis em uma esfera.

**Onde fez falta.** Mapa-múndi. A solução local é
[src/app/ferramentas/mapa-mundi/globo.ts](src/app/ferramentas/mapa-mundi/globo.ts), em SVG e sem biblioteca 3D.

**O que faz.** Mostra as regiões do lado da frente em uma esfera que gira ao arrastar. Escolher uma região a traz para o
centro.

| Entrada | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `regioes` | `{ codigo: string; nome: string; aneis: [longitude: number, latitude: number][][]; grupo?: string }[]` | obrigatória | Contornos em graus |
| `ariaLabel` | `string` | obrigatória | Nome do globo para leitores de tela |
| `value` | `model<string \| undefined>` | `undefined` | Código da região escolhida |
| `ponto` | `{ latitude: number; longitude: number }` | nenhum | Marca um lugar sem desenho |
| `zoomMaximo` | `number` | `6` | Limite dos botões de aproximar |

| Saída | Tipo | Quando |
| --- | --- | --- |
| `valueChange` | `string \| undefined` | A região escolhida mudou |

**Aparência.** Tokens `--sys-*`, meridianos e paralelos discretos, brilho de um lado e sombra na borda. Os destaques são os
mesmos do `ui-mapa`.

**Interação.** Até 5 pixels de movimento é clique; acima disso, é arraste, que continua com o ponteiro fora da esfera
(`setPointerCapture`). No toque, arrastar gira a esfera em vez de rolar a página (`touch-action: none`), e por isso precisa
sobrar página em volta.

**Acessibilidade.** Uma parada do Tab: as setas giram, e mais e menos mudam o zoom. Uma lista ao lado escolhe a região. Com
`prefers-reduced-motion`, o giro até a região é imediato, e a esfera nunca gira sozinha.

**Exemplo.**

```html
<ui-globo ariaLabel="Globo terrestre" [regioes]="paises" [(value)]="codigo" />
```

**Pronto quando.** Soltar o ponteiro depois de girar não escolhe uma região, regiões cortadas pelo horizonte terminam na
borda, as regiões crescem junto com a esfera ao aproximar (na 1.10.0 nosso mapa ficou menor que o fundo, e países saíam do
alcance do clique), e o giro se mantém fluido com 250 lugares, também em celular.

### `ui-mapa-ruas`

**Problema.** Não há componente para mostrar uma área sobre um mapa de ruas. Quem precisa usa o Leaflet direto e refaz
estilo, tradução, tratamento de erro e limpeza.

**Onde fez falta.** Último nível do Mapa do país. A solução local é
[src/app/ferramentas/mapa-pais/ruas.ts](src/app/ferramentas/mapa-pais/ruas.ts).

**O que faz.** Mostra as ruas, desenha contornos e um ponto por cima e enquadra tudo ao abrir. O Leaflet seria uma
dependência opcional, baixada só quando o componente aparece, com o CSS dele junto e sem CDN.

| Entrada | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `areas` | `{ codigo: string; nome: string; aneis: [number, number][][] }[]` | `[]` | Contornos em latitude e longitude |
| `value` | `string \| undefined` | `undefined` | Código da área em destaque |
| `ponto` | `[number, number] \| null` | `null` | Lugar marcado |
| `limites` | `[[number, number], [number, number]] \| null` | maior parte de cada área | O que enquadrar ao abrir. Com todas as partes, Vitória apareceria minúscula, por causa da ilha da Trindade |
| `servidor` | `string` | obrigatória | Endereço das imagens, com `{z}`, `{x}` e `{y}` |
| `atribuicao` | `string` | obrigatória | Crédito exigido pelo servidor |
| `referrerPolicy` | `ReferrerPolicy` | `'strict-origin-when-cross-origin'` | O OpenStreetMap recusa pedidos sem a origem |
| `zoomMaximo` | `number` | `19` | Maior nível que o servidor oferece |
| `ariaLabel` | `string` | obrigatória | Nome do mapa para leitores de tela |

| Saída | Tipo | Quando |
| --- | --- | --- |
| `areaClicada` | `string` | Houve um clique em uma área |
| `falha` | `void` | Uma imagem não carregou |

**Aparência.** Contorno com `--sys-primary` e preenchimento de 12%, ou 40% na área em destaque, que também tem traço mais
grosso. As camadas do mapa não passam por cima de topo fixo nem de modal
(`isolation: isolate`). As imagens são claras nos dois temas, e por isso a cor do ponto não muda com o tema.

**Acessibilidade.** Setas movem, mais e menos mudam o zoom, e os botões têm nome em português. A roda do mouse só muda o
zoom depois do clique no mapa, para não prender a rolagem. Sem animação com `prefers-reduced-motion`.

**Exemplo.**

```html
<ui-mapa-ruas ariaLabel="Ruas de Curitiba" [areas]="areas" [ponto]="sede" [servidor]="url" [atribuicao]="credito" />
```

**Pronto quando.** O mapa abre enquadrado, funciona por mouse, toque e teclado, mantém os contornos quando as imagens
falham e não deixa nada na memória ao sair da página.

## Garantias contra repetição

Corrigir cada defeito não basta: a mesma causa atingiu mais de dez componentes. Estas garantias valem mais que qualquer item
isolado.

1. **Teste de teclado em navegador real, para cada componente interativo.** Mouse, toque, Enter, Espaço, Esc, Tab, setas com
   repetição e `elemento.click()`. O jsdom não mostra foco, `pointer-events` nem o clique gerado pelo Espaço.
2. **Contrato de foco.** Tudo o que abre um painel testa para onde o foco vai, se ele fica preso e para onde volta.
3. **Auditoria automática**, com `axe`, nos dois temas, em 320 px e em 1.280 px.
4. **Nada de CSS obrigatório do lado de quem usa.** A página de demonstração usa só a folha da biblioteca. Se precisar de CSS extra,
   é defeito.
5. **Nada de classe interna como contrato.** Hoje dependemos de `.e-select-search`, `.e-select-search-area` e `.drawer-panel`. O que
   precisa ser ajustável vira token ou entrada documentada.
6. **Nomes previsíveis.** Hoje, `value` e `valor`, `options` e `opcoes`, `changed` e `valueChange`, `ariaLabel` e `rotulo` convivem.
   Escolher um padrão, manter o nome antigo como obsoleto e remover só na versão principal seguinte.
7. **`CHANGELOG.md` no pacote**, com seções de mudanças incompatíveis, visuais e de acessibilidade. Da 4.18.0 para a 5.5.0, não há
   como saber o que mudou.
8. **Orçamento de tamanho por componente**, conferido a cada versão.
9. **Apoio aos testes de quem usa**, em `@masterkeymaterial/ui/testes`: `abrirSelect`, `escolher`, `confirmarModal`. Assim, nossos testes
   não dependem do HTML interno.
10. **Validação aqui antes de publicar.** Uma versão prévia (`npm publish --tag next`) permite rodar `npm test` e `npm run build` deste
    projeto antes da versão final.

## Documentação e skill

**Vale a pena pedir?** Sim, mas a documentação vem primeiro e mora na biblioteca. A skill é só um roteiro curto que manda ler a
documentação da versão instalada. Uma skill com a API copiada fica errada na primeira atualização e precisaria ser corrigida em
cada projeto.

**Problema.** O pacote não tem README nem changelog. A única fonte é o arquivo de tipos, com 479 kB, dos quais 176 kB são nomes de
ícones: grande demais para uma pessoa ou um agente ler inteiro. E ele não diz o que mais precisamos: qual componente escolher, como
o foco se comporta e o que não funciona. As dores listadas acima foram descobertas lendo o código compilado.

### O que vai no pacote

```text
@masterkeymaterial/ui/
├── README.md                    instalação, primeiro exemplo e link para o índice
├── CHANGELOG.md
├── docs/
│   ├── indice.md                "preciso de..." → componente → arquivo
│   ├── componentes/ui-select.md um arquivo por componente
│   ├── fundamentos/             tokens, tema, ícones, acessibilidade, CSP e uso sem internet, testes
│   ├── migracao/5-para-6.md
│   └── defeitos-conhecidos.md   defeito, versões afetadas, contorno e versão da correção
└── skills/masterkeymaterial-ui/SKILL.md
```

Os arquivos vão dentro do pacote do npm. Assim, a documentação lida é sempre a da versão instalada, e funciona sem internet.

### O que cada página de componente responde

1. Quando usar, quando não usar e o que usar no lugar.
2. Um exemplo mínimo completo, com os `import`, que compila.
3. Tabelas de entradas, saídas, métodos, espaços de conteúdo e tokens, com tipo e padrão, **geradas do código**.
4. O que é obrigatório em volta, como `ui-toast-container` e `ui-modal-outlet`.
5. Teclado: uma tabela de tecla e efeito. Foco: para onde vai ao abrir e ao fechar.
6. O que o componente anuncia e o que cabe a quem usa.
7. Limites: quantidade de itens, largura mínima e o que fica pesado.
8. Erros comuns, em pares de "evite" e "prefira".
9. Como testar.

Cada página deve ter até cerca de 150 linhas, em português e com exemplos fictícios.

### A skill

O Claude Code procura skills do projeto em `.claude/skills/`, e não em `node_modules`. O pacote pode oferecer um comando que copia o
arquivo, como `npx @masterkeymaterial/ui skill`. Como o texto só aponta para o pacote, a cópia raramente precisa mudar. Para outros
agentes, a mesma orientação cabe em duas linhas do `AGENTS.md`.

```markdown
---
name: masterkeymaterial-ui
description: Implementa e revisa telas Angular com a @masterkeymaterial/ui. Use ao criar ou alterar qualquer
  interface, escolher um componente, atualizar a biblioteca ou investigar um componente ui-* ou mkm-*.
---

1. Leia as regras do projeto no AGENTS.md. Elas valem mais que esta skill.
2. Confira a versão em node_modules/@masterkeymaterial/ui/package.json.
3. Escolha o componente em docs/indice.md, no pacote, e leia só a página dele.
4. Leia docs/defeitos-conhecidos.md antes de criar um contorno.
5. Não invente entradas: confirme na página ou no arquivo de tipos.
6. Use tokens --sys-*, nunca classes internas nem cores fixas.
7. Se faltar um componente, avise e registre a sugestão onde o projeto pedir.
8. Confira teclado, foco, os dois temas e 320 px de largura. Rode os testes e o build do projeto.
```

**O que fica em cada lugar.**

| Conteúdo | Lugar |
| --- | --- |
| API, exemplos, teclado, defeitos | Documentação do pacote |
| Passo a passo para usar a documentação | Skill |
| Regras do projeto: rede, armazenamento, textos, fluxo de versões | `AGENTS.md` de cada projeto |

**Pronto quando.**

- As tabelas são geradas no build, e os exemplos são compilados nos testes. Um componente público sem página faz o build falhar.
- `npm pack --dry-run` lista `README.md`, `CHANGELOG.md`, `docs/` e `skills/`.
- Um agente sem contexto, em um projeto vazio, monta só com a documentação uma tela com lista, modal e toast que funciona pelo teclado,
  sem abrir o código compilado.
- Este projeto consegue apagar da seção Interface do `AGENTS.md` os avisos sobre a biblioteca.

**Ordem sugerida.** Primeiro, `README.md`, `CHANGELOG.md`, `defeitos-conhecidos.md` e as páginas de `ui-button`, `ui-select`, modal, toast e
`ui-icon`. Depois, a geração das tabelas e as demais páginas. A skill vem por último, quando houver o que apontar.

## O que sai daqui quando a biblioteca mudar

Lista para conferir a cada atualização da `@masterkeymaterial/ui`.

| Solução local | Sai quando for atendida |
| --- | --- |
| `:focus-visible` com `!important`, em [src/styles.css](src/styles.css) | [Foco visível](#foco-visível) |
| `ui-modal-box { width: 100% }`, em [src/styles.css](src/styles.css) | [Modal](#modal) |
| Sombra do `ui-drawer`, em [src/styles.css](src/styles.css) | [`ui-drawer`](#ui-drawer) |
| Regras de `.controles ui-select` e `.e-select-*`, em [src/styles.css](src/styles.css) | [`ui-select`](#ui-select) |
| [src/app/compartilhado/foco.ts](src/app/compartilhado/foco.ts) e os testes dele | [`ui-select`](#ui-select), com `limpavel` |
| Controle de foco e `effect` de fechamento, em [salvos.ts](src/app/compartilhado/salvos.ts) | [Modal](#modal) |
| `inert` e `devolverFoco`, em [src/app/layout/layout.ts](src/app/layout/layout.ts) e no HTML dele | [`ui-drawer`](#ui-drawer) |
| Condições repetidas dentro dos métodos de botões desabilitados | [`ui-button`](#ui-button) |
| `copiar()` e aviso de cópia, em [jwt.ts](src/app/ferramentas/jwt/jwt.ts) e [ficha.ts](src/app/compartilhado/ficha.ts) | [`ui-copiar`](#ui-copiar-e-libutilcopy) |
| CSS do `ui-procurar`, em [src/app/inicio/inicio.css](src/app/inicio/inicio.css) | [`ui-procurar`](#ui-procurar) |
| [src/app/layout/tema.ts](src/app/layout/tema.ts) e [public/tema-inicial.js](public/tema-inicial.js) | [Serviço de tema](#serviço-de-tema) |
| Exclusão das fontes `fa-`, em [scripts/gerar-pwa.ts](scripts/gerar-pwa.ts), e teste dos ícones do catálogo | [Ícones](#ícones) |
