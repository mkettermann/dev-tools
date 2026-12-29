# Changelog

Tudo o que muda no DEV MK Tools, da versão mais nova para a mais antiga.

Cada iteração gera uma versão nova. Antes de começar a próxima, a versão publicada é validada no
[site](https://mkettermann.github.io/dev-tools/) com a lista **A validar** dela, e o resultado entra na versão
seguinte. Não voltamos a versões anteriores: um problema encontrado é corrigido em uma versão nova.

A numeração segue o [versionamento semântico](https://semver.org/lang/pt-BR/): correção sobe o último número,
funcionalidade nova sobe o do meio e mudança incompatível sobe o primeiro.

## 1.21.0 (2026-12-28)

O Caminho da URL consulta sozinho, pela API MasterKey.

### Adicionado

- No [Caminho da URL](https://mkettermann.github.io/dev-tools/caminho-url), o botão Consultar mostra o DNS, os redirecionamentos, os
  tempos e quem respondeu, sem copiar comandos. Quem acessa o endereço é o servidor da API, pela internet.
- Os detalhes mostram também o emissor e a validade do certificado, e um certificado vencido ou de outro domínio é explicado.
- A URL só é enviada ao clicar em Consultar ou teclar Enter, e sem o que vem depois de "?" ou "#", que pode ter um token.

### Alterado

- Os comandos e a saída colada ficam em Meu terminal, que continua sem enviar nada. É o modo para endereços internos, de VPN ou com
  outra porta. O que foi salvo antes abre nele.
- A chave da API usada pelo site precisa também do escopo `diagnostico.ler`.

### Validação da versão anterior (1.20.0)

No site publicado, com o Chrome, o Caminho da URL aparece no menu e na página inicial, gera os comandos, analisa a saída colada e abre
sem internet. A atualização da 1.19.0 para a 1.20.0 não foi acompanhada e já não pode ser repetida. O restante depende de um Linux ou
macOS, de um erro real da Sensedia, de um celular ou da instalação e continua na lista abaixo.

### A validar

- [ ] Com a 1.20.0 aberta, a publicação da 1.21.0 mostra "Há uma versão nova". Depois não recarrega, e Atualizar recarrega e mostra
      "Sistema Atualizado".
- [ ] No site publicado, Consultar no Caminho da URL traz o resultado, sem aviso de chave ou de permissão.
- [ ] No site publicado, os mapas continuam mostrando os dados dos lugares, com a chave nova.
- [ ] Sem internet, Consultar explica a falha, e Meu terminal continua analisando a saída colada.
- [ ] Em um Linux ou macOS real, os comandos gerados funcionam, e a saída é reconhecida.
- [ ] Com um erro real da Sensedia, a ferramenta a mostra como confirmada, pela API e pelo terminal.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido e nenhum destaque fica preso após o toque.
- [ ] Em um celular real, a pinça aproxima os mapas, e os com muitas divisões, como os da Turquia e de Minas Gerais, abrem sem demora.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.20.0 (2026-12-28)

Ferramenta nova: Caminho da URL.

### Adicionado

- O [Caminho da URL](https://mkettermann.github.io/dev-tools/caminho-url) mostra para onde o DNS de uma URL aponta e o que há no caminho
  até o servidor: Akamai, Sensedia e a aplicação.
- Um site não consegue ler o DNS nem os cabeçalhos de outro. Por isso, a ferramenta monta os comandos `nslookup` e `curl`, para
  PowerShell, Linux ou macOS, e analisa a saída colada, sem enviá-la. Assim, também funciona com endereços internos e de VPN.
- Cada ponto aparece como confirmado, provável ou sem evidência, com a pista encontrada. Não haver evidência não prova que a requisição
  não passou por ali.
- Quando há um erro, a ferramenta diz se ele veio da Akamai, da Sensedia ou da aplicação, ou avisa que não dá para afirmar.

### Validação da versão anterior (1.19.0)

No site publicado, com o Chrome, o Conversor de Base64 aparece na página inicial, converte nos dois sentidos, copia o resultado e abre
sem internet. A atualização da 1.18.0 para a 1.19.0 não foi acompanhada e já não pode ser repetida. O restante depende de um celular
real ou da instalação e continua na lista abaixo.

### A validar

- [ ] Com a 1.19.0 aberta, a publicação da 1.20.0 mostra "Há uma versão nova". Depois não recarrega, e Atualizar recarrega e mostra
      "Sistema Atualizado".
- [ ] O Caminho da URL aparece no menu e na página inicial, gera os comandos, analisa a saída colada e abre sem internet.
- [ ] Em um Linux ou macOS real, os comandos gerados funcionam, e a saída é reconhecida.
- [ ] Com um erro real da Sensedia, a ferramenta a mostra como confirmada.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido e nenhum destaque fica preso após o toque.
- [ ] Em um celular real, a pinça aproxima os mapas, e os com muitas divisões, como os da Turquia e de Minas Gerais, abrem sem demora.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.19.0 (2026-12-28)

Ferramenta nova: Conversor de Base64.

### Adicionado

- O [Conversor de Base64](https://mkettermann.github.io/dev-tools/base64) codifica um texto em Base64 e decodifica de volta, enquanto
  você digita. Acentos e emojis são mantidos, em UTF-8.
- Ao codificar, dá para escolher a variante para URL (Base64URL). Ao decodificar, as duas são aceitas, com ou sem "=", com quebras de
  linha e com o prefixo `data:...;base64,`.
- O erro diz o que há de errado: um caractere que não faz parte do Base64, um texto incompleto ou um conteúdo que não é texto.
  Arquivos ainda não são convertidos.

### Validação da versão anterior (1.18.0)

No site publicado, com o Chrome, a 1.18.0 abre com os ícones e, sem internet, o Decodificador de JWT também abre. A atualização da
1.17.0 para a 1.18.0 não foi acompanhada e já não pode ser repetida. O aviso de versão nova só pode ser visto com a publicação da
1.19.0, e o restante depende de um celular real ou da instalação: tudo isso continua na lista abaixo.

### A validar

- [ ] Com a 1.18.0 aberta, a publicação da 1.19.0 mostra "Há uma versão nova". Depois não recarrega, e Atualizar recarrega e mostra
      "Sistema Atualizado".
- [ ] O Conversor de Base64 aparece no menu e na página inicial, converte nos dois sentidos, copia o resultado e abre sem internet.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido e nenhum destaque fica preso após o toque.
- [ ] Em um celular real, a pinça aproxima os mapas, e os com muitas divisões, como os da Turquia e de Minas Gerais, abrem sem demora.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.18.0 (2026-12-27)

A versão nova só entra em uso quando você escolher.

### Alterado

- Quando há uma versão nova, o site não recarrega mais sozinho: um aviso mostra "Há uma versão nova", com os botões Atualizar e
  Depois, e fica na tela até a escolha.
- Atualizar recarrega todas as abas do site e mostra "Sistema Atualizado". O que estiver digitado e não salvo se perde.
- Depois mantém a versão atual. O aviso volta ao abrir ou recarregar o site e ao voltar para a aba depois de uma hora.

### Validação da versão anterior (1.17.0)

No site publicado, com o Chrome, passaram: as fichas do país, do estado e da cidade; e, sem internet, a página inicial, o Mapa-múndi
e o mapa da Turquia, com os ícones. A atualização da 1.16.0 para a 1.17.0 não foi acompanhada e já não pode ser repetida. O restante
depende de um celular real ou da instalação e continua na lista abaixo.

### A validar

- [ ] Com a 1.17.0 aberta, a publicação da 1.18.0 ainda recarrega a página sozinha, uma única vez, e mostra "Sistema Atualizado": quem
      decide é a versão antiga. O tema escolhido antes é mantido.
- [ ] Com a 1.18.0 aberta, a publicação seguinte mostra "Há uma versão nova". Depois não recarrega, e Atualizar recarrega e mostra
      "Sistema Atualizado".
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido e nenhum destaque fica preso após o toque.
- [ ] Em um celular real, a pinça aproxima os mapas, e os com muitas divisões, como os da Turquia e de Minas Gerais, abrem sem demora.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.17.0 (2026-12-27)

O site passa a usar os mapas e os demais componentes novos da biblioteca, e fica mais leve e mais fácil de usar pelo teclado.

### Adicionado

- Os mapas podem ser usados pelo teclado: as setas vão de um lugar a outro, digitar vai pelo nome, e Enter escolhe.
- Botões para aproximar, afastar e voltar ao início nos mapas, além da roda do mouse e do gesto de pinça.
- Os lugares pequenos demais para se ver, como Singapura e Vaticano, já aparecem marcados com um ponto e podem ser clicados.
- O conteúdo e o cabeçalho do token aparecem coloridos no Decodificador de JWT.
- Quem nunca escolheu um tema acompanha o do sistema.

### Alterado

- As divisas dos mapas têm mais contraste.
- A esfera do Mapa-múndi abre na África, e não mais no Brasil. O centro inicial foi pedido à biblioteca.
- Limpar uma escolha agora é um botão dentro da própria lista.
- Ir para o país é um link: abre em nova aba e só aparece com um país escolhido.
- O ponto da sede, no mapa de ruas, é explicado abaixo do mapa.
- O carregamento inicial caiu de 838 kB para 665 kB, porque só os ícones usados são publicados, sem as fontes deles.
- O tema escolhido antes continua valendo.
- Para quem desenvolve: `@masterkeymaterial/ui` 6.2.0, com a skill dela em `.claude/skills/`. Saíram os componentes próprios de mapa,
  esfera e ruas, o serviço de tema e os contornos de foco. O [SUGESTOES-UI.md](SUGESTOES-UI.md) mostra o que foi atendido e o que
  continua aberto.

### Corrigido

- Clicar no texto "O segredo está em Base64" marca a opção, e a borda da caixa ficou visível.
- Os botões respondem a Espaço e a leitores de tela em toda a interface.

### Validação da versão anterior (1.16.0)

No site publicado, com o Chrome, passaram: Andorra, Porto Rico, Maldivas, Vaticano e Antártida, pelo clique no Mapa-múndi e pela lista,
com as ruas; e o Distrito Federal, pelo clique e pelos dois links. O restante depende de um celular real, da instalação ou de uma
nova publicação, e continua na lista abaixo.

### A validar

- [ ] Com a 1.16.0 aberta, a publicação da 1.17.0 recarrega a página sozinha, uma única vez, e mostra "Sistema Atualizado". O tema
      escolhido antes é mantido.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido e nenhum destaque fica preso após o toque.
- [ ] Em um celular real, a pinça aproxima os mapas, e os com muitas divisões, como os da Turquia e de Minas Gerais, abrem sem demora.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.
- [ ] Os dados do país, do estado e da cidade aparecem nas fichas dos dois mapas.
- [ ] Sem internet, os mapas e todos os ícones aparecem.

## 1.16.0 (2026-12-25)

O Mapa do país está completo: os 250 lugares do Mapa-múndi abrem o próprio mapa.

### Adicionado

- Mapa de mais 72 países e territórios, só com o contorno, porque são pequenos ou não têm divisões. O clique leva às ruas do lugar
  inteiro. Entre eles estão Andorra, Malta, Hong Kong, Porto Rico e Antártida.
- Contorno do OpenStreetMap, mais detalhado, para 14 lugares muito pequenos, como Gibraltar, Aruba e Vaticano. Esses arquivos
  seguem a licença ODbL.
- Nos arquipélagos espalhados, como Maldivas, Kiribati e Polinésia Francesa, as ilhas pequenas demais para se ver aparecem como
  círculos.

### Alterado

- O Distrito Federal vai direto às ruas de Brasília, com os dados dos dois. Os links `#estado-DF` e `#cidade-DF-5300108`
  continuam valendo e levam ao mesmo lugar.
- No Mapa-múndi, o botão Ir para o país vale para qualquer lugar escolhido.
- Para quem desenvolve: `npm run mapas-do-osm` substitui `npm run mapa-monaco`, e as regras do plano de expansão agora estão no
  `AGENTS.md` e no `README.md`.

### Validação da versão anterior (1.15.0)

No site publicado, com o Chrome, passaram: Argentina, Estados Unidos, Portugal, Reino Unido e Ucrânia, pelo clique e pelo link da
divisão; Singapura e Mônaco; Alemanha, Japão, Nigéria, Rússia e Fiji, a partir do Mapa-múndi; dados do país ao lado das ruas;
mapas sem internet; e a sequência do Brasil até a cidade. O restante continua na lista abaixo.

### A validar

- [ ] Com uma versão anterior aberta, a publicação da 1.16.0 recarrega a página sozinha, uma única vez, e mostra "Sistema Atualizado"
      por 3 segundos.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido com o mapa novo e nenhum clareamento fica preso após o
      toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.
- [ ] Em um celular real, um mapa com muitas divisões, como o da Turquia, abre sem demora.
- [ ] Andorra, Porto Rico, Maldivas, Vaticano e Antártida abrem pelo clique no Mapa-múndi e pela lista, com as ruas abaixo.
- [ ] Distrito Federal, pelo clique na Região Centro-Oeste e pelos dois links, mostra as ruas de Brasília e os dados dos dois.

## 1.15.0 (2026-12-25)

O Mapa do país chega a todos os países com divisões grandes o bastante para um mapa: são 178 lugares na lista.

### Adicionado

- Mapa das divisões de mais 170 países, com o nome em português ou no idioma local, o tipo e o código de cada uma. O clique, a
  lista e o link funcionam como nos países da versão anterior.
- Quadros abaixo do mapa para as ilhas distantes, como Canárias, Galápagos, Okinawa, San Andrés e Chatham.
- Todos os mapas novos abrem sem internet. O aplicativo guarda cerca de 1,7 MB a mais.

### Alterado

- Dez países aparecem por região, como França, Itália e Filipinas, porque as divisões da fonte são miúdas demais.
- A fonte ainda não traz algumas reformas recentes, como as do Quênia, do Nepal e do Vietnã. A lista está no
  [README](README.md#mapas-dos-outros-países).
- Kiribati fica sem divisões, porque nenhum dos arquipélagos dele passa de 500 km². O contorno chega na próxima versão.

### Corrigido

- Buenos Aires aparecia como distrito federal. Agora aparece como província.

### Validação da versão anterior (1.14.0)

A 1.14.0 ainda não foi publicada. Os itens dela continuam na lista abaixo.

### A validar

- [ ] Com a 1.13.0 aberta, a publicação da versão nova recarrega a página sozinha, uma única vez, e mostra "Sistema Atualizado"
      por 3 segundos.
- [ ] Argentina, Estados Unidos, Portugal, Reino Unido e Ucrânia abrem pelo clique, pela lista e pelo link da divisão.
- [ ] Singapura e Mônaco levam às ruas do país inteiro.
- [ ] Os dados do país aparecem ao lado das ruas, com a chave de produção.
- [ ] Sem internet, depois da primeira visita, os mapas dos países abrem.
- [ ] No Brasil, a sequência país, região, estado e cidade continua igual.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido com o mapa novo e nenhum clareamento fica preso após o
      toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.
- [ ] Alemanha, Japão, Nigéria, Rússia e Fiji abrem pelo clique no Mapa-múndi, com o mapa inteiro visível.
- [ ] Em um celular real, um mapa com muitas divisões, como o da Turquia, abre sem demora.

## 1.14.0 (2026-12-25)

O Mapa do país começa a chegar ao mundo inteiro: Argentina, Estados Unidos, Portugal, Reino Unido, Singapura e Ucrânia.

### Adicionado

- Mapa das divisões de cinco países novos. Clicar em uma, ou escolher na lista, abre as ruas dela, com o tipo, o código
  ISO 3166-2 e os dados do país ao lado. O link `?pais=AR#divisao-B` pode ser salvo ou compartilhado.
- Singapura, só com o contorno: o clique leva às ruas do país inteiro, como em Mônaco.
- Alasca, Havaí, Açores e Madeira aparecem em quadros abaixo do mapa. Uma divisão pequena demais para se ver, como o Distrito
  de Colúmbia, ganha um ponto quando é escolhida.
- Os mapas novos abrem sem internet. Só as ruas e os dados do país precisam dela.

### Alterado

- Ao atualizar o site, o aplicativo baixa só os arquivos que mudaram. Os outros vêm da versão anterior, depois de conferidos.
- Mônaco usa o mesmo formato de arquivo dos países novos e também abre sem internet.
- Para quem desenvolve: `npm start` usa a chave `MK-DEV-TOOLS-TEST`, e `npm run conferir-coordenadas`, a chave de servidor
  `MK-DEV-TOOLS-TEST-DEV`. `MASTERKEY` é só a do site publicado.

### Corrigido

- No `npm start`, o Mapa do país não abria, porque o servidor de desenvolvimento não carregava o estilo do Leaflet. O site
  publicado não tinha esse problema.

### Validação da versão anterior (1.13.0)

No site publicado, com o Chrome, passaram: clique em Mônaco fora do contorno, botão Ver as ruas pelo teclado, link direto para
Curitiba e dados da API no Paraná e em Curitiba. O restante continua na lista abaixo.

### A validar

- [ ] Com a 1.13.0 aberta, a publicação da 1.14.0 recarrega a página sozinha, uma única vez, e mostra "Sistema Atualizado"
      por 3 segundos.
- [ ] Argentina, Estados Unidos, Portugal, Reino Unido e Ucrânia abrem pelo clique, pela lista e pelo link da divisão.
- [ ] Singapura e Mônaco levam às ruas do país inteiro.
- [ ] Os dados do país aparecem ao lado das ruas, com a chave de produção.
- [ ] Sem internet, depois da primeira visita, os mapas dos países abrem.
- [ ] No Brasil, a sequência país, região, estado e cidade continua igual.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido com o mapa novo e nenhum clareamento fica preso após o
      toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.13.0 (2026-12-25)

O Mapa do país para no nível da cidade: bairros e outras regiões pequenas não têm mais mapa.

### Alterado

- Mônaco aparece inteiro, sem os bairros. Clicar em qualquer parte do mapa, ou no botão Ver as ruas, leva ao mapa de ruas. O
  link `?pais=MC#pais-MC` continua valendo.
- Países e divisões com menos de 500 km² não são subdivididos. Antes, o limite era de 435 km² e valia só para países.
- A regra do projeto passa a permitir estado da interface no `localStorage` e no `sessionStorage`, sem nada sensível. O
  banco do navegador continua sendo a primeira opção, e o que é digitado nas ferramentas só vai para ele. O que o site guarda
  hoje não mudou.

### Removido

- Lista de bairros e destaque do bairro escolhido em Mônaco.

### Validação da versão anterior (1.12.0)

No site publicado, com o Chrome, passou: a primeira visita e as recargas não mostram o aviso "Sistema Atualizado". A recarga
automática só pode ser vista na publicação desta versão. Os testes em um celular real e a instalação pelo menu do navegador
dependem de teste manual. Tudo isso continua na lista abaixo. O aviso antigo da 1.11.0 não foi validado e saiu da lista, porque
essa versão já foi substituída.

### A validar

- [ ] Com a 1.12.0 aberta, a publicação da 1.13.0 recarrega a página sozinha, uma única vez, e mostra "Sistema Atualizado"
      por 3 segundos.
- [ ] No Mapa-múndi, Ir para o país abre Mônaco, sem bairros. Clicar no mapa, também fora do contorno, leva às ruas.
- [ ] Em Mônaco, o botão Ver as ruas faz o mesmo pelo teclado, e os dados do país aparecem ao lado das ruas.
- [ ] No Brasil, a sequência país, região, estado e cidade continua igual.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido com o mapa novo e nenhum clareamento fica preso após o
      toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.12.0 (2026-12-25)

O site passa a se atualizar sozinho.

### Alterado

- Quando há uma versão nova, a página recarrega sozinha assim que o download termina, em todas as abas abertas. Antes, um
  aviso pedia para clicar em Atualizar. O que estiver digitado e não salvo se perde.
- Depois de recarregar, um aviso de 3 segundos mostra "Sistema Atualizado".

Quem está na 1.11.0 ainda vê o aviso antigo uma última vez, porque ele faz parte daquela versão. O aviso novo aparece a
partir da atualização seguinte.

### Validação da versão anterior (1.11.0)

No site publicado, com o Chrome, passaram: cliques do Brasil até as ruas de Curitiba, escolha pelas listas, ruas com
contorno, sede e dados, link direto para a cidade, botão Voltar e Mônaco a partir do Mapa-múndi. Os testes em um celular
real e a instalação pelo menu do navegador dependem de teste manual e continuam na lista abaixo.

### A validar

- [ ] Na 1.11.0, o aviso antigo aparece uma última vez, e Atualizar leva à 1.12.0.
- [ ] Na publicação seguinte à 1.12.0, a página recarrega sozinha, uma única vez, e mostra "Sistema Atualizado" por 3
      segundos.
- [ ] Recarregar de novo não repete o aviso, e a primeira visita não o mostra.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido com o mapa novo e nenhum clareamento fica preso após o
      toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.11.0 (2026-12-25)

O Mapa do país agora vai do país até as ruas da cidade, e Mônaco entrou na lista.

### Adicionado

- Mapa de ruas no último nível, com o Leaflet e o OpenStreetMap: contorno do município, ponto da sede e dados ao lado.
- Cada clique, no mapa ou na lista, leva a tela ao título do próximo nível: país, região, estado e cidade.
- Cada nível tem um link próprio, que pode ser salvo ou compartilhado. O botão Voltar do navegador retorna um nível.
- Mônaco, com os 7 bairros e os 2 setores reservados. Por ser pequeno, tem um mapa só, seguido das ruas do país inteiro.
- Lista de países sempre visível no Mapa do país.

### Alterado

- Os dados da cidade ficam ao lado do mapa de ruas, e não mais junto dos dados do estado.
- Clicar de novo no estado, no mapa do país ou da região, fecha a cidade aberta.
- O site passa a carregar imagens do OpenStreetMap, só no mapa de ruas.

### Conferência das coordenadas

Das 5.571 sedes de município, 5.569 ficam dentro do contorno mostrado. As outras duas ficam na divisa: Catuji (MG), a 34
metros, e Flor da Serra do Sul (PR), a 10 metros.

### Validação da versão anterior (1.10.1)

No site publicado, com o Chrome, passaram: países acompanhando o zoom, Antártida inteira, clique em Barbados com o zoom no
máximo e altura do mapa plano. O teste em um celular real e a instalação pelo menu do navegador dependem de teste manual e
continuam na lista abaixo.

### A validar

- [ ] No Brasil, clicar no Paraná leva à Região Sul; clicar nele de novo, no mapa da região, leva ao Paraná; clicar em
      Curitiba leva ao mapa de ruas.
- [ ] Escolher o estado e a cidade nas listas faz o mesmo.
- [ ] As ruas, o contorno, o ponto da sede e os dados de Curitiba aparecem.
- [ ] Abrir um link com `#cidade-PR-4106902` em uma aba nova vai direto para Curitiba.
- [ ] Voltar, no navegador, retorna um nível.
- [ ] No Mapa-múndi, Ir para o país abre Mônaco. Clicar em um bairro leva às ruas, com ele em destaque.
- [ ] Em um celular real, arrastar e aproximar o mapa de ruas com os dedos funciona, e ainda dá para rolar a página.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido com o mapa novo e nenhum clareamento fica preso após o
      toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.10.1 (2026-12-25)

Correção do zoom no Mapa-múndi.

### Corrigido

- Ao aproximar a esfera, os países crescem junto com ela. Antes, ficavam menores que o fundo, como uma esfera dentro da
  outra, e a Antártida sumia antes da borda. Com o zoom alto, os países saíam da tela e não podiam ser clicados.

### Validação da versão anterior (1.10.0)

No site publicado, com o Chrome, passaram: mapa novo na esfera e no plano, Antártida inteira, pontos de Singapura e do
Vaticano, Rússia sem emenda e dados do país. Falhou o clique em Barbados com o zoom no máximo, pelo defeito corrigido
nesta versão. O teste em um celular real e a instalação pelo menu do navegador dependem de teste manual e continuam na
lista abaixo.

### A validar

- [ ] Ao aproximar a esfera, em qualquer nível, os países acompanham o tamanho dela e a grade.
- [ ] Aproximar uma vez e arrastar para cima até o polo sul mostra a Antártida inteira, sem corte dentro da esfera.
- [ ] Clicar em uma ilha pequena com o zoom no máximo, como Barbados, a escolhe.
- [ ] O mapa plano continua cabendo na altura da tela.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido com o mapa novo e nenhum clareamento fica preso após o
      toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.10.0 (2026-12-25)

Mapa novo e mais detalhado no Mapa-múndi, com todos os lugares desenhados.

### Adicionado

- Os 250 lugares da lista agora têm desenho no Mapa-múndi. Antes eram 175: faltavam a Antártida, ilhas do Caribe e do
  Pacífico e países pequenos, como Singapura e Malta.

### Alterado

- O mapa vem do Natural Earth 1:10m, em domínio público, com litoral e fronteiras mais detalhados e sem vãos entre os países.
- O Saara Ocidental aparece inteiro, e o norte de Chipre faz parte de Chipre, como nos códigos da API.
- O ponto que marca os lugares pequenos aparece na hora, sem esperar os dados.
- O mapa plano ficou mais alto, para mostrar a Antártida.

### Validação da versão anterior (1.9.0)

Sem falhas no site publicado, com o Chrome: abertura na esfera, arraste, clique, lista, pontos, zoom, teclado, troca entre
Esfera e Plano e data da última atualização. O teste em um celular real e a instalação pelo menu do navegador dependem de
teste manual e continuam na lista abaixo.

### A validar

- [ ] O Mapa-múndi mostra o mapa novo na esfera e no plano, sem vãos entre os países.
- [ ] Escolher a Antártida mostra o continente inteiro na esfera, sem linha até o polo.
- [ ] Escolher Singapura ou o Vaticano mostra um ponto na esfera e no plano.
- [ ] A Rússia aparece sem emenda no extremo leste.
- [ ] Clicar em uma ilha pequena com o zoom no máximo, como Barbados, a escolhe.
- [ ] Os dados do país aparecem abaixo do mapa.
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido com o mapa novo e nenhum clareamento fica preso após o
      toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.9.0 (2026-12-25)

O Mapa-múndi virou um globo.

### Adicionado

- Mapa-múndi em uma esfera grande e clicável, que gira ao arrastar com o mouse ou o dedo. Escolher um país, no globo ou na
  lista, o traz para a frente.
- Botões de aproximar e afastar. Pelo teclado, as setas giram o globo, e mais e menos mudam o zoom.
- Botão para alternar entre Esfera e Plano, sem perder o país escolhido.
- Mês e ano da última atualização da ferramenta, no Mapa-múndi e no Mapa do país.

### Alterado

- No Mapa-múndi, os dados do país ficam abaixo do mapa, em colunas, e não mais ao lado.
- Na esfera, a Antártida e os outros lugares que o mapa plano não alcança também são marcados com um ponto.

### Validação da versão anterior (1.8.0)

Sem falhas no site publicado, com o Chrome: foco da busca nos dois temas e na largura do celular, Limpar da cidade e foco
pelo teclado. O toque em um celular real e a instalação pelo menu do navegador dependem de teste manual e continuam na
lista abaixo.

### A validar

- [ ] O Mapa-múndi abre na esfera, com a América do Sul de frente.
- [ ] Arrastar gira a esfera sem escolher um país, e clicar em um país o escolhe e centraliza.
- [ ] Escolher o Japão pela lista gira a esfera até ele, e os dados aparecem abaixo.
- [ ] Escolher Singapura ou a Antártida mostra um ponto na esfera.
- [ ] Os botões de zoom, as setas e as teclas mais e menos funcionam.
- [ ] Alternar entre Esfera e Plano mantém o país escolhido.
- [ ] As duas ferramentas de mapa mostram "Última atualização: dezembro de 2026".
- [ ] Em um celular real, arrastar gira a esfera, o giro é fluido e nenhum clareamento fica preso após o toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.8.0 (2026-12-25)

Ajustes nas listas dos mapas e no fluxo de publicação.

### Adicionado

- Mapa do país: botão Limpar ao lado da lista de cidades, que tira só a cidade e mantém o estado.

### Alterado

- O commit na `master` continua fazendo parte de cada iteração, mas a publicação volta a ser manual, pelo desenvolvedor.

### Corrigido

- Na busca dentro das listas, o contorno de foco acompanha os cantos arredondados e envolve o campo inteiro. Antes, era
  quadrado e aparecia cortado.
- Acionar Limpar com a tecla Enter, no Mapa-múndi e no Mapa do país, não abre mais a lista sozinha.

### Validação da versão anterior (1.7.0)

Sem falhas no site publicado, com o Chrome e a API real: Ir para o país, URL com e sem país, Paraná, troca pelo mapa da
região, dados de cidade, busca sem acento, Fernando de Noronha, largura do celular, os dois temas e uso sem internet. O
toque em um celular real e a instalação pelo menu do navegador dependem de teste manual e continuam na lista abaixo.

### A validar

- [ ] No Mapa-múndi e no Mapa do país, a busca dentro da lista mostra o foco arredondado e sem cortes, nos temas claro e
      escuro e no celular.
- [ ] Com uma cidade escolhida, o Limpar ao lado dela tira a cidade do mapa e dos dados e mantém o estado.
- [ ] Sem cidade escolhida, esse botão fica desabilitado.
- [ ] Pelo teclado, Limpar leva o foco para a lista, sem abri-la, e um novo Enter a abre.
- [ ] Em um celular real, nenhum clareamento fica preso após o toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.7.0 (2026-12-25)

Nova ferramenta: Mapa do país, que começa pelo Brasil.

### Adicionado

- Mapa do país: clicar em um estado mostra, ao lado, a região dele e, abaixo, o estado dividido em cidades, com os dados
  do estado. O estado também pode ser trocado no mapa da região.
- Clicar em uma cidade mostra população, área, densidade, gentílico, DDD, regiões do IBGE, fuso e os códigos IBGE e
  SIAFI/TOM.
- Listas de estados e de cidades com busca, que fazem o mesmo que o clique e funcionam pelo teclado.
- Botão Ir para o país, no Mapa-múndi, que abre a ferramenta nova com o país na URL. Por enquanto, só vale para o Brasil.
  Sem país na URL, a ferramenta mostra uma lista para escolher.
- Mapas do IBGE com os 27 estados e os 5.571 municípios, publicados com o site: funcionam sem internet. Os dados vêm da
  API MasterKey, que recebe o código do estado ou da cidade escolhida.

### Validação da versão anterior (1.6.0)

Sem falhas no site publicado, com o Chrome e a API real: consulta única por país, Singapura, Antártida, Kosovo, Porto
Rico, texto copiado, mapa que acompanha a rolagem, largura do celular e os dois temas. O toque em um celular real e a
instalação pelo menu do navegador dependem de teste manual e continuam na lista abaixo.

### A validar

- [ ] No Mapa-múndi, Ir para o país só fica disponível com o Brasil escolhido e abre `/mapa-pais?pais=BR`.
- [ ] Abrir ou recarregar `/mapa-pais?pais=BR` mostra o Brasil, e `/mapa-pais` mostra a lista de países.
- [ ] Clicar no Paraná marca o estado no país e na Região Sul e mostra as 399 cidades e os dados do estado.
- [ ] Trocar o estado pelo mapa da região atualiza o país, o estado e os dados, e limpa a cidade.
- [ ] Clicar em uma cidade mostra os dados dela, e a lista de cidades encontra nomes sem acento.
- [ ] Em Pernambuco, Fernando de Noronha aparece no quadro e pode ser escolhido.
- [ ] No celular, os mapas e os dados descem na vertical e cabem na tela, nos temas claro e escuro.
- [ ] Sem internet, os mapas abrem, e os dados mostram um erro com Tentar de novo.
- [ ] Em um celular real, nenhum clareamento fica preso após o toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.6.0 (2026-12-25)

O Mapa-múndi usa os dados corrigidos e ampliados da API MasterKey.

### Adicionado

- Nome oficial, capital, sub-região, densidade, moeda, domínio de internet e fusos horários, com a diferença atual para o
  UTC e os nomes IANA.
- 75 lugares pequenos demais para o desenho, como Singapura, Malta e Cabo Verde, na lista de países. Ao escolher um deles,
  um ponto mostra onde ele fica.
- Dados do Kosovo, com o aviso de que os códigos dele não são da ISO.

### Alterado

- A população aparece por inteiro, com ano e fonte, e a área, com a fonte.
- Os idiomas são separados em oficiais, oficiais em parte do território, nacionais e de uso comum.
- O DDI mostra o código de área dos países que dividem o +1.
- O nome do país é sempre o mesmo da lista, também no texto copiado.
- Cada país escolhido faz uma consulta à API, e não três.
- No computador, o mapa continua visível ao rolar os dados.

### Validação da versão anterior (1.5.0)

Sem falhas no site publicado, com o Chrome: destaque do continente pelo mapa e pelo mouse, Limpar, página sem foco
inicial, contorno do campo inteiro, temas claro e escuro e largura do celular. O destaque após o toque em um celular real e a
instalação pelo menu do navegador dependem de teste manual e continuam na lista abaixo.

### A validar

- [ ] Clicar em um país mostra os dados novos com uma só consulta à API.
- [ ] Escolher Singapura na lista mostra um ponto no lugar certo e tinge a Ásia.
- [ ] Escolher a Antártida mostra os dados e avisa que o lugar fica fora do mapa.
- [ ] Kosovo mostra os dados e avisa que os códigos não são da ISO.
- [ ] Porto Rico mostra o DDI com os códigos de área.
- [ ] Copiar leva todos os dados, com o nome da lista.
- [ ] No computador, o mapa acompanha a rolagem, e no celular a página cabe na tela, nos temas claro e escuro.
- [ ] Em um celular real, nenhum clareamento fica preso após o toque.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.5.0 (2026-12-24)

O Mapa-múndi destaca o continente inteiro.

### Adicionado

- Escolher um país tinge o continente dele com 15% da cor principal.
- Passar o mouse em um país clareia o continente dele em 15%. O país sob o mouse continua com o destaque próprio.

### Corrigido

- O foco da lista de países contorna o campo inteiro, e não só o texto. A página também não abre mais com o foco na lista.

### Validação da versão anterior (1.4.0)

Sem falhas no site publicado, com o Chrome e a API real: placeholder, dados, cliques seguidos, Kosovo, lista pelo teclado e
sem acento, uso sem internet, celular e os dois temas. O aviso de versão nova apareceu da 1.3.0 para a 1.4.0 e manteve o
texto digitado. A instalação pelo menu do navegador depende de teste manual e continua na lista abaixo.

### A validar

- [ ] Escolher um país, no mapa ou na lista, tinge o continente dele, e Limpar desfaz.
- [ ] Passar o mouse clareia só o continente do país, também quando outro continente está tingido.
- [ ] Os destaques são visíveis nos temas claro e escuro, e no celular nenhum clareamento fica preso após o toque.
- [ ] A página abre sem foco na lista. Pelo teclado, o foco contorna o campo inteiro, e Limpar volta para ele.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.4.0 (2026-12-24)

Nova ferramenta: Mapa-múndi, a primeira que consulta uma API.

### Adicionado

- Mapa-múndi: clicar em um país mostra, ao lado, continente, população, área, idiomas, códigos de localidade, DDI e os
  códigos ISO, Siscomex e SPED. Enquanto a API não responde, um placeholder ocupa o lugar de cada dado.
- Lista de países com busca, que faz o mesmo que o clique e funciona pelo teclado.
- Botões Copiar e Limpar, e aviso em linguagem clara, com Tentar de novo, quando a consulta falha.

### Alterado

- O site agora se conecta à API MasterKey, somente no Mapa-múndi e somente quando um país é escolhido. A consulta envia o
  código do país e o endereço do site. O navegador continua bloqueando qualquer outro endereço.

### Validação da versão anterior (1.3.0)

Sem falhas no site publicado, com o Chrome: salvar, substituir, carregar e excluir, modais pelo teclado, no celular e nos
dois temas, ícone no topo e frase antiga removida. O aviso de versão nova só aparece com a publicação desta versão, e a
instalação pelo menu do navegador depende de teste manual: os dois continuam na lista abaixo.

### A validar

- [ ] Clicar em um país mostra o placeholder e depois os dados.
- [ ] A lista encontra países sem acento e funciona só com o teclado.
- [ ] Clicar em dois países seguidos mostra os dados do último.
- [ ] Kosovo, que a API não tem, mostra um aviso.
- [ ] Sem internet, a página abre, e a consulta mostra um erro com Tentar de novo.
- [ ] O mapa é legível nos temas claro e escuro, e a página cabe na tela do celular.
- [ ] Da 1.3.0 para a 1.4.0, o aviso de versão nova aparece, e o texto digitado continua até clicar em Atualizar.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.3.0 (2026-12-24)

O Decodificador de JWT salva e carrega o que foi preenchido.

### Adicionado

- Botão Salvar, que pede um nome e guarda o token, o segredo ou a chave e a opção de Base64 no banco do navegador, sem
  criptografia. Os resultados não são salvos. Salvar com um nome que já existe substitui o item, com aviso antes.
- Botão Carregar, disponível quando há itens salvos. Escolher um item da lista substitui os campos atuais.
- Lixeira na lista de itens salvos, que exclui, depois de confirmar, tudo o que foi salvo nesta ferramenta.
- Ícone do sistema à esquerda do nome, no topo.

### Alterado

- O site não afirma mais que nada é enviado ou salvo. O que é digitado continua sem sair do navegador nesta versão, mas
  há comunicações com API previstas.

### Validação da versão anterior (1.2.0)

Sem falhas no site publicado, com o Chrome: instalação sem impedimentos, uso sem internet, primeira visita sem aviso e
tema mantido. O aviso de versão nova só aparece com a publicação desta versão, e por isso continua na lista abaixo. A
instalação pelo menu do navegador também continua, porque depende de teste manual.

### A validar

- [ ] Salvar só fica disponível com algum campo preenchido, e Carregar só com algum item salvo.
- [ ] Salvar, recarregar a página e carregar o item traz de volta o token, o segredo e a opção de Base64.
- [ ] Salvar com um nome que já existe avisa e substitui o item.
- [ ] A lixeira pede confirmação e exclui tudo o que foi salvo na ferramenta.
- [ ] Os modais funcionam com o teclado, fecham com Esc e cabem na tela do celular, nos temas claro e escuro.
- [ ] O ícone aparece à esquerda do nome no topo, no computador e no celular.
- [ ] A frase sobre nada ser enviado ou salvo não aparece mais.
- [ ] Da 1.2.0 para a 1.3.0, o aviso de versão nova aparece, e o texto digitado continua até clicar em Atualizar.
- [ ] Instalado pelo menu do navegador, o site abre em janela própria, com o ícone certo.

## 1.2.0 (2026-12-24)

O site pode ser instalado como aplicativo e funciona sem internet.

### Adicionado

- Instalação como aplicativo (PWA) pelo menu do navegador, com ícone e janela próprios.
- Uso sem internet depois da primeira visita. O navegador guarda somente os arquivos do próprio site, nunca o que é
  digitado.
- Aviso de versão nova, com os botões Atualizar e Agora não. A página nunca recarrega sozinha, para não apagar o que
  está digitado. Quem escolhe Agora não recebe a versão nova depois de fechar todas as abas do site.
- Conferência de cada arquivo baixado: uma atualização incompleta ou corrompida é descartada, e a versão atual continua
  funcionando.

### Validação da versão anterior (1.1.0)

Aprovada, sem falhas. A lista toda foi testada no site publicado, com o Chrome, em tela de computador e de celular.

### A validar

- [ ] O navegador oferece instalar o site, e o aplicativo instalado abre em janela própria, com o ícone certo.
- [ ] Depois de uma visita, a página inicial e o Decodificador de JWT abrem sem internet, com os ícones.
- [ ] Sem internet, um endereço que não existe mostra a página não encontrada.
- [ ] A primeira visita não mostra aviso de versão nova.
- [ ] Ao publicar a próxima versão, o aviso aparece, e o texto digitado continua na página até clicar em Atualizar.
- [ ] Atualizar mostra a versão nova no rodapé, e Agora não esconde o aviso.
- [ ] O aviso funciona por teclado, cabe na tela do celular e é legível nos temas claro e escuro.
- [ ] O tema e as ferramentas fixadas antes da atualização continuam valendo.

## 1.1.0 (2026-12-24)

O Decodificador de JWT passa a funcionar.

### Adicionado

- Campo para o token, que aceita o texto copiado com `Authorization:`, `Bearer`, aspas ou quebras de linha.
- Conteúdo e cabeçalho do token em JSON indentado, com botão Copiar.
- Resumo dos campos conhecidos (`iss`, `sub`, `aud`, `exp` e outros), com as datas no fuso do computador.
- Aviso de token expirado, que ainda não vale, sem data de expiração ou com data ilegível.
- Campo opcional para conferir a assinatura com o segredo, em texto ou Base64 (HS256, HS384 e HS512), ou com a chave
  pública em PEM, JWK ou JWKS (RS, PS, ES e EdDSA).
- Tokens criptografados (JWE) mostram só o cabeçalho.

### Alterado

- Cada iteração termina com o push, que já inicia a publicação. O fluxo está no `README.md` e no `AGENTS.md`.

### Validação da versão anterior (1.0.0)

Aprovada, sem falhas. A lista toda foi testada no site publicado, com o Chrome, em tela de computador e de celular.

### A validar

- [ ] Ao abrir o Decodificador de JWT, o foco já está no campo do token.
- [ ] Colar um token mostra na hora a validade, o resumo, o conteúdo e o cabeçalho.
- [ ] Um texto que não é um token mostra o motivo logo abaixo do campo.
- [ ] A assinatura confere com o segredo ou a chave pública certos e não confere com os errados.
- [ ] Copiar e Limpar funcionam com o mouse e com as teclas Enter e Espaço.
- [ ] A página cabe na tela do celular e é legível nos temas claro e escuro.
- [ ] Depois de recarregar a página, o token e a chave não aparecem mais.

## 1.0.0 (2026-12-24)

Primeira versão válida do sistema.

### Adicionado

- Este changelog.
- Rodapé em todas as páginas, com a versão publicada e o link para o changelog.

### Alterado

- O sistema passa a se chamar **DEV MK Tools**. O endereço do site e as preferências já salvas continuam os mesmos.
- O fluxo de trabalho por versão está documentado no `README.md` e no `AGENTS.md`.

### Validação da versão anterior (0.0.0)

Aprovada, sem falhas. Os arquivos publicados são iguais aos gerados a partir do código, e tudo o que está listado na
versão 0.0.0 foi testado no site publicado, com o Chrome, em tela de computador e de celular.

### A validar

- [ ] O nome DEV MK Tools aparece no topo, na página inicial e no título da aba de todas as páginas.
- [ ] O rodapé mostra "Versão 1.0.0" na página inicial, no Decodificador de JWT e na página não encontrada.
- [ ] O link do rodapé abre este changelog.
- [ ] O rodapé cabe na tela do celular e é alcançado pelo teclado, com foco visível, nos temas claro e escuro.
- [ ] O tema e as ferramentas fixadas antes da atualização continuam valendo.

## 0.0.0 (2026-12-24)

Base do projeto, publicada para validação.

### Adicionado

- Página inicial com busca por nome e palavra-chave, sem diferenciar acentos nem maiúsculas.
- Ferramentas fixadas no topo da página inicial.
- Menu lateral, que vira um painel no celular.
- Temas claro e escuro, que seguem o sistema até a pessoa escolher um.
- Página do Decodificador de JWT, ainda em construção.
- Página amigável para endereços que não existem.
- Uso completo por teclado, com atalho para pular ao conteúdo.
- Política de segurança que impede o site de enviar dados por `fetch`, XHR ou WebSocket.
- Publicação automática no GitHub Pages, somente quando os testes passam.
