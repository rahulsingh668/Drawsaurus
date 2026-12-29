/* Doodle Dash TV view: a watch-only screen paired with a room.
   Runs in old TV browsers: ES2015 only (no ?. ?? or object spread). */
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const show = (el, on) => el.classList.toggle('hidden', !on);
  const socket = io();
  const board = createBoard($('#board'));
  const chat = $('#chat');
  let room = null, clockOffset = 0, live = {};

  // the pairing survives a refresh or a dropped connection
  let link = null;
  try { link = JSON.parse(localStorage.getItem('dd:tv')); } catch (e) { /* storage may be off */ }
  function saveLink(l) {
    link = l;
    try { if (l) localStorage.setItem('dd:tv', JSON.stringify(l)); else localStorage.removeItem('dd:tv'); } catch (e) { /* same */ }
  }

  document.querySelectorAll('.host').forEach((el) => { el.textContent = location.host; });
  function fit() { $('#stage').style.transform = `scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; }
  addEventListener('resize', fit);
  fit();

  // ---------- pairing ----------
  function startPairing(note) {
    saveLink(null);
    room = null;
    show($('#watch'), false); show($('#pair'), true);
    $('#pairCode').textContent = '··· ···';
    $('#pairNote').textContent = note || 'Waiting for your phone…';
    socket.emit('tvPair', (res) => { $('#pairCode').textContent = `${res.code.slice(0, 3)} ${res.code.slice(3)}`; });
  }
  socket.on('connect', () => {
    show($('#offline'), false);
    if (!link) return startPairing();
    socket.emit('tvResume', link, (res) => { if (res.error) startPairing(); });
  });
  socket.on('disconnect', () => show($('#offline'), true));
  socket.on('tvLinked', (l) => { saveLink(l); chat.innerHTML = ''; keepAwake(); });
  socket.on('tvClosed', () => startPairing('That game has ended. Enter this code to connect another one.'));

  function keepAwake() {
    if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { if (room) keepAwake(); });

  // ---------- room ----------
  const player = (id) => room.players.find((p) => p.id === id) || { name: 'Someone', avatar: { emoji: '🎨', color: '#6d4aff' } };
  const avatar = (p, cls) => `<span class="avatar ${cls || ''}" style="background:${esc(p.avatar.color)}">${esc(p.avatar.emoji)}</span>`;
  const ranked = () => room.players.slice().sort((a, b) => b.score - a.score);

  socket.on('room', (r) => {
    if (!link) return;
    room = r;
    clockOffset = r.serverNow - Date.now();
    show($('#pair'), false); show($('#watch'), true);
    $('#code').textContent = r.code;
    renderTop(); renderPlayers(); renderPanel();
  });
  socket.on('hint', (h) => { if (room) { room.hint = h; renderTop(); } });

  function renderTop() {
    const s = room.state, hint = $('#hint');
    let label = '', text = '';
    if (s === 'drawing') {
      label = `Guess what ${player(room.drawerId).name} is drawing`;
      text = room.hint;
    } else if (s === 'choosing') { label = 'Up next'; text = player(room.drawerId).name; }
    else if (s === 'reveal') { label = 'The word was'; text = (room.lastResult && room.lastResult.word) || '—'; }
    else if (s === 'lobby') { text = room.name; }
    else { text = 'Final scores 🏆'; }
    $('#round').textContent = s === 'lobby' ? 'Lobby' : s === 'gameOver' ? 'Game over' : `Round ${room.round}/${room.settings.rounds}`;
    $('#label').textContent = label;
    hint.className = 'hint' + (s === 'drawing' ? ' masked' : '') + (text.length > 16 ? ' long' : '');
    hint.textContent = text;
    if (s === 'drawing') {
      const n = document.createElement('sup');
      n.textContent = text.replace(/[^_a-zA-Z0-9\u00C0-\u017F]/g, '').length;
      hint.appendChild(n);
    }
  }

  function renderPlayers() {
    const list = room.state === 'lobby' ? room.players : ranked();
    const el = $('#players');
    el.className = 'players' + (list.length <= 4 ? ' few' : '') + (list.length > 10 ? ' many' : '');
    el.innerHTML = list.map((p) => {
      const drawing = p.id === room.drawerId && (room.state === 'drawing' || room.state === 'choosing');
      return `<li class="${drawing ? 'drawing' : ''} ${p.guessed ? 'guessed' : ''} ${p.connected ? '' : 'away'}">${avatar(p)}
        <span class="name">${esc(p.name)}${drawing ? ' ✏️' : ''}${p.guessed ? ' ✅' : ''}</span><span class="pts">${p.score}</span></li>`;
    }).join('');
  }

  function renderPanel() {
    const s = room.state, panel = $('#panel');
    let html = '';
    if (s === 'lobby') {
      html = `<p>Join on your phone at</p><h2>${esc(location.host)}</h2><p>with the room code</p>
        <div class="big-code">${esc(room.code)}</div>
        ${room.hasPassword ? '<p>🔒 Ask the host for the password</p>' : ''}
        <div class="crowd">${room.players.map((p) => avatar(p)).join('')}</div>`;
    } else if (s === 'choosing') {
      const d = player(room.drawerId);
      html = `${avatar(d, 'xl')}<h2>${esc(d.name)} is choosing a word</h2><p>Get your guesses ready…</p>`;
    } else if (s === 'reveal') {
      const r = room.lastResult || {};
      const why = r.reason === 'all' ? 'Everyone guessed it! 🎉' : r.reason === 'drawerLeft' ? 'The artist left the room 😢' : 'Time’s up! ⏰';
      html = `<p>${why}</p>${r.word ? `<h2>${esc(r.word)}</h2>` : ''}`;
    } else if (s === 'gameOver') {
      const top = ranked();
      const step = (p, n) => (p ? `<div class="p${n}">${avatar(p)}<strong>${esc(p.name)}</strong><small>${p.score} pts</small><i>${n}</i></div>` : '');
      html = `<h2>${esc(top[0] ? top[0].name : '')} wins! 🏆</h2><div class="podium">${step(top[1], 2)}${step(top[0], 1)}${step(top[2], 3)}</div>`;
    }
    panel.className = 'panel' + (html ? '' : ' hidden') + (s === 'reveal' ? ' low' : ''); // keep the finished drawing visible
    panel.innerHTML = html;
  }

  setInterval(() => {
    const el = $('#timer');
    if (!room || !room.phaseEndsAt) { el.style.visibility = 'hidden'; return; }
    const sec = Math.ceil(Math.max(0, room.phaseEndsAt - (Date.now() + clockOffset)) / 1000);
    el.style.visibility = '';
    el.textContent = sec;
    el.classList.toggle('low', room.state === 'drawing' && sec <= 10);
  }, 200);

  // ---------- chat & reactions ----------
  socket.on('chat', (m) => {
    const li = document.createElement('li');
    li.className = m.kind;
    if (m.kind === 'msg') li.innerHTML = `<b style="color:${esc(m.color)}">${esc(m.name)}</b>${esc(m.text)}`;
    else li.textContent = m.text;
    chat.appendChild(li);
    while (chat.children.length > 25) chat.removeChild(chat.firstChild);
  });
  socket.on('react', (r) => {
    if (!room) return;
    const el = document.createElement('div');
    el.style.left = `${8 + Math.random() * 78}%`;
    el.innerHTML = `${esc(r.emoji)}<small>${esc(player(r.id).name)}</small>`;
    $('#reacts').appendChild(el);
    setTimeout(() => el.remove(), 2600);
  });

  // ---------- drawing ----------
  socket.on('redraw', (list) => {
    live = {};
    board.clearBoard();
    list.forEach((s) => { if (s.t === 's') live[s.id] = s; board.renderStroke(s); });
  });
  socket.on('draw', (op) => {
    if (op.t === 's') { const s = live[op.id] = { c: op.c, w: op.w, pts: [[op.x, op.y]] }; board.drawSegment(s.c, s.w, s.pts); }
    else if (op.t === 'm') {
      const s = live[op.id];
      if (!s) return;
      const from = s.pts.length;
      op.pts.forEach((p) => s.pts.push(p));
      board.drawSegment(s.c, s.w, s.pts, from);
    } else if (op.t === 'f') board.floodFill(op.x, op.y, op.c);
  });
})();
