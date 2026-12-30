// Função serverless Vercel: recebe eventos de analytics do site e insere em
// analytics_event, sem expor nenhuma chave do Supabase ao navegador.
const { SB_URL, serviceHeaders, setCors } = require('./_supabase');
const { cabeNoLimite } = require('./_limites');

const ALLOWED_SOURCES = ['site', 'app', 'formulario'];

module.exports = async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(404).json({ error: 'Método não suportado' });

  const body = req.body || {};
  if (!ALLOWED_SOURCES.includes(body.source) || !body.event_name || !body.session_id) {
    return res.status(400).json({ error: 'Campos obrigatórios ausentes (source, event_name, session_id).' });
  }

  // Dados extras só como objeto pequeno; o resto é descartado sem perder o evento.
  const extra = body.metadata;
  const metadata = extra && typeof extra === 'object' && !Array.isArray(extra) && JSON.stringify(extra).length <= 2000 ? extra : null;
  if (!(await cabeNoLimite(req, 'evento', 600, '1 hour'))) return res.status(429).json({ error: 'Muitos eventos.' });

  const row = {
    source: body.source,
    event_name: String(body.event_name).slice(0, 100),
    screen: body.screen ? String(body.screen).slice(0, 200) : null,
    element_id: body.element_id ? String(body.element_id).slice(0, 100) : null,
    session_id: String(body.session_id).slice(0, 100),
    metadata,
  };

  try {
    const r = await fetch(`${SB_URL}/rest/v1/analytics_event`, {
      method: 'POST',
      headers: { ...serviceHeaders, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (r.ok) return res.status(201).json({ ok: true });
    console.error('[track]', r.status, await r.text());
  } catch (err) {
    console.error('[track]', err.message);
  }
  return res.status(500).json({ error: 'Evento não gravado.' });
};
