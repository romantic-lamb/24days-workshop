// 농장 풍경을 작은 캔버스에 그리고 정수배로 키워 보여준다.
(function () {
'use strict';
const { A, INK } = Pix, T = 28, H = 160;
const POS = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [3, 0], [3, 1], [3, 2]];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hash = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263 | 0, 1274126177); h ^= h >>> 13; return (Math.imul(h, 1103515245) >>> 8) % 1000 / 1000; };
class Scene {
  constructor(cv, max = 560) { this.cv = cv; this.c = cv.getContext('2d'); this.max = max; this.walk = {}; this.me = { x: 56, y: 40, tx: 56, ty: 40, w: 0 }; this.fx = []; this.W = 0; }
  size(css) {
    const d = window.devicePixelRatio || 1, cw = Math.max(320, Math.floor(css * d)); this.k = Math.max(1, Math.min(Math.floor(cw / 176), Math.floor(this.max * d / H)));
    const W = Math.ceil(cw / this.k); if (W !== this.W || this.d !== d) { this.W = W; this.d = d; this.cv.width = W; this.cv.height = H; this.bg = null; }
    this.cv.style.width = W * this.k / d + 'px'; this.cv.style.height = H * this.k / d + 'px'; this.s = this.k / d; this.ox = Math.floor((W - 176) / 2);
  }
  rect(i) { const [x, y] = POS[i]; return { x: this.ox + 4 + x * T, y: 66 + y * T }; }
  go(i) { const r = this.rect(i); this.me.tx = r.x + 5 - this.ox; this.me.ty = r.y - 12; this.me.w = 1.4; }
  pop(i, name) { const r = this.rect(i); if (!calm.matches) this.fx.push({ x: r.x + 6, y: r.y, n: name, t: 0 }); }
  back(S) {
    const w = S.wx[S.day] || 'sun', id = [this.W, w, S.plots.length, Object.keys(S.up).join()].join(); if (this.bg === id) return; this.bg = id;
    const g = Pix.pen(this.W, H), { W, ox } = this; this.b = g.cv;
    const sky = { sun: ['#8fd8f7', '#c9f0fb'], rain: ['#9db7cf', '#c6d5e0'], heat: ['#ffc27a', '#ffe6a8'], storm: ['#6d739b', '#9a9fc0'], frost: ['#b9d9f2', '#eaf6ff'] }[w];
    g.r(0, 0, W, 44, sky[0]).r(0, 16, W, 30, sky[1]); for (let x = 0; x < W; x += 2) g.r(x, 15, 1, 1, sky[1]).r(x + 1, 16, 1, 1, sky[0]);
    for (let i = -1; i < W / 44 + 1; i++) g.e(i * 44 + 20, 48, 34, 20, '#a9dbb0'); for (let i = -1; i < W / 34 + 1; i++) g.e(i * 34 + 6, 50, 24, 14, '#7fc48a');
    const base = w === 'frost' ? ['#b9ddb0', '#d4ecd0', '#a4cf9f'] : ['#8fcf69', '#a3dc7a', '#7dbf5a']; g.r(0, 44, W, H - 44, base[0]);
    for (let y = 44; y < H; y += 4) for (let x = 0; x < W; x += 4) { const h = hash(x, y); if (h < .07) g.p(base[1], x, y, x + 1, y - 1, x + 2, y); else if (h < .13) g.p(base[2], x, y, x + 1, y + 1, x + 2, y); else if (h > .985) g.p(['#fff', '#ffd24a', '#ffb1c0'][x % 3], x, y, x + 2, y, x + 1, y - 1, x + 1, y + 1).p('#ffb02e', x + 1, y); }
    // 길
    for (let y = 54; y < 66; y++) g.r(ox + 36 + (y % 5 === 0 ? 1 : 0), y, 11, 1, '#e6c58f'); g.r(ox + 2, 60, 172, 5, '#e6c58f'); for (let x = ox + 4; x < ox + 172; x += 9) g.r(x, 61 + (x % 3), 2, 1, '#cfa871');
    // 양옆 나무
    for (let i = 0; ox - 26 - i * 28 > -34; i++) for (let j = 0; j < 4; j++) { const y = 20 + j * 32 + (i % 2) * 12; g.s(hash(i, j) > .3 ? 'tree' : 'bush', ox - 34 - i * 28, y); g.s(hash(i + 9, j) > .3 ? 'tree' : 'bush', ox + 178 + i * 28, y); }
    g.s('tree', ox + 62, 18).s('tree', ox + 98, 22).s('bighouse', ox + 2, 5).s('bigbarn', ox + 124, 10); if (!S.up.oven) g.s('bush', ox + 82, 44);
    if (S.up.oven) g.s('oven', ox + 62, 44); if (S.up.loom) g.s('loom', ox + 80, 44); if (S.up.bench) g.s('bench', ox + 98, 44); if (S.up.store) g.s('store', ox + 112, 44);
    // 밭 터
    for (let i = 0; i < 12; i++) if (i >= S.plots.length) { const r = this.rect(i); g.p('#a5724c', r.x + 2, r.y + 2, r.x + 25, r.y + 2, r.x + 2, r.y + 25, r.x + 25, r.y + 25); g.p(base[2], r.x + 9, r.y + 13, r.x + 10, r.y + 12, r.x + 17, r.y + 17, r.x + 18, r.y + 16); }
    if (S.up.canal) g.r(ox, 66, 3, 84, '#4aa5ea').r(ox, 150, 116, 3, '#4aa5ea').r(ox + 1, 70, 1, 9, '#c3e8ff').r(ox + 1, 104, 1, 12, '#c3e8ff').r(ox + 20, 151, 14, 1, '#c3e8ff').r(ox + 70, 151, 9, 1, '#c3e8ff');
    // 울타리
    const X = ox + 122, Y = 68, FW = 52, FH = 84; g.r(X + 2, Y + 4, FW - 4, FH - 6, base[1]);
    const rail = y => { g.r(X, y + 2, FW, 2, '#c08a5a').r(X, y + 4, FW, 1, '#8f5f40'); for (let x = X; x <= X + FW - 3; x += 12) g.r(x, y - 1, 3, 8, '#e2b483').r(x + 2, y - 1, 1, 8, '#a5724c'); };
    for (let y = Y; y < Y + FH; y += 8) g.r(X, y, 2, 6, '#e2b483').r(X + FW - 2, y, 2, 6, '#e2b483'); rail(Y); this.rail = () => { const c = this.c; c.fillStyle = '#c08a5a'; c.fillRect(X, Y + FH - 4, FW, 2); c.fillStyle = '#8f5f40'; c.fillRect(X, Y + FH - 2, FW, 1); for (let x = X; x <= X + FW - 3; x += 12) { c.fillStyle = '#e2b483'; c.fillRect(x, Y + FH - 7, 3, 8); c.fillStyle = '#a5724c'; c.fillRect(x + 2, Y + FH - 7, 1, 8); } };
    g.r(X + 6, Y + 66, 14, 5, '#8f5f40').r(X + 7, Y + 66, 12, 3, '#ffd24a').s('sign', ox + 108, 50);
  }
  draw(S, t, opt = {}) {
    const { c, W, ox } = this, w = S.wx[S.day] || 'sun', f = calm.matches ? 0 : t; this.back(S); c.imageSmoothingEnabled = false; c.drawImage(this.b, 0, 0);
    if (w !== 'heat') for (let i = 0; i < Math.ceil(W / 90); i++) { c.globalAlpha = .9; c.drawImage(A.cloud, Math.floor((i * 90 + 58 + f * 2) % (W + 40)) - 36, 1 + i % 3 * 5); } c.globalAlpha = 1;
    c.fillStyle = '#ffffffaa'; for (let i = 0; i < 3; i++) { const u = (f * .5 + i / 3) % 1; c.fillRect(ox + 46 + Math.round(Math.sin(u * 5) * 2), Math.round(5 - u * 7), 3, 2); }
    S.plots.forEach((p, i) => {
      const { x, y } = this.rect(i), wet = p.w > 0, m = wet ? '#8a5638' : '#c08a5e', d = wet ? '#6f4230' : '#a5724c', l = wet ? '#9b6644' : '#d3a072';
      c.fillStyle = d; c.fillRect(x + 1, y + 1, 26, 26); c.fillStyle = m; c.fillRect(x + 2, y + 1, 24, 25); for (let r = 0; r < 4; r++) { c.fillStyle = d; c.fillRect(x + 2, y + 5 + r * 6, 24, 1); c.fillStyle = l; c.fillRect(x + 2, y + 2 + r * 6, 24, 1); }
      if (!p.c) return; const C = Game.CROPS[p.c], q = p.g / C.nights, st = p.g >= C.nights ? 3 : p.g === 0 ? 0 : q < .5 ? 1 : 2; const hop = st === 3 ? Math.round(Math.abs(Math.sin(f * 2.4 + i)) * 1.6) : 0;
      c.drawImage(A[p.c + st], x + 2, y + 1 - hop); if (p.cov) c.drawImage(A.cover, x, y);
      if (st === 3 && Math.floor(f * 3 + i * 1.7) % 5 === 0) { c.fillStyle = '#fff'; c.fillRect(x + 21, y + 3, 1, 5); c.fillRect(x + 19, y + 5, 5, 1); }
    });
    const dt = Math.min(.2, f - (this.last || f)); this.last = f;
    const L = S.an.map((a, i) => {
      const o = this.walk[a.k] || (this.walk[a.k] = { x: 8 + i * 9 % 24, y: 14 + i * 14, tx: 14, ty: 20 + i * 14, w: i, d: 1 });
      if (dt > 0) { const dx = o.tx - o.x, dy = o.ty - o.y, n = Math.hypot(dx, dy); if (n < 1) { o.go = 0; if ((o.w -= dt) < 0) { o.tx = 2 + Math.random() * 25; o.ty = 6 + Math.random() * 52; o.w = 1 + Math.random() * 4; } } else { o.go = 1; const v = Math.min(n, dt * 9); o.x += dx / n * v; o.y += dy / n * v; if (Math.abs(dx) > 1) o.d = dx > 0 ? 1 : -1; } } return { a, o };
    }).sort((p, q) => p.o.y - q.o.y);
    for (const { a, o } of L) {
      const x = Math.round(ox + 122 + o.x), y = Math.round(66 + o.y); c.fillStyle = '#4b2d3a33'; c.fillRect(x + 5, y + 18, 13, 2); const n = a.k + (o.go ? Math.floor(f * 5) % 2 : 0);
      c.save(); if (o.d < 0) { c.translate(x + 24, y); c.scale(-1, 1); c.drawImage(A[n], 0, 0); } else c.drawImage(A[n], x, y); c.restore();
      if (a.m <= 1) c.drawImage(A.sweat, x + 4, y - 12); else if (a.m === 3) { c.fillStyle = '#ef4d68'; c.fillRect(x + 9, y - 3, 2, 1); c.fillRect(x + 12, y - 3, 2, 1); c.fillRect(x + 9, y - 2, 5, 1); c.fillRect(x + 10, y - 1, 3, 1); c.fillRect(x + 11, y, 1, 1); }
    }
    this.rail();
    const M = this.me; if (M.w > 0 && (M.w -= dt) <= 0) { M.tx = 56; M.ty = 40; } if (calm.matches) { M.x = M.tx; M.y = M.ty; } const mx = M.tx - M.x, my = M.ty - M.y, mn = Math.hypot(mx, my), go = mn > 1; if (go) { const v = Math.min(mn, dt * 130); M.x += mx / mn * v; M.y += my / mn * v; }
    c.fillStyle = '#4b2d3a33'; c.fillRect(Math.round(ox + M.x) + 4, Math.round(M.y) + 22, 10, 2); c.drawImage(A['me' + (Math.floor(f * (go ? 9 : 1.5)) % 2)], Math.round(ox + M.x), Math.round(M.y));
    for (const e of this.fx) { e.t += dt; c.globalAlpha = Math.max(0, 1 - e.t * 1.1); c.drawImage(A[e.n], e.x, Math.round(e.y - e.t * 22)); } c.globalAlpha = 1; this.fx = this.fx.filter(e => e.t < .9);
    if (w === 'rain' || w === 'storm') { c.fillStyle = w === 'rain' ? '#d9efffbb' : '#e6e9ffcc'; for (let i = 0; i < W / 3; i++) { const y = (hash(i, 3) * H + f * 170) % H, x = (hash(i, 7) * W - y * .15 + W) % W; c.fillRect(Math.floor(x), Math.floor(y), 1, 4); } }
    if (w === 'storm') { c.fillStyle = '#2f2a5a40'; c.fillRect(0, 0, W, H); } if (w === 'heat') { c.fillStyle = '#ff9d3c1f'; c.fillRect(0, 0, W, H); }
    if (w === 'frost') { c.fillStyle = '#ffffffdd'; for (let i = 0; i < W / 5; i++) c.fillRect(Math.floor((hash(i, 5) * W + Math.sin(f + i) * 3 + W) % W), Math.floor((hash(i, 2) * H + f * 14) % H), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
  }
}
window.Scene = Scene; window.PLOT = T;
})();
