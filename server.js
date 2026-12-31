import express from 'express';
import { createServer } from 'http';
import { createHash, timingSafeEqual, randomBytes, randomInt, randomUUID } from 'crypto';
import { Server } from 'socket.io';
import { WORDS } from './words.js';

const PORT = process.env.PORT || 3000;
const CHOOSE_TIME = 15;      // seconds to pick a word
const REVEAL_TIME = 5;       // seconds the answer is shown between turns
const RECONNECT_GRACE = 20;  // seconds a disconnected player keeps their seat
const PROBE_TIME = 1500;     // ms an old connection has to prove it's alive before its seat is handed over

import { readFileSync } from 'fs';
import { PAGES as GUIDE_PAGES } from './pages/content.js';
import { INFO_PAGES } from './pages/info.js';
import { renderPage, footer } from './pages/layout.js';
import { pageMarkdown, homeMarkdown, llmsTxt } from './pages/markdown.js';

const PAGES = [...GUIDE_PAGES, ...INFO_PAGES];

// Set SITE_URL to your real domain when you deploy, e.g. SITE_URL=https://doodledash.app
const SITE_URL = (process.env.SITE_URL || (process.env.NODE_ENV === 'production' ? 'https://doodledash.online' : `http://localhost:${process.env.PORT || 3000}`)).replace(/\/$/, '');
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
// The host caches static files in browsers for a week, so each script/stylesheet URL carries a hash of its
// contents (/app.js?v=1a2b3c4d): a changed file is a new URL and players get it on their next visit.
const withAssetHashes = (html) => html.replace(/(src|href)="\/?([\w-]+\.(?:js|css))"/g, (_, attr, file) => {
  const hash = createHash('sha256').update(readFileSync(new URL(`./public/${file}`, import.meta.url))).digest('hex').slice(0, 8);
  return `${attr}="/${file}?v=${hash}"`;
});
const indexHtml = withAssetHashes(readFileSync(new URL('./public/index.html', import.meta.url), 'utf8')
  .replaceAll('{{SITE_URL}}', SITE_URL)
  .replaceAll('{{VERSION}}', version)
  // shared footer (guide links, credit, version) so every page links to every guide
  .replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, footer(PAGES, version)));
const pageHtml = new Map(PAGES.map((p) => [p.slug, withAssetHashes(renderPage(p, { SITE_URL, version, pages: PAGES }))]));
// Markdown twins for AI agents: /slug.md, or Accept: text/markdown on the HTML URL
const pageMd = new Map(PAGES.map((p) => [p.slug, pageMarkdown(p, SITE_URL)]));
const indexMd = homeMarkdown(SITE_URL, PAGES);
const llms = llmsTxt(SITE_URL, PAGES);
const wantsMarkdown = (req) => req.accepts(['text/html', 'text/markdown']) === 'text/markdown';
const sendMd = (res, md) => res.set('Cache-Control', 'public, max-age=300').type('text/markdown; charset=utf-8').send(md);
// RFC 8288 Link header: tells agents where the llms.txt and the Markdown version are
const linkHeader = (mdPath) => `<${SITE_URL}/llms.txt>; rel="describedby"; type="text/plain", <${SITE_URL}${mdPath}>; rel="alternate"; type="text/markdown"`;
const buildDate = new Date().toISOString().slice(0, 10);

const app = express();
app.disable('x-powered-by');
// One canonical host: www.* goes to the bare domain, so every player shares one server (rooms live in memory)
app.use((req, res, next) => {
  if (req.hostname?.startsWith('www.')) return res.redirect(301, `${req.protocol === 'http' ? 'https' : req.protocol}://${req.hostname.slice(4)}${req.originalUrl}`);
  next();
});
app.get(['/', '/index.html'], (req, res) => {
  res.set({ Vary: 'Accept', Link: linkHeader('/index.md') });
  if (wantsMarkdown(req)) return sendMd(res, indexMd);
  res.set('Cache-Control', 'no-cache').type('html').send(indexHtml);
});
app.get('/index.md', (_req, res) => sendMd(res, indexMd));
app.get('/llms.txt', (_req, res) => res.set('Cache-Control', 'public, max-age=300').type('text/plain; charset=utf-8').send(llms));
const startedAt = new Date().toISOString();
app.get('/healthz', (_req, res) => res.json({ ok: true, version, startedAt }));
// Content signals (contentsignals.org): search and AI answers allowed, AI training not allowed
app.get('/robots.txt', (_req, res) => res.type('text/plain').send(
  `# Content-Signal: search=yes allows search indexing; ai-input=yes allows use in AI answers;\n`
  + `# ai-train=no means this content may not be used to train AI models.\n`
  + `User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`));
app.get('/sitemap.xml', (_req, res) => res.type('application/xml').send(
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + `  <url><loc>${SITE_URL}/</loc><lastmod>${buildDate}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n`
  + `  <url><loc>${SITE_URL}/tv</loc><lastmod>${buildDate}</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>\n`
  + PAGES.map((p) => `  <url><loc>${SITE_URL}/${p.slug}</loc><lastmod>${buildDate}</lastmod><changefreq>monthly</changefreq><priority>${p.info ? '0.3' : '0.8'}</priority></url>\n`).join('')
  + `</urlset>\n`));
// big-screen view: pairs with a room and shows the drawing, chat and scores
const tvHtml = withAssetHashes(readFileSync(new URL('./pages/tv.html', import.meta.url), 'utf8').replaceAll('{{SITE_URL}}', SITE_URL));
app.get('/tv', (_req, res) => res.set('Cache-Control', 'no-cache').type('html').send(tvHtml));
// guide / landing pages: /slug (each page declares its canonical URL)
app.get('/:slug', (req, res, next) => {
  const md = /\.md$/.test(req.params.slug) && pageMd.get(req.params.slug.slice(0, -3));
  if (md) return sendMd(res, md);
  const html = pageHtml.get(req.params.slug);
  if (!html) return next();
  res.set({ Vary: 'Accept', Link: linkHeader(`/${req.params.slug}.md`) });
  if (wantsMarkdown(req)) return sendMd(res, pageMd.get(req.params.slug));
  res.set('Cache-Control', 'public, max-age=300').type('html').send(html);
});
app.use(express.static('public', { index: false }));
const notFoundHtml = withAssetHashes(
  `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | Doodle Dash</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/pages.css"></head>`
  + `<body class="content-page"><main class="page" style="text-align:center;padding-top:60px"><h1>Page not found 🖍️</h1><p class="lead">That page doesn’t exist, but the game does!</p><p><a class="btn primary big" href="/">▶ Play Doodle Dash</a></p></main></body></html>`);
app.use((_req, res) => res.status(404).type('html').send(notFoundHtml));
const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 1e6 });

/** @type {Map<string, any>} */
const rooms = new Map();

// ---------- helpers ----------
const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do { code = Array.from({ length: 5 }, () => chars[rand(chars.length)]).join(''); } while (rooms.has(code));
  return code;
}

function normalize(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-_]/g, ' ')
    .toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
}

function levenshtein(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

function sanitizeName(n) {
  const s = String(n || '').replace(/[<>]/g, '').trim().slice(0, 16);
  return s || `Doodler${rand(900) + 100}`;
}

function sanitizeAvatar(a) {
  const emoji = typeof a?.emoji === 'string' ? [...a.emoji].slice(0, 2).join('') : '🦊';
  const color = /^#[0-9a-f]{6}$/i.test(a?.color) ? a.color : '#7c5cff';
  return { emoji, color };
}

// ---------- room lifecycle ----------
const hashPw = (pw) => createHash('sha256').update('doodle-dash:' + pw).digest();
function passwordOk(room, pw) {
  if (!room.passwordHash) return true;
  return timingSafeEqual(room.passwordHash, hashPw(String(pw ?? '')));
}
function sanitizeRoomName(n, fallback) {
  const s = String(n ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
  return s || fallback;
}

let publicCounter = 0;
function createRoom(isPublic, { name, password } = {}) {
  const room = {
    code: makeCode(),
    isPublic,
    name: sanitizeRoomName(name, isPublic ? `Public room #${++publicCounter}` : 'Private room'),
    passwordHash: !isPublic && password ? hashPw(String(password)) : null,
    hostId: null,
    players: [],
    settings: { rounds: 3, drawTime: 80, wordCount: 3, hints: 2, difficulty: 'medium', customWords: [], customOnly: false, maxPlayers: 10 },
    state: 'lobby',
    round: 0,
    order: [],
    drawerId: null,
    word: null,
    choices: [],
    revealed: new Set(),
    strokes: [],
    phaseEndsAt: 0,
    turnStartedAt: 0,
    guessed: [],
    turnPoints: {},
    gameWords: new Set(), // drawn in the current game: never offered again until the next one
    pastWords: new Set(), // drawn in this room in any game, oldest first
    timers: [],
    lastResult: null,
    tvToken: randomBytes(16).toString('hex'), // lets a paired TV come back after a refresh or dropped connection
  };
  rooms.set(room.code, room);
  return room;
}

function clearTimers(room) { room.timers.forEach(clearTimeout); room.timers = []; }
function later(room, sec, fn) { room.timers.push(setTimeout(fn, sec * 1000)); }

// player.id is public: the whole room sees it. player.secret is what proves a seat is yours, so it must never be emitted.
const getPlayer = (room, id) => room.players.find((p) => p.id === id);
const getPlayerBySecret = (room, secret) => room.players.find((p) => p.secret === secret);

function maskedWord(room) {
  if (!room.word) return '';
  return [...room.word].map((ch, i) => (/[a-zA-Z0-9\u00C0-\u017F]/.test(ch) && !room.revealed.has(i) ? '_' : ch)).join('');
}

function publicState(room, forHost = false) {
  return {
    code: room.code,
    isPublic: room.isPublic,
    name: room.name,
    hasPassword: !!room.passwordHash,
    hostId: room.hostId,
    // custom words are the host's secret: everyone else only learns how many there are
    settings: forHost ? room.settings : { ...room.settings, customWords: [], customWordCount: room.settings.customWords.length },
    state: room.state,
    round: room.round,
    drawerId: room.drawerId,
    hint: maskedWord(room),
    phaseEndsAt: room.phaseEndsAt,
    serverNow: Date.now(),
    players: room.players.map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar, score: p.score,
      guessed: room.guessed.includes(p.id), connected: p.connected,
    })),
    lastResult: room.lastResult,
    tvs: tvCount(room),
  };
}

function broadcast(room) {
  const host = getPlayer(room, room.hostId);
  const hostSock = host?.connected ? host.socketId : null;
  (hostSock ? io.to(room.code).except(hostSock) : io.to(room.code)).emit('room', publicState(room));
  if (hostSock) io.to(hostSock).emit('room', publicState(room, true));
  announceRooms();
}

// ---------- TVs ----------
// A TV is a watch-only socket in the room's channel. It isn't a player, takes no seat, and only
// receives what is sent to the whole room, so it never learns the word early.
const tvCodes = new Map(); // pairing code shown on a TV -> that TV's socket
const tvChannel = (code) => `tv:${code}`;
const tvCount = (room) => io.sockets.adapter.rooms.get(tvChannel(room.code))?.size ?? 0;

function forgetTvCode(socket) {
  if (tvCodes.get(socket.data.tvCode) === socket) tvCodes.delete(socket.data.tvCode);
  socket.data.tvCode = null;
}
function attachTv(room, tv) {
  forgetTvCode(tv);
  tv.data.tvRoom = room.code;
  tv.join([room.code, tvChannel(room.code)]);
  tv.emit('tvLinked', { token: room.tvToken, code: room.code });
  tv.emit('redraw', room.strokes);
  broadcast(room);
}
function detachTvs(room) {
  const ch = tvChannel(room.code);
  room.tvToken = randomBytes(16).toString('hex');
  io.to(ch).emit('tvClosed');
  io.in(ch).socketsLeave([room.code, ch]);
}

// ---------- public room browser (homepage) ----------
function roomList() {
  return [...rooms.values()].filter((r) => r.isPublic).map((r) => {
    const host = r.players.find((p) => p.id === r.hostId);
    return {
      code: r.code, name: r.name, players: r.players.length, maxPlayers: r.settings.maxPlayers,
      state: r.state, round: r.round, rounds: r.settings.rounds, host: host ? { name: host.name, avatar: host.avatar } : null,
      avatars: r.players.slice(0, 5).map((p) => p.avatar),
    };
  }).sort((a, b) => (b.state === 'lobby') - (a.state === 'lobby') || b.players - a.players);
}
let announceTimer = null;
function announceRooms() {
  if (announceTimer) return;
  announceTimer = setTimeout(() => { announceTimer = null; io.to('browser').emit('roomList', roomList()); }, 400);
}
function system(room, text, kind = 'system') { io.to(room.code).emit('chat', { kind, text }); }
function toPlayer(p, ev, data) { if (p?.socketId) io.to(p.socketId).emit(ev, data); }

// "Hot-Dog" and "hot dog" count as the same word (scripts normalize() can't read fall back to the text itself)
const wordKey = (w) => normalize(w) || String(w).toLowerCase();

// Words still allowed in this game: never-drawn ones first (shuffled), then ones from this room's earlier
// games, longest ago first. Words already drawn in this game are left out.
function freshWords(room, words) {
  const byKey = new Map(words.map((w) => [wordKey(w), w]));
  const keys = [...byKey.keys()].filter((k) => !room.gameWords.has(k));
  const old = [...room.pastWords].filter((k) => byKey.has(k) && !room.gameWords.has(k));
  return [...shuffle(keys.filter((k) => !room.pastWords.has(k))), ...old].map((k) => byKey.get(k));
}

function pickChoices(room) {
  const { difficulty, customWords, customOnly, wordCount } = room.settings;
  const builtIn = difficulty === 'mixed' ? [...WORDS.easy, ...WORDS.medium, ...WORDS.hard] : WORDS[difficulty];
  const onlyCustom = customOnly && customWords.length >= wordCount;
  let picks = [];
  if (difficulty === 'mixed' && !onlyCustom) {
    // one from each tier when possible, for a real choice
    picks = ['easy', 'medium', 'hard'].map((t) => freshWords(room, WORDS[t])[0]).filter(Boolean);
    const custom = freshWords(room, customWords);
    if (custom.length && picks.length) picks[rand(picks.length)] = custom[0];
    picks = freshWords(room, picks).slice(0, wordCount);
  } else {
    // a short custom-only list offers fewer choices near its end rather than repeating a word
    picks = freshWords(room, onlyCustom ? customWords : [...builtIn, ...customWords]).slice(0, wordCount);
  }
  // list used up mid-game: carry on with other words instead of repeating
  if (!picks.length) picks = freshWords(room, builtIn).slice(0, wordCount);
  if (!picks.length) picks = freshWords(room, Object.values(WORDS).flat()).slice(0, wordCount);
  if (!picks.length) { room.gameWords.clear(); return pickChoices(room); }
  return picks;
}

// ---------- game flow ----------
function startGame(room) {
  room.players.forEach((p) => (p.score = 0));
  room.round = 0;
  room.gameWords.clear();
  room.lastResult = null;
  nextRound(room);
}

function nextRound(room) {
  room.round += 1;
  if (room.round > room.settings.rounds) return endGame(room);
  room.order = room.players.map((p) => p.id);
  system(room, `Round ${room.round} of ${room.settings.rounds}`, 'round');
  nextTurn(room);
}

function nextTurn(room) {
  clearTimers(room);
  if (room.players.length < 2) return backToLobby(room, 'Not enough players — waiting for more to join.');
  // everyone dropped at once (e.g. a network blip): hold the game until someone is back or the seats expire
  if (!room.players.some((p) => p.connected)) return later(room, 1, () => nextTurn(room));
  // drop players who left; disconnected ones are passed over but can still draw this round if they return
  room.order = room.order.filter((id) => getPlayer(room, id));
  const next = room.order.findIndex((id) => getPlayer(room, id).connected);
  if (next < 0) return nextRound(room);
  const [drawerId] = room.order.splice(next, 1);
  room.drawerId = drawerId;
  room.word = null;
  room.revealed = new Set();
  room.strokes = [];
  room.guessed = [];
  room.turnPoints = {};
  room.state = 'choosing';
  room.choices = pickChoices(room);
  room.phaseEndsAt = Date.now() + CHOOSE_TIME * 1000;
  io.to(room.code).emit('redraw', []);
  broadcast(room);
  toPlayer(getPlayer(room, drawerId), 'choices', { words: room.choices });
  later(room, CHOOSE_TIME, () => skipTurn(room, "didn't pick a word in time"));
}

// The drawer never picked a word: nobody scores and the next player is up straight away.
function skipTurn(room, why) {
  if (room.state !== 'choosing') return;
  system(room, `${getPlayer(room, room.drawerId)?.name ?? 'The artist'} ${why}. Turn skipped!`);
  nextTurn(room);
}

function chooseWord(room, idx) {
  if (room.state !== 'choosing') return;
  clearTimers(room);
  room.word = room.choices[clamp(idx | 0, 0, room.choices.length - 1)];
  const key = wordKey(room.word);
  room.gameWords.add(key);
  room.pastWords.delete(key); // re-add at the end so the set stays oldest first
  room.pastWords.add(key);
  room.state = 'drawing';
  room.turnStartedAt = Date.now();
  const t = room.settings.drawTime;
  room.phaseEndsAt = Date.now() + t * 1000;
  const drawer = getPlayer(room, room.drawerId);
  toPlayer(drawer, 'word', { word: room.word });
  system(room, `${drawer?.name ?? 'Someone'} is drawing now!`, 'drawing');
  broadcast(room);

  // schedule hint reveals
  const letters = [...room.word].map((c, i) => (/[a-zA-Z0-9\u00C0-\u017F]/.test(c) ? i : -1)).filter((i) => i >= 0);
  const maxReveal = Math.floor(letters.length / 2);
  const hints = Math.min(room.settings.hints, maxReveal);
  for (let k = 1; k <= hints; k++) {
    later(room, (t * k) / (hints + 1), () => {
      const hidden = letters.filter((i) => !room.revealed.has(i));
      if (!hidden.length) return;
      room.revealed.add(hidden[rand(hidden.length)]);
      io.to(room.code).emit('hint', maskedWord(room));
    });
  }
  later(room, t, () => endTurn(room, 'time'));
}

function endTurn(room, reason) {
  if (room.state !== 'drawing' && room.state !== 'choosing') return;
  clearTimers(room);
  const guessers = room.players.filter((p) => p.id !== room.drawerId);
  const drawer = getPlayer(room, room.drawerId);
  if (drawer && guessers.length && room.guessed.length) {
    const pts = Math.round(250 * (room.guessed.length / guessers.length)) + 25 * room.guessed.length;
    drawer.score += pts;
    room.turnPoints[drawer.id] = pts;
  }
  room.lastResult = {
    word: room.word,
    reason,
    drawerId: room.drawerId,
    points: room.players.map((p) => ({ id: p.id, delta: room.turnPoints[p.id] || 0 })),
  };
  room.state = 'reveal';
  room.phaseEndsAt = Date.now() + REVEAL_TIME * 1000;
  if (room.word) system(room, `The word was "${room.word}"`, 'reveal');
  broadcast(room);
  later(room, REVEAL_TIME, () => (room.order.filter((id) => getPlayer(room, id)).length ? nextTurn(room) : nextRound(room)));
}

function endGame(room) {
  clearTimers(room);
  room.state = 'gameOver';
  room.guessed = [];
  room.drawerId = null;
  room.word = null;
  room.phaseEndsAt = 0;
  broadcast(room);
  if (room.isPublic) later(room, 15, () => backToLobby(room));
}

function backToLobby(room, msg) {
  clearTimers(room);
  room.state = 'lobby';
  room.drawerId = null;
  room.word = null;
  room.strokes = [];
  room.guessed = [];
  room.phaseEndsAt = 0;
  room.round = 0;
  io.to(room.code).emit('redraw', []);
  if (msg) system(room, msg);
  broadcast(room);
}

function handleGuess(room, player, text) {
  const guess = normalize(text);
  const answer = normalize(room.word);
  if (!guess) return;
  if (guess === answer) {
    room.guessed.push(player.id);
    const remaining = Math.max(0, room.phaseEndsAt - Date.now()) / (room.settings.drawTime * 1000);
    const orderBonus = Math.max(0, 60 - (room.guessed.length - 1) * 20);
    const pts = Math.round(80 + 320 * remaining) + orderBonus;
    player.score += pts;
    room.turnPoints[player.id] = pts;
    toPlayer(player, 'correct', { word: room.word, points: pts });
    system(room, `${player.name} guessed the word!`, 'correct');
    broadcast(room);
    const guessers = room.players.filter((p) => p.id !== room.drawerId);
    if (room.guessed.length >= guessers.length) endTurn(room, 'all');
    return;
  }
  if (answer.length >= 4 && levenshtein(guess, answer) <= (answer.length >= 8 ? 2 : 1)) {
    // close guesses stay private so they don't hand everyone a hint
    return toPlayer(player, 'chat', { kind: 'close', text: `"${text}" is close!` });
  }
  io.to(room.code).emit('chat', { kind: 'msg', id: player.id, name: player.name, color: player.avatar.color, text });
}

// Cuts a seat's current socket off from the room at once; the socket stays connected and can join again.
function unseatSocket(room, p) {
  const s = io.sockets.sockets.get(p.socketId);
  p.socketId = null;
  s?.leave(room.code);
  s?.data.forgetSeat(p);
}

function removePlayer(room, playerId, reason = 'left') {
  const idx = room.players.findIndex((p) => p.id === playerId);
  if (idx < 0) return;
  const [p] = room.players.splice(idx, 1);
  clearTimeout(p.disconnectTimer);
  unseatSocket(room, p);
  system(room, `${p.name} ${reason} the room`, 'leave');
  if (!room.players.length) { clearTimers(room); detachTvs(room); rooms.delete(room.code); announceRooms(); return; }
  if (room.hostId === playerId) {
    room.hostId = room.players[0].id;
    system(room, `${room.players[0].name} is now the host 👑`);
  }
  room.guessed = room.guessed.filter((id) => id !== playerId);
  if (room.state !== 'lobby' && room.state !== 'gameOver' && room.players.length < 2) {
    return backToLobby(room, 'Not enough players — back to the lobby.');
  }
  if (room.drawerId === playerId && (room.state === 'drawing' || room.state === 'choosing')) {
    return endTurn(room, 'drawerLeft');
  }
  if (room.state === 'drawing') {
    const guessers = room.players.filter((x) => x.id !== room.drawerId);
    if (guessers.length && room.guessed.length >= guessers.length) return endTurn(room, 'all');
  }
  broadcast(room);
}

// ---------- sockets ----------
io.on('connection', (socket) => {
  let room = null;
  let player = null;
  let lastChat = 0;
  let pwTries = 0;
  let tvTries = 0;
  // every handler below trusts room/player, so they must be cleared when this socket loses its seat
  // (unless it has since taken another one)
  socket.data.forgetSeat = (p) => { if (player === p) { room = null; player = null; } };

  socket.on('watchRooms', (on) => { if (on) { socket.join('browser'); socket.emit('roomList', roomList()); } else socket.leave('browser'); });

  socket.on('join', async (data, ack) => {
    if (typeof ack !== 'function') return;
    let secret = String(data?.pid || '').slice(0, 40) || randomUUID();
    // the seat this browser last held, possibly from a tab that has since been closed
    const prev = String(data?.prev || '').slice(0, 40);
    const oldSeat = (r) => getPlayerBySecret(r, secret) || (prev && getPlayerBySecret(r, prev)) || null;
    let target = null;
    if (data?.mode === 'code') {
      target = rooms.get(String(data.code || '').toUpperCase().trim());
      if (!target) return ack({ error: 'Room not found — it may have ended. Check the code and try again.' });
      if (target.passwordHash && !oldSeat(target)) {
        if (!data.password) return ack({ needPassword: true, name: target.name });
        if (++pwTries > 10) return ack({ error: 'Too many wrong passwords. Wait a bit and try again.' });
        if (!passwordOk(target, data.password)) return ack({ needPassword: true, wrong: true, name: target.name });
      }
    } else if (data?.mode === 'create') {
      const isPublic = !!data.isPublic;
      const pw = String(data.password ?? '');
      if (!isPublic && pw.length < 3) return ack({ error: 'Private rooms need a password of at least 3 characters.' });
      target = createRoom(isPublic, { name: data.roomName || `${sanitizeName(data?.name)}'s room`, password: pw.slice(0, 40) });
    } else {
      target = [...rooms.values()].find((r) => r.isPublic && oldSeat(r)?.connected === false) || [...rooms.values()]
        .filter((r) => r.isPublic && r.players.length < r.settings.maxPlayers)
        .sort((a, b) => b.players.length - a.players.length)[0] || createRoom(true);
    }

    if (prev && !getPlayerBySecret(target, secret)) {
      // Same browser, new tab: take the old seat back instead of adding a second player. If the old tab still
      // looks connected, check that it really is, so two open windows can still be two players.
      const seat = getPlayerBySecret(target, prev);
      const oldSock = seat?.connected && seat.socketId !== socket.id ? io.sockets.sockets.get(seat.socketId) : null;
      const alive = oldSock ? await oldSock.timeout(PROBE_TIME).emitWithAck('stillHere').then(() => true, () => false) : false;
      if (!socket.connected) return;
      if (rooms.get(target.code) !== target) return ack({ error: 'Room not found — it may have ended. Check the code and try again.' });
      if (!alive && getPlayerBySecret(target, prev)) secret = prev;
    }
    const existing = getPlayerBySecret(target, secret);
    if (existing) {
      // reconnecting into the same seat
      clearTimeout(existing.disconnectTimer);
      if (existing.socketId !== socket.id) { toPlayer(existing, 'replaced'); unseatSocket(target, existing); }
      existing.socketId = socket.id;
      existing.connected = true;
      player = existing;
    } else {
      if (target.players.length >= target.settings.maxPlayers) return ack({ error: 'That room is full.' });
      player = {
        id: randomUUID(), secret, name: sanitizeName(data?.name), avatar: sanitizeAvatar(data?.avatar),
        score: 0, socketId: socket.id, connected: true, disconnectTimer: null,
      };
      target.players.push(player);
      if (!target.hostId) target.hostId = player.id;
      if (target.state !== 'lobby' && target.state !== 'gameOver') target.order.push(player.id);
      system(target, `${player.name} joined the room`, 'join');
    }
    room = target;
    socket.leave('browser');
    socket.join(room.code);
    ack({ ok: true, code: room.code, you: player.id, pid: secret });
    broadcast(room);
    socket.emit('redraw', room.strokes);
    if (room.state === 'choosing' && room.drawerId === player.id) socket.emit('choices', { words: room.choices });
    if (room.state === 'drawing' && room.drawerId === player.id) socket.emit('word', { word: room.word });
  });

  // TV asks for a pairing code to show on screen
  socket.on('tvPair', (ack) => {
    if (typeof ack !== 'function' || room) return;
    forgetTvCode(socket);
    let code;
    do { code = String(randomInt(100000, 1000000)); } while (tvCodes.has(code));
    socket.data.tvCode = code;
    tvCodes.set(code, socket);
    ack({ code });
  });
  // TV that was already paired reconnects
  socket.on('tvResume', (data, ack) => {
    if (typeof ack !== 'function' || room) return;
    const target = rooms.get(String(data?.code || ''));
    if (!target || data.token !== target.tvToken) return ack({ error: true });
    ack({ ok: true });
    attachTv(target, socket);
  });
  // a player types the TV's code on their phone
  socket.on('linkTv', (code, ack) => {
    if (typeof ack !== 'function') return;
    if (!room || !player) return ack({ error: 'Join a room first.' });
    if (tvTries >= 10) return ack({ error: 'Too many wrong codes. Refresh the page and try again.' });
    const tv = tvCodes.get(String(code || '').replace(/\D/g, ''));
    if (!tv) { tvTries++; return ack({ error: "That code didn't match. Check the number on your TV." }); }
    if (tvCount(room) >= 5) return ack({ error: 'This room already has 5 TVs connected.' });
    tvTries = 0;
    attachTv(room, tv);
    system(room, `${player.name} connected a TV 📺`);
    ack({ ok: true });
  });
  socket.on('unlinkTvs', () => {
    if (!isHost() || !tvCount(room)) return;
    detachTvs(room);
    broadcast(room);
  });

  const isHost = () => room && player && room.hostId === player.id;
  const isDrawer = () => room && player && room.state === 'drawing' && room.drawerId === player.id;

  socket.on('settings', (s) => {
    if (!isHost() || room.state !== 'lobby') return;
    const cur = room.settings;
    const custom = Array.isArray(s?.customWords) ? s.customWords : String(s?.customWords ?? '').split(',');
    room.settings = {
      ...cur,
      rounds: clamp(+s.rounds || cur.rounds, 1, 10),
      drawTime: clamp(+s.drawTime || cur.drawTime, 30, 180),
      wordCount: clamp(+s.wordCount || cur.wordCount, 1, 5),
      hints: clamp(Number.isFinite(+s.hints) ? +s.hints : cur.hints, 0, 5),
      difficulty: ['easy', 'medium', 'hard', 'mixed'].includes(s.difficulty) ? s.difficulty : cur.difficulty,
      maxPlayers: clamp(+s.maxPlayers || cur.maxPlayers, 2, 16),
      customWords: custom.map((w) => String(w).trim().slice(0, 30)).filter(Boolean).slice(0, 300),
      customOnly: !!s.customOnly,
    };
    if (typeof s.roomName === 'string') room.name = sanitizeRoomName(s.roomName, room.name);
    if (!room.isPublic && typeof s.password === 'string' && s.password.length >= 3) room.passwordHash = hashPw(s.password.slice(0, 40));
    broadcast(room);
  });

  socket.on('start', () => {
    if (!isHost() || (room.state !== 'lobby' && room.state !== 'gameOver')) return;
    if (room.players.length < 2) return socket.emit('chat', { kind: 'system', text: 'You need at least 2 players to start.' });
    startGame(room);
  });

  socket.on('toLobby', () => { if (isHost() && room.state === 'gameOver') backToLobby(room); });

  socket.on('choose', (idx) => {
    if (room && room.state === 'choosing' && room.drawerId === player?.id) chooseWord(room, idx);
  });

  socket.on('draw', (op) => {
    if (!isDrawer() || !op || typeof op !== 'object') return;
    if (op.t === 's') {
      room.strokes.push({ t: 's', id: op.id, c: op.c, w: op.w, pts: [[op.x, op.y]] });
    } else if (op.t === 'm') {
      const s = room.strokes.findLast((x) => x.id === op.id);
      if (!s || !Array.isArray(op.pts)) return;
      s.pts.push(...op.pts.slice(0, 200));
    } else if (op.t === 'f') {
      room.strokes.push({ t: 'f', id: op.id, c: op.c, x: op.x, y: op.y });
    } else return;
    if (room.strokes.length > 5000) return;
    socket.to(room.code).emit('draw', op);
  });

  socket.on('undo', () => {
    if (!isDrawer() || !room.strokes.length) return;
    room.strokes.pop();
    io.to(room.code).emit('redraw', room.strokes);
  });

  socket.on('clear', () => {
    if (!isDrawer()) return;
    room.strokes = [];
    io.to(room.code).emit('redraw', []);
  });

  socket.on('chat', (text) => {
    if (!room || !player) return;
    const now = Date.now();
    if (now - lastChat < 350) return;
    lastChat = now;
    text = String(text || '').replace(/[<>]/g, '').trim().slice(0, 100);
    if (!text) return;
    const msg = { kind: 'msg', id: player.id, name: player.name, color: player.avatar.color, text };
    if (room.state === 'drawing') {
      const inTheKnow = player.id === room.drawerId || room.guessed.includes(player.id);
      if (inTheKnow) {
        // drawer & people who guessed chat privately so they can't leak the answer
        if (normalize(text).includes(normalize(room.word))) return socket.emit('chat', { kind: 'system', text: "Shh! Don't give away the word 🤫" });
        const insiders = room.players.filter((p) => p.id === room.drawerId || room.guessed.includes(p.id));
        insiders.forEach((p) => toPlayer(p, 'chat', { ...msg, kind: 'insider' }));
        return;
      }
      return handleGuess(room, player, text);
    }
    io.to(room.code).emit('chat', msg);
  });

  socket.on('react', (emoji) => {
    if (!room || !player || !['👍', '👎', '😂', '😍', '🤯', '🔥'].includes(emoji)) return;
    io.to(room.code).emit('react', { id: player.id, emoji });
  });

  socket.on('kick', (id) => {
    if (!isHost() || id === player.id) return;
    const target = getPlayer(room, id);
    if (!target) return;
    toPlayer(target, 'kicked');
    removePlayer(room, id, 'was kicked from');
  });

  socket.on('leave', () => {
    if (!room || !player) return;
    removePlayer(room, player.id);
  });

  socket.on('disconnect', () => {
    forgetTvCode(socket);
    const watched = rooms.get(socket.data.tvRoom);
    if (watched) broadcast(watched);
    if (!room || !player || player.socketId !== socket.id) return;
    const r = room, p = player;
    p.connected = false;
    broadcast(r);
    p.disconnectTimer = setTimeout(() => removePlayer(r, p.id), RECONNECT_GRACE * 1000);
    // don't stall the game waiting on an absent drawer
    if (r.drawerId === p.id && r.state === 'choosing') { r.order.push(p.id); skipTurn(r, 'lost connection'); }
  });
});

http.listen(PORT, () => console.log(`Doodle Dash running at http://localhost:${PORT}`));
