// 손으로 하는 여섯 가지 일. play(종류, 난이도 1~4, 물건 그림, 끝나면 부를 함수)
(function () {
'use strict';
const { A } = Pix, W = 176, H = 110, INK = '#4b2d3a', clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const HELP = {
  spin: ['맷돌을 둥글게 돌리세요', '눈금이 초록 칸에 머물게 고른 속도로. 키보드는 스페이스를 눌렀다 뗐다 해요'],
  heat: ['불을 지피세요', '누르고 있으면 뜨거워지고 떼면 식어요. 초록 칸을 따라가세요'],
  press: ['꾹 눌렀다 떼세요', '막대가 초록 칸에 왔을 때 손을 떼요. 네 번'],
  beat: ['박자에 맞춰 젓세요', '방울이 고리에 겹칠 때 눌러요. 여덟 번'],
  chop: ['금에 맞춰 자르세요', '칼날이 금 위를 지날 때 눌러요. 다섯 번'],
  weave: ['순서대로 엮으세요', '화살표를 왼쪽부터 차례로 눌러요. 천천히 해도 괜찮아요'],
};
class Mini {
  constructor(cv, kind, lv, item, done, snd, slow) {
    this.rate = slow && kind !== 'spin' ? .65 : 1;
    Object.assign(this, { cv, kind, lv, item, done, snd, t: 0, on: false, over: false, hold: false, marks: [], sc: [], msg: '' }); cv.width = W; cv.height = H; this.c = cv.getContext('2d'); this.ac = new AbortController(); const o = { signal: this.ac.signal };
    for (const k of ['touchstart', 'touchmove', 'touchend']) cv.addEventListener(k, e => e.preventDefault(), { signal: this.ac.signal, passive: false });
    cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 된다 */ } this.down(this.at(e)); }, o); cv.addEventListener('pointermove', e => this.move(this.at(e)), o); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => this.up(), o);
    addEventListener('keydown', e => { if (this.over) return; const a = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2 }[e.key]; if (kind === 'weave' && a != null) { e.preventDefault(); if (!e.repeat) this.key(a); } else if (e.key === ' ' && kind !== 'weave') { e.preventDefault(); if (!e.repeat) this.down(null); } }, o); addEventListener('keyup', e => { if (e.key === ' ' && kind !== 'weave') { e.preventDefault(); this.up(); } }, o);
    addEventListener('blur', () => this.up(), o);
    this['init_' + kind](); this.last = performance.now(); const loop = n => { if (this.dead) return; const dt = Math.min(.05, (n - this.last) / 1000) * this.rate; this.last = n; if (!this.over) { if (this.on) this.t += dt; this['step_' + kind](dt); } this.draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  at(e) { const r = this.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  down(p) { if (this.over) return; this.hold = true; const first = !this.on; this.on = true; if (this['down_' + this.kind]) this['down_' + this.kind](p, first); }
  up() { if (!this.hold) return; this.hold = false; if (!this.over && this['up_' + this.kind]) this['up_' + this.kind](); }
  move(p) { if (!this.over && this['move_' + this.kind]) this['move_' + this.kind](p); }
  key(a) { this.on = true; this.press_weave(a); }
  kill() { this.dead = true; this.ac.abort(); }
  end(s) { if (this.over) return; this.over = true; this.score = Math.round(clamp(s, 0, 100)); setTimeout(() => { if (!this.dead) this.done(this.score); }, 420); }
  hit(s) { this.sc.push(s); this.msg = s >= 85 ? '완벽해요!' : s >= 55 ? '좋아요' : s > 20 ? '아쉬워요' : '빗나갔어요'; this.msgT = .7; this.snd(s >= 85 ? 'coin' : s >= 40 ? 'grow' : 'bad'); }
  avg() { return this.sc.reduce((a, b) => a + b, 0) / this.sc.length; }
  // --- 돌리기
  init_spin() { this.a = 0; this.v = 0; this.good = 0; this.turn = 0; this.lo = 1.7; this.hi = 7.6 - this.lv * .3; this.pa = null; }
  ang(p) { return Math.atan2((p.y - 58) * 1.5, p.x - 88); }
  down_spin(p) { this.pa = p ? this.ang(p) : null; this.drag = !!p; this.da = 0; }
  up_spin() { this.drag = false; }
  move_spin(p) { if (!this.hold || !this.drag) return; const a = this.ang(p); let d = a - this.pa; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; this.pa = a; this.da += d; }
  step_spin(dt) { if (!this.on) return; if (this.drag) { const v = Math.abs(this.da) / Math.max(dt, .008); this.v += (Math.min(16, v) - this.v) * Math.min(1, dt * 5); this.da = 0; } else this.v = clamp(this.v + (this.hold ? 6 : -4.5) * dt, 0, 14); this.a += this.v * dt; if (this.v >= this.lo && this.v <= this.hi) this.good += dt; else if (this.v > this.lo - .8 && this.v < this.hi + .8) this.good += dt * .5; if (this.t > 7) this.end(this.good / 5.4 * 100); }
  draw_spin(c) {
    const e = (x, y, rx, ry, f) => { c.fillStyle = f; for (let j = -ry; j <= ry; j++) { const w = Math.floor(rx * Math.sqrt(1 - (j / ry) ** 2)); c.fillRect(x - w, y + j, w * 2, 1); } }; e(88, 74, 52, 24, INK); e(88, 73, 50, 22, '#7f899a'); e(88, 68, 46, 21, INK); e(88, 60, 45, 21, INK); e(88, 64, 44, 20, '#9aa5b5'); e(88, 58, 44, 20, '#c3ccd8');
    for (let i = 0; i < 6; i++) { const a = this.a + i * Math.PI / 3; c.fillStyle = '#9aa5b5'; for (let r = 12; r < 40; r += 2) c.fillRect(Math.round(88 + Math.cos(a) * r), Math.round(58 + Math.sin(a) * r * .45), 2, 1); } e(88, 58, 7, 4, '#5a6475'); const hx = Math.round(88 + Math.cos(this.a) * 34), hy = Math.round(58 + Math.sin(this.a) * 15); c.fillStyle = INK; c.fillRect(hx - 3, hy - 17, 7, 19); c.fillStyle = '#c08a5a'; c.fillRect(hx - 2, hy - 16, 5, 17); c.fillStyle = '#ffd24a'; for (let i = 0; i < 9; i++) if (this.v > 1) c.fillRect(Math.round(88 + Math.cos(i * 2.1 + this.a) * 50), Math.round(76 + Math.sin(i * 2.1 + this.a) * 22), 2, 2); this.gauge(c, this.v / 11, this.lo / 11, this.hi / 11, this.t / 7);
  }
  // --- 불 조절
  init_heat() { this.v = .2; this.dv = 0; this.good = 0; this.zw = .36 - this.lv * .025; }
  zone() { return .55 + Math.sin(this.t * (.5 + this.lv * .08) + .4) * .2; }
  step_heat(dt) { if (!this.on) return; this.dv += (this.hold ? 1.15 : -1.05) * dt; this.dv *= Math.pow(.18, dt); this.v = clamp(this.v + this.dv * dt, 0, 1); if (this.v === 0 || this.v === 1) this.dv = 0; const z = this.zone(); if (Math.abs(this.v - z) <= this.zw / 2 + .01) this.good += dt; if (this.t > 8) this.end((this.good - .2) / 6.2 * 100); }
  draw_heat(c) {
    c.fillStyle = INK; c.fillRect(50, 14, 76, 70); c.fillStyle = '#c96f52'; c.fillRect(52, 16, 72, 66); c.fillStyle = '#a9563f'; for (let y = 16; y < 76; y += 8) for (let x = 52 + (y / 8 % 2) * 6; x < 122; x += 12) c.fillRect(x, y, 1, 7), c.fillRect(52, y + 7, 72, 1); c.fillStyle = INK; c.fillRect(62, 30, 52, 52); c.fillStyle = '#5a2a2a'; c.fillRect(64, 32, 48, 50);
    c.drawImage(A[this.item], 72, 34, 32, 32); const n = 3 + Math.round(this.v * 9); for (let i = 0; i < 9; i++) { const h = Math.max(2, Math.round(n + Math.sin(this.last / 90 + i * 2) * 3)); c.fillStyle = '#ff7a2e'; c.fillRect(65 + i * 5, 82 - h, 5, h); c.fillStyle = '#ffd24a'; c.fillRect(66 + i * 5, 82 - Math.round(h * .55), 3, Math.round(h * .55)); } const z = this.zone(); this.gauge(c, this.v, z - this.zw / 2, z + this.zw / 2, this.t / 8);
  }
  // --- 눌렀다 떼기
  init_press() { this.v = 0; this.next(); }
  next() { this.zc = .5 + Math.random() * .38; this.zw = .24 - this.lv * .02; this.sp = .42 + this.lv * .06; }
  down_press() { this.v = 0; this.live = true; }
  step_press(dt) { if (this.live && this.hold) { this.v += this.sp * dt; if (this.v >= 1) { this.v = 1; this.up_press(); this.hold = false; } } else if (!this.live) this.v = Math.max(0, this.v - dt * 2.4); }
  up_press() { if (!this.live) return; this.live = false; const d = Math.abs(this.v - this.zc); this.hit(d <= this.zw / 2 ? 100 - d / (this.zw / 2) * 14 : Math.max(0, 80 - (d - this.zw / 2) * 420)); if (this.sc.length >= 4) this.end(this.avg()); else this.next(); }
  draw_press(c) { const k = Math.round(this.v * 14); c.fillStyle = INK; c.fillRect(40, 78, 96, 8); c.fillStyle = '#c08a5a'; c.fillRect(42, 79, 92, 5); c.drawImage(A[this.item], 88 - 24 - Math.round(k / 2), 34 + k, 48 + k, 48 - k); c.fillStyle = INK; c.fillRect(70, 6 + k, 36, 14); c.fillStyle = '#ffdcbf'; c.fillRect(72, 8 + k, 32, 10); c.fillStyle = '#e5ae8d'; for (let i = 0; i < 3; i++) c.fillRect(80 + i * 8, 12 + k, 1, 6); this.gauge(c, this.v, this.zc - this.zw / 2, this.zc + this.zw / 2, null); this.pips(c, 4); }
  // --- 박자
  init_beat() { this.n = 8; const g = 1.2 - this.lv * .07; this.b = Array.from({ length: 8 }, (_, i) => ({ t: 1.4 + i * g, d: 0 })); this.arm = 0; }
  down_beat(p, first) { if (first) { this.t = 0; return; } this.arm = .16; const b = this.b.find(b => !b.d && Math.abs(b.t - this.t) < .3); if (!b) return; b.d = 1; const e = Math.abs(b.t - this.t); this.hit(e < .07 ? 100 : Math.max(10, 112 - e * 340)); this.chk(); }
  step_beat(dt) { this.arm = Math.max(0, this.arm - dt); if (!this.on) return; for (const b of this.b) if (!b.d && this.t - b.t > .3) { b.d = 2; this.hit(0); } this.chk(); }
  chk() { if (this.b.every(b => b.d)) this.end(this.avg()); }
  draw_beat(c) { const k = this.arm > 0 ? 12 : 0; c.fillStyle = INK; c.fillRect(20, 10 + k, 6, 44); c.fillStyle = '#a5724c'; c.fillRect(21, 11 + k, 4, 42); c.drawImage(A.churn, -1, 36, 48, 48); c.fillStyle = INK; c.fillRect(48, 46, 124, 24); c.fillStyle = '#fff3dc'; c.fillRect(50, 48, 120, 20); c.fillStyle = '#ef5d7a'; c.fillRect(60, 48, 2, 20); c.fillRect(78, 48, 2, 20); c.fillStyle = '#ffd9df'; c.fillRect(62, 48, 16, 20); for (const b of this.b) if (!b.d) { const x = Math.round(62 + (b.t - this.t) * 52); if (x < 156 && x > 48) c.drawImage(A.milk, x, 50); } c.drawImage(A[this.item], 132, 8, 32, 32); this.pips(c, 8); }
  // --- 자르기
  init_chop() { this.x = 0; this.dir = 1; this.sp = 30 + this.lv * 4; this.marks = [0, 1, 2, 3, 4].map(i => ({ x: 34 + i * 26 + Math.round((Math.random() - .5) * 10), d: 0 })); this.cut = 0; }
  down_chop(p, first) { if (first) return; if (this.cut > 0) return; this.cut = .2; const x = 20 + this.x, m = this.marks.filter(m => !m.d).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0], e = Math.abs(m.x - x); m.d = 1; m.at = Math.round(x); this.hit(e < 3 ? 100 : Math.max(0, 118 - e * 6)); if (this.marks.every(m => m.d)) this.end(this.avg()); }
  step_chop(dt) { this.cut = Math.max(0, this.cut - dt); if (!this.on || this.cut) return; this.x += this.dir * this.sp * dt; if (this.x > 136) { this.x = 136; this.dir = -1; } if (this.x < 0) { this.x = 0; this.dir = 1; } }
  draw_chop(c) { c.fillStyle = INK; c.fillRect(16, 54, 144, 30); c.fillStyle = '#a5724c'; c.fillRect(18, 56, 140, 26); c.fillStyle = '#c08a5a'; c.fillRect(18, 56, 140, 8); c.fillStyle = '#7d5237'; for (let i = 0; i < 9; i++) c.fillRect(26 + i * 15, 68 + i % 3 * 4, 8, 1); for (const m of this.marks) { if (m.d) { c.fillStyle = INK; c.fillRect(m.at, 54, 2, 30); } else { c.fillStyle = '#fff'; for (let y = 48; y < 82; y += 4) c.fillRect(m.x, y, 1, 2); c.fillStyle = '#ef4d68'; c.fillRect(m.x - 2, 44, 5, 3); } } const x = Math.round(20 + this.x), y = this.cut > 0 ? 40 : 14; c.fillStyle = INK; c.fillRect(x - 2, y - 2, 22, 26); c.fillStyle = '#dfe5ec'; c.fillRect(x, y, 4, 22); c.fillStyle = '#aeb7c4'; c.fillRect(x + 4, y, 14, 17); c.fillStyle = '#ef5d7a'; c.fillRect(x + 6, y - 9, 7, 9); this.pips(c, 5); }
  // --- 엮기
  init_weave() { this.n = 7 + this.lv; this.seq = Array.from({ length: this.n }, () => Math.floor(Math.random() * 3)); this.i = 0; this.bad = 0; }
  press_weave(a) { if (this.over) return; if (this.seq[this.i] === a) { this.i++; this.snd('tap'); if (this.i >= this.n) this.end(100 - this.bad * 10); } else { this.bad++; this.msg = '틀렸어요'; this.msgT = .5; this.snd('bad'); } }
  step_weave() { /* 시간 제한 없음 */ }
  draw_weave(c) {
    c.fillStyle = INK; c.fillRect(20, 10, 136, 48); c.fillStyle = '#c08a5a'; c.fillRect(22, 12, 132, 44); for (let x = 26; x < 150; x += 3) { c.fillStyle = x % 2 ? '#fff' : '#d9e4f8'; c.fillRect(x, 16, 1, 36); } const q = this.i / this.n; c.fillStyle = '#7aa9f2'; for (let y = 0; y < 9; y++) if (y / 9 < q) c.fillRect(26, 48 - y * 4, 124, 3); c.drawImage(A[this.item], 140, 34, 32, 32);
    const w = 15, x0 = Math.round(88 - this.n * w / 2); this.seq.forEach((a, i) => { const x = x0 + i * w, cur = i === this.i; c.fillStyle = INK; c.fillRect(x, 66 - (cur ? 2 : 0), 14, 16); c.fillStyle = i < this.i ? '#94d865' : cur ? '#ffd24a' : '#fff'; c.fillRect(x + 1, 67 - (cur ? 2 : 0), 12, 14); this.arrow(c, x + 7, 74 - (cur ? 2 : 0), a); });
  }
  arrow(c, x, y, a) { c.fillStyle = INK; for (let i = 0; i < 4; i++) if (a === 1) c.fillRect(x - i, y - 4 + i, i * 2 + 1, 1); else c.fillRect(a ? x + 4 - i : x - 4 + i, y - i, 1, i * 2 + 1); if (a === 1) c.fillRect(x - 1, y, 3, 4); else c.fillRect(a ? x - 4 : x, y - 1, 5, 3); }
  // --- 공통
  time(c, q) { c.fillStyle = INK; c.fillRect(10, 102, 156, 5); c.fillStyle = '#8fd0f5'; c.fillRect(11, 103, Math.round(154 * clamp(1 - q, 0, 1)), 3); }
  gauge(c, v, lo, hi, q) { const X = 10, w = 154, x = z => X + 1 + Math.round(clamp(z, 0, 1) * w); c.fillStyle = INK; c.fillRect(X, 90, w + 2, 10); c.fillStyle = '#fff3dc'; c.fillRect(X + 1, 91, w, 8); c.fillStyle = '#6fc04f'; c.fillRect(x(lo), 91, x(hi) - x(lo), 8); c.fillStyle = INK; c.fillRect(x(v) - 2, 87, 5, 15); c.fillStyle = '#ef4d68'; c.fillRect(x(v) - 1, 88, 3, 13); if (q != null) this.time(c, q); }
  pips(c, n) { for (let i = 0; i < n; i++) { const s = this.sc[i], x = 88 - n * 5 + i * 10; c.fillStyle = INK; c.fillRect(x, 101, 8, 7); c.fillStyle = s == null ? '#fff3dc' : s >= 85 ? '#ffd24a' : s >= 50 ? '#94d865' : '#c9b8c2'; c.fillRect(x + 1, 102, 6, 5); } }
  draw() { const c = this.c; c.imageSmoothingEnabled = false; c.fillStyle = '#ffe9c9'; c.fillRect(0, 0, W, H); c.fillStyle = '#f7d9ae'; for (let y = 0; y < H; y += 12) c.fillRect(0, y, W, 1); this['draw_' + this.kind](c); const m = document.getElementById('mmsg'); if (m) { if (this.msgT > 0) this.msgT -= .016; m.textContent = !this.on ? HELP[this.kind][1] : this.msgT > 0 ? this.msg : HELP[this.kind][0]; } }
}
window.Mini = Mini; Mini.HELP = HELP;
})();
