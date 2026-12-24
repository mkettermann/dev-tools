# Changelog

Tudo o que muda no DEV MK Tools, da versão mais nova para a mais antiga.

Cada iteração gera uma versão nova. Antes de começar a próxima, a versão publicada é validada no
[site](https://mkettermann.github.io/dev-tools/) com a lista **A validar** dela, e o resultado entra na versão
seguinte. Não voltamos a versões anteriores: um problema encontrado é corrigido em uma versão nova.

A numeração segue o [versionamento semântico](https://semver.org/lang/pt-BR/): correção sobe o último número,
funcionalidade nova sobe o do meio e mudança incompatível sobe o primeiro.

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
