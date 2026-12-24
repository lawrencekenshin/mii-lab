'use strict';
const listTick = () => (running() && S.tick === M().ticks.length - 1 ? lastTick() : S.tick);
function crossed(t, side) {
  const out = [], seen = new Map();
  for (const r of S.rows) {
    if (!shown(r)) continue;
    const q = r.tx.find((v) => v[0] === t);
    if (!q || q[2] !== side) continue;
    const key = plainName(r.n), twin = seen.get(key), it = Object.assign({ r, x: q.slice(1), t, also: null }, moveOf(r, q));
    if (twin) {
      const other = r.s.length > twin.r.s.length ? twin.r.s : r.s;
      if (other === twin.r.s) Object.assign(twin, it);
      twin.also = other;
      continue;
    }
    seen.set(key, it);
    out.push(it);
  }
  return out;
}
const count = (v) => v.reduce((n, it) => n + (it.also ? 2 : 1), 0);
const agrees = (r, side) => r.os === side;
const undone = (it) => it.r.tx.find((q) => q[0] > it.t);
function headline() {
  const m = M(), up = count(crossed(lastTick(), 1)), dn = count(crossed(lastTick(), -1)), d = m.ticks[lastTick()], names = S.cap === 'all' ? '' : ' ' + { mega: 'mega cap', large: 'large cap', mid: 'mid cap' }[S.cap];
  const day = WK ? (running() ? 'last week' : 'this week') : 'on ' + dDay(d), n = (k) => (k ? k.toLocaleString() : 'No');
  if (!up && !dn) return 'No' + names + ' name crossed ' + day + '.';
  return up >= dn ? n(up) + names + ' ' + plural(up, 'name') + ' crossed up ' + day + ', <span>' + (dn ? dn : 'none') + ' crossed down.</span>' : n(dn) + names + ' ' + plural(dn, 'name') + ' crossed down ' + day + ', <span>' + (up ? up : 'none') + ' crossed up.</span>';
}
function lead() {
  const m = M(), R = S.rows.filter(capOK), above = R.filter((r) => r.sd > 0).length, back = WK ? 4 : 5, B = S.board.breadth, was = S.cap === 'all' && B.length > back ? B[B.length - 1 - back] : null;
  const share = above / R.length, old = was ? was[2] / was[1] : null, spy = S.market.find((r) => r.s === 'SPY'), out = [];
  if (running()) {
    const u = R.filter((r) => r.sd < 0 && crossing(r)).length, d = R.filter((r) => r.sd > 0 && crossing(r)).length;
    out.push('This week ends with ' + dDay(coming()) + '’s close. If prices hold, ' + (u ? word(u) : 'none') + ' more cross up and ' + (d ? word(d) : 'none') + ' down.');
  }
  out.push(pct(share, 0, false) + ' of ' + R.length.toLocaleString() + ' ' + poolTxt() + ' have their 8 above their 21' + (old == null ? '' : pct(share, 0) === pct(old, 0) ? ', the same as ' : ', ' + (share > old ? 'up' : 'down') + ' from ' + pct(old, 0, false) + ' ') + (old == null ? '' : word(back) + ' ' + BAR + 's ago') + '.');
  if (spy) out.push('SPY’s 8 is ' + sideTxt(spy.sd) + ' its 21. ' + flipSay(spy, true) + '.');
  return out.join(' ');
}
function fourCounts() {
  const t = lastTick(), up = count(crossed(t, 1)), dn = count(crossed(t, -1)), R = S.rows.filter(shown), nu = R.filter((r) => r.sd < 0 && crossing(r)).length, nd = R.filter((r) => r.sd > 0 && crossing(r)).length;
  const day = dDay(coming()), when = WK ? 'week to ' + dShort(M().ticks[t]) : dDay(M().ticks[t]) + '’s close';
  const box = (id, n, c, a, b) => '<li class="' + c + (n ? '' : ' zero') + '"><button data-go="' + id + '"><b>' + n.toLocaleString() + '</b><span>' + a + '</span><small>' + b + '</small></button></li>';
  return '<ol class="pipe">' + box('sec-up', up, 'up', 'Crossed up', when) + box('sec-dn', dn, 'dn', 'Crossed down', when) + box('sec-next', nu, 'up soft', 'Set to cross up', 'if ' + day + ' closes here') + box('sec-next', nd, 'dn soft', 'Set to cross down', 'if ' + day + ' closes here') + '</ol>';
}
function funds() {
  return '<div class="funds"><h2>The market itself</h2>' + S.market.map((r) => {
    const d = r.fp / priceNow(r) - 1, far = !(r.fp > 0) || Math.abs(d) > 0.6;
    return '<a href="#s=' + esc(r.s) + '"><b>' + esc(r.s) + '</b><span>' + esc(r.n) + '</span>' + gapBars(r, 104, 26) + '<em class="st"><i class="k ' + (r.sd > 0 ? 'up' : 'dn') + '"></i>' + capital(sideTxt(r.sd)) + ' ' + (r.x ? '<small>since ' + dBrief(r.x[0]) + '</small>' : '') + '</em><em class="fp">' + (far ? '<small>no cross within reach</small>' : fundFlip(r, d)) + '</em></a>';
  }).join('') + '<p class="fine">Bars: the 8 minus the 21 over the last ' + M().ticks.length + ' ' + BAR + 's. ' + FUND_NOTE + '</p></div>';
}
function card(it) {
  const { r, x } = it, up = x[1] > 0, un = undone(it), ag = agrees(r, x[1]), K = r.kg, ot = capital(NAME[OTHER]), back = un ? ['Crossed back', capital(barTxt(M().ticks[un[0]]))] : backSay(r);
  const o = r.ox, other = [ot + (ag ? ' agrees' : ' disagrees'), 'Its 8 is ' + sideTxt(r.os) + (o && o[1] === r.os ? ' since ' + dAuto(o[0]) : '') + (r.of ? ', set to flip' : '')];
  const facts = [['wt', false, capital(sideTxt(-x[1])) + ' for ' + waitTxt(x), waitNote(x)], ['ot', ag, other[0], other[1]], ['fb', false, back[0], back[1]], ['kn', !!(K && K.k), K && K.k ? 'King ' + strike(K.k) + ', ' + STRENGTH[K.st] : 'No king', capital(kingSay(K))]];
  return '<article class="card ' + (up ? 'up' : 'dn') + (un ? ' undone' : '') + '" data-s="' + esc(r.s) + '" data-d="' + x[0] + '" tabindex="0"><header><h3>' + esc(r.s) + (it.also ? '<small> ' + esc(it.also) + '</small>' : '') + '</h3><p title="' + esc(r.ind || '') + '">' + esc(r.n) + '</p><em>' + cardSize(r) + '</em></header><div class="mini"></div><div class="mv">' + moveBox(it) + '</div><dl class="four">' +
    facts.map(([c, on, a, b]) => '<div class="' + c + (on ? ' on' : '') + '"><dt>' + a + '</dt><dd>' + b + '</dd></div>').join('') + '</dl></article>';
}
function perPage() {
  const w = $('#view').clientWidth, cols = Math.max(1, Math.floor((w + 16) / (366 + 16)));
  return innerWidth <= 720 ? 4 : cols * 2;
}
function cardSection(side) {
  const id = side > 0 ? 'sec-up' : 'sec-dn', t = listTick(), all = crossed(t, side), v = (S.agree ? all.filter((it) => agrees(it.r, side)) : all).sort(RANK[S.order][1]), most = S.more[id] ? v.length : perPage(), d = M().ticks[t];
  const what = side > 0 ? 'The 8 closed above the 21 ' : 'The 8 closed below the 21 ';
  let h = '<header><h2>Crossed ' + (side > 0 ? 'up' : 'down') + '</h2><b>' + count(v) + '</b><p>' + what + barTxt(d) + '.</p>';
  if (side > 0) h += '<div class="opts"><label class="check"><input type="checkbox" id="agree"' + (S.agree ? ' checked' : '') + '>' + capital(NAME[OTHER]) + ' agrees</label><div class="seg" id="order" role="group" aria-label="Order">' + Object.entries(RANK).map(([k, [n]]) => '<button data-v="' + k + '" class="' + (S.order === k ? 'on' : '') + '" aria-pressed="' + (S.order === k) + '">' + n + '</button>').join('') + '</div></div>';
  h += '</header>';
  h += v.length ? '<div class="cards">' + v.slice(0, most).map(card).join('') + '</div>' + (v.length > most ? '<button class="more" data-more="' + id + '">Show all ' + count(v) + '</button>' : S.more[id] && v.length > perPage() ? '<button class="more" data-more="' + id + '">Show fewer</button>' : '')
    : '<p class="late">' + (all.length ? 'None of the ' + all.length + ' has its ' + NAME[OTHER] + ' chart on the same side.' : 'None' + (S.q ? ' matching “' + esc(S.q) + '”' : '') + '.') + '</p>';
  return h;
}
let eye = null;
function paintMinis() {
  if (eye) eye.disconnect();
  const draw = (el) => { const c = el.closest('.card'), r = S.by[c.dataset.s]; sparkOf(r.s).then((P) => { if (P && el.isConnected) el.innerHTML = mini(P, r, Number(c.dataset.d), el.clientWidth, 172); }).catch(() => {}); };
  eye = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { eye.unobserve(e.target); draw(e.target); } }), { rootMargin: '300px' });
  $$('.mini').forEach((el) => eye.observe(el));
}
function nextRows(side) {
  const R = S.rows.filter((r) => shown(r) && r.sd === -side && r.fp > 0), v = R.filter((r) => crossing(r) || (r.p || 0) >= 0.2);
  v.sort((a, b) => crossing(b) - crossing(a) || nextKey(b) - nextKey(a) || b.mc - a.mc);
  return v;
}
function nextRow(r) {
  const p = past(r), w = Math.min(1, Math.abs(p) / 0.04) * 50, up = r.sd < 0;
  return '<li><a href="#s=' + esc(r.s) + '"><b>' + esc(r.s) + '</b><span>' + esc(r.n) + '</span><i class="bar ' + (up ? 'up' : 'dn') + (p > 0 ? ' in' : '') + '"><u style="' + (p > 0 ? 'left:50%' : 'right:50%') + ';width:' + f1(Math.max(1.5, w)) + '%"></u></i>' + flipCell(r) + '<em class="q">' + (p > 0 ? 'past it by ' : 'short by ') + pct(Math.abs(p), near(p), false) + '</em><strong' + oddsOld(r) + '>' + (has(r.p) ? oddsCell(r.p) : '–') + '</strong></a></li>';
}
function nextSection() {
  const m = M(), day = dDay(coming()), col = (side) => {
    const v = nextRows(side), id = 'next' + side, set = v.filter(crossing).length, base = Math.min(set, 14), most = S.more[id] ? v.length : Math.max(base, Math.min(v.length, 10));
    return '<div class="nx"><header><h3>' + (side > 0 ? 'Up' : 'Down') + '</h3><p><b>' + set + '</b> past the flip price, <b>' + (v.length - set) + '</b> close to it</p><span>Odds</span></header>' + (v.length ? '<ol>' + v.slice(0, most).map(nextRow).join('') + '</ol>' + (v.length > most ? '<button class="more" data-more="' + id + '">Show all ' + v.length + '</button>' : S.more[id] && v.length > 14 ? '<button class="more" data-more="' + id + '">Show fewer</button>' : '') : '<p class="late">None with odds of 20% or more.</p>') + '</div>';
  };
  return '<header><h2>' + (running() ? 'This week, still forming' : WK ? 'Next week’s close' : 'At the next close') + '</h2><p>' + (WK ? (running() ? day + '’s close ends the week. ' : 'The week ends with the close of ' + dFull(coming()) + '. ') : '') + 'A name crosses if ' + (WK ? 'it' : day) + ' closes past its flip price.' + liveNote() + '</p></header><div class="two nxs">' + col(1) + col(-1) + '</div>';
}
function sectors() {
  const by = new Map(), back = 10, T = M().ticks.length, a = running() ? T - 2 : T - 1, b = a - back, L = lastTick();
  for (const r of S.rows) {
    if (!capOK(r) || !r.sec || !r.m) continue;
    const q = by.get(r.sec) || { n: 0, now: 0, o: 0, was: 0, up: 0, dn: 0 };
    q.n++; q.now += r.sd > 0;
    if (r.m[2 * b]) { q.o++; q.was += r.m[2 * b] > 0; }
    const x = r.tx.find((v) => v[0] === L);
    if (x) { if (x[2] > 0) q.up++; else q.dn++; }
    by.set(r.sec, q);
  }
  const v = [...by].filter(([, q]) => q.n >= 5).map(([k, q]) => ({ k, ...q, s: q.now / q.n, w: q.o ? q.was / q.o : null })).sort((x, y) => y.s - x.s);
  return '<div class="secs"><div class="s-r s-h"><span></span><span class="s-p"><small style="left:0">0%</small><small style="left:50%">50%</small><small style="left:100%">100%</small></span><em>New</em></div>' + v.map((q) => '<button class="s-r" data-sec="' + esc(q.k) + '" data-say="' + esc(q.k) + ', ' + pct(q.s, 0, false) + ' above now, ' + pct(q.w, 0, false) + ' ten ' + BAR + 's ago, ' + q.up + ' new up and ' + q.dn + ' new down, ' + q.n + ' names"><b>' + esc(q.k) + '</b><span class="s-p"><i></i>' + (q.w == null ? '' : '<u class="' + (q.s >= q.w ? 'up' : 'dn') + '" style="left:' + f1(Math.min(q.s, q.w) * 100) + '%;width:' + f1(Math.abs(q.s - q.w) * 100) + '%"></u>') + '<s style="left:' + f1(q.s * 100) + '%"></s></span><em>' + (q.up ? '<i class="pos">' + q.up + ' up</i>' : '') + (q.dn ? '<i class="neg">' + q.dn + ' down</i>' : '') + '</em></button>').join('') + '</div>';
}
async function renderCrosses() {
  if (S.tick == null) S.tick = M().ticks.length - 1;
  await beforeCrosses();
  $('#view').innerHTML = '<section class="hero"><div class="say"><h1>' + headline() + '</h1><p class="lead">' + lead() + '</p><div id="four">' + fourCounts() + '</div>' + funds() + truth() + '</div>' +
    '<figure class="map"><figcaption><h2>Where every name stands</h2><p>Each dot is a name, bigger dots are bigger companies. The line in the middle is the cross.</p><div class="key"><span><i class="k up"></i>Crossed up</span><span><i class="k dn"></i>Crossed down</span><span><i class="k ru"></i><i class="k rd"></i>Crosses at the next close if price holds</span><span class="hint">Point at one for its path</span></div></figcaption><div id="map"></div><div class="scrub" id="line"></div></figure></section>' +
    '<section class="sec" id="sec-up"></section><section class="sec" id="sec-dn"></section><section class="sec" id="sec-next"></section>' +
    '<section class="sec wide"><div class="two"><figure class="panel-f"><figcaption><h2>How much of the market is above</h2><p>Share of the ' + M().pool.toLocaleString() + ' names with the 8 above the 21, ' + TIDE_NOTE + ' The strip is SPY’s own side.</p></figcaption><div id="tide"></div></figure>' +
    '<figure class="panel-f"><figcaption><h2>By sector</h2><p>Share above now, and the way it has come in ten ' + BAR + 's. Pick one to list its names.</p></figcaption><div id="secs">' + sectors() + '</div></figure></div></section>';
  drawLists();
  Map1.mount($('#map'));
  Map1.line($('#line'));
  drawTide();
}
function drawTide() {
  const a = $('#tide').closest('figure').getBoundingClientRect(), b = $('#secs').closest('figure').getBoundingClientRect(), side = b.left > a.right - 1;
  tide($('#tide'), side ? Math.max(290, Math.min(600, $('#secs').offsetHeight - 2)) : 0);
}
function drawLists() {
  $('#sec-up').innerHTML = cardSection(1);
  $('#sec-dn').innerHTML = cardSection(-1);
  $('#sec-next').innerHTML = nextSection();
  paintMinis();
}
function pick(t) {
  S.tick = t;
  S.more = {};
  Map1.go(t);
  Map1.say();
  drawLists();
}
function onCrossesClick(e) {
  const g = e.target.closest('[data-go]'), m = e.target.closest('[data-more]'), o = e.target.closest('#order button'), s = e.target.closest('[data-sec]');
  if (g) { if (S.tick < lastTick()) pick(M().ticks.length - 1); $('#' + g.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  if (m) { const k = m.dataset.more, open = S.more[k]; S.more[k] = !open; const y = scrollY; drawLists(); scrollTo(0, y); if (open) { const el = $('#' + (k.startsWith('sec') ? k : 'sec-next')); if (el.getBoundingClientRect().top < 0) el.scrollIntoView(); } }
  if (o) { S.order = o.dataset.v; drawLists(); }
  if (s) { S.sector = s.dataset.sec; S.list = 'all'; location.hash = 'table'; }
}
const num = (x, c) => '<td class="n' + (c ? ' ' + c : '') + '">' + x + '</td>', sideTd = (s) => '<td class="st"><i class="k ' + (s > 0 ? 'up' : 'dn') + '"></i>' + sideTxt(s) + '</td>', dash = '<span>–</span>';
const COLS = [
  ['s', 'Name', (r) => r.s, 1, (r) => '<td><b>' + esc(r.s) + '</b> <span class="co">' + esc(r.n) + '</span></td>'],
  ['sec', 'Sector', (r) => r.sec || '', 1, (r) => '<td><span class="co">' + esc(r.sec || '') + '</span></td>'],
  SIZE_COL, PRICE_COL,
  ['sd', 'The 8 is', (r) => r.sd * (1000 - Math.min(999, r.ago == null ? 999 : r.ago)), -1, (r) => sideTd(r.sd)],
  ['ago', 'Since', (r) => (r.ago == null ? 9999 : r.ago), 1, (r) => num(r.x ? dAuto(r.x[0]) + ' <span>' + (r.ago ? r.ago + (WK ? 'w' : 'd') : 'new') + '</span>' : dash)],
  MOVE_COL,
  ['gap', 'Gap', (r) => r.gap, -1, (r) => num(pct(r.gap))],
  ['fd', 'Crosses at', (r) => (r.fp > 0 ? Math.abs(r.fp / priceNow(r) - 1) : 99), 1, (r) => { const f = r.fp / priceNow(r) - 1; return num(!(r.fp > 0) || Math.abs(f) > 0.6 ? dash : flipTd(r, f)); }],
  ['p', 'Odds', (r) => (r.p == null ? -1 : r.p), -1, (r) => { const p = has(r.p) ? oddsCell(r.p) : '–'; return num(crossing(r) ? '<b>' + p + '</b>' : '<span>' + p + '</span>'); }],
  ['os', capital(NAME[OTHER]), (r) => r.os * (1000 - Math.min(999, r.ox ? r.ox[2] : 999)), -1, (r) => sideTd(r.os)],
  ['kg', 'King', (r) => (r.kg && r.kg.k ? r.kg.d : -9), -1, (r) => num(r.kg && r.kg.k ? strike(r.kg.k) + ' <span>' + pct(r.kg.d, near(r.kg.d)) + '</span>' : dash)],
].filter(Boolean);
const LISTS = { all: ['All', () => true], up: ['8 above', (r) => r.sd > 0], dn: ['8 below', (r) => r.sd < 0], both: ['Both up', (r) => r.sd > 0 && r.os > 0], none: ['Both down', (r) => r.sd < 0 && r.os < 0], soon: ['Set to cross', crossing] };
function renderTable() {
  const secs = [...new Set(S.rows.map((r) => r.sec).filter(Boolean))].sort(), col = COLS.find((c) => c[0] === S.sort.k) || COLS[2], ok = LISTS[S.list][1];
  const v = S.rows.filter((r) => shown(r) && ok(r) && (!S.sector || r.sec === S.sector));
  v.sort((a, b) => { const x = col[2](a), y = col[2](b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * S.sort.d || b.mc - a.mc; });
  const most = S.full ? v.length : 150;
  const row = (r) => '<tr data-s="' + esc(r.s) + '">' + COLS.map((c) => c[4](r)).join('') + '</tr>', words = ['s', 'sec', 'sd', 'os'];
  $('#view').innerHTML = '<section class="sec tbl"><header><h1>All names</h1><b>' + v.length.toLocaleString() + '</b><p>' + capital(NAME[TF]) + ' 8 and 21. Bold odds: it crosses at the coming close if price holds.</p><div class="opts"><select id="sector" aria-label="Sector"><option value="">All sectors</option>' + secs.map((s) => '<option' + (s === S.sector ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select><div class="seg" id="lists" role="group" aria-label="Which names">' + Object.entries(LISTS).map(([k, [n]]) => '<button data-v="' + k + '" class="' + (S.list === k ? 'on' : '') + '" aria-pressed="' + (S.list === k) + '">' + n + '</button>').join('') + '</div></div></header>' +
    (v.length ? '<div class="scroll"><table class="big"><thead><tr>' + COLS.map(([k, n]) => '<th' + (words.includes(k) ? '' : ' class="n"') + (S.sort.k === k ? ' aria-sort="' + (S.sort.d > 0 ? 'ascending' : 'descending') + '"' : '') + '><button data-k="' + k + '">' + n + '</button></th>').join('') + '</tr></thead><tbody>' + v.slice(0, most).map(row).join('') + '</tbody></table></div>' + (v.length > most ? '<button class="more" id="full">Show all ' + v.length.toLocaleString() + '</button>' : '') : '<p class="late">No name fits.</p>') + '</section>';
  $('#sector').onchange = (e) => { S.sector = e.target.value; S.full = false; renderTable(); };
  $$('#lists button').forEach((b) => { b.onclick = () => { S.list = b.dataset.v; S.full = false; renderTable(); }; });
  $$('th button').forEach((b) => { b.onclick = () => { const k = b.dataset.k, c = COLS.find((q) => q[0] === k); S.sort = { k, d: S.sort.k === k ? -S.sort.d : c[3] }; renderTable(); }; });
  if ($('#full')) $('#full').onclick = () => { S.full = true; renderTable(); };
}
