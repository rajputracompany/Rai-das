// Animated ASCII portrait: characters take their colour from the photo,
// fly in from random spots, reveal outward from the face, then breathe and sway.
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const RAMP = ' .,:;i1tfLCG08@';
const img = new Image();
img.src = 'portrait.jpg';
img.onload = () => { build(); requestAnimationFrame(loop); };

let cells = [], cols, rows, cw, chh, W, H, fs, t0 = Infinity;
const mouse = { x: -999, y: -999 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function build() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const aspect = img.height / img.width;
  W = Math.min(window.innerWidth - 24, 760);
  fs = Math.max(4, Math.round(W / 190));
  cw = fs * 0.6; chh = fs;
  cols = Math.floor(W / cw);
  rows = Math.floor(cols * aspect * cw / chh);
  H = rows * chh;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = `bold ${fs}px "Courier New", monospace`;
  ctx.textBaseline = 'top';

  const off = document.createElement('canvas');
  off.width = cols; off.height = rows;
  const oc = off.getContext('2d', { willReadFrequently: true });
  oc.drawImage(img, 0, 0, cols, rows);
  const d = oc.getImageData(0, 0, cols, rows).data;

  const fx = 0.55, fy = 0.4;           // face centre (0..1)
  cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 4;
      let R = d[i], G = d[i + 1], B = d[i + 2];
      let lum = (0.299 * R + 0.587 * G + 0.114 * B) / 255;
      lum = clamp((lum - 0.4) * 1.9 + 0.5, 0, 1);
      lum = Math.pow(lum, 0.8);       // contrast boost
      if (lum < 0.02) continue;                          // skip pure shadow
      const k = 1.6;                                    // brighten colours
      R = clamp(R * k, 0, 255); G = clamp(G * k, 0, 255); B = clamp(B * k, 0, 255);
      const dist = Math.hypot((c / cols - fx), (r / rows - fy) * aspect);
      cells.push({
        c, r, col: `rgb(${R|0},${G|0},${B|0})`,
        ch: RAMP[Math.floor(lum * (RAMP.length - 1))],
        dist, delay: dist * 2.2 + Math.random() * 0.6,
        sx: (Math.random() - 0.5) * W * 1.2,
        sy: (Math.random() - 0.5) * H * 1.2,
        ph: Math.random() * 6.28
      });
    }
  }
}

function loop(now) {
  const t = (now - t0) / 1000;
  if (!(t >= 0)) return requestAnimationFrame(loop);
  ctx.clearRect(0, 0, W, H);
  const fade = clamp((t - 4) / 3, 0, 1) * 0.35;   // real photo glows through
  if (fade > 0) { ctx.globalAlpha = fade; ctx.drawImage(img, 0, 0, W, H); ctx.globalAlpha = 1; }
  for (const q of cells) {
    const p = clamp((t - q.delay) / 1.4, 0, 1);
    if (p === 0) continue;
    const e = 1 - Math.pow(1 - p, 3);
    let x = q.c * cw + (1 - e) * q.sx;
    let y = q.r * chh + (1 - e) * q.sy;
    // breathing + hair/outer sway (stronger further from the face)
    y += Math.sin(t * 1.4 + q.c * 0.04) * 0.7 * e;
    x += Math.sin(t * 2 + q.r * 0.15 + q.ph) * 0.8 * q.dist * e;
    // mouse / touch repel
    const dx = x - mouse.x, dy = y - mouse.y, m = dx * dx + dy * dy;
    if (m < 2500) { const f = (1 - m / 2500) * 14, l = Math.sqrt(m) || 1; x += dx / l * f; y += dy / l * f; }
    ctx.globalAlpha = e * (0.95 + 0.05 * Math.sin(t * 3 + q.ph));  // shimmer
    ctx.fillStyle = q.col;
    ctx.fillText(q.ch, x, y);
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(loop);
}

function pos(e) {
  const b = canvas.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
  mouse.x = p.clientX - b.left; mouse.y = p.clientY - b.top;
}
canvas.addEventListener('mousemove', pos);
canvas.addEventListener('touchmove', pos, { passive: true });
canvas.addEventListener('mouseleave', () => { mouse.x = mouse.y = -999; });
canvas.addEventListener('touchend', () => { mouse.x = mouse.y = -999; });
canvas.addEventListener('click', () => { t0 = performance.now(); });   // replay

// Enter button: browsers block autoplay, so music starts on this tap
const music = document.getElementById('music');
document.getElementById('enter').addEventListener('click', () => {
  document.getElementById('gate').classList.add('hide');
  music.volume = 0.8;
  music.play().catch(() => {});
  t0 = performance.now();
});
document.getElementById('mute').addEventListener('click', e => {
  music.muted = !music.muted;
  e.target.textContent = music.muted ? '🔇' : '🔊';
});
window.addEventListener('resize', () => { build(); });
