// 농장 풍경. 작은 캔버스에 그리고 정수배로 키운다. 화면 좌표를 밭, 나무, 동물로 바꿔 주기도 한다.
(function () {
'use strict';
const { A } = Pix, T = 28, H = 218, COLS = 6, FY = 60, PY = 176;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hash = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263 | 0, 1274126177); h ^= h >>> 13; return (Math.imul(h, 1103515245) >>> 8) % 1000 / 1000; };
class Scene {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.walk = {}; this.me = { x: 44, y: 34, tx: 44, ty: 34, w: 0 }; this.fx = []; this.W = 0; this.shake = {}; }
  size(css, maxH, fitH) {
    const d = window.devicePixelRatio || 1, cw = Math.max(320, Math.floor(css * d)); this.k = Math.max(1, Math.min(Math.floor(cw / 176), Math.max(fitH ? Math.ceil(1.6 * d) : Math.floor(Math.min(cw, 352 * d) / 176), Math.floor(maxH * d / H))));
    const W = Math.ceil(cw / this.k); if (W !== this.W) { this.W = W; this.cv.width = W; this.cv.height = H; this.bg = null; }
    this.cv.style.width = W * this.k / d + 'px'; this.cv.style.height = H * this.k / d + 'px'; this.s = this.k / d; this.ox = Math.floor((W - 176) / 2);
  }
  rect(i) { return { x: this.ox + 4 + i % COLS * T, y: FY + Math.floor(i / COLS) * T }; }
  hit(px, py, S) {
    const x = px / this.s - this.ox, y = py / this.s, c = Math.floor((x - 4) / T), r = Math.floor((y - FY) / T);
    if (y >= FY && r < 4 && c >= 0 && c < COLS) return { k: 'plot', i: r * COLS + c };
    if (y >= 14 && y < FY - 2 && x >= 62 && x < 122) return { k: 'tree', i: Math.min(2, Math.floor((x - 62) / 20)) };
    if (y >= PY - 10) { let best = null, bd = 16; for (const a of S.an) { const o = this.walk[a.id]; if (!o) continue; const d = Math.hypot(x - o.x - 12, (y - PY - o.y - 8) * .9); if (d < bd) { bd = d; best = a.id; } } if (best != null) return { k: 'animal', i: best }; }
    return null;
  }
  go(i) { const r = this.rect(i); this.me.tx = r.x + 5 - this.ox; this.me.ty = r.y - 13; this.me.w = 1.6; }
  pop(x, y, n, t) { this.fx.push({ x, y, n, t: 0, s: t }); if (this.fx.length > 24) this.fx.shift(); }
  popAt(h, n) { if (h.k === 'plot') { const r = this.rect(h.i); this.pop(r.x + 6, r.y, n); } else if (h.k === 'tree') this.pop(this.ox + 64 + h.i * 20, 18, n); else { const o = this.walk[h.i]; if (o) this.pop(this.ox + o.x + 4, PY + o.y - 12, n); } }
  back(S) {
    const w = S.wx, s = Game.season(S), id = [this.W, w, s, Object.keys(S.fix).join(), S.deco || ''].join(); if (this.bg === id) return; this.bg = id; const g = Pix.pen(this.W, H), { W, ox } = this; this.b = g.cv;
    const sky = { sun: ['#8fd8f7', '#c9f0fb'], rain: ['#9db7cf', '#c6d5e0'], heat: ['#ffc27a', '#ffe6a8'], storm: ['#6d739b', '#9a9fc0'], snow: ['#b9cfe6', '#e6f0fa'] }[w];
    const L = [['#8fcf69', '#a3dc7a', '#7dbf5a', '#a9dbb0', '#7fc48a'], ['#7fc957', '#98da6b', '#6cb648', '#9ad69a', '#6dba72'], ['#c9b45a', '#dccb72', '#b69c48', '#e3b27a', '#cf8f58'], ['#dfe9f2', '#f2f7fc', '#c9d8e6', '#d3e2ef', '#b7cde0']][s];
    g.r(0, 0, W, 40, sky[0]).r(0, 14, W, 30, sky[1]); for (let x = 0; x < W; x += 2) g.r(x, 13, 1, 1, sky[1]).r(x + 1, 14, 1, 1, sky[0]);
    for (let i = -1; i < W / 44 + 1; i++) g.e(i * 44 + 20, 46, 34, 20, L[3]); for (let i = -1; i < W / 34 + 1; i++) g.e(i * 34 + 6, 48, 24, 14, L[4]); g.r(0, 42, W, H - 42, L[0]);
    for (let y = 42; y < H; y += 4) for (let x = 0; x < W; x += 4) { const h = hash(x, y); if (h < .07) g.p(L[1], x, y, x + 1, y - 1, x + 2, y); else if (h < .13) g.p(L[2], x, y, x + 1, y + 1, x + 2, y); else if (h > .985 && s < 2) g.p(['#fff', '#ffd24a', '#ffb1c0'][x % 3], x, y, x + 2, y, x + 1, y - 1, x + 1, y + 1).p('#ffb02e', x + 1, y); else if (h > .975 && s === 2) g.p('#d8662a', x, y, x + 1, y); }
    g.r(ox + 2, 54, 172, 4, s === 3 ? '#cfc2b0' : '#e6c58f');
    for (let i = 0; ox - 26 - i * 28 > -34; i++) for (let j = 0; j < 5; j++) { const y = 18 + j * 38 + (i % 2) * 14; this.leafy(g, hash(i, j) > .3 ? 'tree' : 'bush', ox - 34 - i * 28, y, s); this.leafy(g, hash(i + 9, j) > .3 ? 'tree' : 'bush', ox + 180 + i * 28, y, s); }
    const h = Pix.pen(this.W, 60); this.front = h.cv; // 구름보다 앞에 놓이는 집과 헛간
    h.s('bighouse', ox + 2, 3); h.s('bigbarn', ox + 124, 8);
    if (!S.fix.house) { h.r(ox + 14, 14, 9, 5, '#a5724c').r(ox + 13, 13, 11, 1, '#4b2d3a').r(ox + 38, 18, 7, 4, '#4b2d3a').l(ox + 36, 21, ox + 46, 17, '#c08a5a', 2).l(ox + 14, 34, ox + 24, 42, '#c08a5a', 2).l(ox + 24, 34, ox + 14, 42, '#a5724c', 2).p(L[2], ox + 8, 50, ox + 9, 47, ox + 10, 50, ox + 30, 51, ox + 31, 48); }
    if (!S.fix.barn1) { h.r(ox + 134, 18, 7, 4, '#4b2d3a').l(ox + 132, 21, ox + 142, 17, '#c08a5a', 2).r(ox + 160, 32, 6, 7, '#4b2d3a').l(ox + 158, 37, ox + 168, 33, '#c08a5a', 2); }
    if (s === 3) { for (let x = 0; x < 34; x += 3) h.r(ox + 12 + x, 8 + (x % 2), 3, 2, '#fff'); for (let x = 0; x < 28; x += 3) h.r(ox + 136 + x, 12 + (x % 2), 3, 2, '#fff'); }
    // 마을 부탁을 들어주고 받은 장식
    const D = S.deco || [];
    if (D.includes('꽃길')) for (let x = 4; x < 172; x += 7) { const q = ['#ef5d7a', '#ffd24a', '#fff', '#b58ae0'][x % 4]; g.r(ox + x, 52, 1, 3, '#4f8a35').r(ox + x - 1, 50, 3, 3, q).p('#ffb02e', ox + x, 51); }
    if (D.includes('작은 연못')) g.e(ox + 146, PY + 24, 17, 8, '#7f899a').e(ox + 146, PY + 24, 15, 6, '#7cc4ea').e(ox + 142, PY + 22, 6, 1, '#c9ecfb').e(ox + 152, PY + 26, 2, 1, '#5fae4c');
    if (D.includes('깃발 장식')) for (let i = 0; i < 9; i++) { const x = ox + 50 + i * 9, y = 14 + Math.round(Math.sin(i / 8 * Math.PI) * 5); h.r(x, y, 9, 1, '#4b2d3a').r(x + 2, y + 1, 5, 2, ['#ef5d7a', '#ffd24a', '#5d8fe0'][i % 3]).r(x + 3, y + 3, 3, 2, ['#ef5d7a', '#ffd24a', '#5d8fe0'][i % 3]); }
    if (D.includes('등불')) for (const x of [54, 118]) h.r(ox + x, 38, 2, 16, '#4b2d3a').r(ox + x - 2, 33, 6, 6, '#4b2d3a').r(ox + x - 1, 34, 4, 4, '#ffe08a');
    if (D.includes('바람개비')) h.r(ox + 146, 0, 1, 10, '#4b2d3a').r(ox + 142, 1, 4, 3, '#ef5d7a').r(ox + 147, 2, 4, 3, '#ffd24a').r(ox + 144, 4, 3, 4, '#5d8fe0');
    if (ox > 34) { const put = (n, x, y) => { g.c.imageSmoothingEnabled = false; g.c.drawImage(A[n], x, y, 32, 32); }; if (S.fix.well) put('well', ox - 34, 60); if (S.fix.stall) put('stall', ox - 34, 100); if (S.fix.green) put('green', ox + 178, 70); }
    const X = ox + 2, FW = 172; g.r(X, PY, FW, H - PY - 2, L[1]); g.r(X, PY + 1, FW, 2, '#c08a5a'); for (let x = X; x < X + FW; x += 13) g.r(x, PY - 2, 3, 7, '#e2b483').r(x + 2, PY - 2, 1, 7, '#a5724c'); g.r(ox + 156, H - 14, 14, 5, '#8f5f40').r(ox + 157, H - 14, 12, 3, '#ffd24a');
  }
  leafy(g, n, x, y, s) {
    const key = n + s; if (s > 1 && !A[key]) { const p = Pix.pen(A[n].width, A[n].height); p.c.drawImage(A[n], 0, 0); const d = p.c.getImageData(0, 0, p.w, p.h), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] && a[i + 1] > a[i]) { const v = a[i + 1]; if (s === 2) { a[i] = Math.min(255, v * 1.25); a[i + 1] = v * .72; a[i + 2] *= .6; } else { a[i] = Math.min(255, v + 45); a[i + 1] = Math.min(255, v + 55); a[i + 2] = Math.min(255, v + 70); } } p.c.putImageData(d, 0, 0); A[key] = p.cv; }
    g.c.drawImage(A[s > 1 ? key : n], x, y);
  }
  draw(S, t) {
    const { c, W, ox } = this, w = S.wx, f = t, s = Game.season(S); this.back(S); c.imageSmoothingEnabled = false; c.drawImage(this.b, 0, 0); const dt = Math.min(.2, f - (this.last || f)); this.last = f;
    if (w !== 'heat') { c.globalAlpha = .9; for (let i = 0; i < Math.ceil(W / 90); i++) c.drawImage(A.cloud, Math.floor((i * 90 + 58 + (calm.matches ? 0 : f * 2)) % (W + 40)) - 36, 1 + i % 3 * 5); c.globalAlpha = 1; }
    c.drawImage(this.front, 0, 0);
    if (S.fix.house) { c.fillStyle = '#ffffffaa'; for (let i = 0; i < 3; i++) { const u = (f * .5 + i / 3) % 1; c.fillRect(ox + 46 + Math.round(Math.sin(u * 5) * 2), Math.round(4 - u * 7), 3, 2); } }
    S.trees.forEach((tr, i) => { const x = ox + 58 + i * 20, sh = this.shake['t' + i] > f ? Math.round(Math.sin(f * 50)) : 0; if (tr.hp <= 0) c.drawImage(A.stub, x, 20); else { if (s > 1 && !A['tree' + s]) this.leafy(Pix.pen(30, 36), 'tree', 0, 0, s); c.drawImage(A[s > 1 ? 'tree' + s : 'tree'], x + sh, 20 + (i % 2) * 2 - 2); } });
    S.plots.forEach((p, i) => {
      const { x, y } = this.rect(i), sh = this.shake['p' + i] > f ? Math.round(Math.sin(f * 50)) : 0; if (p.ob) { c.drawImage(A[p.ob], x + 2 + sh, y + 2); return; }
      const wet = p.w > 0, snow = s === 3 && !S.fix.green, m = wet ? '#8a5638' : snow ? '#c9a98d' : '#c08a5e', d = wet ? '#6f4230' : '#a5724c', l = wet ? '#9b6644' : snow ? '#eadccf' : '#d3a072';
      c.fillStyle = d; c.fillRect(x + 1, y + 1, 26, 26); c.fillStyle = m; c.fillRect(x + 2, y + 1, 24, 25); for (let r = 0; r < 4; r++) { c.fillStyle = d; c.fillRect(x + 2, y + 5 + r * 6, 24, 1); c.fillStyle = l; c.fillRect(x + 2, y + 2 + r * 6, 24, 1); }
      if (p.c) {
        const C = Game.CROPS[p.c], q = Math.min(1, p.g / C.t), st = q >= 1 ? 3 : q < .12 ? 0 : q < .45 ? 1 : 2, hop = st === 3 && !calm.matches ? Math.round(Math.abs(Math.sin(f * 2.4 + i)) * 1.6) : 0; c.drawImage(A[p.c + st], x + 2 + sh, y + 1 - hop);
        if (st < 3) { c.fillStyle = '#4b2d3a'; c.fillRect(x + 4, y + 24, 20, 3); c.fillStyle = wet ? '#94d865' : '#c9b8a8'; c.fillRect(x + 5, y + 25, Math.max(1, Math.round(q * 18)), 1); if (!wet) { const b = Math.floor(f * 2 + i) % 2; c.drawImage(A.drop, x + 12, y + 3 - b); }
          // 무엇을 심었는지 알 수 있게 다 자랄 때까지 작물 그림표를 붙여 둔다
          c.fillStyle = '#4b2d3a'; c.fillRect(x + 1, y + 1, 13, 13); c.fillStyle = '#fff8ea'; c.fillRect(x + 2, y + 2, 11, 11); c.drawImage(A[p.c], x + 2, y + 2, 11, 11); }
        else if (Math.floor(f * 3 + i * 1.7) % 5 === 0) { c.fillStyle = '#fff'; c.fillRect(x + 21, y + 3, 1, 5); c.fillRect(x + 19, y + 5, 5, 1); }
      }
      if (p.weed) c.drawImage(A.weeds, x + 2, y + 2);
    });
    if (S.crow) { const r = this.rect(S.crow.i); c.drawImage(A.crow, r.x + 5, r.y - 3 + (Math.floor(f * 4) % 2) * 2); c.fillStyle = '#ef4d68'; c.fillRect(r.x + 24, r.y, 2, 5); c.fillRect(r.x + 24, r.y + 6, 2, 2); }
    if (this.sel) { const q = this.sel, r = q.k === 'plot' ? this.rect(q.i) : { x: ox + 62 + q.i * 20, y: 20 }, w = q.k === 'plot' ? 27 : 20, h = q.k === 'plot' ? 27 : 35; c.lineWidth = 1; c.strokeStyle = '#4b2d3a'; c.strokeRect(r.x - .5, r.y - .5, w + 2, h + 2); c.strokeStyle = '#fff'; c.strokeRect(r.x + .5, r.y + .5, w, h); }
    const L = S.an.map((a, i) => {
      const o = this.walk[a.id] || (this.walk[a.id] = { x: 6 + i * 31 % 130, y: 2 + i * 7 % 16, tx: 20 + i * 31 % 120, ty: 8, w: i, d: 1 });
      if (a.k === 'bee') { o.x = o.x0 ??= 4 + S.an.filter(z => z.k === 'bee').indexOf(a) * 24; o.y = 0; } else if (dt > 0 && !calm.matches) { const dx = o.tx - o.x, dy = o.ty - o.y, n = Math.hypot(dx, dy); if (n < 1) { o.go = 0; if ((o.w -= dt) < 0) { o.tx = 4 + Math.random() * 140; o.ty = 2 + Math.random() * 18; o.w = 1 + Math.random() * 4; } } else { o.go = 1; const v = Math.min(n, dt * 10); o.x += dx / n * v; o.y += dy / n * v; if (Math.abs(dx) > 1) o.d = dx > 0 ? 1 : -1; } } return { a, o };
    }).sort((p, q) => p.o.y - q.o.y);
    for (const { a, o } of L) {
      const x = Math.round(ox + o.x), y = Math.round(PY + o.y); c.fillStyle = '#4b2d3a33'; c.fillRect(x + 5, y + 18, 13, 2); const n = a.k + (a.k === 'bee' ? Math.floor(f * 6) % 2 : o.go ? Math.floor(f * 5) % 2 : 0); c.save(); if (o.d < 0 && a.k !== 'bee') { c.translate(x + 24, y); c.scale(-1, 1); c.drawImage(A[n], 0, 0); } else c.drawImage(A[n], x, y); c.restore();
      if (a.full || a.cry) { const b = Math.floor(f * 2) % 2; c.fillStyle = '#4b2d3a'; c.fillRect(x + 2, y - 16 - b, 20, 18); c.fillStyle = a.full ? '#fff' : '#ffd9df'; c.fillRect(x + 3, y - 15 - b, 18, 16); c.drawImage(A[a.full ? Game.ANIMALS[a.k].g : 'feed'], x + 4, y - 15 - b); }
    }
    c.fillStyle = '#c08a5a'; c.fillRect(ox + 2, H - 5, 172, 2); for (let x = ox + 2; x < ox + 174; x += 13) { c.fillStyle = '#e2b483'; c.fillRect(x, H - 8, 3, 7); c.fillStyle = '#a5724c'; c.fillRect(x + 2, H - 8, 1, 7); }
    const M = this.me; if (M.w > 0 && (M.w -= dt) <= 0) { M.tx = 44; M.ty = 34; } if (calm.matches) { M.x = M.tx; M.y = M.ty; } const mx = M.tx - M.x, my = M.ty - M.y, mn = Math.hypot(mx, my), go = mn > 1; if (go) { const v = Math.min(mn, dt * 170); M.x += mx / mn * v; M.y += my / mn * v; }
    c.fillStyle = '#4b2d3a33'; c.fillRect(Math.round(ox + M.x) + 4, Math.round(M.y) + 22, 10, 2); c.drawImage(A['me' + (Math.floor(f * (go ? 9 : 1.5)) % 2)], Math.round(ox + M.x), Math.round(M.y));
    for (const e of this.fx) { e.t += dt; c.globalAlpha = Math.max(0, 1 - e.t * 1.1); c.drawImage(A[e.n], e.x, Math.round(e.y - e.t * 22)); } c.globalAlpha = 1; this.fx = this.fx.filter(e => e.t < .9);
    if (w === 'rain' || w === 'storm') { c.fillStyle = w === 'rain' ? '#d9efffbb' : '#e6e9ffcc'; for (let i = 0; i < W / 3; i++) { const y = (hash(i, 3) * H + (calm.matches ? 0 : f * 170)) % H, x = (hash(i, 7) * W - y * .15 + W) % W; c.fillRect(Math.floor(x), Math.floor(y), 1, 4); } }
    if (w === 'snow') { c.fillStyle = '#ffffffee'; for (let i = 0; i < W / 4; i++) c.fillRect(Math.floor((hash(i, 5) * W + Math.sin(f + i) * 3 + W) % W), Math.floor((hash(i, 2) * H + (calm.matches ? 0 : f * 14)) % H), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    // 하루의 빛: 아침, 낮, 노을, 밤
    const k = S.clock || 0, tint = k < .06 ? ['255,190,120', .2 * (1 - k / .06)] : k > .88 ? ['34,28,84', Math.min(.4, (k - .88) / .08 * .4)] : k > .72 ? ['255,140,70', (k - .72) / .16 * .22] : null;
    if (tint) { c.fillStyle = `rgba(${tint[0]},${tint[1].toFixed(3)})`; c.fillRect(0, 0, W, H); if (k > .9) { c.fillStyle = '#ffe08a'; c.fillRect(ox + 14, 34, 4, 3); c.fillRect(ox + 20, 34, 4, 3); } }
    if (w === 'storm') { c.fillStyle = '#2f2a5a33'; c.fillRect(0, 0, W, H); } if (w === 'heat') { c.fillStyle = '#ff9d3c1f'; c.fillRect(0, 0, W, H); }
  }
}
window.Scene = Scene;
})();
