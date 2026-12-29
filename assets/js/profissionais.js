/* Página dos profissionais. O texto já está no HTML; aqui só entra o que se mexe.
   Sem este arquivo a página continua inteira. O formulário não depende dele. */
(function () {
  'use strict';
  var pagina = document.querySelector('.prof');
  if (!pagina) return;
  document.documentElement.classList.add('js-prof');
  var um = function (s, r) { return (r || document).querySelector(s); };
  var todos = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calmo = window.matchMedia('(prefers-reduced-motion: reduce)');
  function conta(nome) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'cta_click', cta_name: nome });
  }
  /* Repete uma animação de CSS que já tocou naquele elemento. */
  function toca(el, classe) {
    el.classList.remove(classe);
    if (calmo.matches) return;
    void el.getBoundingClientRect();
    el.classList.add(classe);
  }

  /* ── Os bilhetes viram agenda ── */
  var caixa = um('.bilhetes'), bilhetes = todos('button', caixa), sobra = bilhetes.length, dicaB = um('.bilhetes-dica');
  function chega(destino) {
    destino.classList.remove('espera');
    toca(destino, 'chegou');
  }
  bilhetes.forEach(function (b, i) {
    var destino = document.getElementById(b.dataset.vai);
    destino.classList.add('espera');
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-disabled') === 'true') return;
      var de = b.getBoundingClientRect(), ate = destino.getBoundingClientRect();
      b.setAttribute('aria-disabled', 'true');
      sobra--;
      dicaB.textContent = sobra ? 'Guardado. ' + (sobra === 1 ? 'Falta 1 bilhete.' : 'Faltam ' + sobra + ' bilhetes.') : 'Pronto: o dia inteiro em um lugar só.';
      if (!sobra) conta('bilhetes_guardados');
      if (!calmo.matches && b.animate) {
        var v = document.createElement('p');
        v.className = 'voa';
        v.setAttribute('aria-hidden', 'true');
        v.textContent = b.textContent;
        v.style.cssText = 'left:' + de.left + 'px;top:' + de.top + 'px;width:' + de.width + 'px;height:' + de.height + 'px';
        document.body.appendChild(v);
        v.animate([
          { transform: 'none', opacity: 1 },
          { transform: 'translate(' + (ate.left - de.left) * .6 + 'px,' + ((ate.top - de.top) * .6 - 50) + 'px) rotate(5deg)', opacity: 1, offset: .6 },
          { transform: 'translate(' + (ate.left - de.left) + 'px,' + (ate.top - de.top) + 'px) scale(.8)', opacity: 0 }
        ], { duration: 560, easing: 'ease-in-out' }).onfinish = function () { v.remove(); };
        setTimeout(function () { chega(destino); }, 420);
      } else chega(destino);
      /* O foco segue para o próximo bilhete, senão ele cairia no começo da página. */
      var proximo = bilhetes.slice(i + 1).concat(bilhetes.slice(0, i)).filter(function (x) { return x.getAttribute('aria-disabled') !== 'true'; })[0];
      if (proximo) proximo.focus({ preventScroll: true });
      else {
        dicaB.tabIndex = -1;
        dicaB.focus({ preventScroll: true });
        setTimeout(function () { um('ul', caixa).hidden = true; }, 700);
      }
    });
  });
  caixa.hidden = false;

  /* ── A estrada: três cancelas abertas até a casa da Marina ── */
  var pista = um('.pista'), mundo = um('.mundo'), carro = um('.carro'), rodas = todos('.roda');
  var cancelas = todos('.cancela'), fala = um('.pista-fala'), anda = um('.pista-pe button'), parada = 0;
  var PONTOS = [0, 322, 642, 968];
  var ACOES = ['Ver o pedido', 'Mandar orçamento', 'Fechar o serviço', 'Ver de novo'];
  var FALAS = ['João achou um serviço perto dele.', 'Viu o pedido sem pagar.', 'Mandou o orçamento sem pagar.', 'Fechou por R$\u00a0180. Os R$\u00a0180 são dele.'];
  function estrada() {
    var x = PONTOS[parada], largura = mundo.getBoundingClientRect().width, escala = largura / 1480;
    cancelas.forEach(function (c, i) { c.classList.toggle('aberta', i < parada); });
    carro.style.transform = 'translateX(' + x + 'px)';
    rodas.forEach(function (r) { r.style.transform = 'rotate(' + x * 2.3 + 'deg)'; });
    /* Em tela estreita a vista acompanha o carro. */
    mundo.style.transform = 'translateX(' + Math.max(pista.clientWidth - largura, Math.min(0, 14 - x * escala)) + 'px)';
    fala.textContent = FALAS[parada];
    anda.textContent = ACOES[parada];
  }
  anda.addEventListener('click', function () {
    parada = (parada + 1) % PONTOS.length;
    if (parada === 3) conta('estrada_completa');
    estrada();
  });
  anda.hidden = false;
  estrada();
  window.addEventListener('resize', estrada);

  /* ── A caixa de ferramentas ── */
  var ferramentas = todos('.caixa button');
  function pega(b) {
    ferramentas.forEach(function (f) {
      f.setAttribute('aria-pressed', String(f === b));
      document.getElementById(f.dataset.uso).classList.toggle('on', f === b);
    });
  }
  ferramentas.forEach(function (b) {
    b.addEventListener('click', function () { pega(b); conta('ferramenta_' + b.id.slice(2)); });
  });
  um('.caixa').hidden = false;
  pega(ferramentas[0]);
})();
