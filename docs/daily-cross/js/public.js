'use strict';
const RAW = 'https://raw.githubusercontent.com/lawrencekenshin/mii-lab/cross-data/cross/';
const DATA = /(^|\.)github\.io$/i.test(location.hostname) ? RAW : 'snap/', LOST = 'The board did not load. Try again in a minute.', EVERY = 5 * 60 * 1000;
async function getJSON(u) {
  for (let i = 0; ; i++) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
    try {
      const r = await fetch(u, { cache: 'no-cache', signal: c.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) { if (i === 2) throw e; } finally { clearTimeout(t); }
  }
}
const ready = (r) => { r.px = 1; r.fp = has(r.fd) ? 1 + r.fd : 0; return r; };
async function getBoard() {
  const m = await getJSON(DATA + 'manifest.json'), b = await getJSON(DATA + TF + '/board.json?v=' + m.v);
  b.stamp = b.v;
  b.meta.built_utc = m.v === b.v ? m.generated_utc : null;
  b.rows.concat(b.market).forEach((r) => { ready(r).mc = r.fund ? -1e9 : -r.sz; });
  return b;
}
const getStamp = async () => (await getJSON(DATA + 'manifest.json')).v;
function showTab() { const n = $('.sitehdr .tabs'), c = $('.sitehdr [aria-current]'); n.scrollLeft = c.offsetLeft - n.offsetLeft - (n.clientWidth - c.offsetWidth) / 2; }
showTab();
let got = {};
function getName(s) {
  if (!got[s]) {
    got[s] = getJSON(DATA + 'names/' + encodeURIComponent(s) + '.json?v=' + S.board.v).then((N) => {
      N.px = 1;
      for (const tf of ['w', 'd']) { const r = N.st[tf], B = N[tf], n = B.c.length; if (r) ready(r).b = B.b[B.done ? n - 1 : n - 2]; }
      return N;
    }).catch((e) => { delete got[s]; throw e; });
  }
  return got[s];
}
function sparkOf(s) {
  if (S.board.cards[s]) return Promise.resolve(S.board.cards[s]);
  return getName(s).then((N) => {
    const B = N[TF], k = Math.max(0, B.c.length - 44), P = { x: B.x.filter((q) => q[0] > k).map((q) => [q[0] - k, q[1]]) };
    for (const f of ['t', 'o', 'h', 'l', 'c', 'a', 'b']) P[f] = B[f].slice(k);
    return P;
  });
}
const MORE = { rules: () => renderRules() };
function onLoad() { got = {}; }
function onFit() {}
async function beforeCrosses() {}
async function live() {}
const tickTxt = (v) => { const p = Math.round((v - 1) * 1000) / 10; return (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%'; };
const priceNow = (r) => r.px;
const pricesAt = () => dDay(M().asof) + '’s prices';
const pullNow = (r, was) => was;
const lvlTxt = (v) => pct(v - 1, near(v - 1));
const nowTxt = () => 'close';
const spyTxt = (d) => '<br>SPY’s 8 ' + sideTxt(d[5]) + ' its 21';
const cardSize = (r) => capital(r.cap) + ' cap';
const sizeTxt = cardSize;
const SIZE_COL = ['mc', 'Size', (r) => r.mc, -1, (r) => num(capital(r.cap))];
const PRICE_COL = ['d1', 'Day', (r) => r.d1, -1, (r) => num(pct(r.d1), tone(r.d1))];
const MOVE_COL = null;
const flipTd = (r, f) => pct(f, near(f));
const awayTxt = (d) => pct(Math.abs(d), near(d), false) + (d > 0 ? ' higher' : ' lower');
function flipSay(r, it) {
  const d = r.fp - 1, way = r.sd > 0 ? 'down' : 'up';
  if (!(r.fp > 0)) return 'No single close can cross it';
  if (Math.abs(d) > 0.6) return (it ? 'It has no' : 'No') + ' cross within reach';
  return crossing(r) ? (it ? 'It crosses ' : 'Crosses ') + way + ' if price holds, with ' + pct(Math.abs(d), near(d), false) + ' to spare' : (it ? 'It needs' : 'Needs') + ' a close ' + awayTxt(d) + ' to cross ' + way;
}
function backSay(r) {
  const d = r.fp - 1;
  if (!(r.fp > 0) || Math.abs(d) > 0.6) return ['Far from flipping back', 'Out of reach for one close'];
  return [crossing(r) ? 'Flips back if price holds' : 'Flips back ' + awayTxt(d), (!has(r.p) ? 'At the close of ' : (r.p < 0.05 ? '&lt;5%' : oddsCell(r.p)) + ' odds on ') + dShort(coming())];
}
const fundFlip = (r, d) => (crossing(r) ? '<small class="hit">set to cross</small>' : awayTxt(d));
const FUND_NOTE = 'Right: how far ' + (WK ? 'the week’s' : 'the next') + ' close has to be from the last one to cross.';
const flipCell = () => '';
const nextKey = (r) => r.p || 0;
const oddsOld = () => '';
const liveNote = () => '';
const atNow = () => '';
const CLOSE_HEAD = 'Close, from here';
const closeCells = (c, n) => '<td>' + (n === 'the last price' ? 'Unchanged' : pct(c - 1, near(c - 1))) + '</td><td><span>' + (n === 'the flip price' ? n : '') + '</span></td>';
function moveOf(r, q) { return { mv: has(q[4]) ? q[4] : null, big: has(q[4]) ? q[4] : q[5] }; }
const moveBox = ({ mv, big }) => '<strong class="' + tone(big) + '">' + pct(big) + '</strong><p>' + (has(mv) ? 'since the first open<br><span>after it crossed</span>' : (WK ? 'in the week' : 'on the day') + '<br><span>it crossed</span>') + '</p>';
const waitNote = () => 'Before this cross';
const truth = () => '';
const TIDE_NOTE = WK ? 'since 2007.' : 'over two years.';
function pastTable(N, tf) {
  const P = N.past[tf] || [], most = S.more.past ? P.length : 12;
  if (!P.length) return '<h2>Past crosses</h2><p>None on its ' + NAME[tf] + ' chart yet.</p>';
  return '<h2>Past crosses</h2><p>On its ' + NAME[tf] + ' chart. Waited is how long the 8 had been on the other side, lasted is how long it stayed, both in ' + (tf === 'w' ? 'weeks' : 'sessions') + '.</p><table class="mid"><thead><tr><th>Crossed</th><th></th><th class="n">Waited</th><th class="n">Lasted</th></tr></thead><tbody>' +
    P.slice(0, most).map(([d, s, w, n], i) => '<tr><td>' + dYear(d) + '</td><td><i class="k ' + (s > 0 ? 'up' : 'dn') + '"></i>' + (s > 0 ? 'up' : 'down') + '</td><td class="n">' + (w > 0 ? w : 'over ' + -w) + '</td><td class="n">' + (i ? n : '<span>so far</span> ' + n) + '</td></tr>').join('') + '</tbody></table>' +
    (P.length > 12 ? '<button class="more" id="past">Show ' + (S.more.past ? 'fewer' : P.length) + '</button>' : '');
}
const NOKING = { thin: 'too few open contracts to read', none: 'no option read', 'no king': 'no positive strike on its map', suspect: 'no clean option read', old: 'no recent option read' };
const kingAt = (K) => 1 + K.d;
function kingBox(K) {
  if (!K) return '';
  return '<h2>The king node</h2><p>' + (K.k ? 'A ' + STRENGTH[K.st] + ' king at <b>' + strike(K.k) + '</b>, ' + kingSay(K) + '. It is the strike with the most positive dealer gamma.' : capital(kingSay(K)) + '.') + '</p>';
}
const lostTxt = () => 'is not on this board.';
const priceBox = (N) => '<strong class="' + tone(N.d1) + '">' + pct(N.d1) + '</strong><small>on ' + dFull(N.asof) + ', ' + pct(N.dd, 0) + ' from the one-year high</small>';
const elsewhere = (N) => (N.fund ? '' : '<h2>Elsewhere</h2><p class="fams"><a href="../dw-hunter/#s=' + encodeURIComponent(N.s) + '">Demark DW Hunter</a><a href="' + twinUrl(OTHER) + '#s=' + encodeURIComponent(N.s) + '">8/21 ' + capital(NAME[OTHER]) + ' Cross</a></p>');
const fixNote = () => '';
const readTxt = (B, i, tf) => {
  const c = B.c[i], p = i > 0 && B.c[i - 1];
  return (p ? ' <span><b class="' + tone(c / p - 1) + '">' + pct(c / p - 1) + '</b> ' + (tf === 'w' ? 'in the week' : 'on the day') + '</span>' : '') + (i < B.c.length - 1 ? ' <span><b>' + pct(1 / c - 1) + '</b> since</span>' : '');
};
const twinUrl = (tf) => '../' + { w: 'weekly-cross', d: 'daily-cross' }[tf] + '/';
const headNote = (m, at) => (at ? '<span class="up">, updated ' + at + '</span>' : '');
function renderRules() {
  const m = M(), D = (t, d) => '<div><dt>' + t + '</dt><dd>' + d + '</dd></div>', U = BAR;
  $('#view').innerHTML = '<section class="rules"><h1>One question: which side of the 21 is the 8 on?</h1><p class="lead">Both are exponential averages of ' + NAME[TF] + ' closes. When the 8 moves from one side of the 21 to the other, that ' + U + ' is a cross.</p>' +
    '<div class="r3"><div class="a"><i></i><h2>The 8 and the 21</h2><p>The 8 follows the newest closes, the 21 takes longer to turn. The 8 on top means price has been rising faster than its own longer pace.</p></div>' +
    '<div class="u"><i></i><h2>Crossed up</h2><p>The 8 closed above the 21 after being below it. ' + (WK ? 'Only a finished week counts, so a cross is settled on its last session.' : 'It is read on daily closes only, never during the day.') + '</p></div>' +
    '<div class="d"><i></i><h2>Crossed down</h2><p>The 8 closed below the 21 after being above it. If the two are exactly level, the side stays as it was.</p></div>' +
    '<div class="f"><i></i><h2>The flip price</h2><p>The one close that would put the two averages level at the coming ' + (WK ? 'week’s close' : 'close') + ', shown as a move from the last close. Past it the name crosses, short of it nothing changes.</p></div></div>' +
    '<section class="notes"><h2>Reading the board</h2><dl>' +
    D('Set to cross', 'The price is already past the flip price. If it is still there at the ' + (WK ? 'week’s' : 'coming') + ' close, the name crosses.') +
    D('Odds', 'The chance of a cross at the coming close, judged by the size of the name’s own recent moves.') +
    D('Below for 21 ' + U + 's', 'How long the 8 had been on the other side before this cross. “Over” means its price history starts inside that stretch.') +
    D(capital(NAME[OTHER]) + ' agrees', 'On its ' + NAME[OTHER] + ' chart the 8 is on the same side now.' + (WK ? '' : ' A running week is read as if it ended at the last close.')) +
    D('The big number', WK ? 'For the newest crosses, the move since the first open after the cross. With the week just over there is no such open yet, so the card shows the move of that week. So do the cards of older weeks.' : 'The move on the day it crossed.') +
    D('King node', 'The strike with the most positive dealer gamma, read from each session’s option chains. It fills in overnight, and until then a king from the session before carries its date.') + '</dl></section>' +
    '<section class="notes"><h2>Reading the map</h2><dl>' +
    D('Across', 'How far the 8 is from the 21, in the name’s own usual ' + (WK ? 'weeks' : 'days') + '. Left is below, right is above. The scale is stretched near the line, where it matters.') +
    D('Up and down', 'Which way price is pulling the 8: how much the gap would change at the next close if price stayed where it is.') +
    D('The two coloured horns', 'There the pull is bigger than the gap, so the next close crosses if price holds.') +
    D('The path', 'Point at a dot to see where the name has been. Names travel clockwise: up on the left, across the line, down on the right.') +
    D('The timeline', 'Crosses in each of the last ' + m.ticks.length + ' ' + U + 's, up above and down below. Pick one to see the map and its list as they were.') + '</dl></section>' +
    '<section class="notes"><h2>Names and prices</h2><dl>' +
    D('Names', m.pool.toLocaleString() + ' mid, large and mega caps in the S&amp;P 500, Nasdaq-100, Russell 1000 and Russell 2000. Two share classes of one company share a card.') +
    D('Prices', 'Daily closes, regular hours only, shown as % moves from the last close. King strikes are option strikes.') + '</dl></section></section>';
}
