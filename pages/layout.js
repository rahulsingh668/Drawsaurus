// Server-rendered content pages (SEO landing pages). Plain HTML, no client JS needed to read them.

import { CONTACT_EMAIL, ORG } from './info.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * @param {object} page  { slug, title, description, h1, lead, body, faq: [[q, a]], related: [slug] }
 * @param {object} ctx   { SITE_URL, version, pages }
 */
export function renderPage(page, { SITE_URL, version, pages }) {
  const url = `${SITE_URL}/${page.slug}`;
  const related = (page.related || []).map((s) => pages.find((p) => p.slug === s)).filter(Boolean);
  const faq = page.faq || [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      orgNode(SITE_URL),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Doodle Dash', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: page.nav, item: url },
        ],
      },
      ...(faq.length ? [{
        '@type': 'FAQPage',
        mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })),
      }] : []),
    ],
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}" />
  <link rel="canonical" href="${url}" />
  <link rel="alternate" type="text/markdown" href="${url}.md" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta name="theme-color" content="#6d4aff" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Doodle Dash" />
  <meta property="og:title" content="${esc(page.title)}" />
  <meta property="og:description" content="${esc(page.description)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${SITE_URL}/og-image.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@500;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/style.css" />
  <link rel="stylesheet" href="/pages.css" />
</head>
<body class="content-page">
  <header class="page-header">
    <a class="brand" href="/" aria-label="Doodle Dash home">Doodle<span class="accent">Dash</span></a>
    <a class="btn primary" href="/">▶ Play free</a>
  </header>

  <main class="page">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">›</span> <span>${esc(page.nav)}</span></nav>
    <h1>${page.h1}</h1>
    <p class="lead">${page.lead}</p>
    ${page.plain ? '' : `<div class="cta-row">
      <a class="btn primary big" href="/">▶ Play Doodle Dash now</a>
      <span class="cta-note">Free · no sign-up · works on any phone</span>
    </div>`}

    ${page.body}

    ${faq.length ? `<section class="faq"><h2>Frequently asked questions</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</section>` : ''}

    ${page.plain ? '' : `<section class="final-cta">
      <h2>Ready to draw?</h2>
      <p>Start a room in seconds and send the link to your friends.</p>
      <a class="btn good big" href="/">Start a free game</a>
    </section>`}

    ${related.length ? `<section class="related"><h2>More from Doodle Dash</h2><ul>${related.map((r) => `<li><a href="/${r.slug}"><strong>${esc(r.nav)}</strong><span>${esc(r.blurb)}</span></a></li>`).join('')}</ul></section>` : ''}
  </main>

  ${footer(pages, version)}
</body>
</html>`;
}

// Organization node shared by every page (agents use it to confirm who runs the site).
export function orgNode(SITE_URL) {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#org`,
    name: ORG.name,
    url: ORG.url,
    email: CONTACT_EMAIL,
    logo: `${SITE_URL}/icon-512.png`,
    contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', email: CONTACT_EMAIL, availableLanguage: ['English'], url: `${SITE_URL}/contact` }],
  };
}

export function footer(pages, version) {
  const guides = pages.filter((p) => !p.info);
  const info = pages.filter((p) => p.info);
  return `<footer class="site-footer">
    <nav class="footer-links" aria-label="Guides">${guides.map((p) => `<a href="/${p.slug}">${esc(p.nav)}</a>`).join('')}</nav>
    <nav class="footer-links info" aria-label="About and legal">${info.map((p) => `<a href="/${p.slug}">${esc(p.nav)}</a>`).join('')}<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></nav>
    <p>© <span id="year">${new Date().getFullYear()}</span> Doodle Dash · Free online drawing &amp; guessing game</p>
    <p class="credit">Made with ♥ by <a href="https://tronologic.com" target="_blank" rel="noopener"><strong>Tronologic</strong></a> <span class="version" title="App version">v${esc(version)}</span></p>
    <p class="legal">Pictionary is a trademark of Mattel. Drawsaurus, Skribbl.io and other names belong to their owners. Doodle Dash is an independent game and is not affiliated with them.</p>
  </footer>`;
}
