# Sugestões para a `@masterkeymaterial/ui`

Defeitos, componentes que faltaram e melhorias percebidas ao usar a biblioteca neste projeto, para quem a mantém. Versão
avaliada: **6.2.0**, em 27/12/2026.

Os itens marcados com **medido** foram reproduzidos no build de produção deste site, com o Chrome. Quando uma sugestão for atendida,
teste o critério de pronto aqui, passe o item para [Atendidas](#atendidas), com a versão, e retire a solução local, listada em
[O que sai daqui](#o-que-sai-daqui-quando-a-biblioteca-mudar).

## Abertas

Prioridade **alta**: perde dado, impede o uso ou falha sem avisar. **Média**: exige código ou CSS local. **Baixa**: conforto.

| Sugestão | Tipo | Prioridade |
| --- | --- | --- |
| [`ui-drawer`: o `focoInicial` não funciona com `uiButton`](#ui-drawer-foco-inicial-em-um-uibutton) | Correção | Média |
| [`ui-check-box`: borda quase invisível](#ui-check-box-borda-quase-invisível) | Correção | Média |
| [`uiButton` `sidebar-item`: item atual só pela cor](#uibutton-sidebar-item-item-atual-só-pela-cor) | Correção | Média |
| [`ui-globo`: centro inicial](#ui-globo-centro-inicial) | Melhoria | Baixa |
| [`ui-mapa`: desenho que passa do `viewBox`](#ui-mapa-desenho-que-passa-do-viewbox) | Melhoria | Baixa |
| [`ui-mapa-ruas`: nome do ponto](#ui-mapa-ruas-nome-do-ponto) | Melhoria | Baixa |

### `ui-drawer`: foco inicial em um `uiButton`

**Problema.** Com `focoInicial="nav a"` e links `uiButton tipo="sidebar-item"`, o foco vai para o X. **Medido:** o `sidebar-item` usa
`transition: all`, que também anima a visibilidade herdada do painel. Quando o painel pede o foco, o link ainda está com
`visibility: hidden`. A biblioteca usa o próximo elemento, e nada avisa em produção.

**Onde fez falta.** Menu do celular. Contornamos em [menu.ts](src/app/layout/menu.ts), limitando a transição às cores.

**Sugestão.** Trocar `transition: all` pela lista do que muda, em todos os tipos de botão.

**Pronto quando.** O menu deste site abre com o foco em Início, sem o CSS local.

### `ui-check-box`: borda quase invisível

**Problema.** A caixa desmarcada usa `--sys-outline`, tracejada. **Medido** no tema claro, sobre `--sys-background`: contraste de 1,14, e o
mínimo para um controle é 3.

**Onde fez falta.** "O segredo está em Base64", no Decodificador de JWT. Contornamos com `--ui-outline`, em
[styles.css](src/styles.css).

**Sugestão.** Usar `--sys-borda-campo` como padrão, como já fazem `ui-select` e `ui-campo`, também na opção única.

**Pronto quando.** A borda tem pelo menos 3:1 nos dois temas, sem CSS local.

### `uiButton` `sidebar-item`: item atual só pela cor

**Problema.** Com `aria-current`, o item muda apenas o fundo. Quem distingue pouco os tons não sabe em que página está.

**Onde fez falta.** Menu. Acrescentamos uma barra e negrito em [menu.ts](src/app/layout/menu.ts).

**Sugestão.** Uma segunda pista visual no estado atual, como barra lateral ou peso da fonte, também no `ui-button`.

**Pronto quando.** O item atual é reconhecido em uma captura em tons de cinza, sem CSS local.

### `ui-globo`: centro inicial

**Problema.** O globo sempre abre na latitude 0 e na longitude 0, e o botão de voltar ao início leva para lá. Só escolher uma região ou
informar `ponto`, que desenha um marcador, muda isso.

**Onde fez falta.** Mapa-múndi, que até a 1.16.0 abria no Brasil.

**Sugestão.** Entrada `centroInicial`, do tipo `{ latitude: number; longitude: number }`, com o padrão atual. Vale para a abertura e para
o botão de voltar ao início, e não gira o globo se mudar depois.

**Acessibilidade.** Nada muda: o centro não é anunciado, e o teclado parte dele.

**Exemplo.**

```html
<ui-globo ariaLabel="Globo terrestre" [regioes]="paises" [centroInicial]="{ latitude: -10, longitude: -50 }" />
```

**Pronto quando.** O globo abre no Brasil sem nenhuma região escolhida nem marcador.

### `ui-mapa`: desenho que passa do `viewBox`

**Problema.** O SVG usa `overflow: visible`, para não cortar contornos e marcadores da borda. Um desenho maior que o `viewBox` invade a
página abaixo.

**Onde fez falta.** Antártida, no mapa plano. Cortamos o desenho em `cortarNaBorda`, em
[mapa-mundi.logica.ts](src/app/ferramentas/mapa-mundi/mapa-mundi.logica.ts), e sobra uma linha fina na borda.

**Sugestão.** Cortar as regiões com um `clipPath` do tamanho do `viewBox` e deixar contornos e marcadores de fora dele.

**Pronto quando.** Uma região que passa da borda termina nela, sem linha, e um marcador na borda aparece inteiro.

### `ui-mapa-ruas`: nome do ponto

**Problema.** O `ponto` não tem nome, na tela nem para o leitor de tela. Quem vê o mapa não sabe o que ele marca.

**Onde fez falta.** Sede da cidade, no Mapa do país. Escrevemos "O ponto marca a sede." abaixo do mapa.

**Sugestão.** Entrada `rotuloDoPonto`, do tipo `string`, sem padrão. O texto aparece em uma dica, com o ponteiro, o toque ou o foco, e é
lido junto com a descrição do mapa.

**Exemplo.**

```html
<ui-mapa-ruas ariaLabel="Ruas de Curitiba" [ponto]="sede" rotuloDoPonto="Sede" [servidor]="url" [atribuicao]="credito" />
```

**Pronto quando.** Dá para saber o que o ponto marca só com o mapa, por mouse, toque e leitor de tela.

## Atendidas

Os textos completos estão no [histórico deste arquivo](https://github.com/mkettermann/dev-tools/commits/master/SUGESTOES-UI.md).

| Sugestão | Versão | Conferido aqui |
| --- | --- | --- |
| `ui-button`: Espaço, leitor de tela e desabilitado | 5.6.0 | Enter, Espaço e clique por código; desabilitado não age |
| `ui-copiar`: texto tratado como HTML | 5.8.0 | Texto idêntico, com `<b>`, `&lt;`, emoji e quebras de linha; falha mostrada e anunciada |
| `ui-check-box`: o rótulo não marca | 5.9.0 | Clique no texto e Espaço |
| Tokens que faltavam | 5.10.0 | Só os de foco e de borda de campo, os únicos que usamos |
| Foco visível | 5.11.0 | Site sem `!important` |
| `ui-select`: teclado, foco, busca e ARIA | 5.12.0 | 853 cidades: segurar a seta, Enter no único resultado, Espaço e limpar sem reabrir a lista |
| Modal: foco, largura e fechamento | 5.14.0 | Espaço, Tab preso, Esc e volta do foco |
| `ui-drawer`: foco e sombra | 5.15.0 | Esc e volta do foco. Falta o [foco inicial](#ui-drawer-foco-inicial-em-um-uibutton) |
| `ui-skeleton`: anúncios repetidos | 5.16.0 | Pela `ui-lista-descricao`, nas fichas |
| `ui-procurar`: borda, largura e rótulo | 5.16.0 | Página inicial: "2 resultados" e Esc |
| Toast: ação, permanência e urgência | 5.17.0 | Só o toast de atualização. Ação e `chave`, segundo a documentação |
| Serviço de tema | 5.18.0 | Conversão da preferência antiga e troca do tema do sistema com a página aberta |
| Ícones: peso e nome errado | 5.19.0 | CSS de 179 kB para 23 kB, sem fontes de ícones |
| `ui-campo` | 5.20.0 | Decodificador de JWT e modal Salvar |
| `ui-aviso` | 5.21.0 | Decodificador de JWT, fichas e mapas |
| `ui-lista-descricao` | 5.22.0 | Decodificador de JWT e fichas |
| Botão que é link | 5.23.0 | Menu, Ir para o país, página não encontrada e itens salvos |
| `ui-button-toggle`: rótulo e tipo | 5.24.0 | Esfera e Plano |
| `ui-codigo` | 5.25.0 | Decodificador de JWT |
| Documentação no pacote e skill | 5.26.1 | A atualização da 5.5.0 para a 6.2.0 foi planejada só com ela |
| `ui-mapa` | 5.27.0 | 853 cidades e 250 países, por mouse e teclado, a 60 quadros por segundo no computador |
| `ui-globo` | 5.28.0 | 250 lugares, por mouse e teclado, a 60 quadros por segundo no computador |
| `ui-mapa-ruas` | 5.29.0 | Vitória enquadrada sem a ilha da Trindade |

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

## Garantias contra repetição

A biblioteca já oferece o apoio aos testes (`@masterkeymaterial/ui/testes`), o changelog e a documentação. A lista continua como
referência para o que for novo.

1. **Teste de teclado em navegador real, para cada componente interativo.** Mouse, toque, Enter, Espaço, Esc, Tab, setas com
   repetição e `elemento.click()`. O jsdom não mostra foco, `pointer-events` nem o clique gerado pelo Espaço.
2. **Contrato de foco.** Tudo o que abre um painel testa para onde o foco vai, se ele fica preso e para onde volta.
3. **Auditoria automática**, com `axe`, nos dois temas, em 320 px e em 1.280 px.
4. **Nada de CSS obrigatório do lado de quem usa.** A página de demonstração usa só a folha da biblioteca. Se precisar de CSS extra,
   é defeito.
5. **Nada de classe interna como contrato.** O que precisa ser ajustável vira token ou entrada documentada.
6. **Nomes previsíveis.** Escolher um padrão, manter o nome antigo como obsoleto e remover só na versão principal seguinte.
7. **`CHANGELOG.md` no pacote**, com seções de mudanças incompatíveis, visuais e de acessibilidade.
8. **Orçamento de tamanho por componente**, conferido a cada versão.
9. **Apoio aos testes de quem usa**, em `@masterkeymaterial/ui/testes`: `abrirSelect`, `escolher`, `confirmarModal`. Assim, nossos testes
   não dependem do HTML interno.
10. **Validação aqui antes de publicar.** Uma versão prévia (`npm publish --tag next`) permite rodar `npm test` e `npm run build` deste
    projeto antes da versão final.

## O que sai daqui quando a biblioteca mudar

Lista para conferir a cada atualização da `@masterkeymaterial/ui`.

| Solução local | Sai quando for atendida |
| --- | --- |
| `transition-property`, em [menu.ts](src/app/layout/menu.ts) | [`ui-drawer`](#ui-drawer-foco-inicial-em-um-uibutton) |
| Barra e negrito, em [menu.ts](src/app/layout/menu.ts) | [`sidebar-item`](#uibutton-sidebar-item-item-atual-só-pela-cor) |
| `--ui-outline` do `ui-check-box`, em [styles.css](src/styles.css) | [`ui-check-box`](#ui-check-box-borda-quase-invisível) |
| `cortarNaBorda`, em [mapa-mundi.logica.ts](src/app/ferramentas/mapa-mundi/mapa-mundi.logica.ts) | [`ui-mapa`](#ui-mapa-desenho-que-passa-do-viewbox) |
| "O ponto marca a sede.", em [mapa-pais.html](src/app/ferramentas/mapa-pais/mapa-pais.html) | [`ui-mapa-ruas`](#ui-mapa-ruas-nome-do-ponto) |
