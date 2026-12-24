'use strict';
const live = (r) => r.t === 'fire' || r.t === 'fired';
const armed = (r) => fresh(r) && !live(r);
const monthOut = (r) => r.m === 8 && !fresh(r) && !live(r);
const byRank = (a, b) => a.rk - b.rk;
const isFull = (r) => !!r.fi && r.fi.fl === 2 && !r.fi.undone;
function median(v) { const s = v.slice().sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; }
const weekEnd = (r) => S.board.meta.ahead[r.soon - 1];
const names = (v) => v.map((r) => esc(r.s)).join(v.length === 2 ? ' and ' : ', ');
function headline(fire, fired, m) {
  const form = fire.filter((r) => r.form), done = fire.filter((r) => !r.form);
  let say = done.length ? capital(word(done.length)) + ' ' + plural(done.length, 'name', 'names') + ' fired at the week’s close: ' + names(done.slice(0, 4)) + (done.length > 4 ? ' and others.' : '.') : '';
  if (form.length) say += (say ? ' ' : '') + capital(word(form.length)) + ' ' + plural(form.length, 'fire is', 'fires are') + ' forming.';
  if (!say) say = 'Nothing is firing.';
  if (fired.length === 1) say += ' <span>' + esc(fired[0].s) + (fire.length ? ' fired on ' : ' was the last, on ') + dShort(fired[0].fi.d) + '.</span>';
  else if (fired.length) say += ' <span>' + capital(word(fired.length)) + (fire.length ? ' more' : '') + ' fired in the last five weeks.</span>';
  else if (!fire.length) {
    const d = S.rows.filter((r) => capOK(r) && r.fi).map((r) => r.fi.d).sort().pop();
    say += ' <span>' + (d ? 'The last fire was on ' + dShort(d) : 'No name of this size has fired since ' + dShort(m.regime)) + '.</span>';
  }
  return say;
}
function renderHunt() {
  const m = S.board.meta, rows = S.rows.filter(capOK), last = m.ahead[0];
  const fire = rows.filter((r) => r.t === 'fire').sort(byRank), fired = rows.filter((r) => r.t === 'fired').sort(byRank);
  const wait = rows.filter((r) => armed(r) || monthOut(r)), in9 = rows.filter(armed), in8 = rows.filter(monthOut);
  const next = wait.filter((r) => r.soon).sort((a, b) => a.soon - b.soon || (b.od ? b.od.p5 : 0) - (a.od ? a.od.p5 : 0));
  let sub = capital(word(in9.length)) + ' ' + plural(in9.length, 'name has', 'names have') + ' a monthly 9 in and ' + plural(in9.length, 'waits', 'wait') + ' for the weekly count. ' + capital(word(in8.length)) + (in8.length === 1 ? ' is' : ' are') + ' one month short. ';
  if (fire.some((r) => r.form)) sub = 'A forming fire counts once the week closes on ' + dFull(last) + '. ' + sub;
  else if (next.length) sub += 'The first of them can fire at the close of ' + dFull(weekEnd(next[0])) + (next[0].od ? ': ' + esc(next[0].s) + ', ' + oddsTxt(next[0].od.p[next[0].soon - 1]) + ' odds.' : '.');
  const steps = [['coming', in8.length, 'One month out', 'monthly 8'], ['coming', in9.length, 'Armed', 'monthly 9 in'], ['firing', fire.length, 'Firing', 'weekly 8 or 9'], ['fired', fired.length, 'Fired', 'last five weeks']];
  let h = '<section class="hero"><div class="say"><h1>' + headline(fire, fired, m) + '</h1><p class="lead">' + sub + '</p>' +
    '<p class="truth">' + TRUTH + '</p>' +
    '<ol class="pipe">' + steps.map(([id, n, t, d], i) => '<li class="p' + i + (n ? '' : ' zero') + '"><button data-to="' + id + '"><b>' + n + '</b><span>' + t + '</span><small>' + d + '</small></button></li>').join('') + '</ol>' +
    '<section class="ranks" id="ranks" aria-label="The ranking"></section></div>' +
    '<div class="side"><figure class="zone"><figcaption><h2>Strike zone</h2><p>Every name with a monthly count of 6 or more. The boxed corner is a fire.</p>' +
    '<p class="key"><span><i class="k at"></i>at its 200-week or 3M band</span><span><i class="k"></i>away from both</span><span><i class="k s1"></i><i class="k s2"></i><i class="k s3"></i>mid, large, mega cap</span></p></figcaption>' +
    '<div class="z-plot" id="z-plot"></div><div class="scrub" id="scrub"></div></figure><figure class="tide" id="tide"></figure></div></section>';
  if (fire.length) {
    const f = fire.filter((r) => r.form).length;
    h += '<section class="sec" id="firing"><header><h2>Firing</h2><b>' + fire.length + '</b><p>' + (f ? (f === fire.length ? 'Still forming: ' : word(f) + ' still forming: ') + 'both counts are there on ' + dDay(m.asof) + '’s close, and the week’s own close on ' + dFull(last) + ' decides.' : 'New at the close of ' + dFull(m.asof) + ': a monthly 9 in, and the weekly count at 8 or 9. The first buy is the next open.') + '</p></header><div class="cards">' + fire.map(card).join('') + '</div></section>';
  }
  const past = rows.filter((r) => r.fi && r.t !== 'fire').sort((a, b) => b.fi.d.localeCompare(a.fi.d) || (a.rk || 999) - (b.rk || 999) || b.mc - a.mc);
  if (past.length) {
    h += '<section class="sec" id="fired"><header><h2>Fired since ' + mName(m.regime) + '</h2><b>' + past.length + '</b><p>' + firedNote(past) + '</p></header>' + chartKey() + '<div class="cards">' + past.map(card).join('') + '</div></section>';
  }
  h += coming(rows);
  $('#view').innerHTML = h;
  if (S.week == null || S.week >= m.trail.length) S.week = m.trail.length - 1;
  ranks($('#ranks'));
  Zone.scrub($('#scrub'));
  Zone.mount($('#z-plot'));
  tide($('#tide'));
  paintMinis();
  $$('.pipe button').forEach((b) => { b.onclick = () => { const t = $('#' + b.dataset.to) || $('#fired') || $('#coming'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
  const mb = $('#more');
  if (mb) mb.onclick = () => { S.more = true; const y = scrollY; renderHunt(); scrollTo(0, y); };
}
const chartKey = () => '<p class="key mini-key"><span><i class="k-m"></i>monthly count, on top</span><span><i class="k-n">8</i>weekly count, under its bars</span><span><i class="k-l"></i>200-week average</span><span><i class="k-b"></i>3M band</span><span><i class="k-k"></i>king node</span></p>';
function ranks(host) {
  const all = S.rows.filter((r) => capOK(r) && hunted(r)).sort(byRank), W = all.filter((r) => !live(r)), on = S.list === 'wait' && W.length < all.length ? 'wait' : 'all', L = on === 'wait' ? W : all;
  const n = innerWidth > 1240 ? Math.max(8, Math.min(13, Math.floor((innerHeight - host.offsetTop - 118) / 39))) : 8, show = L.slice(0, n);
  const some = show.some(live), rest = show.some((r) => !live(r));
  let h = '<header><h2>Ranked</h2>' + (W.length < all.length ? '<div class="seg" role="group" aria-label="Which names">' + [['all', 'All', all.length], ['wait', 'Waiting', W.length]].map(([k, w, c]) => '<button data-v="' + k + '" class="' + (on === k ? 'on' : '') + '" aria-pressed="' + (on === k) + '">' + w + ' ' + c + '</button>').join('') + '</div>' : '') + '</header>';
  if (!L.length) h += '<p class="late">No name of this size.</p>';
  else {
    h += '<div class="r-h"><span>Score<i> out of 100</i></span><span>King node</span><span>' + (some && rest ? 'Move, odds' : some ? 'Since' : 'Odds') + '</span></div><ol style="min-height:' + Math.min(n, all.length) * 39 + 'px">';
    for (const r of show) {
      const end = r.form ? '<span class="n">forming</span>' : !live(r) ? '<span class="n">' + oddsTxt(r.p13).replace('over ', '>').replace('under ', '<') + '</span>' : has(r.fi.mv) ? '<span class="n ' + tone(r.fi.mv) + '">' + pct(r.fi.mv) + '</span>' : '<span class="n">new</span>';
      h += '<li><a href="#s=' + esc(r.s) + '"' + (live(r) && r.fi && r.fi.undone ? ' class="undone"' : '') + '><em>' + r.rk + '</em><b title="' + esc(r.n) + '">' + esc(r.s) + '</b><i>' + esc(r.n) + '</i>' + sbar(r.sc) + '<strong>' + sum(r.sc) + '</strong>' + kingCell(r.kg) + end + '</a></li>';
    }
    h += '</ol><p class="r-f">' + (rest ? '<span>Odds are of a fire within 13 weeks.</span>' : '<span>Since the open after the fire.</span>') + (L.length > n ? '<a href="#table">All ' + all.length + ' in the table</a>' : '') + '</p>';
  }
  host.innerHTML = h;
  $$('.seg button', host).forEach((b) => { b.onclick = () => { S.list = b.dataset.v; ranks(host); }; });
}
function tide(host) {
  host.innerHTML = '';
  const c = getComputedStyle(host), room = host.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom);
  const B = S.board.breadth, n = B.length, W = Math.max(280, host.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)), gap = 30, top = 20;
  const both = Math.max(96, Math.min(250, (innerWidth > 1240 ? room : 0) - top - gap - 22) || 178), h1 = Math.round(both * 0.54), h2 = Math.round(both * 0.46), H = top + h1 + gap + h2 + 20;
  const bw = W / n, sh = B.map((b) => b[2] / b[1]), m1 = Math.max(...sh, 0.01), m2 = Math.max(...B.map((b) => b[3]), 1), at1 = B[sh.indexOf(m1)], at2 = B.find((b) => b[3] === m2), now = B[n - 1];
  const y1 = top + h1, y2 = y1 + gap + h2, w = Math.max(1, bw - (bw > 3 ? 1 : 0.4));
  const my = (b) => MON[Number(b[0].slice(5, 7)) - 1] + ' ' + b[0].slice(0, 4);
  let s = '<figcaption class="sr">Share of names with a monthly 9 in, and new fires, month by month since 2007</figcaption><svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Share of names with a monthly 9 in, now ' + pct(sh[n - 1], 1, false) + ', highest ' + pct(m1, 0, false) + ' in ' + my(at1) + '. New fires by month, highest ' + m2 + ' in ' + my(at2) + '.">';
  const bar = (i, v, mx, hh, base, k) => { const q = v ? Math.max(1.5, v / mx * hh) : 0; return q ? '<rect class="' + k + '" x="' + (i * bw).toFixed(2) + '" y="' + f1(base - q) + '" width="' + w.toFixed(2) + '" height="' + f1(q) + '" rx="' + (bw > 4 ? 1 : 0) + '"/>' : ''; };
  const step = W < 520 ? 4 : 2;
  B.forEach((b, i) => {
    s += bar(i, sh[i], m1, h1, y1, 't-m') + bar(i, b[3], m2, h2, y2, 't-w');
    if (b[0].slice(5, 7) === '01' && Number(b[0].slice(0, 4)) % step === 0) s += '<text class="ax" x="' + f1(i * bw) + '" y="' + (H - 4) + '">' + b[0].slice(0, 4) + '</text>';
  });
  s += '<line class="z-g" x1="0" x2="' + W + '" y1="' + y1 + '" y2="' + y1 + '"/><line class="z-g" x1="0" x2="' + W + '" y1="' + y2 + '" y2="' + y2 + '"/>';
  s += '<text class="t-l" x="0" y="12">Names with a monthly 9 in: <tspan>' + pct(sh[n - 1], 1, false) + ' now</tspan>, ' + pct(m1, 0, false) + ' in ' + my(at1) + '</text><text class="t-l" x="0" y="' + (y1 + 19) + '">New fires a month: <tspan>' + (now[3] || 'none') + ' in ' + mName(now[0]) + (S.board.meta.mdone ? '' : ' so far') + '</tspan>, ' + m2 + ' in ' + my(at2) + '</text>';
  s += '<rect class="t-h" id="t-h" y="' + (top - 4) + '" width="' + f1(Math.max(3, bw)) + '" height="' + (y2 - top + 4) + '" visibility="hidden"/></svg>';
  host.innerHTML = s;
  const svg = $('svg', host), hl = $('#t-h');
  svg.onpointermove = (e) => {
    const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n))), b = B[i];
    hl.setAttribute('x', f1(i * bw));
    hl.setAttribute('visibility', 'visible');
    Tip.show('<b>' + pct(sh[i], 1, false) + '</b> with a monthly 9 in <span>(' + b[2].toLocaleString() + ' of ' + b[1].toLocaleString() + ')</span><br><b>' + b[3] + '</b> new ' + plural(b[3], 'fire') + '<br><span>' + MONTHS[Number(b[0].slice(5, 7)) - 1] + ' ' + b[0].slice(0, 4) + '</span>', e.clientX, e.clientY);
  };
  svg.onpointerleave = () => { hl.setAttribute('visibility', 'hidden'); Tip.hide(); };
}
function monthlySay(r) {
  const m = S.board.meta, now = mName(m.asof), next = mName(m.months[m.mdone ? 0 : 1][0]);
  if (fresh(r)) return r.m9.prov ? 'if ' + now + ' closes ' + under(r.mn[0], r) : mName(r.m9.d) + ', good until ' + dShort(r.m9.until);
  if (r.m === 8) return m.mdone ? next + ' has to close ' + under(r.mn[0], r) : now + ' ' + under(r.mn[0], r) + ', then ' + next + ' ' + under(r.mn[1], r, false, true);
  return '';
}
function weeklySay(r) {
  const m = S.board.meta, when = m.wdone ? 'next week' : 'this week';
  if (r.w > 9) return 'past 9, has to break and start over';
  if (hot(r.w)) return m.wdone ? '' : 'if the week closes ' + under(r.wn[0], r, false, !!r.form);
  return (8 - r.w) + ' to go; ' + when + ' ' + under(r.wn[0], r);
}
const sinceFire = (fi) => { const w = fi.wks - (S.board.meta.wdone ? 0 : 1); return w > 0 ? weeks(w) : sessions(fi.days); };
function lineDist(f) { const a = f.f2 ? f.f2[1] : null, b = f.fb ? f.fb[2] : null; return a == null ? b : b == null ? a : Math.abs(a) <= Math.abs(b) ? a : b; }
function lineCell(f) {
  const ln = lineWords(f.f2, f.fb, f.fl);
  if (!ln.where) return ['No line yet', 'under 200 weeks of prices'];
  return [f.fl === 2 ? 'At ' + ln.name : f.fl === 1 ? 'Near ' + ln.name : 'Away from both', f.fl ? ln.where : ln.name + ' is ' + pct(Math.abs(lineDist(f)), 0, false) + (lineDist(f) > 0 ? ' lower' : ' higher')];
}
const cell = (c, on, a, b) => '<div class="' + c + (on ? ' on' : '') + '"><dt>' + a + '</dt><dd>' + b + '</dd></div>';
function card(r) {
  const past = !!r.fi && !r.form && (live(r) || !r._w), fi = past ? r.fi : null, K = r.kg, F = fi || r;
  const p = fi ? fireParts(r) : r.sc, full = F.fl === 2 && (fi ? !fi.undone : !!r.form), rank = !fi || live(r), ln = lineCell(F);
  let box, mc, wc;
  if (fi) {
    box = fireBox(r, fi);
    mc = ['Monthly 9', fi.undone ? 'undone by the month’s close' : mName(fi.md) + (fi.prov ? ', not final' : '')];
    wc = ['Weekly ' + fi.wb + (fi.last !== fi.d && fi.wb === 8 ? ' and 9' : ''), 'week to ' + dShort(fi.d)];
  } else {
    box = r.form ? '<strong>' + oddsTxt(r.form.p) + '</strong><p>odds that the week closes ' + under(r.form.lv, r) + '<br><span>decided on ' + dFull(S.board.meta.ahead[0]) + nowTxt(r) + '</span></p>'
      : '<strong>' + oddsTxt(r.p13) + '</strong><p>odds of a fire within 13 weeks<br><span>first chance is ' + dFull(weekEnd(r)) + '</span></p>';
    mc = ['Monthly ' + (fresh(r) ? 9 : r.m), monthlySay(r)];
    wc = ['Weekly ' + r.w, weeklySay(r)];
  }
  return '<article class="card' + (full ? ' full' : '') + (fi && fi.undone ? ' undone' : '') + (r.t === 'fire' ? ' firing' : '') + (fi ? '' : ' wait') + '" tabindex="0" data-s="' + esc(r.s) + '" aria-label="' + esc(r.s) + ', ' + esc(r.n) + (rank && r.rk ? ', rank ' + r.rk : '') + '">' +
    '<header>' + (rank && r.rk ? '<i title="Rank">' + r.rk + '</i>' : '') + '<h3>' + esc(r.s) + '</h3><p title="' + esc(r.n) + '">' + esc(r.n) + '</p><em>' + (full && (live(r) || fi) ? 'Full setup' : cardSize(r)) + '</em>' + (rank ? '<b title="' + pointsSay(p) + '">' + sum(p) + '</b>' : '') + '</header>' + sbar(p, 'wide') +
    '<div class="mini" data-m="' + esc(r.s) + '"' + (fi ? ' data-f="1"' : '') + '></div><div class="mv">' + box + '</div><dl class="tri four">' +
    cell('m', fi ? !fi.undone : fresh(r), mc[0], mc[1]) + cell('w', fi ? true : hot(r.w), wc[0], wc[1]) + cell('l', F.fl === 2, ln[0], ln[1]) + cell('kn', K.pts > 0, K.k ? 'King ' + strike(K.k) : 'No king', kingSay(K)) + '</dl></article>';
}
function mini(r, W, fired) {
  const sp = r.sp, n = sp.c.length, H = 168, top = 18, pt = top + 7, pb = 28, now = closeTag(r.px);
  const lo = Math.min(...sp.l), hi = Math.max(...sp.h), reach = (hi - lo || hi * 0.02) * 0.3;
  const f2 = lastOf(sp.f2), b0 = lastOf(sp.bl), b1 = lastOf(sp.bh);
  const s2 = f2 != null && f2 > lo - reach && f2 < hi + reach, sb = b0 != null && b1 > lo - reach && b0 < hi + reach;
  let a = lo, b = hi;
  if (s2) { a = Math.min(a, f2); b = Math.max(b, f2); }
  if (sb) { a = Math.min(a, Math.max(b0, lo - reach)); b = Math.max(b, Math.min(b1, hi + reach)); }
  const K = r.kg.k ? kingAt(r.kg) : null, sk = K && K > lo - reach && K < hi + reach;
  if (sk) { a = Math.min(a, K); b = Math.max(b, K); }
  const pad = (b - a) * 0.04, y0 = scaleY(a - pad, b + pad, pt, H - pb), y = (v) => y0(Math.max(a - pad, Math.min(b + pad, v)));
  const kt = K ? strike(r.kg.k) + (sk ? '' : K > hi ? ' ↑' : ' ↓') : '', R = Math.ceil(Math.max(now.length * 6.4, kt ? kt.length * 6.4 + 17 : 0)) + 7, E = W - R;
  const bw = E / n, x = (i) => bw * (i + 0.5), fi = fired ? r.fi : null, A = fi ? num8(fi.d) : r.form ? sp.t[n - 1] : 0, Z = fi ? num8(fi.last) : A;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' + monthStrip(sp.mc, sp.mo, 0, n, x, bw, 0, top, H - 3);
  if (A) sp.t.forEach((t, i) => { if (t >= A && t <= Z && hot(-sp.num[i])) s += '<rect class="m-fire" x="' + f1(x(i) - bw / 2) + '" y="' + (top + 3) + '" width="' + f1(bw) + '" height="' + (H - top - 16) + '"/>'; });
  if (sb) s += '<path class="m-band" d="' + bandPath(sp.bl, sp.bh, 0, n, x, y) + '"/>';
  if (s2) s += '<path class="m-200" d="' + linePath(sp.f2, 0, n, x, y) + '"/>';
  const e = fi ? sp.t.findIndex((t) => t > A) : -1;
  if (e > 0 && fi.o) s += '<path class="m-in" d="M' + f1(x(e)) + ' ' + f1(y(fi.o)) + 'H' + f1(E) + '"/><path class="m-tri" d="M' + f1(x(e) - bw * 0.62) + ' ' + f1(y(fi.o)) + 'l-6 -4v8z"/>';
  s += candles(sp, 0, n, x, y, bw);
  if (sk) s += '<path class="m-k" d="' + stepPath(sp.k.map((v) => (v != null && v >= a - pad && v <= b + pad ? v : null)), 0, n, x, y, bw) + '"/>';
  sp.num.forEach((k, i) => { if (k < 0 && k >= -9) s += '<text class="dg' + (hot(-k) ? ' hot' : '') + '" x="' + f1(x(i)) + '" y="' + f1(y(sp.l[i]) + (hot(-k) ? 11.5 : 9.5)) + '">' + (-k) + '</text>'; });
  const labs = [];
  if (s2) { const f = sp.f2.find((v) => v != null); labs.push(['200-week', y(f) + (!sb || f >= (b0 + b1) / 2 ? -4 : 11)]); }
  if (sb) { const f = sp.bl.find((v) => v != null), g = sp.bh.find((v) => v != null); labs.push(s2 && f2 < (b0 + b1) / 2 ? ['3M band', y(g) - 4] : ['3M band', y(f) + 11]); }
  labs.forEach((q) => { q[1] = Math.max(pt + 6, Math.min(H - pb + 6, q[1])); });
  labs.sort((p, q) => p[1] - q[1]);
  if (labs.length > 1 && labs[1][1] - labs[0][1] < 13) { labs[1][1] = Math.min(H - pb + 6, labs[0][1] + 13); labs[0][1] = Math.min(labs[0][1], labs[1][1] - 13); }
  labs.forEach(([t, q]) => { s += '<rect class="m-bk" x="1" y="' + f1(q - 10) + '" width="' + f1(t.length * 6.05 + 5) + '" height="13" rx="3"/><text class="m-lab" x="4" y="' + f1(q) + '">' + t + '</text>'; });
  let vp = y(sp.c[n - 1]) + 4, vk = K ? (sk ? y(K) : K > hi ? pt + 5 : H - pb) + 4 : null;
  if (K && Math.abs(vk - vp) < 14) { const d = (14 - Math.abs(vk - vp)) / 2, up = K >= r.px ? 1 : -1; vk -= up * d; vp += up * d; }
  if (K) s += '<g class="m-kg' + (r.kg.pts ? '' : ' off') + '" transform="translate(' + f1(E + 5) + ' ' + f1(vk) + ')"><path d="' + CROWN + '" transform="translate(0 -9.2) scale(.78)"/><text x="15">' + kt + '</text></g>';
  s += '<text class="m-px" x="' + f1(E + 5) + '" y="' + f1(vp) + '">' + now + '</text>';
  return s + '</svg>';
}
function paintMinis() {
  $$('.mini[data-m]').forEach((el) => {
    const r = S.by[el.dataset.m], w = Math.round(el.clientWidth);
    if (!r || !r.sp || !w || el.dataset.w === String(w)) return;
    el.dataset.w = String(w);
    el.innerHTML = mini(r, w, el.dataset.f === '1');
  });
}
function coming(rows) {
  const m = S.board.meta, wait = rows.filter((r) => armed(r) || monthOut(r)), near = wait.filter((r) => r.soon && r.p13 > 0).sort((a, b) => a.soon - b.soon || a.rk - b.rk);
  const late = wait.filter((r) => !(r.soon && r.p13 > 0)).sort((a, b) => b.mc - a.mc);
  if (!near.length && !late.length) return '';
  const few = innerWidth < 720 ? 6 : 16;
  let cut = near.length;
  if (!S.more && near.length > few) { cut = few; while (cut < near.length && near[cut].soon === near[cut - 1].soon && cut < few + few / 4) cut++; }
  let h = '<section class="sec" id="coming"><header><h2>Coming up</h2><b>' + near.length + '</b><p>The first weekly close at which each name can fire. Best score first within each week.</p></header>' + chartKey() + '<div class="weeks">', wk = null;
  near.slice(0, cut).forEach((r) => {
    if (r.soon !== wk) {
      if (wk !== null) h += '</div></div>';
      wk = r.soon;
      const k = near.filter((q) => q.soon === wk).length;
      h += '<div class="wkg' + (k < 4 ? ' g' + k : '') + '"><h3 class="day">Week to ' + dShort(m.ahead[wk - 1]) + ' <span>' + weeks(wk) + ' of closes away, ' + k + ' ' + plural(k, 'name') + '</span></h3><div class="cards">';
    }
    h += card(Object.assign({ _w: 1 }, r));
  });
  if (wk !== null) h += '</div></div>';
  h += '</div>';
  if (cut < near.length) h += '<button class="more" id="more">Show the other ' + (near.length - cut) + '</button>';
  if (late.length) h += '<p class="late">' + capital(word(late.length)) + ' ' + plural(late.length, 'name has', 'names have') + ' a monthly 9 that runs out before the weekly count can reach 8: ' + late.map((r) => '<a href="#s=' + esc(r.s) + '">' + esc(r.s) + '</a>').join(' ') + '</p>';
  return h + '</section>';
}
const stageNo = (r) => (r.t === 'fire' ? 0 : r.t === 'fired' ? (r.fi.undone ? 1.5 : 1) : r.t === 'deck' ? 2 : armed(r) ? (r.soon ? 3 : 5) : monthOut(r) ? 4 : 9);
function stage(r) {
  const n = stageNo(r);
  return n === 0 ? '<b>' + (r.form ? 'Forming' : 'Firing') + '</b>' : n < 2 ? 'Fired ' + dShort(r.fi.d) : n === 2 ? 'On deck, ' + oddsTxt(r.od.p5) : n === 3 ? 'Armed' : n === 5 ? 'Armed, running out' : n === 4 ? 'One month out' : r.fi ? 'Fired ' + dShort(r.fi.d) : '';
}
const absd = (r) => { const a = r.f2 ? Math.abs(r.f2[1]) : 9, b = r.fb ? Math.abs(r.fb[2]) : 9; return Math.min(a, b); };
const KSORT = { reach: 0, stretch: 1, at: 2, far: 3, under: 4 };
const COLS = [
  { k: 'rk', t: 'Rank', n: 1, v: (r) => r.rk || 1000 - r.m * 10 - r.w }, { k: 's', t: 'Ticker', v: (r) => r.s }, { k: 'n', t: 'Company', v: (r) => (r.n || '').toLowerCase() },
  { k: 'sc', t: 'Score', v: (r) => (r.sc ? -sum(r.sc) : 1) }, { k: 'kg', t: 'King node', v: (r) => (r.kg.k ? KSORT[r.kg.pl] * 10 + Math.abs(r.kg.d) : 99) },
  { k: 'stage', t: 'Stage', v: (r) => stageNo(r) * 100 + (r.fi && stageNo(r) < 2 ? r.fi.ago : r.soon || 50) },
  { k: 'm', t: 'Monthly count', v: (r) => -(fresh(r) ? 20 - r.ma : r.m > 9 ? 0 : r.m) }, { k: 'w', t: 'Weekly count', v: (r) => -(r.w > 9 ? 0.5 : r.w) }, { k: 'd', t: 'Daily', n: 1, v: (r) => -(r.d > 9 ? 0.5 : r.d) },
  { k: 'fl', t: 'Nearest line', v: (r) => -r.fl * 10 + absd(r) }, PRICE_COL, { k: 'w1', t: 'This week', n: 1, v: (r) => -(r.w1 || 0) },
  { k: 'dd', t: 'From high', n: 1, v: (r) => r.dd }, SIZE_COL, { k: 'soon', t: 'Earliest fire', n: 1, v: (r) => r.soon || 99 },
].filter(Boolean);
function renderTable() {
  let rows = S.rows.filter(shown);
  const total = rows.length;
  if (!S.every && !S.q) rows = rows.filter((r) => stageNo(r) < 9 || r.fi || r.m >= 6);
  const col = COLS.find((c) => c.k === S.sort.k) || COLS[0];
  rows.sort((a, b) => { const x = col.v(a), y = col.v(b); return (x < y ? -1 : x > y ? 1 : 0) * S.sort.d || b.mc - a.mc; });
  let h = '<section class="sec"><header><h2>All names</h2><b>' + rows.length.toLocaleString() + '</b><p>' + (S.every || S.q ? 'Every name that matches.' : 'Ranked names first, then the other fires since ' + mName(S.board.meta.regime) + ' and any monthly count of 6 or more, out of ' + total.toLocaleString() + '.') + ' Choose a row for its charts.</p>' +
    '<label class="check"><input type="checkbox" id="every"' + (S.every ? ' checked' : '') + '> Show every name</label></header><div class="scroll"><table class="big"><thead><tr>' +
    COLS.map((c) => '<th class="' + (c.n ? 'n' : '') + '" aria-sort="' + (S.sort.k === c.k ? (S.sort.d > 0 ? 'ascending' : 'descending') : 'none') + '"><button data-k="' + c.k + '">' + c.t + '</button></th>').join('') + '</tr></thead><tbody>';
  for (const r of rows) {
    const ln = lineWords(r.f2, r.fb, r.fl);
    h += '<tr data-s="' + esc(r.s) + '"><td class="n rk">' + (r.rk || '') + '</td><td><b>' + esc(r.s) + '</b></td><td class="co">' + esc(r.n) + '</td><td class="sc">' + (r.sc ? sbar(r.sc) + '<b>' + sum(r.sc) + '</b>' : '') + '</td><td class="kgc">' + kingCell(r.kg) + '</td><td class="st">' + stage(r) + '</td>' +
      '<td>' + nine(monthly(r), 'm', 'monthly count') + '</td><td>' + nine(r.w, 'w', 'weekly count') + '</td><td class="n">' + (r.d || '<span>0</span>') + '</td><td class="ln" title="' + ln.short + '">' + (r.fl === 2 ? '<i class="k at"></i>' : r.fl === 1 ? '<i class="k ring"></i>' : '<i class="k no"></i>') + (ln.where ? ln.name + ' <span>' + ln.where + '</span>' : ln.short) + '</td>' +
      (PRICE_COL ? '<td class="n">' + PRICE_COL.c(r) + '</td>' : '') + '<td class="n ' + tone(r.w1) + '">' + pct(r.w1) + '</td><td class="n">' + pct(r.dd, 0) + '</td><td class="n">' + SIZE_COL.c(r) + '</td><td class="n">' + (r.t === 'fire' ? 'now' : (armed(r) || monthOut(r)) && r.soon ? dShort(weekEnd(r)) : '') + '</td></tr>';
  }
  $('#view').innerHTML = h + '</tbody></table></div>' + (rows.length ? '' : '<p class="late">No name matches.</p>') + '</section>';
  $('#every').onchange = (e) => { S.every = e.target.checked; renderTable(); };
  $$('th button').forEach((b) => { b.onclick = () => { const k = b.dataset.k; S.sort = { k, d: S.sort.k === k ? -S.sort.d : 1 }; renderTable(); }; });
}
