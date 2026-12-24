// Aplica o tema antes da primeira pintura, para a tela não piscar.
// É um arquivo separado porque a CSP de produção bloqueia scripts inline.
(function () {
  var tema = null;
  try {
    tema = localStorage.getItem('dev-tools:tema');
  } catch (erro) {
    // Armazenamento bloqueado: segue o tema do sistema.
  }
  if (tema !== 'light' && tema !== 'dark') {
    tema = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.className = tema + '-theme';
})();
