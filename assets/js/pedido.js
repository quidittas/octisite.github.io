// Pedido sem conta (pedir.html). Sem bibliotecas e sem rastreio.
(function () {
  'use strict';
  var VERSAO_DO_AVISO = '2026-12-rascunho'; // mudar junto com o texto "Seus dados"
  // As funções do site respondem neste endereço (o mesmo das outras páginas).
  var API_BASE = /(^|\.)octi\.site$/.test(location.hostname) ? 'https://octisite-github-io.vercel.app' : '';
  var LADO_MAX = 1280;
  var form = document.getElementById('pedido');
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var foto = null;       // data URL já reduzida
  var enviando = false;
  var preparando = null; // promessa da foto em preparo
  var envio = novoId();  // o mesmo em toda nova tentativa, para não duplicar o pedido

  var MENSAGENS = {
    service: 'Diga qual é o serviço.',
    description: 'O texto passou de 1.000 letras.',
    neighborhood: 'Escreva só o bairro, sem rua nem número.',
    urgency: 'Escolha para quando é.',
    name: 'Escreva seu nome.',
    whatsapp: 'Confira o número: DDD e mais 8 ou 9 dígitos.',
    photo: 'Não deu para usar essa foto. Tente outra ou envie sem foto.'
  };

  function novoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
  }

  function mostrar(tela) {
    ['tela-form', 'tela-certo', 'tela-fechada'].forEach(function (id) { $(id).hidden = id !== tela; });
    if (tela !== 'tela-form') { $(tela).querySelector('h1').focus(); window.scrollTo(0, 0); }
  }

  function erro(campo, texto) {
    var caixa = form.querySelector('[data-campo="' + campo + '"]');
    if (!caixa) return;
    caixa.classList.toggle('errado', !!texto);
    $('erro-' + campo).textContent = texto || '';
    caixa.querySelectorAll('input, select, textarea').forEach(function (el) {
      if (texto) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    });
  }

  function falha(texto) { $('falha').textContent = texto || ''; $('falha').hidden = !texto; }

  function dados() {
    var quando = form.querySelector('input[name=quando]:checked');
    var servico = $('servico').value === 'outro' ? $('outro').value : $('servico').value;
    return {
      submission_id: envio, privacy_version: VERSAO_DO_AVISO,
      service: servico.trim(), description: $('descricao').value.trim(), neighborhood: $('bairro').value.trim(),
      urgency: quando ? quando.value : '', name: $('nome').value.trim(), whatsapp: $('whatsapp').value.replace(/\D/g, ''),
      site: $('site').value
    };
  }

  function conferir(d) {
    var ruins = [];
    if (d.service.length < 2) ruins.push('service');
    if (d.neighborhood.length < 2 || /\d/.test(d.neighborhood)) ruins.push('neighborhood');
    if (!d.urgency) ruins.push('urgency');
    if (d.name.length < 2) ruins.push('name');
    if (!/^(55)?[1-9]\d9?\d{8}$/.test(d.whatsapp)) ruins.push('whatsapp');
    return ruins;
  }

  function apontar(campos) {
    Object.keys(MENSAGENS).forEach(function (c) { erro(c, campos.indexOf(c) >= 0 ? MENSAGENS[c] : ''); });
    var primeiro = form.querySelector('.errado input:not([type=file]), .errado select, .errado textarea');
    if (campos.indexOf('service') >= 0 && $('servico').value === 'outro') primeiro = $('outro');
    if (primeiro) primeiro.focus();
  }

  // Redesenhar a imagem reduz o tamanho e descarta os dados escondidos nela, como o local da foto.
  function preparar(arquivo) {
    return new Promise(function (certo, errado) {
      var url = URL.createObjectURL(arquivo);
      var img = new Image();
      img.onload = function () {
        var escala = Math.min(1, LADO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
        var tela = document.createElement('canvas');
        tela.width = Math.max(1, Math.round(img.naturalWidth * escala));
        tela.height = Math.max(1, Math.round(img.naturalHeight * escala));
        var ctx = tela.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, tela.width, tela.height);
        ctx.drawImage(img, 0, 0, tela.width, tela.height);
        URL.revokeObjectURL(url);
        var saida = tela.toDataURL('image/jpeg', 0.8);
        if (saida.length > 2600000) saida = tela.toDataURL('image/jpeg', 0.5);
        if (saida.indexOf('data:image/jpeg') === 0 && saida.length <= 2600000) certo(saida); else errado(new Error('foto'));
      };
      img.onerror = function () { URL.revokeObjectURL(url); errado(new Error('foto')); };
      img.src = url;
    });
  }

  function limparFoto() { foto = null; $('foto').value = ''; $('previa').hidden = true; $('previa').removeAttribute('src'); $('tirar-foto').hidden = true; }

  $('foto').addEventListener('change', function () {
    var arquivo = this.files && this.files[0];
    if (!arquivo) return;
    erro('photo', '');
    preparando = preparar(arquivo).then(function (saida) {
      foto = saida; $('previa').src = saida; $('previa').hidden = false; $('tirar-foto').hidden = false;
    }, function () { limparFoto(); erro('photo', MENSAGENS.photo); }).then(function () { preparando = null; });
  });
  $('tirar-foto').addEventListener('click', function () { limparFoto(); $('foto').focus(); });

  $('servico').addEventListener('change', function () {
    var outro = this.value === 'outro';
    $('caixa-outro').hidden = !outro;
    if (outro) $('outro').focus();
  });
  form.addEventListener('input', function (e) {
    var caixa = e.target.closest('[data-campo]');
    if (caixa && caixa.classList.contains('errado')) erro(caixa.getAttribute('data-campo'), '');
  });

  function postar(corpo) {
    return fetch(API_BASE + '/api/pedido', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', body: JSON.stringify(corpo) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, corpo: j }; }); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (enviando) return;
    falha('');
    var d = dados();
    var ruins = conferir(d);
    apontar(ruins);
    if (ruins.length) return;
    enviando = true;
    $('enviar').setAttribute('aria-disabled', 'true');
    $('enviar').textContent = 'Enviando…';
    Promise.resolve(preparando).then(function () { if (foto) d.photo = foto; return postar(d); }).then(function (r) {
      if (r.status === 201) return mostrar('tela-certo');
      if (r.corpo.codigo === 'fechado') return mostrar('tela-fechada');
      if (r.corpo.codigo === 'invalido' && MENSAGENS[r.corpo.campo]) return apontar([r.corpo.campo]);
      if (r.corpo.codigo === 'limite') return falha('Recebemos muitos pedidos daqui agora há pouco. Espere uma hora e tente de novo.');
      falha('Não deu para enviar agora. Seu pedido continua preenchido: tente de novo em instantes.');
    }, function () {
      falha('Sem conexão. Seu pedido continua preenchido: confira a internet e tente de novo.');
    }).then(function () {
      enviando = false;
      $('enviar').removeAttribute('aria-disabled');
      $('enviar').textContent = 'Enviar pedido';
    });
  });

  // Pergunta antes de a pessoa preencher. Sem resposta, deixa o formulário aberto.
  postar({ situacao: true }).then(function (r) { if (r.corpo.codigo === 'fechado') mostrar('tela-fechada'); }, function () {});
})();
