'use strict';
async function openName(sym, tf) {
  S.sym = sym;
  S.tf = tf || TF;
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
const nextClose = (tf) => (tf === 'd' ? M().nextd : M().nextw);
function stateBox(N, tf) {
  const r = N.st[tf];
  if (!r) return '<button class="tfb none" data-v="' + tf + '" disabled><h3>' + capital(NAME[tf]) + '</h3><p>Too few ' + (tf === 'w' ? 'weeks' : 'sessions') + ' of prices for a 21 average.</p></button>';
  const x = r.x, live = Object.assign({ s: N.s, px: N.px }, r);
  return '<button class="tfb ' + (r.sd > 0 ? 'up' : 'dn') + (S.tf === tf ? ' on' : '') + '" data-v="' + tf + '" aria-pressed="' + (S.tf === tf) + '"><h3>' + capital(NAME[tf]) + '</h3><p class="b"><i class="k ' + (r.sd > 0 ? 'up' : 'dn') + '"></i>The 8 is ' + sideTxt(r.sd) + ' the 21</p><p>' + (x ? 'Since ' + dYear(x[0]) + ', ' + (r.ago ? barsOf(r.ago, tf) + ' ago' : 'the newest ' + (tf === 'w' ? 'week' : 'session')) : 'As far back as its prices go') + '. Gap ' + pct(r.gap, 2) + '.</p><p>' + flipSay(live) + '.</p></button>';
}
function ladder(N, tf) {
  const r = N.st[tf], p = N.px, e21 = r.b, after = (c) => (13 / 99) * (c - r.fp) / (e21 * 20 / 22 + c * 2 / 22), step = tf === 'w' ? [0.1, 0.05, 0, -0.05, -0.1] : [0.05, 0.025, 0, -0.025, -0.05];
  const rows = step.map((d) => [p * (1 + d), d === 0 ? 'the last price' : pct(d)]).concat(r.fp > 0 && Math.abs(r.fp / p - 1) < 0.6 ? [[r.fp, 'the flip price']] : []).sort((a, b) => b[0] - a[0]);
  const day = nextClose(tf);
  let say = '';
  if (r.hold === 1) say = 'If price holds' + atNow(p) + ', it crosses ' + (r.sd > 0 ? 'down' : 'up') + ' at the coming close.';
  else if (r.hold) say = 'If price holds' + atNow(p) + ', it crosses ' + (r.sd > 0 ? 'down' : 'up') + ' in ' + word(r.hold) + ' closes.';
  else say = 'If price holds' + atNow(p) + ', the 8 stays ' + sideTxt(r.sd) + ' the 21, because the price is ' + sideTxt(r.sd) + ' the 21 too.';
  return '<h2>What ' + (tf === 'w' ? 'the week’s' : dDay(day) + '’s') + ' close does</h2><p>' + (tf === 'w' ? 'The week ends with the close of ' + dFull(day) + '. ' : '') + say + (has(r.p) ? ' Odds of a cross at that close: ' + oddsTxt(r.p) + '.' : '') + '</p><table class="mid lad"><thead><tr><th>' + CLOSE_HEAD + '</th><th></th><th class="n">Gap after</th><th class="n">The 8 ends</th></tr></thead><tbody>' + rows.map(([c, n]) => { const g = after(c), flip = n === 'the flip price', s = g > 0 ? 1 : -1; return '<tr' + (flip ? ' class="hot"' : '') + '>' + closeCells(c, n) + '<td class="n">' + (flip ? 'level' : pct(g, 2)) + '</td><td class="n">' + (flip ? 'on the 21' : '<i class="k ' + (s > 0 ? 'up' : 'dn') + '"></i>' + sideTxt(s) + (s !== r.sd ? ', a cross' : '')) + '</td></tr>'; }).join('') + '</tbody></table>';
}
function renderName(N) {
  const seg = (k, t) => '<button data-v="' + k + '" class="' + (S.tf === k ? 'on' : '') + '" aria-pressed="' + (S.tf === k) + '"' + (N.st[k] ? '' : ' disabled') + '>' + t + '</button>', two = TF === 'w' ? ['w', 'd'] : ['d', 'w'];
  if (!N.st[S.tf]) S.tf = S.tf === 'w' ? 'd' : 'w';
  $('#panel').innerHTML = '<button class="x" aria-label="Close">×</button><header class="n-h"><h2>' + esc(N.s) + ' <span>' + esc(N.n) + '</span></h2><p>' + [N.fund ? 'Fund' : N.ind || N.sec, N.fund ? '' : sizeTxt(N)].filter(Boolean).map((x) => '<i>' + esc(x) + '</i>').join('') + '</p>' +
    '<div class="n-p">' + priceBox(N) + '</div></header>' +
    '<div class="tfs">' + two.map((tf) => stateBox(N, tf)).join('') + '</div>' +
    '<figure class="n-c"><figcaption><div class="seg" id="tf" role="group" aria-label="Chart">' + two.map((k) => seg(k, capital(NAME[k]))).join('') + '</div><p class="ro" id="ro"></p></figcaption><div class="chart" id="chart"></div><p class="key"><span><i class="k-l e8k"></i>8 average</span><span><i class="k-l e21k"></i>21 average</span><span><i class="k-b up"></i>8 above</span><span><i class="k-b dn"></i>8 below</span><span id="k-flip"><i class="k-l fk"></i>Flip price for the next close</span><span id="k-king">' + crown + 'King node</span>' + '</p></figure>' +
    '<div class="n-g"><section id="n-next"></section><section id="n-past"></section></div>';
  const P = $('#panel'), go = (tf) => { if (!N.st[tf]) return; S.tf = tf; S.more.past = false; history.replaceState(null, '', '#s=' + encodeURIComponent(N.s) + (tf === TF ? '' : '&tf=' + tf)); $$('#tf button, .tfb', P).forEach((q) => { q.classList.toggle('on', q.dataset.v === tf); q.setAttribute('aria-pressed', q.dataset.v === tf); }); fill(); };
  const fill = () => {
    $('#n-next').innerHTML = ladder(N, S.tf) + kingBox(N.kg) + elsewhere(N) + fixNote(N);
    $('#n-past').innerHTML = pastTable(N, S.tf);
    if ($('#past')) $('#past').onclick = () => { S.more.past = !S.more.past; fill(); };
    chart(N);
  };
  $('.x', P).onclick = closeName;
  $$('#tf button, .tfb', P).forEach((b) => { b.onclick = () => go(b.dataset.v); });
  fill();
}
function chart(N) {
  const host = $('#chart');
  if (!host) return;
  const tf = S.tf, B = N[tf], r = N.st[tf], n = B.c.length, W = Math.max(240, host.clientWidth), H = host.clientHeight || 480, L = 6, R = 62, T = 12, Bt = 24, G = Math.round(H * 0.19), top2 = H - Bt - G, bot1 = top2 - 16;
  const K = tf === 'd' && N.kg && N.kg.k ? kingAt(N.kg) : null, ghost = tf === 'w' && !B.done;
  const cnt = Math.min(n, Math.max(40, Math.round((W - L - R) / (W < 560 ? 5.2 : 7.2)))), a = n - cnt, bw = (W - L - R) / (cnt + 2), x = (i) => L + (i - a + 0.5) * bw;
  let lo = Infinity, hi = -Infinity, gm = 0;
  for (let i = a; i < n; i++) { lo = Math.min(lo, B.l[i], B.a[i], B.b[i]); hi = Math.max(hi, B.h[i], B.a[i], B.b[i]); gm = Math.max(gm, Math.abs(B.a[i] / B.b[i] - 1)); }
  const span = hi - lo, fits = (v) => v > lo - span * 0.22 && v < hi + span * 0.22, flip = r.fp > 0 && fits(r.fp) ? r.fp : null, king = K && fits(K) ? K : null;
  for (const v of [flip, king]) if (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  $('#k-flip').hidden = !flip;
  $('#k-king').hidden = !king;
  const pad = (hi - lo) * 0.04, y = scaleY(Math.max(0, lo - pad), hi + pad, T, bot1), yg = scaleY(-gm * 1.08 || -0.01, gm * 1.08 || 0.01, top2, H - Bt), mid = yg(0), lab = [];
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(N.s) + ' ' + NAME[tf] + ' chart with the 8 and 21 averages">';
  for (const v of y.ticks(6)) if (y(v) > T + 4 && y(v) < bot1 - 2) { s += '<path class="gl" d="M' + L + ' ' + f1(y(v)) + 'H' + (W - R) + '"/>'; if (![B.c[n - 1], flip, king].some((q) => q && Math.abs(y(q) - y(v)) < 13)) s += '<text class="ax" x="' + (W - R + 8) + '" y="' + f1(y(v) + 4) + '">' + tickTxt(v) + '</text>'; }
  let prev = null, last = -99;
  for (let i = a; i < n; i++) {
    const d = toDate(B.t[i]), key = tf === 'w' ? d.getUTCFullYear() * 4 + Math.floor(d.getUTCMonth() / 3) : d.getUTCFullYear() * 12 + d.getUTCMonth();
    if (prev !== null && key !== prev && x(i) - last > 46 && x(i) < W - R - 20) { s += '<path class="gl" d="M' + f1(x(i) - bw / 2) + ' ' + T + 'V' + (H - Bt) + '"/><text class="ax" x="' + f1(x(i) - bw / 2 + 4) + '" y="' + (H - 7) + '">' + (d.getUTCMonth() < (tf === 'w' ? 3 : 1) ? d.getUTCFullYear() : MON[d.getUTCMonth()]) + '</text>'; last = x(i); }
    prev = key;
  }
  s += candles(B, a, n, x, y, bw, ghost) + ribbonSvg(ribbon(B.a, B.b, a, n, x, y)) + avgLines(B, a, n, ghost ? n - 1 : n, x, y);
  for (const [k, c] of B.x) {
    if (k <= a) continue;
    const [i, v] = meet(B.a, B.b, k);
    s += '<path class="xl ' + (c > 0 ? 'up' : 'dn') + '" d="M' + f1(x(i)) + ' ' + f1(y(v)) + 'V' + f1(H - Bt) + '"/><circle class="xp ' + (c > 0 ? 'up' : 'dn') + '" cx="' + f1(x(i)) + '" cy="' + f1(y(v)) + '" r="5"/>';
  }
  let up = '', dn = '', soft = '';
  for (let i = a; i < n; i++) { const g = B.a[i] / B.b[i] - 1, d = 'M' + f1(x(i) - bw * 0.36) + ' ' + f1(Math.min(mid, yg(g))) + 'h' + f1(bw * 0.72) + 'v' + f1(Math.max(1, Math.abs(yg(g) - mid))) + 'h' + f1(-bw * 0.72) + 'z'; if (ghost && i === n - 1) soft = '<path class="gh ' + (g > 0 ? 'up' : 'dn') + ' soft" d="' + d + '"/>'; else if (g > 0) up += d; else dn += d; }
  s += '<path class="gl mid" d="M' + L + ' ' + f1(mid) + 'H' + (W - R) + '"/><path class="gh up" d="' + up + '"/><path class="gh dn" d="' + dn + '"/>' + soft + '<text class="ax" x="' + (W - R + 8) + '" y="' + f1(mid + 4) + '">0%</text><text class="ax" x="' + (W - R + 8) + '" y="' + f1(top2 + 9) + '">' + pct(gm, gm < 0.0995 ? 1 : 0) + '</text><text class="ax gt" x="' + (L + 4) + '" y="' + f1(top2 + 10) + '">Gap, the 8 against the 21</text>';
  const end = W - R + 2;
  if (flip) { s += '<path class="fl" d="M' + f1(x(n - 1) + bw * 0.7) + ' ' + f1(y(flip)) + 'H' + end + '"/>'; lab.push({ y: y(flip), t: lvlTxt(flip), c: 'flip' }); }
  if (king) { const x0 = x(n - 1) - bw * 12; s += '<path class="kl" d="M' + f1(x0) + ' ' + f1(y(king)) + 'H' + end + '"/><path class="crk" transform="translate(' + f1(x0 - 15) + ' ' + f1(y(king) - 4.7) + ') scale(.78)" d="' + CROWN + '"/>'; lab.push({ y: y(king), t: strike(N.kg.k), c: 'king' }); }
  lab.push({ y: y(B.c[n - 1]), t: nowTxt(B.c[n - 1]), c: 'now' });
  s += edge(lab, W - R + 8, T + 4, bot1, 14) + '<g class="hv" hidden><path class="xh"/></g></svg>';
  host.innerHTML = s;
  const svg = $('svg', host), g = $('.hv', host), ro = $('#ro');
  const read = (i) => { const q = B.a[i] / B.b[i] - 1; ro.innerHTML = (tf === 'w' ? 'Week to ' : '') + dYear(B.t[i]) + readTxt(B, i, tf) + ' <span>gap <b class="' + (q > 0 ? 'pos' : 'neg') + '">' + pct(q, 2) + '</b>' + (ghost && i === n - 1 ? ', still running' : '') + '</span>'; };
  read(n - 1);
  svg.onpointermove = (e) => { const b = svg.getBoundingClientRect(), i = Math.max(a, Math.min(n - 1, Math.floor(((e.clientX - b.left) / b.width * W - L) / bw) + a)); g.removeAttribute('hidden'); $('path', g).setAttribute('d', 'M' + f1(x(i)) + ' ' + T + 'V' + (H - Bt)); read(i); };
  svg.onpointerleave = () => { g.setAttribute('hidden', ''); read(n - 1); };
}
