'use strict';
async function openName(sym, tf) {
  S.sym = sym;
  if (tf) S.tf = tf;
  const P = $('#panel');
  P.hidden = false; $('#scrim').hidden = false;
  document.body.classList.add('locked');
  if (!S.cache[sym]) {
    P.innerHTML = '<button class="x" aria-label="Close">×</button><p class="late">Loading ' + esc(sym) + '.</p>';
    $('.x', P).onclick = closeName;
    try { S.cache[sym] = await getJSON(DATA + 'names/' + encodeURIComponent(sym) + '.json'); } catch (e) {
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
function renderName(N) {
  const m = S.board.meta, r = Object.assign({}, N.st, S.by[N.s] || {}), L = { l: (r.fi || r).fl === 2 }, fi = r.t === 'fire' || r.t === 'fired' ? r.fi : null, w9 = r.w9;
  const st = stage(r).replace(/<\/?b>/g, '');
  const wOn = r.wa != null && r.wa <= FRESH;
  const wTxt = wOn ? ['Weekly 9', (r.wa === 0 ? 'This week' : 'Week of ' + dShort(w9.d)) + (w9.prov ? ', not final until the week closes' : ', good until ' + dShort(w9.until))]
    : fi ? ['Weekly 9', fi.undone ? 'Undone by the week’s close' : 'Week of ' + dShort(fi.wd)] : ['Weekly ' + r.w, w9 ? 'Last 9: week of ' + dYear(w9.d) : 'No weekly 9 on record'];
  const dTxt = fi ? ['Daily ' + fi.db, 'Fired ' + dShort(fi.d) + (fi.last !== fi.d ? ', 9 on ' + dShort(fi.last) : '') + '. Now ' + r.d] : ['Daily ' + r.d, r.d > 9 ? 'Past 9; it has to break and start over' : r.d >= 8 ? 'Firing count' : (8 - r.d) + ' more lower closes to an 8'];
  const F = fi || r, lw = lineWords(F.f2, F.fb, F.fl);
  const lTxt = [F.fl === 2 ? 'At its ' + lw.name : F.fl === 1 ? 'Near its ' + lw.name : 'Away from both lines', lw.where ? lw.short + ', close ' + lw.where + (fi ? ' that day' : '') : lw.txt];
  const K = r.kg, pp = parts(r), kTxt = [K.k ? 'King ' + strike(K.k) : 'No king', K.k ? kingSay(K) : capital(kingSay(K))];
  const tri = [['w', pp[0] === 25, wTxt], ['d', !!fi || r.d === 8 || r.d === 9, dTxt], ['l', L.l, lTxt], ['kn', pp[3] > 0, kTxt]].map(([c, on, t], i) => '<div class="' + c + (on ? ' on' : '') + '"><dt>' + t[0] + '</dt><dd>' + t[1] + '</dd>' + (r.sc ? '<dd class="pt">' + pp[i] + ' of ' + FULL[i] + ' points</dd>' : '') + '</div>').join('');
  const nx = [];
  if (r.need && r.d < 8) {
    nx.push('<h3>' + (r.d ? 'To keep the daily count going' : 'To start a daily count') + '</h3>' + needTable(r));
  } else if (r.need) nx.push('<h3>The daily count</h3><p>It is at ' + r.d + '. A close ' + under(r.need[0][1], r) + ' on ' + dFull(r.need[0][0]) + ' takes it to ' + (r.d + 1) + '.</p>');
  else nx.push('<h3>The daily count</h3><p>It is at ' + r.d + ', past the 9. It has to break and start again from 1.</p>');
  if (r.wtg != null) nx.push('<h3>The weekly count</h3><p>' + (r.wc ? 'Next week' : 'This week') + ' has to close ' + under(r.wtg, r, true) + ' to ' + (!r.w ? 'start one' : r.wc ? 'reach ' + (r.w + 1) : 'keep the ' + r.w) + fromHere(r.wtg, r) + '.</p>');
  if (r.soon) nx.push('<h3>Earliest fire</h3><p>' + dFull(m.ahead[r.soon - 1]) + ', if every close until then keeps both counts going.' + (r.od ? ' The odds of a fire within five sessions are about ' + pct(r.od.p5, 0, false) + '.' : '') + '</p>');
  else if (wOn && !fi) nx.push('<h3>Earliest fire</h3><p>None on this weekly 9. It runs out before the daily count can reach 8.</p>');
  if (fi) nx.unshift('<h3>Since the fire</h3><p>' + sinceTxt(fi) + '</p>');
  if (w9 && w9.tdst && wOn) nx.push('<h3>Weekly TDST</h3><p>' + tdstTxt(w9.tdst, r) + ' DeMark reads a weekly close above it as the end of the down-move.</p>');
  const past = (N.fires || []).slice().reverse().filter((f) => !(fi && f.d === fi.d));
  $('#panel').innerHTML = '<button class="x" aria-label="Close">×</button><header class="n-h"><h2>' + esc(N.s) + ' <span>' + esc(N.n) + '</span></h2><p>' + [N.ind || N.sec, sizeTxt(N), st, r.sc ? 'Score ' + sum(r.sc) + ', ranked ' + r.rk + ' of ' + m.ranked : ''].filter(Boolean).map((x) => '<i>' + (x === st || x.startsWith('Score ') ? '<b>' + x + '</b>' : esc(x)) + '</i>').join('') + '</p>' +
    '<div class="n-p">' + priceBox(r, N.asof) + '</div></header>' +
    sbar(pp, 'wide') + '<dl class="tri big-tri">' + tri + '</dl>' +
    '<figure class="n-c"><figcaption><div class="seg" id="tf" role="group">' + [['D', 'Daily'], ['W', 'Weekly'], ['Q', 'Three months']].map(([k, t]) => '<button data-v="' + k + '" class="' + (S.tf === k ? 'on' : '') + '" aria-pressed="' + (S.tf === k) + '">' + t + '</button>').join('') + '</div><p class="ro" id="ro"></p></figcaption><div class="chart" id="chart"></div><p class="key" id="leg"></p></figure>' +
    '<div class="n-g"><section><h2>What has to happen</h2>' + nx.join('') + '</section><section>' + kingBox(K) + '<h2>Past fires</h2>' + pastFires(N, past) + '</section></div>';
  const P = $('#panel');
  $('.x', P).onclick = closeName;
  $$('#tf button', P).forEach((b) => { b.onclick = () => { S.tf = b.dataset.v; $$('#tf button', P).forEach((q) => { q.classList.toggle('on', q === b); q.setAttribute('aria-pressed', q === b); }); history.replaceState(null, '', '#s=' + N.s + '&tf=' + S.tf); chart(N); }; });
  chart(N);
}
function chart(N) {
  const host = $('#chart');
  if (!host) return;
  const tf = S.tf, r = S.by[N.s] || N.st, B = tf === 'D' ? N.d : tf === 'W' ? N.w : N.q, n = B.c.length;
  const W = Math.max(320, host.clientWidth), H = host.clientHeight || 440, L = 6, T = 14, Bt = 26, K = tf === 'D' ? r.kg : null, ka = K && K.k ? kingAt(K) : null;
  const M = tf === 'D' && N.map && N.map.length > 3 ? N.map : null, PW = M ? Math.round(Math.max(70, Math.min(190, W * 0.17))) : 0, R = 58 + (PW ? PW + 14 : 0);
  const a = Math.max(0, n - Math.min(tf === 'D' ? 150 : tf === 'W' ? 170 : 56, Math.round((W - L - R) / (tf === 'Q' ? 9 : 5.2))));
  let lo = Infinity, hi = -Infinity;
  for (let i = a; i < n; i++) { lo = Math.min(lo, B.l[i]); hi = Math.max(hi, B.h[i]); }
  const span = hi - lo, qb = tf === 'Q' ? quarterBand(B) : null, lines = qb || [B.f2, B.bl, B.bh], tdst = tf === 'W' && r.w9 && r.wa != null && r.wa <= 8 ? r.w9.tdst : null;
  const lv = [];
  lines.forEach((q) => { for (let i = a; i < n; i++) if (q[i] != null && q[i] > 0 && (tf === 'Q' || (q[i] > lo - span * 0.55 && q[i] < hi + span * 0.55))) lv.push(q[i]); });
  if (tdst && tdst < hi + span * 0.3) lv.push(tdst);
  if (ka && ka > lo - span * 0.6 && ka < hi + span * 0.6) lv.push(ka);
  lv.forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); });
  const lg = tf === 'Q' || (tf === 'W' && hi / lo > 3.5), A = lg ? lo / 1.05 : lo - (hi - lo) * 0.07, Z = lg ? hi * 1.05 : hi + (hi - lo) * 0.05;
  const y0 = scaleY(A, Z, T, H - Bt, lg), y = (v) => y0(Math.max(A, Math.min(Z, v))), bw = (W - L - R) / (n - a), x = (i) => L + bw * (i - a + 0.5);
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(N.s) + ' price chart with the buy count and both lines">';
  y0.ticks(6).forEach((v) => { const q = y(v); s += '<line class="z-g" x1="' + L + '" x2="' + (W - 58) + '" y1="' + f1(q) + '" y2="' + f1(q) + '"/><text class="ax" x="' + (W - 50) + '" y="' + f1(q + 4) + '">' + tickTxt(v) + '</text>'; });
  let key = null, lx = -99;
  for (let i = a; i < n; i++) {
    const t = B.t[i], yr = Math.floor(t / 1e4), mo = Math.floor(t / 100) % 100, k = tf === 'D' ? yr * 100 + mo : tf === 'W' ? yr * 10 + Math.floor((mo - 1) / 3) : Math.floor(yr / 2);
    if (key !== null && k !== key && x(i) - lx > 44) { s += '<text class="ax" x="' + f1(x(i) - bw / 2) + '" y="' + (H - 7) + '">' + (tf === 'Q' || (mo <= (tf === 'W' ? 3 : 1)) ? yr : MON[mo - 1]) + '</text>'; lx = x(i); }
    key = k;
  }
  if (tf === 'D') for (let i = a; i < n; i++) if (B.fire[i]) s += '<rect class="m-fire" x="' + f1(x(i) - bw / 2) + '" y="' + T + '" width="' + f1(bw) + '" height="' + (H - Bt - T) + '"/>';
  if (tf === 'Q') {
    const [g, h] = qb, edge = (f) => g.map((v, i) => (v == null || h[i] == null ? null : f(v, h[i]))), p = edge(Math.min), q = edge(Math.max);
    s += '<path class="m-band" d="' + bandPath(p, q, a, n, x, y) + '"/>';
  } else {
    s += '<path class="m-band" d="' + bandPath(B.bl, B.bh, a, n, x, y) + '"/><path class="m-200" d="' + linePath(B.f2, a, n, x, y) + '"/>';
    if (tdst && tdst > A && tdst < Z) s += '<path class="m-tdst" d="M' + L + ' ' + f1(y(tdst)) + 'H' + (W - R) + '"/><text class="m-lab" x="' + (L + 4) + '" y="' + f1(y(tdst) - 5) + '">Weekly TDST' + lvl(tdst) + '</text>';
  }
  if (tf === 'D' && r.fi && r.fi.o) { const e = B.t.findIndex((t) => t > num8(r.fi.d)); if (e > a) s += '<path class="m-in" d="M' + f1(x(e)) + ' ' + f1(y(r.fi.o)) + 'H' + (W - R) + '"/><path class="m-tri" d="M' + f1(x(e) - bw * 0.7) + ' ' + f1(y(r.fi.o)) + 'l-7 -4.5v9z"/>'; }
  s += candles(B, a, n, x, y, bw);
  if (tf === 'D' && N.kh && N.kh.length) {
    const at = new Map(N.kh.map((q) => [q[0], q[1]])), v = B.t.map((q) => { const k = at.get(q); return k != null && k >= A && k <= Z ? k : null; });
    s += '<path class="m-k" d="' + stepPath(v, a, n, x, y, bw) + '"/>';
  }
  if (M) s += profile(M, K, W - R + 12, PW - 15, y, A, Z, T, H - Bt);
  if (tf !== 'Q') for (let i = a; i < n; i++) {
    const k = -B.num[i], hot = k === 8 || k === 9;
    if (k < 1 || k > 9 || (!hot && bw < 6.4)) continue;
    s += '<text class="dg big' + (hot ? ' hot' : '') + (tf === 'W' ? ' wk' : '') + '" x="' + f1(x(i)) + '" y="' + f1(y(B.l[i]) + (hot ? 14 : 12)) + '">' + k + '</text>';
  }
  const c = B.c[n - 1], tag = (q, cl, w) => '<rect class="tag ' + cl + '" x="' + (W - 56) + '" y="' + f1(q - 9) + '" width="55" height="18" rx="4"/><text class="tag-t ' + cl + '" x="' + (W - 50) + '" y="' + f1(q + 4) + '">' + w + '</text>';
  if (K && K.k) {
    const out = ka > Z ? 1 : ka < A ? -1 : 0, yk = out ? (out > 0 ? T + 9 : H - Bt - 9) : y(ka), yc = y(c), q = Math.abs(yk - yc) < 20 ? yc + (ka >= c ? -20 : 20) : yk;
    if (!out) s += '<path class="m-k thin" d="M' + (W - R) + ' ' + f1(yk) + 'H' + (W - 58) + '"/>';
    s += tag(q, 'kt', '<tspan>' + strike(K.k) + (out > 0 ? ' ↑' : out ? ' ↓' : '') + '</tspan>') + '<path class="kt-c" d="' + CROWN + '" transform="translate(' + (W - 72) + ' ' + f1(q - 5) + ') scale(.8)"/>';
  }
  s += tag(y(c), '', closeTag(c)) + '<line id="xh" class="xh" y1="' + T + '" y2="' + (H - Bt) + '" visibility="hidden"/></svg>';
  host.innerHTML = s;
  const f2 = tf === 'Q' ? null : lastOf(B.f2), b0 = tf === 'Q' ? null : lastOf(B.bl), b1 = tf === 'Q' ? null : lastOf(B.bh);
  const off = (v, w) => (v < A ? ' (under the chart)' : w > Z ? ' (over the chart)' : '');
  $('#leg').innerHTML = (tf === 'Q' ? (lastOf(qb[1]) == null ? '<span>Too few quarters for the 3M band</span>' : '<span><i class="k-b"></i>3M band,' + far(lastOf(qb[0])) + ' to' + far(lastOf(qb[1])) + bandNote + '</span>')
    : (f2 != null ? '<span><i class="k-l"></i>200-week average' + far(f2) + off(f2, f2) + '</span>' : '<span>Under 200 weeks of prices</span>') + (b0 != null ? '<span><i class="k-b"></i>3M band' + far(b0, b1) + off(b1, b0) + '</span>' : '') + '<span class="' + (tf === 'W' ? 'wk' : 'dy') + '"><i class="k-n">9</i>buy count</span>' + (tf === 'D' ? '<span><i class="k-f"></i>fire</span>' + (K && K.k ? '<span><i class="k-k"></i>king node, night by night</span>' : '') + (M ? '<span><i class="k-g"></i>gamma by strike: calls to the right, puts to the left</span>' : '') : '')) + (lg ? '<span>log scale</span>' : '');
  const ro = $('#ro'), xh = $('#xh'), show = (i) => {
    const t = B.t[i], k = tf === 'Q' ? 0 : -B.num[i];
    ro.innerHTML = '<b>' + (tf === 'Q' ? 'Q' + (Math.floor((Math.floor(t / 100) % 100 - 1) / 3) + 1) + ' ' + Math.floor(t / 1e4) : (tf === 'W' ? 'Week of ' : '') + dYear(t)) + '</b>' + barTxt(B, i, tf, k);
  };
  show(n - 1);
  const svg = $('svg', host);
  svg.onpointermove = (e) => {
    const q = svg.getBoundingClientRect(), mx = (e.clientX - q.left) * W / q.width, my = (e.clientY - q.top) * H / q.height;
    if (M && mx > W - R + 6) {
      const z = M.filter((p) => p[0] >= A && p[0] <= Z).reduce((p, w) => (Math.abs(y(w[0]) - my) < Math.abs(y(p[0]) - my) ? w : p), M[0]);
      xh.setAttribute('visibility', 'hidden');
      Tip.show('<b>' + strike(strikeOf(z)) + '</b>' + (K && Math.abs(strikeOf(z) - K.k) < 1e-6 ? ' the king' : '') + '<br>' + gammaTxt(z[1]) + '<br><span>' + pct(z[0] / c - 1) + ' from the close</span>', e.clientX, e.clientY);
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
