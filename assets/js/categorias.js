// Cartões de categoria da página inicial com os nomes da lista do app. O HTML já traz os
// nomes, então sem script ou sem resposta a página continua inteira.
(function () {
  var cartoes = document.querySelectorAll('[data-categoria]');
  if (!cartoes.length || !window.fetch) return;
  fetch('https://octisite-github-io.vercel.app/api/categorias')
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (lista) {
      // A lista antiga da API vem sem slug: nesse caso fica o que veio no HTML.
      if (!Array.isArray(lista) || !lista.length || !lista[0].slug) return;
      var nomes = {};
      lista.forEach(function (c) { nomes[c.slug] = c.name; });
      cartoes.forEach(function (cartao) {
        var nome = nomes[cartao.getAttribute('data-categoria')];
        // Categoria que saiu da lista do app sai daqui também.
        if (!nome) { cartao.style.display = 'none'; return; }
        cartao.querySelector('.cat-name').textContent = nome;
      });
    })
    .catch(function () { /* fica o que veio no HTML */ });
})();
