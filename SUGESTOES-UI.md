# Sugestões para a `@masterkeymaterial/ui`

Componentes que faltaram e melhorias percebidas ao usar a biblioteca neste projeto, para quem a mantém. Versão
avaliada: 5.5.0. Quando uma sugestão for atendida, registre a versão da biblioteca e troque a solução local.

| Sugestão | Tipo | Situação |
| --- | --- | --- |
| [`ui-mapa`](#ui-mapa) | Componente novo | Aberta |
| [`ui-globo`](#ui-globo) | Componente novo | Aberta |
| [`ui-mapa-ruas`](#ui-mapa-ruas) | Componente novo | Aberta |
| [`ui-lista-descricao`](#ui-lista-descricao) | Componente novo | Aberta |
| [Foco do `ui-select`](#foco-do-ui-select) | Correção | Aberta |
| [Tecla Espaço](#tecla-espaço-em-ui-button-ui-copiar-e-ui-select) | Correção | Aberta |

## `ui-mapa`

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

Com `grupo`, escolher uma região tinge o grupo dela com 15% da cor principal, e passar o ponteiro clareia o grupo em 15%.
A região escolhida e a que está sob o ponteiro continuam com o destaque próprio.

**Acessibilidade.** O mapa é uma única parada do Tab. As setas vão para a região mais próxima naquela direção, digitar
vai para a região pelo nome, e Enter ou Espaço escolhe. O nome aparece em uma dica visual, também ao focar, e é lido pelo
leitor de tela. Regiões pequenas precisam de uma área de toque maior que o desenho.

**Exemplo.**

```html
<ui-mapa ariaLabel="Mapa-múndi" viewBox="0 0 900 441" [regioes]="paises" [(value)]="codigo" zoom />
```

**Pronto quando.** Escolher funciona por mouse, toque e teclado; 900 regiões não travam a página; o contraste entre
regiões e fundo é de pelo menos 3:1 nos dois temas; e sem `regioes` aparece um `ui-empty-state`.

## `ui-globo`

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

**Acessibilidade.** Uma parada do Tab: as setas giram, e mais e menos mudam o zoom. Uma lista ao lado escolhe a região. Com
`prefers-reduced-motion`, o giro até a região é imediato, e a esfera nunca gira sozinha.

**Exemplo.**

```html
<ui-globo ariaLabel="Globo terrestre" [regioes]="paises" [(value)]="codigo" />
```

**Pronto quando.** Soltar o ponteiro depois de girar não escolhe uma região, regiões cortadas pelo horizonte terminam na
borda, e o giro se mantém fluido com 175 países.

## `ui-mapa-ruas`

**Problema.** Não há componente para mostrar uma área sobre um mapa de ruas. Quem precisa usa o Leaflet direto e refaz
estilo, tradução, tratamento de erro e limpeza.

**Onde fez falta.** Último nível do Mapa do país. A solução local é
[src/app/ferramentas/mapa-pais/ruas.ts](src/app/ferramentas/mapa-pais/ruas.ts).

**O que faz.** Mostra as ruas, desenha contornos e um ponto por cima e enquadra tudo ao abrir. O Leaflet seria uma
dependência opcional, baixada só quando o componente aparece.

| Entrada | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `areas` | `{ codigo: string; nome: string; aneis: [number, number][][] }[]` | `[]` | Contornos em latitude e longitude |
| `value` | `string \| undefined` | `undefined` | Código da área em destaque |
| `ponto` | `[number, number] \| null` | `null` | Lugar marcado |
| `servidor` | `string` | obrigatória | Endereço das imagens, com `{z}`, `{x}` e `{y}` |
| `atribuicao` | `string` | obrigatória | Crédito exigido pelo servidor |
| `ariaLabel` | `string` | obrigatória | Nome do mapa para leitores de tela |

| Saída | Tipo | Quando |
| --- | --- | --- |
| `areaClicada` | `string` | Houve um clique em uma área |
| `falha` | `void` | Uma imagem não carregou |

**Aparência.** Contorno com `--sys-primary` e preenchimento de 12%, ou 40% na área em destaque, que também tem traço mais
grosso. As camadas do mapa não passam por cima de topo fixo nem de modal.

**Acessibilidade.** Setas movem, mais e menos mudam o zoom, e os botões têm nome em português. A roda do mouse só muda o
zoom depois do clique no mapa, para não prender a rolagem. Sem animação com `prefers-reduced-motion`.

**Exemplo.**

```html
<ui-mapa-ruas ariaLabel="Ruas de Curitiba" [areas]="areas" [ponto]="sede" [servidor]="url" [atribuicao]="credito" />
```

**Pronto quando.** O mapa abre enquadrado, funciona por mouse, toque e teclado, mantém os contornos quando as imagens
falham e não deixa nada na memória ao sair da página.

## `ui-lista-descricao`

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
| `loading` | `boolean` | `false` | Troca os valores por `ui-skeleton` e marca `aria-busy` |
| `textoVazio` | `string` | `'Não informado'` | Usado quando `valor` é nulo ou vazio |
| `divisoria` | `boolean` | `true` | Linha entre os pares |

Um template opcional, `#valorTemplate`, recebe o item, para valores com link, `ui-tag` ou ícone. Com `copiavel`, o valor
ganha um `ui-copiar`.

**Exemplo.**

```html
<ui-lista-descricao [itens]="campos()" [loading]="consulta.isLoading()" />
```

**Pronto quando.** Valores longos quebram a linha sem criar rolagem lateral, zero é mostrado como valor, e não como
vazio, e a altura não muda entre o carregamento e o resultado de uma linha.

## Foco do `ui-select`

**Problema.** O foco fica no `<input>` interno, que não ocupa o campo todo. O contorno aparece só em volta do texto e deixa
a seta de fora. Além disso, o componente não tem borda própria, e o campo se confunde com texto comum.

Na lista aberta, o campo de busca tem o mesmo problema: ele não tem indicação de foco própria, e o contorno padrão do site
fica quadrado e cortado pelo `overflow: hidden` do painel, que tem cantos arredondados.

**Onde fez falta.** Listas do Mapa-múndi e do Mapa do país. A solução local, em [src/styles.css](src/styles.css), usa
`:focus-within` no `ui-select`, tira o contorno dos dois `<input>` e contorna a `.e-select-search-area` por dentro.

**Sugestão.** Desenhar a borda e o contorno de foco no próprio componente, com os tokens do tema, acompanhando o raio da
borda, e tirar o contorno do `<input>` interno. Na busca, contornar a área inteira, com a lupa, por dentro do painel.

**Pronto quando.** Pelo teclado, há um único contorno, em volta do campo inteiro ou da área de busca, sem cortes, com contraste de pelo menos 3:1 nos dois
temas, e quem usa o componente não precisa de CSS para isso.

## Tecla Espaço em `ui-button`, `ui-copiar` e `ui-select`

**Problema.** Um botão deve responder a Enter e a Espaço.

- `ui-button`: a saída `clicked` não dispara com Espaço. O `(click)` nativo funciona, e é o que usamos.
- `ui-copiar`: usa `(clicked)` por dentro e herda o defeito. Por isso, usamos `ui-button` com código próprio.
- `ui-select`: abre com Enter e com as setas, mas o template não trata Espaço, esperado em um `role="combobox"` somente
  leitura.

**Sugestão.** Emitir `clicked` a partir do `click` nativo, que o navegador já dispara para as duas teclas, e tratar
Espaço no `ui-select`, sem rolar a página.

**Pronto quando.** Testes de teclado cobrem Enter e Espaço nos três componentes.
