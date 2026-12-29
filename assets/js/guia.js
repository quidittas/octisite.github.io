/* Guia da Octi (guia.html). O texto todo está no HTML; aqui só entra o que se mexe. */
(function () {
  'use strict';
  var guia = document.querySelector('.guia');
  if (!guia) return;
  document.documentElement.classList.add('js-guia');
  var um = function (s, r) { return (r || document).querySelector(s); };
  var todos = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calmo = window.matchMedia('(prefers-reduced-motion: reduce)');

  function conta(nome) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'cta_click', cta_name: nome });
  }

  /* ── Um serviço para tocar ── */
  var palco = um('.palco'), tela = um('.tela'), corpo = um('.tela-corpo'), feito = um('.tela-feito');
  var nomes = todos('.regua-nomes span'), historia, passo = 0;
  var ETAPAS = {
    prestador: ['Pedido', 'Orçamento', 'Serviço', 'Pronto'],
    cliente: ['Pedido', 'Orçamentos', 'Serviço', 'Pronto']
  };

  function mostra(n) {
    var lista = todos('li', historia).filter(function (li) { return li.parentNode === historia; });
    var fim = n >= lista.length;
    passo = Math.max(0, Math.min(n, lista.length));
    var li = lista[Math.min(passo, lista.length - 1)], d = li.dataset, lado = d.lado;
    var seu = historia.id === 'historia-seu';
    palco.dataset.lado = lado;
    tela.classList.toggle('fim', fim);

    um('.licao-quem').textContent = fim ? 'Fim da história' : (lado === 'prestador' ? 'Vez do João, o prestador' : 'Vez da Marina, a cliente');
    um('.licao h2').textContent = fim ? (seu ? 'Um serviço inteiro, sem caderno' : 'Do pedido à avaliação, sem nada solto') : um('h3', li).textContent;
    um('.licao-texto').textContent = fim
      ? (seu ? 'Dia, fotos e dinheiro ficaram no mesmo lugar. Veja agora como é quando o cliente chega pela Octi.' : 'Cada um respondeu quando era a sua vez, e o combinado ficou guardado para os dois.')
      : um('p', li).textContent;

    um('.tela-titulo').textContent = fim ? 'Serviço pronto' : d.tela;
    um('.tela-sub').textContent = fim ? 'Pintar sala e dois quartos' : d.sub;
    um('.cracha small').textContent = lado === 'prestador' ? 'Prestador' : 'Cliente';
    um('.cracha b').textContent = lado === 'prestador' ? 'Pinturas do João' : 'Marina';

    var e = Number(d.etapa), pct = (fim ? 100 : e / 3 * 100) + '%';
    um('.regua-cheia').style.width = pct;
    um('.regua-pingo').style.left = pct;
    um('.regua').setAttribute('aria-label', 'Etapa ' + (e + 1) + ' de 4: ' + ETAPAS[lado][e]);
    nomes.forEach(function (s, i) { s.textContent = ETAPAS[lado][i]; s.classList.toggle('aqui', i === e); });

    var aviso = fim ? (seu ? 'Recebimento anotado.' : 'Avaliação enviada.') : d.feito;
    feito.hidden = !aviso;
    feito.textContent = aviso;
    corpo.textContent = '';
    corpo.classList.remove('troca');
    if (fim) {
      var foto = um('template', todos('li', historia).filter(function (x) { return um('template', x).content.querySelector('.t-fotos'); }).pop()).content.querySelector('.t-fotos');
      corpo.appendChild(foto.cloneNode(true));
      var papel = document.createElement('div');
      papel.className = 't-papel';
      papel.innerHTML = '<div class="t-linha"><span>Recebido</span><b>R$ 2.400,00</b></div><div class="t-linha"><span>Falta receber</span><b>Nada</b></div>';
      if (seu) corpo.appendChild(papel);
      else corpo.appendChild(um('template', li).content.querySelector('.t-estrelas').cloneNode(true));
    } else {
      corpo.appendChild(um('template', li).content.cloneNode(true));
    }
    if (!calmo.matches) { void corpo.offsetWidth; corpo.classList.add('troca'); }

    um('.acao span').textContent = fim ? (seu ? 'Ver a outra história' : 'Começar de novo') : d.acao;
    um('.acao .pingo').hidden = fim;
    um('.conta').textContent = fim ? 'Fim' : (passo + 1) + ' de ' + lista.length;
    um('.volta').disabled = passo === 0;
    um('.avanca').disabled = fim;
  }

  function abre(id) {
    historia = document.getElementById(id);
    todos('[data-historia]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.historia === id)); });
    mostra(0);
  }

  todos('[data-historia]').forEach(function (b) {
    b.addEventListener('click', function () { abre(b.dataset.historia); conta('guia_' + b.dataset.historia); });
  });
  um('.acao').addEventListener('click', function () {
    if (!tela.classList.contains('fim')) {
      mostra(passo + 1);
      if (tela.classList.contains('fim')) conta('guia_historia_completa');
    } else abre('historia-octi');
  });
  um('.volta').addEventListener('click', function () { mostra(passo - 1); });
  um('.avanca').addEventListener('click', function () { mostra(passo + 1); });
  um('.licao').hidden = false;
  um('.palco-fone').hidden = false;
  abre('historia-seu');

  /* ── Lado: quem oferece ou quem precisa ── */
  var busca = document.getElementById('busca-guia');
  function lado(qual) {
    guia.dataset.lado = qual;
    todos('[data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ir === qual)); });
    procura();
  }
  todos('[data-ir]').forEach(function (b) {
    b.addEventListener('click', function () { lado(b.dataset.ir); conta('guia_lado_' + b.dataset.ir); });
  });

  /* ── Busca nas funções ── */
  var simples = function (t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  todos('.funcao').forEach(function (f) { f._texto = simples(f.textContent + ' ' + f.dataset.busca); });

  /* Um assunto por vez, escolhido no índice: a seção fica curta e a página segue logo abaixo. */
  var ativo = {};
  todos('.func-grade').forEach(function (g) {
    var caps = todos('.capitulo', g);
    if (caps.length) ativo[g.dataset.para] = caps[0].id;
    caps.forEach(function (c, i) {
      var prox = caps[i + 1];
      if (!prox) return;
      var p = document.createElement('p'), a = document.createElement('a');
      p.className = 'cap-prox';
      a.className = 'ir';
      a.href = '#' + prox.id;
      a.textContent = 'Próximo: ' + um('h3', prox).textContent;
      p.appendChild(a);
      c.appendChild(p);
    });
  });
  function procura() {
    /* "receber" também acha "recebimento": compara pelo começo da palavra, sem a terminação. */
    var termos = simples(busca.value).split(/\s+/).filter(function (t) { return t.length > 1; })
      .map(function (t) { return t.length > 5 ? t.replace(/(ando|endo|indo|ar|er|ir|os|as|s)$/, '') : t; });
    var qual = guia.dataset.lado || 'prestador', buscando = termos.length > 0;
    var grade = um('.func-grade[data-para="' + qual + '"]'), achou = 0;
    grade.classList.toggle('buscando', buscando);
    todos('.capitulo', grade).forEach(function (c) {
      var aqui = 0;
      todos('.funcao', c).forEach(function (f) {
        var ok = termos.every(function (t) { return f._texto.indexOf(t) >= 0; });
        f.hidden = !ok;
        if (ok) aqui++;
      });
      c.hidden = buscando ? !aqui : c.id !== ativo[qual];
      achou += aqui;
    });
    todos('.indice a', grade).forEach(function (a) {
      if (a.getAttribute('href') === '#' + ativo[qual]) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    um('.indice', grade).hidden = buscando;
    um('.nada').hidden = achou > 0;
    um('.busca-conta').textContent = !termos.length ? '' : achou === 1 ? '1 resultado' : achou + ' resultados';
  }
  busca.addEventListener('input', procura);

  /* Um link para uma função troca o lado, limpa a busca e já abre a resposta. */
  function vaiPara(id, foca) {
    var alvo = id && document.getElementById(id);
    if (!alvo || !alvo.closest('.func-grade')) return false;
    var grade = alvo.closest('.func-grade'), cap = alvo.closest('.capitulo');
    busca.value = '';
    if (cap) ativo[grade.dataset.para] = cap.id;
    lado(grade.dataset.para);
    if (alvo.tagName === 'DETAILS') alvo.open = true;
    var topo = alvo.getBoundingClientRect().top;
    if (alvo !== cap || topo < 0 || topo > window.innerHeight * .6) alvo.scrollIntoView({ behavior: calmo.matches ? 'auto' : 'smooth', block: 'start' });
    var ponto = um('summary', alvo);
    if (foca && ponto) ponto.focus({ preventScroll: true });
    return true;
  }
  guia.addEventListener('click', function (ev) {
    var a = ev.target.closest('a[href^="#"]');
    if (a && vaiPara(a.getAttribute('href').slice(1), true)) {
      ev.preventDefault();
      history.replaceState(null, '', a.getAttribute('href'));
    }
  });
  function peloEndereco() {
    var id = location.hash.slice(1);
    if (id === 'cliente' || id === 'prestador') {
      lado(id);
      document.getElementById('funcoes').scrollIntoView();
    } else vaiPara(id, false);
  }
  window.addEventListener('hashchange', peloEndereco);
  procura();
  peloEndereco();

  /* ── Quanto custa a sua hora ── */
  var el = function (id) { return document.getElementById(id); };
  var real = function (n) { return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  function hora() {
    var tirar = Math.max(0, Number(el('h-tirar').value) || 0), fixo = Math.max(0, Number(el('h-fixo').value) || 0);
    var horas = Number(el('h-horas').value) * 4, sobra = Number(el('h-sobra').value) / 100;
    var total = (tirar + fixo) / horas / (1 - sobra);
    var partes = { tirar: tirar / horas, fixo: fixo / horas, sobra: total * sobra };
    el('h-horas-v').textContent = el('h-horas').value + ' h';
    el('h-sobra-v').textContent = el('h-sobra').value + '%';
    el('h-valor').textContent = real(total);
    Object.keys(partes).forEach(function (k) {
      el('b-' + k).style.flexGrow = total ? partes[k] / total * 100 : 0;
      el('b-' + k).style.display = partes[k] ? '' : 'none';
      el('p-' + k).textContent = real(partes[k]);
    });
  }
  todos('.hora-form input').forEach(function (i) { i.addEventListener('input', hora); });
  hora();

  /* ── Orçamento sem pergunta ── */
  var partes = todos('.orc-botoes button');
  function orcamento() {
    var falta = 0;
    partes.forEach(function (b, i) {
      var tem = b.getAttribute('aria-pressed') === 'true';
      um('[data-linha="' + i + '"]').classList.toggle('vazia', !tem);
      if (!tem) falta++;
    });
    um('.orc-placar').textContent = falta === 0 ? 'Nenhuma pergunta sobrando. Pode mandar.' : falta === 1 ? 'Ainda sobra 1 pergunta para o cliente fazer.' : 'Ainda sobram ' + falta + ' perguntas para o cliente fazer.';
  }
  partes.forEach(function (b) {
    b.addEventListener('click', function () {
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      orcamento();
    });
  });
  orcamento();

  /* ── Primeira semana, guardada só neste aparelho ── */
  var CHAVE = 'octi_guia_semana', caixas = todos('.semana-lista input'), feitos = [];
  try { feitos = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { /* sem memória no navegador, a lista só não fica guardada */ }
  function semana() {
    var n = caixas.filter(function (c) { return c.checked; }).length;
    um('.semana-conta').textContent = n === caixas.length ? 'Tudo feito. Seu negócio já está na Octi.' : n + ' de ' + caixas.length + (n === 1 ? ' feito' : ' feitos');
  }
  caixas.forEach(function (c) {
    c.checked = Array.isArray(feitos) && feitos.indexOf(c.dataset.passo) >= 0;
    c.addEventListener('change', function () {
      try { localStorage.setItem(CHAVE, JSON.stringify(caixas.filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.passo; }))); } catch (e) { /* idem */ }
      semana();
    });
  });
  semana();

  /* ── De quem é a vez ── */
  var perguntas = todos('.pergunta'), certas = 0, respondidas = 0;
  perguntas.forEach(function (p) {
    todos('button', p).forEach(function (b) {
      b.addEventListener('click', function () {
        if (p.classList.contains('feita')) return;
        var acertou = b.dataset.r === p.dataset.certa;
        p.classList.add('feita');
        todos('button', p).forEach(function (x) {
          x.setAttribute('aria-disabled', 'true');
          if (x.dataset.r === p.dataset.certa) x.classList.add('certa');
          else if (x === b) x.classList.add('errada');
        });
        respondidas++;
        if (acertou) certas++;
        um('.placar').textContent = (acertou ? 'Isso. ' : 'Quase. ') + 'Você acertou ' + certas + ' de ' + respondidas + (respondidas === perguntas.length ? (certas === perguntas.length ? '. Você já sabe as regras.' : '. Fim das perguntas.') : '');
      });
    });
  });
})();
