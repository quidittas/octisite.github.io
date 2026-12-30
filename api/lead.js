// Função serverless Vercel: recebe o cadastro de prestador do formulário e
// insere em provider_leads, sem expor nenhuma chave do Supabase ao
// navegador (antes o próprio HTML fazia o insert direto com a anon key).
const { SB_URL, serviceHeaders, setCors } = require('./_supabase');
const { limparCampos, cabeNoLimite } = require('./_limites');

const TAMANHOS = {
  name: 120, contact_person: 120, whatsapp: 20, email: 160, address: 200, city: 80, state: 40,
  cep: 9, about: 2000, category: 80,
};
// De onde a pessoa veio. Vem do link, não dela: valor longo é cortado, nunca recusa o cadastro.
const ORIGEM = { referral_code: 40, utm_source: 100, utm_medium: 100, utm_campaign: 150, utm_content: 150, fbclid: 500 };

module.exports = async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(404).json({ error: 'Método não suportado' });

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const row = limparCampos(body, TAMANHOS);
  if (!row) return res.status(400).json({ error: 'Algum campo está em formato ou tamanho inválido.' });
  if (!row.name || !row.contact_person || !row.whatsapp) {
    return res.status(400).json({ error: 'Campos obrigatórios ausentes (name, contact_person, whatsapp).' });
  }
  const digitos = row.whatsapp.replace(/\D/g, '');
  if (digitos.length < 10 || digitos.length > 13) return res.status(400).json({ error: 'WhatsApp inválido.' });
  for (const [campo, max] of Object.entries(ORIGEM)) {
    if (typeof body[campo] === 'string' && body[campo]) row[campo] = body[campo].slice(0, max);
  }
  // Código que não parece de indicação é descartado, e o cadastro segue.
  if (row.referral_code && !/^[A-Za-z0-9_-]{3,40}$/.test(row.referral_code)) delete row.referral_code;

  if (!(await cabeNoLimite(req, 'cadastro', 10, '1 hour'))) {
    return res.status(429).json({ error: 'Muitos envios seguidos. Tente de novo em uma hora.' });
  }

  try {
    const r = await fetch(`${SB_URL}/rest/v1/provider_leads`, {
      method: 'POST',
      headers: { ...serviceHeaders, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (r.ok) return res.status(201).json({ ok: true });
    console.error('[lead]', r.status, await r.text());
  } catch (err) {
    console.error('[lead]', err.message);
  }
  return res.status(500).json({ error: 'Não deu para enviar agora. Tente de novo.' });
};
