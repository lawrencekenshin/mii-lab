'use strict';
const RAW = 'https://raw.githubusercontent.com/lawrencekenshin/mii-lab/dw-hunter-data/dw-hunter/';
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
  const [m, b] = await Promise.all([getJSON(DATA + 'manifest.json'), getJSON(DATA + 'board.json')]);
  b.meta.built_utc = m.v === b.v ? m.generated_utc : null;
  b.rows.forEach((r) => { r.mc = -r.sz; });
  return b;
}
const stampOf = (manifest) => manifest.generated_utc;
const MORE = { rules: () => renderRules() };
function onLoad() {}
function onFind() {}
function onFit() {}
const tickTxt = (v) => { const p = Math.round((v - 1) * 1000) / 10; return (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%'; };
const lvl = () => '';
const far = (a, b) => ' ' + pct(a - 1) + (b == null ? '' : ' to ' + pct(b - 1));
const under = (v, r, bold) => 'under ' + (bold ? '<b>' + pct(v - 1) + '</b>' : pct(v - 1)) + ' from here';
const room = () => '';
const fromHere = () => '';
const closeTag = () => 'close';
const cardSize = (r) => capital(r.cap) + ' cap';
const sizeTxt = cardSize;
const tileEnd = (r) => '<span class="' + tone(r.d1) + '">' + pct(r.d1) + '</span>';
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
    row('Strength', capital(STRENGTH[K.st])) + row('On this strike', sessions(K.held), K.was ? 'before that ' + strike(K.was) : 'since the first reading') + row('Most of it expires', dShort(ex), sessionsLeft(ex)) +
    '</tbody></table><p class="fine">From the option chains of ' + dFull(K.on) + ': open interest and closing quotes.</p>';
}
function moveBox(r) {
  const fi = r.fi;
  return has(fi.mv) ? '<strong class="' + tone(fi.mv) + '">' + pct(fi.mv) + '</strong><p>in ' + sessions(fi.days) + (has(fi.pm) ? '<br><span>average name ' + pct(fi.pm) + '</span>' : '') + '</p>'
    : '<strong class="' + tone(r.d1) + '">' + pct(r.d1) + '</strong><p>on the day<br><span>first buy is the next open</span></p>';
}
const priceBox = (r, asof) => '<strong class="' + tone(r.d1) + '">' + pct(r.d1) + '</strong><small>on ' + dFull(asof) + ', ' + pct(r.dd, 0) + ' from the one-year high</small>';
const needTable = (r) => '<table class="mid"><thead><tr><th>Close of</th><th class="n">Under, from here</th></tr></thead><tbody>' + r.need.map(([d, v]) => '<tr><td>' + dFull(d) + '</td><td class="n">' + pct(v - 1) + '</td></tr>').join('') + '</tbody></table>';
const sinceTxt = (fi) => (has(fi.mv) ? 'Bought at the next open, it is <b class="' + tone(fi.mv) + '">' + pct(fi.mv) + '</b> after ' + sessions(fi.days) + (has(fi.pm) ? ', the average name ' + pct(fi.pm) : '') + '. The low since was ' + pct(fi.lo / fi.o - 1) + ' from that open, the high ' + pct(fi.hi / fi.o - 1) + '.' : 'The first buy is the next open.');
const tdstTxt = (v) => pct(v - 1) + ' from here.';
const pastFires = (N, past) => (past.length ? '<table class="mid"><thead><tr><th>Fired</th><th>Line</th></tr></thead><tbody>' + past.map((f) => '<tr><td>' + dYear(f.d) + '</td><td class="ln">' + (f.fl === 2 ? '<i class="k at"></i>at a line' : f.fl === 1 ? '<i class="k ring"></i>near one' : '<i class="k no"></i>') + '</td></tr>').join('') + '</tbody></table><p class="fine">2013 to 2023, and since September 2026.</p>' : '<p>No other fire in 2013 to 2023 or since September 2026.</p>');
const lostTxt = () => 'is not on this board.';
const quarterBand = (B) => [B.bl, B.bh];
const bandNote = ': the BMSB on 3-month bars';
const barTxt = (B, i, tf, k) => {
  const c = B.c[i], p = i > 0 && B.c[i - 1], q = [];
  if (p) q.push('<b class="' + tone(c / p - 1) + '">' + pct(c / p - 1) + '</b> on the ' + { D: 'day', W: 'week', Q: 'quarter' }[tf]);
  if (i < B.c.length - 1) q.push(pct(1 / c - 1) + ' since');
  if (k > 0) q.push('count <b>' + k + '</b>');
  return (q.length ? ' ' : '') + q.join(', ');
};
const headNote = () => '';
function renderRules() {
  const m = S.board.meta, D = (a, b) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>';
  const T = [['w', 'Weekly 9', 'Nine weekly closes in a row, each under the close four weeks earlier. During the week it is read as if the week ended at the last close, so it is not final until then.', 'Up to 25 points.'],
    ['d', 'Daily 8 or 9', 'The same count on daily closes, standing at 8 or 9 on the last close. An equal or higher close breaks the run.', 'Up to 25 points.'],
    ['l', 'At the line', 'Price is trading at its 200-week average or in its 3M band, the BMSB on 3-month bars.', 'Up to 30 points, most of them for the 200-week.'],
    ['kn', 'King node', 'The strike with the most positive dealer gamma.', 'Up to 20 points for a strong king in reach above the price.']];
  $('#view').innerHTML = '<section class="rules"><h1>Three lights make the full setup. The king node is the fourth part of the score.</h1><p class="lead">The first two are a fire. The third is what NVDA had on Dec 15: a daily 8, a weekly 9 from the week before, and price at its 200-week average. All four together make a score out of 100.</p>' +
    '<div class="r3">' + T.map(([c, t, d, p]) => '<div class="' + c + '"><i></i><h2>' + t + '</h2><p>' + d + '</p><p class="pts">' + p + '</p></div>').join('') + '</div>' +
    '<section class="notes"><h2>The ranking</h2><dl>' + D('What the score is', 'How much of the setup is in place.') +
    D('The order', 'Names that fired in the last five sessions come first, by score. Names still waiting follow, by score.') +
    D('After a fire', 'The counts and the line stay as they were on the fire. The king moves every night, so the score can too.') + '</dl></section>' +
    '<section class="notes"><h2>Stages</h2><dl>' + D('One week out', 'The weekly count is at 8. A weekly close under the level shown makes it a 9.') +
    D('Armed', 'The weekly 9 is in and the daily count is still under 8, or already past 9.') + D('Firing', 'Both counts are there on the last close.') +
    D('Fired', 'A fire in the last five sessions. If the week then closes too high for its weekly 9 to stand, the card says so and dims.') + '</dl></section>' +
    '<section class="notes"><h2>Finer points</h2><dl>' + D('Earliest fire', 'The first session both counts could be there, if every close keeps them going.') +
    D('The king node', 'Read from each session’s option chains: open interest and closing quotes. It fills in overnight, and until then a king from the session before carries its date.') +
    D('Names', m.pool.toLocaleString() + ' mid, large and mega caps in the S&amp;P 500, Nasdaq-100, Russell 1000 and Russell 2000.') +
    D('Prices', 'Daily closes, regular hours only, shown as % moves from the last close. King strikes are option strikes.') + '</dl></section></section>';
}
