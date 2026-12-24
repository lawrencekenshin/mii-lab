'use strict';
const RAW = 'https://raw.githubusercontent.com/lawrencekenshin/mii-lab/mw-hunter-data/mw-hunter/';
const DATA = /(^|\.)github\.io$/i.test(location.hostname) ? RAW : 'snap/', LOST = 'The board did not load. Try again in a minute.';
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
async function getBoard() {
  const m = await getJSON(DATA + 'manifest.json'), b = await getJSON(DATA + 'board.json?v=' + m.v);
  b.meta.built_utc = m.v === b.v ? m.generated_utc : null;
  b.rows.forEach((r) => { r.px = 1; r.mc = -r.sz; });
  return b;
}
const getStamp = async () => (await getJSON(DATA + 'manifest.json')).v;
const stampOf = (b) => b.v;
const getName = (s) => getJSON(DATA + 'names/' + encodeURIComponent(s) + '.json?v=' + S.board.v);
function showTab() { const n = $('.sitehdr .tabs'), c = $('.sitehdr [aria-current]'); n.scrollLeft = c.offsetLeft - n.offsetLeft - (n.clientWidth - c.offsetWidth) / 2; }
showTab();
const MORE = { rules: () => renderRules() };
function onLoad() {}
function onFit() {}
function onFind() {}
const tickTxt = (v) => { const p = Math.round((v - 1) * 1000) / 10; return (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%'; };
const lvl = () => '';
const far = (a, b) => ' ' + pct(a - 1) + (b == null ? '' : ' to ' + pct(b - 1));
const under = (v, r, bold, again) => 'under ' + (bold ? '<b>' + pct(v - 1) + '</b>' : pct(v - 1)) + (again ? '' : ' from here');
const fromHere = () => '';
const closeTag = () => 'close';
const nowTxt = () => '';
const cardSize = (r) => capital(r.cap) + ' cap';
const sizeTxt = cardSize;
const PRICE_COL = null;
const SIZE_COL = { k: 'mc', t: 'Size', n: 1, v: (r) => -r.mc, c: (r) => capital(r.cap) };
const NOKING = { thin: 'too few open contracts to read', none: 'no option read', 'no king': 'no positive strike on its map', suspect: 'no clean option read', old: 'no recent option read' };
const kingAt = (K) => 1 + K.d;
const strikeOf = (p) => p[2];
const gammaTxt = (v) => pct(Math.abs(v), 0, false) + ' of the king’s ' + (v < 0 ? 'size, puts' : 'size');
function kingBox(K) {
  if (!K.k) return '<h2>The king node</h2><p>' + capital(kingSay(K)) + '.</p>';
  const row = (a, b, c) => '<tr><td>' + a + '</td><td class="n">' + b + '</td><td>' + (c || '') + '</td></tr>', ex = 20000000 + Number(K.ex);
  const place = { reach: 'In reach by the time most of its options expire.', stretch: 'A stretch by the time most of its options expire.', far: 'Out of reach by the time most of its options expire.', at: 'Price is already there.', under: 'Not a target from here.' }[K.pl];
  return '<h2>The king node</h2><p><b>' + strike(K.k) + '</b> is ' + away(K.d).replace(' above', ' above the close').replace(' below', ' below the close') + '. ' + place + '</p><table class="mid king"><tbody>' +
    row('Strength', capital(STRENGTH[K.st])) + row('On this strike', sessions(K.held), K.was ? 'before that ' + strike(K.was) : 'since the first reading') + row('Most of it expires', dShort(ex), daysLeft(ex)) +
    '</tbody></table><p class="fine">From the option chains of ' + dFull(K.on) + ': open interest and closing quotes.</p>';
}
const TRUTH = 'What a fire means: a stock deep into a long fall. Its monthly count has reached 9 and its weekly count 8 or 9. <a href="#rules">See the Rules</a>';
const firedNote = (past) => (past.some((r) => has(r.fi.mv)) ? 'A fire of the last five weeks shows its move since the next open, the first price you could have paid.' : 'The newest first.');
const fireBox = (r, fi) => (has(fi.mv) ? '<strong class="' + tone(fi.mv) + '">' + pct(fi.mv) + '</strong><p>in ' + sinceFire(fi) + (has(fi.pm) ? '<br><span>average name ' + pct(fi.pm) + '</span>' : '') + '</p>'
  : live(r) ? '<strong class="' + tone(r.w1) + '">' + pct(r.w1) + '</strong><p>in the week it fired<br><span>first buy is the next open</span></p>'
    : '<strong>' + pct(r.dd, 0) + '</strong><p>from the one-year high<br><span>fired ' + sinceFire(fi) + ' ago</span></p>');
const lostTxt = () => 'is not on this board.';
const priceBox = (r, asof) => '<strong class="' + tone(r.d1) + '">' + pct(r.d1) + '</strong><small>on ' + dFull(asof) + ', ' + pct(r.dd, 0) + ' from the one-year high</small>';
const NEED_HEAD = '<th class="n">Under, from here</th>';
const needCells = (v) => '<td class="n">' + pct(v - 1) + '</td>';
const sinceTxt = (fi) => (has(fi.mv) ? 'Bought at the next open, it is <b class="' + tone(fi.mv) + '">' + pct(fi.mv) + '</b> after ' + sinceFire(fi) + (has(fi.pm) ? ', the average name ' + pct(fi.pm) : '') + '. The low since is ' + pct(fi.lo / fi.o - 1) + ' from that open, the high ' + pct(fi.hi / fi.o - 1) + '.' : fi.days ? '' : 'The first buy is the next open.');
const tdstTxt = (v) => pct(v - 1) + ' from here.';
const pastFires = (N, past) => (past.length ? '<table class="mid"><thead><tr><th>Fired in the week to</th><th>Line</th></tr></thead><tbody>' + past.map((f) => '<tr' + (f.undone ? ' class="undone"' : '') + '><td>' + dYear(f.d) + '</td><td class="ln">' + (f.fl === 2 ? '<i class="k at"></i>at a line' : f.fl === 1 ? '<i class="k ring"></i>near one' : '<i class="k no"></i>') + '</td></tr>').join('') + '</tbody></table>' + (past.some((f) => f.undone) ? '<p class="fine">Dimmed: the month’s close undid its 9.</p>' : '')
  : '<p>No other fire in its price history.</p>');
const quarterBand = (B) => [B.bl, B.bh];
const BAND_NOTE = ': the BMSB on 3-month bars';
const barTxt = (B, i, tf, k, q) => {
  const c = B.c[i], p = i > 0 && B.c[i - 1], say = [];
  if (p) say.push('<b class="' + tone(c / p - 1) + '">' + pct(c / p - 1) + '</b> ' + { D: 'on the day', W: 'in the week', M: 'in the month', Q: 'in the quarter' }[tf]);
  if (i < B.c.length - 1) say.push(pct(1 / c - 1) + ' since');
  if (k > 0) say.push('count <b>' + k + '</b>');
  if (q) say.push((k > 0 ? 'monthly' : 'monthly count') + ' <b>' + q + '</b>');
  return (say.length ? ' ' : '') + say.join(', ');
};
const sibling = () => '../dw-hunter/';
const headNote = () => '';
function renderRules() {
  const m = S.board.meta, D = (a, b) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>', n = S.rows.filter((r) => r.fi && r.fi.d >= m.regime).length;
  const T = [['m', 'Monthly 9', 'Nine monthly closes in a row, each under the close four months earlier. While a month runs it is read as if it ended at the last close, so it is not final until then.', 'Up to 25 points.'],
    ['w', 'Weekly 8 or 9', 'The same count on weekly closes, standing at 8 or 9 at the week’s last close. During the week a fire is only forming. An equal or higher close breaks the run.', 'Up to 25 points.'],
    ['l', 'At the line', 'Price is trading at its 200-week average or in its 3M band, the BMSB on 3-month bars.', 'Up to 30 points, most of them for the 200-week.'],
    ['kn', 'King node', 'The strike with the most positive dealer gamma.', 'Up to 20 points for a strong king in reach above the price.']];
  $('#view').innerHTML = '<section class="rules"><h1>The weekly and daily board, one timeframe up.</h1><p class="lead">A monthly 9 takes the place of the weekly 9, and a weekly 8 or 9 the place of the daily one. The first two are a fire. The line and the king complete the score out of 100. It is rare: ' + word(n) + ' ' + plural(n, 'name has', 'names have') + ' fired since ' + dShort(m.regime) + '.</p>' +
    '<div class="r3">' + T.map(([c, t, d, p]) => '<div class="' + c + '"><i></i><h2>' + t + '</h2><p>' + d + '</p><p class="pts">' + p + '</p></div>').join('') + '</div>' +
    '<section class="notes"><h2>The ranking</h2><dl>' + D('What the score is', 'How much of the setup is in place, not a forecast.') +
    D('The order', 'Names that fired in the last five weeks come first, by score. Names still waiting follow, by score.') +
    D('After a fire', 'The counts and the line stay as they were on the fire. The king moves every night, so the score can too.') + '</dl></section>' +
    '<section class="notes"><h2>Stages</h2><dl>' + D('One month out', 'The monthly count is at 8. A monthly close under the level shown makes it a 9.') +
    D('Armed', 'The monthly 9 is in and the weekly count is still under 8, or already past 9.') +
    D('On deck', 'Armed or one month out, with a fire possible within five weeks. The odds stand beside it.') +
    D('Firing', 'New at this week’s close: both counts are there. During the week the card says forming, with the level the week has to close under and the odds.') +
    D('Fired', 'Both counts were there at one of the last five weekly closes. If the month then closes too high for its 9 to stand, the card says so and dims.') +
    D('Earliest fire', 'The first weekly close at which both counts can be there, whatever prices do until then.') + '</dl></section>' +
    '<section class="notes"><h2>Finer points</h2><dl>' + D('Odds', 'The chance of a fire, judged by the size of the name’s own recent moves.') +
    D('Near a line', 'Price is close to it but has not traded there. Near does not count as at the line.') +
    D('The king node', 'Read from each session’s option chains: open interest and closing quotes. It fills in overnight, and until then a king from the session before carries its date.') +
    D('A shorter clock', 'Most of a king’s options expire within weeks, while a monthly 9 plays out over months. Treat it as the near target, not the whole move.') +
    D('Names', m.pool.toLocaleString() + ' mid, large and mega caps in the S&amp;P 500, Nasdaq-100, Russell 1000 and Russell 2000.') +
    D('Prices', 'Daily closes, regular hours only, shown as % moves from the last close. King strikes are option strikes.') + '</dl></section></section>';
}
