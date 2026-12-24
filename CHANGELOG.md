# Changelog

Tudo o que muda no DEV MK Tools, da versão mais nova para a mais antiga.

Cada iteração gera uma versão nova. Antes de começar a próxima, a versão publicada é validada no
[site](https://mkettermann.github.io/dev-tools/) com a lista **A validar** dela, e o resultado entra na versão
seguinte. Não voltamos a versões anteriores: um problema encontrado é corrigido em uma versão nova.

A numeração segue o [versionamento semântico](https://semver.org/lang/pt-BR/): correção sobe o último número,
funcionalidade nova sobe o do meio e mudança incompatível sobe o primeiro.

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
