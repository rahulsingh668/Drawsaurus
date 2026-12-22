/* Doodle Dash client */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- persistent identity ----------
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem('dd:' + k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem('dd:' + k, JSON.stringify(v)); } catch {} },
  };
  let pid = sessionStorage.getItem('dd:pid');
  if (!pid) { pid = crypto.randomUUID?.() || String(Math.random()).slice(2); sessionStorage.setItem('dd:pid', pid); }

  const EMOJIS = ['🦊', '🐼', '🐸', '🐙', '🦄', '🐯', '🐨', '🐵', '🦖', '🐧', '🦉', '🐝', '🐳', '🦁', '🐰', '👾'];
  const AV_COLORS = ['#6d4aff', '#ff7a59', '#1fbf75', '#f0a400', '#ff4f8b', '#20a4f3', '#8a5a44', '#2d2a4a'];
  let avatar = store.get('avatar', { emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)], color: AV_COLORS[Math.floor(Math.random() * AV_COLORS.length)] });

  // ---------- landing ----------
  const nameInput = $('#nameInput');
  nameInput.value = store.get('name', '');
  let codeFromUrl = (location.hash.slice(1) || '').toUpperCase();
  if (codeFromUrl) $('#codeInput').value = codeFromUrl;

  function renderAvatarBuilder() {
    const prev = $('#avatarPreview');
    prev.textContent = avatar.emoji;
    prev.style.setProperty('--c', avatar.color);
    $('#emojiGrid').innerHTML = EMOJIS.map((e) => `<button type="button" role="option" aria-selected="${e === avatar.emoji}" data-e="${e}">${e}</button>`).join('');
    $('#colorGrid').innerHTML = AV_COLORS.map((c) => `<button type="button" role="option" aria-label="color ${c}" aria-selected="${c === avatar.color}" data-c="${c}" style="background:${c}"></button>`).join('');
    store.set('avatar', avatar);
  }
  $('#emojiGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if (b) { avatar.emoji = b.dataset.e; renderAvatarBuilder(); } });
  $('#colorGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { avatar.color = b.dataset.c; renderAvatarBuilder(); } });
  $('#avatarPreview').addEventListener('click', () => {
    avatar = { emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)], color: AV_COLORS[Math.floor(Math.random() * AV_COLORS.length)] };
    renderAvatarBuilder();
    sfx.pop();
  });
  renderAvatarBuilder();

  // ---------- sound (tiny WebAudio synth, no assets) ----------
  let muted = store.get('muted', false);
  let actx;
  function tone(freq, dur = 0.12, type = 'sine', vol = 0.12, delay = 0) {
    if (muted) return;
    try {
      actx ||= new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime + delay;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch {}
  }
  const buzz = (p) => { try { if (!muted) navigator.vibrate?.(p); } catch {} };
  const sfx = {
    pop: () => tone(660, 0.08, 'triangle'),
    join: () => { tone(523, 0.1); tone(784, 0.14, 'sine', 0.12, 0.08); },
    leave: () => { tone(392, 0.1); tone(262, 0.16, 'sine', 0.12, 0.08); },
    correct: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.13, i * 0.07)),
    other: () => tone(880, 0.1, 'triangle', 0.08),
    close: () => tone(440, 0.12, 'square', 0.05),
    tick: () => tone(1200, 0.04, 'square', 0.04),
    turn: () => { tone(392, 0.12); tone(523, 0.12, 'sine', 0.12, 0.1); tone(659, 0.2, 'sine', 0.12, 0.2); },
    end: () => [784, 659, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, i * 0.11)),
  };
  function renderSound() { $('#soundBtn').textContent = muted ? '🔇' : '🔊'; }
  $('#soundBtn').addEventListener('click', () => { muted = !muted; store.set('muted', muted); renderSound(); });
  renderSound();

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------- socket ----------
  const socket = io({ autoConnect: true });
  let joined = null;         // last join request, replayed on reconnect
  let room = null;
  let me = pid;
  let myWord = null;         // known when drawing or after guessing correctly
  let clockOffset = 0;
  let prevState = null;

  const errEl = $('#landingError');
  function join(mode, extra = {}) {
    const name = nameInput.value.trim();
    store.set('name', name);
    const req = { mode, pid, name, avatar, ...extra };
    errEl.textContent = '';
    socket.emit('join', req, (res) => {
      if (res?.needPassword) {
        // private room: ask for the password, then retry the same join
        pendingCode = req.code;
        $('#pwRoomName').textContent = res.name || 'This room';
        $('#createForm').classList.add('hidden');
        $('#pwForm').classList.remove('hidden');
        const pw = $('#joinPwInput');
        if (res.wrong) { errEl.textContent = 'Wrong password — try again.'; pw.select(); }
        pw.focus();
        return;
      }
      if (res?.error) { errEl.textContent = res.error; return; }
      me = res.you;
      // after the first join, reconnects go straight back into the same seat
      joined = { ...req, mode: 'code', code: res.code };
      history.replaceState(null, '', '#' + res.code);
      $('#pwForm').classList.add('hidden');
      $('#joinPwInput').value = '';
      showGame();
    });
  }
  let pendingCode = null;

  $('#quickPlayBtn').addEventListener('click', () => (codeFromUrl ? join('code', { code: codeFromUrl }) : join('quick')));
  if (codeFromUrl) $('#quickPlayBtn').textContent = `▶ Join room ${codeFromUrl}`;
  $('#joinForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = $('#codeInput').value.trim().toUpperCase();
    if (code.length < 5) { errEl.textContent = 'Room codes are 5 characters.'; return; }
    join('code', { code });
  });
  $('#pwForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const password = $('#joinPwInput').value;
    if (!password) return $('#joinPwInput').focus();
    join('code', { code: pendingCode, password });
  });
  $('#pwCancel').addEventListener('click', () => { $('#pwForm').classList.add('hidden'); errEl.textContent = ''; pendingCode = null; });

  // create-room sheet
  const createForm = $('#createForm');
  $('#createToggle').addEventListener('click', () => {
    const open = createForm.classList.toggle('hidden') === false;
    $('#createToggle').setAttribute('aria-expanded', open);
    $('#pwForm').classList.add('hidden');
    if (open) {
      const n = nameInput.value.trim();
      if (!$('#roomNameInput').value) $('#roomNameInput').placeholder = n ? `${n}'s room` : 'e.g. Friday Doodles';
      $('#roomNameInput').focus();
    }
  });
  createForm.addEventListener('change', () => {
    const priv = createForm.vis.value === 'private';
    $('#pwField').classList.toggle('hidden', !priv);
    if (priv) $('#roomPwInput').focus();
  });
  createForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const isPublic = createForm.vis.value === 'public';
    const password = $('#roomPwInput').value;
    if (!isPublic && password.length < 3) { errEl.textContent = 'Pick a password with at least 3 characters.'; $('#roomPwInput').focus(); return; }
    const roomName = $('#roomNameInput').value.trim() || $('#roomNameInput').placeholder.replace(/^e\.g\. /, '');
    join('create', { isPublic, password: isPublic ? '' : password, roomName });
  });
  nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#quickPlayBtn').click(); });
  // invite links: returning players jump straight in (or to the password prompt); new ones pick a name first
  if (codeFromUrl && store.get('name', '')) setTimeout(() => $('#quickPlayBtn').click(), 0);
  else if (codeFromUrl) nameInput.focus();

  // live public room list
  function renderRoomList(list) {
    const el = $('#roomList');
    if (!list.length) {
      el.innerHTML = `<li class="room-empty">No public rooms right now.<br><button class="btn secondary" data-act="newPublic">Start one</button></li>`;
      return;
    }
    el.innerHTML = list.map((r) => {
      const full = r.players >= r.maxPlayers;
      const status = r.state === 'lobby' ? '<span class="tag">In lobby</span>' : r.state === 'gameOver' ? '<span class="tag">Finished</span>' : `<span class="tag playing">Round ${r.round}/${r.rounds}</span>`;
      const av = r.host?.avatar || { emoji: '🎨', color: '#6d4aff' };
      return `<li class="room">
        <span class="avatar" style="--c:${esc(av.color)}">${esc(av.emoji)}</span>
        <span><span class="room-name">${esc(r.name)}</span><span class="room-meta">👥 ${r.players}/${r.maxPlayers} ${status}</span></span>
        <button class="btn ${full ? 'secondary' : 'primary'}" data-join="${esc(r.code)}" ${full ? 'disabled' : ''}>${full ? 'Full' : 'Join'}</button>
      </li>`;
    }).join('');
  }
  $('#roomList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-join]');
    if (b) return join('code', { code: b.dataset.join });
    if (e.target.closest('[data-act=newPublic]')) { if (createForm.classList.contains('hidden')) $('#createToggle').click(); }
  });
  let latestRooms = [];
  socket.on('roomList', (list) => { latestRooms = list; renderRoomList(list); });
  const watchRooms = () => { if (!room) socket.emit('watchRooms', true); };
  $('#year').textContent = new Date().getFullYear();

  socket.on('connect', () => { if (joined && room) socket.emit('join', joined, (res) => { if (res?.error || res?.needPassword) leaveToLanding(res.error || 'Please rejoin the room.'); }); else watchRooms(); });
  socket.on('disconnect', () => { if (room) toast('Connection lost — reconnecting…'); });

  let wakeLock = null;
  async function keepAwake() {
    try { if ('wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => (wakeLock = null)); } } catch {}
  }
  document.addEventListener('visibilitychange', () => { if (room) keepAwake(); });

  function showGame() {
    keepAwake();
    $('#landing').classList.add('hidden');
    $('#game').classList.remove('hidden');
    $('#chatLog').innerHTML = '';
    resizeConfetti();
    if (matchMedia('(min-width: 861px)').matches) setTimeout(() => $('#chatInput').focus(), 50);
  }
  function leaveToLanding(msg) {
    wakeLock?.release().catch(() => {}); wakeLock = null;
    room = null; joined = null; myWord = null; prevState = null;
    history.replaceState(null, '', location.pathname);
    $('#game').classList.add('hidden');
    $('#landing').classList.remove('hidden');
    $('#landingError').textContent = msg || '';
    codeFromUrl = '';
    $('#quickPlayBtn').textContent = '▶ Quick Play';
    watchRooms();
  }
  $('#leaveBtn').addEventListener('click', () => {
    if (room && room.state !== 'lobby' && !confirm('Leave this game?')) return;
    socket.emit('leave'); leaveToLanding();
  });
  socket.on('kicked', () => leaveToLanding('You were removed from the room by the host.'));

  $('#copyLinkBtn').addEventListener('click', () => copyInvite());
  function inviteUrl() { return `${location.origin}${location.pathname}#${room?.code ?? ''}`; }
  function copyInvite() {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      navigator.share({ title: 'Doodle Dash', text: 'Come draw & guess with me! 🎨', url: inviteUrl() }).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(inviteUrl()).then(() => toast('Invite link copied! 📋'), () => toast(inviteUrl()));
  }

  // ---------- room state ----------
  const isDrawer = () => room && room.drawerId === me && room.state === 'drawing';
  const player = (id) => room?.players.find((p) => p.id === id);

  socket.on('room', (r) => {
    const prev = room;
    room = r;
    clockOffset = r.serverNow - Date.now();
    $('#roomCode').textContent = r.code;
    $('#game').className = 'screen state-' + r.state;
    if (r.state !== prev?.state || r.drawerId !== prev?.drawerId) onPhaseChange(prev);
    renderPlayers(prev);
    renderTop();
    renderOverlay();
    renderTools();
  });

  function onPhaseChange(prev) {
    if (room.state === 'choosing') { myWord = null; }
    if (room.state === 'drawing' && prevState !== 'drawing') {
      if (room.drawerId === me) { sfx.turn(); buzz([60, 40, 60]); toast('Your turn — draw! ✏️'); }
      else { sfx.pop(); if (matchMedia('(min-width: 861px)').matches) $('#chatInput').focus(); }
    }
    if (room.state === 'gameOver' && prevState !== 'gameOver') { sfx.end(); burst(160); }
    if (room.state === 'lobby') myWord = null;
    prevState = room.state;
  }

  function renderTop() {
    const s = room.state;
    $('#roundPill').textContent = s === 'lobby' ? 'Lobby' : s === 'gameOver' ? 'Game over' : `Round ${room.round}/${room.settings.rounds}`;
    const label = $('#wordLabel'), hint = $('#wordHint');
    hint.classList.remove('reveal');
    const drawer = player(room.drawerId);
    if (s === 'drawing') {
      if (room.drawerId === me) { label.textContent = 'Draw this'; hint.textContent = myWord || ''; hint.classList.add('reveal'); }
      else if (myWord) { label.textContent = 'You got it!'; hint.textContent = myWord; hint.classList.add('reveal'); }
      else {
        label.textContent = `Guess what ${drawer?.name ?? ''} is drawing`;
        const n = room.hint.replace(/[^_a-zA-Z0-9\u00C0-\u017F]/g, '').length;
        hint.innerHTML = `${esc(room.hint)}<sup>${n}</sup>`;
      }
    } else if (s === 'choosing') { label.textContent = 'Get ready'; hint.textContent = room.drawerId === me ? 'Pick a word!' : `${drawer?.name ?? 'Someone'} is choosing…`; hint.style.letterSpacing = '0'; return; }
    else if (s === 'reveal') { label.textContent = 'The word was'; hint.textContent = room.lastResult?.word ?? '—'; hint.classList.add('reveal'); }
    else if (s === 'lobby') { label.textContent = 'Waiting to start'; hint.textContent = ''; }
    else { label.textContent = ''; hint.textContent = '🏆'; }
    hint.style.letterSpacing = '';
  }

  socket.on('hint', (h) => { if (room) { room.hint = h; renderTop(); } });
  socket.on('word', ({ word }) => { myWord = word; if (room) renderTop(); });
  socket.on('correct', ({ word, points }) => {
    myWord = word; sfx.correct(); buzz(80); burst(70);
    toast(`You got it! +${points}`);
    renderTop();
  });

  // ---------- timer ----------
  let lastTickSec = null;
  function tickTimer() {
    requestAnimationFrame(tickTimer);
    if (!room) return;
    const el = $('#timer'), arc = $('#timerArc'), txt = $('#timerText');
    if (!room.phaseEndsAt) { txt.textContent = '–'; arc.style.strokeDashoffset = 0; el.classList.remove('low'); return; }
    const left = Math.max(0, room.phaseEndsAt - (Date.now() + clockOffset));
    const total = room.state === 'drawing' ? room.settings.drawTime * 1000 : room.state === 'choosing' ? 15000 : 5000;
    const sec = Math.ceil(left / 1000);
    txt.textContent = sec;
    arc.style.strokeDashoffset = 119.4 * (1 - left / total);
    const low = room.state === 'drawing' && sec <= 10;
    el.classList.toggle('low', low);
    if (low && sec !== lastTickSec && sec > 0) { sfx.tick(); if (sec <= 3) buzz(20); }
    lastTickSec = sec;
  }
  requestAnimationFrame(tickTimer);

  // ---------- players ----------
  function renderPlayers(prev) {
    const ranked = [...room.players].sort((a, b) => b.score - a.score);
    const rankOf = new Map(ranked.map((p, i) => [p.id, i + 1]));
    const list = room.state === 'lobby' ? room.players : ranked;
    $('#playerCount').textContent = `${room.players.length}/${room.settings.maxPlayers}`;
    $('#playerList').innerHTML = list.map((p) => {
      const old = prev?.players.find((x) => x.id === p.id);
      const delta = old && p.score > old.score ? p.score - old.score : 0;
      const drawing = p.id === room.drawerId && (room.state === 'drawing' || room.state === 'choosing');
      const badges = [p.id === room.hostId ? '<span title="Host">👑</span>' : '', drawing ? '<span title="Drawing">✏️</span>' : '', p.guessed ? '<span title="Guessed it">✅</span>' : ''].join('');
      const kick = room.hostId === me && p.id !== me ? `<button class="kick" data-kick="${esc(p.id)}" title="Remove ${esc(p.name)}">kick</button>` : '';
      return `<li class="player ${p.id === me ? 'me' : ''} ${drawing ? 'drawing' : ''} ${p.guessed ? 'guessed' : ''} ${p.connected ? '' : 'away'}">
        <span class="rank">${room.state === 'lobby' ? '' : '#' + rankOf.get(p.id)}</span>
        <span class="avatar" style="--c:${p.avatar.color}">${esc(p.avatar.emoji)}</span>
        <span class="info"><span class="name">${esc(p.name)}</span><span class="score">${p.score} pts</span></span>
        <span class="badges">${badges}${kick}</span>
        ${delta ? `<span class="delta">+${delta}</span>` : ''}
      </li>`;
    }).join('');
    // sounds for joins/leaves
    if (prev && prev.code === room.code) {
      if (room.players.length > prev.players.length) sfx.join();
      else if (room.players.length < prev.players.length) sfx.leave();
      const newlyGuessed = room.players.filter((p) => p.guessed && !prev.players.find((x) => x.id === p.id)?.guessed && p.id !== me);
      if (newlyGuessed.length) sfx.other();
    }
  }
  $('#playerList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-kick]');
    if (b && confirm('Remove this player from the room?')) socket.emit('kick', b.dataset.kick);
  });

  // ---------- overlays ----------
  const overlay = $('#overlay'), card = $('#overlayCard');
  let choiceWords = null;
  let overlayKey = '';
  socket.on('choices', ({ words }) => { choiceWords = words; overlayKey = ''; buzz([60, 40, 60]); renderOverlay(); });

  function renderOverlay() {
    const s = room.state;
    const drawer = player(room.drawerId);
    let key = s + '|' + room.drawerId;
    let html = '';
    overlay.classList.remove('see-through');
    if (s === 'lobby') {
      key += '|' + JSON.stringify(room.settings) + room.hostId + room.players.length + room.name + room.hasPassword;
      html = lobbyHtml();
    } else if (s === 'choosing') {
      if (room.drawerId === me && choiceWords) {
        key += '|' + choiceWords.join();
        html = `<h3>Pick a word to draw</h3><p>Choose quickly — one gets picked for you when the timer runs out.</p>
          <div class="choices">${choiceWords.map((w, i) => `<button class="choice" data-choice="${i}">${esc(w)}<small>${w.length} letters</small></button>`).join('')}</div>`;
      } else {
        html = `<div class="avatar xl" style="--c:${drawer?.avatar.color};margin:0 auto 10px">${esc(drawer?.avatar.emoji ?? '?')}</div>
          <h3>${esc(drawer?.name ?? 'Someone')} is choosing a word</h3><p>Get your guessing fingers ready…</p>`;
      }
    } else if (s === 'reveal') {
      const r = room.lastResult;
      key += '|' + r?.word;
      const reason = r?.reason === 'all' ? 'Everyone guessed it! 🎉' : r?.reason === 'drawerLeft' ? 'The artist left the room 😢' : "Time's up! ⏰";
      const rows = (r?.points || []).map((x) => ({ ...x, p: player(x.id) })).filter((x) => x.p).sort((a, b) => b.delta - a.delta);
      html = `<p>${reason}</p>${r?.word ? `<div class="big-word">${esc(r.word)}</div>` : ''}
        <ul class="result-list">${rows.map((x) => `<li><span class="avatar" style="--c:${x.p.avatar.color}">${esc(x.p.avatar.emoji)}</span>${esc(x.p.name)}${x.id === r.drawerId ? ' <span class="muted">(artist)</span>' : ''}<span class="pts ${x.delta ? '' : 'zero'}">+${x.delta}</span></li>`).join('')}</ul>`;
      overlay.classList.add('see-through');
    } else if (s === 'gameOver') {
      key += '|' + room.players.map((p) => p.id + p.score).join() + room.hostId;
      html = gameOverHtml();
    } else {
      overlay.classList.add('hidden'); $('#canvasWrap').classList.remove('panel-mode'); overlayKey = ''; choiceWords = null; return;
    }
    overlay.classList.remove('hidden');
    $('#canvasWrap').classList.toggle('panel-mode', s === 'lobby' || s === 'gameOver');
    if (key === overlayKey) return;
    overlayKey = key;
    // keep focus on the same settings field when the lobby re-renders
    const focused = document.activeElement?.closest?.('#overlay') ? document.activeElement.name : null;
    card.innerHTML = html;
    if (focused) card.querySelector(`[name="${focused}"]`)?.focus();
  }

  function lobbyHtml() {
    const host = room.hostId === me;
    const s = room.settings;
    const opt = (vals, cur, fmt = (v) => v) => vals.map((v) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${fmt(v)}</option>`).join('');
    const enough = room.players.length >= 2;
    return `<h3>${room.isPublic ? '🌐' : '🔒'} ${esc(room.name)}</h3>
      <div class="lobby-avatars">${room.players.map((p) => `<span class="avatar" title="${esc(p.name)}" style="--c:${p.avatar.color}">${esc(p.avatar.emoji)}</span>`).join('')}</div>
      <p>${enough ? `${room.players.length} players ready.` : 'Invite at least one friend to start.'}</p>
      <div class="invite"><input readonly value="${esc(inviteUrl())}" aria-label="Invite link" /><button class="btn secondary" data-act="copy">${navigator.share && matchMedia('(pointer: coarse)').matches ? 'Share' : 'Copy link'}</button></div>
      ${room.hasPassword ? `<p class="pw-note">🔒 Friends will need the room password${host ? '. Send it to them separately.' : ' from the host.'}</p>` : ''}
      ${host ? settingsHtml(s, opt) : `<p class="waiting-host">⏳ Waiting for ${esc(player(room.hostId)?.name ?? 'the host')} to start the game…</p>`}`;
  }

  // room settings: only the host ever sees these
  function settingsHtml(s, opt) {
    const enough = room.players.length >= 2;
    return `<form class="settings" id="settingsForm">
        <label class="full">Room name<input name="roomName" maxlength="30" value="${esc(room.name)}" /></label>
        ${!room.isPublic ? `<label class="full">New password<input name="password" type="password" maxlength="40" placeholder="Leave empty to keep the current one" autocomplete="new-password" /></label>` : ''}
        <label>Rounds<select name="rounds">${opt([1, 2, 3, 4, 5, 6, 8, 10], s.rounds)}</select></label>
        <label>Draw time<select name="drawTime">${opt([30, 45, 60, 80, 100, 120, 150, 180], s.drawTime, (v) => v + 's')}</select></label>
        <label>Word choices<select name="wordCount">${opt([1, 2, 3, 4, 5], s.wordCount)}</select></label>
        <label>Hints<select name="hints">${opt([0, 1, 2, 3, 4, 5], s.hints)}</select></label>
        <label>Difficulty<select name="difficulty">${opt(['mixed', 'easy', 'medium', 'hard'], s.difficulty, (v) => v[0].toUpperCase() + v.slice(1))}</select></label>
        <label>Max players<select name="maxPlayers">${opt([2, 4, 6, 8, 10, 12, 16], s.maxPlayers)}</select></label>
        <label class="full">Custom words (comma separated)<textarea name="customWords" placeholder="inside joke, office dog, grandma's lasagna">${esc(s.customWords.join(', '))}</textarea></label>
        <label class="full check"><input type="checkbox" name="customOnly" ${s.customOnly ? 'checked' : ''} /> Use only custom words</label>
      </form>
      <button class="btn good big" data-act="start" ${enough ? '' : 'disabled'}>${enough ? 'Start game 🚀' : 'Waiting for players…'}</button>`;
  }

  function gameOverHtml() {
    const ranked = [...room.players].sort((a, b) => b.score - a.score);
    const [a, b, c] = ranked;
    const step = (p, n) => p ? `<div class="step p${n}"><span class="avatar" style="--c:${p.avatar.color}">${esc(p.avatar.emoji)}</span><span class="pname">${esc(p.name)}</span><span class="pscore">${p.score} pts</span><div class="block">${n}</div></div>` : '';
    const rest = ranked.slice(3);
    const host = room.hostId === me;
    return `<h3>${a?.id === me ? 'You won! 🏆' : `${esc(a?.name ?? '')} wins! 🏆`}</h3>
      <div class="podium">${step(b, 2)}${step(a, 1)}${step(c, 3)}</div>
      ${rest.length ? `<ul class="result-list">${rest.map((p, i) => `<li>#${i + 4} <span class="avatar" style="--c:${p.avatar.color}">${esc(p.avatar.emoji)}</span>${esc(p.name)}<span class="pts zero">${p.score}</span></li>`).join('')}</ul>` : ''}
      ${host ? `<div class="row gap" style="margin-top:14px"><button class="btn secondary grow" data-act="lobby">Change settings</button><button class="btn good grow" data-act="start">Play again 🔁</button></div>`
        : `<p style="margin-top:14px">${room.isPublic ? 'A new lobby opens shortly…' : 'Waiting for the host…'}</p>`}`;
  }

  card.addEventListener('click', (e) => {
    const ch = e.target.closest('[data-choice]');
    if (ch) { socket.emit('choose', +ch.dataset.choice); choiceWords = null; sfx.pop(); return; }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'copy') copyInvite();
    if (act === 'start') socket.emit('start');
    if (act === 'lobby') socket.emit('toLobby');
  });
  card.addEventListener('change', (e) => {
    const form = e.target.closest('#settingsForm');
    if (!form) return;
    const fd = new FormData(form);
    if (e.target.name === 'password') {
      if (e.target.value.length < 3) return toast('Passwords need at least 3 characters');
      toast('Room password updated 🔒');
    }
    socket.emit('settings', { ...Object.fromEntries(fd), customOnly: fd.has('customOnly') });
  });

  // ---------- chat ----------
  const chatLog = $('#chatLog');
  socket.on('chat', (m) => {
    const li = document.createElement('li');
    li.className = m.kind;
    if (m.kind === 'msg' || m.kind === 'insider') li.innerHTML = `<b style="color:${esc(m.color)}">${esc(m.name)}</b>${esc(m.text)}`;
    else li.textContent = m.text;
    if (m.kind === 'close') sfx.close();
    const nearBottom = chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 60;
    chatLog.append(li);
    while (chatLog.children.length > 150) chatLog.firstChild.remove();
    if (nearBottom || m.id === me) chatLog.scrollTop = chatLog.scrollHeight;
  });
  $('#chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('#chatInput');
    const v = inp.value.trim();
    if (!v) return;
    socket.emit('chat', v);
    inp.value = '';
  });

  // ---------- reactions ----------
  $('#reactBar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-emoji]');
    if (!b) return;
    socket.emit('react', b.dataset.emoji);
    $$('#reactBar button').forEach((x) => (x.disabled = true));
    setTimeout(() => $$('#reactBar button').forEach((x) => (x.disabled = false)), 1500);
  });
  socket.on('react', ({ id, emoji }) => {
    const p = player(id);
    const el = document.createElement('div');
    el.className = 'react-float';
    el.style.left = 8 + Math.random() * 80 + '%';
    el.innerHTML = `${emoji}<small>${esc(p?.name ?? '')}</small>`;
    $('#reactLayer').append(el);
    setTimeout(() => el.remove(), 2500);
  });

  // ---------- drawing ----------
  const board = $('#board');
  const ctx = board.getContext('2d', { willReadFrequently: true });
  const W = board.width, H = board.height;
  const COLORS = ['#000000', '#4a4a4a', '#9b9b9b', '#ffffff', '#e53935', '#ff7a59', '#ffb300', '#ffe14d', '#8bc34a', '#1fbf75', '#00897b',
    '#20a4f3', '#1e40af', '#6d4aff', '#a855f7', '#ff4f8b', '#f8b4c8', '#8a5a44', '#c69c6d', '#ffe0bd', '#2d2a4a'];
  const SIZES = [3, 7, 14, 26, 44];
  let color = '#000000', size = 7, tool = 'brush';
  let strokes = [];       // local mirror of the server history for redraws
  let current = null;     // stroke in progress (local)
  let pending = [];       // points waiting to be sent
  let remote = new Map(); // live strokes from the drawer

  function clearBoard() { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
  clearBoard();

  function drawSegment(c, w, pts, from = 0) {
    if (!pts.length) return;
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (pts.length === 1) {
      const [x, y] = pts[0];
      ctx.beginPath(); ctx.arc(x * W, y * H, w / 2, 0, Math.PI * 2); ctx.fill();
      return;
    }
    ctx.beginPath();
    const start = Math.max(0, from - 1);
    ctx.moveTo(pts[start][0] * W, pts[start][1] * H);
    for (let i = start + 1; i < pts.length; i++) {
      // midpoint smoothing for nicer curves
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      ctx.quadraticCurveTo(x0 * W, y0 * H, mx * W, my * H);
      if (i === pts.length - 1) ctx.lineTo(x1 * W, y1 * H);
    }
    ctx.stroke();
  }

  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function floodFill(nx, ny, hex) {
    const x0 = Math.floor(nx * W), y0 = Math.floor(ny * H);
    if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return;
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    const [fr, fg, fb] = hexToRgb(hex);
    const i0 = (y0 * W + x0) * 4;
    const [sr, sg, sb] = [d[i0], d[i0 + 1], d[i0 + 2]];
    if (Math.abs(sr - fr) + Math.abs(sg - fg) + Math.abs(sb - fb) < 10) return;
    const tol = 90;
    const match = (i) => Math.abs(d[i] - sr) + Math.abs(d[i + 1] - sg) + Math.abs(d[i + 2] - sb) <= tol;
    const seen = new Uint8Array(W * H);
    const stack = [x0, y0];
    while (stack.length) {
      const y = stack.pop(), x = stack.pop();
      let lx = x;
      while (lx >= 0 && !seen[y * W + lx] && match((y * W + lx) * 4)) lx--;
      lx++;
      let rx = x;
      while (rx < W && !seen[y * W + rx] && match((y * W + rx) * 4)) rx++;
      for (let i = lx; i < rx; i++) {
        const p = y * W + i; seen[p] = 1;
        const j = p * 4; d[j] = fr; d[j + 1] = fg; d[j + 2] = fb; d[j + 3] = 255;
        if (y > 0 && !seen[p - W] && match(j - W * 4)) stack.push(i, y - 1);
        if (y < H - 1 && !seen[p + W] && match(j + W * 4)) stack.push(i, y + 1);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function renderStroke(s) { if (s.t === 'f') floodFill(s.x, s.y, s.c); else drawSegment(s.c, s.w, s.pts); }
  function redrawAll(list) { strokes = list.map((s) => ({ ...s, pts: s.pts ? [...s.pts] : undefined })); clearBoard(); strokes.forEach(renderStroke); }

  socket.on('redraw', (list) => { remote.clear(); current = null; redrawAll(list); });
  socket.on('draw', (op) => {
    if (op.t === 's') { const s = { t: 's', id: op.id, c: op.c, w: op.w, pts: [[op.x, op.y]] }; strokes.push(s); remote.set(op.id, s); drawSegment(s.c, s.w, s.pts); }
    else if (op.t === 'm') { const s = remote.get(op.id); if (!s) return; const from = s.pts.length; s.pts.push(...op.pts); drawSegment(s.c, s.w, s.pts, from); }
    else if (op.t === 'f') { strokes.push(op); floodFill(op.x, op.y, op.c); }
  });

  function pos(e) {
    const r = board.getBoundingClientRect();
    return [+((e.clientX - r.left) / r.width).toFixed(4), +((e.clientY - r.top) / r.height).toFixed(4)];
  }
  const newId = () => Math.random().toString(36).slice(2, 9);

  board.addEventListener('pointerdown', (e) => {
    if (!isDrawer() || e.button > 0) return;
    e.preventDefault();
    const [x, y] = pos(e);
    if (tool === 'fill') {
      const op = { t: 'f', id: newId(), c: color, x, y };
      strokes.push(op); floodFill(x, y, color); socket.emit('draw', op); sfx.pop(); return;
    }
    board.setPointerCapture(e.pointerId);
    const c = tool === 'eraser' ? '#ffffff' : color;
    current = { t: 's', id: newId(), c, w: size, pts: [[x, y]] };
    strokes.push(current);
    drawSegment(c, size, current.pts);
    socket.emit('draw', { t: 's', id: current.id, c, w: size, x, y });
  });
  board.addEventListener('pointermove', (e) => {
    if (!current) return;
    const evs = e.getCoalescedEvents?.() ?? [e];
    const from = current.pts.length;
    for (const ev of evs) {
      const p = pos(ev), last = current.pts[current.pts.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.002) continue;
      current.pts.push(p); pending.push(p);
    }
    if (current.pts.length > from) drawSegment(current.c, current.w, current.pts, from);
  });
  const endStroke = () => { flush(); current = null; };
  board.addEventListener('pointerup', endStroke);
  board.addEventListener('pointercancel', endStroke);
  function flush() { if (current && pending.length) { socket.emit('draw', { t: 'm', id: current.id, pts: pending }); pending = []; } }
  setInterval(flush, 40);

  // toolbar
  $('#palette').innerHTML = COLORS.map((c) => `<button class="swatch" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join('')
    + `<label class="swatch custom" title="Custom color"><input type="color" id="customColor" aria-label="Custom color" /></label>`;
  $('#sizePicker').innerHTML = SIZES.map((s) => `<button data-size="${s}" title="Size ${s}" aria-label="Brush size ${s}"><i style="width:${Math.max(4, s * 0.55)}px;height:${Math.max(4, s * 0.55)}px"></i></button>`).join('');

  function setColor(c) { color = c; if (tool === 'eraser') tool = 'brush'; syncTools(); }
  function setTool(t) { tool = t; syncTools(); }
  function syncTools() {
    $$('.swatch[data-color]').forEach((b) => b.classList.toggle('active', b.dataset.color === color && tool !== 'eraser'));
    $$('[data-size]').forEach((b) => b.classList.toggle('active', +b.dataset.size === size));
    $$('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    $$('#sizePicker i').forEach((i) => (i.style.background = tool === 'eraser' ? '#ccc' : color === '#ffffff' ? '#ddd' : color));
    board.style.cursor = tool === 'fill' ? 'cell' : '';
  }
  $('#palette').addEventListener('click', (e) => { const b = e.target.closest('[data-color]'); if (b) setColor(b.dataset.color); });
  $('#customColor').addEventListener('input', (e) => setColor(e.target.value));
  $('#sizePicker').addEventListener('click', (e) => { const b = e.target.closest('[data-size]'); if (b) { size = +b.dataset.size; syncTools(); } });
  $$('[data-tool]').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
  $('#undoBtn').addEventListener('click', () => isDrawer() && socket.emit('undo'));
  $('#clearBtn').addEventListener('click', () => { if (isDrawer() && strokes.length) socket.emit('clear'); });
  syncTools();

  function renderTools() {
    const drawing = isDrawer();
    $('#toolbar').classList.toggle('hidden', !drawing);
    $('#reactBar').classList.toggle('hidden', room.state !== 'drawing' || drawing);
    board.classList.toggle('can-draw', drawing);
    const input = $('#chatInput');
    const locked = room.state === 'drawing' && (drawing || room.players.find((p) => p.id === me)?.guessed);
    $('#chatForm').classList.toggle('locked', !!locked);
    input.placeholder = room.state !== 'drawing' ? 'Say something…' : drawing ? 'Chat with players who guessed…' : locked ? 'Chat privately with the artist…' : 'Type your guess here…';
  }

  document.addEventListener('keydown', (e) => {
    if (!room || e.target.matches('input, textarea, select')) return;
    if (e.key.toLowerCase() === 'm') { $('#soundBtn').click(); return; }
    if (!isDrawer()) {
      // typing anywhere goes to the guess box
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) $('#chatInput').focus();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); socket.emit('undo'); return; }
    const k = e.key.toLowerCase();
    if (k === 'b') setTool('brush');
    if (k === 'e') setTool('eraser');
    if (k === 'f') setTool('fill');
    if (k === '[' || k === ']') { const i = SIZES.indexOf(size) + (k === ']' ? 1 : -1); size = SIZES[Math.max(0, Math.min(SIZES.length - 1, i))]; syncTools(); }
  });

  // ---------- confetti ----------
  const cf = $('#confetti'), cctx = cf.getContext('2d');
  let parts = [];
  function resizeConfetti() { const r = cf.getBoundingClientRect(); cf.width = r.width || 800; cf.height = r.height || 600; }
  window.addEventListener('resize', resizeConfetti);
  function burst(n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    resizeConfetti();
    const cols = ['#6d4aff', '#ff7a59', '#1fbf75', '#ffb300', '#ff4f8b', '#20a4f3'];
    for (let i = 0; i < n; i++) parts.push({ x: cf.width / 2, y: cf.height * 0.45, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 12 - 4, r: Math.random() * 6 + 3, c: cols[i % cols.length], a: Math.random() * 6, life: 1 });
    if (parts.length === n) requestAnimationFrame(animConfetti);
  }
  function animConfetti() {
    cctx.clearRect(0, 0, cf.width, cf.height);
    parts = parts.filter((p) => p.life > 0 && p.y < cf.height + 20);
    for (const p of parts) {
      p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.a += 0.2; p.life -= 0.008;
      cctx.save(); cctx.translate(p.x, p.y); cctx.rotate(p.a); cctx.globalAlpha = Math.max(0, p.life);
      cctx.fillStyle = p.c; cctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cctx.restore();
    }
    if (parts.length) requestAnimationFrame(animConfetti); else cctx.clearRect(0, 0, cf.width, cf.height);
  }

  // ---------- WebMCP: read-only tools for in-browser AI agents (only where supported) ----------
  try {
    const mc = navigator.modelContext;
    if (mc && typeof mc.registerTool === 'function') {
      const text = (t) => ({ content: [{ type: 'text', text: typeof t === 'string' ? t : JSON.stringify(t, null, 2) }] });
      mc.registerTool({
        name: 'list_public_rooms',
        description: 'List the public Doodle Dash rooms that are open right now, with player counts, status and a join link for each.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true },
        execute: async () => text(latestRooms.map((r) => ({
          name: r.name, players: `${r.players}/${r.maxPlayers}`,
          status: r.state === 'lobby' ? 'waiting in lobby' : r.state === 'gameOver' ? 'finished' : `round ${r.round} of ${r.rounds}`,
          joinUrl: `${location.origin}/#${r.code}`, full: r.players >= r.maxPlayers,
        }))),
      });
      mc.registerTool({
        name: 'get_game_info',
        description: 'How to play Doodle Dash (a free multiplayer draw-and-guess game), its rules, room options and useful links.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true },
        execute: async () => text({
          game: 'Doodle Dash: free multiplayer draw-and-guess game, phone-first, no account needed',
          howToPlay: [
            'Pick a nickname and avatar.',
            'Quick Play joins a public room; Create room makes a named public room or a password-protected private room.',
            'On your turn, choose a word and draw it (no letters or numbers). Others type guesses; faster guesses score more.',
          ],
          players: '2 to 16 per room',
          links: { play: `${location.origin}/`, guide: `${location.origin}/llms.txt`, words: `${location.origin}/pictionary-words`, contact: `${location.origin}/contact` },
        }),
      });
    }
  } catch { /* WebMCP is experimental; never let it break the game */ }
})();
