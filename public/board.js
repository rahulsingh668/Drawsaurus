/* Canvas renderer shared by the game (app.js) and the TV view (tv.js), so both draw identically.
   Runs in old TV browsers: keep the syntax to ES2015. */
window.createBoard = function (canvas) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const W = canvas.width, H = canvas.height;

  function clearBoard() { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }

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

  clearBoard();
  return { clearBoard, drawSegment, floodFill, renderStroke };
};
