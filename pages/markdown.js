// Markdown versions of the site for AI agents (smaller and cheaper to read than HTML),
// plus llms.txt. Generated from the same page data as the HTML, so they never drift.
import { CONTACT_EMAIL } from './info.js';

// Small converter for the controlled HTML in pages/*.js (headings, paragraphs, lists, links, bold).
export function htmlToMarkdown(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<section class="picker"[\s\S]*?<\/section>/gi, '') // interactive widget, no text value
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n## $1\n\n')
    .replace(/<summary[^>]*>([\s\S]*?)<\/summary>/gi, '\n\n### $1\n\n')
    .replace(/<ul class="word-chips">([\s\S]*?)<\/ul>/gi, (_, inner) => '\n\n' + inner.replace(/<li>([\s\S]*?)<\/li>/gi, '$1, ').replace(/,\s*$/, '') + '\n\n')
    .replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_, inner) => { let n = 0; return '\n' + inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, t) => `\n${++n}. ${t.trim()}`) + '\n\n'; })
    .replace(/<li[^>]*>\s*<b>([\s\S]*?)<\/b>([\s\S]*?)<\/li>/gi, '\n- **$1**: $2')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1')
    .replace(/<\/?(ul|ol)[^>]*>/gi, '\n')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, text) => `[${text.replace(/<[^>]+>/g, '')}](${href})`)
    .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n\n$1\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n')
    .trim();
}

const strip = (s) => htmlToMarkdown(s).replace(/\n+/g, ' ');

export function pageMarkdown(page, SITE_URL) {
  return absolutize(pageMarkdownRaw(page, SITE_URL), SITE_URL);
}
// agents read Markdown out of context, so site-relative links become absolute
const absolutize = (md, SITE_URL) => md.replace(/\]\(\//g, `](${SITE_URL}/`);

function pageMarkdownRaw(page, SITE_URL) {
  const faq = (page.faq || []).map(([q, a]) => `### ${q}\n\n${strip(a)}`).join('\n\n');
  return `# ${strip(page.h1)}

${strip(page.lead)}

${page.plain ? '' : `[Play Doodle Dash free](${SITE_URL}/): no sign-up, works on any phone.\n\n`}${htmlToMarkdown(page.body)}
${faq ? `\n## Frequently asked questions\n\n${faq}\n` : ''}
---
Source: ${SITE_URL}/${page.slug} · Contact: ${CONTACT_EMAIL}
`;
}

export function homeMarkdown(SITE_URL, pages) {
  const guides = pages.filter((p) => !p.info);
  const info = pages.filter((p) => p.info);
  return `# Doodle Dash: free online draw & guess game

Doodle Dash is a free multiplayer drawing and guessing game that runs in the browser. One player draws a secret word and everyone else races to guess it in the chat. It's designed for phones first and also works on tablets and computers. No download, no account.

- Play: ${SITE_URL}/
- Players per room: 2–16
- Price: free
- Made by: Tronologic (https://tronologic.com)
- Contact: ${CONTACT_EMAIL}

## How to play

1. Open ${SITE_URL}/ and choose a nickname and avatar.
2. Tap **Quick Play**, join a room from the **Public rooms** list, or **Create room** (name it; private rooms need a password) and share the invite link.
3. When it's your turn, pick one of the offered words and draw it. No letters or numbers.
4. Everyone else types guesses. Faster guesses score more, and the artist scores when people guess right. The top three finish on a podium.

## Features

- One-screen layout built for phones; share-sheet invites; haptics; screen stays awake
- Private rooms with names and passwords; live list of public rooms on the homepage
- Letter hints over time, private "close guess" alerts, spoiler-free chat for players who already guessed
- TV mode: open ${SITE_URL}/tv on a TV and enter its code on a phone to show the drawing, guesses and scores on the big screen
- 21 colours, 5 brush sizes, eraser, fill bucket, undo
- 450+ built-in words in easy, medium (default) and hard, plus custom word lists
- Host controls: rounds, draw time, hints, difficulty, max players, kick

## Guides

${guides.map((p) => `- [${p.nav}](${SITE_URL}/${p.slug}): ${p.blurb}`).join('\n')}

## About & legal

${info.map((p) => `- [${p.nav}](${SITE_URL}/${p.slug}): ${p.blurb}`).join('\n')}

Doodle Dash is an independent game, not affiliated with Pictionary (a Mattel trademark), Drawsaurus or Skribbl.io.
`;
}

export function llmsTxt(SITE_URL, pages) {
  const guides = pages.filter((p) => !p.info);
  const info = pages.filter((p) => p.info);
  return `# Doodle Dash

> Free multiplayer draw-and-guess game (Pictionary-style) that runs in the browser, designed for phones first. One player draws a secret word, the others guess. Private password-protected rooms and public rooms. No download or account. Made by Tronologic.

Every page below is also available as Markdown: add \`.md\` to the URL, or request it with \`Accept: text/markdown\`.

## Play

- [Doodle Dash](${SITE_URL}/): the game itself (homepage). Markdown summary: ${SITE_URL}/index.md

## Guides

${guides.map((p) => `- [${p.nav}](${SITE_URL}/${p.slug}.md): ${p.blurb}`).join('\n')}

## About

${info.map((p) => `- [${p.nav}](${SITE_URL}/${p.slug}.md): ${p.blurb}`).join('\n')}

## Optional

- [Sitemap](${SITE_URL}/sitemap.xml)
- Contact: ${CONTACT_EMAIL}
`;
}
