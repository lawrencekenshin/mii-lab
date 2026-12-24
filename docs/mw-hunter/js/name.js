'use strict';
const TFS = [['D', 'Daily'], ['W', 'Weekly'], ['M', 'Monthly'], ['Q', 'Three months']];
async function openName(sym, tf) {
  S.sym = sym;
  if (tf) S.tf = tf;
  const P = $('#panel');
  P.hidden = false; $('#scrim').hidden = false;
  document.body.classList.add('locked');
  if (!S.cache[sym]) {
    P.innerHTML = '<button class="x" aria-label="Close">×</button><p class="late">Loading ' + esc(sym) + '.</p>';
    $('.x', P).onclick = closeName;
    try { S.cache[sym] = await getName(sym); } catch (e) {
      P.innerHTML = '<button class="x" aria-label="Close">×</button><p class="late">' + esc(sym) + ' ' + lostTxt(sym) + '</p>';
      $('.x', P).onclick = closeName;
      return;
    }
    if (S.sym !== sym) return;
  }
  renderName(S.cache[sym]);
  P.scrollTop = 0;
}
function closeName() {
  S.sym = null;
  $('#panel').hidden = true; $('#scrim').hidden = true;
  document.body.classList.remove('locked');
  if (location.hash.startsWith('#s=')) history.replaceState(null, '', '#' + S.view);
}
function monthlyNext(r) {
  const m = S.board.meta, now = mName(m.months[0][0]), next = mName(m.months[1][0]), a = r.mn[0], b = r.mn[1];
  const cur = m.mdone ? next : now, after = m.mdone ? null : next;
  if (r.m > 9) return '<p>It is at ' + r.m + ', past the 9. It has to break and start again from 1.</p>';
  if (r.m === 9) return m.mdone ? '<p>The 9 is in. It stays good until ' + dFull(r.m9.until) + '.</p>' : '<p>It is at 9 while ' + now + ' runs. ' + now + ' has to close ' + under(a, r, true) + ' for the 9 to stand' + fromHere(a, r) + '.</p>';
  if (r.m === 0) return '<p>' + cur + ' has to close ' + under(a, r, true) + ' to start one' + fromHere(a, r) + '.</p>';
  const to9 = 9 - r.m;
  if (m.mdone) return '<p>It is at ' + r.m + '. ' + cur + ' has to close ' + under(a, r, true) + ' to take it to ' + (r.m + 1) + fromHere(a, r) + '.' + (to9 > 1 ? ' The 9 is ' + word(to9) + ' months away.' : '') + '</p>';
  return '<p>It is at ' + r.m + ' while ' + cur + ' runs. ' + cur + ' has to close ' + under(a, r, true) + ' to keep it' + fromHere(a, r) + '. Then ' + after + ' has to close ' + under(b, r, true, true) + ' for the ' + (r.m + 1) + '.</p>';
}
function weeklyNext(r) {
  const m = S.board.meta, d = m.ahead, step = m.wdone ? 1 : 0;
  if (r.w > 9) return '<p>It is at ' + r.w + ', past the 9. It has to break and start again from 1.</p>';
  const rows = [];
  for (let i = 0; i < r.wn.length; i++) {
    const k = r.w + i + step;
    const c = r.w === 0 ? i + 1 : k;
    if (c > 9 || !has(r.wn[i])) break;
    rows.push('<tr' + (hot(c) ? ' class="hot"' : '') + '><td>' + dFull(d[i]) + '</td>' + needCells(r.wn[i], r) + '<td class="n">' + c + '</td></tr>');
  }
  const say = r.w === 0 ? 'Not running. These closes would start one.' : m.wdone ? 'It is at ' + r.w + '. These closes keep it going.' : 'It is at ' + r.w + ' while the week runs. These closes keep it going.';
  return '<p>' + say + '</p><table class="mid"><thead><tr><th>Week’s close</th>' + NEED_HEAD + '<th class="n">Count</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>';
}
function renderName(N) {
  const m = S.board.meta, r = Object.assign({}, N.st, S.by[N.s] || {}), fi = r.t === 'fire' || r.t === 'fired' ? r.fi : null, nine9 = N.m9, on9 = fresh(r);
  const st = stage(r).replace(/<\/?b>/g, '');
  const mTxt = fi && !(r.form && on9) ? ['Monthly 9', fi.undone ? 'Undone by the month’s close' : mName(fi.md) + ' ' + fi.md.slice(0, 4) + (fi.prov ? ', not final until the month closes' : on9 ? ', good until ' + dShort(r.m9.until) : '')]
    : on9 ? ['Monthly 9', mName(nine9.d) + (nine9.prov ? ', not final until the month closes' : ', good until ' + dShort(nine9.until))] : ['Monthly ' + r.m, nine9 ? 'Last 9: ' + mName(nine9.d) + ' ' + nine9.d.slice(0, 4) : 'No monthly 9 on record'];
  const wTxt = fi ? ['Weekly ' + fi.wb, 'Fired in the week to ' + dShort(fi.d) + (fi.last !== fi.d ? ', still there on ' + dShort(fi.last) : '') + '. Now ' + r.w]
    : ['Weekly ' + r.w, r.w > 9 ? 'Past 9; it has to break and start over' : hot(r.w) ? (m.wdone ? 'Firing count' : 'Not final until the week closes') : (8 - r.w) + ' more lower closes to an 8'];
  const F = fi || r, lw = lineWords(F.f2, F.fb, F.fl);
  const lTxt = [F.fl === 2 ? 'At its ' + lw.name : F.fl === 1 ? 'Near its ' + lw.name : lw.where ? 'Away from both lines' : 'No line yet', lw.where ? lw.short + ', close ' + lw.where + (fi ? ' that day' : '') : 'Under 200 weeks of prices'];
  const K = r.kg, pp = r.sc && fi ? fireParts(r) : parts(r), kTxt = [K.k ? 'King ' + strike(K.k) : 'No king', capital(kingSay(K))];
  const tri = [['m', fi ? !fi.undone : on9, mTxt], ['w', !!fi || hot(r.w), wTxt], ['l', F.fl === 2, lTxt], ['kn', pp[3] > 0, kTxt]].map(([c, on, t], i) => '<div class="' + c + (on ? ' on' : '') + '"><dt>' + t[0] + '</dt><dd>' + t[1] + '</dd>' + (r.sc ? '<dd class="pt">' + pp[i] + ' of ' + FULL[i] + ' points</dd>' : '') + '</div>').join('');
  const nx = [];
  if (r.fi && !r.form && sinceTxt(r.fi)) nx.push('<h3>Since the fire of ' + dShort(r.fi.d) + '</h3><p>' + sinceTxt(r.fi) + '</p>');
  if (r.form) nx.push('<h3>This week</h3><p>Both counts are there on ' + dDay(m.asof) + '’s close. The week has to close ' + under(r.form.lv, r, true) + ' on ' + dFull(m.ahead[0]) + ' for the fire to stand' + fromHere(r.form.lv, r) + '. The odds are ' + (r.form.p >= 0.995 ? '' : 'about ') + oddsTxt(r.form.p) + '.</p>');
  nx.push('<h3>The monthly count</h3>' + monthlyNext(r), '<h3>The weekly count</h3>' + weeklyNext(r));
  if (!r.form && (armed(r) || monthOut(r))) nx.push('<h3>Earliest fire</h3>' + (r.soon ? '<p>The close of ' + dFull(weekEnd(r)) + '.' + (has(r.p13) ? ' The odds of a fire within 13 weeks are about ' + oddsTxt(r.p13) + '.' : '') + '</p>' : '<p>None on this monthly 9. It runs out before the weekly count can reach 8.</p>'));
  if (nine9 && nine9.tdst && on9) nx.push('<h3>Monthly TDST</h3><p>' + tdstTxt(nine9.tdst, r) + ' DeMark reads a monthly close above it as the end of the down-move.</p>');
  const past = (N.fires || []).slice().reverse().filter((f) => !(fi && f.d === fi.d));
  $('#panel').innerHTML = '<button class="x" aria-label="Close">×</button><header class="n-h"><h2>' + esc(N.s) + ' <span>' + esc(N.n) + '</span></h2><p>' + [N.ind || N.sec, sizeTxt(N), st, r.sc ? 'Score ' + sum(r.sc) + ', ranked ' + r.rk + ' of ' + m.ranked : ''].filter(Boolean).map((x) => '<i>' + (x === st || x.startsWith('Score ') ? '<b>' + x + '</b>' : esc(x)) + '</i>').join('') + '</p>' +
    '<div class="n-p">' + priceBox(r, N.asof) + '</div></header>' +
    sbar(pp, 'wide') + '<dl class="tri big-tri">' + tri + '</dl>' +
    '<figure class="n-c"><figcaption><div class="seg" id="tf" role="group" aria-label="Chart">' + TFS.map(([k, t]) => '<button data-v="' + k + '" class="' + (S.tf === k ? 'on' : '') + '" aria-pressed="' + (S.tf === k) + '">' + t + '</button>').join('') + '</div><p class="ro" id="ro"></p></figcaption><div class="chart" id="chart"></div><p class="key" id="leg"></p></figure>' +
    '<div class="n-g"><section><h2>What has to happen</h2>' + nx.join('') + '</section><section>' + kingBox(K) + '<h2>' + (fi ? 'Earlier fires' : 'Past fires') + '</h2>' + pastFires(N, past) + '<a class="fam" href="' + sibling() + '#s=' + encodeURIComponent(N.s) + '">' + esc(N.s) + ' on the weekly and daily board</a></section></div>';
  const P = $('#panel');
  $('.x', P).onclick = closeName;
  $$('#tf button', P).forEach((b) => { b.onclick = () => { S.tf = b.dataset.v; $$('#tf button', P).forEach((q) => { q.classList.toggle('on', q === b); q.setAttribute('aria-pressed', q === b); }); history.replaceState(null, '', '#s=' + N.s + '&tf=' + S.tf); chart(N); }; });
  chart(N);
}
const LOOKBACK = { D: 150, W: 150, M: 132, Q: 56 }, BAR = { D: 5.2, W: 5.4, M: 6.4, Q: 9 };
function barName(tf, t) {
  const y = Math.floor(t / 1e4), mo = Math.floor(t / 100) % 100;
  return tf === 'Q' ? 'Q' + (Math.floor((mo - 1) / 3) + 1) + ' ' + y : tf === 'M' ? MONTHS[mo - 1] + ' ' + y : (tf === 'W' ? 'Week to ' : '') + dYear(t);
}
function chart(N) {
  const host = $('#chart');
  if (!host) return;
  const tf = S.tf, r = S.by[N.s] || N.st, B = { D: N.d, W: N.w, M: N.m, Q: N.q }[tf], n = B.c.length;
  const W = Math.max(320, host.clientWidth), H = host.clientHeight || 440, L = 6, ruler = tf === 'W' ? 20 : 0, T = 14 + ruler + (ruler ? 4 : 0), Bt = 26, K = tf === 'D' ? r.kg : null, ka = K && K.k ? kingAt(K) : null;
  const M = tf === 'D' && N.map && N.map.length > 3 ? N.map : null, PW = M ? Math.round(Math.max(70, Math.min(190, W * 0.17))) : 0, R = 58 + (PW ? PW + 14 : 0);
  const a = Math.max(0, n - Math.min(LOOKBACK[tf], Math.round((W - L - R) / BAR[tf])));
  let lo = Infinity, hi = -Infinity;
  for (let i = a; i < n; i++) { lo = Math.min(lo, B.l[i]); hi = Math.max(hi, B.h[i]); }
  const span = hi - lo, qb = tf === 'Q' ? quarterBand(B) : null, lines = qb || [B.f2, B.bl, B.bh], m9 = N.m9, tdst = tf === 'M' && m9 && r.ma != null && r.ma <= 8 ? m9.tdst : null;
  const lv = [];
  lines.forEach((q) => { for (let i = a; i < n; i++) if (q[i] != null && q[i] > 0 && (tf === 'Q' || (q[i] > lo - span * 0.55 && q[i] < hi + span * 0.55))) lv.push(q[i]); });
  if (tdst && tdst < hi + span * 0.3) lv.push(tdst);
  if (ka && ka > lo - span * 0.6 && ka < hi + span * 0.6) lv.push(ka);
  lv.forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); });
  const lg = tf === 'Q' || (tf !== 'D' && hi / lo > 3.5), A = lg ? lo / 1.05 : lo - (hi - lo) * 0.07, Z = lg ? hi * 1.05 : hi + (hi - lo) * 0.05;
  const y0 = scaleY(A, Z, T, H - Bt, lg), y = (v) => y0(Math.max(A, Math.min(Z, v))), bw = (W - L - R) / (n - a), x = (i) => L + bw * (i - a + 0.5);
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(N.s) + ' price chart with the buy count and both lines">';
  y0.ticks(6).forEach((v) => { const q = y(v); s += '<line class="z-g" x1="' + L + '" x2="' + (W - 58) + '" y1="' + f1(q) + '" y2="' + f1(q) + '"/><text class="ax" x="' + (W - 50) + '" y="' + f1(q + 4) + '">' + tickTxt(v) + '</text>'; });
  if (ruler) s += monthStrip(B.mc, B.mo, a, n, x, bw, 8, 18, 0);
  let key = null, lx = -99;
  for (let i = a; i < n; i++) {
    const t = B.t[i], yr = Math.floor(t / 1e4), mo = Math.floor(t / 100) % 100, k = tf === 'D' ? yr * 100 + mo : tf === 'W' ? yr * 10 + Math.floor((mo - 1) / 3) : tf === 'M' ? yr : Math.floor(yr / 2);
    if (key !== null && k !== key && x(i) - lx > 44) { s += '<text class="ax" x="' + f1(x(i) - bw / 2) + '" y="' + (H - 7) + '">' + (tf === 'Q' || tf === 'M' || (mo <= (tf === 'W' ? 3 : 1)) ? yr : MON[mo - 1]) + '</text>'; lx = x(i); }
    key = k;
  }
  const lit = tf === 'W' || tf === 'M' ? B.fire : null;
  if (lit) for (let i = a; i < n; i++) if (lit[i]) s += '<rect class="m-fire" x="' + f1(x(i) - bw / 2) + '" y="' + T + '" width="' + f1(bw) + '" height="' + (H - Bt - T) + '"/>';
  if (tf === 'Q') {
    const [g, h] = qb, edge = (f) => g.map((v, i) => (v == null || h[i] == null ? null : f(v, h[i])));
    s += '<path class="m-band" d="' + bandPath(edge(Math.min), edge(Math.max), a, n, x, y) + '"/>';
  } else {
    s += '<path class="m-band" d="' + bandPath(B.bl, B.bh, a, n, x, y) + '"/><path class="m-200" d="' + linePath(B.f2, a, n, x, y) + '"/>';
    if (tdst && tdst > A && tdst < Z) s += '<path class="m-tdst" d="M' + L + ' ' + f1(y(tdst)) + 'H' + (W - R) + '"/><text class="m-lab" x="' + (L + 4) + '" y="' + f1(y(tdst) - 5) + '">Monthly TDST' + lvl(tdst) + '</text>';
  }
  if (tf !== 'Q' && tf !== 'M' && r.fi && r.fi.o) { const e = B.t.findIndex((t) => t > num8(r.fi.d)); if (e > a) s += '<path class="m-in" d="M' + f1(x(e)) + ' ' + f1(y(r.fi.o)) + 'H' + (W - R) + '"/><path class="m-tri" d="M' + f1(x(e) - bw * 0.7) + ' ' + f1(y(r.fi.o)) + 'l-7 -4.5v9z"/>'; }
  s += candles(B, a, n, x, y, bw);
  if (tf === 'D' && N.kh && N.kh.length) {
    const at = new Map(N.kh.map((q) => [q[0], q[1]])), v = B.t.map((q) => { const k = at.get(q); return k != null && k >= A && k <= Z ? k : null; });
    s += '<path class="m-k" d="' + stepPath(v, a, n, x, y, bw) + '"/>';
  }
  if (M) s += profile(M, K, W - R + 12, PW - 15, y, A, Z, T, H - Bt);
  const dc = tf === 'D' ? ' dy' : tf === 'M' ? ' mo' : '';
  if (tf !== 'Q') for (let i = a; i < n; i++) {
    const k = -B.num[i], big = hot(k);
    if (k < 1 || k > 9 || (!big && bw < 6.4)) continue;
    s += '<text class="dg big' + (big ? ' hot' : '') + dc + '" x="' + f1(x(i)) + '" y="' + f1(y(B.l[i]) + (big ? 14 : 12)) + '">' + k + '</text>';
  }
  const c = B.c[n - 1], tag = (q, cl, w) => '<rect class="tag ' + cl + '" x="' + (W - 56) + '" y="' + f1(q - 9) + '" width="55" height="18" rx="4"/><text class="tag-t ' + cl + '" x="' + (W - 50) + '" y="' + f1(q + 4) + '">' + w + '</text>';
  if (ka) {
    const out = ka > Z ? 1 : ka < A ? -1 : 0, yk = out ? (out > 0 ? T + 9 : H - Bt - 9) : y(ka), yc = y(c), q = Math.abs(yk - yc) < 20 ? yc + (ka >= c ? -20 : 20) : yk;
    if (!out) s += '<path class="m-k thin" d="M' + (W - R) + ' ' + f1(yk) + 'H' + (W - 58) + '"/>';
    s += tag(q, 'kt', '<tspan>' + strike(K.k) + (out > 0 ? ' ↑' : out ? ' ↓' : '') + '</tspan>') + '<path class="kt-c" d="' + CROWN + '" transform="translate(' + (W - 72) + ' ' + f1(q - 5) + ') scale(.8)"/>';
  }
  s += tag(y(c), '', closeTag(c)) + '<line id="xh" class="xh" y1="' + T + '" y2="' + (H - Bt) + '" visibility="hidden"/></svg>';
  host.innerHTML = s;
  const f2 = tf === 'Q' ? null : lastOf(B.f2), b0 = tf === 'Q' ? null : lastOf(B.bl), b1 = tf === 'Q' ? null : lastOf(B.bh);
  const off = (v, w) => (v < A ? ' (under the chart)' : w > Z ? ' (over the chart)' : ''), P = [];
  if (tf === 'W') P.push('<span><i class="k-m"></i>monthly count, on top</span>');
  if (tf !== 'Q') P.push('<span class="' + dc.trim() + '"><i class="k-n">9</i>' + { D: 'daily', W: 'weekly', M: 'monthly' }[tf] + ' count</span>');
  if (lit && lit.some((v, i) => v && i >= a)) P.push('<span><i class="k-f"></i>' + (tf === 'W' ? 'fire' : 'month of a new fire') + '</span>');
  if (tf === 'Q') P.push(lastOf(qb[1]) == null ? '<span>Too few quarters for the 3M band</span>' : '<span><i class="k-b"></i>3M band,' + far(lastOf(qb[0])) + ' to' + far(lastOf(qb[1])) + BAND_NOTE + '</span>');
  else {
    P.push(f2 != null ? '<span><i class="k-l"></i>200-week average' + far(f2) + off(f2, f2) + '</span>' : '<span>Under 200 weeks of prices</span>');
    if (b0 != null) P.push('<span><i class="k-b"></i>3M band' + far(b0, b1) + off(b1, b0) + '</span>');
  }
  if (ka) P.push('<span><i class="k-k"></i>king node, night by night</span>');
  if (M) P.push('<span><i class="k-g"></i>gamma by strike: calls to the right, puts to the left</span>');
  if (lg) P.push('<span>log scale</span>');
  $('#leg').innerHTML = P.join('');
  const ro = $('#ro'), xh = $('#xh'), mc = tf === 'W' ? new Map(B.mc) : null, show = (i) => {
    const k = tf === 'Q' ? 0 : -B.num[i], q = mc ? mc.get(B.mo[i]) : 0;
    ro.innerHTML = '<b>' + barName(tf, B.t[i]) + '</b>' + barTxt(B, i, tf, k, q);
  };
  show(n - 1);
  const svg = $('svg', host);
  svg.onpointermove = (e) => {
    const q = svg.getBoundingClientRect(), mx = (e.clientX - q.left) * W / q.width, my = (e.clientY - q.top) * H / q.height;
    if (M && mx > W - R + 6) {
      const z = M.filter((p) => p[0] >= A && p[0] <= Z).reduce((p, w) => (Math.abs(y(w[0]) - my) < Math.abs(y(p[0]) - my) ? w : p), M[0]);
      xh.setAttribute('visibility', 'hidden');
      Tip.show('<b>' + strike(strikeOf(z)) + '</b>' + (ka && Math.abs(strikeOf(z) - K.k) < 1e-6 ? ' the king' : '') + '<br>' + gammaTxt(z[1]) + '<br><span>' + pct(z[0] / c - 1) + ' from the close</span>', e.clientX, e.clientY);
      return;
    }
    Tip.hide();
    const i = Math.max(a, Math.min(n - 1, Math.floor((mx - L) / bw) + a));
    xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.setAttribute('visibility', 'visible'); show(i);
  };
  svg.onpointerleave = () => { xh.setAttribute('visibility', 'hidden'); Tip.hide(); show(n - 1); };
}
function profile(M, K, x0, w, y, A, Z, top, bot) {
  const V = M.filter((p) => p[0] >= A && p[0] <= Z), hi = Math.max(0, ...V.map((p) => p[1])), lo = Math.min(0, ...V.map((p) => p[1]));
  if (!V.length || hi - lo <= 0) return '';
  const zero = x0 + w * -lo / (hi - lo), u = w / (hi - lo), ys = V.map((p) => y(p[0])).sort((p, q) => p - q);
  const gaps = ys.slice(1).map((q, i) => q - ys[i]).filter((q) => q > 0.2).sort((p, q) => p - q), b = Math.max(1.2, Math.min(8, (gaps[Math.floor(gaps.length / 4)] || 8) * 0.72));
  let s = '<rect class="g-bg" x="' + (x0 - 6) + '" y="' + top + '" width="' + (w + 8) + '" height="' + (bot - top) + '"/>';
  for (const p of V) {
    const [k, v] = p, l = Math.max(0.8, Math.abs(v) * u), me = K && K.k && Math.abs(strikeOf(p) - K.k) < 1e-6;
    s += '<rect class="g-b' + (me ? ' me' : v < 0 ? ' put' : '') + '" x="' + f1(v < 0 ? zero - l : zero) + '" y="' + f1(y(k) - (me ? Math.max(b, 3) : b) / 2) + '" width="' + f1(l) + '" height="' + f1(me ? Math.max(b, 3) : b) + '" rx="' + f1(Math.min(1.5, b / 2)) + '"/>';
  }
  return s + '<line class="z-0" x1="' + f1(zero) + '" x2="' + f1(zero) + '" y1="' + top + '" y2="' + bot + '"/><text class="ax" x="' + f1(x0 + w / 2) + '" y="' + (bot + 19) + '" text-anchor="middle">' + (w > 110 ? 'gamma by strike' : 'gamma') + '</text>';
}
