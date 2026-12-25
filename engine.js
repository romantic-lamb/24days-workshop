// 할머니네 농장: 게임 규칙과 수치. 화면과 무관하며 모든 상태는 JSON 하나(S)에 들어간다. S.clock(0~1)은 하루 중 지금 때. 화면이 천천히 올리고, 다 차거나 잠자기를 누르면 sleep으로 하루가 넘어간다.
(function (root) {
'use strict';
const SDAYS = 7, SEASONS = ['봄', '여름', '가을', '겨울'], PLOTS = 24;
// s: 제철, t: 자라는 시간(하루가 1, 촉촉할 때만 자란다), y: 수확량, re: 다시 열리는 시간(모두 세 번)
const CROPS = {
  wheat:   { n: '밀', s: [0, 2], t: 0.6, y: 4, v: 3, seed: 3 },
  turnip:  { n: '순무', s: [0, 3], t: 0.4, y: 3, v: 5, seed: 4 },
  potato:  { n: '감자', s: [0], t: 0.8, y: 4, v: 6, seed: 7 },
  berry:   { n: '딸기', s: [0], t: 1, y: 3, v: 9, seed: 16, re: .5 },
  herb:    { n: '허브', s: [0, 1], t: 0.6, y: 3, v: 6, seed: 5 },
  tomato:  { n: '토마토', s: [1], t: 1, y: 3, v: 8, seed: 14, re: .5 },
  corn:    { n: '옥수수', s: [1], t: 1, y: 4, v: 8, seed: 10 },
  pepper:  { n: '고추', s: [1], t: 0.8, y: 4, v: 8, seed: 9 },
  sunflower: { n: '해바라기', s: [1], t: 1, y: 3, v: 10, seed: 9 },
  soy:     { n: '콩', s: [2], t: 0.8, y: 4, v: 7, seed: 8 },
  pumpkin: { n: '호박', s: [2], t: 1.4, y: 3, v: 18, seed: 18 },
  grape:   { n: '포도', s: [2], t: 1.2, y: 3, v: 11, seed: 22, re: .5 },
  beet:    { n: '사탕무', s: [2, 3], t: 0.8, y: 4, v: 6, seed: 7 },
  cabbage: { n: '배추', s: [3], t: 1, y: 3, v: 11, seed: 10 },
};
const ANIMALS = {
  hen:   { n: '닭', names: ['꼬꼬', '삐약', '노랑'], g: 'egg', t: 0.5, out: 2, cost: 90 },
  goat:  { n: '염소', names: ['고집이', '매애', '뿔이'], g: 'milk', t: 0.5, out: 3, cost: 160 },
  sheep: { n: '양', names: ['몽실', '구름', '솜이'], g: 'wool', t: 1, out: 3, cost: 220 },
  pig:   { n: '돼지', names: ['킁킁', '통통', '분홍'], g: 'truffle', t: 1.5, out: 1, cost: 320 },
  bee:   { n: '벌통', names: ['윙윙', '붕붕', '달콤'], g: 'honey', t: 1, out: 2, cost: 200, noFeed: 1 },
};
const BASIC = {
  egg: ['달걀', 8], milk: ['우유', 9], wool: ['양털', 13], truffle: ['송로버섯', 60], honey: ['꿀', 16], log: ['통나무', 5], stone: ['돌', 9],
};
// 집에서 만들 수 없어 장터 잡화점에서 사는 것: [이름, 값]
const GOODS = {
  salt: ['소금', 2], yeast: ['이스트', 2], jarglass: ['유리병', 4], rice: ['쌀', 5], cinnamon: ['계피', 7], lemon: ['레몬', 6], cocoa: ['코코아', 9], vanilla: ['바닐라', 10], dye: ['염색약', 8], ribbon: ['리본 상자', 10], feed: ['사료', 4], stone: ['돌', 14], sugar: ['설탕', 14],
};
// g: 미니게임 종류. spin 돌리기, heat 불 조절, press 눌렀다 떼기, beat 박자, chop 자르기, weave 순서대로
const STATIONS = {
  wood:  { n: '목공대', g: 'chop', cost: 0, d: '통나무를 켜서 수리에 쓸 판자를 만들어요' },
  mill:  { n: '맷돌', g: 'spin', cost: 0, d: '곡식과 고추를 곱게 갈아요' },
  dough: { n: '반죽대', g: 'press', cost: 30, d: '가루를 치대 반죽을 만들어요' },
  oven:  { n: '화덕', g: 'heat', cost: 60, d: '빵과 파이, 케이크를 구워요' },
  pot:   { n: '가마솥', g: 'heat', cost: 120, d: '잼과 소스, 수프를 끓여요' },
  churn: { n: '교유기', g: 'beat', cost: 150, d: '우유를 저어 버터와 치즈를 만들어요' },
  jar:   { n: '장독대', g: 'press', cost: 180, d: '담가 두면 천천히 익어요' },
  press: { n: '압착기', g: 'press', cost: 200, d: '기름과 주스를 짜요' },
  loom:  { n: '물레와 베틀', g: 'weave', cost: 260, d: '양털로 실을 잣고 옷감을 짜요' },
  gift:  { n: '포장대', g: 'weave', cost: 320, d: '완성품을 모아 값비싼 꾸러미를 꾸려요' },
};
// at: 작업대, in: 재료, out: 개수, l: 손품(값에 더해진다), wait: 익는 날수
const RECIPES = {
  plank:     { n: '판자', at: 'wood', in: { log: 2 }, out: 1, l: 4 },
  crate:     { n: '나무 상자', at: 'wood', in: { plank: 2 }, out: 1, l: 10 },
  toy:       { n: '나무 오리', at: 'wood', in: { plank: 1, dye: 1 }, out: 1, l: 14 },
  flour:     { n: '밀가루', at: 'mill', in: { wheat: 2 }, out: 1, l: 3 },
  cornmeal:  { n: '옥수숫가루', at: 'mill', in: { corn: 1 }, out: 1, l: 3 },
  chili:     { n: '고춧가루', at: 'mill', in: { pepper: 2 }, out: 1, l: 5 },
  feed:      { n: '사료', at: 'mill', in: { wheat: 1 }, out: 2, l: 1 },
  dough:     { n: '빵 반죽', at: 'dough', in: { flour: 1, yeast: 1 }, out: 1, l: 4 },
  pasta:     { n: '파스타면', at: 'dough', in: { flour: 1, egg: 1 }, out: 1, l: 7 },
  pastry:    { n: '파이 반죽', at: 'dough', in: { flour: 1, butter: 1 }, out: 1, l: 7 },
  cookiedough: { n: '쿠키 반죽', at: 'dough', in: { flour: 1, butter: 1, sugar: 1 }, out: 2, l: 10 },
  batter:    { n: '케이크 반죽', at: 'dough', in: { flour: 1, egg: 1, sugar: 1 }, out: 1, l: 9 },
  bread:     { n: '빵', at: 'oven', in: { dough: 1 }, out: 1, l: 8 },
  baked:     { n: '허브 감자구이', at: 'oven', in: { potato: 2, herb: 1, salt: 1 }, out: 1, l: 10 },
  cornbread: { n: '옥수수빵', at: 'oven', in: { cornmeal: 1, egg: 1, milk: 1 }, out: 1, l: 13 },
  pizza:     { n: '피자', at: 'oven', in: { dough: 1, sauce: 1, cheese: 1 }, out: 1, l: 24 },
  cookie:    { n: '초코 쿠키', at: 'oven', in: { cookiedough: 1, cocoa: 1 }, out: 1, l: 13 },
  pie:       { n: '호박파이', at: 'oven', in: { pastry: 1, puree: 1, cinnamon: 1 }, out: 1, l: 24 },
  cake:      { n: '딸기케이크', at: 'oven', in: { batter: 1, cream: 1, berry: 2 }, out: 1, l: 32 },
  sugar:     { n: '설탕', at: 'pot', in: { beet: 2 }, out: 2, l: 4 },
  sauce:     { n: '토마토소스', at: 'pot', in: { tomato: 2, herb: 1, salt: 1 }, out: 1, l: 8 },
  jam:       { n: '딸기잼', at: 'pot', in: { berry: 2, sugar: 1, jarglass: 1 }, out: 1, l: 11 },
  grapejam:  { n: '포도잼', at: 'pot', in: { grape: 2, sugar: 1, jarglass: 1 }, out: 1, l: 11 },
  puree:     { n: '호박 퓌레', at: 'pot', in: { pumpkin: 1 }, out: 2, l: 4 },
  soup:      { n: '호박수프', at: 'pot', in: { puree: 2, milk: 1, salt: 1 }, out: 1, l: 15 },
  tofu:      { n: '두부', at: 'pot', in: { soy: 2, salt: 1 }, out: 1, l: 9 },
  spaghetti: { n: '토마토 파스타', at: 'pot', in: { pasta: 1, sauce: 1, oil: 1 }, out: 1, l: 24 },
  tea:       { n: '레몬 허브차', at: 'pot', in: { herb: 2, lemon: 1, honey: 1 }, out: 1, l: 13 },
  butter:    { n: '버터', at: 'churn', in: { milk: 2 }, out: 1, l: 6 },
  cream:     { n: '생크림', at: 'churn', in: { milk: 1, sugar: 1 }, out: 1, l: 7 },
  cheese:    { n: '치즈', at: 'churn', in: { milk: 2, salt: 1 }, out: 1, l: 9 },
  icecream:  { n: '바닐라 아이스크림', at: 'churn', in: { cream: 1, vanilla: 1, egg: 1 }, out: 1, l: 18 },
  pickle:    { n: '순무 피클', at: 'jar', in: { turnip: 2, salt: 1, jarglass: 1 }, out: 1, l: 11, wait: 1 },
  doenjang:  { n: '된장', at: 'jar', in: { soy: 3, salt: 2 }, out: 1, l: 20, wait: 2 },
  kimchi:    { n: '김치', at: 'jar', in: { cabbage: 2, chili: 1, salt: 1 }, out: 1, l: 22, wait: 1.5 },
  oil:       { n: '해바라기유', at: 'press', in: { sunflower: 2, jarglass: 1 }, out: 1, l: 9 },
  juice:     { n: '포도주스', at: 'press', in: { grape: 2, jarglass: 1 }, out: 1, l: 10 },
  truffleoil: { n: '송로 기름', at: 'press', in: { oil: 1, truffle: 1 }, out: 1, l: 28 },
  yarn:      { n: '실', at: 'loom', in: { wool: 2 }, out: 1, l: 8 },
  cloth:     { n: '옷감', at: 'loom', in: { yarn: 2 }, out: 1, l: 14 },
  scarf:     { n: '목도리', at: 'loom', in: { yarn: 1, dye: 1 }, out: 1, l: 18 },
  doll:      { n: '양 인형', at: 'loom', in: { cloth: 1, wool: 1 }, out: 1, l: 30 },
  breakfast: { n: '아침 바구니', at: 'gift', in: { bread: 1, jam: 1, butter: 1, ribbon: 1 }, out: 1, l: 30 },
  sweetbox:  { n: '달콤 상자', at: 'gift', in: { cookie: 2, icecream: 1, ribbon: 1 }, out: 1, l: 38 },
  feast:     { n: '시골 밥상', at: 'gift', in: { kimchi: 1, tofu: 1, doenjang: 1, rice: 2 }, out: 1, l: 42 },
  winterbox: { n: '겨울 선물', at: 'gift', in: { scarf: 1, tea: 1, crate: 1, ribbon: 1 }, out: 1, l: 42 },
  picnic:    { n: '소풍 도시락', at: 'gift', in: { pizza: 1, juice: 1, baked: 1, crate: 1 }, out: 1, l: 46 },
};
const FIX = {
  axe:    { n: '도끼', cost: 40, d: '그루터기를 뽑고 나무를 두 배로 빨리 베요' },
  pick:   { n: '곡괭이', cost: 110, d: '밭을 막은 바위를 깨요' },
  well:   { n: '우물 되살리기', cost: 220, need: { plank: 2, stone: 4 }, d: '물을 주면 두 배 오래 촉촉해요' },
  house:  { n: '집 고치기', cost: 300, need: { plank: 6 }, d: '약속을 두 개 더 맡아요' },
  barn1:  { n: '헛간 고치기', cost: 260, need: { plank: 5 }, d: '동물 칸이 3칸 늘어요' },
  stall:  { n: '장터 가판대', cost: 350, need: { crate: 2 }, d: '장터에서 10% 더 받아요' },
  barn2:  { n: '헛간 넓히기', cost: 800, need: { plank: 10, stone: 4 }, d: '동물 칸이 3칸 더 늘어요', after: 'barn1' },
  green:  { n: '온실', cost: 1500, need: { plank: 10, stone: 8 }, d: '어떤 작물이든 제철처럼 거둬요' },
};
const CLIENTS = {
  dusik:  { n: '빵집 두식', like: ['dough', 'oven', 'mill'], say: ['오븐이 쉬질 못해요!', '손님이 줄을 섰어요.'] },
  seorin: { n: '약사 서린', like: ['pot', 'press', 'jar'], say: ['몸에 좋은 걸 찾고 있어요.', '정성이 느껴지는 걸로 부탁해요.'] },
  haru:   { n: '꼬마 하루', like: ['churn', 'oven', 'wood'], say: ['용돈 모았어요!', '엄마 몰래 주세요!'] },
  manok:  { n: '여관주인 만옥', like: ['jar', 'pot', 'loom'], say: ['오늘 손님이 많아요.', '맛없으면 안 받아요?'] },
  baek:   { n: '미식가 백 선생', like: ['gift', 'press', 'churn', 'oven'], say: ['평범한 건 사양하지요.', '제 혀를 놀라게 해 보시오.'], fussy: 1 },
};
const MODES = { easy: { n: '느긋하게', debt: .5, pay: .4, slack: 2 }, norm: { n: '보통', debt: 1, pay: 1, slack: 1 }, hard: { n: '빡빡하게', debt: 1.2, pay: 1.35, slack: 0 } };
const DEBT = 36000, PAY = [500, 1200, 2200, 3200, 4000];
const QM = [0, 1, 1.35, 1.8], WEATHER = { sun: '맑음', rain: '비', heat: '폭염', storm: '폭풍', snow: '눈' };

const ITEMS = {};
for (const k in CROPS) ITEMS[k] = { n: CROPS[k].n, v: CROPS[k].v, k: 'crop' };
for (const k in BASIC) ITEMS[k] = { n: BASIC[k][0], v: BASIC[k][1], k: k === 'log' || k === 'stone' ? 'wood' : 'animal' };
for (const k in GOODS) if (!ITEMS[k]) ITEMS[k] = { n: GOODS[k][0], v: GOODS[k][1], k: 'shop' };
// 가공품 값 = (재료값 합계 x 1.2 + 손품) / 개수. 단계가 깊을수록 저절로 비싸진다
const tier = {};
function value(b) {
  const R = RECIPES[b]; if (!R || tier[b]) return ITEMS[b].v; let s = 0, d = 0; tier[b] = 1;
  for (const i in R.in) { s += value(i) * R.in[i]; d = Math.max(d, tier[i] || 0); }
  tier[b] = d + 1; ITEMS[b] = { n: R.n, v: Math.max(1, Math.round((s * 1.2 + R.l) / R.out)), k: 'craft' }; return ITEMS[b].v;
}
for (const b in RECIPES) { delete tier[b]; value(b); }
const PLAIN = { plank: 1, feed: 1, sugar: 1 }; // 품질을 따지지 않는 가공품
const graded = b => !!RECIPES[b] && !PLAIN[b];
const name = b => ITEMS[b].n, split = k => { const [b, q] = k.split(':'); return { b, q: q ? +q : 0 }; };
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? a : b; };

function rnd(S) { S.rs = S.rs + 0x6D2B79F5 | 0; const a = S.rs; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
const plot = ob => ({ c: null, g: 0, w: 0, h: 0, weed: 0, ob: ob || null, hp: ob ? { weed: 2, stump: 4, rock: 5 }[ob] : 0 });

function create(seed, mode) {
  const S = { v: 3, rs: seed | 0, mode, t: 0, gold: 80, debt: DEBT * MODES[mode].debt, paid: 0, rep: 15, inv: {}, mk: {}, hot: null, st: { wood: 1, mill: 1 }, fix: {}, plots: [], trees: [0, 0, 0].map(() => ({ hp: 4, t: 0 })),
    an: [], jars: [], board: [], pr: [], id: 1, skill: {}, seen: {}, ch: 0, cnt: {}, wx: 'sun', wx2: 'sun', crow: null, ev: [], over: 0, streak: 0 };
  const map = 'wwwssr' + '...wss' + '...wsr' + 'wwwwrr';
  for (const c of map) S.plots.push(plot({ w: 'weed', s: 'stump', r: 'rock' }[c]));
  // 할머니가 남겨 둔 작물 몇 칸과 베어 낸 나무. 첫 며칠이 비지 않게 한다
  for (const [i, c, g] of [[6, 'wheat', .45], [7, 'wheat', .4], [8, 'wheat', .2], [12, 'turnip', .1]]) Object.assign(S.plots[i], { c, g, w: .5, f: 1 });
  for (let i = 0; i < 9 && S.board.length < 2; i++) post(S); return S;
}
// ---------- 조회 ----------
const day = S => S.t, season = S => Math.floor(day(S) / SDAYS) % 4, sday = S => day(S) % SDAYS + 1, seasonNo = S => Math.floor(day(S) / SDAYS);
const seasonLeft = S => (seasonNo(S) + 1) * SDAYS - S.t;
const due = S => Math.min(S.debt, Math.max(0, Math.round((PAY[Math.min(PAY.length - 1, seasonNo(S))] + (S.late || 0)) * MODES[S.mode].pay) - S.paid));
const has = (S, b, q = 1) => { if (!graded(b)) return S.inv[b] || 0; let n = 0; for (let i = q; i <= 3; i++) n += S.inv[b + ':' + i] || 0; return n; };
const count = (S, b) => has(S, b, 1);
const slots = S => 3 + (S.fix.house ? 2 : 0), stalls = S => 3 + (S.fix.barn1 ? 3 : 0) + (S.fix.barn2 ? 3 : 0);
const batch = (S, st) => [0, 5, 10, 20][S.st[st] || 0];
const fit = (S, c, s = season(S)) => { if (S.fix.green) return 1; const d = Math.min(...CROPS[c].s.map(x => Math.min((x - s + 4) % 4, (s - x + 4) % 4))); return [1, .75, .5][d]; };
const yieldOf = (S, c) => Math.max(1, Math.round(CROPS[c].y * fit(S, c)));
const ripe = p => !!p.c && p.g >= CROPS[p.c].t;
const price = (S, k, less = 0) => { const { b, q } = split(k); return Math.max(1, Math.round(ITEMS[b].v * (q ? QM[q] : 1) * Math.max(.45, (S.mk[b] ?? 1) - .04 * less) * (S.hot === b ? 1.5 : 1) * (S.fix.stall ? 1.1 : 1) * .8)); };
const upCost = (S, st) => S.st[st] === 1 ? { cost: 100 + Math.round(STATIONS[st].cost * .8), need: { plank: 3 } } : { cost: 400 + STATIONS[st].cost * 2, need: { plank: 6, stone: 3 } };
const anCost = (S, k) => Math.round(ANIMALS[k].cost * (1 + .5 * S.an.filter(a => a.k === k).length));
const skilled = (S, b) => (S.skill[b] || 0) >= 4, master = (S, b) => (S.skill[b] || 0) >= 10;
const rank = S => Math.min(5, Math.floor(S.rep / 20) + 1);
function maxMake(S, b, best) { const R = RECIPES[b]; let n = batch(S, R.at); for (const i in R.in) n = Math.min(n, Math.floor(count(S, i) / R.in[i])); return n; }
function canMakeEver(S, b, seen = {}) {
  if (GOODS[b]) return true; if (CROPS[b]) return fit(S, b) >= .75 || count(S, b) >= 4; if (b === 'log' || b === 'stone') return true;
  if (b === 'honey' && season(S) === 3) return count(S, b) >= 4; if (BASIC[b]) return S.an.some(a => ANIMALS[a.k].g === b); const R = RECIPES[b]; return !!S.st[R.at] && Object.keys(R.in).every(i => count(S, i) >= 2 || canMakeEver(S, i));
}
// 처음부터 만들 때 걸리는 날수 어림: 가장 오래 걸리는 재료 + 익는 날. 손으로 만드는 일은 하루도 걸리지 않는다
function lead(b, q = 1) {
  if (GOODS[b]) return 0; if (CROPS[b]) return CROPS[b].t * (q > 30 ? 2 : 1); if (BASIC[b]) { const a = Object.values(ANIMALS).find(a => a.g === b); return a ? a.t * Math.ceil(q / a.out / 2) : 1; }
  const R = RECIPES[b], n = Math.ceil(q / R.out); return Math.max(...Object.entries(R.in).map(([i, k]) => lead(i, k * n))) + (R.wait || 0);
}
const canDeliver = (S, o) => o.it.every(i => has(S, i.b, i.q) >= i.n);
const total = (o) => o.it.reduce((a, i) => a + ITEMS[i.b].v * (graded(i.b) ? QM[i.q] : 1) * i.n, 0);

// ---------- 창고 ----------
function add(S, k, n) { S.inv[k] = (S.inv[k] || 0) + n; S.seen[split(k).b] = 1; }
function sub(S, k, n) { S.inv[k] -= n; if (S.inv[k] <= 0) delete S.inv[k]; }
// 재료는 낮은 품질부터(best면 높은 품질부터) 쓴다. 쓴 재료의 평균 품질을 돌려준다
function use(S, b, n, best, min = 1) {
  if (!graded(b)) { sub(S, b, n); return null; } let s = 0, left = n; const qs = best ? [3, 2, 1] : [1, 2, 3];
  for (const q of qs) { if (q < min || !left) continue; const k = b + ':' + q, t = Math.min(left, S.inv[k] || 0); if (t) { sub(S, k, t); s += t * q; left -= t; } } return s / n;
}
const tally = (S, k, n = 1) => { S.cnt[k] = (S.cnt[k] || 0) + n; };
const say = (S, i, t, bad) => { S.ev.push({ i, t, bad: bad ? 1 : 0 }); if (S.ev.length > 30) S.ev.shift(); };

// ---------- 주문 ----------
function order(S) {
  const r = rank(S), all = Object.keys(RECIPES).filter(b => !PLAIN[b] && canMakeEver(S, b)); const raws = [...Object.keys(CROPS), 'egg', 'milk', 'honey', 'wool'].filter(b => canMakeEver(S, b) && !GOODS[b]);
  const cl = pick(S, Object.keys(CLIENTS).filter(c => c !== 'baek' || r >= 3)), K = CLIENTS[cl], liked = all.filter(b => K.like.includes(RECIPES[b].at)); let pool = liked.length && rnd(S) < .7 ? liked : all; const it = [];
  // 평판이 높을수록 여러 단계를 거친 물건을 찾는다
  const w = b => { const d = tier[b]; return d <= r ? 1 + d * (r > 2 ? 1.2 : .6) : d === r + 1 ? .5 : .1; };
  const roll = a => { let x = rnd(S) * a.reduce((s, b) => s + w(b), 0); for (const b of a) if ((x -= w(b)) <= 0) return b; return a[0]; };
  const kinds = r >= 3 && rnd(S) < .35 ? 2 : 1;
  for (let i = 0; i < kinds; i++) {
    const craft = pool.length && (S.cnt.make || 0) >= 2 && rnd(S) < .6 + r * .08, b = craft ? roll(pool) : pick(S, raws); if (!b || it.some(x => x.b === b)) continue;
    const v = ITEMS[b].v, n = craft ? Math.max(1, Math.min(8, Math.round((30 + r * 32) * (.6 + rnd(S) * .7) / v / kinds) || 1)) : 4 + Math.floor(rnd(S) * (3 + r));
    const x = rnd(S); it.push({ b, n, q: !craft ? 1 : K.fussy ? (x < .4 ? 3 : 2) : x < .06 * (r - 1) ? 3 : x < .16 * r ? 2 : 1 });
  }
  if (!it.length) return null; const L = Math.max(...it.map(i => lead(i.b, i.n))), o = { id: S.id++, cl, it, say: Math.floor(rnd(S) * 2), exp: S.t + 1 + Math.floor(rnd(S) * 2) };
  o.dur = Math.ceil(L * 1.5) + 1 + MODES[S.mode].slack; o.pay = Math.round(total(o) * 1.45 * (K.fussy ? 1.15 : 1) * (1 + r * .03)) + 4; o.rep = 2 + Math.min(4, Math.max(...it.map(i => tier[i.b] || 0))); return o;
}
function festival(S) {
  const all = Object.keys(RECIPES).filter(b => !PLAIN[b] && canMakeEver(S, b) && lead(b, 3) < seasonLeft(S)).sort((a, b) => ITEMS[b].v - ITEMS[a].v).slice(0, 6); if (all.length < 2) return; const a = pick(S, all), b = pick(S, all.filter(x => x !== a));
  const it = [a, b].map(b => ({ b, n: Math.max(2, Math.min(8, Math.round((90 + seasonNo(S) * 70) / ITEMS[b].v))), q: 2 })), o = { id: S.id++, fest: 1, it, exp: S.t + seasonLeft(S) - 1 }; o.pay = Math.round(total(o) * 1.9); o.dl = o.exp; o.rep = 8; S.fest = o;
  say(S, 'fest', `${SEASONS[season(S)]} 축제가 열려요! 특별 주문이 왔어요`);
}

// 마을 부탁: 기한 없는 큰 주문. 다 들어주면 농장에 장식이 하나씩 생긴다. 빚을 갚은 뒤에도 계절마다 온다
const DECO = ['꽃길', '깃발 장식', '작은 연못', '등불', '바람개비'];
function wish(S) {
  const all = Object.keys(RECIPES).filter(b => !PLAIN[b] && canMakeEver(S, b)); if (all.length < 6) return; const it = [];
  while (it.length < 3) { const b = pick(S, all); if (it.some(i => i.b === b)) continue; it.push({ b, n: Math.max(2, Math.min(10, Math.round((160 + seasonNo(S) * 50) / ITEMS[b].v))), q: 2 }); }
  S.wish = { id: S.id++, wish: 1, it, rep: 10, deco: DECO[(S.cnt.wish || 0)] || null }; S.wish.pay = Math.round(total(S.wish) * 1.25); say(S, 'heart', S.wish.deco ? `마을 부탁이 왔어요. 들어주면 ${S.wish.deco}${josa(S.wish.deco, '을', '를')} 만들어 준대요` : '마을 부탁이 왔어요');
}
// ---------- 밤과 아침 ----------
function rollWeather(S, s) { const x = rnd(S); return s === 3 ? (x < .5 ? 'snow' : 'sun') : s === 1 ? (x < .5 ? 'sun' : x < .72 ? 'rain' : x < .92 ? 'heat' : 'storm') : x < .64 ? 'sun' : x < .93 ? 'rain' : 'storm'; }
// 시간은 하루를 1로 센다. tick이 조금씩 흘려보내고, S.clock이 1에 닿으면 night가 날짜를 넘긴다
function tick(S, d, asleep) { while (d > 0) { const x = Math.min(d, .01, 1 - (S.clock || 0)); step(S, x, asleep); d -= x; if (S.clock >= 1 - 1e-9) night(S); } }
function step(S, d, asleep) {
  S.clock = (S.clock || 0) + d; const wet = S.wx === 'rain' || S.wx === 'storm', slow = S.wx === 'snow' && !S.fix.green ? .8 : 1;
  for (const p of S.plots) {
    if (wet && !p.ob) p.w = Math.max(p.w, .2); if (p.c && !ripe(p) && p.w > 0) p.g += d * (p.weed ? .5 : 1) * slow; p.w = Math.max(0, p.w - d * (S.wx === 'heat' ? 2 : 1));
  }
  for (const t of S.trees) if (t.hp <= 0 && (t.t -= d) <= 0) t.hp = 4;
  for (const a of S.an) {
    const A = ANIMALS[a.k]; a.love = Math.max(0, a.love - d * 4); if (a.full || a.k === 'bee' && season(S) === 3) continue;
    if (!a.fed && !A.noFeed) { if (S.inv.feed) { sub(S, 'feed', 1); a.fed = 1; a.cry = 0; } else { if (!a.cry) { a.cry = 1; say(S, a.k + '0', `${a.n}${josa(a.n, '이', '가')} 배고파해요. 사료가 필요해요`, 1); } continue; } }
    if ((a.t += d) >= A.t) { a.t = 0; a.fed = 0; a.full = 1; }
  }
  for (const j of S.jars) if (j.t > 0 && (j.t -= d) <= 0) say(S, j.b, `장독대에서 ${nameOf(j.b)} 다 익었어요`);
  for (const k in S.mk) if ((S.mk[k] += d * .25) >= 1) delete S.mk[k];
  if ((S.nw = (S.nw ?? .3) - d) <= 0) { S.nw = .2 + rnd(S) * .3; const o = S.plots.filter(p => !p.ob && !p.weed); if (o.length) pick(S, o).weed = 1; }
  if (S.crow) { if ((S.crow.t = (S.crow.t ?? .15) - d) <= 0) { const p = S.plots[S.crow.i]; if (p.c) { say(S, 'crow', `까마귀가 ${name(p.c)} 한 칸을 먹고 갔어요`, 1); p.c = null; p.g = p.h = 0; } S.crow = null; } }
  else if ((S.nc = (S.nc ?? 1.2) - d) <= 0) { S.nc = .5 + rnd(S) * .8; const r = S.plots.map((p, i) => i).filter(i => ripe(S.plots[i])); if (r.length && !asleep) { S.crow = { i: pick(S, r), t: .15 }; say(S, 'crow', '까마귀가 밭에 내려앉았어요. 손으로 쫓아 주세요'); } }
  if ((S.no = (S.no ?? .2) - d) <= 0) { S.no = .25 + rnd(S) * .25; if (S.board.length < 5 && post(S) && !asleep) say(S, 'note', '새 주문이 붙었어요'); }
}
// 밤이 지나 날짜가 넘어간다. 기한을 넘긴 약속을 정리하고, 계절이 바뀌면 빚을 셈한다
function night(S) {
  S.t++; S.clock = 0; S.wx = S.wx2; S.wx2 = rollWeather(S, Math.floor((S.t + 1) / SDAYS) % 4); for (const a of S.an) a.pet = 0;
  if (S.wx === 'storm') { say(S, 'storm', '폭풍에 잡풀이 날아들었어요', 1); const o = S.plots.filter(p => !p.ob && !p.weed); for (let n = 4; n-- > 0 && o.length;) o.splice(Math.floor(rnd(S) * o.length), 1)[0].weed = 1; }
  const c = Object.keys(ITEMS).filter(b => S.seen[b] && !GOODS[b] && ITEMS[b].k !== 'wood'); S.hot = c.length ? pick(S, c) : null;
  for (const o of [...S.pr]) if (o.dl < S.t) { S.pr.splice(S.pr.indexOf(o), 1); S.rep = Math.max(0, S.rep - 5); S.streak = 0; S.sfail = (S.sfail || 0) + 1; say(S, o.cl, `${CLIENTS[o.cl].n}의 주문 날짜를 넘겼어요. 평판 -5`, 1); }
  if (S.fest && S.fest.exp < S.t) { S.fest = null; say(S, 'fest', '축제가 끝났어요. 축제 주문은 다음 계절에 또 와요'); }
  S.board = S.board.filter(o => o.exp >= S.t); const n = S.plots.filter(ripe).length, f = S.an.filter(a => a.full).length; if (n) say(S, 'sickle', `거둘 작물이 ${n}칸 있어요`); if (f) say(S, 'egg', `동물 ${f}마리가 거둘 게 있어요`);
  if (S.t % SDAYS === 0) settle(S); if (sday(S) === 3) festival(S); if (sday(S) === 2 && seasonNo(S) >= 2 && !S.wish) wish(S); check(S);
}
// 잠자기: 남은 하루를 건너뛴다. 자는 동안에도 물 준 작물은 자란다
const sleep = S => tick(S, 1 - (S.clock || 0) + 1e-6, true);
const nameOf = b => name(b) + josa(name(b), '이', '가');
function post(S) { const o = order(S); if (!o || S.board.concat(S.pr).some(x => x.it[0].b === o.it[0].b)) return 0; S.board.push(o); return 1; }
const kinds = (S, p) => Object.keys(S.cnt).filter(k => k.startsWith(p) && S.cnt[k] > 0).length;
function check(S) {
  while (kinds(S, 'm_') >= ((S.kr || 0) + 1) * 10) { S.kr = (S.kr || 0) + 1; const g = S.kr * 100; S.gold += g; say(S, 'star', `${S.kr * 10}가지를 만들어 봤어요! 도감 선물 ${g}전`); }
  while (S.ch < CHAPTERS.length && CHAPTERS[S.ch].ok(S)) { const c = CHAPTERS[S.ch]; S.gold += c.gold; say(S, 'star', `일기 한 장을 채웠어요: ${c.n} (+${c.gold}전)`); S.ch++; } }
function settle(S) {
  // 계절이 바뀔 때, 지난 계절에 갚기로 한 돈을 다 냈는지 본다
  const n = seasonNo(S) - 1, need = Math.min(S.debt, Math.max(0, Math.round((PAY[Math.min(PAY.length - 1, n)] + (S.late || 0)) * MODES[S.mode].pay) - S.paid)), auto = Math.min(need, S.gold); S.gold -= auto; S.debt -= auto; const miss = need - auto;
  S.report = { n, paid: S.paid + auto, miss, inc: S.inc || 0, done: S.sdone || 0, fail: S.sfail || 0 };
  if (miss > 0) { const fee = Math.ceil(miss * .15); S.debt += fee; S.report.fee = fee; S.rep = Math.max(0, S.rep - 12); S.late = Math.round(miss / MODES[S.mode].pay * .3); say(S, 'house', `빚 ${miss}전을 못 갚아 이자 ${fee}전이 붙었어요`, 1); } else S.late = 0;
  S.paid = S.inc = S.sdone = S.sfail = 0; tally(S, miss > 0 ? 'missed' : 'settled'); checkDebt(S);
}
function checkDebt(S) { if (S.debt <= 0 && !S.over) { S.debt = 0; S.over = 1; S.freeAt = S.t; say(S, 'star', '빚을 모두 갚았어요! 농장은 이제 온전히 당신 것이에요'); } }
// ---------- 일기장 이야기(길잡이) ----------
const C = (S, k) => S.cnt[k] || 0;
const CHAPTERS = [
  { n: '돌아온 집', d: '할머니의 농장은 풀밭이 됐다. 손 도구로 밭의 잡초를 세 칸 정리하자.', p: S => [C(S, 'clear'), 3], gold: 10 },
  { n: '첫 씨앗', d: '할머니가 남긴 밀이 자라고 있다. 밀을 더 심고 물을 주자. 촉촉한 동안 자란다. 밀 8개를 거두자.', p: S => [C(S, 'h_wheat'), 8], gold: 15 },
  { n: '맷돌 소리', d: '작업장의 맷돌로 밀을 갈아 밀가루 2개를 만들자. 맷돌은 천천히, 고르게.', p: S => [C(S, 'm_flour'), 2], gold: 15 },
  { n: '할머니의 반죽', d: '반죽대를 들이고, 장터 잡화점에서 이스트를 사서 빵 반죽 2개를 치대자.', p: S => [C(S, 'm_dough'), 2], gold: 40 },
  { n: '화덕에 불을', d: '화덕을 들이고 첫 빵 2개를 굽자. 불은 너무 세지도 약하지도 않게.', p: S => [C(S, 'm_bread'), 2], gold: 30 },
  { n: '마을 게시판', d: '주문 게시판에서 약속을 맡아 날짜 안에 두 번 납품하자.', p: S => [C(S, 'done'), 2], gold: 40 },
  { n: '나무 냄새', d: '밭 위쪽 나무를 베어 통나무를 얻고, 목공대에서 판자 3개를 켜자.', p: S => [C(S, 'm_plank'), 3], gold: 40 },
  { n: '새 식구', d: '목장에서 동물을 한 마리 들이자. 사료를 챙기고 가끔 쓰다듬어 주자.', p: S => [S.an.length, 1], gold: 50 },
  { n: '별 세 개', d: '무엇이든 별 셋짜리 물건을 만들자. 손끝의 일이다.', p: S => [C(S, 'star3'), 1], gold: 60 },
  { n: '첫 고비', d: '계절이 끝나기 전에 이번 계절 몫의 빚을 갚자.', p: S => [C(S, 'settled') || (S.paid > 0 && due(S) === 0 ? 1 : 0), 1], gold: 80 },
  { n: '저장하는 계절', d: '가마솥이나 장독대, 교유기에서 여섯 개를 만들자.', p: S => [C(S, 'at_pot') + C(S, 'at_jar') + C(S, 'at_churn'), 6], gold: 100 },
  { n: '되살아나는 집', d: '농장 고치기에서 두 군데를 고치자.', p: S => [['well', 'house', 'barn1', 'stall', 'barn2', 'green'].filter(k => S.fix[k]).length, 2], gold: 150 },
  { n: '세 번 손이 간 것', d: '세 단계 넘게 거친 가공품을 열 개 만들자.', p: S => [C(S, 'deep'), 10], gold: 200 },
  { n: '선물 꾸러미', d: '포장대에서 꾸러미를 두 개 꾸리자.', p: S => [C(S, 'at_gift'), 2], gold: 300 },
  { n: '축제의 손님', d: '계절마다 3일에 오는 축제 주문을 두 번 채우자.', p: S => [C(S, 'fest'), 2], gold: 250 },
  { n: '북적이는 목장', d: '닭, 염소, 양, 돼지, 벌통을 모두 들이자.', p: S => [new Set(S.an.map(a => a.k)).size, 5], gold: 300 },
  { n: '스물다섯 가지 솜씨', d: '서로 다른 물건을 스물다섯 가지 만들어 보자.', p: S => [kinds(S, 'm_'), 25], gold: 350 },
  { n: '손때 묻은 작업대', d: '작업대 하나를 3단계까지 손보자.', p: S => [Math.max(...Object.values(S.st)), 3], gold: 400 },
  { n: '마을이 고마워하는 집', d: '마을 부탁을 두 번 들어주자. 기한은 없다.', p: S => [C(S, 'wish'), 2], gold: 450 },
  { n: '네 계절의 밭', d: '열네 가지 작물을 모두 거두어 보자.', p: S => [kinds(S, 'h_'), 14], gold: 450 },
  { n: '겨울에도 푸른 곳', d: '온실을 짓자.', p: S => [S.fix.green ? 1 : 0, 1], gold: 500 },
  { n: '다시, 우리 집', d: '남은 빚을 모두 갚자.', p: S => [Math.max(0, DEBT * MODES[S.mode].debt - S.debt), DEBT * MODES[S.mode].debt], gold: 500 },
];
for (const c of CHAPTERS) c.ok = S => { const [a, b] = c.p(S); return a >= b; };

// ---------- 플레이어 행동. 성공하면 {ok}, 아니면 {err} ----------
const no = err => ({ err }), yes = x => ({ ok: 1, ...x });
const income = (S, n) => { S.gold += n; S.inc = (S.inc || 0) + n; tally(S, 'earn', n); };
const lackOf = (S, need) => Object.entries(need || {}).filter(([k, n]) => count(S, k) < n).map(([k, n]) => `${name(k)} ${n - count(S, k)}개`);
const ACT = {
  // 손: 상황에 맞게 치우기, 잡초 뽑기, 까마귀 쫓기, 거두기
  hand(S, i) {
    const p = S.plots[i]; if (S.crow && S.crow.i === i) { S.crow = null; tally(S, 'shoo'); return yes({ fx: 'crow', t: '훠이!' }); }
    if (p.ob) {
      if (p.ob === 'stump' && !S.fix.axe) return no('그루터기를 뽑으려면 도끼가 필요해요'); if (p.ob === 'rock' && !S.fix.pick) return no('바위를 깨려면 곡괭이가 필요해요');
      if (--p.hp > 0) return yes({ fx: 'hit' }); const o = p.ob; p.ob = null; tally(S, 'clear'); if (o === 'stump') add(S, 'log', 2); if (o === 'rock') add(S, 'stone', 2); return yes({ fx: 'clear', item: o === 'stump' ? 'log' : o === 'rock' ? 'stone' : null, n: 2 });
    }
    if (p.weed) { p.weed = 0; return yes({ fx: 'weed' }); }
    if (ripe(p)) { const c = p.c, K = CROPS[c], n = p.f ? Math.max(1, Math.round(K.y * (S.fix.green ? 1 : p.f))) : yieldOf(S, c); add(S, c, n); tally(S, 'h_' + c, n); tally(S, 'harvest', n); p.h++; if (K.re && p.h < 3) p.g = K.t - K.re; else { p.c = null; p.g = p.h = 0; } return yes({ fx: 'harvest', item: c, n }); }
    return no(p.c ? `${name(p.c)}: ${Math.floor(p.g / CROPS[p.c].t * 100)}% 자랐어요. ` + (p.w > 0 ? (p.weed ? '잡초 때문에 더디게 자라요' : '잘 자라는 중이에요') : '목말라서 멈췄어요. 물을 주세요') : '빈 밭이에요. 씨앗을 심어 보세요');
  },
  water(S, i) { const p = S.plots[i]; if (p.ob) return no('먼저 치워야 해요'); if (p.w > .25) return no('이미 촉촉해요'); p.w = S.fix.well ? 1 : .5; return yes({ fx: 'water' }); },
  plant(S, i, c) { const p = S.plots[i], K = CROPS[c]; if (p.ob) return no('먼저 치워야 해요'); if (p.weed) { p.weed = 0; return yes({ fx: 'weed' }); } if (p.c) return no('이미 자라고 있어요'); if (S.gold < K.seed) return no('씨앗 살 돈이 모자라요'); S.gold -= K.seed; p.c = c; p.f = fit(S, c); p.g = p.h = 0; return yes({ fx: 'plant' }); },
  clear(S, i) { const p = S.plots[i]; if (!p.c) return no(''); p.c = null; p.g = p.h = 0; return yes(); },
  tree(S, i) { const t = S.trees[i]; if (t.hp <= 0) return no('아직 덜 자랐어요'); t.hp -= S.fix.axe ? 2 : 1; if (t.hp > 0) return yes({ fx: 'hit' }); t.t = .5; add(S, 'log', 3); return yes({ fx: 'clear', item: 'log', n: 3 }); },
  animal(S, id) {
    const a = S.an.find(a => a.id === id); if (!a) return no(''); const A = ANIMALS[a.k];
    if (a.full) { a.full = 0; const n = A.out + (a.love >= 60 ? 1 : 0); if (!a.pet) { a.pet = 1; a.love = Math.min(100, a.love + 12); } add(S, A.g, n); return yes({ fx: 'harvest', item: A.g, n }); }
    if (a.pet) return no(`${a.n}${josa(a.n, '은', '는')} 오늘 벌써 쓰다듬었어요`); a.pet = 1; a.love = Math.min(100, a.love + 12); return yes({ fx: 'love' });
  },
  // 한 번에 모두 거두고 쓰다듬기
  tend(S) { const got = {}; let n = 0; for (const a of S.an) if (a.full || !a.pet) { const r = ACT.animal(S, a.id); n++; if (r.item) got[r.item] = (got[r.item] || 0) + r.n; } return n ? yes({ got }) : no('오늘은 다 돌봤어요'); },
  buyAnimal(S, k) { const c = anCost(S, k), A = ANIMALS[k], m = S.an.filter(a => a.k === k); if (m.length >= 3) return no('같은 동물은 셋까지예요'); if (S.an.length >= stalls(S)) return no('헛간에 자리가 없어요'); if (S.gold < c) return no('돈이 모자라요'); S.gold -= c; const n = A.names.find(n => !m.some(a => a.n === n)); S.an.push({ id: S.id++, k, n, t: 0, love: 40, fed: 0, full: 0 }); return yes({ t: `${n}${josa(n, '이', '가')} 새 식구가 됐어요` }); },
  station(S, k) {
    if (!S.st[k]) { const c = STATIONS[k].cost; if (S.gold < c) return no('돈이 모자라요'); S.gold -= c; S.st[k] = 1; return yes({ t: `${STATIONS[k].n}${josa(STATIONS[k].n, '을', '를')} 들였어요` }); }
    if (S.st[k] >= 3) return no('더 좋아질 수 없어요'); const u = upCost(S, k), l = lackOf(S, u.need); if (l.length) return no(l.join(', ') + '가 더 필요해요'); if (S.gold < u.cost) return no('돈이 모자라요'); S.gold -= u.cost; for (const i in u.need) use(S, i, u.need[i]); S.st[k]++; return yes({ t: `한 번에 ${batch(S, k)}개까지 만들어요` });
  },
  fix(S, k) { const F = FIX[k]; if (S.fix[k]) return no('이미 했어요'); if (F.after && !S.fix[F.after]) return no('먼저 헛간을 고쳐야 해요'); const l = lackOf(S, F.need); if (l.length) return no(l.join(', ') + '가 더 필요해요'); if (S.gold < F.cost) return no('돈이 모자라요'); S.gold -= F.cost; for (const i in F.need || {}) use(S, i, F.need[i]); S.fix[k] = 1; return yes({ t: `${F.n} 완료!` }); },
  buy(S, k, n = 1) { const c = GOODS[k][1] * n; if (S.gold < c) return no('돈이 모자라요'); S.gold -= c; add(S, k, n); return yes(); },
  sell(S, k, n = 1) { let s = 0; const { b } = split(k); n = Math.min(n, S.inv[k] || 0); if (!n) return no('창고에 없어요'); for (let i = 0; i < n; i++) { s += price(S, k); S.mk[b] = Math.max(.45, (S.mk[b] ?? 1) - .04); } sub(S, k, n); income(S, s); tally(S, 'sold', n); return yes({ gold: s }); },
  accept(S, id) { const o = S.board.find(o => o.id === id); if (!o) return no('이미 떼어 간 주문이에요'); if (S.pr.length >= slots(S)) return no(`약속은 ${slots(S)}개까지예요`); S.board.splice(S.board.indexOf(o), 1); o.dl = S.t + o.dur; S.pr.push(o); return yes(); },
  drop(S, id) { const o = S.pr.find(o => o.id === id); if (!o) return no(''); S.pr.splice(S.pr.indexOf(o), 1); S.rep = Math.max(0, S.rep - 3); S.streak = 0; return yes(); },
  deliver(S, id) {
    const f = S.fest && S.fest.id === id, w = S.wish && S.wish.id === id, o = f ? S.fest : w ? S.wish : S.pr.find(o => o.id === id); if (!o) return no('없는 주문이에요'); if (!canDeliver(S, o)) return no('물건이 모자라요'); let top = 0, cnt = 0;
    for (const i of o.it) { const a = use(S, i.b, i.n, false, i.q); if (a) { top += Math.max(0, a - i.q); cnt++; } }
    S.streak++; const tip = Math.round(o.pay * (cnt ? top / cnt * .15 : 0)), bonus = Math.round(o.pay * Math.min(.2, (S.streak - 1) * .02)), g = o.pay + tip + bonus; income(S, g); S.rep = Math.min(100, S.rep + o.rep); S.sdone = (S.sdone || 0) + 1; tally(S, 'done'); if (f) { S.fest = null; tally(S, 'fest'); } else if (w) { S.wish = null; tally(S, 'wish'); if (o.deco) { S.deco = (S.deco || []).concat(o.deco); return yes({ gold: g, tip, bonus, deco: o.deco }); } } else S.pr.splice(S.pr.indexOf(o), 1); return yes({ gold: g, tip, bonus });
  },
  repay(S, n) { n = Math.min(n, S.gold, S.debt); if (n <= 0) return no('갚을 돈이 없어요'); S.gold -= n; S.debt -= n; S.paid += n; checkDebt(S); return yes({ n }); },
  // score: 미니게임 점수 0~100. quick: 손놀림 없이 만들기(네 번 만들면 별 둘, 열 번이면 별 셋)
  craft(S, b, n, score, best, quick) {
    const R = RECIPES[b]; if (!S.st[R.at]) return no('작업대가 없어요'); if (R.at === 'jar' && S.jars.length >= 1 + S.st.jar * 2) return no('빈 장독이 없어요'); if (n < 1 || n > maxMake(S, b)) return no('재료가 모자라요');
    let s = 0, c = 0; for (const i in R.in) { const a = use(S, i, R.in[i] * n, best); if (a) { s += a; c++; } }
    const bonus = c ? Math.round((s / c - 1) * 6) : 0, sc = quick ? (master(S, b) ? 85 : skilled(S, b) ? 60 : 30) : Math.min(100, score + bonus + (S.st[R.at] - 1) * 3), q = sc >= 82 ? 3 : sc >= 50 ? 2 : 1, m = n * R.out, k = graded(b) ? b + ':' + q : b;
    S.skill[b] = (S.skill[b] || 0) + 1; if (graded(b)) S.best = { ...S.best, [b]: Math.max(q, (S.best || {})[b] || 0) }; tally(S, 'make', m); tally(S, 'm_' + b, m); tally(S, 'at_' + R.at, m); if (tier[b] >= 3) tally(S, 'deep', m); if (q === 3 && graded(b)) tally(S, 'star3', m);
    if (R.wait) S.jars.push({ id: S.id++, b, k, n: m, t: R.wait, T: R.wait }); else add(S, k, m); return yes({ q: graded(b) ? q : 0, n: m, score: sc, bonus, learned: S.skill[b] === 4 ? 2 : S.skill[b] === 10 ? 3 : 0 });
  },
  unjar(S, id) { const j = S.jars.find(j => j.id === id); if (!j || j.t > 0) return no('아직 익는 중이에요'); S.jars.splice(S.jars.indexOf(j), 1); add(S, j.k, j.n); return yes({ item: j.b, n: j.n }); },
};
const act = (S, k, ...a) => { const r = ACT[k](S, ...a); if (r.ok) check(S); return r; };
// 시계가 있던 판(v2)을 날짜로 세는 판으로 옮긴다
function convert(o) {
  if (o.v !== 2) return o; const S = JSON.parse(JSON.stringify(o)), K = 180, s = Math.floor(o.t / K / 5), q = o.t / K / 5 - s, old = { wheat: 40, turnip: 35, potato: 50, berry: 65, herb: 45, tomato: 65, corn: 70, pepper: 60, sunflower: 70, soy: 55, pumpkin: 95, grape: 80, beet: 55, cabbage: 65 };
  S.v = 3; S.t = s * SDAYS + Math.min(SDAYS - 1, Math.floor(q * SDAYS)); S.wx = S.wx2 = s % 4 === 3 ? 'snow' : 'sun'; S.crow = null; S.board = []; S.pr = []; S.fest = null; S.ev = []; S.report = null; for (const b in S.skill) if (S.skill[b] >= 5) S.skill[b] = 4;
  for (const p of S.plots) { if (p.c) p.g = Math.floor(Math.min(1, p.g / old[p.c]) * CROPS[p.c].t); p.w = p.w > 0 ? .5 : 0; } for (const t of S.trees) t.t = t.hp > 0 ? 0 : .3; for (const a of S.an) { a.t = 0; a.pet = 0; } for (const j of S.jars) { j.T = RECIPES[j.b].wait; j.t = j.t > 0 ? 1 : 0; }
  for (let i = 0; i < 3; i++) post(S); delete S.nextOrder; delete S.nextCrow; delete S.nextWeed; return S;
}

const Game = { SDAYS, SEASONS, PLOTS, CROPS, ANIMALS, GOODS, BASIC, STATIONS, RECIPES, FIX, CLIENTS, MODES, DEBT, PAY, QM, WEATHER, ITEMS, CHAPTERS, tier, create, act, tick, sleep, convert, day, season, sday, seasonNo, seasonLeft, due, has, count, slots, stalls, batch, fit, yieldOf, ripe, price, upCost, anCost, skilled, master, kinds, DECO, rank, maxMake, canMakeEver, lead, canDeliver, graded, name, split, josa, lackOf };
if (typeof module !== 'undefined') module.exports = Game; else root.Game = Game;
})(typeof window !== 'undefined' ? window : globalThis);
