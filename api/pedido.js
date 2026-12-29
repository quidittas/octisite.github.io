// Função serverless Vercel: recebe o pedido sem conta de pedir.html.
// A validação e o limite de envios ficam no banco (submit_pilot_request), numa
// transação só. Aqui ficam o tamanho, a foto e a resposta sem detalhe interno.
const crypto = require('crypto');
const { SB_URL, SB_SERVICE_KEY, serviceHeaders } = require('./_supabase');

// Só as páginas do próprio site leem a resposta.
const SITES = ['https://octi.site', 'https://www.octi.site'];
const BALDE = 'pilot-requests';
const FOTO_MAX = 2 * 1024 * 1024;
const CAMPOS = ['submission_id', 'service', 'description', 'neighborhood', 'urgency', 'name', 'whatsapp', 'privacy_version'];

// O IP nunca é gravado: só um código que não volta a ser o IP sem a chave do servidor.
function origem(req) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'sem-ip';
  return crypto.createHmac('sha256', SB_SERVICE_KEY).update(`pedido:${ip}`).digest('hex');
}

function lerFoto(valor) {
  if (valor === undefined || valor === null || valor === '') return null;
  const m = typeof valor === 'string' && /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(valor);
  if (!m || m[1].length > Math.ceil(FOTO_MAX / 3) * 4) return undefined;
  const bytes = Buffer.from(m[1], 'base64');
  const jpeg = bytes.length > 100 && bytes.length <= FOTO_MAX && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return jpeg ? bytes : undefined;
}

async function guardarFoto(id, envio, bytes) {
  const caminho = `${envio.toLowerCase()}.jpg`;
  const up = await fetch(`${SB_URL}/storage/v1/object/${BALDE}/${caminho}`, {
    method: 'POST', headers: { ...serviceHeaders, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, body: bytes,
  });
  if (!up.ok) throw new Error(`storage ${up.status}`);
  const r = await fetch(`${SB_URL}/rest/v1/pilot_request?id=eq.${Number(id)}&erased_at=is.null`, {
    method: 'PATCH', headers: { ...serviceHeaders, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ photo_path: caminho }),
  });
  if (!r.ok) throw new Error(`photo_path ${r.status}`);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin');
  if (SITES.includes(req.headers.origin)) {
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, codigo: 'metodo' });
  // Só aberto quando os sócios ligarem PEDIDO_ABERTO=1 na Vercel.
  if (process.env.PEDIDO_ABERTO !== '1' || !SB_SERVICE_KEY) return res.status(503).json({ ok: false, codigo: 'fechado' });

  const corpo = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : null;
  if (!corpo) return res.status(400).json({ ok: false, codigo: 'invalido' });
  if (corpo.situacao === true) return res.status(200).json({ ok: true, codigo: 'aberto' });
  // Robô preencheu o campo escondido: responde como se tivesse dado certo e não grava.
  if (corpo.site) return res.status(201).json({ ok: true });

  const p = {};
  for (const campo of CAMPOS) {
    const v = corpo[campo];
    if (v === undefined || v === null) continue;
    if (typeof v !== 'string' || v.length > 1200) return res.status(400).json({ ok: false, codigo: 'invalido', campo });
    p[campo] = v;
  }
  const foto = lerFoto(corpo.photo);
  if (foto === undefined) return res.status(400).json({ ok: false, codigo: 'invalido', campo: 'photo' });

  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/submit_pilot_request`, {
      method: 'POST', headers: { ...serviceHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ p, p_source: origem(req) }),
    });
    if (!r.ok) throw new Error(`rpc ${r.status}`);
    const resultado = await r.json();
    if (!resultado.ok) {
      const { codigo, campo } = resultado;
      return res.status(codigo === 'limite' ? 429 : 400).json({ ok: false, codigo, campo });
    }
    // O pedido já está salvo: foto que falha não derruba o envio.
    if (foto) await guardarFoto(resultado.id, p.submission_id, foto).catch((e) => console.error('[pedido] foto', e.message));
    return res.status(201).json({ ok: true });
  } catch (err) {
    console.error('[pedido]', err.message);
    return res.status(500).json({ ok: false, codigo: 'erro' });
  }
};
