/* Página inicial da Octi. O texto já está no HTML; aqui só entra o que se mexe.
   Sem este arquivo a página continua inteira, com tudo preenchido. */
(function () {
  'use strict';
  var pagina = document.querySelector('.inicio');
  if (!pagina) return;
  document.documentElement.classList.add('js-inicio');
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

  /* ── O combinado: cada linha acertada põe um pingo no título ── */
  var PROBLEMAS = [
    { nome: 'Chuveiro frio', servico: 'Troca da resistência e do disjuntor', joao: 'R$ 180,00', rita: 'R$ 210,00' },
    { nome: 'Torneira pingando', servico: 'Troca do reparo da torneira', joao: 'R$ 90,00', rita: 'R$ 80,00' },
    { nome: 'Parede manchada', servico: 'Pintura da parede da sala', joao: 'R$ 480,00', rita: 'R$ 520,00' },
    { nome: 'Porta que não tranca', servico: 'Troca da fechadura da entrada', joao: 'R$ 170,00', rita: 'R$ 150,00' }
  ];
  var DICAS = ['O que aconteceu aí?', 'Chegaram dois orçamentos. Qual você escolhe?', 'Que dia fica bom?', 'Quem compra o material?'];
  var linhas = todos('[data-linha]'), letras = todos('.abertura .i'), miudas = todos('.folha-is i');
  var dica = um('.folha-dica'), assina = todos('.assina li'), outro = um('.folha .outro');
  var problema, quem, espera;

  function opcoes(n) {
    if (n === 0) return PROBLEMAS.map(function (p) { return { botao: p.nome, texto: p.servico, faz: function () { problema = p; } }; });
    if (n === 1) return [
      { botao: 'João, ' + problema.joao, texto: problema.joao + ', pago direto ao João', faz: function () { quem = 'João'; } },
      { botao: 'Rita, ' + problema.rita, texto: problema.rita + ', pago direto à Rita', faz: function () { quem = 'Rita'; } }
    ];
    if (n === 2) return ['Terça, às 14h', 'Quinta, às 9h', 'Sábado, às 10h'].map(function (d) { return { botao: d, texto: d }; });
    return [{ botao: 'Já no valor', texto: 'Já no valor' }, { botao: 'Eu compro', texto: 'Por sua conta, compra antes da visita' }];
  }
  function pinga(n, posto) {
    letras[n].classList.toggle('falta', !posto);
    miudas[n].classList.toggle('posto', posto);
    if (posto) toca(letras[n], 'cai'); else letras[n].classList.remove('cai');
  }
  function pergunta(n, foca) {
    var linha = linhas[n], dd = um('dd', linha), grupo = document.createElement('div');
    linha.className = 'agora';
    dica.textContent = DICAS[n];
    grupo.className = 'escolhas';
    grupo.setAttribute('role', 'group');
    grupo.setAttribute('aria-label', DICAS[n]);
    opcoes(n).forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.botao;
      b.addEventListener('click', function () {
        if (o.faz) o.faz();
        escreve(n, o.texto);
      });
      grupo.appendChild(b);
    });
    dd.textContent = '';
    dd.appendChild(grupo);
    if (foca) um('button', grupo).focus({ preventScroll: true });
  }
  function escreve(n, texto) {
    var dd = um('dd', linhas[n]), escrito = document.createElement('span');
    escrito.className = 'escrito';
    escrito.textContent = texto;
    linhas[n].className = '';
    dd.textContent = '';
    dd.appendChild(escrito);
    toca(escrito, 'novo');
    pinga(n, true);
    if (n === 0) conta('combinado_comecou');
    if (n < 3) return pergunta(n + 1, true);
    conta('combinado_pronto');
    dica.textContent = 'Todos os pingos no lugar. Falta cada um confirmar.';
    assina[0].classList.add('sim');
    outro.hidden = false;
    outro.focus({ preventScroll: true });
    espera = setTimeout(function () {
      assina[1].textContent = quem + ' confirmou';
      assina[1].classList.add('sim');
      dica.textContent = 'Combinado. Agora ninguém fica com dúvida.';
    }, 900);
  }
  function combinado(foca) {
    clearTimeout(espera);
    dica.hidden = false;
    outro.hidden = true;
    assina.forEach(function (li, i) { li.classList.remove('sim'); li.textContent = i ? 'O profissional confirma' : 'Você confirma'; });
    linhas.forEach(function (l, i) { l.className = 'vazio'; um('dd', l).textContent = ''; pinga(i, false); });
    pergunta(0, foca);
  }
  outro.addEventListener('click', function () { combinado(true); });
  combinado(false);

  /* ── A casa da Marina ── */
  var comodos = todos('.comodo'), ficha = um('#ficha'), feitos = 0;
  function resta() {
    var n = comodos.length - feitos;
    return n === 0 ? 'Tudo no lugar. A Marina agradece.' : n === 1 ? 'Falta 1 conserto' : 'Faltam ' + n + ' consertos';
  }
  comodos.forEach(function (c) {
    c.addEventListener('click', function () {
      var arruma = c.getAttribute('aria-pressed') !== 'true';
      c.setAttribute('aria-pressed', String(arruma));
      feitos += arruma ? 1 : -1;
      um('.ficha-conta', ficha).textContent = resta();
      um('.ficha-nome', ficha).textContent = c.dataset.nome;
      um('.ficha-fala', ficha).textContent = arruma ? 'Conte assim: “' + c.dataset.fala + '”' : 'Estragou de novo. Toque para consertar.';
      if (arruma) conta(feitos === comodos.length ? 'casa_completa' : 'casa_' + c.id.slice(2));
    });
  });

  /* ── O pingo passa de mão ── */
  var quadra = um('#quadra'), bola = um('.bola'), balao = um('.balao'), alvo = um('.alvo');
  var falas = todos('.falas li'), botao = um('.passar'), nota = um('.passa-nota'), vez = 0;
  var jogador = function (q) { return um('.jogador[data-quem="' + q + '"]', quadra); };
  function lugar() {
    var q = quadra.getBoundingClientRect(), r;
    if (vez >= falas.length) {
      /* O pingo pousa em cima do i do meio. */
      r = alvo.getBoundingClientRect();
      return { x: r.left + r.width / 2 - q.left, y: r.top - q.top - bola.offsetHeight * .36 };
    }
    r = um('svg', jogador(falas[vez].dataset.quem)).getBoundingClientRect();
    return { x: r.left + r.width / 2 - q.left, y: r.top - q.top - bola.offsetHeight * .72 };
  }
  var onde;
  function move(voa) {
    var ate = lugar(), de = onde;
    onde = ate;
    bola.style.transform = 'translate(' + ate.x + 'px,' + ate.y + 'px)';
    if (!voa || calmo.matches || !bola.animate || !de) return;
    var quadros = [], alto = Math.min(110, Math.abs(ate.x - de.x) * .35 + 30);
    for (var i = 0; i <= 14; i++) {
      var t = i / 14, x = de.x + (ate.x - de.x) * t, y = de.y + (ate.y - de.y) * t - alto * 4 * t * (1 - t);
      quadros.push({ transform: 'translate(' + x + 'px,' + y + 'px)' });
    }
    bola.animate(quadros, { duration: 620, easing: 'cubic-bezier(.45,.05,.6,1)' });
  }
  function mostra(voa) {
    var fim = vez >= falas.length, li = falas[Math.min(vez, falas.length - 1)], q = li.dataset.quem;
    quadra.classList.toggle('acabou', fim);
    balao.dataset.quem = q;
    um('.balao-quem').textContent = fim ? 'Serviço pronto' : um('h3', li).textContent;
    um('.balao-fala').textContent = fim ? 'Ninguém ficou sem resposta: o pingo está no\u00a0i.' : um('.fala', li).textContent;
    nota.textContent = fim ? 'No aplicativo é igual. O pingo mostra o que falta e de quem é a vez.' : um('.nota', li).textContent;
    um('span', botao).textContent = fim ? 'Ver de novo' : li.dataset.acao;
    um('.pingo', botao).hidden = fim;
    move(voa);
    if (voa) todos('.jogador', quadra).forEach(function (j) {
      if (fim || j.dataset.quem === q) setTimeout(function () { toca(j, 'pula'); }, fim ? 0 : 480);
    });
  }
  botao.addEventListener('click', function () {
    vez = vez >= falas.length ? 0 : vez + 1;
    if (vez === falas.length) conta('pingo_historia_completa');
    mostra(true);
  });
  quadra.hidden = false;
  um('.passa-pe').hidden = false;
  mostra(false);
  if (window.ResizeObserver) new ResizeObserver(function () { move(false); }).observe(quadra);
  else window.addEventListener('resize', function () { move(false); });
})();
