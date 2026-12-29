# DEV MK Tools

Pequenas ferramentas para desenvolvedores, uma por página, direto no navegador.

Endereço do site: <https://mkettermann.github.io/dev-tools/>

O que mudou em cada versão: [CHANGELOG.md](CHANGELOG.md)

## Ferramentas

| Ferramenta | Endereço | Situação |
| --- | --- | --- |
| Decodificador de JWT | `/dev-tools/jwt` | Disponível |
| Caminho da URL | `/dev-tools/caminho-url` | Disponível, pela API ou com a saída do `nslookup` e do `curl` colada na página |
| Conversor de Base64 | `/dev-tools/base64` | Disponível |
| Mapa-múndi | `/dev-tools/mapa-mundi` | Disponível |
| Mapa do país | `/dev-tools/mapa-pais?pais=BR` | Disponível, com os 250 lugares do Mapa-múndi |

## Dados e rede

- O botão Salvar das ferramentas grava os campos de entrada no banco do navegador (IndexedDB `dev-tools`), sem
  criptografia. Eles só aparecem no mesmo navegador e somem se os dados do site forem apagados.
- O site é estático: não há backend, analytics, CDN nem fontes externas.
- O Mapa-múndi e o Mapa do país enviam à API MasterKey (`https://www.mk.app.br`) o código do país, do estado ou da cidade
  escolhida e o endereço do site.
- O Caminho da URL, ao clicar em Consultar, envia à mesma API a URL digitada, sem o que vem depois de `?` ou `#`, e o endereço
  do site. O servidor da API então acessa essa URL. No modo Meu terminal, nada é enviado.
- Nenhuma outra ferramenta envia dados.
- O último nível do Mapa do país carrega as imagens das ruas de `https://tile.openstreetmap.org`. O OpenStreetMap recebe a
  área vista e o domínio do site, que ele exige.
- O lugar escolhido no Mapa do país fica na URL, depois do `#`, para o link poder ser salvo ou compartilhado.
- Em produção, uma Content Security Policy faz o próprio navegador bloquear conexões com qualquer outro endereço.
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

## Chave da API MasterKey

Os mapas e o Caminho da URL precisam de uma chave, que entra no código no momento do build. Cada uso tem a sua:

| Variável | Tipo na API | Quem usa | Onde fica |
| --- | --- | --- | --- |
| `MASTERKEY` | Navegador, com o endereço do site | `npm run build` | Secret do GitHub Actions |
| `MK-DEV-TOOLS-TEST` | Navegador, com `http://localhost:4200` | `npm start` | `.env` |
| `MK-DEV-TOOLS-TEST-DEV` | Servidor | `npm run conferir-coordenadas` | `.env` |

- **No computador:** crie um arquivo `.env`, que o Git ignora, com uma linha `MK-DEV-TOOLS-TEST=mk_...` para cada chave de
  teste. `MASTERKEY` não precisa estar nele: sem ela, o build local funciona, mas não consulta os dados.
- **No site publicado:** cadastre o Secret `MASTERKEY` em Settings > Secrets and variables > Actions. Para trocar a chave,
  altere o Secret e execute o workflow de publicação em Actions > Publicar no GitHub Pages > Run workflow.

O GitHub Pages só serve arquivos estáticos. O Secret protege a chave no repositório e nos logs, mas **qualquer visitante
consegue lê-la no JavaScript do site**, e a restrição de endereço não impede o uso fora do navegador. Por isso, use uma
chave só para este site, com:

- somente os escopos `geografico.ler`, dos mapas, e `diagnostico.ler`, do Caminho da URL;
- o endereço `https://mkettermann.github.io/dev-tools` liberado, e `http://localhost:4200` só na chave de teste;
- data de expiração.

Sem a chave, o build funciona, e essas ferramentas avisam que ela não foi configurada. A chave de servidor nunca entra no build.

## Mapa do mundo

O [mapa-mundi.svg](src/app/ferramentas/mapa-mundi/mapa-mundi.svg) vem do [Natural Earth](https://www.naturalearthdata.com/)
1:10m, em domínio público, e tem um desenho para cada um dos 250 lugares da API. Ele fica no repositório: nem o build nem o
site consultam o Natural Earth. Para gerá-lo de novo:

```bash
npm run mapa-mundi  # baixa o Natural Earth, confere os 250 lugares e regrava o SVG
```

- A versão dos dados é um commit fixo, em [scripts/gerar-mapa-mundi.ts](scripts/gerar-mapa-mundi.ts). O mesmo arquivo tem a
  lista de lugares e o nível de detalhe.
- As fronteiras disputadas seguem os códigos da API: Crimeia na Ucrânia, Saara Ocidental inteiro, Kosovo e Taiwan
  separados, e Somalilândia e norte de Chipre dentro da Somália e de Chipre.
- O desenho é simplificado: serve para localizar, não para medir.

## Níveis do Mapa do país

Cada clique, no mapa ou na lista, leva a tela ao título do nível seguinte e muda o link:

| Clique | Vai para | Link |
| --- | --- | --- |
| Paraná, no mapa do Brasil | Região Sul | `?pais=BR#regiao-PR` |
| Paraná, no mapa da Região Sul | Paraná | `?pais=BR#estado-PR` |
| Curitiba, no mapa do Paraná | Ruas de Curitiba, com o `ui-mapa-ruas`, que usa o [Leaflet](https://leafletjs.com/) | `?pais=BR#cidade-PR-4106902` |
| Buenos Aires, no mapa da Argentina | Ruas da província, com os dados do país | `?pais=AR#divisao-B` |
| Distrito Federal, no mapa da Região Centro-Oeste | Ruas de Brasília, com os dados dos dois | `?pais=BR#estado-DF` |
| Qualquer parte do mapa de Mônaco | Ruas de Mônaco inteiro | `?pais=MC#pais-MC` |

O último nível é a cidade ou a metrópole: bairros, vilas e outras regiões pequenas não têm mapa. Um país ou uma divisão com
menos de 500 km² não é subdividido, e o clique leva direto às ruas, como em Mônaco e Singapura. O nível das cidades existe só no
Brasil: nos outros países, o clique em uma divisão já abre as ruas. Um nível com um item só é pulado, como o do Distrito Federal,
que só tem Brasília.

## Mapas do Brasil

Os SVG de [mapas/](src/app/ferramentas/mapa-pais/mapas/) vêm das malhas territoriais do IBGE (API de malhas v4), com os nomes
da API de localidades. Eles ficam no repositório: nem o build nem o site consultam o IBGE. Quando o IBGE publicar uma
malha nova, rode:

```bash
npm run mapas  # baixa do IBGE, confere os municípios e regrava os 27 mapas e os 27 contornos
npm run conferir-coordenadas  # confere, na API, se a sede de cada município fica dentro do contorno
```

- O desenho é simplificado, na projeção policônica: serve para localizar, não para medir.
- Os contornos sobre as ruas ficam em [public/contornos/](public/contornos/), um arquivo por estado. Vêm da malha mais
  detalhada do IBGE, com erro de até 80 metros. O service worker não os guarda, porque as ruas dependem da internet.
- Na conferência de dezembro de 2026, 5.569 das 5.571 sedes ficaram dentro do contorno. As outras estão a 34 metros
  (Catuji, MG) e 10 metros (Flor da Serra do Sul, PR) da divisa, também na malha completa: é o arredondamento da coordenada.
- As ilhas oceânicas ficam fora do mapa do país. Em Pernambuco, Fernando de Noronha aparece ampliado em um quadro.

## Mapas dos outros países

Cada país tem um arquivo em [public/mapas/](public/mapas/), com as coordenadas, o nome, o tipo e o código de cada divisão. O
navegador projeta e desenha o mapa a partir dele, e o Leaflet usa os mesmos pontos sobre as ruas. Os arquivos ficam no cache do
aplicativo e abrem sem internet.

```bash
npm run mapas-do-mundo           # baixa o Natural Earth e regrava todos
npm run mapas-do-mundo -- AR PT  # só alguns
```

- A fonte é o Natural Earth 1:10m, no mesmo commit do Mapa-múndi. O erro do contorno é de até 500 metros, e menor nos países
  pequenos.
- As correções de nomes, códigos e fronteiras, os quadros das divisões distantes e a lista de países ficam em
  [scripts/mapas-do-mundo.tabelas.ts](scripts/mapas-do-mundo.tabelas.ts). O script falha se houver código repetido, nome ou
  tipo vazio e divisão sem desenho.
- O script também compara as divisões com o contorno do Mapa-múndi e falha se sobrar ou faltar mais de 1% da área.
- O código faz parte do link: depois de publicado, não muda. É o final do ISO 3166-2 ou, para divisão sem código oficial, o
  `adm1_code` da fonte, como em `?pais=KE#divisao-KEN-1196`.
- Bósnia e Herzegovina, Eslovênia, Filipinas, França, Itália, Kosovo, Letônia, Macedônia do Norte, Reino Unido e Uganda
  aparecem por região, porque as divisões da fonte são miúdas demais.
- A fonte traz divisões anteriores a reformas em Angola, Argélia, Bangladesh, Burkina Faso, Burundi, Camboja, Cazaquistão,
  Chade, Congo, Costa do Marfim, Etiópia, Filipinas, Gana, Groenlândia, Indonésia, Iraque, Laos, Líbia, Luxemburgo, Madagascar,
  Mali, Marrocos, Mauritânia, Namíbia, Nepal, Panamá, Papua-Nova Guiné, Quênia, República Centro-Africana, República Democrática
  do Congo, Serra Leoa, Tanzânia, Tunísia e Vietnã. Elas só serão corrigidas se a fonte publicar as novas.
- Ilhas muito distantes, como a de Páscoa, ficam fora do desenho, mas continuam no mapa de ruas. As desabitadas da Nova Zelândia
  não estão no arquivo.
- São 176 países com divisões, com o Brasil, e 74 só com o contorno: os menores que 500 km², os que só têm divisões menores que
  isso, os que têm uma divisão só, os que não têm divisões na fonte e a Antártida, onde as divisões são reivindicações.
- Nos arquipélagos espalhados, como Kiribati e Tuvalu, as ilhas pequenas demais para se ver aparecem como círculos.

## Mapas do OpenStreetMap

O Natural Earth desenha alguns lugares muito pequenos com poucos pontos. O contorno destes 15 vem do
[OpenStreetMap](https://www.openstreetmap.org/copyright), © colaboradores do OpenStreetMap: Aruba, Curaçao, Gibraltar, Guernsey,
Ilha Norfolk, Ilhas Pitcairn, Jersey, Mônaco, Montserrat, Niue, São Bartolomeu, São Martinho, Sint Maarten, Tokelau e Vaticano.

```bash
npm run mapas-do-osm  # baixa do OpenStreetMap e regrava os 15 arquivos
```

- Os arquivos `public/mapas/` aw, bl, cw, gg, gi, je, mc, mf, ms, nf, nu, pn, sx, tk e va seguem a licença
  [ODbL](https://opendatacommons.org/licenses/odbl/), e não a MIT.
- O limite do país no OpenStreetMap inclui o mar territorial. O contorno é a parte dele que fica em terra, pela linha da costa.
  O de Mônaco é a união dos bairros e inclui a água dos portos.

## Aplicativo instalável e cache

O site é um PWA. O [service worker](src/service-worker/sw.js) segue esta política:

| Situação | Comportamento |
| --- | --- |
| Arquivos e páginas da versão instalada | Cache primeiro; a rede só responde se o cache tiver sido apagado |
| Endereço desconhecido | Rede primeiro; sem internet, mostra a página não encontrada |
| Outros sites, outros métodos e arquivos fora da lista | O service worker não interfere nem guarda |

- Cada versão tem o próprio cache (`dev-tools:app:<versão>-<hash>`), completo e conferido por SHA-256. O arquivo que
  não mudou vem do cache anterior, e só os outros são baixados. Se um falhar, a versão nova é descartada, e a atual continua valendo.
- Baixada a versão nova, um aviso mostra "Há uma versão nova", com os botões Atualizar e Depois, e fica na tela até a escolha.
  - **Atualizar** põe a versão nova em uso: todas as abas do site recarregam, um aviso curto mostra "Sistema Atualizado" e os
    caches antigos são apagados. O que estiver digitado e não salvo se perde, também nas outras abas.
  - **Depois** mantém a versão atual. O aviso volta ao abrir ou recarregar o site e ao voltar para a aba depois de uma hora.
    Se todas as abas do site forem fechadas, o navegador troca a versão sozinho.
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
3. Se usar um ícone novo, registre-o em [src/app/icones.ts](src/app/icones.ts).
4. Adicione uma linha em `rotasDeFerramentas`, em [src/app/app.routes.ts](src/app/app.routes.ts).
5. Rode `npm test` e `npm run build`. Um teste falha se o catálogo e as rotas, ou os ícones registrados e os usados, não
   baterem.

O slug faz parte da URL pública e não muda depois de publicado. Se for inevitável, o antigo precisa continuar
redirecionando.

## Versões

Cada iteração termina em uma versão nova, sempre na branch `master`:

1. Valide a versão publicada no site com a lista "A validar" do [CHANGELOG.md](CHANGELOG.md). Se a última ainda não foi
   publicada, os itens dela passam para a lista nova.
2. Faça a mudança. Se a validação encontrou um problema, a correção entra nesta versão nova, sem voltar à anterior.
3. Suba a versão com `npm version <patch|minor|major> --no-git-tag-version`. O rodapé do site lê o `package.json`.
4. Registre no changelog o que mudou, o resultado da validação e o que validar na próxima iteração.
5. Rode `npm test` e `npm run build`, e só então faça o commit, com o changelog incluído.
6. O commit não publica nada. Quando quiser publicar, o desenvolvedor faz o push da `master` e confere se o workflow
   passou.

## Publicação

Cada push na `master` executa [o workflow de publicação](.github/workflows/publicar.yml): testes, build e envio ao
GitHub Pages. Se um teste falhar, nada é publicado.

## Ideias

- Consultas recentes e favoritos, no banco do navegador.

## Licença

[MIT](LICENSE), exceto os [mapas do OpenStreetMap](#mapas-do-openstreetmap), que seguem a ODbL.
