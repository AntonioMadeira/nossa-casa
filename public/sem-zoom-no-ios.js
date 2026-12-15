// Só no iOS: o Safari não amplia a página ao tocar num campo de texto.
// Porquê, e porque só aqui: o comentário em `public/index.html`.
(function () {
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios) return;
  var v = document.querySelector('meta[name="viewport"]');
  if (v) v.setAttribute('content', v.getAttribute('content') + ', maximum-scale=1');
})();
