---
name: masterkeymaterial-ui
description: Implementa e revisa telas Angular com a @masterkeymaterial/ui. Use ao criar ou alterar qualquer
  interface, escolher um componente, atualizar a biblioteca ou investigar um componente ui-* ou mkm-*.
---

1. Leia as regras do projeto no AGENTS.md. Elas valem mais que esta skill.
2. Confira a versão em node_modules/@masterkeymaterial/ui/package.json. Se não há docs/ nessa pasta, a versão é antiga: a
   documentação da nova se lê sem atualizar o projeto. Em uma pasta temporária, fora dele, rode
   `npm pack @masterkeymaterial/ui@latest` e `tar -xf` no arquivo criado. Ela fica em package/docs/. Para usar um componente
   antes de atualizar, confirme as entradas nos tipos da versão instalada.
3. Escolha o componente em docs/indice.md, no pacote, e leia só a página dele.
4. Leia docs/defeitos-conhecidos.md antes de criar um contorno.
5. Para atualizar, siga docs/migracao/indice.md da versão nova, lida como no item 2: caminho, roteiro com buscas e como voltar.
   Parte das quebras não aparece no build.
6. Não invente entradas: confirme na página ou no arquivo de tipos.
7. Use tokens --sys-*, nunca classes internas nem cores fixas.
8. Se faltar um componente, avise e registre a sugestão onde o projeto pedir.
9. Confira teclado, foco, os dois temas e 320 px de largura. Rode os testes e o build do projeto.
