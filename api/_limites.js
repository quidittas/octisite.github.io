// Regras comuns aos formulários do site: tamanho de cada campo e limite de
// envios por origem. O IP nunca é gravado, só um código que depende da chave
// do servidor.
const crypto = require('crypto');
const { SB_URL, SB_SERVICE_KEY, serviceHeaders } = require('./_supabase');

function origem(req, formulario) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'sem-ip';
  return crypto.createHmac('sha256', String(SB_SERVICE_KEY)).update(`${formulario}:${ip}`).digest('hex');
}

// Copia só os campos conhecidos, todos texto. Devolve null se algum vier com
// outro tipo ou passar do tamanho.
function limparCampos(corpo, tamanhos) {
  const row = {};
  for (const [campo, max] of Object.entries(tamanhos)) {
    const v = corpo[campo];
    if (v === undefined || v === null || v === '') continue;
    if (typeof v !== 'string' || v.length > max) return null;
    row[campo] = v.trim();
  }
  return row;
}

// Sem resposta do contador, deixa passar: melhor um envio a mais do que perder
// um cadastro de verdade.
async function cabeNoLimite(req, formulario, max, janela) {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/public_form_allow`, {
      method: 'POST',
      headers: { ...serviceHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_form: formulario, p_source: origem(req, formulario), p_max: max, p_window: janela }),
    });
    return r.ok ? (await r.json()) !== false : true;
  } catch (err) {
    return true;
  }
}

module.exports = { limparCampos, cabeNoLimite };
