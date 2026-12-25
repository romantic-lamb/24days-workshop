// 화면과 입력. 규칙은 engine.js, 그림은 sprites.js, 풍경은 scene.js, 손놀림 게임은 mini.js
(function () {
'use strict';
const G = Game, $ = id => document.getElementById(id), { img } = Pix, J = G.josa, KEY = 'farmhouse2';
let S = null, U = { tab: 'farm', tool: 'hand', seed: 'wheat', st: 'mill', town: 'buy', book: 'story', dex: 'bread', mute: false, best: false, slow: true, len: 20 }, busy = false, paused = false, dusk = false, dlgAt = 0, mini = null, ac = null, opener = null, pressed = false, cur = null, hint = '', moved = false;
const view = new Scene($('cv')), poster = new Scene($('tcv'));
const small = matchMedia('(max-width: 899px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const TABS = [['farm', '밭', 'field'], ['order', '주문', 'note'], ['work', '작업장', 'hammer'], ['barn', '목장', 'hen0'], ['town', '장터', 'shop'], ['book', '일기', 'book']];
const TOOLS = [['hand', '손', 'hand'], ['water', '물', 'can'], ['plant', '씨앗', 'seed']];
const stIcon = k => k === 'dough' ? 'doughst' : k;
const btn = (a, t, cls = '', off = false, extra = '') => `<button class="btn ${cls}" data-a="${a}" ${off ? 'aria-disabled="true"' : ''} ${extra}>${t}</button>`;
const until = d => { const n = d - S.t; return n <= 0 ? '오늘까지' : n === 1 ? '내일까지' : `${n}일 남음`; }, dur = d => d < 1 ? `약 ${Math.max(1, Math.round(d * U.len))}분` : `${+d.toFixed(1)}일`;
const stars = q => q ? `<span role="img" aria-label="별 ${q}개">${[1, 2, 3].map(i => img(i <= q ? 'star' : 'star0', 1)).join('')}</span>` : '';
const nm = (b, a, c) => G.name(b) + J(G.name(b), a, c);

// 창고 물건을 급한 약속부터 나눠 준다. 두 약속이 같은 물건을 겹쳐 세지 않게 하는 표시용 계산
let AL = new Map(), free = {};
function allot() {
  AL = new Map(); const inv = { ...S.inv };
  for (const o of [...S.pr].sort((a, b) => a.dl - b.dl).concat(S.fest || [], S.wish || [])) AL.set(o.id, o.it.map(i => { let n = 0; for (const k of G.graded(i.b) ? [1, 2, 3].filter(q => q >= i.q).map(q => i.b + ':' + q) : [i.b]) { const t = Math.min(i.n - n, inv[k] || 0); if (t) { inv[k] -= t; n += t; } } return n; }));
  free = inv;
}
const ready = o => AL.has(o.id) && o.it.every((i, x) => AL.get(o.id)[x] >= i.n);

// ---------- 저장 ----------
const pack = () => ({ S, U });
function store() { if (S) try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch (e) { /* 저장소가 막힌 환경 */ } }
function unpack(d) { if (d && d.U && !(d.U.len >= 10)) d.U.len = 20; if (!d || !d.S || ![2, 3].includes(d.S.v)) return; moved = d.S.v === 2; S = G.convert(d.S); Object.assign(U, d.U); }
function load(hot) { unpack(hot); if (!S) try { unpack(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* 없거나 깨짐 */ } }
const oldSave = () => { try { return !!localStorage.getItem('gongbang24'); } catch (e) { return false; } };

// ---------- 소리와 알림 ----------
const NOTES = { tap: [[520, .05]], bad: [[190, .12]], grow: [[440, .05], [660, .07]], water: [[700, .04], [560, .06]], hit: [[240, .05]], coin: [[880, .06], [1175, .12]], win: [[523, .09], [659, .09], [784, .09], [1047, .2]], night: [[392, .12], [330, .12], [262, .2]], lose: [[330, .14], [262, .14], [196, .25]] };
function beep(k) {
  if (U.mute) return; try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); let t = ac.currentTime;
    for (const [f, d] of NOTES[k]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.035, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d * .85; }
  } catch (e) { /* 소리 없이 진행 */ }
}
function toast(t, cls = '', ic = '') { if (!t) return; const T = $('toast'); if ([...T.children].some(d => d.textContent === t)) return; const d = document.createElement('div'); d.className = cls; d.innerHTML = (ic && Pix.A[ic] ? img(ic, 1.5) : '') + `<span>${t}</span>`; T.append(d); while (T.children.length > 2) T.firstChild.remove(); setTimeout(() => d.remove(), 2800); }

// ---------- 주문 ----------
function wants(o) {
  const got = AL.get(o.id); return `<div class="want">${o.it.map((i, x) => { const h = got ? got[x] : Math.min(i.n, G.graded(i.b) ? [1, 2, 3].filter(q => q >= i.q).reduce((a, q) => a + (free[i.b + ':' + q] || 0), 0) : free[i.b] || 0), t = `${img(i.b)}<span><b>${G.name(i.b)}</b> ${h}/${i.n}${i.q > 1 ? ` ${stars(i.q)} 이상` : ''}</span>`; return G.RECIPES[i.b] ? `<button class="${h >= i.n ? 'ok' : ''}" data-a="recipe ${i.b}" aria-label="${G.name(i.b)} ${i.n}개 만드는 법">${t}</button>` : `<span class="w ${h >= i.n ? 'ok' : ''}">${t}</span>`; }).join('')}</div>`;
}
function orderCard(o, mine) {
  if (o.wish) return `<article class="box card fest"><div class="row"><span class="face">${img('heart', 3)}</span><div><h3>마을 부탁</h3><p>기한이 없어요.${o.deco ? ` 들어주면 농장에 <b>${o.deco}</b>${J(o.deco, '이', '가')} 생겨요` : ''}</p></div><span class="pay">${img('coin', 1.5)}${o.pay}</span></div>${wants(o)}<div class="foot"><span class="mini">평판 +${o.rep}</span>${btn('deliver ' + o.id, '가져다주기', 'red', !G.canDeliver(S, o))}</div></article>`;
  if (o.fest) return `<article class="box card fest"><div class="row"><span class="face">${img('fest', 2)}</span><div><h3>${G.SEASONS[G.season(S)]} 축제 주문</h3><p>계절이 끝날 때까지 (${until(o.exp)}). 못 채워도 벌은 없어요</p></div><span class="pay">${img('coin', 1.5)}${o.pay}</span></div>${wants(o)}<div class="foot"><span class="mini">평판 +${o.rep}</span>${btn('deliver ' + o.id, '납품하기', 'red', !G.canDeliver(S, o))}</div></article>`;
  const K = G.CLIENTS[o.cl], can = G.canDeliver(S, o), full = S.pr.length >= G.slots(S);
  return `<article class="box card ${mine ? 'mine' : ''}"><div class="row"><span class="face">${img(o.cl, 2)}</span><div><h3>${K.n}</h3><p>${mine ? `<b class="${o.dl - S.t <= 1 ? 'bad' : ''}">${until(o.dl)}</b>` : `맡으면 ${dur(o.dur)} 안에`}</p></div><span class="pay">${img('coin', 1.5)}${o.pay}</span></div>
  ${mine ? '' : `<p class="mini">${K.say[o.say]}</p>`}${wants(o)}${mine && can && !ready(o) ? '<p class="bad">줄 수는 있지만 더 급한 약속의 몫이에요</p>' : ''}
  <div class="foot">${mine ? btn('drop ' + o.id, '포기 (평판 -3)', 'plain') + btn('deliver ' + o.id, '납품하기', 'red', !can) : `<span class="mini">${o.exp <= S.t ? '오늘까지만' : dur(o.exp - S.t) + ' 더'} 붙어 있어요. 평판 +${o.rep}</span>` + btn('accept ' + o.id, full ? '약속이 꽉 찼어요' : '맡기', '', full)}</div></article>`;
}
const P = {};
P.order = () => `<div class="row"><div><h2>주문 게시판</h2><p>평판 ${S.rep}. ${G.rank(S)}등급 마을 농장${S.streak > 1 ? `. ${S.streak}번 연속 납품해서 +${Math.min(20, S.streak * 2)}%` : ''}</p></div></div>
  ${S.fest ? orderCard(S.fest, true) : ''}${S.wish ? orderCard(S.wish, true) : ''}
  ${S.pr.length ? `<h3>맡은 약속 ${S.pr.length}/${G.slots(S)}</h3>` + [...S.pr].sort((a, b) => a.dl - b.dl).map(o => orderCard(o, true)).join('') : ''}
  <h3>새로 붙은 주문</h3>${S.board.length ? S.board.map(o => orderCard(o)).join('') : '<p>지금은 비어 있어요. 조금 있으면 새 주문이 붙어요.</p>'}`;

// ---------- 작업장 ----------
function lacks(b, n = 1) { const out = []; for (const i in G.RECIPES[b].in) { const m = G.RECIPES[b].in[i] * n - G.count(S, i); if (m > 0) out.push([i, m]); } return out; }
function ingr(i, need) {
  const h = G.count(S, i), ok = h >= need, t = `${img(i, 1.5)}<span>${G.name(i)} ${h}/${need}</span>`;
  const go = G.GOODS[i] && !G.RECIPES[i] ? ['goods ' + i, '사러 가기'] : G.RECIPES[i] ? ['recipe ' + i, '만드는 법'] : null; return go ? `<button class="${ok ? 'ok' : ''}" data-a="${go[0]}" aria-label="${G.name(i)} ${h}/${need} ${go[1]}">${t}</button>` : `<span class="w ${ok ? 'ok' : ''}">${t}</span>`;
}
function recipeCard(b) {
  const R = G.RECIPES[b], m = G.maxMake(S, b), L = lacks(b), shop = L.filter(([i]) => G.GOODS[i]), cost = shop.reduce((a, [i, n]) => a + G.GOODS[i][1] * n, 0), sk = S.skill[b] || 0, full = R.at === 'jar' && S.jars.length >= 1 + S.st.jar * 2;
  return `<article class="box card" id="r-${b}"><div class="row">${img(b, 2.5)}<div><h3>${G.name(b)}${R.out > 1 ? ` x${R.out}` : ''}</h3><p class="mini">창고 ${G.count(S, b)}개. ${G.graded(b) ? `별 둘이면 ${G.price(S, b + ':2')}전` : `${G.price(S, b)}전`}${R.wait ? `. ${dur(R.wait)} 익혀요` : ''}</p></div>${S.hot === b ? '<span class="tag hot">오늘 비싸요</span>' : ''}</div>
  <div class="want">${Object.entries(R.in).map(([i, n]) => ingr(i, n)).join('')}</div>
  <div class="foot">${shop.length ? btn('fill ' + b, `모자란 ${shop.map(([i]) => G.name(i)).join(', ')} 사기 ${cost}전`, 'plain', S.gold < cost) : `<span class="mini">${!G.graded(b) ? '' : sk >= 10 ? '달인이에요' : sk >= 4 ? `달인까지 ${sk}/10` : `손에 익기까지 ${sk}/4`}</span>`}${btn('make ' + b, full ? '빈 장독이 없어요' : m ? `만들기 (${m}번까지)` : '재료가 모자라요', '', !m || full)}</div></article>`;
}
P.work = () => {
  const k = U.st, D = G.STATIONS[k], lv = S.st[k] || 0, u = lv && lv < 3 ? G.upCost(S, k) : null;
  return `<h2>작업장</h2><div class="sts">${Object.keys(G.STATIONS).map(s => `<button data-a="st ${s}" aria-pressed="${s === k}" class="${S.st[s] ? '' : 'off'}">${img(stIcon(s), 1.5)}<small>${{ loom: '베틀' }[s] || G.STATIONS[s].n}</small></button>`).join('')}</div>
  <div class="box card ${lv ? '' : 'lock'}"><div class="row">${img(stIcon(k), 3)}<div><h3>${D.n}${lv ? ` ${lv}단계` : ''}</h3><p>${D.d}</p><p class="mini">${lv ? `한 번에 ${G.batch(S, k)}번 몫까지` : '아직 없는 작업대예요'}</p></div></div>
  ${!lv ? `<div class="foot"><span></span>${btn('station ' + k, `들이기 ${D.cost}전`, 'red', S.gold < D.cost)}</div>` : u ? `<div class="foot"><span class="mini">손보기: ${needs(u.need)}</span>${btn('station ' + k, `손보기 ${u.cost}전`, 'plain', S.gold < u.cost || G.lackOf(S, u.need).length > 0)}</div>` : ''}</div>
  ${k === 'jar' && S.jars.length ? `<h3>익는 중 ${S.jars.length}/${1 + S.st.jar * 2}</h3><div class="grid">${S.jars.map(j => `<div class="box card">${img('jar', 2.5)}<h3>${G.name(j.b)} ${j.n}개</h3>${j.t > 0 ? `<p>${dur(j.t)} 뒤에 익어요</p>` : btn('unjar ' + j.id, '꺼내기', 'red')}</div>`).join('')}</div>` : ''}
  ${Object.keys(G.RECIPES).filter(b => G.RECIPES[b].at === k).map(b => lv ? recipeCard(b) : `<div class="box card lock row">${img(b)}<div><b>${G.name(b)}</b><p class="mini">${Object.entries(G.RECIPES[b].in).map(([i, n]) => `${G.name(i)} ${n}`).join(', ')}</p></div></div>`).join('')}`;
};
const needs = n => Object.entries(n || {}).map(([i, c]) => `${G.name(i)} ${G.count(S, i)}/${c}`).join(', ');

// ---------- 목장 ----------
P.barn = () => `<div class="row"><div><h2>목장</h2><p>식구 ${S.an.length}/${G.stalls(S)}. 사료 ${S.inv.feed || 0}개</p></div>${S.an.length > 1 ? btn('tend', '모두 돌보기', 'red', !S.an.some(a => a.full || !a.pet)) : ''}${btn('buy feed 5', `사료 5개 ${G.GOODS.feed[1] * 5}전`, 'plain', S.gold < G.GOODS.feed[1] * 5)}</div><p class="mini">사료는 배고플 때 알아서 먹어요. 쓰다듬기는 하루 한 번. 친해지면 하나씩 더 줘요. 맷돌로 밀 1개를 갈아 2개를 만들 수도 있어요.</p>
  ${S.an.length ? `<div class="grid">${S.an.map(a => { const A = G.ANIMALS[a.k], rest = a.k === 'bee' && G.season(S) === 3; return `<div class="box card">${img(a.k + '0', 2)}<h3>${a.n}</h3><p class="mini">${a.full ? '다 됐어요!' : rest ? '겨울잠 자는 중' : a.cry ? '<span class="bad">배고파요</span>' : `${G.name(A.g)}까지 ${dur(A.t - a.t)}`}</p><div class="bar" style="width:100%"><i class="full" style="width:${Math.round(a.love / 5) * 5}%"></i></div>${a.full ? btn('animal ' + a.id, `${img(A.g, 1.5)}거두기`, 'red') : btn('animal ' + a.id, a.pet ? '기분 좋아요' : `${img('heart', 1)}쓰다듬기`, 'plain', !!a.pet)}</div>`; }).join('')}</div>` : ''}
  <h3>새 식구 들이기</h3><div class="grid">${Object.keys(G.ANIMALS).map(k => { const A = G.ANIMALS[k], c = G.anCost(S, k), n = S.an.filter(a => a.k === k).length, full = S.an.length >= G.stalls(S); return `<div class="box card">${img(k + '0', 2)}<h3>${A.n}</h3><p class="mini">${dur(A.t)}마다 ${G.name(A.g)} ${A.out}개</p>${btn('buyAnimal ' + k, n >= 3 ? '셋 다 있어요' : full ? '자리가 없어요' : `데려오기 ${c}전`, '', n >= 3 || full || S.gold < c)}</div>`; }).join('')}</div>`;

// ---------- 장터 ----------
const SUB = (cur, act, list) => `<div class="subs">${list.map(([k, n]) => `<button data-a="${act} ${k}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
P.town = () => {
  let h = `<h2>장터</h2>${SUB(U.town, 'town', [['buy', '잡화점'], ['sell', '팔기'], ['fix', '농장 고치기']])}`;
  if (U.town === 'buy') return h + `<p>집에서 만들 수 없는 재료를 팔아요. 설탕과 사료는 직접 만들면 더 싸요.</p><div class="grid">${Object.keys(G.GOODS).map(k => { const [n, c] = G.GOODS[k]; return `<div class="box card" id="g-${k}">${img(k, 2.5)}<h3>${n}</h3><p class="mini">창고 ${S.inv[k] || 0}개</p>${btn(`buy ${k} 1`, `1개 ${c}전`, '', S.gold < c)}${btn(`buy ${k} 5`, `5개 ${c * 5}전`, 'plain', S.gold < c * 5)}</div>`; }).join('')}</div>`;
  if (U.town === 'fix') return h + `<p>통나무는 밭 위 나무에서, 돌은 바위에서 나와요. 판자는 목공대에서 켜요.</p>` + Object.keys(G.FIX).map(k => { const F = G.FIX[k], done = S.fix[k], wait = F.after && !S.fix[F.after], l = G.lackOf(S, F.need); return `<div class="box card ${done ? 'mine' : ''}"><div class="row">${img(k, 2.5)}<div><h3>${F.n}</h3><p>${F.d}</p>${done ? '' : F.need ? `<p class="mini">${needs(F.need)}</p>` : ''}</div></div>${done ? '<p class="good">다 고쳤어요</p>' : `<div class="foot"><span class="bad">${wait ? '먼저 헛간을 고쳐요' : l.length ? l.join(', ') + ' 모자라요' : ''}</span>${btn('fix ' + k, `${k === 'axe' || k === 'pick' ? '사기' : '고치기'} ${F.cost}전`, '', wait || l.length > 0 || S.gold < F.cost)}</div>`}</div>`; }).join('');
  const L = Object.keys(S.inv).filter(k => { const b = G.split(k).b; return G.ITEMS[b].k !== 'shop' && b !== 'feed'; }).sort((a, b) => G.price(S, b) - G.price(S, a));
  return h + `<p>같은 걸 계속 팔면 값이 떨어지고, 며칠 지나면 돌아와요.${S.hot ? ` 오늘은 <b>${nm(S.hot, '이', '가')}</b> 절반 더 비싸요.` : ''}</p>` + (L.length ? `<ul class="box card sell">${L.map(k => { const { b, q } = G.split(k), n = S.inv[k], f = free[k] || 0, m = S.mk[b] ?? 1; return `<li>${img(b)}<span class="nm"><b>${G.name(b)}</b> ${stars(q)}<br><span class="mini">${n}개${f < n ? `, 약속 몫 ${n - f}개` : ''}</span> <span class="${m < .8 ? 'bad' : ''}">${G.price(S, k)}전</span>${S.hot === b ? ' <span class="tag hot">인기</span>' : ''}</span>${btn('sell ' + k + ' 1', '1개', '', !f)}${btn('sell ' + k + ' 5', '5개', 'plain', f < 2)}</li>`; }).join('')}</ul>` : '<p>아직 팔 물건이 없어요.</p>');
};

// ---------- 일기 ----------
function tree(b, n = 1, top) { const R = G.RECIPES[b]; const src = !R ? (G.CROPS[b] ? `${G.CROPS[b].s.map(s => G.SEASONS[s]).join(', ')} 작물` : G.GOODS[b] ? '잡화점' : b === 'log' ? '나무 베기' : G.BASIC[b] ? G.ANIMALS[Object.keys(G.ANIMALS).find(k => G.ANIMALS[k].g === b)]?.n || '' : '') : G.STATIONS[R.at].n; return `<li><span>${img(b, top ? 2 : 1.5)}<b>${G.name(b)}</b>${top ? '' : ` ${n}개`} <span class="mini">${src}</span></span>${R && !(G.GOODS[b] && !top) ? `<ul class="tree">${Object.entries(R.in).map(([i, c]) => tree(i, c)).join('')}</ul>` : ''}</li>`; }
P.book = () => {
  const due = G.due(S); let h = `<h2>일기장</h2>${SUB(U.book, 'book', [['story', '이야기'], ['dex', '만드는 법'], ['cal', '작물 달력']])}`;
  if (U.book === 'dex') { const b = U.dex; return h + `<div class="box card"><ul class="tree">${tree(b, 1, true)}</ul><div class="foot"><span class="mini">${G.tier[b]}단계 가공품. ${(S.best || {})[b] ? `지금까지 ${stars(S.best[b])}` : S.cnt['m_' + b] ? '만들어 봤어요' : '아직 안 만들어 봤어요'}</span>${btn('recipe ' + b, '작업대로 가기')}</div></div><p>${Object.keys(G.RECIPES).length}가지 중 <b>${G.kinds(S, 'm_')}가지</b>를 만들어 봤어요. 열 가지마다 선물이 있어요.</p><div class="dex">${Object.keys(G.RECIPES).sort((x, y) => G.tier[x] - G.tier[y]).map(k => `<button data-a="dex ${k}" aria-pressed="${k === b}" class="${S.cnt['m_' + k] ? '' : 'no'}" aria-label="${G.name(k)}" title="${G.name(k)}">${img(k)}</button>`).join('')}</div>`; }
  if (U.book === 'cal') return h + `<p>제철이면 다 거두고, 옆 계절이면 4분의 3, 반대 계절이면 절반만 거둬요. 밭이 촉촉할 때만 자라요.</p><div class="box card"><table class="cal"><tr><th>작물</th>${G.SEASONS.map(s => `<th>${s}</th>`).join('')}<th>자라는 때</th></tr>${Object.keys(G.CROPS).map(c => { const C = G.CROPS[c]; return `<tr><td>${img(c, 1.5)} ${C.n}</td>${[0, 1, 2, 3].map(s => `<td class="c ${C.s.includes(s) ? 'on' : ''} ${s === G.season(S) ? 'now' : ''}">${C.s.includes(s) ? '제철' : ''}</td>`).join('')}<td>${dur(C.t)}${C.re ? ', 세 번' : ''}</td></tr>`; }).join('')}</table></div>`;
  const c = G.CHAPTERS[S.ch];
  return h + `${c ? `<div class="box card mine"><h3>${S.ch + 1}. ${c.n}</h3><p>${c.d}</p><div class="foot"><span>${Math.min(...c.p(S)).toLocaleString()}/${c.p(S)[1].toLocaleString()}</span><span>다 하면 ${c.gold}전</span></div></div>` : '<div class="box card mine"><h3>일기를 끝까지 채웠어요</h3><p>농장은 계속돼요. 하고 싶은 만큼 머물러요.</p></div>'}
  <div class="box card"><div class="row">${img('house', 2.5)}<div><h3>농장 빚 ${S.debt.toLocaleString()}전</h3><p>${S.over ? '다 갚았어요. 이제 정말 우리 집이에요.' : due ? `이번 계절에 ${due.toLocaleString()}전을 갚아야 해요. 계절이 끝날 때 가진 돈에서 빠져나가고, 모자라면 이자 15%가 붙고 평판이 12 떨어져요.` : '이번 계절 몫은 다 갚았어요. 더 갚으면 빚이 빨리 끝나요.'}</p></div></div>${S.over ? '' : `<div class="foot">${btn('repay 100', '100전 갚기', 'plain', !S.gold)}${btn('repay 1000', '1,000전 갚기', 'plain', S.gold < 1000)}${due ? btn('repay ' + due, '이번 몫 다 갚기', 'red', S.gold < due) : ''}</div>`}</div>
  <div class="box card"><h3>지난 이야기</h3><ul class="story">${G.CHAPTERS.slice(0, S.ch).map(c => `<li>${img('star', 1)}<span>${c.n}</span></li>`).join('') || '<li>아직 첫 장이에요.</li>'}</ul></div>
  <div class="box card"><h3>기록</h3><p>거둔 작물 ${S.cnt.harvest || 0}, 만든 물건 ${S.cnt.make || 0}, 별 셋 ${S.cnt.star3 || 0}, 납품 ${S.cnt.done || 0}, 번 돈 ${(S.cnt.earn || 0).toLocaleString()}전</p></div>`;
};

// ---------- 그리기 ----------
const memo = {};
function put(id, h) { if (memo[id] === h) return; memo[id] = h; const el = $(id), a = document.activeElement, f = a && el.contains(a) && a.dataset.a, sl = el.scrollLeft; el.innerHTML = h; el.scrollLeft = sl; if (f) { const n = [...el.querySelectorAll('[data-a]')].find(x => x.dataset.a === f); if (n) n.focus({ preventScroll: true }); } }
function hud() {
  const due = G.due(S), left = G.seasonLeft(S), low = !S.over && due > S.gold && left <= 3, W = (k, l) => `<span role="img" title="${l} ${G.WEATHER[k]}" aria-label="${l} ${G.WEATHER[k]}">${img(k, 1.5)}</span>`;
  put('hud', `<div><span class="day">${Math.floor(G.seasonNo(S) / 4) + 1}년 ${G.SEASONS[G.season(S)]} ${G.sday(S)}일</span></div><div>${W(S.wx, '오늘')}<span class="word">${G.WEATHER[S.wx]}, 내일</span>${W(S.wx2, '내일')}</div>
  <div aria-label="가진 돈 ${S.gold}전">${img('coin', 1.5)}<span class="num">${S.gold.toLocaleString()}</span></div><div aria-label="평판 ${S.rep}">${img('heart', 1.5)}<span class="num">${S.rep}</span></div>
  ${S.over ? '' : `<button class="debt ${low ? 'bad' : ''}" data-a="go book story">${img('house', 1.5)}<span><b>${due ? `갚을 돈 ${due.toLocaleString()}전` : '이번 몫 끝'}</b> ${left === 1 ? '오늘 밤' : dur(left) + ' 남음'}</span></button>`}
  <div class="acts"><div class="clock" role="img" aria-label="하루가 얼마나 지났는지"><i data-day style="width:${(S.clock || 0) * 100}%"></i></div>${btn('pause', img(paused ? 'play' : 'pause', 1.5), paused ? 'on ico' : 'plain ico', false, `aria-pressed="${paused}" aria-label="시간 멈추기" title="시간 멈추기"`)}${btn('sleep', img('moon', 1.5) + '잠자기', 'red bed')}${btn('menu', img('sign', 1.5), 'plain ico', false, 'aria-label="메뉴" title="메뉴"')}</div>`);
  const L = [...S.pr].sort((a, b) => a.dl - b.dl); $('strip').classList.toggle('empty', !L.length); put('strip', L.length ? L.map(o => `<button data-a="tab order" class="${ready(o) ? 'ok' : o.dl - S.t <= 1 ? 'now' : ''}">${img(o.cl, 1.5)}${o.it.map((i, x) => `${img(i.b, 1.5)}<span>${AL.get(o.id)[x]}/${i.n}</span>`).join('')}<b>${ready(o) ? '준비 끝 ' : ''}${until(o.dl)}</b></button>`).join('') : '<span class="none">맡은 약속이 없어요. 주문 게시판을 보세요</span>');
  const c = G.CHAPTERS[S.ch]; put('guide', c && (S.ch < 9 || U.tab === 'farm') ? `<button class="box" data-a="go book story">${img('book', 1.5)}<span>${c.d}</span><em><b>${Math.min(...c.p(S)).toLocaleString()}/${c.p(S)[1].toLocaleString()}</b></em></button>` : '');
}
function tabs() {
  const n = { order: S.pr.filter(ready).length || S.board.length, barn: S.an.filter(a => a.full || a.cry).length, work: S.jars.filter(j => j.t <= 0).length };
  put('tabs', TABS.map(([k, t, i]) => `<button data-a="tab ${k}" aria-current="${U.tab === k}">${img(i, i === 'hen0' ? 1 : 1.5)}<span>${t}</span>${n[k] ? `<em>${n[k]}</em>` : ''}</button>`).join(''));
  put('tools', TOOLS.map(([k, t, i]) => `<button data-a="tool ${k}" aria-pressed="${U.tool === k}">${img(i, 2)}<span>${k === 'plant' ? G.name(U.seed) + ' 심기' : k === 'water' ? '물 주기' : '손으로'}</span></button>`).join('') + (small.matches ? `<button data-a="sleep" class="bed">${img('moon', 2)}<span>잠자기</span></button>` : ''));
  $('seeds').hidden = U.tool !== 'plant'; put('seeds', U.tool !== 'plant' ? '' : Object.keys(G.CROPS).sort((a, b) => G.fit(S, b) - G.fit(S, a) || G.CROPS[a].seed - G.CROPS[b].seed).map(c => { const f = G.fit(S, c); return `<button data-a="seed ${c}" aria-pressed="${U.seed === c}" class="${f < 1 || S.gold < G.CROPS[c].seed ? 'off' : ''}">${img(c, 2)}<b>${G.name(c)} ${G.CROPS[c].seed}전</b><small>${dur(G.CROPS[c].t)}, ${G.yieldOf(S, c)}개${f < 1 ? '<br><span class="x">제철 아님</span>' : G.CROPS[c].re ? '<br><span class="x">세 번 거둬요</span>' : ''}</small></button>`; }).join(''));
  const H = { hand: '잡초를 뽑고, 익은 작물을 거두고, 나무를 베어요. 옆으로 쓸어도 돼요.', water: '물방울이 뜬 칸에 물을 줘요. 쓸면 한 줄이 금방이에요.', plant: '씨앗값은 심을 때 내요. 심고 나면 물을 줘야 자라요.' }; $('hint').className = hint ? 'say' : ''; if ($('hint').textContent !== (hint || H[U.tool])) $('hint').textContent = hint || H[U.tool];
}
function resize() { const v = $('view'); if (!v.clientWidth) return; const top = v.getBoundingClientRect().top + scrollY; view.size(v.clientWidth, small.matches ? innerHeight - top - 78 - 102 : Math.max(436, innerHeight - 250), small.matches); view.bg = null; }
function render() {
  if (!S || $('game').hidden) return; if (!small.matches && U.tab === 'farm') U.tab = 'order'; document.body.dataset.tab = U.tab; document.body.dataset.tool = U.tool; allot(); hud(); tabs(); if (U.tab !== 'farm') put('panel', P[U.tab]());
}

// ---------- 대화 상자 ----------
function dialog(kind, h) { dlgAt = performance.now(); const d = $('dlg'); d.innerHTML = h; if (!d.open) d.showModal(); d.scrollTop = 0; const f = d.querySelector('[autofocus],.btn.red,.btn:not([aria-disabled=true])'); if (f) f.focus(); }
function close() { if (mini) { mini.kill(); mini = null; } if ($('dlg').open) $('dlg').close(); const o = opener && document.querySelector(`#game [data-a="${CSS.escape(opener)}"]`); if (o) o.focus({ preventScroll: true }); else if (!small.matches && !$('game').hidden) $('cv').focus({ preventScroll: true }); }
$('dlg').addEventListener('close', () => { if (pend) { if (pend === 'news') S.news = null; else if (pend === 'report') S.report = null; else S.over = 2; pend = null; store(); } if (mini) { mini.kill(); mini = null; } });
let mk = null;
function makeDlg(b) { const R = G.RECIPES[b], m = G.maxMake(S, b); if (!mk || mk.b !== b) mk = { b, n: m }; mk.n = Math.max(1, Math.min(m, mk.n)); const g = G.STATIONS[R.at].g, sk = G.skilled(S, b), hasQ = Object.keys(R.in).some(G.graded);
  dialog('make', `<h2>${G.name(b)} 만들기</h2><div class="want">${Object.entries(R.in).map(([i, n]) => `<span class="w ok">${img(i, 1.5)}${G.name(i)} ${n * mk.n}</span>`).join('')}</div><div class="step">${btn('num -1', '-', 'plain ico', mk.n <= 1, 'aria-label="하나 줄이기"')}<span class="num">${mk.n}</span>${btn('num 1', '+', 'plain ico', mk.n >= m, 'aria-label="하나 늘리기"')}<span>${mk.n * R.out}개 나와요</span></div>
  ${hasQ ? `<label class="chk"><input type="checkbox" id="best" ${U.best ? 'checked' : ''}> 별 많은 재료부터 쓰기 (점수가 올라요)</label>` : ''}<p><b>${Mini.HELP[g][0]}</b>. ${Mini.HELP[g][1]}.</p>${G.graded(b) ? '<p class="mini">잘할수록 별이 늘어요. 별 하나 1배, 둘 1.35배, 셋 1.8배 값이에요.</p>' : '<p class="mini">별이 붙지 않는 재료라 편하게 해도 돼요.</p>'}
  <div class="foot">${btn('close', '닫기', 'plain')}${btn('quick', '손놀림 없이' + (G.graded(b) ? ` (별 ${G.master(S, b) ? '셋' : sk ? '둘' : '하나'})` : ''), 'plain')}${btn('begin', '시작하기', 'red wide', false, 'autofocus')}</div>`); }
function miniDlg() { const b = mk.b, R = G.RECIPES[b], g = G.STATIONS[R.at].g; dialog('mini', `<h2>${G.name(b)}</h2><canvas id="mini" aria-label="손놀림 게임"></canvas><p id="mmsg" aria-live="polite"></p>${g === 'weave' ? `<div class="keys">${['←', '↑', '→'].map((t, i) => `<button class="btn" data-k="${i}" aria-label="${['왼쪽', '위', '오른쪽'][i]}">${t}</button>`).join('')}</div>` : ''}<div class="foot"><span></span>${btn('close', '그만두기', 'plain')}</div>`); if (document.activeElement) document.activeElement.blur(); const cv = $('mini'); mini = new Mini(cv, g, Math.min(4, G.tier[b]), b, s => { mini.kill(); mini = null; finish(s); }, beep, U.slow); for (const k of document.querySelectorAll('[data-k]')) { k.addEventListener('pointerdown', e => { e.preventDefault(); mini && mini.key(+k.dataset.k); }); k.addEventListener('click', e => { if (e.detail === 0 && mini) mini.key(+k.dataset.k); }); } }
function finish(score, quick) {
  const b = mk.b, r = act('craft', b, mk.n, score, U.best, quick); if (!r.ok) { close(); return render(); } beep(r.q === 3 ? 'win' : 'grow'); render(); const R = G.RECIPES[b], more = G.maxMake(S, b) && !(R.at === 'jar' && S.jars.length >= 1 + S.st.jar * 2);
  dialog('done', `<h2>${['', '조금 서툴렀어요', '잘 만들었어요', '최고예요!'][r.q] || '다 됐어요'}</h2><div class="made q${r.q}">${img(b, 4)}<p>${stars(r.q)} <b>${G.name(b)} ${r.n}개</b></p>${quick ? '' : `<p>손놀림 ${score}점${r.bonus ? `, 재료 덕분에 +${r.bonus}` : ''}${S.st[R.at] > 1 ? `, 작업대 +${(S.st[R.at] - 1) * 3}` : ''}</p>`}</div>${r.learned ? '<p class="good"><b>손에 익었어요!</b> 이제 손놀림 없이 만들어도 별 ' + (r.learned === 3 ? '셋' : '둘') + '이에요.</p>' : ''}${R.wait ? `<p>장독대에서 ${dur(R.wait)} 익으면 꺼낼 수 있어요.</p>` : r.q && r.q < 3 && !quick ? '<p class="mini">82점부터 별 셋, 50점부터 별 둘이에요.</p>' : ''}<div class="foot">${btn('make ' + b, '더 만들기', 'plain', !more)}${btn('close', '좋아요', 'red')}</div>`);
}
const HOW = `<ul class="how"><li>${img('moon', 1.5)}<span>하루는 천천히 저절로 흘러요. 해가 지면 다음 날이 되고, 일찍 끝났으면 잠자기로 넘겨도 돼요. 하루 길이는 메뉴에서 바꿔요. 행동력은 없어요.</span></li><li>${img('hand', 1.5)}<span>밭에서 잡초를 치우고 씨앗을 심고 물을 줘요. 옆으로 쓸면 여러 칸을 한 번에 해요.</span></li><li>${img('hammer', 1.5)}<span>작업대마다 손놀림이 달라요. 밀은 밀가루로, 반죽으로, 빵으로 이어져요. 단계를 거칠수록 비싸요.</span></li><li>${img('shop', 1.5)}<span>소금, 이스트, 유리병처럼 집에서 못 만드는 건 장터 잡화점에서 사요.</span></li><li>${img('note', 1.5)}<span>주문은 며칠 안에 가져다주기로 약속하는 거예요. 날짜를 넘기면 평판이 조금 떨어져요.</span></li><li>${img('house', 1.5)}<span>계절이 끝날 때마다 빚을 나눠 갚아요. 못 갚아도 게임은 끝나지 않지만 이자가 붙어요.</span></li></ul>`;
function menuDlg() { dialog('menu', `<h2>메뉴</h2><p>놀이는 이 기기에 저절로 저장돼요.</p><div class="foot">${btn('how', '하는 법', 'plain')}${btn('mute', U.mute ? '소리 켜기' : '소리 끄기', 'plain')}${btn('len', `하루 길이: ${U.len}분`, 'plain')}${btn('slow', '손놀림: ' + (U.slow ? '느긋하게' : '빠르게'), 'plain')}${btn('title', '첫 화면', 'plain')}${btn('close', '돌아가기', 'red')}</div>`); }
function reportDlg(r) { beep(r.miss ? 'lose' : 'win'); const s = G.SEASONS[r.n % 4]; dialog('report', `<h2>${s}${J(s, '이', '가')} 지났어요</h2><ul><li>${img('coin', 1.5)}번 돈 ${r.inc.toLocaleString()}전</li><li>${img('note', 1.5)}납품 ${r.done}번, 놓친 약속 ${r.fail}번</li><li>${img('house', 1.5)}갚은 돈 ${r.paid.toLocaleString()}전</li></ul>${r.miss ? `<p class="bad">${r.miss.toLocaleString()}전이 모자라 이자 ${r.fee.toLocaleString()}전이 붙었어요. 다음 계절 몫도 조금 늘어요.</p>` : '<p class="good">이번 몫을 잘 갚았어요.</p>'}<p>${S.over ? '' : `이번 계절엔 ${G.due(S).toLocaleString()}전이에요. `}${G.SEASONS[G.season(S)]} 제철: ${Object.keys(G.CROPS).filter(c => G.CROPS[c].s.includes(G.season(S))).map(G.name).join(', ')}</p><div class="foot"><span>남은 빚 ${S.debt.toLocaleString()}전</span>${btn('close', G.SEASONS[G.season(S)] + ' 시작하기', 'red')}</div>`); }
function freeDlg() { beep('win'); dialog('free', `<h2>다시, 우리 집</h2><div class="made q3">${img('bighouse', 3)}</div><p>빚을 모두 갚았어요. 풀밭이던 농장이 할머니가 가꾸던 모습으로 돌아왔어요.</p><p>${G.seasonNo(S) + 1}번째 계절, 납품 ${S.cnt.done || 0}번, 만든 물건 ${S.cnt.make || 0}개. 농장은 이대로 계속돼요.</p><div class="foot"><span></span>${btn('close', '계속 살기', 'red')}</div>`); }

// ---------- 첫 화면 ----------
const demo = G.create(7, 'norm'); demo.t = 2; demo.fix = { house: 1, barn1: 1, well: 1, stall: 1 }; demo.plots.forEach((p, i) => { const c = Object.keys(G.CROPS); p.ob = null; p.c = c[i * 5 % 14]; p.g = i % 5 ? 99 : 1; p.w = 1; }); demo.an = ['hen', 'goat', 'sheep', 'pig', 'bee'].map((k, i) => ({ id: i, k, n: '', love: 50, fed: 1 }));
let asked = null;
function title(ask) {
  asked = ask; if (ask == null) close(); $('game').hidden = true; $('title').hidden = false; poster.size($('title').clientWidth, 440); const go = S && !ask;
  $('tbox').innerHTML = ask ? `<p>지금 하던 농장(${Math.floor(G.seasonNo(S) / 4) + 1}년 ${G.SEASONS[G.season(S)]})이 지워져요. 새로 시작할까요?</p><div class="foot">${btn('title', '돌아가기', 'plain')}${btn('new! ' + ask, '새로 시작하기', 'red')}</div>`
    : `<p>오래 비워 둔 할머니의 농장에 돌아왔어요. 남은 건 낡은 손 도구와 농장 빚이에요. 기르고, 빻고, 굽고, 담가서 농장을 되살려 보세요.</p>${go ? btn('resume', `이어서 하기 (${Math.floor(G.seasonNo(S) / 4) + 1}년 ${G.SEASONS[G.season(S)]} ${G.sday(S)}일)`, 'red') : ''}
    <div class="modes">${[['easy', '빚 절반, 기한 넉넉'], ['norm', '기한을 챙겨야 해요'], ['hard', '빚도 기한도 빠듯']].map(([m, d]) => btn('new ' + m, `<b>${G.MODES[m].n}</b><small>${d}</small>`, m === 'norm' && !go ? 'red' : m === 'norm' ? '' : 'plain')).join('')}</div>${btn('how', '하는 법', 'plain')}${oldSave() ? '<p>전에 하던 24일짜리 판은 <a href="classic/index.html">여기서 이어 할 수 있어요</a></p>' : ''}`;
}
function start() { close(); $('title').hidden = true; $('game').hidden = false; for (const k in memo) delete memo[k]; render(); resize(); window.scrollTo(0, 0); if (moved) { moved = false; store(); dialog('moved', `<h2>하루가 길어졌어요</h2><p>이제 하루가 천천히 흘러요. 하던 농장은 돈, 창고, 작업대, 동물까지 그대로예요.</p><p>맡았던 주문은 벌 없이 비우고 새 주문을 붙였어요.</p><div class="foot"><span></span>${btn('close', '알겠어요', 'red')}</div>`); } }
function fresh(m) { S = G.create(Math.random() * 2 ** 31 | 0, m); Object.assign(U, { tab: 'farm', tool: 'hand', st: 'mill', seed: 'wheat', town: 'buy', book: 'story' }); cur = null; moved = false; store(); start(); }

// ---------- 입력 ----------
function act(k, ...a) { const r = G.act(S, k, ...a); if (r.err) { beep('bad'); toast(r.err, 'err'); } else store(); return r; }
// 자기 전에 잊은 일이 있으면 알려 준다. 없으면 바로 잔다
function chores() {
  const L = [], n = f => S.plots.filter(f).length, dry = n(p => p.c && !G.ripe(p) && !p.w), ripe = n(p => G.ripe(p)), full = S.an.filter(a => a.full).length, eat = S.an.filter(a => !a.full && !a.fed && !G.ANIMALS[a.k].noFeed).length, short = eat - (S.inv.feed || 0); allot();
  if (S.fest && S.fest.exp <= S.t && G.canDeliver(S, S.fest)) L.push(['fest', '축제 주문이 오늘까지예요. 지금 줄 수 있어요']); for (const o of S.pr) if (o.dl <= S.t) L.push([o.cl, `${G.CLIENTS[o.cl].n}의 주문이 오늘까지예요${G.canDeliver(S, o) ? '. 지금 줄 수 있어요' : ''}`]);
  if (dry) L.push(['drop', `물을 못 받은 작물이 ${dry}칸 있어요`]); if (S.crow) L.push(['crow', '까마귀가 아직 밭에 있어요']); if (ripe) L.push(['sickle', `거둘 작물이 ${ripe}칸 있어요`]); if (full) L.push(['egg', `동물 ${full}마리가 거둘 게 있어요`]); if (short > 0) L.push(['feed', `사료가 ${short}개 모자라요`]);
  if (G.seasonLeft(S) === 1 && G.due(S) > S.gold) L.push(['house', `오늘 밤 갚을 돈이 ${(G.due(S) - S.gold).toLocaleString()}전 모자라요`]); return L;
}
function bedDlg() { const L = chores(); if (!L.length) return goNight(); dialog('bed', `<h2>이제 잘까요?</h2><ul>${L.map(([i, t]) => `<li>${img(i, 1.5)}<span>${t}</span></li>`).join('')}</ul><div class="foot">${btn('sleep!', '그래도 잘래요', 'plain')}${btn('close', '더 할래요', 'red')}</div>`); }
function goNight() {
  if (busy) return; busy = true; dusk = false; close(); $('night').classList.add('on'); beep('night');
  setTimeout(() => { S.ev = []; G.sleep(S); hint = ''; S.news = S.ev; S.ev = []; opener = null; store(); render(); $('night').classList.remove('on'); busy = false; drain(); }, calm.matches ? 150 : 900);
}
function morningDlg(L) { const s = G.season(S); dialog('morning', `<h2>${G.SEASONS[s]} ${G.sday(S)}일 아침</h2><p>${{ sun: '맑은 날이에요.', rain: '비가 와서 밭이 촉촉해요. 오늘은 물을 안 줘도 돼요.', heat: '무더운 날이에요. 밭이 두 배 빨리 말라요.', storm: '폭풍이 지나가요. 밭은 촉촉해요.', snow: '눈이 내려요.' }[S.wx]}</p>${L.length ? `<ul>${L.map(e => `<li>${Pix.A[e.i] ? img(e.i, 1.5) : ''}<span class="${e.bad ? 'bad' : ''}">${e.t}</span></li>`).join('')}</ul>` : '<p>조용한 밤이었어요.</p>'}<div class="foot"><span></span>${btn('close', '하루 시작하기', 'red')}</div>`); }
let pend = null; // 지금 보여 주는 소식. 닫아야 지운다. 그 전에 새로 열어도 다시 보인다
function drain() { if ($('dlg').open || pend) return; if (S.news) { pend = 'news'; return morningDlg(S.news); } while (S.ev.length) { const e = S.ev.shift(); toast(e.t, e.bad ? 'err' : '', e.i); beep(e.bad ? 'bad' : e.i === 'star' ? 'win' : 'grow'); } if (S.report) { pend = 'report'; reportDlg(S.report); } else if (S.over === 1) { pend = 'free'; freeDlg(); } }
// 밭에서 한 칸 일하기. 물이나 씨앗을 들고 있어도 잡초, 까마귀, 익은 작물은 손으로 처리한다
function touch(h, quiet) {
  if (!h) return; let r; const p = h.k === 'plot' ? S.plots[h.i] : null;
  if (p) { if (p.weed && U.tool !== 'hand' && !p.ob && !G.ripe(p) && !(S.crow && S.crow.i === h.i) && (U.tool === 'plant' ? !p.c : p.c && !p.w)) p.weed = 0; const byHand = U.tool === 'hand' || p.ob || p.weed || G.ripe(p) || S.crow && S.crow.i === h.i; if (quiet && (p.ob && p.hp > 1 && U.tool !== 'hand')) return; r = byHand ? G.act(S, 'hand', h.i) : U.tool === 'water' ? G.act(S, 'water', h.i) : G.act(S, 'plant', h.i, U.seed); }
  else if (h.k === 'tree') r = G.act(S, 'tree', h.i); else r = G.act(S, 'animal', h.i);
  if (r.err) { if (!quiet) { hint = r.err; beep('bad'); clearTimeout(touch.t); touch.t = setTimeout(() => { hint = ''; render(); }, 2600); } render(); return; }
  hint = ''; if (p) view.go(h.i); if (r.fx === 'hit') { view.shake[h.k[0] + h.i] = performance.now() / 1000 + .2; beep('hit'); } else { beep(r.fx === 'water' ? 'water' : 'grow'); if (r.item) { view.popAt(h, r.item); hint = `${G.name(r.item)} +${r.n}`; clearTimeout(touch.t); touch.t = setTimeout(() => { hint = ''; render(); }, 2000); } else if (r.fx === 'love') view.popAt(h, 'heart'); else if (r.fx === 'crow') { view.popAt(h, 'crow'); hint = '훠이! 까마귀를 쫓았어요'; } }
  store(); render();
}
let drag = null; const at = e => { const r = $('cv').getBoundingClientRect(); return view.hit(e.clientX - r.left, e.clientY - r.top, S); }, idOf = h => h ? h.k + h.i : '';
$('cv').addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); if (e.pointerType === 'mouse') $('cv').focus({ preventScroll: true }); try { $('cv').setPointerCapture(e.pointerId); } catch (x) { /* 없어도 된다 */ } cur = null; const h = at(e); drag = { h, x: e.clientX, done: new Set() }; if (e.pointerType === 'mouse') begin(); });
// 손가락은 위아래로 밀면 화면이 움직이고, 톡 치거나 옆으로 쓸면 일한다. 그래서 어느 쪽인지 정해질 때까지 기다린다
const begin = () => { if (!drag || drag.on) return; drag.on = true; drag.done.add(idOf(drag.h)); touch(drag.h); };
$('cv').addEventListener('pointermove', e => { const h = at(e); if (drag && !drag.on && Math.abs(e.clientX - drag.x) > 8) begin(); if (drag) { if (!drag.on) return; if (h && h.k === 'plot' && !drag.done.has(idOf(h))) { drag.done.add(idOf(h)); touch(h, true); } } else if (e.pointerType === 'mouse') cur = h && h.k !== 'animal' ? h : null; });
$('cv').addEventListener('pointerup', () => { begin(); drag = null; }); $('cv').addEventListener('pointercancel', () => { drag = null; }); $('cv').addEventListener('pointerleave', () => { if (!drag) cur = null; });
$('cv').addEventListener('keydown', e => {
  const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (D) { e.preventDefault(); if (!cur) cur = { k: 'plot', i: 0 }; else if (cur.k === 'tree') cur = D[1] > 0 ? { k: 'plot', i: 2 + cur.i } : { k: 'tree', i: Math.max(0, Math.min(2, cur.i + D[0])) }; else { const x = cur.i % 6, y = Math.floor(cur.i / 6); cur = y + D[1] < 0 ? { k: 'tree', i: Math.max(0, Math.min(2, x - 2)) } : { k: 'plot', i: Math.min(3, y + D[1]) * 6 + Math.max(0, Math.min(5, x + D[0])) }; } }
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (cur) touch(cur); }
});
let farmY = 0; // 밭 화면에서 보던 자리를 기억한다
const setTab = k => { if (U.tab === 'farm') farmY = scrollY; U.tab = k; beep('tap'); render(); if (small.matches) { if (k === 'farm') { resize(); window.scrollTo(0, farmY); } else window.scrollTo(0, 0); } };
const show = id => { const e = $(id); if (e) { e.scrollIntoView({ block: 'center' }); const b = e.querySelector('.btn'); if (b) b.focus({ preventScroll: true }); } };
const DO = {
  tab: setTab, go(t, sub) { U[t] = sub; setTab(t); }, tool(k) { U.tool = k; hint = ''; beep('tap'); render(); }, seed(k) { U.seed = k; beep('tap'); render(); }, st(k) { U.st = k; beep('tap'); render(); }, town(k) { U.town = k; beep('tap'); render(); }, book(k) { U.book = k; beep('tap'); render(); }, dex(k) { U.dex = k; beep('tap'); render(); },
  recipe(b) { U.st = G.RECIPES[b].at; setTab('work'); show('r-' + b); }, goods(k) { U.town = 'buy'; setTab('town'); show('g-' + k); },
  accept(id) { if (act('accept', +id).ok) { beep('grow'); toast('약속했어요', '', 'note'); } render(); }, drop(id) { if (act('drop', +id).ok) toast('약속을 내려놓았어요'); render(); },
  deliver(id) { const r = act('deliver', +id); if (r.ok) { beep('coin'); toast(`+${r.gold.toLocaleString()}전${r.tip ? `, 솜씨 덤 ${r.tip}` : ''}${r.bonus ? `, 연속 덤 ${r.bonus}` : ''}`, '', 'coin'); if (r.deco) toast(`농장에 ${r.deco}${J(r.deco, '이', '가')} 생겼어요!`, '', 'heart'); } render(); },
  buy(k, n) { if (act('buy', k, +n).ok) beep('coin'); render(); }, sell(k, n) { const r = act('sell', k, Math.min(+n, free[k] || 0)); if (r.ok) { beep('coin'); toast(`+${r.gold}전`, '', 'coin'); } render(); },
  fill(b) { let ok = true; for (const [i, n] of lacks(b)) if (G.GOODS[i] && ok) ok = act('buy', i, n).ok; if (ok) beep('coin'); render(); },
  station(k) { const r = act('station', k); if (r.ok) { beep('win'); toast(r.t, '', stIcon(k)); } render(); }, fix(k) { const r = act('fix', k); if (r.ok) { beep('win'); toast(r.t, '', k); view.bg = null; } render(); },
  buyAnimal(k) { const r = act('buyAnimal', k); if (r.ok) { beep('win'); toast(r.t, '', 'heart'); } render(); }, animal(id) { const r = act('animal', +id); if (r.ok) { beep('grow'); if (r.item) toast(`${G.name(r.item)} +${r.n}`, '', r.item); } render(); },
  tend() { const r = act('tend'); if (r.ok) { beep('grow'); toast(Object.entries(r.got).map(([k, n]) => `${G.name(k)} +${n}`).join(', ') || '모두 쓰다듬었어요', '', 'heart'); } render(); }, slow() { U.slow = !U.slow; store(); menuDlg(); },
  unjar(id) { const r = act('unjar', +id); if (r.ok) { beep('grow'); toast(`${G.name(r.item)} +${r.n}`, '', r.item); } render(); }, repay(n) { const r = act('repay', +n); if (r.ok) { beep('coin'); toast(`${r.n.toLocaleString()}전을 갚았어요`, '', 'house'); } render(); },
  make(b) { mk = null; makeDlg(b); }, num(d) { mk.n += +d; makeDlg(mk.b); dlgAt = 0; const e = document.querySelector(`#dlg [data-a="num ${d}"]`); if (e) e.focus(); }, begin: miniDlg, quick: () => finish(60, true),
  pause() { paused = !paused; beep('tap'); toast(paused ? '시간을 멈췄어요. 일은 계속할 수 있어요' : '시간이 다시 흘러요'); for (const k in memo) delete memo[k]; render(); }, len() { U.len = { 10: 20, 20: 30, 30: 10 }[U.len] || 20; store(); menuDlg(); },
  sleep: bedDlg, 'sleep!': goNight, menu: menuDlg, mute() { U.mute = !U.mute; store(); menuDlg(); }, how: () => dialog('how', `<h2>이렇게 해요</h2>${HOW}<div class="foot"><span></span>${btn('close', '알겠어요', 'red')}</div>`), close() { close(); render(); },
  title: () => title(), resume: start, new: m => S ? title(m) : fresh(m), 'new!': fresh,
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || busy) return; const inD = $('dlg').contains(b); if (inD && performance.now() - dlgAt < 300) return; if (!inD) opener = b.dataset.a; if (b.getAttribute('aria-disabled') === 'true') return beep('bad'); const [k, ...a] = b.dataset.a.split(' '); DO[k](...a); });
for (const k of ['contextmenu', 'selectstart', 'dragstart']) document.addEventListener(k, e => { if (!e.target.closest || !e.target.closest('a')) e.preventDefault(); });
document.addEventListener('change', e => { if (e.target.id === 'best') U.best = e.target.checked; });
document.addEventListener('pointerdown', () => { pressed = true; }, true); for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { pressed = false; }, true);
document.addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter') return e.preventDefault(); if (!S || $('game').hidden || busy || $('dlg').open || e.ctrlKey || e.metaKey || e.altKey) return; const n = '123'.indexOf(e.key); if (n >= 0) DO.tool(TOOLS[n][0]); });
document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });

// ---------- 화면 돌리기. 게임 속 시간은 흐르지 않는다 ----------
let drawn = 0, shown = 0, last = 0, saved = 0;
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(.25, (t - last) / 1000); last = t; if (document.hidden) return;
  if (!$('title').hidden) { if (t - drawn > 70) { drawn = t; poster.draw(demo, t / 1000); } return; } if (!S) return;
  // 하루는 천천히 저절로 흐른다. 상자가 열려 있거나 멈춤이면 선다. 다 차면 밤이 된다
  if (!paused && !busy && !pend && !$('dlg').open) {
    const d0 = S.t; G.tick(S, Math.min(dt / (U.len * 60), .999 - (S.clock || 0))); if (S.clock > .88 && !dusk) { dusk = true; toast('해가 지고 있어요. 곧 하루가 끝나요', '', 'moon'); }
    if (S.clock >= .998 && !pressed) goNight(); if (t - saved > 10000) { saved = t; store(); }
  }
  if (t - shown > 500 && !pressed && !busy) { shown = t; render(); const e = document.querySelector('[data-day]'); if (e) e.style.width = Math.min(100, (S.clock || 0) * 100) + '%'; if (S.news || S.ev.length || S.report || S.over === 1) { drain(); store(); render(); } }
  if (t - drawn > 50 && (!small.matches || U.tab === 'farm') && view.s) { drawn = t; view.sel = cur; view.draw(S, t / 1000); }
}
let rz = 0; new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (!$('title').hidden) poster.size($('title').clientWidth, 440); else { render(); resize(); } }); }).observe(document.body);
function boot(d) { load(d && d.S ? d : null); if (d && d.S && d.live && S) start(); else title(); requestAnimationFrame(loop); }
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ ...pack(), live: !$('game').hidden }));
if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
window.__game = { get S() { return S; }, set S(v) { S = v; render(); }, get mini() { return mini; }, view, U };
})();
