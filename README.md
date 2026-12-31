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

## Deploying (Hostinger, auto-deploy from GitHub)

The site runs on Hostinger's Node.js hosting, connected to this repo's `main` branch.
Every push to `main` is installed (`npm install`) and the server restarts with `server.js`.

- Live site: https://doodledash.online
- Health check: `/healthz` shows the running version and when the server started.
- `SITE_URL` defaults to `https://doodledash.online` when `NODE_ENV=production`.
- Games are held in memory, so a deploy ends any games in progress. Push when it's quiet.

## Features
- Rooms: named rooms, live public-room list on the homepage, password-protected private rooms, quick-play matchmaking, host controls (rename, change password, settings, kick)
- Mobile-first: one-screen phone layout (portrait & landscape), share sheet invites, haptics, screen stays awake, installable to home screen
- Turn flow: pick 1 of N words → draw → guess → reveal with per-player points → podium at the end
- Scoring rewards fast guesses plus an order bonus; the artist scores by how many people got it
- Progressive letter hints, private "close guess!" feedback, and private chat for players who already guessed (no spoilers)
- Drawing: 21 colours + custom colour, 5 brush sizes, eraser, flood fill, undo, clear, smoothed strokes
- Late joiners see the current drawing; refresh, brief disconnects or reopening the game in a new tab keep your seat for 20s
- No word picked within 15s, or the artist is disconnected: the turn passes to the next player
- No repeated words: a word drawn once isn't offered again in that game, and rematches in the same room prefer unused words
- Custom word lists, difficulty, rounds, draw time, hint count and max players
- UX: timer ring, live rank deltas, confetti, emoji reactions, WebAudio sound effects (M to mute),
  keyboard shortcuts (B/E/F, [ ], Ctrl/⌘+Z), type-anywhere-to-guess, mobile layout, reduced-motion support

## Files
- `server.js` — Express + Socket.io game server (rooms, state machine, scoring)
- `words.js` — word bank
- `public/` — client (`index.html`, `style.css`, `app.js`), no build step
