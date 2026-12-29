// Função serverless Vercel: a lista de categorias do app (business_category), a mesma que
// ele usa na busca, no pedido e no cadastro. Antes vinha do Hygraph, que era outra lista.
const { SB_URL, serviceHeaders, setCors } = require('./_supabase');

// `retired_at` e `order_only` nascem na migration cat_001 do octi-app: categoria recolhida
// sai de todo lugar, e "Outros" passa a valer só para pedido, não para cadastro.
function listaDoApp(rows) {
  return rows
    .filter((c) => !c.retired_at && !c.order_only)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    .map((c) => ({ slug: c.slug, name: c.name }));
}

module.exports = async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(404).json({ error: 'Método não suportado' });

  try {
    // select=* de propósito: pedir coluna que ainda não existe derruba a consulta inteira.
    const r = await fetch(`${SB_URL}/rest/v1/business_category?select=*`, { headers: serviceHeaders });
    const rows = await r.json();
    if (!r.ok || !Array.isArray(rows)) {
      console.error('[categorias] leitura falhou:', r.status, rows && rows.message);
      return res.status(502).json({ error: 'Erro ao buscar categorias' });
    }
    res.status(200).json(listaDoApp(rows));
  } catch (err) {
    console.error('[categorias] sem conexão:', err.message);
    res.status(502).json({ error: 'Erro de conexão' });
  }
};
