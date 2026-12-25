# Plano: Mapa do país para o mundo inteiro

Aprovado em dezembro de 2026, para começar na versão 1.14.0. Cada fase é uma versão publicável. Ao terminar a última, as
regras ficam no `AGENTS.md` e no `README.md`, e este arquivo é apagado.

## Regras aprovadas

1. **Cidades só sob demanda.** Todo país tem um mapa só, com as divisões, e o clique em uma delas abre as ruas. O nível de
   cidades existe só no Brasil. Outro país só o recebe se for pedido.
2. **Uma fonte e um script para o mundo:** o Natural Earth 1:10m, em domínio público, no mesmo commit fixo do Mapa-múndi.
   As exceções são o Brasil (IBGE) e os países minúsculos da fase 3 (OpenStreetMap).
3. **Sem divisões** quando o país tem menos de 500 km², quando todas as divisões dele têm menos de 500 km² ou quando há só uma.
   O clique no contorno abre as ruas do país inteiro, como em Mônaco.
4. **Nível com um item só é pulado.** No Brasil, é o Distrito Federal, que só tem Brasília.
5. **Offline é prioridade.** Todos os mapas abrem sem internet. Só as imagens das ruas e os dados da API precisam dela.

## Tamanho do trabalho

Medido no Natural Earth e na API, em dezembro de 2026:

| Grupo | Lugares | O que fazer |
| --- | --- | --- |
| Com divisões | 177, com o Brasil | Um arquivo por país |
| Sem divisões, menores que 500 km² | 49, com Mônaco | Só o contorno |
| Sem divisões, só com divisões pequenas | 11: AX BH DM FM HK LC MU SG TC TO UM | Só o contorno |
| Sem divisões, com uma divisão só | 7: EH FK FO GS GU IM PR | Só o contorno |
| Sem divisões próprias na fonte | 5: GF GP MQ RE SJ | Só o contorno |
| Antártida | 1 | Só o contorno: as divisões são reivindicações |

São 250 lugares e 248 arquivos novos, porque o Brasil e Mônaco já existem. Com erro máximo de 500 metros, todas as divisões
do mundo somam 3,9 MB, ou 1,6 MB compactadas. Hoje, o site guarda cerca de 3 MB para uso offline.

## Decisões técnicas

- **Um arquivo por país, em `public/mapas/<iso2>.txt`**, com latitude e longitude no formato compacto de `public/contornos/`,
  mais o código, o nome e o tipo de cada divisão. O navegador projeta e desenha o mapa a partir dele, e o Leaflet usa os
  mesmos pontos. Não há SVG e contorno duplicados, nem 248 `import()` escritos à mão.
- **Os arquivos entram no cache offline.** Os contornos das cidades do Brasil (4,9 MB) continuam fora.
- **O service worker reaproveita, pelo hash, o que já está no cache anterior.** Sem isso, cada versão conferiria de novo com o
  servidor cerca de 300 arquivos.
- **Link:** `?pais=AR#divisao-B`, com o final do código ISO 3166-2. Os links do Brasil e o `#pais-MC` não mudam. Como a URL
  publicada não muda, todo código é conferido antes de publicar.
- **Dados ao lado das ruas:** os do país, que a API já tem. A API não tem divisões de outros países: da divisão, a tela mostra
  nome, tipo e código, que vêm do arquivo e funcionam offline.
- **`PAISES_COM_MAPA` some na fase 3**, quando o botão "Ir para o país" do Mapa-múndi passa a valer para todos.

## Problemas conhecidos da fonte

| Problema | Onde | Solução |
| --- | --- | --- |
| Divisão miúda demais | FR GB IT LV MK PH SI UG XK, com 84 a 232 divisões (XK, 30) | Unir pela região da própria fonte. No Reino Unido, pelos 4 países |
| Sem código ISO válido, ou repetido | 118 divisões, mais repetições em cerca de 25 países | Tabela de correção. Sem código oficial, usa o `adm1_code` da fonte, que é único |
| Sem nome em português | 6 divisões, também sem nome algum | Conferir uma a uma: nomear ou unir à vizinha |
| Nome em português repetido no país | Cerca de 30 países | Tabela de correção, com o nome local |
| Fronteira diferente da API | Crimeia e Sevastopol vêm como Rússia; Somalilândia e norte de Chipre vêm sem código | As mesmas regras do Mapa-múndi |
| Território com código próprio dentro de outro país | GF, GP, MQ, RE e YT na França; SJ na Noruega; BQ nos Países Baixos; a conferir, BV, CC e CX | Tirar do país e usar no lugar próprio |
| Atravessa a linha de 180° | FJ KI NZ RU US | Somar 360° às longitudes negativas |
| Ilhas distantes encolhem o país | CL ES NO PT US e outros | Quadro ampliado, como o de Fernando de Noronha, ou enquadrar só a parte principal |
| Contorno grosseiro (7 a 52 pontos) | 14 lugares: AW BL CW GI JE MF MS NF NU PN SX TK VA GG | OpenStreetMap, como em Mônaco, com a licença ODbL |
| Divisões anteriores a reformas recentes | A confirmar, como Letônia (2021) e Vietnã (2025) | Listar no README. Só corrigir se a fonte publicar |

## Fases

### Fase 1, versão 1.14.0: base e piloto

- `scripts/gerar-mapas-do-mundo.ts`, com as tabelas de correção em um arquivo à parte, e o comando `npm run mapas-do-mundo`.
  Ele falha se houver código repetido, nome vazio ou área sem desenho.
- Leitura, projeção e desenho no navegador, em `mapa-pais.logica.ts`, com testes.
- Tela do país com divisões: mapa, lista com o mesmo efeito do clique, ruas e dados. O Brasil continua como está.
- Service worker com reaproveitamento por hash, com testes.
- `npm run conferir-coordenadas` usa a API fora do navegador, e a chave nova só aceita navegador. Precisa de uma chave própria,
  só no `.env`, ou deixa de consultar a API.
- Seis países, um por dificuldade: Argentina (simples), Estados Unidos (180° e Alasca), Reino Unido (agrupamento), Portugal
  (ilhas), Ucrânia (Crimeia) e Singapura (sem divisões).

**Pronto quando** os seis abrem pelo clique, pelo teclado e pelo link, e os mapas abrem sem internet.

### Fase 2, versão 1.15.0: todos os países com divisões

- Os 171 restantes, por continente, com as tabelas de correção completas. É a fase mais trabalhosa, pela conferência de nomes
  e códigos.
- Conferência automática: a soma das divisões tem de bater com o contorno do país no Mapa-múndi.
- Uma folha de imagens com todos os mapas, só para revisão, fora do repositório.

**Pronto quando** o script gera todos sem erro, e a folha foi revisada.

### Fase 3, versão 1.16.0: países sem divisões e o que sobra

- Os 71 lugares sem divisões que faltam, além de Mônaco e Singapura. Os 14 grosseiros vêm do OpenStreetMap. O limite
  administrativo dele inclui o mar, então o contorno sai da linha da costa.
- Distrito Federal direto em Brasília. `#estado-DF` continua valendo e leva ao mesmo lugar, com os dados dos dois.
- `PAISES_COM_MAPA` removido, e README, AGENTS e licença atualizados.

**Pronto quando** os 250 lugares do Mapa-múndi abrem o próprio mapa.

## Validação da 1.13.0, para o changelog da 1.14.0

No site publicado, com o Chrome, passaram: clique em Mônaco fora do contorno, botão Ver as ruas pelo teclado, link direto para
Curitiba e dados da API no Paraná e em Curitiba. O restante da lista continua pendente.

## Fora do plano

- Cidades de outros países, dados de divisões na API e imagens das ruas offline: o OpenStreetMap proíbe baixá-las em massa.
