// blog.js - Carrega posts publicados via API do site (Vercel)
// Nenhuma chave do Supabase fica no navegador — a leitura passa por
// /api/blog-posts, que usa a service_role key só no servidor.

const API_BASE = "https://octisite-github-io.vercel.app";

async function carregarPostsBlog() {
  const container = document.getElementById("blog-posts");
  if (!container) return;

  const aviso = (texto) => { container.innerHTML = `<p class="posts-aviso">${texto}</p>`; };
  aviso("Abrindo os textos…");

  try {
    const res = await fetch(`${API_BASE}/api/blog`);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const posts = await res.json();

    if (!Array.isArray(posts) || posts.length === 0) {
      aviso("Nenhum texto publicado ainda.");
      return;
    }

    container.innerHTML = posts.map((post) => {
      const quando = post.published_at ? new Date(post.published_at) : null;
      const data = quando
        ? quando.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
        : "";
      return `
        <article class="post">
          ${data ? `<time datetime="${escHtml(post.published_at)}">${data}</time>` : "<span></span>"}
          <div>
            <h2><a href="blog-post.html?slug=${encodeURIComponent(post.slug)}">${escHtml(semEmoji(post.title))}</a></h2>
            ${post.excerpt ? `<p>${escHtml(post.excerpt)}</p>` : ""}
          </div>
        </article>`;
    }).join("");
  } catch (err) {
    console.error("Erro ao carregar posts:", err);
    aviso("Não foi possível abrir os textos agora. Tente de novo daqui a pouco.");
  }
}

// Alguns títulos antigos começam com emoji; na lista fica só o texto.
function semEmoji(titulo) {
  return (titulo || "").replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, "");
}

function escHtml(str) {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", carregarPostsBlog);
