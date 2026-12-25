// 스물네 날의 공방: 게임 규칙. 화면과 무관하며 모든 상태는 JSON 하나(S)에 들어간다.
(function (root) {
'use strict';
const CROPS = {
  turnip: { n: '순무', seed: 3, nights: 2, y: 3, v: 3, from: 1, note: '폭풍과 서리에 끄떡없어요' },
  wheat:  { n: '밀', seed: 4, nights: 3, y: 3, v: 4, from: 1, note: '폭풍에 강해요' },
  herb:   { n: '허브', seed: 6, nights: 3, y: 2, v: 7, from: 1, dry: 1, weak: 1, note: '물이 필요 없지만 폭풍에 약해요' },
  berry:  { n: '딸기', seed: 14, nights: 4, y: 3, v: 8, from: 7, weak: 1, re: 2, times: 3, note: '세 번까지 거둬요(이틀마다). 폭풍에 약하고 서리에 죽어요' },
  pump:   { n: '호박', seed: 10, nights: 5, y: 2, v: 14, from: 7, weak: 1, note: '비싸지만 오래 걸리고 폭풍에 약해요' },
};
const ANIMALS = {
  hen:   { n: '꼬꼬', kind: '닭', cost: 30, cy: 1, out: 1, g: 'egg', tag: '겁쟁이', rule: '폭풍 치는 날 보살펴 주지 않으면 기분이 2 더 떨어져요' },
  goat:  { n: '고집이', kind: '염소', cost: 50, cy: 2, out: 2, g: 'milk', tag: '먹보', rule: '기분이 1 이하면 밤에 다 익은 작물 한 칸을 먹어 버려요' },
  sheep: { n: '몽실', kind: '양', cost: 50, cy: 3, out: 2, g: 'wool', tag: '외로움쟁이', rule: '혼자 있으면 매일 밤 기분이 떨어져요' },
  pig:   { n: '킁킁', kind: '돼지', cost: 50, cy: 1, out: 1, g: 'truffle', tag: '탐험가', rule: '아침에 빈 밭이 한 칸은 있어야 파헤칠 수 있어요' },
};
const GOODS = { egg: { n: '달걀', v: 7, by: 'hen' }, milk: { n: '우유', v: 9, by: 'goat' }, wool: { n: '양털', v: 12, by: 'sheep' }, truffle: { n: '송로', v: 16, by: 'pig' } };
const RECIPES = {
  bread:  { n: '빵', in: { wheat: 3 }, out: 2, v: 11 },
  pickle: { n: '순무절임', in: { turnip: 3 }, out: 2, v: 12 },
  tea:    { n: '허브차', in: { herb: 2 }, out: 2, v: 13 },
  jam:    { n: '딸기잼', in: { berry: 3 }, out: 2, v: 21 },
  cheese: { n: '치즈', in: { milk: 2 }, out: 1, v: 36 },
  pie:    { n: '호박파이', in: { pump: 1, egg: 1, wheat: 1 }, out: 1, v: 52, need: 'oven' },
  scarf:  { n: '목도리', in: { wool: 2 }, out: 1, v: 52, need: 'loom' },
  cake:   { n: '딸기케이크', in: { berry: 2, milk: 1, egg: 1, wheat: 1 }, out: 1, v: 90, need: 'oven' },
};
const CLIENTS = {
  dusik:  { n: '빵집 두식', pool: ['wheat', 'turnip', 'egg', 'bread', 'pie', 'cake'], m: 1, loss: 1, perk: '빵을 만들 때마다 1개 더 나와요' },
  seorin: { n: '약사 서린', pool: ['herb', 'turnip', 'truffle', 'tea', 'pickle', 'jam'], m: 1.2, loss: 2, perk: '모레 날씨까지 정확히 알려줘요' },
  haru:   { n: '꼬마 하루', pool: ['turnip', 'berry', 'egg', 'bread', 'jam', 'cheese'], m: .9, loss: 0, perk: '한 번 보살피면 모든 동물이 좋아해요' },
  manok:  { n: '여관주인 만옥', pool: ['milk', 'wheat', 'pump', 'bread', 'pickle', 'cheese', 'pie', 'scarf'], m: 1, loss: 1, perk: '창고가 10칸 늘어요' },
  baek:   { n: '미식가 백 선생', pool: ['herb', 'berry', 'truffle', 'tea', 'jam', 'cheese', 'pie', 'cake'], m: 1.1, loss: 1, g: 2, perk: '공들이기 확률이 10%p 올라요' },
};
const UPS = {
  field1: { n: '밭 세 칸 넓히기', c: 60, d: '심을 수 있는 밭이 3칸 늘어요' },
  field2: { n: '밭 세 칸 더 넓히기', c: 120, d: '밭이 3칸 더 늘어요', after: 'field1' },
  oven:   { n: '벽돌 오븐', c: 50, d: '호박파이와 딸기케이크를 구워요' },
  loom:   { n: '베틀', c: 40, d: '양털로 목도리를 짜요' },
  glove:  { n: '좋은 장갑', c: 80, d: '행동력이 매일 1 늘어요. 오늘부터 바로' },
  canal:  { n: '물길', c: 60, d: '물을 한 번 주면 사흘을 버텨요' },
  bench:  { n: '좋은 작업대', c: 50, d: '공들이기 확률이 10%p 올라요' },
  ledger: { n: '의뢰 장부', c: 60, d: '약속을 4개까지 맡을 수 있어요' },
  barn:   { n: '축사 한 칸', c: 40, d: '동물을 한 마리 더 들여요' },
  store:  { n: '창고 선반', c: 30, d: '창고가 10칸 늘어요' },
};
const GRADE = ['흠', '보통', '좋음', '명품'], GM = [.5, 1, 1.4, 2];
const WEATHER = { sun: '맑음', rain: '비', heat: '폭염', storm: '폭풍', frost: '서리' };
const TIER = { easy: '쉬움', norm: '보통', hard: '어려움', rush: '급함', prep: '준비 필요' };
const MODES = { easy: { n: '느긋하게', rent: [48, 120, 272, 480] }, norm: { n: '보통', rent: [60, 150, 340, 600] }, hard: { n: '빡빡하게', rent: [69, 173, 391, 690] } };
const LAST = 24, JOB = 3;

const name = b => (CROPS[b] || GOODS[b] || RECIPES[b]).n;
const val = b => (CROPS[b] || GOODS[b] || RECIPES[b]).v;
const isCraft = b => !!RECIPES[b];
// 창고 열쇠: 원재료는 'wheat', 제작품은 'bread:2'(등급)
const key = (b, g) => isCraft(b) ? b + ':' + g : b;
const split = k => { const [b, g] = k.split(':'); return { b, g: g == null ? null : +g }; };

function rnd(S) {
  S.rs = S.rs + 0x6D2B79F5 | 0; const a = S.rs;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
const plot = () => ({ c: null, g: 0, w: 0, mod: 0, last: null, h: 0, cov: 0 });

function rollWeather(S, d) {
  const table = d <= 3 ? [['sun', 1]] : d === 4 ? [['sun', .7], ['rain', .3]]
    : d <= 18 ? [['sun', .5], ['rain', .25], ['heat', .13], ['storm', .12]]
    : [['sun', .45], ['rain', .2], ['storm', .12], ['frost', .23]];
  let x = rnd(S); for (const [t, p] of table) { if (x < p) return t; x -= p; } return 'sun';
}
function create(seed, mode) {
  const S = { v: 1, rs: seed | 0, mode, day: 0, gold: 40, trust: 5, debt: 0, ap: 0, plots: [], inv: {}, mk: {}, an: [], up: {}, bought: 0,
    board: [], pr: [], id: 1, done: 0, vis: {}, mast: {}, cr: {}, offers: null, fest: null, festDone: 0, pend: null, over: null,
    wx: [], guess: [], news: [], hist: [], inc: [0, 0, 0, 0], best: null, rescued: -1, made: 0, master: 0 };
  for (let i = 0; i < 6; i++) S.plots.push(plot());
  for (const i of [0, 1]) Object.assign(S.plots[i], { c: 'turnip', g: 2, w: 1 });
  S.cl = Object.keys(CLIENTS); while (S.cl.length > 3) S.cl.splice(Math.floor(rnd(S) * S.cl.length), 1);
  for (let d = 1; d <= LAST; d++) S.wx[d] = rollWeather(S, d);
  for (let d = 1; d <= LAST; d++) S.guess[d] = rnd(S) < .7 ? S.wx[d] : rollWeather(S, d);
  morning(S); return S;
}
// ---------- 조회 ----------
const week = S => Math.min(3, Math.floor((S.day - 1) / 6));
const apMax = S => 5 + (S.up.glove ? 1 : 0);
const maxW = S => S.up.canal ? 3 : 2;
const perk = (S, c) => (S.vis[c] || 0) >= 3;
const cap = S => 20 + (S.up.store ? 10 : 0) + (perk(S, 'manok') ? 10 : 0);
const used = S => Object.values(S.inv).reduce((a, b) => a + b, 0);
const slots = S => 3 + (S.up.ledger ? 1 : 0);
const stalls = S => 2 + (S.up.barn ? 1 : 0);
const rentDay = S => Math.min(LAST, Math.ceil(S.day / 6) * 6);
const rentDue = S => MODES[S.mode].rent[rentDay(S) / 6 - 1] + S.debt;
const price = (S, k, less = 0) => { const { b, g } = split(k); return Math.max(1, Math.round(val(b) * (g == null ? 1 : GM[g]) * Math.max(.4, (S.mk[b] ?? 1) - .07 * less) * .7)); };
function has(S, b, g = 1) { if (!isCraft(b)) return S.inv[b] || 0; let n = 0; for (let i = g; i < 4; i++) n += S.inv[b + ':' + i] || 0; return n; }
const ripe = p => !!p.c && p.g >= CROPS[p.c].nights;
const yieldOf = p => Math.max(1, CROPS[p.c].y + p.mod);
const nightsLeft = p => Math.max(0, CROPS[p.c].nights - p.g);
const owns = (S, a) => S.an.find(x => x.k === a);
function possible(S, b) {
  if (CROPS[b]) return CROPS[b].from <= S.day; if (GOODS[b]) return !!owns(S, GOODS[b].by);
  const r = RECIPES[b]; return (!r.need || !!S.up[r.need]) && Object.keys(r.in).every(i => possible(S, i));
}
function missing(S, b, out = new Set()) {
  if (CROPS[b]) { if (CROPS[b].from > S.day) out.add(CROPS[b].n + ' 씨앗(7일부터)'); }
  else if (GOODS[b]) { const a = GOODS[b].by; if (!owns(S, a)) out.add(ANIMALS[a].kind); }
  else { const r = RECIPES[b]; if (r.need && !S.up[r.need]) out.add(UPS[r.need].n); for (const i in r.in) missing(S, i, out); }
  return out;
}
function odds(S, b, step, herb) {
  const parts = [['기본', step === 1 ? .7 : .5]];
  if (herb) parts.push(['허브', .15]);
  const m = Math.min(3, S.mast[b] || 0) * .05; if (m) parts.push(['숙련', m]);
  if (S.up.bench) parts.push(['작업대', .1]); if (perk(S, 'baek')) parts.push(['백 선생', .1]);
  return { p: Math.min(.95, parts.reduce((a, x) => a + x[1], 0)), parts };
}
const batchOut = (S, b) => RECIPES[b].out + (b === 'bread' && perk(S, 'dusik') ? 1 : 0);
// 하룻밤 뒤 동물의 기분 변화
function moodDrop(S, a) {
  let d = S.day % 2 === 0 || (a.k === 'sheep' && S.an.length === 1) ? 1 : 0;
  if (S.wx[S.day] === 'storm' && a.k === 'hen' && !a.cared) d += 2; return d;
}
// 의뢰에 필요한 원재료 총량과, 지금 상태에서 준비되는 최소 일수
function plan(S, items) {
  const stock = { ...S.inv }, raw = {}, lack = {}, need = new Set(); let days = 0;
  const use = (b, q, g, top) => {
    let left = q;
    if (isCraft(b)) { for (let i = g; i < 4 && left; i++) { const k = b + ':' + i, t = Math.min(left, stock[k] || 0); if (t) { stock[k] -= t; left -= t; } } }
    else { const t = Math.min(left, stock[b] || 0); if (t) { stock[b] -= t; left -= t; } }
    if (!left) return; if (top) lack[b] = left;
    missing(S, b).forEach(x => need.add(x));
    if (!isCraft(b)) { raw[b] = (raw[b] || 0) + left; return; }
    const n = Math.ceil(left / batchOut(S, b)); for (const i in RECIPES[b].in) use(i, RECIPES[b].in[i] * n, 1);
  };
  for (const it of items) use(it.b, it.q, it.g, true);
  for (const b in raw) {
    let n = raw[b], d = 0;
    if (CROPS[b]) {
      const C = CROPS[b], got = []; // [며칠 뒤, 몇 개]. 딸기는 다시 열리는 것까지
      for (const p of S.plots) if (p.c === b) { got.push([nightsLeft(p), yieldOf(p)]); if (C.re) for (let j = 1; p.h + j < C.times; j++) got.push([nightsLeft(p) + j * C.re, C.y]); }
      for (const [t, y] of got.sort((p, q) => p[0] - q[0])) { if (n <= 0 || t >= C.nights) break; n -= y; d = t; }
      if (n > 0) d = Math.max(0, CROPS[b].from - S.day) + CROPS[b].nights;
    } else {
      const A = ANIMALS[GOODS[b].by], own = owns(S, GOODS[b].by), times = Math.ceil(n / (A.out + 1)); // 기분이 가득할 때가 가장 빠르다
      d = times * A.cy - (own ? Math.min(A.cy - 1, own.t) : 0);
      if (b === 'truffle') d = n;
    }
    days = Math.max(days, d);
  }
  return { days, raw, lack, need: [...need], stock };
}
const canDeliver = (S, c) => c.it.every(i => has(S, i.b, i.g) >= i.q);
const reserved = (S, b) => [...S.pr, ...(S.fest ? [S.fest] : [])].some(c => c.it.some(i => i.b === b || (isCraft(i.b) && b in RECIPES[i.b].in)));

// ---------- 의뢰 만들기 ----------
function scratch(b, q) {
  if (CROPS[b]) return CROPS[b].nights;
  if (GOODS[b]) { const a = ANIMALS[GOODS[b].by]; return Math.ceil(q / a.out) * a.cy; }
  const n = Math.ceil(q / RECIPES[b].out); return Math.max(...Object.entries(RECIPES[b].in).map(([i, k]) => scratch(i, k * n)));
}
function plotsFor(it) {
  const n = {}, f = (b, q) => { if (CROPS[b]) n[b] = (n[b] || 0) + q; else if (isCraft(b)) { const k = Math.ceil(q / RECIPES[b].out); for (const i in RECIPES[b].in) f(i, k * RECIPES[b].in[i]); } };
  it.forEach(i => f(i.b, i.q)); return Object.entries(n).reduce((a, [c, q]) => a + Math.ceil(q / CROPS[c].y), 0);
}
function card(S) {
  const cl = pick(S, S.cl), K = CLIENTS[cl], g = K.g || 1;
  let x = rnd(S) * 100, tier = 'rush';
  const W = [[60, 40, 0, 0], [35, 40, 0, 25], [20, 30, 30, 20], [15, 30, 35, 20]][week(S)];
  for (const [i, t] of ['easy', 'norm', 'hard', 'rush'].entries()) { if (x < W[i]) { tier = t; break; } x -= W[i]; }
  const make = (tier, it, days, mult) => {
    while (plotsFor(it) > 4) { const z = [...it].sort((a, b) => b.q - a.q)[0]; if (z.q <= 1) break; z.q--; }
    if (days == null) days = Math.max(...it.map(i => scratch(i.b, i.q))) + (tier === 'hard' ? 3 : tier === 'prep' ? 5 : 2);
    const v = it.reduce((a, i) => a + val(i.b) * (isCraft(i.b) ? GM[i.g] : 1) * i.q, 0);
    return { id: S.id++, cl, tier, it, pay: Math.round(v * mult * K.m), due: Math.min(LAST, S.day + days), exp: S.day + 1, ext: 0 };
  };
  if (S.day >= 3 && S.day <= 18 && !S.board.some(c => c.tier === 'prep') && rnd(S) < .25) {
    const a = K.pool.filter(b => isCraft(b) && missing(S, b).size === 1 && ![...missing(S, b)][0].includes('씨앗') && (S.an.length < stalls(S) || !Object.values(ANIMALS).some(z => missing(S, b).has(z.kind))));
    if (a.length) { const b = pick(S, a); return make('prep', [{ b, q: RECIPES[b].out, g }], null, 1.9); }
  }
  const raw = K.pool.filter(b => !isCraft(b) && possible(S, b)), cr = K.pool.filter(b => isCraft(b) && possible(S, b));
  if (tier === 'rush') {
    const soon = b => (S.inv[b] || 0) + S.plots.reduce((n, p) => n + (p.c === b && nightsLeft(p) <= 1 ? yieldOf(p) : 0), 0);
    const a = cr.filter(b => has(S, b, g) >= RECIPES[b].out || Object.entries(RECIPES[b].in).every(([i, n]) => soon(i) >= n));
    if (a.length) { const b = pick(S, a); return make('rush', [{ b, q: RECIPES[b].out, g }], 2, 2.2); }
    tier = 'norm';
  }
  if (tier === 'hard') {
    if (cr.length >= 2) { const a = pick(S, cr), b = pick(S, cr.filter(z => z !== a)); return make('hard', [{ b: a, q: RECIPES[a].out === 2 ? 3 : 2, g: 2 }, { b, q: RECIPES[b].out === 2 ? 2 : 1, g }], null, 2); }
    tier = 'norm';
  }
  if (tier === 'norm' && !cr.length) tier = 'easy';
  if (tier === 'easy' && !raw.length) tier = 'norm';
  if (tier === 'norm') { if (!cr.length) return null; const b = pick(S, cr); return make('norm', [{ b, q: RECIPES[b].out === 2 ? 2 + Math.floor(rnd(S) * 3) : 1 + Math.floor(rnd(S) * 2), g }], null, 1.7); }
  const b = pick(S, raw); return make('easy', [{ b, q: CROPS[b] ? 4 + Math.floor(rnd(S) * 3) : 2 + Math.floor(rnd(S) * 2), g: 1 }], null, 1.5);
}
// 끝나기 전에 만들 수 없는 의뢰는 버리고, 같은 사람이 같은 물건을 또 부탁하면 다시 뽑는다
function freshCard(S) {
  const sig = c => c.cl + c.it.map(i => i.b).join(), seen = [...S.board, ...S.pr].map(sig); let keep = null;
  for (let i = 0; i < 6; i++) { const c = card(S); if (!c || plan(S, c.it).days > c.due - S.day) continue; keep = c; if (!seen.includes(sig(c))) break; }
  return keep;
}
function festival(S) {
  const all = Object.keys(RECIPES).filter(b => possible(S, b)).sort((a, b) => val(b) - val(a));
  const one = not => {
    let top = all.slice(0, 4); if (not && top.length > 1) top = top.filter(b => b !== not);
    const a = pick(S, top), b = pick(S, all.filter(z => z !== a)), q = z => RECIPES[z].out === 2 ? 4 : 2;
    const it = [{ b: a, q: q(a), g: 2 }, { b, q: q(b), g: 1 }];
    return { id: S.id++, fest: 1, it, pay: Math.round(it.reduce((s, i) => s + val(i.b) * GM[i.g] * i.q, 0) * 1.6), due: LAST };
  };
  const x = one(); return [x, one(x.it[0].b)];
}

// ---------- 하루의 흐름 ----------
function earn(S, n) { S.gold += n; S.inc[week(S)] += n; }
function add(S, k, n) {
  let sold = 0, got = 0;
  for (let i = 0; i < n; i++) if (used(S) >= cap(S)) { const v = Math.max(1, Math.floor(price(S, k) / 2)); earn(S, v); sold += v; } else { S.inv[k] = (S.inv[k] || 0) + 1; got++; }
  return { got, sold, over: n - got };
}
function take(S, k, n) { S.inv[k] -= n; if (S.inv[k] <= 0) delete S.inv[k]; }
function trust(S, n, why) { S.trust = Math.min(5, S.trust + n); S.hist.push({ d: S.day, k: 'trust', n, t: why }); }

function morning(S) {
  S.day++; const N = S.news = S.news || [];
  S.ap = apMax(S); S.cr = {};
  for (const k in S.mk) S.mk[k] = Math.min(1, S.mk[k] + .07);
  for (const a of S.an) {
    a.t++; a.cared = 0; const A = ANIMALS[a.k];
    if (a.m <= 0 || !a.fed) { N.push({ i: a.k, t: `${A.n}${a.fed ? '의 기분이 바닥이라' : josa(A.n, '이', '가') + ' 굶어서'} 아무것도 얻지 못했어요`, bad: 1 }); continue; }
    if (a.k === 'pig') {
      if (!S.plots.some(p => !p.c)) { N.push({ i: 'pig', t: '빈 밭이 없어서 킁킁이 땅을 파지 못했어요', bad: 1 }); continue; }
      const g = rnd(S) < (a.m === 3 ? .65 : .4) ? 'truffle' : 'herb'; add(S, g, 1); N.push({ i: g, t: `킁킁이 ${name(g)} 1개를 찾아왔어요` });
    } else if (a.t >= A.cy) { a.t = 0; const n = A.out + (a.m === 3 ? 1 : 0), r = add(S, A.g, n); N.push({ i: A.g, t: `${A.n}에게서 ${name(A.g)} ${n}개를 얻었어요${r.over ? ` (창고가 꽉 차 ${r.over}개는 헐값에 팔림)` : ''}` }); }
  }
  const w = S.wx[S.day];
  if (w === 'rain' || w === 'storm') for (const p of S.plots) p.w = maxW(S);
  S.board = S.board.filter(c => c.exp >= S.day);
  if (S.day === 1) S.board.push({ id: S.id++, cl: 'haru', tier: 'easy', it: [{ b: 'turnip', q: 4, g: 1 }], pay: 26, due: 2, exp: 2, ext: 0 });
  else if (S.day === 2) S.board.push({ id: S.id++, cl: 'dusik', tier: 'norm', it: [{ b: 'bread', q: 2, g: 1 }], pay: 38, due: 7, exp: 3, ext: 0 });
  else for (let i = 0; i < 2 && S.board.length < 4; i++) { const c = freshCard(S); if (c) S.board.push(c); }
  if (S.day === 13) S.offers = festival(S);
  if (S.gold < 3 && used(S) === 0 && !S.plots.some(p => p.c) && S.rescued !== week(S)) { S.rescued = week(S); S.gold += 9; N.push({ i: 'coin', t: '사정을 들은 이웃이 씨앗값 9전을 쥐여 줬어요' }); }
}
function endDay(S) {
  if (S.over || S.pend) return S;
  S.news = []; const N = S.news, w = S.wx[S.day], R = S.lastRent = null;
  for (const c of [...S.pr]) if (c.due <= S.day) {
    S.pr.splice(S.pr.indexOf(c), 1); const l = CLIENTS[c.cl].loss, t = `${CLIENTS[c.cl].n}와의 약속을 지키지 못했어요`.replace(/(.)와의/, (m, x) => x + josa(x, '과', '와') + '의');
    if (l) trust(S, -l, t); N.push({ i: 'heart', t: t + (l ? ` (신용 -${l})` : '. 괜찮다며 웃어 줬어요'), bad: 1 });
  }
  if (S.day % 6 === 0) {
    const due = rentDue(S);
    if (S.gold >= due) { S.gold -= due; S.debt = 0; S.hist.push({ d: S.day, k: 'gold', n: -due, t: '월세를 냈어요' }); S.lastRent = { due, ok: 1, left: S.gold }; }
    else {
      const s = due - S.gold; S.gold = 0; S.debt = Math.ceil(s * 1.2); S.lastRent = { due, ok: 0, short: s, debt: S.debt };
      S.hist.push({ d: S.day, k: 'gold', n: -s, t: `월세 ${due}전에서 ${s}전이 모자랐어요` });
      if (S.day === LAST) { S.over = 'rent'; return S; }
      trust(S, -1, '월세를 다 내지 못했어요');
    }
  }
  if (S.trust <= 0) { S.over = 'trust'; return S; }
  for (const a of S.an) {
    a.fed = 1;
    if (S.gold >= 2) { S.gold -= 2; continue; }
    const f = S.inv.turnip ? 'turnip' : S.inv.wheat ? 'wheat' : null, an = ANIMALS[a.k].n; if (!f) { a.fed = 0; continue; }
    take(S, f, 1); N.push({ i: a.k, t: `사료값이 없어 ${an}${josa(an, '이', '가')} ${name(f)} 1개를 먹었어요`, bad: 1 });
  }
  const goat = owns(S, 'goat');
  if (goat && goat.m <= 1) { const p = S.plots.find(ripe); if (p) { N.push({ i: 'goat', t: `심통 난 고집이가 다 익은 ${name(p.c)}밭 한 칸을 먹어 버렸어요`, bad: 1 }); p.last = p.c; p.c = null; p.g = p.mod = p.h = 0; } }
  let hit = 0, dead = 0, dry = 0, froze = 0;
  for (const p of S.plots) {
    if (p.c) {
      const C = CROPS[p.c]; let grow = !ripe(p);
      if (w === 'storm' && C.weak && !p.cov) { p.mod--; hit++; }
      if (w === 'frost' && !p.cov && p.c === 'berry') { p.last = 'berry'; p.c = null; p.g = p.mod = p.h = 0; dead++; grow = false; }
      else if (w === 'frost' && !p.cov && p.c !== 'turnip') { if (grow) froze++; grow = false; }
      if (grow) { if (p.w > 0 || C.dry) p.g++; else dry++; }
    }
    p.w = Math.max(0, p.w - (w === 'heat' ? 2 : 1)); p.cov = 0;
  }
  if (hit) N.push({ i: 'storm', t: `폭풍에 밭 ${hit}칸의 수확량이 1씩 줄었어요`, bad: 1 });
  if (dead) N.push({ i: 'frost', t: `서리에 딸기 ${dead}칸이 얼어 죽었어요`, bad: 1 });
  if (froze) N.push({ i: 'frost', t: `서리 때문에 ${froze}칸이 자라지 못했어요`, bad: 1 });
  if (dry) N.push({ i: 'drop', t: `물이 없어 ${dry}칸이 자라지 못했어요`, bad: 1 });
  for (const a of S.an) a.m = Math.max(0, a.m - moodDrop(S, a));
  if (S.day === LAST) { S.over = 'win'; return S; }
  morning(S); return S;
}

// ---------- 플레이어 행동. 성공하면 {ok, msg}, 아니면 {err} ----------
const no = err => ({ err }), yes = (msg, x) => ({ ok: 1, msg, ...x });
function job(S, k) { if (S.cr[k] > 0) { S.cr[k]--; return true; } if (S.ap < 1) return false; S.ap--; S.cr[k] = JOB - 1; return true; }
const NOAP = '행동력이 모자라요';
const ACT = {
  plant(S, i, c) {
    const p = S.plots[i], C = CROPS[c]; if (p.c) return no('이미 작물이 자라고 있어요'); if (C.from > S.day) return no(`${C.n} 씨앗은 ${C.from}일부터 팔아요`);
    if (S.gold < C.seed) return no(`씨앗값 ${C.seed}전이 모자라요`); if (!job(S, 'plant')) return no(NOAP);
    S.gold -= C.seed; Object.assign(p, { c, g: 0, h: 0, mod: p.last === c ? -1 : 0 }); return yes(`${C.n} 심기`);
  },
  water(S, i) {
    const p = S.plots[i]; if (!p.c) return no('빈 밭이에요'); if (ripe(p)) return no('다 익었어요. 수확할 수 있어요'); if (CROPS[p.c].dry) return no('허브는 물이 필요 없어요');
    if (p.w >= maxW(S)) return no('이미 물이 충분해요'); if (!job(S, 'water')) return no(NOAP); p.w = maxW(S); return yes('물 주기');
  },
  harvest(S, i) {
    const p = S.plots[i]; if (!p.c) return no('빈 밭이에요'); if (!ripe(p)) return no(`${nightsLeft(p)}밤 더 자라야 해요`); if (!job(S, 'harvest')) return no(NOAP);
    const c = p.c, C = CROPS[c], n = yieldOf(p), r = add(S, c, n); p.last = c; p.h++; p.mod = 0;
    if (C.re && p.h < C.times) p.g = C.nights - C.re; else { p.c = null; p.g = p.h = 0; }
    return yes(`${C.n} ${n}개 수확`, { item: c, n, warn: r.over ? `창고가 꽉 차서 ${r.over}개는 ${r.sold}전에 팔렸어요` : '' });
  },
  cover(S, i) { const p = S.plots[i]; if (!p.c) return no('빈 밭이에요'); if (p.cov) return no('이미 덮여 있어요'); if (!job(S, 'cover')) return no(NOAP); p.cov = 1; return yes('오늘 밤 덮개 씌우기'); },
  clear(S, i) { const p = S.plots[i]; if (!p.c) return no('빈 밭이에요'); p.c = null; p.g = p.mod = p.h = p.cov = 0; return yes('작물을 뽑아냈어요'); },
  care(S, k) {
    const a = owns(S, k); if (!a) return no('없는 동물이에요'); const all = perk(S, 'haru'), L = all ? S.an : [a];
    if (L.every(z => z.m >= 3 && z.cared)) return no('이미 기분이 아주 좋아요'); if (S.ap < 1) return no(NOAP); S.ap--;
    for (const z of L) { z.m = Math.min(3, z.m + 2); z.cared = 1; } return yes(all ? '모두 보살폈어요' : `${ANIMALS[k].n} 보살피기`);
  },
  animal(S, k) {
    const A = ANIMALS[k]; if (owns(S, k)) return no('이미 함께 살아요'); if (S.an.length >= stalls(S)) return no('축사에 빈칸이 없어요'); if (S.gold < A.cost) return no('돈이 모자라요');
    S.gold -= A.cost; S.an.push({ k, m: 2, t: 0, fed: 1, cared: 0 }); return yes(`${A.kind} ${A.n}${josa(A.n, '이', '가')} 식구가 됐어요`);
  },
  up(S, k) {
    const U = UPS[k]; if (S.up[k]) return no('이미 있어요'); if (U.after && !S.up[U.after]) return no('먼저 밭을 한 번 넓혀야 해요'); if (S.bought === S.day) return no('시설은 하루에 하나만 들일 수 있어요');
    if (S.gold < U.c) return no('돈이 모자라요'); S.gold -= U.c; S.bought = S.day; S.up[k] = 1;
    if (k.startsWith('field')) for (let i = 0; i < 3; i++) S.plots.push(plot()); if (k === 'glove') S.ap++; return yes(`${U.n} 완료`);
  },
  sell(S, k) { if (!S.inv[k]) return no('창고에 없어요'); const v = price(S, k), b = split(k).b; earn(S, v); take(S, k, 1); S.mk[b] = Math.max(.4, (S.mk[b] ?? 1) - .07); return yes(`${name(b)} 판매 +${v}전`); },
  accept(S, id) { const c = S.board.find(c => c.id === id); if (!c) return no('없는 의뢰예요'); if (S.pr.length >= slots(S)) return no(`약속은 ${slots(S)}개까지예요`); S.board.splice(S.board.indexOf(c), 1); S.pr.push(c); return yes('약속했어요'); },
  extend(S, id) { const c = S.pr.find(c => c.id === id); if (!c || c.ext) return no('한 번만 미룰 수 있어요'); if (c.due >= LAST) return no('마지막 날 뒤로는 못 미뤄요'); c.ext = 1; c.due = Math.min(LAST, c.due + 2); c.pay = Math.round(c.pay * .7); return yes('기한을 미뤘어요'); },
  deliver(S, id) {
    const c = S.fest && S.fest.id === id ? S.fest : S.pr.find(c => c.id === id); if (!c) return no('없는 의뢰예요'); if (!canDeliver(S, c)) return no('물건이 모자라요');
    for (const i of c.it) { let q = i.q; if (!isCraft(i.b)) take(S, i.b, q); else for (let g = i.g; g < 4 && q; g++) { const k = i.b + ':' + g, t = Math.min(q, S.inv[k] || 0); if (t) { take(S, k, t); q -= t; } } }
    earn(S, c.pay); if (!S.best || c.pay > S.best.pay) S.best = { pay: c.pay, t: c.it.map(i => `${name(i.b)} ${i.q}개`).join(', ') };
    if (c.fest) { S.fest = null; S.festDone = 1; return yes(`축제 주문 납품 +${c.pay}전`, { pay: c.pay }); }
    S.pr.splice(S.pr.indexOf(c), 1); S.done++; S.vis[c.cl] = (S.vis[c.cl] || 0) + 1; let warn = '';
    if (S.done % 3 === 0 && S.trust < 5) { trust(S, 1, '의뢰 3개를 끝내 신용을 회복했어요'); warn = '신용이 1 올랐어요'; }
    if (S.vis[c.cl] === 3) warn = `${CLIENTS[c.cl].n} 단골! ${CLIENTS[c.cl].perk}`;
    return yes(`납품 +${c.pay}전`, { pay: c.pay, warn });
  },
  choose(S, id) { const o = S.offers && S.offers.find(o => o.id === id); if (!o) return no('없는 주문이에요'); S.fest = o; S.offers = null; return yes('축제 주문을 맡았어요'); },
  craft(S, b, herb) {
    const R = RECIPES[b]; if (S.pend) return no('만드는 중이에요'); if (R.need && !S.up[R.need]) return no(`${UPS[R.need].n}이 필요해요`); if (S.ap < 1) return no(NOAP);
    for (const i in R.in) if ((S.inv[i] || 0) < R.in[i] + (herb && i === 'herb' ? 1 : 0)) return no(`${name(i)}이(가) 모자라요`.replace('이(가)', josa(name(i), '이', '가')));
    if (herb && !S.inv.herb) return no('허브가 없어요');
    S.ap--; for (const i in R.in) take(S, i, R.in[i]); if (herb) take(S, 'herb', 1); S.pend = { b, g: 1, herb: herb ? 1 : 0, n: batchOut(S, b) }; return yes(`${R.n} 만들기`);
  },
  push(S) {
    const P = S.pend; if (!P || P.g < 1 || P.g > 2) return no('더 공들일 수 없어요'); const win = rnd(S) < odds(S, P.b, P.g, P.herb).p; P.g = win ? P.g + 1 : 0; return yes('', { win });
  },
  finish(S) {
    const P = S.pend; if (!P) return no(''); S.pend = null; S.mast[P.b] = (S.mast[P.b] || 0) + 1; S.made += P.n; if (P.g === 3) S.master += P.n;
    const r = add(S, P.b + ':' + P.g, P.n); return yes(`${name(P.b)}(${GRADE[P.g]}) ${P.n}개 완성`, { warn: r.over ? `창고가 꽉 차서 ${r.over}개는 ${r.sold}전에 팔렸어요` : '' });
  },
};
function josa(w, a, b) { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? a : b; }
const act = (S, k, ...a) => S.over ? no('이미 끝난 판이에요') : S.pend && k !== 'push' && k !== 'finish' ? no('먼저 만들던 걸 마무리하세요') : ACT[k](S, ...a);
const stars = S => S.over !== 'win' ? 0 : 1 + (S.festDone ? 1 : 0) + (S.gold >= 400 ? 1 : 0);

const Game = { CROPS, ANIMALS, GOODS, RECIPES, CLIENTS, UPS, GRADE, GM, WEATHER, TIER, MODES, LAST, JOB, create, act, endDay, name, val, isCraft, key, split, week, apMax, maxW, perk, cap, used, slots, stalls, rentDay, rentDue, price, has, ripe, yieldOf, nightsLeft, owns, possible, missing, odds, batchOut, moodDrop, plan, canDeliver, reserved, josa, stars };
if (typeof module !== 'undefined') module.exports = Game; else root.Game = Game;
})(typeof window !== 'undefined' ? window : globalThis);
