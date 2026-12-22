'use strict';
const armed = (r) => r.wa != null && r.wa <= FRESH && r.t !== 'fire' && r.t !== 'fired';
const weekOut = (r) => r.w === 8 && !armed(r) && r.t !== 'fire' && r.t !== 'fired';
const byRank = (a, b) => a.rk - b.rk;
const isFull = (r) => (r.t === 'fire' || r.t === 'fired') && r.fi.fl === 2 && !r.fi.undone;
function median(v) { const s = v.slice().sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; }
function renderHunt() {
  const m = S.board.meta, rows = S.rows.filter(capOK);
  const fire = rows.filter((r) => r.t === 'fire'), fired = rows.filter((r) => r.t === 'fired');
  const ff = fire.filter(isFull).length, fd = fired.filter(isFull).length;
  let say = fire.length ? capital(word(fire.length)) + ' ' + plural(fire.length, 'name is', 'names are') + ' firing' + (ff ? ', ' + word(ff) + ' with the full setup.' : '.') : 'Nothing is firing.';
  if (fired.length) say += ' <span>' + capital(word(fired.length)) + (fire.length ? ' more' : '') + ' fired in the last five sessions' + (fd ? ', ' + word(fd) + ' with the full setup.' : '.') + '</span>';
  const mv = fired.concat(fire).filter((r) => has(r.fi.mv));
  const next = rows.filter((r) => r.soon && r.t !== 'fire').sort((a, b) => a.soon - b.soon || (b.od ? b.od.p5 : 0) - (a.od ? a.od.p5 : 0));
  let sub = '';
  if (mv.length > 2) sub += 'Bought at the open after each fire, the middle one is ' + pct(median(mv.map((r) => r.fi.mv))) + ', against ' + pct(median(mv.map((r) => r.fi.pm).filter(has))) + ' for the average name. ';
  if (next.length) sub += 'The next fire can come on ' + dFull(m.ahead[next[0].soon - 1]) + ' at the earliest' + (next[0].od ? ': ' + esc(next[0].s) + ', ' + pct(next[0].od.p5, 0, false) + ' odds.' : '.');
  const steps = [['coming', rows.filter(weekOut).length, 'One week out', 'weekly count at 8'], ['coming', rows.filter(armed).length, 'Armed', 'weekly 9 in, waiting'],
    ['firing', fire.length, 'Firing', 'daily 8 or 9 too'], ['fired', fired.length, 'Fired', 'last five sessions']];
  let h = '<section class="hero"><div class="say"><h1>' + say + '</h1><p class="lead">' + sub + '</p>' +
    '<ol class="pipe">' + steps.map(([id, n, t, d], i) => '<li class="p' + i + (n ? '' : ' zero') + '"><button data-to="' + id + '"><b>' + n + '</b><span>' + t + '</span><small>' + d + '</small></button></li>').join('') + '</ol>' +
    '<section class="ranks" id="ranks" aria-label="The ranking"></section></div>' +
    '<div class="side"><figure class="zone"><figcaption><h2>Strike zone</h2><p>One dot per name with a weekly count of 6 or more. The boxed corner is a fire.</p>' +
    '<p class="key"><span><i class="k at"></i>at its 200-week or 3M band</span><span><i class="k"></i>away from both</span><span><i class="k s1"></i><i class="k s2"></i><i class="k s3"></i>mid, large, mega cap</span></p></figcaption>' +
    '<div class="z-plot" id="z-plot"></div><div class="scrub" id="scrub"></div></figure><figure class="tide" id="tide"></figure></div></section>';
  const byNew = (a, b) => b.fi.last.localeCompare(a.fi.last) || a.rk - b.rk;
  const how = S.order === 'new' ? byNew : byRank, f1s = fire.sort(how), f2s = fired.sort(how);
  const order = '<div class="seg" id="order" role="group" aria-label="Order of the cards">' + [['rank', 'By rank'], ['new', 'Newest first']].map(([k, w]) => '<button data-v="' + k + '" class="' + (S.order === k ? 'on' : '') + '" aria-pressed="' + (S.order === k) + '">' + w + '</button>').join('') + '</div>';
  if (f1s.length) h += '<section class="sec" id="firing"><header><h2>Firing now</h2><b>' + f1s.length + '</b><p>Weekly 9 in, and the daily count at 8 or 9 on ' + dDay(m.asof) + '’s close.</p>' + order + '</header><div class="cards">' + f1s.map(card).join('') + '</div></section>';
  if (f2s.length) h += '<section class="sec" id="fired"><header><h2>Fired in the last five sessions</h2><b>' + f2s.length + '</b><p>Moves start at the open after the fire, the first price you could have paid.</p>' + (f1s.length ? '' : order) + '</header><div class="cards">' + f2s.map(card).join('') + '</div></section>';
  h += coming(rows);
  $('#view').innerHTML = h;
  if (S.day == null || S.day >= m.trail.length) S.day = m.trail.length - 1;
  ranks($('#ranks'));
  Zone.scrub($('#scrub'));
  Zone.mount($('#z-plot'));
  tide($('#tide'));
  paintMinis();
  $$('.pipe button').forEach((b) => { b.onclick = () => { const t = $('#' + b.dataset.to) || $('#fired') || $('#coming'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
  $$('#order button').forEach((b) => { b.onclick = () => { S.order = b.dataset.v; const y = scrollY; renderHunt(); scrollTo(0, y); }; });
  const mb = $('#more');
  if (mb) mb.onclick = () => { S.more = true; const y = scrollY; renderHunt(); scrollTo(0, y); };
}
function ranks(host) {
  const all = S.rows.filter((r) => capOK(r) && hunted(r)).sort(byRank), W = all.filter((r) => !r.fi), on = S.list === 'wait' ? 'wait' : 'all', L = on === 'wait' ? W : all;
  const n = innerWidth > 1240 ? Math.max(7, Math.min(12, Math.floor((innerHeight - host.offsetTop - 118) / 39))) : 8, show = L.slice(0, n);
  const some = show.some((r) => r.fi), rest = show.some((r) => !r.fi);
  let h = '<header><h2>Ranked</h2><div class="seg" role="group" aria-label="Which names">' + [['all', 'All', all.length], ['wait', 'Waiting', W.length]].map(([k, w, c]) => '<button data-v="' + k + '" class="' + (on === k ? 'on' : '') + '" aria-pressed="' + (on === k) + '">' + w + ' ' + c + '</button>').join('') + '</div></header>';
  if (!L.length) h += '<p class="late">No name of this size.</p>';
  else {
    h += '<div class="r-h"><span>Score<i> out of 100</i></span><span>King node</span><span>' + (some && rest ? 'Move, odds' : some ? 'Since' : 'Odds') + '</span></div><ol style="min-height:' + Math.min(n, all.length) * 39 + 'px">';
    for (const r of show) {
      const end = !r.fi ? '<span class="n">' + pct(r.p15, 0, false) + '</span>' : has(r.fi.mv) ? '<span class="n ' + tone(r.fi.mv) + '">' + pct(r.fi.mv) + '</span>' : '<span class="n">new</span>';
      h += '<li><a href="#s=' + esc(r.s) + '"' + (r.fi && r.fi.undone ? ' class="undone"' : '') + '><em>' + r.rk + '</em><b title="' + esc(r.n) + '">' + esc(r.s) + '</b><i>' + esc(r.n) + '</i>' + sbar(r.sc) + '<strong>' + sum(r.sc) + '</strong>' + kingCell(r.kg) + end + '</a></li>';
    }
    h += '</ol><p class="r-f">' + (rest ? '<span>Odds are of a fire within three weeks.</span>' : '<span>Since the open after the fire.</span>') + (L.length > n ? '<a href="#table">All ' + all.length + ' in the table</a>' : '') + '</p>';
  }
  host.innerHTML = h;
  $$('.seg button', host).forEach((b) => { b.onclick = () => { S.list = b.dataset.v; ranks(host); }; });
}
function tide(host) {
  host.innerHTML = '';
  const c = getComputedStyle(host), room = host.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom);
  const B = S.board.breadth, n = B.length, W = Math.max(280, host.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)), gap = 30, top = 20;
  const both = Math.max(96, Math.min(250, (innerWidth > 1240 ? room : 0) - top - gap - 22) || 178), h1 = Math.round(both * 0.58), h2 = Math.round(both * 0.42), H = top + h1 + gap + h2 + 20;
  const bw = W / n, m1 = Math.max(...B.map((b) => b.fresh), 1), m2 = Math.max(...B.map((b) => b.new), 1);
  const y1 = top + h1, y2 = y1 + gap + h2, w = Math.max(2, bw - 2);
  let s = '<figcaption class="sr">Weekly 9s and new fires, week by week, over the last year</figcaption><svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Names with a weekly 9 in, now ' + B[n - 1].fresh + ', year high ' + m1 + '. New fires by week, year high ' + m2 + '.">';
  const bar = (i, v, mx, hh, base, c) => { const k = v ? Math.max(2, v / mx * hh) : 0; return k ? '<path class="' + c + '" d="M' + f1(i * bw + (bw - w) / 2) + ' ' + f1(base) + 'v-' + f1(k - 1) + 'q0 -1 1 -1h' + f1(w - 2) + 'q1 0 1 1v' + f1(k - 1) + 'z"/>' : ''; };
  let pm = null;
  B.forEach((b, i) => {
    s += bar(i, b.fresh, m1, h1, y1, 't-w') + bar(i, b.new, m2, h2, y2, 't-d');
    const mo = b.w.slice(5, 7);
    if (mo !== pm && pm !== null && Number(mo) % 3 === 1) s += '<text class="ax" x="' + f1(i * bw) + '" y="' + (H - 4) + '">' + MON[Number(mo) - 1] + (mo === '01' ? ' ' + b.w.slice(0, 4) : '') + '</text>';
    pm = mo;
  });
  s += '<line class="z-g" x1="0" x2="' + W + '" y1="' + y1 + '" y2="' + y1 + '"/><line class="z-g" x1="0" x2="' + W + '" y1="' + y2 + '" y2="' + y2 + '"/>';
  s += '<text class="t-l" x="0" y="12">Names with a weekly 9 in: <tspan>' + B[n - 1].fresh + ' now</tspan>, ' + m1 + ' at the year’s peak</text><text class="t-l" x="0" y="' + (y1 + 19) + '">New fires a week: <tspan>' + B[n - 1].new + ' this week</tspan>, ' + m2 + ' at the peak</text>';
  s += '<rect class="t-h" id="t-h" y="' + (top - 4) + '" width="' + f1(bw) + '" height="' + (y2 - top + 4) + '" visibility="hidden"/></svg>';
  host.innerHTML = s;
  const svg = $('svg', host), hl = $('#t-h');
  svg.onpointermove = (e) => {
    const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n))), b = B[i];
    hl.setAttribute('x', f1(i * bw));
    hl.setAttribute('visibility', 'visible');
    Tip.show('<b>' + b.fresh + '</b> with a weekly 9 in<br><b>' + b.new + '</b> new ' + plural(b.new, 'fire') + '<br><span>Week of ' + dYear(b.w) + '</span>', e.clientX, e.clientY);
  };
  svg.onpointerleave = () => { hl.setAttribute('visibility', 'hidden'); Tip.hide(); };
}
function card(r) {
  const fi = r.fi, full = isFull(r), ln = lineWords(fi.f2, fi.fb, fi.fl), K = r.kg;
  const wk = fi.undone ? 'undone by the week’s close' : 'week of ' + dShort(fi.wd) + (fi.prov ? ', not final' : '');
  const cell = (c, on, a, b) => '<div class="' + c + (on ? ' on' : '') + '"><dt>' + a + '</dt><dd>' + b + '</dd></div>';
  return '<article class="card' + (full ? ' full' : '') + (fi.undone ? ' undone' : '') + (r.t === 'fire' ? ' firing' : '') + '" tabindex="0" data-s="' + esc(r.s) + '" aria-label="' + esc(r.s) + ', ' + esc(r.n) + ', rank ' + r.rk + '">' +
    '<header><i title="Rank">' + r.rk + '</i><h3>' + esc(r.s) + '</h3><p title="' + esc(r.n) + '">' + esc(r.n) + '</p><em>' + (full ? 'Full setup' : cardSize(r)) + '</em><b title="' + pointsSay(r.sc) + '">' + sum(r.sc) + '</b></header>' + sbar(r.sc, 'wide') +
    '<div class="mini" data-m="' + esc(r.s) + '"></div><div class="mv">' + moveBox(r) + '</div><dl class="tri four">' +
    cell('w', !fi.undone, 'Weekly 9', wk) + cell('d', true, 'Daily ' + fi.db + (fi.last !== fi.d ? ' and 9' : ''), dSpan(fi.d, fi.last)) +
    cell('l', fi.fl === 2, fi.fl === 2 ? 'At ' + ln.name : fi.fl === 1 ? 'Near ' + ln.name : 'Away from both', ln.where ? (fi.fl ? '' : ln.name + ' is ') + (fi.fl ? ln.where : pct(Math.abs(lineDist(fi)), 0, false) + (lineDist(fi) > 0 ? ' lower' : ' higher')) : 'under 200 weeks of prices') +
    cell('kn', K.pts > 0, K.k ? 'King ' + strike(K.k) : 'No king', kingSay(K)) + '</dl></article>';
}
function lineDist(f) { const a = f.f2 ? f.f2[1] : null, b = f.fb ? f.fb[2] : null; return a == null ? b : b == null ? a : Math.abs(a) <= Math.abs(b) ? a : b; }
function mini(r, W) {
  const sp = r.sp, n = sp.c.length, H = 142, pt = 8, pb = 17;
  const lo = Math.min(...sp.l), hi = Math.max(...sp.h), reach = (hi - lo || hi * 0.02) * 0.32;
  const f2 = lastOf(sp.f2), b0 = lastOf(sp.bl), b1 = lastOf(sp.bh);
  const s2 = f2 != null && f2 > lo - reach && f2 < hi + reach, sb = b0 != null && b1 > lo - reach && b0 < hi + reach;
  let a = lo, b = hi;
  if (s2) { a = Math.min(a, f2); b = Math.max(b, f2); }
  if (sb) { a = Math.min(a, Math.max(b0, lo - reach)); b = Math.max(b, Math.min(b1, hi + reach)); }
  const K = r.kg.k && kingAt(r.kg), sk = K && K > lo - reach && K < hi + reach;
  if (sk) { a = Math.min(a, K); b = Math.max(b, K); }
  const pad = (b - a) * 0.05, y0 = scaleY(a - pad, b + pad, pt, H - pb), y = (v) => y0(Math.max(a - pad, Math.min(b + pad, v)));
  const bw = W / n, x = (i) => bw * (i + 0.5), A = num8(r.fi.d), Z = num8(r.fi.last);
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">';
  sp.t.forEach((t, i) => { if (t >= A && t <= Z && (sp.num[i] === -8 || sp.num[i] === -9)) s += '<rect class="m-fire" x="' + f1(x(i) - bw / 2) + '" y="0" width="' + f1(bw) + '" height="' + H + '"/>'; });
  if (sb) s += '<path class="m-band" d="' + bandPath(sp.bl, sp.bh, 0, n, x, y) + '"/>';
  if (s2) s += '<path class="m-200" d="' + linePath(sp.f2, 0, n, x, y) + '"/>';
  const e = sp.t.findIndex((t) => t > A);
  if (e > 0 && r.fi.o) s += '<path class="m-in" d="M' + f1(x(e)) + ' ' + f1(y(r.fi.o)) + 'H' + W + '"/><path class="m-tri" d="M' + f1(x(e) - bw * 0.62) + ' ' + f1(y(r.fi.o)) + 'l-6 -4v8z"/>';
  s += candles(sp, 0, n, x, y, bw);
  if (sk) s += '<path class="m-k" d="' + stepPath(sp.k.map((v) => (v != null && v >= a - pad && v <= b + pad ? v : null)), 0, n, x, y, bw) + '"/>';
  sp.num.forEach((k, i) => {
    if (k >= 0) return;
    const hot = k === -8 || k === -9;
    if (k < -9) return;
    s += '<text class="dg' + (hot ? ' hot' : '') + '" x="' + f1(x(i)) + '" y="' + f1(y(sp.l[i]) + (hot ? 11.5 : 9.5)) + '">' + (-k) + '</text>';
  });
  const lab = (t, v, up) => '<text class="m-lab" x="4" y="' + f1(Math.max(10, Math.min(H - 5, v + (up ? -4 : 11)))) + '">' + t + '</text>';
  if (s2) { const f = sp.f2.find((v) => v != null); s += lab('200-week', y(f), !sb || f >= (b0 + b1) / 2); }
  if (sb) { const f = sp.bl.find((v) => v != null), g = sp.bh.find((v) => v != null); s += s2 && f2 < (b0 + b1) / 2 ? lab('3M band', y(g), true) : lab('3M band', y(f), false); }
  if (K) {
    const t = strike(r.kg.k) + (sk ? '' : K > hi ? ' ↑' : ' ↓'), w = t.length * 6.6 + 18, up = sk ? y(K) > 24 : K > hi, v = sk ? y(K) + (up ? -5 : 14) : up ? 13 : H - pb;
    s += '<g class="m-kg' + (r.kg.pts ? '' : ' off') + '" transform="translate(' + f1(W - w) + ' ' + f1(v) + ')"><path d="' + CROWN + '" transform="translate(0 -9.5) scale(.82)"/><text x="16">' + t + '</text></g>';
  }
  return s + '</svg>';
}
function paintMinis() {
  $$('.mini[data-m]').forEach((el) => {
    const r = S.by[el.dataset.m], w = Math.round(el.clientWidth);
    if (!r || !r.sp || !w || el.dataset.w === String(w)) return;
    el.dataset.w = String(w);
    el.innerHTML = mini(r, w);
  });
}
function need(r) {
  if (armed(r)) {
    if (r.w9.prov) return 'Weekly 9 is final if the week closes ' + under(r.wtg, r);
    return 'Weekly 9 is in, good until ' + dShort(r.w9.until);
  }
  return (r.wc ? 'Next week' : 'This week') + ' must close ' + under(r.wtg, r) + room(r.wtg, r);
}
function coming(rows) {
  const m = S.board.meta;
  const near = rows.filter((r) => r.soon && r.soon <= 10 && r.t !== 'fire' && r.t !== 'fired' && weekly(r) >= 7)
    .sort((a, b) => a.soon - b.soon || (a.rk || 999) - (b.rk || 999) || b.mc - a.mc);
  const late = rows.filter((r) => armed(r) && !r.soon).sort((a, b) => b.mc - a.mc);
  if (!near.length && !late.length) return '';
  const cut = S.more ? near.length : Math.min(near.length, 30);
  let h = '<section class="sec" id="coming"><header><h2>Coming up</h2><b>' + near.length + '</b><p>The first session each name could fire, if every close until then keeps its counts going. Best score first within each day.</p></header><div class="groups">', day = null;
  near.slice(0, cut).forEach((r) => {
    if (r.soon !== day) {
      if (day !== null) h += '</div></div>';
      day = r.soon;
      const k = near.filter((q) => q.soon === day).length;
      h += '<div class="grp' + (k < 4 ? ' g' + k : '') + '"><h3 class="day">' + dFull(m.ahead[day - 1]) + ' <span>in ' + sessions(day) + ', ' + k + ' ' + plural(k, 'name') + '</span></h3><div class="tiles">';
    }
    const K = r.kg;
    h += '<a class="tile" href="#s=' + esc(r.s) + '"><span class="t1"><b>' + esc(r.s) + '</b><i>' + esc(r.n) + '</i><em>' + tileEnd(r) + '</em></span>' +
      (r.sc ? '<span class="t0">' + sbar(r.sc) + '<b>' + sum(r.sc) + '</b><small>rank ' + r.rk + '</small></span>' : '') +
      '<span class="t2">' + nine(weekly(r), 'w', 'weekly count') + nine(r.d, 'd', 'daily count') + '</span>' +
      '<span class="t3">' + need(r) + '</span>' + (r.fl === 2 || K.pts || r.od ? '<span class="t4">' + (r.fl === 2 ? '<span><i class="k at"></i>' + lineWords(r.f2, r.fb, 2).txt + '</span>' : '') + (K.pts ? '<span>' + crown + 'King ' + strike(K.k) + ', ' + kingSay(K) + '</span>' : '') + (r.od ? '<strong>' + pct(r.od.p5, 0, false) + ' odds within five sessions</strong>' : '') + '</span>' : '') + '</a>';
  });
  if (day !== null) h += '</div></div>';
  h += '</div>';
  if (cut < near.length) h += '<button class="more" id="more">Show the other ' + (near.length - cut) + '</button>';
  if (late.length) h += '<p class="late">' + capital(word(late.length)) + ' ' + plural(late.length, 'name has', 'names have') + ' a weekly 9 that runs out before the daily count can reach 8: ' + late.map((r) => '<a href="#s=' + esc(r.s) + '">' + esc(r.s) + '</a>').join(' ') + '</p>';
  return h + '</section>';
}
const stageNo = (r) => (r.t === 'fire' ? 0 : r.t === 'fired' ? (r.fi.undone ? 1.5 : 1) : r.t === 'deck' ? 2 : armed(r) ? (r.soon ? 3 : 5) : weekOut(r) ? 4 : 9);
function stage(r) {
  const n = stageNo(r);
  return n === 0 ? '<b>Firing</b>' : n < 2 ? 'Fired ' + dShort(r.fi.d) : n === 2 ? 'On deck, ' + pct(r.od.p5, 0, false) : n === 3 ? 'Armed' : n === 5 ? 'Armed, running out' : n === 4 ? 'One week out' : '';
}
const absd = (r) => { const a = r.f2 ? Math.abs(r.f2[1]) : 9, b = r.fb ? Math.abs(r.fb[2]) : 9; return Math.min(a, b); };
const KSORT = { reach: 0, stretch: 1, at: 2, far: 3, under: 4 };
const COLS = [
  { k: 'rk', t: 'Rank', n: 1, v: (r) => r.rk || 1000 - r.w * 10 - r.d }, { k: 's', t: 'Ticker', v: (r) => r.s }, { k: 'n', t: 'Company', v: (r) => (r.n || '').toLowerCase() },
  { k: 'sc', t: 'Score', v: (r) => (r.sc ? -sum(r.sc) : 1) }, { k: 'kg', t: 'King node', v: (r) => (r.kg.k ? KSORT[r.kg.pl] * 10 + Math.abs(r.kg.d) : 99) },
  { k: 'stage', t: 'Stage', v: (r) => stageNo(r) * 100 + (r.fi && stageNo(r) < 2 ? r.fi.ago : r.soon || 50) },
  { k: 'w', t: 'Weekly count', v: (r) => -((r.wa != null && r.wa <= FRESH) ? 20 - r.wa : r.w > 9 ? 0 : r.w) }, { k: 'd', t: 'Daily count', v: (r) => -(r.d > 9 ? 0.5 : r.d) },
  { k: 'fl', t: 'Nearest line', v: (r) => -r.fl * 10 + absd(r) }, PRICE_COL, { k: 'd1', t: 'Day', n: 1, v: (r) => -(r.d1 || 0) },
  { k: 'dd', t: 'From high', n: 1, v: (r) => r.dd }, SIZE_COL, { k: 'soon', t: 'Earliest fire', n: 1, v: (r) => r.soon || 99 },
].filter(Boolean);
function renderTable() {
  let rows = S.rows.filter(shown);
  const total = rows.length;
  if (!S.every && !S.q) rows = rows.filter((r) => stageNo(r) < 9 || r.d >= 6 || r.w >= 6);
  const col = COLS.find((c) => c.k === S.sort.k) || COLS[0];
  rows.sort((a, b) => { const x = col.v(a), y = col.v(b); return (x < y ? -1 : x > y ? 1 : 0) * S.sort.d || b.mc - a.mc; });
  let h = '<section class="sec"><header><h2>All names</h2><b>' + rows.length.toLocaleString() + '</b><p>' + (S.every || S.q ? 'Every name that matches.' : 'Ranked names first, then any with a count of 6 or more, out of ' + total.toLocaleString() + '.') + ' Choose a row for its charts.</p>' +
    '<label class="check"><input type="checkbox" id="every"' + (S.every ? ' checked' : '') + '> Show every name</label></header><div class="scroll"><table class="big"><thead><tr>' +
    COLS.map((c) => '<th class="' + (c.n ? 'n' : '') + '" aria-sort="' + (S.sort.k === c.k ? (S.sort.d > 0 ? 'ascending' : 'descending') : 'none') + '"><button data-k="' + c.k + '">' + c.t + '</button></th>').join('') + '</tr></thead><tbody>';
  for (const r of rows) {
    const ln = lineWords(r.f2, r.fb, r.fl);
    h += '<tr data-s="' + esc(r.s) + '"><td class="n rk">' + (r.rk || '') + '</td><td><b>' + esc(r.s) + '</b></td><td class="co">' + esc(r.n) + '</td><td class="sc">' + (r.sc ? sbar(r.sc) + '<b>' + sum(r.sc) + '</b>' : '') + '</td><td class="kgc">' + kingCell(r.kg) + '</td><td class="st">' + stage(r) + '</td>' +
      '<td>' + nine(weekly(r), 'w', 'weekly count') + '</td><td>' + nine(r.d, 'd', 'daily count') + '</td><td class="ln" title="' + ln.short + '">' + (r.fl === 2 ? '<i class="k at"></i>' : r.fl === 1 ? '<i class="k ring"></i>' : '<i class="k no"></i>') + (ln.where ? ln.name + ' <span>' + ln.where + '</span>' : ln.short) + '</td>' +
      (PRICE_COL ? '<td class="n">' + PRICE_COL.c(r) + '</td>' : '') + '<td class="n ' + tone(r.d1) + '">' + pct(r.d1) + '</td><td class="n">' + pct(r.dd, 0) + '</td><td class="n">' + SIZE_COL.c(r) + '</td><td class="n">' + (r.t === 'fire' ? 'now' : r.soon ? dShort(S.board.meta.ahead[r.soon - 1]) : '') + '</td></tr>';
  }
  $('#view').innerHTML = h + '</tbody></table></div>' + (rows.length ? '' : '<p class="late">No name matches.</p>') + '</section>';
  $('#every').onchange = (e) => { S.every = e.target.checked; renderTable(); };
  $$('th button').forEach((b) => { b.onclick = () => { const k = b.dataset.k; S.sort = { k, d: S.sort.k === k ? -S.sort.d : 1 }; renderTable(); }; });
}
