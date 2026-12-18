# Doodle Dash 🖍️

A real-time multiplayer draw-and-guess party game for the browser.

## Run

```bash
npm install
npm start
```

Open http://localhost:3000, pick an avatar, then **Quick Play**, join a room from the **Public rooms** list,
or **Create room** (name it, choose Public or Private; private rooms need a password). Open a second browser
window to play against yourself.

## Deploying

Set `SITE_URL` to your real address so the canonical link, social previews, robots.txt and sitemap point at it:

```bash
SITE_URL=https://your-domain.com PORT=3000 npm start
```

Needs a host that runs a long-lived Node process with WebSockets (e.g. Render, Railway, Fly.io, a VPS).
Static-only hosts (Netlify/Vercel static, GitHub Pages) won't work for the game server.

## Features
- Rooms: named rooms, live public-room list on the homepage, password-protected private rooms, quick-play matchmaking, host controls (rename, change password, settings, kick)
- Mobile-first: one-screen phone layout (portrait & landscape), share sheet invites, haptics, screen stays awake, installable to home screen
- Turn flow: pick 1 of N words → draw → guess → reveal with per-player points → podium at the end
- Scoring rewards fast guesses plus an order bonus; the artist scores by how many people got it
- Progressive letter hints, private "close guess!" feedback, and private chat for players who already guessed (no spoilers)
- Drawing: 21 colours + custom colour, 5 brush sizes, eraser, flood fill, undo, clear, smoothed strokes
- Late joiners see the current drawing; refresh or brief disconnects keep your seat for 20s
- Custom word lists, difficulty, rounds, draw time, hint count and max players
- UX: timer ring, live rank deltas, confetti, emoji reactions, WebAudio sound effects (M to mute),
  keyboard shortcuts (B/E/F, [ ], Ctrl/⌘+Z), type-anywhere-to-guess, mobile layout, reduced-motion support

## Files
- `server.js` — Express + Socket.io game server (rooms, state machine, scoring)
- `words.js` — word bank
- `public/` — client (`index.html`, `style.css`, `app.js`), no build step
