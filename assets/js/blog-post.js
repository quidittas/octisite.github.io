// blog-post.js - Carrega conteúdo completo do post via API do site (Vercel)
// Nenhuma chave do Supabase fica no navegador — a leitura passa por
// /api/blog-post, que usa a service_role key só no servidor.

const API_BASE = "https://octisite-github-io.vercel.app";

function getSlug() {
  return new URLSearchParams(window.location.search).get("slug");
}

async function carregarConteudoPost() {
  const container = document.getElementById("blog-post-content");
  if (!container) return;

  const slug = getSlug();
  if (!slug) {
    container.innerHTML = '<p>Não achamos esse texto.</p><p><a class="seguir" href="blog.html">Ver todos os textos</a></p>';
    return;
  }

  container.innerHTML = "<p>Abrindo o texto…</p>";

  try {
    const res = await fetch(`${API_BASE}/api/blog?slug=${encodeURIComponent(slug)}`);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const post = Array.isArray(data) ? data[0] : null;
    container.innerHTML = "";

    if (!post) {
      container.innerHTML = '<p>Não achamos esse texto.</p><p><a class="seguir" href="blog.html">Ver todos os textos</a></p>';
      return;
    }

    const date = post.published_at
      ? new Date(post.published_at).toLocaleDateString("pt-BR", {
          day: "2-digit", month: "long", year: "numeric"
        })
      : "";

    // A capa repete o título dentro da imagem, então fica só para o compartilhamento (og:image).
    const dados = [date, post.author ? `por ${escHtml(post.author)}` : ""].filter(Boolean).join(", ");
    container.innerHTML = `
      <p><a class="seguir" href="blog.html">Todos os textos</a></p>
      <h1>${escHtml(semEmoji(post.title))}</h1>
      ${dados ? `<p class="artigo-dados">${dados}</p>` : ""}
      <div class="artigo-corpo">${sanitizeHtml(post.content) || "<p>Conteúdo não disponível.</p>"}</div>
      <div class="artigo-fim">
        <h2>O que precisa ser resolvido aí?</h2>
        <p class="botoes">
          <a class="botao" href="https://app.octi.site/?utm_source=site&amp;utm_medium=botao&amp;utm_campaign=blog" data-ga-event="blog_app_web">Pedir orçamento</a>
          <a class="seguir" href="guia.html" data-ga-event="blog_guia">Ver o guia da Octi</a>
        </p>
      </div>`;

    atualizarMetaTags(post, slug);
    injetarSchemaBlogPosting(post, slug);

  } catch (err) {
    console.error("Erro ao carregar post:", err);
    container.innerHTML = '<p>Não foi possível abrir o texto agora. Tente de novo daqui a pouco.</p>';
  }
}

// Alguns títulos antigos começam com emoji; na página fica só o texto.
function semEmoji(titulo) {
  return (titulo || "").replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, "");
}

function escHtml(str) {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function sanitizeHtml(html) {
  if (!html) return "";
  if (typeof DOMPurify === "undefined") return escHtml(html);
  return DOMPurify.sanitize(html);
}

function plainTextExcerpt(html, maxLen) {
  if (!html) return "";
  const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > maxLen ? text.slice(0, maxLen - 1).trim() + "…" : text;
}

function setMeta(id, attr, value) {
  const el = document.getElementById(id);
  if (el) el.setAttribute(attr, value);
}

function atualizarMetaTags(post, slug) {
  const pageUrl = `https://octi.site/blog-post.html?slug=${encodeURIComponent(slug)}`;
  const description = plainTextExcerpt(post.content, 160) ||
    "Leia as últimas dicas e novidades do blog Octi sobre contratação de prestadores de serviços.";
  const image = post.cover_url || "https://octi.site/assets/img/og/og-octi.jpg";
  const fullTitle = `${semEmoji(post.title)} | Blog Octi`;

  document.title = fullTitle;
  document.getElementById("page-title").textContent = fullTitle;
  setMeta("meta-description", "content", description);
  setMeta("canonical-link", "href", pageUrl);
  setMeta("og-url", "content", pageUrl);
  setMeta("og-title", "content", fullTitle);
  setMeta("og-description", "content", description);
  setMeta("og-image", "content", image);
  setMeta("og-image-alt", "content", post.title);
  setMeta("twitter-title", "content", fullTitle);
  setMeta("twitter-description", "content", description);
  setMeta("twitter-image", "content", image);
  setMeta("twitter-image-alt", "content", post.title);
  if (post.published_at) {
    setMeta("article-published-time", "content", post.published_at);
  }
}

function injetarSchemaBlogPosting(post, slug) {
  const pageUrl = `https://octi.site/blog-post.html?slug=${encodeURIComponent(slug)}`;
  const description = plainTextExcerpt(post.content, 160);
  const image = post.cover_url || "https://octi.site/assets/img/og/og-octi.jpg";

  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${pageUrl}#blogposting`,
    "mainEntityOfPage": { "@type": "WebPage", "@id": pageUrl },
    "headline": post.title,
    "description": description,
    "image": image,
    "inLanguage": "pt-BR",
    "isPartOf": { "@id": "https://octi.site/#website" },
    "publisher": { "@id": "https://octi.site/#organization" },
    "author": {
      "@type": post.author ? "Person" : "Organization",
      "name": post.author || "Octi"
    }
  };
  if (post.published_at) {
    schema.datePublished = post.published_at;
    schema.dateModified = post.published_at;
  }

  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.id = "blogposting-schema";
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}

document.addEventListener("DOMContentLoaded", carregarConteudoPost);
