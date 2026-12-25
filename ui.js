// 화면과 입력. 규칙은 engine.js, 그림은 sprites.js, 풍경은 scene.js
(function () {
'use strict';
const G = Game, $ = id => document.getElementById(id), { img } = Pix, J = G.josa, KEY = 'gongbang24';
let S = null, undo = [], tab = 'farm', tool = 'harvest', seed = 'wheat', sel = null, armed = null, herb = false, busy = false, tip = true, mute = false, snaps = {}, rewound = false, dlgKind = null, ac = null;
const view = new Scene($('cv')), poster = new Scene($('tcv'), 620);
const small = matchMedia('(max-width: 899px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const TOOLS = [['harvest', '수확', 'sickle'], ['water', '물', 'can'], ['plant', '심기', 'seed'], ['cover', '덮개', 'tarp'], ['look', '살피기', 'eye']];
const TABS = [['farm', '밭', 'field'], ['req', '의뢰', 'note'], ['craft', '공방', 'hammer'], ['pet', '동물', 'hen0'], ['shop', '상점', 'shop']];
const need = c => c.it.map(i => `${G.name(i.b)} ${i.q}개`).join(', ');
const btn = (a, t, cls = '', off = false, extra = '') => `<button class="btn ${cls}" data-a="${a}" ${off ? 'aria-disabled="true"' : ''} ${extra}>${t}</button>`;
const left = c => { const n = c.due - S.day; return n <= 0 ? '오늘까지' : n === 1 ? '내일까지' : `${n}일 남음`; };
const inDays = n => n <= 0 ? '오늘' : n === 1 ? '내일' : `${n}일 뒤`;
// 창고 물건을 기한이 급한 약속부터 나눠 준다. 같은 물건을 두 약속에 겹쳐 세지 않기 위한 표시용 계산
let AL = new Map(), rest = null;
function allot() {
  AL = new Map(); let st = { ...S };
  for (const c of [...S.pr].sort((a, b) => a.due - b.due).concat(S.fest || [])) { const p = G.plan(st, c.it); AL.set(c.id, { st, p, ready: G.canDeliver(st, c) }); st = { ...st, inv: p.stock }; }
  rest = st;
}
const stock = c => AL.has(c.id) ? AL.get(c.id).st : rest, ready = c => AL.has(c.id) ? AL.get(c.id).ready : G.canDeliver(rest, c);
function spare() { const T = { inv: { ...S.inv }, mk: { ...S.mk } }; let v = 0; for (const k in T.inv) { const { b, g } = G.split(k); if (G.reserved(S, b) && g !== 0) continue; while (T.inv[k]-- > 0) { v += G.price(T, k); T.mk[b] = Math.max(.4, (T.mk[b] ?? 1) - .07); } } return v; }

// ---------- 저장 ----------
const pack = () => ({ S, snaps, rewound, tip, mute, tab });
function store() { try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch (e) { /* 저장소가 막힌 환경 */ } }
function unpack(d) { if (!d) return; if (d.S && d.S.v === 1) { S = d.S; snaps = d.snaps || {}; rewound = !!d.rewound; tab = d.tab || 'farm'; } tip = d.tip !== false; mute = !!d.mute; }
function load(hot) { unpack(hot); if (!S) try { unpack(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* 없거나 깨짐 */ } }

// ---------- 소리 ----------
const NOTES = { tap: [[520, .05]], bad: [[190, .12]], grow: [[440, .05], [660, .07]], water: [[700, .04], [560, .06]], coin: [[880, .06], [1175, .12]], win: [[523, .09], [659, .09], [784, .09], [1047, .2]], lose: [[330, .14], [262, .14], [196, .25]], push: [[300, .05], [340, .05], [300, .05]], night: [[392, .12], [330, .12], [262, .2]] };
function beep(k) {
  if (mute) return; try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); let t = ac.currentTime;
    for (const [f, d] of NOTES[k]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.035, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d * .85; }
  } catch (e) { /* 소리 없이 진행 */ }
}
function toast(t, cls = '', ic = '') { if (!t) return; const d = document.createElement('div'); d.className = cls; d.innerHTML = (ic ? img(ic, 1.5) : '') + `<span>${t}</span>`; const T = $('toast'); T.append(d); while (T.children.length > 2) T.firstChild.remove(); setTimeout(() => d.remove(), 2600); }

// ---------- 조각 ----------
function wantHTML(c) { const st = stock(c); return `<div class="want">${c.it.map(i => { const h = G.has(st, i.b, i.g), ok = h >= i.q; return `<span class="${ok ? 'ok' : ''}">${img(i.b)}<b>${G.name(i.b)}</b>${G.isCraft(i.b) && i.g > 1 ? ` ${G.GRADE[i.g]} 이상` : ''} ${Math.min(h, i.q)}/${i.q}</span>`; }).join('')}</div>`; }
function planHTML(c) {
  if (ready(c)) return '<p class="good"><b>지금 바로 줄 수 있어요</b></p>';
  const p = G.plan(stock(c), c.it), late = p.days > c.due - S.day, raw = Object.entries(p.raw).map(([b, n]) => `${G.name(b)} ${n}`).join(', ');
  return `${G.canDeliver(S, c) ? '<p class="bad">줄 수는 있지만, 그러면 더 급한 약속의 몫이 모자라요</p>' : ''}${p.need.length ? `<p class="bad">먼저 필요한 것: ${p.need.join(', ')}</p>` : ''}<p>${raw ? `더 모을 재료: ${raw}` : '재료는 다 있어요. 만들기만 하면 돼요'}</p>${p.days ? `<p class="${late ? 'bad' : ''}">아무리 빨라도 ${p.days}일${late ? ', 기한을 넘겨요' : ''}${p.raw.truffle ? '. 송로는 운에 달려서 더 걸릴 수 있어요' : ''}</p>` : ''}`;
}
function cardHTML(c, mine) {
  if (c.fest) return `<article class="box card fest"><div class="top"><span class="face">${img('fest', 2)}</span><div><h3>${mine ? '축제 주문' : '이 주문 고르기'}</h3><p class="mini">24일까지. 못 채워도 벌은 없어요</p></div><span class="pay">${img('coin', 1.5)}${c.pay}</span></div>${wantHTML(c)}${planHTML(c)}<div class="foot"><span></span>${mine ? btn('deliver ' + c.id, '납품하기', 'red', !G.canDeliver(S, c)) : btn('choose ' + c.id, '맡기', 'red')}</div></article>`;
  const K = G.CLIENTS[c.cl], v = Math.min(3, S.vis[c.cl] || 0), n = c.due - S.day;
  return `<article class="box card ${mine ? 'mine' : ''}"><div class="top"><span class="face">${img(c.cl, 2)}</span><div><h3>${K.n}</h3><span class="tag ${c.tier}">${G.TIER[c.tier]}</span> <span class="${n <= 1 ? 'bad' : ''}">${c.due}일까지 (${n <= 0 ? '오늘' : n === 1 ? '내일' : n + '일 남음'})</span></div><span class="pay">${img('coin', 1.5)}${c.pay}</span></div>
  ${wantHTML(c)}${planHTML(c)}<p class="mini">${K.loss ? `못 지키면 신용 -${K.loss}` : '못 지켜도 신용은 그대로'}${v < 3 ? `. 단골 ${v}/3: ${K.perk}` : '. 단골이에요'}</p>
  <div class="foot">${mine ? btn('extend ' + c.id, `이틀 미루기 (${Math.round(c.pay * .7)}전으로)`, 'plain', !!c.ext || c.due >= G.LAST) + btn('deliver ' + c.id, '납품하기', 'red', !G.canDeliver(S, c)) : `<span class="mini">${c.exp > S.day ? '내일까지 붙어 있어요' : '오늘 지나면 사라져요'}</span>` + btn('accept ' + c.id, '약속하기', '', S.pr.length >= G.slots(S))}</div></article>`;
}
const risk = p => { const w = S.wx[S.day]; if (!p.c || p.cov) return ''; if (w === 'storm' && G.CROPS[p.c].weak) return 'storm'; if (w === 'frost' && p.c !== 'turnip' && (p.c === 'berry' || !G.ripe(p))) return 'frost'; return ''; };

// ---------- 그리기 ----------
function hud() {
  const m = G.apMax(S), due = G.rentDue(S), n = G.rentDay(S) - S.day, W = d => { const sure = d <= S.day + 1 || G.perk(S, 'seorin'), t = sure ? S.wx[d] : S.guess[d]; return d > G.LAST ? '' : `<span title="${G.WEATHER[t]}" role="img" aria-label="${['오늘', '내일', '모레'][d - S.day]} ${G.WEATHER[t]}${sure ? '' : ' 70%'}"><span class="lab">${['오늘', '내일', '모레'][d - S.day]}</span>${img(t, 1.5)}<span class="word">${G.WEATHER[t]}</span>${sure ? '' : ' 70%'}</span>`; };
  $('hud').innerHTML = `<div><span class="day">${S.day}일째</span></div><div class="wx">${W(S.day)}${W(S.day + 1)}${W(S.day + 2)}</div>
  <div class="pips" role="img" aria-label="행동력 ${S.ap}/${m}">${Array.from({ length: Math.max(m, S.ap) }, (_, i) => img(i < S.ap ? 'bolt' : 'bolt0', 1.5)).join('')}</div>
  <div aria-label="가진 돈 ${S.gold}전">${img('coin', 1.5)}<span class="num">${S.gold}</span></div>
  <div class="pips" role="img" aria-label="신용 ${S.trust}/5">${Array.from({ length: 5 }, (_, i) => img(i < S.trust ? 'heart' : 'heart0', 1.5)).join('')}</div>
  <div class="rent ${n <= 1 && S.gold < due ? 'bad' : ''}">${img('house', 1.5)}<div><b>월세 ${due}전</b> <span>${n ? inDays(n) : '오늘'} 밤${S.debt ? ` (빚 ${S.debt} 포함)` : ''}</span></div></div>
  <div class="acts">${btn('undo', img('undo', 1.5), 'plain ico', !undo.length, 'aria-label="되돌리기" title="되돌리기"')}${btn('menu', img(mute ? 'mute' : 'sign', 1.5), 'plain ico', false, 'aria-label="메뉴" title="메뉴"')}${btn('end', img('moon', 1.5) + '하루 마치기', 'red end')}</div>`;
  const L = [...S.pr].sort((a, b) => a.due - b.due), F = S.fest ? [S.fest] : [];
  $('strip').innerHTML = L.length + F.length ? [...L, ...F].map(c => `<button data-a="tab req" class="${ready(c) ? 'ok' : c.due - S.day <= 1 ? 'now' : ''}">${img(c.fest ? 'fest' : c.cl, 1.5)}${c.it.map(i => img(i.b, 1.5) + `<span>${Math.min(i.q, G.has(stock(c), i.b, i.g))}/${i.q}</span>`).join('')}<b>${ready(c) ? '준비 끝' : left(c)}</b></button>`).join('') : `<span class="none">${S.offers ? '축제 주문이 왔어요. 의뢰 탭에서 하나 고르세요' : '맡은 약속이 없어요. 의뢰 탭에서 골라 보세요'}</span>`;
}
function plots() {
  const s = view.s; if (!s) return; $('plots').innerHTML = S.plots.map((p, i) => {
    const r = view.rect(i), C = p.c && G.CROPS[p.c], ripe = G.ripe(p), k = risk(p), dry = C && !ripe && !C.dry && !p.w;
    const lab = !C ? `빈 밭${p.last ? `, 지난번 ${G.name(p.last)}` : ''}` : `${C.n}, ${ripe ? '다 익음' : G.nightsLeft(p) + '밤 남음'}, ${C.dry ? '물 필요 없음' : '물 ' + p.w}${p.cov ? ', 덮개 있음' : ''}${k ? ', 오늘 밤 ' + G.WEATHER[k] + ' 위험' : ''}`;
    return `<button data-a="plot ${i}" class="${sel === i ? 'sel' : ''}" aria-label="${i + 1}번 밭: ${lab}" style="left:${r.x * s}px;top:${r.y * s}px;width:${PLOT * s}px;height:${PLOT * s}px">${C ? `<span class="w">${ripe || C.dry ? '' : dry ? img('drop0', 1) : img('drop', 1).repeat(p.w)}</span><span class="n ${ripe ? 'go' : ''}">${ripe ? '수확' : G.nightsLeft(p) + '밤'}</span>${k ? `<span class="k">${img(k, 1)}</span>` : ''}` : ''}</button>`;
  }).join('');
}
function tools() {
  $('tools').innerHTML = TOOLS.map(([k, n, ic]) => `<button data-a="tool ${k}" aria-pressed="${tool === k}">${img(ic, 1.5)}<span>${n}</span>${k === 'look' ? '' : `<small>${S.cr[k] ? S.cr[k] + '칸 더' : '3칸에 1'}</small>`}</button>`).join('') +
    (tool === 'plant' ? `<div class="seeds">${Object.entries(G.CROPS).map(([k, C]) => { const lock = C.from > S.day; return `<button data-a="seed ${k}" aria-pressed="${seed === k}">${img(k, 1.5)}<span>${C.n}</span><small>${lock ? C.from + '일부터' : `${C.seed}전 ${C.nights}밤`}</small></button>`; }).join('')}</div>` : '') + `<div class="room ${G.cap(S) - G.used(S) <= 3 ? 'bad' : ''}" style="grid-column:1/-1;padding-inline:3px">창고 ${G.used(S)}/${G.cap(S)}${G.cap(S) - G.used(S) <= 3 ? '. 넘치는 물건은 반값에 팔려 나가요' : ''}</div>`;
}
function info() {
  let h = ''; if (sel != null && S.plots[sel]) {
    const p = S.plots[sel], C = p.c && G.CROPS[p.c], k = risk(p);
    if (!C) h = `<div class="row">${img('field', 2)}<div><b>빈 밭</b><p>${p.last ? `지난번에 ${G.name(p.last)}${J(G.name(p.last), '을', '를')} 거뒀어요. 또 심으면 수확이 1 줄어요` : '무엇이든 심을 수 있어요'}</p></div></div>`;
    else h = `<div class="row">${img(p.c, 2)}<div><b>${C.n}</b> ${G.ripe(p) ? '다 익었어요' : G.nightsLeft(p) + '밤 뒤에 익어요'}, ${G.yieldOf(p)}개 수확${p.mod ? ` (원래 ${C.y}, 연작이나 폭풍으로 ${G.yieldOf(p) - C.y})` : ''}${C.re ? `, ${C.times - p.h}번 더 거둘 수 있어요` : ''}<p class="mini">${C.note}</p>${k ? `<p class="bad">오늘 밤 ${G.WEATHER[k]}! 덮지 않으면 ${k === 'storm' ? '수확이 1 줄어요' : p.c === 'berry' ? '얼어 죽어요' : '자라지 않아요'}</p>` : ''}</div>${btn('clear ' + sel, img('pull', 1.5), 'plain ico', false, 'aria-label="작물 뽑아내기" title="작물 뽑아내기"')}</div>`;
  } else if (tool === 'plant') { const C = G.CROPS[seed]; h = `<div class="row">${img(seed, 2)}<div><b>${C.n}</b> 씨앗 ${C.seed}전, ${C.nights}밤 뒤 ${C.y}개 (지금 팔면 개당 ${G.price(S, seed)}전)<p class="mini">${C.note}. 빈 밭을 누르면 심어요</p></div></div>`; }
  $('info').innerHTML = h ? `<div class="box">${h}</div>` : '';
}
function gradeNote(P) {
  const L = S.pr.concat(S.fest || []).flatMap(c => c.it.filter(i => i.b === P.b).map(i => ({ who: c.fest ? '축제 주문' : G.CLIENTS[c.cl].n, g: i.g }))); if (!L.length || P.g < 1) return '';
  return L.map(x => x.g <= P.g ? `<p class="good">${x.who}에는 지금 등급이면 충분해요. 등급이 더 높아도 보수는 같아요</p>` : `<p class="bad">${x.who}에는 ${G.GRADE[x.g]} 이상이 필요해요</p>`).join('');
}
function guideText() {
  const d = S.day, has = c => S.inv[c] || 0;
  if (d === 1) { if (S.plots.slice(0, 2).some(p => p.c === 'turnip' && G.ripe(p)) && !S.done) return '다 익은 순무 두 칸을 눌러 거두세요. 행동력 1로 세 칸까지 할 수 있어요.'; if (!S.done) return S.pr.length ? '순무가 모였어요. 의뢰 탭에서 하루에게 납품하세요.' : '의뢰 탭에서 꼬마 하루의 순무 의뢰를 약속해 보세요.'; if (!S.plots.some(p => p.c === 'wheat')) return '밭에서 심기를 골라 밀을 심어 보세요. 내일 빵집에서 부탁이 올 것 같아요.'; if (S.plots.some(p => p.c === 'wheat' && !p.w)) return '이제 물을 고르고 심은 밭을 눌러 주세요.'; return '좋아요! 이제 하루를 마치세요. 남은 행동력은 내일로 넘어가지 않아요.'; }
  if (!S.made && d < 9) { if (has('wheat') >= 3) return '밀이 모였어요. 공방에서 빵을 만들어 보세요.'; if (S.plots.some(p => p.c === 'wheat' && G.ripe(p))) return '밀이 익었어요. 거둬서 공방으로 가져가세요.'; }
  if (d === 2) return S.board.some(c => c.cl === 'dusik') ? '두식이 빵 2개를 부탁했어요. 밀 3개가 들고 밀은 3밤이 걸려요. 기한을 거꾸로 세어 보고 약속하세요.' : '물은 이틀을 버텨요. 남은 밭에도 심어서 다음 의뢰를 준비하세요.';
  if (d === 3) return '내일 비가 온다면 오늘 물은 아껴도 돼요. 여유가 있다면 상점과 동물 탭도 들러 보세요.';
  if (d === 4) return '의뢰는 무시해도 괜찮지만, 약속은 지켜야 해요. 급하면 기한을 이틀 미룰 수 있어요.';
  if (d === 5) return `내일 밤이 첫 월세예요. ${G.rentDue(S)}전이 안 되면 상점에서 남는 물건을 팔아 채우세요.`; if (d === 7) return '딸기와 호박 씨앗이 들어왔어요. 비싼 만큼 폭풍을 조심하세요.';
  if (d === 13) return '축제 주문이 왔어요. 두 개 중 하나를 골라 24일까지 준비하세요.'; if (d === 19) return '이제부터 서리가 내려요. 딸기는 덮지 않으면 얼어 죽어요.'; return '';
}
function line() {
  const D = []; for (let d = S.day; d < S.day + 6; d++) {
    if (d > G.LAST) { D.push('<div></div>'); continue; } const it = [], n = d - S.day, crop = {};
    for (const p of S.plots) if (p.c && G.nightsLeft(p) === n) crop[p.c] = (crop[p.c] || 0) + G.yieldOf(p); for (const c in crop) it.push(img(c, 1.5) + crop[c]);
    for (const a of S.an) { const A = G.ANIMALS[a.k]; if (n && a.k !== 'pig' && (n - (A.cy - Math.min(a.t, A.cy - 1))) % A.cy === 0 && n >= A.cy - a.t) it.push(img(A.g, 1.5)); }
    for (const c of S.pr) if (c.due === d) it.push(img(c.cl, 1)); if (S.fest && d === G.LAST) it.push(img('fest', 1)); if (d % 6 === 0) it.push(img('house', 1.5));
    D.push(`<div><b>${n ? d + '일' : '오늘'}</b>${it.map(x => `<span class="it">${x}</span>`).join('')}</div>`);
  }
  const h = `<div class="box"><b>앞으로 엿새</b><div class="days">${D.join('')}</div><p class="mini">물을 거르지 않았을 때 익는 날, 동물이 주는 날, 약속 기한, 월세예요</p></div>`; document.querySelectorAll('.line').forEach(e => { e.innerHTML = h; });
}
const PANEL = {
  farm: () => PANEL.req(),
  req() {
    return `${S.offers ? `<h2>축제 주문, 하나만</h2>${S.offers.map(c => cardHTML(c)).join('')}` : ''}<h2>맡은 약속 ${S.pr.length}/${G.slots(S)}</h2>${S.fest ? cardHTML(S.fest, 1) : ''}${[...S.pr].sort((a, b) => a.due - b.due).map(c => cardHTML(c, 1)).join('') || (S.fest ? '' : '<p>아직 없어요. 아래 게시판에서 골라 보세요.</p>')}<h2>의뢰 게시판</h2>${S.board.map(c => cardHTML(c)).join('') || '<p>오늘은 새 의뢰가 없어요. 아침마다 두 장씩 붙어요.</p>'}<div class="line only"></div>`;
  },
  craft() {
    return `<h2>공방</h2><label class="box card row"><input type="checkbox" id="herb" ${herb ? 'checked' : ''} style="width:24px;height:24px;accent-color:#d8405f">${img('herb', 1.5)}<span>허브 1개를 더 넣어 공들이기 확률 +15%p (가진 허브 ${S.inv.herb || 0})</span></label><div class="grid">${Object.entries(G.RECIPES).map(([b, R]) => {
      const lock = R.need && !S.up[R.need], can = !lock && S.ap > 0 && Object.entries(R.in).every(([i, n]) => (S.inv[i] || 0) >= n + (herb && i === 'herb' ? 1 : 0)) && (!herb || S.inv.herb), o = G.odds(S, b, 1, herb).p;
      return `<div class="box card ${lock ? 'lock' : ''}">${img(b, 3)}<h3>${R.n} ${G.batchOut(S, b)}개</h3><div class="want" style="justify-content:center;margin:2px 0">${Object.entries(R.in).map(([i, n]) => `<span class="${(S.inv[i] || 0) >= n ? 'ok' : ''}" title="${G.name(i)}">${img(i, 1.5)}${S.inv[i] || 0}/${n}</span>`).join('')}</div><p class="mini">팔면 개당 ${G.price(S, b + ':1')}전<br>${lock ? `${G.UPS[R.need].n} 필요` : `좋음 성공률 ${Math.round(o * 100)}%`}</p>${btn('craft ' + b, img('bolt', 1) + '1 만들기', '', !can)}</div>`;
    }).join('')}</div>`;
  },
  pet() {
    return `<h2>축사 ${S.an.length}/${G.stalls(S)}</h2>${S.an.map(a => {
      const A = G.ANIMALS[a.k], n = A.cy - Math.min(a.t, A.cy - 1), dn = G.moodDrop(S, a), P = G.GOODS[A.g];
      return `<div class="box card"><div class="top"><span class="face">${img(a.k + '0', 3)}</span><div><h3>${A.kind} ${A.n}</h3><p>${A.tag}: ${A.rule}</p></div></div><div class="foot"><div><span aria-label="기분 ${a.m}/3">${[0, 1, 2].map(i => img(i < a.m ? 'heart' : 'heart0', 1.5)).join('')}</span> <span class="${dn && a.m - dn <= 0 ? 'bad' : ''}">${dn ? `오늘 밤 -${dn}` : '오늘 밤은 그대로'}</span><p>${a.k === 'pig' ? `내일 송로 ${a.m === 3 ? 65 : 40}%, 아니면 허브` : `${inDays(n)} ${P.n} ${A.out}개`}${a.k !== 'pig' ? ' (기분이 가득이면 1개 더)' : ''}</p></div>${btn('care ' + a.k, img('bolt', 1) + '1 보살피기', '', S.ap < 1 || a.m >= 3 && a.cared)}</div></div>`;
    }).join('') || '<p>아직 빈 축사예요. 동물은 매일 밤 사료값 2전이 들고, 이틀에 한 번쯤 보살펴야 해요.</p>'}<h2>데려올 수 있는 동물</h2>${Object.entries(G.ANIMALS).filter(([k]) => !G.owns(S, k)).map(([k, A]) => `<div class="box card"><div class="top"><span class="face">${img(k + '0', 3)}</span><div><h3>${A.kind} ${A.n}</h3><p>${A.tag}: ${A.rule}</p></div></div><div class="foot"><p>${k === 'pig' ? `매일 송로(팔면 ${G.price(S, 'truffle')}전) 40%, 아니면 허브` : `${A.cy === 1 ? '매일' : A.cy + '일마다'} ${G.GOODS[A.g].n} ${A.out}개 (팔면 개당 ${G.price(S, A.g)}전)`}</p>${btn('animal ' + k, img('coin', 1) + A.cost + ' 데려오기', '', S.gold < A.cost || S.an.length >= G.stalls(S))}</div></div>`).join('') || '<p>모두 식구가 됐어요.</p>'}`;
  },
  shop() {
    const K = Object.keys(S.inv).sort(); return `<h2>창고 ${G.used(S)}/${G.cap(S)}</h2><p>많이 팔수록 값이 떨어지고, 아침마다 조금씩 회복돼요. 의뢰로 넘기는 편이 훨씬 비싸요.</p><div class="grid">${K.map(k => { const { b, g } = G.split(k), rs = G.reserved(S, b) && g !== 0; return `<div class="box card">${img(b, 3)}<h3>${G.name(b)} ${S.inv[k]}개</h3><p class="mini">${g == null ? '' : G.GRADE[g] + (g === 0 ? ', 의뢰에는 못 써요' : '')}</p>${rs ? '<p class="bad">약속에 필요해요</p>' : ''}<p class="mini">다음 것은 ${G.price(S, k, 1)}전</p>${btn('sell ' + k, armed === k ? '정말 팔까요?' : `${G.price(S, k)}전에 팔기`, armed === k ? 'red' : '')}</div>`; }).join('') || '<p>창고가 비어 있어요.</p>'}</div>
    <h2>시설</h2><p>${S.bought === S.day ? '오늘은 이미 하나 들였어요. 내일 또 살 수 있어요.' : '하루에 하나만 들일 수 있어요. 행동력은 들지 않아요.'}</p>${Object.entries(G.UPS).filter(([k, U]) => !S.up[k] && (!U.after || S.up[U.after])).map(([k, U]) => `<div class="box card row">${img(k.startsWith('field') ? 'field' : k, 2)}<div><h3>${U.n}</h3><p>${U.d}</p></div>${btn('up ' + k, img('coin', 1) + U.c, '', S.gold < U.c || S.bought === S.day, `aria-label="${U.n} ${U.c}전에 사기"`)}</div>`).join('') || '<p>모든 시설을 갖췄어요.</p>'}`;
  },
};
function render() {
  if (!S) return; const f = document.activeElement, fk = f && f.dataset && f.dataset.a, fi = f && f.id; if (!small.matches && tab === 'farm') tab = 'req'; document.body.dataset.tab = tab;
  allot(); hud(); if (!small.matches || tab === 'farm') { const w = $('view').clientWidth; if (w) { view.size(w); $('view').style.height = 160 * view.s + 'px'; plots(); } tools(); info(); }
  const g = tip && guideText(); $('guide').innerHTML = g ? `<div class="box row">${img('me0', 2)}<div>${g}</div>${btn('tip', '끄기', 'plain')}</div>` : '';
  $('news').innerHTML = S.news.length ? `<div class="box"><b>오늘 아침 소식</b><ul>${S.news.map(n => `<li class="${n.bad ? 'bad' : ''}">${img(G.ANIMALS[n.i] ? n.i + '0' : n.i, 1)}<span>${n.t}</span></li>`).join('')}</ul></div>` : '';
  const done = S.pr.concat(S.fest || []).filter(ready).length;
  $('tabs').innerHTML = TABS.map(([k, n, ic]) => `<button data-a="tab ${k}" ${tab === k ? 'aria-current="true"' : ''}>${img(ic, k === 'pet' ? 1.2 : 1.5)}<span>${n}</span>${k === 'req' && (done || S.offers) ? `<em>${S.offers ? '새 주문' : '납품 ' + done}</em>` : ''}</button>`).join('');
  $('panel').innerHTML = PANEL[tab](); line();
  if (!$('dlg').open && !$('game').hidden) { const at = k => k && [...document.querySelectorAll('#game [data-a]')].find(e => e.dataset.a === k && e.offsetParent), e = $('game').contains(f) && fi ? $(fi) : at($('dlg').contains(f) ? opener : fk) || (opener && (at(opener) || at('tab ' + tab))); if (e) e.focus({ preventScroll: true }); }
}

// ---------- 대화창 ----------
let dlgAt = 0, opener = null;
function dialog(kind, h) { dlgKind = kind; const d = $('dlg'); d.innerHTML = h; if (!d.open) { d.showModal(); dlgAt = performance.now(); } d.scrollTop = 0; const f = d.querySelector('[data-safe]'); if (f) f.focus(); }
// Esc를 거듭 누르면 브라우저가 막을 수 없이 닫아 버린다. 마무리해야 하는 창은 다시 연다
$('dlg').addEventListener('close', () => { if ($('dlg').open || busy || !S || $('game').hidden) return; if (S.pend) craftDlg(); else if (S.over) overDlg(); });
function close() { dlgKind = null; if ($('dlg').open) $('dlg').close(); }
$('dlg').addEventListener('cancel', e => { if (['craft', 'over', 'rent'].includes(dlgKind)) e.preventDefault(); else dlgKind = null; });
function craftDlg(shake) {
  const P = S.pend, R = G.RECIPES[P.b], g = P.g, o = g > 0 && g < 3 ? G.odds(S, P.b, g, P.herb) : null, pc = x => Math.round(x * 100);
  dialog('craft', `<h2>${R.n} ${P.n}개, ${G.GRADE[g]}</h2><div class="make g${g}">${img(P.b, 6)}</div>${g === 0 ? '<p>욕심이 과했어요. 모두 흠이 생겨 의뢰에는 못 쓰고, 헐값에 팔 수만 있어요.</p>' : g === 3 ? '<p>더할 나위 없는 명품이에요! 시장값이 두 배예요.</p>' : `<p>지금 멈추면 ${G.GRADE[g]} 등급 ${P.n}개를 확실히 얻어요.</p><div class="odds"><b>공들이기: ${G.GRADE[g + 1]} 등급 (시장값 ${G.GM[g + 1]}배)</b><b>${pc(o.p)}%</b><div class="bar"><i class="full" style="width:${o.p * 100}%"></i></div></div><p class="mini">${o.parts.map(([n, v]) => `${n} ${pc(v)}`).join(' + ')}</p><p class="bad">실패하면 ${P.n}개 모두 흠(반값)이 되고 의뢰에 못 써요</p>`}${gradeNote(P)}<div class="foot">${o ? btn('push', '공들이기', 'red') : '<span></span>'}${btn('finish', '완성하기', '', false, 'data-safe')}</div>`);
}
function endCheck() {
  allot(); const w = [], W = S.wx[S.day], dry = S.plots.filter(p => p.c && !G.ripe(p) && !G.CROPS[p.c].dry && !p.w).length, r = S.plots.filter(risk).length;
  if (S.ap) w.push(['bolt', `행동력이 ${S.ap} 남았어요. 내일로 넘어가지 않아요`]); if (dry) w.push(['drop', `물이 없는 밭 ${dry}칸은 오늘 밤 자라지 않아요`]);
  for (const c of S.pr) if (c.due <= S.day) w.push([c.cl, `${G.CLIENTS[c.cl].n}의 부탁(${need(c)})이 오늘까지예요. ${ready(c) ? '지금 납품할 수 있어요!' : G.canDeliver(S, c) ? '납품할 수 있지만 다른 약속과 물건이 겹쳐요' : G.CLIENTS[c.cl].loss ? `신용이 ${G.CLIENTS[c.cl].loss} 떨어져요` : '신용은 그대로예요'}`, G.canDeliver(S, c) ? btn('deliver ' + c.id, '납품', 'red') : c.ext || c.due >= G.LAST ? '' : btn('extend ' + c.id, `이틀 미루기 (${Math.round(c.pay * .7)}전으로)`, 'plain')]);
  if (S.offers) w.push(['fest', '축제 주문을 아직 고르지 않았어요', btn('goto req', '고르기', 'plain')]);
  for (const a of S.an) if (a.m > 0 && a.m - G.moodDrop(S, a) <= 0) w.push([a.k + '0', `${G.ANIMALS[a.k].n}의 기분이 오늘 밤 바닥나요. 그러면 아무것도 주지 않아요`, S.ap ? btn('care ' + a.k, '보살피기', 'plain') : '']);
  if (S.fest && S.day === G.LAST) w.push(['fest', G.canDeliver(S, S.fest) ? '축제 주문을 납품할 수 있어요!' : '축제 주문을 채우지 못했어요', G.canDeliver(S, S.fest) ? btn('deliver ' + S.fest.id, '납품', 'red') : '']);
  const due = G.rentDue(S), rent = S.day % 6 === 0; if (rent && S.gold < due) w.push(['house', `월세 ${due}전에서 ${due - S.gold}전이 모자라요. ${S.day === G.LAST ? '마지막 월세를 못 내면 공방을 잃어요' : '신용이 1 떨어지고 모자란 돈은 1.2배 빚이 돼요'}${spare() ? `. 약속에 안 쓰는 물건을 팔면 ${spare()}전쯤 생겨요` : ''}`, spare() ? btn('goto shop', '상점으로', 'plain') : '']);
  if (S.an.length && S.gold - (rent ? Math.min(due, S.gold) : 0) < S.an.length * 2) w.push(['hen0', '사료값(마리당 2전)이 모자라요. 순무나 밀을 대신 먹거나 굶어요']); if (r) w.push([W, `오늘 밤 ${G.WEATHER[W]}! 덮지 않은 밭 ${r}칸이 피해를 입어요`]);
  const goat = G.owns(S, 'goat'); if (goat && goat.m <= 1 && S.plots.some(G.ripe)) w.push(['goat0', '고집이의 기분이 나빠요. 다 익은 밭 한 칸을 먹을 거예요']);
  return w;
}
function endDlg() { const w = endCheck(); if (!w.length) return goNight(); dialog('end', `<h2>${S.day}일째를 마칠까요?</h2><ul>${w.map(([i, t, b]) => `<li>${img(i, 1.5)}<span style="flex:1">${t}</span>${b || ''}</li>`).join('')}</ul><div class="foot">${btn('close', '조금 더 할래요', 'plain', false, 'data-safe')}${btn('sleep', '하루 마치기', 'red')}</div>`); }
function goNight() {
  close(); if (busy) return; busy = true; beep('night'); const wk = G.week(S), d = S.day; undo = []; sel = armed = null; G.endDay(S);
  if (!S.over && [7, 13, 19].includes(S.day)) snaps[S.day] = JSON.stringify(S); store();
  const N = $('night'); N.innerHTML = img('moon', 4) + `<span>${S.over ? '마지막 밤' : S.day + '일째 아침'}</span>`; N.classList.add('on');
  setTimeout(() => { if (small.matches) tab = 'farm'; render(); window.scrollTo(0, 0); N.classList.remove('on'); busy = false; if (S.over) return overDlg(); if (d % 6 === 0) rentDlg(wk); }, calm.matches ? 300 : 900);
}
function rentDlg(wk) {
  const R = S.lastRent; if (!R) return; const tr = S.hist.filter(h => h.k === 'trust' && h.d > wk * 6 && h.d <= wk * 6 + 6).reduce((a, h) => a + h.n, 0); beep(R.ok ? 'coin' : 'bad');
  dialog('rent', `<h2>${R.ok ? '월세를 냈어요' : '월세가 모자랐어요'}</h2><ul><li>${img('house')}<span>${R.ok ? `${R.due}전을 내고 ${R.left}전이 남았어요` : `${R.short}전이 모자라 신용이 1 떨어졌어요. 빚 ${R.debt}전은 다음 월세에 붙어요`}</span></li><li>${img('coin')}<span>${wk + 1}주차에 번 돈 ${S.inc[wk]}전</span></li><li>${img('heart')}<span>신용 변화 ${tr > 0 ? '+' : ''}${tr}, 지금 ${S.trust}</span></li>${S.best ? `<li>${img('star')}<span>지금까지 가장 값진 납품: ${S.best.t} (${S.best.pay}전)</span></li>` : ''}</ul><p>다음 월세는 ${G.rentDay(S)}일 밤, ${G.rentDue(S)}전이에요.</p><div class="foot"><span></span>${btn('close', '새 주 시작')}</div>`);
}
function overDlg() {
  const win = S.over === 'win', n = G.stars(S), bad = S.hist.filter(h => h.n < 0).slice(-7); beep(win ? 'win' : 'lose');
  dialog('over', `<h2>${win ? '공방을 지켜냈어요!' : S.over === 'trust' ? '마을의 신용을 모두 잃었어요' : '마지막 월세를 내지 못했어요'}</h2>${win ? `<p>${[0, 1, 2].map(i => img(i < n ? 'star' : 'star0', 3)).join('')}</p><ul><li class="good">마지막 월세를 냈어요</li><li class="${S.festDone ? 'good' : 'mini'}">축제 주문 납품 ${S.festDone ? '성공' : '못 함'}</li><li class="${S.gold >= 400 ? 'good' : 'mini'}">남은 돈 ${S.gold}전 (별은 400전부터)</li></ul>` : `<p>무엇이 발목을 잡았는지 볼까요?</p><ul>${bad.map(h => `<li>${img(h.k === 'trust' ? 'heart' : 'coin', 1.5)}<span>${h.d}일: ${h.t} (${h.k === 'trust' ? '신용 ' : ''}${h.n}${h.k === 'gold' ? '전' : ''})</span></li>`).join('')}</ul>`}<p>납품 ${S.done}건, 만든 물건 ${S.made}개, 명품 ${S.master}개</p>
  ${!win && !rewound ? `<p style="margin-top:10px"><b>한 번은 되감을 수 있어요</b></p><div class="foot" style="justify-content:flex-start">${Object.keys(snaps).map(d => btn('rewind ' + d, d + '일 아침으로', 'plain')).join('')}</div>` : ''}<div class="foot">${btn('title', '첫 화면으로', 'plain')}${btn('new ' + S.mode, '새로 하기', 'red')}</div>`);
}
const HOW = `<ul class="how"><li>${img('bolt')}<span>하루에 행동력 5. 밭일은 1로 세 칸, 만들기와 보살피기는 한 번에 1이에요. 사고팔기와 납품은 공짜예요.</span></li><li>${img('note')}<span>약속한 의뢰를 기한 안에 납품해 돈을 벌어요. 못 지키면 신용이 떨어지고, 0이 되면 끝나요.</span></li><li>${img('hammer')}<span>물건을 만들 때 공들이면 등급이 오르지만, 실패하면 모두 흠이 생겨요. 멈출 때를 고르세요.</span></li><li>${img('house')}<span>6, 12, 18, 24일 밤에 월세가 나가요. 마지막 월세까지 내면 이겨요.</span></li><li>${img('storm')}<span>폭풍은 허브, 딸기, 호박을 망가뜨리고 폭염은 물을 두 배로 말려요. 예보를 보고 덮개를 씌우세요.</span></li></ul>`;
function menuDlg() { dialog('menu', `<h2>쉬어 가기</h2>${HOW}<div class="foot">${btn('mute', mute ? '소리 켜기' : '소리 끄기', 'plain')}${btn('tiptoggle', tip ? '도움말 끄기' : '도움말 켜기', 'plain')}${btn('title', '첫 화면으로', 'plain')}${btn('close', '계속하기')}</div>`); }

// ---------- 첫 화면 ----------
const demo = G.create(3, 'norm'); demo.wx[1] = 'sun'; demo.up = { oven: 1, loom: 1, canal: 1, bench: 1 }; while (demo.plots.length < 12) demo.plots.push({ ...demo.plots[5] });
['turnip', 'pump', 'berry', 'wheat', 'wheat', 'herb', 'berry', 'pump', 'turnip', 'herb', 'wheat', 'pump'].forEach((c, i) => Object.assign(demo.plots[i], { c, w: 1, g: i === 4 ? 2 : i === 11 ? 3 : 9 })); demo.an = ['hen', 'goat', 'sheep', 'pig'].map(k => ({ k, m: 3, t: 0 }));
function title(confirm) {
  close(); $('game').hidden = true; $('title').hidden = false; const live = S && !S.over;
  $('tbox').innerHTML = `<p>농사짓고, 만들고, 동물을 돌보며 마을의 부탁을 들어주세요. 24일 동안 월세를 네 번 내면 공방은 당신 것이 돼요.</p>${confirm ? `<p class="bad"><b>하던 판(${S.day}일째)이 지워져요. 새로 시작할까요?</b></p><div>${btn('title', '아니요', 'plain')}${btn('new! ' + confirm, '새로 시작', 'red')}</div>` : `${live ? btn('resume', `이어서 하기 (${S.day}일째, ${G.MODES[S.mode].n})`, 'red') : S && S.over !== 'win' && S.over && !rewound ? btn('resume', '지난 판 되감기', 'red') : ''}<div class="modes">${Object.entries(G.MODES).map(([k, M]) => btn('new ' + k, `${M.n}<small>마지막 월세 ${M.rent[3]}전</small>`, live || k !== 'norm' ? 'plain' : 'red')).join('')}</div>${btn('how', '어떻게 하나요?', 'plain')}`}`;
  poster.size($('title').clientWidth);
}
function start() { $('title').hidden = true; $('game').hidden = false; render(); window.scrollTo(0, 0); if (S.pend) craftDlg(); else if (S.over) overDlg(); }
function fresh(mode) { S = G.create((Math.random() * 2 ** 31) | 0, mode); snaps = { 1: JSON.stringify(S) }; rewound = false; undo = []; tab = 'farm'; tool = 'harvest'; sel = null; close(); store(); start(); }

// ---------- 입력 ----------
function run(k, ...a) {
  const before = JSON.stringify(S), r = G.act(S, k, ...a); if (r.err) { beep('bad'); toast(r.err, 'err'); return r; }
  if (k === 'push' || k === 'finish') undo = k === 'push' ? [] : undo; else { undo.push(before); if (undo.length > 80) undo.shift(); }
  armed = null; if (r.warn) toast(r.warn, '', 'star'); store(); return r;
}
const onPlot = i => {
  sel = i; const p = S.plots[i], t = G.ripe(p) && (tool === 'water' || tool === 'plant') ? 'harvest' : tool; if (t === 'look') { beep('tap'); return render(); }
  const r = t === 'plant' ? run('plant', i, seed) : run(t, i);
  if (r.ok) { view.go(i); beep(t === 'water' ? 'water' : 'grow'); if (r.item) { view.pop(i, r.item); if (calm.matches) toast(`${G.name(r.item)} +${r.n}`, '', r.item); } } render();
};
const DO = {
  plot: i => onPlot(+i), tool(k) { tool = k; sel = null; beep('tap'); render(); }, seed(k) { seed = k; sel = null; beep('tap'); render(); },
  tab(k) { tab = k; armed = null; beep('tap'); render(); if (small.matches) window.scrollTo(0, 0); },
  clear: i => { const r = run('clear', +i); if (r.ok) toast(r.msg + '. 되돌리기로 취소할 수 있어요'); render(); },
  undo() { if (!undo.length) return toast('되돌릴 일이 없어요', 'err'); S = JSON.parse(undo.pop()); armed = null; beep('tap'); store(); render(); },
  accept(id) { const r = run('accept', +id); if (r.ok) { beep('grow'); toast('약속했어요', '', 'note'); } render(); },
  choose(id) { const r = run('choose', +id); if (r.ok) { beep('win'); toast(r.msg, '', 'fest'); } render(); },
  extend(id) { const r = run('extend', +id); if (r.ok) toast(r.msg); render(); if (dlgKind === 'end') { close(); endDlg0(); } },
  deliver(id) { const r = run('deliver', +id); if (r.ok) { beep('coin'); toast(r.msg, '', 'coin'); } render(); if (dlgKind === 'end') { close(); endDlg0(); } },
  care(k) { const r = run('care', k); if (r.ok) { beep('grow'); toast(r.msg, '', 'heart'); } render(); if (dlgKind === 'end') { close(); endDlg0(); } }, goto(k) { close(); DO.tab(k); }, animal(k) { const r = run('animal', k); if (r.ok) { beep('win'); toast(r.msg, '', 'heart'); } render(); },
  up(k) { const r = run('up', k); if (r.ok) { beep('win'); toast(r.msg, '', k.startsWith('field') ? 'field' : k); } render(); },
  sell(k) { const { b, g } = G.split(k); if (G.reserved(S, b) && g !== 0 && armed !== k) { armed = k; return render(); } const again = armed === k, r = run('sell', k); if (r.ok) beep('coin'); if (again && S.inv[k]) armed = k; render(); },
  craft(b) { const r = run('craft', b, herb); if (r.ok) { beep('push'); render(); craftDlg(); } else render(); },
  push() { const r = run('push'); if (r.ok) { beep(r.win ? 'win' : 'lose'); craftDlg(); render(); } },
  finish() { const r = run('finish'); if (r.ok) { beep('grow'); toast(r.msg, '', 'hammer'); close(); render(); } },
  end() { if (!busy) endDlg(); }, sleep: goNight, close: () => { close(); render(); }, menu: menuDlg, how: () => dialog('how', `<h2>이렇게 해요</h2>${HOW}<div class="foot"><span></span>${btn('close', '알겠어요')}</div>`),
  mute() { mute = !mute; store(); render(); menuDlg(); }, tip() { tip = false; store(); render(); }, tiptoggle() { tip = !tip; store(); render(); menuDlg(); },
  title: () => title(), resume: start, new: m => S && !S.over ? title(m) : fresh(m), 'new!': fresh,
  rewind(d) { S = JSON.parse(snaps[d]); rewound = true; for (const k in snaps) if (+k > +d) delete snaps[k]; undo = []; close(); store(); start(); },
};
const endDlg0 = () => { if (endCheck().length) endDlg(); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || busy) return; const inDlg = $('dlg').contains(b); if (inDlg && performance.now() - dlgAt < 350) return; if (!inDlg) opener = b.dataset.a; const [k, ...a] = b.dataset.a.split(' ');
  if (b.getAttribute('aria-disabled') === 'true' && ['choose', 'close'].includes(k)) return; DO[k](...a);
});
document.addEventListener('change', e => { if (e.target.id === 'herb') { herb = e.target.checked; render(); } });
document.addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter') return e.preventDefault(); if (!S || $('game').hidden || $('dlg').open || e.ctrlKey || e.metaKey || e.altKey || busy) return; const n = '12345'.indexOf(e.key); if (n >= 0) DO.tool(TOOLS[n][0]); else if (e.key === 'z') DO.undo(); });

let last = 0; function loop(t) { requestAnimationFrame(loop); if (t - last < 70 || document.hidden) return; last = t; if (!$('title').hidden) poster.draw(demo, t / 1000); else if (S && (!small.matches || tab === 'farm') && view.s) view.draw(S, t / 1000); }
let rz = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (!$('title').hidden) poster.size($('title').clientWidth); else render(); }); }); ro.observe(document.body);
function boot(d) { load(d && d.S ? d : null); if (d && d.S && d.live) start(); else title(); requestAnimationFrame(loop); }
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ ...pack(), live: !$('game').hidden }));
if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
window.__game = { get S() { return S; }, set S(v) { S = v; render(); } };
})();
