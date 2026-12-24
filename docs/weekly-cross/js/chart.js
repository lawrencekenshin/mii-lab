'use strict';
function candles(B, a, b, x, y, bw, ghost) {
  let up = '', dn = '', no = '', g = '';
  const w = Math.max(1.4, Math.min(bw * 0.6, 12));
  for (let i = a; i < b; i++) {
    const o = B.o[i], h = B.h[i], l = B.l[i], c = B.c[i];
    if (c == null) continue;
    const cx = x(i);
    if (o == null) { no += 'M' + f1(cx) + ' ' + f1(y(h)) + 'V' + f1(y(l)) + 'M' + f1(cx) + ' ' + f1(y(c)) + 'h' + f1(w * 0.7); continue; }
    const t = y(Math.max(o, c)), z = Math.max(1, y(Math.min(o, c)) - t), hollow = c >= o && w > 3.2;
    let d = 'M' + f1(cx) + ' ' + f1(y(h)) + 'V' + f1(t) + 'M' + f1(cx) + ' ' + f1(t + z) + 'V' + f1(y(l));
    d += hollow ? 'M' + f1(cx - w / 2 + 0.5) + ' ' + f1(t + 0.5) + 'h' + f1(w - 1) + 'v' + f1(Math.max(0.6, z - 1)) + 'h' + f1(1 - w) + 'z' : 'M' + f1(cx - w / 2) + ' ' + f1(t) + 'h' + f1(w) + 'v' + f1(z) + 'h' + f1(-w) + 'z';
    if (ghost && i === b - 1) g = '<path class="cg" d="' + d + '"/>'; else if (hollow) up += d; else dn += d;
  }
  return (up ? '<path class="cu" d="' + up + '"/>' : '') + (dn ? '<path class="cd" d="' + dn + '"/>' : '') + (no ? '<path class="cu" d="' + no + '"/>' : '') + g;
}
function linePath(v, a, b, x, y) {
  let d = '';
  for (let i = a; i < b; i++) d += (d ? 'L' : 'M') + f1(x(i)) + ' ' + f1(y(v[i]));
  return d;
}
function meet(A, B, i) {
  const p = A[i - 1] - B[i - 1], q = A[i] - B[i], k = p === q ? 1 : p / (p - q);
  return [i - 1 + k, A[i - 1] + (A[i] - A[i - 1]) * k];
}
function ribbon(A, B, a, b, x, y) {
  const out = { up: '', dn: '' };
  let run = [[a, A[a], B[a]]], side = Math.sign(A[a] - B[a]);
  const close = () => {
    if (run.length > 1 && side) out[side > 0 ? 'up' : 'dn'] += run.map((p, k) => (k ? 'L' : 'M') + f1(x(p[0])) + ' ' + f1(y(p[1]))).join('') + run.slice().reverse().map((p) => 'L' + f1(x(p[0])) + ' ' + f1(y(p[2]))).join('') + 'Z';
  };
  for (let i = a + 1; i < b; i++) {
    const s = Math.sign(A[i] - B[i]);
    if (s && side && s !== side) {
      const [k, v] = meet(A, B, i);
      run.push([k, v, v]);
      close();
      run = [[k, v, v]];
    }
    if (s) side = s;
    run.push([i, A[i], B[i]]);
  }
  close();
  return out;
}
const ribbonSvg = (R) => '<path class="rb up" d="' + R.up + '"/><path class="rb dn" d="' + R.dn + '"/>';
function edge(L, x, top, bot, gap = 13) {
  L.sort((p, q) => p.y - q.y);
  for (let k = 0; k < 8; k++) for (let i = 1; i < L.length; i++) { const o = L[i - 1].y + gap - L[i].y; if (o > 0.2) { L[i - 1].y -= o / 2; L[i].y += o / 2; } }
  for (const l of L) l.y = Math.max(top, Math.min(bot, l.y));
  return L.map((l) => '<text class="el ' + l.c + '" x="' + f1(x) + '" y="' + f1(l.y + 4) + '">' + l.t + '</text>').join('');
}
function mini(P, r, date, W, H) {
  const n = P.c.length, R = 44, L = 2, T = 8, Bt = 8, slots = n + 1.6, bw = (W - L - R) / slots;
  const k = P.x.findIndex((q) => P.t[q[0]] === date), ghost = running() && r.gapn != null;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { lo = Math.min(lo, P.l[i], P.a[i], P.b[i]); hi = Math.max(hi, P.h[i], P.a[i], P.b[i]); }
  const pad = (hi - lo) * 0.05 || 1;
  if (r.fp > lo - (hi - lo) * 0.12 && r.fp < hi + (hi - lo) * 0.12) { lo = Math.min(lo, r.fp); hi = Math.max(hi, r.fp); }
  const y = scaleY(lo - pad, hi + pad, T, H - Bt), x = (i) => L + (i + 0.5) * bw, end = ghost ? n - 1 : n, inside = r.fp >= lo && r.fp <= hi;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">';
  if (k >= 0) {
    const [i, v] = meet(P.a, P.b, P.x[k][0]), c = P.x[k][1] > 0 ? 'up' : 'dn', next = P.x[k + 1], z = next ? meet(P.a, P.b, next[0])[0] : n - 0.5;
    s += '<rect class="held ' + c + '" x="' + f1(x(i)) + '" y="0" width="' + f1(Math.max(0, x(z) - x(i))) + '" height="' + H + '"/>';
    s += candles(P, 0, n, x, y, bw, ghost) + ribbonSvg(ribbon(P.a, P.b, 0, n, x, y)) + avgLines(P, 0, n, end, x, y);
    s += '<circle class="xp ' + c + '" cx="' + f1(x(i)) + '" cy="' + f1(y(v)) + '" r="5"/>';
  } else s += candles(P, 0, n, x, y, bw, ghost) + ribbonSvg(ribbon(P.a, P.b, 0, n, x, y)) + avgLines(P, 0, n, end, x, y);
  const lab = [{ y: y(P.c[n - 1]), t: nowTxt(P.c[n - 1], true), c: 'now' }];
  if (inside) {
    s += '<path class="fl" d="M' + f1(x(n - 1) + bw * 0.6) + ' ' + f1(y(r.fp)) + 'H' + f1(W - R + 2) + '"/>';
    lab.push({ y: y(r.fp), t: lvlTxt(r.fp, true), c: 'flip' });
  }
  return s + edge(lab, W - R + 6, 8, H - 8) + '</svg>';
}
function avgLines(P, a, b, end, x, y) {
  let s = '<path class="e21" d="' + linePath(P.b, a, end, x, y) + '"/><path class="e8" d="' + linePath(P.a, a, end, x, y) + '"/>';
  if (end < b) s += '<path class="e21 soft" d="' + linePath(P.b, end - 1, b, x, y) + '"/><path class="e8 soft" d="' + linePath(P.a, end - 1, b, x, y) + '"/>';
  return s;
}
function gapBars(r, W, H) {
  const n = M().ticks.length, bw = W / n, mid = H / 2, m = Math.max(400, ...r.m.filter((_, i) => i % 2 === 0).map(Math.abs));
  let up = '', dn = '';
  for (let t = 0; t < n; t++) {
    const g = r.m[2 * t];
    if (!g) continue;
    const h = Math.max(1.2, Math.abs(g) / m * (mid - 1)), d = 'M' + f1(t * bw + 0.6) + ' ' + f1(g > 0 ? mid - h : mid) + 'h' + f1(bw - 1.3) + 'v' + f1(h) + 'h' + f1(1.3 - bw) + 'z';
    if (g > 0) up += d; else dn += d;
  }
  return '<svg class="gb" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" preserveAspectRatio="none" aria-hidden="true"><path class="g0" d="M0 ' + mid + 'H' + W + '"/><path class="up" d="' + up + '"/><path class="dn" d="' + dn + '"/></svg>';
}
function tide(host, tall) {
  const D = S.board.breadth, n = D.length, W = Math.max(240, host.clientWidth), H = tall || (W < 560 ? 230 : 290), L = 4, R = 46, T = 12, strip = 9, Bt = 24 + strip + 7;
  const v = D.map((d) => d[2] / d[1]), x = (i) => L + i / (n - 1) * (W - L - R), y = (q) => T + (1 - q) * (H - T - Bt), base = H - Bt;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Share of names with the 8 above the 21. Now ' + pct(v[n - 1], 0, false) + '.">';
  for (const q of [0, 0.25, 0.5, 0.75, 1]) s += '<path class="' + (q === 0.5 ? 'gl mid' : 'gl') + '" d="M' + L + ' ' + f1(y(q)) + 'H' + (W - R) + '"/>' + (q === 0.5 || q === 0 || q === 1 ? '<text class="ax" x="' + (W - R + 7) + '" y="' + f1(y(q) + 4) + '">' + q * 100 + '%</text>' : '');
  const line = v.map((q, i) => (i ? 'L' : 'M') + f1(x(i)) + ' ' + f1(y(q))).join('');
  s += '<path class="ta" d="' + line + 'L' + f1(x(n - 1)) + ' ' + base + 'L' + L + ' ' + base + 'Z"/><path class="tl" d="' + line + '"/>';
  let a = 0;
  for (let i = 1; i <= n; i++) {
    if (i < n && D[i][5] === D[a][5]) continue;
    if (D[a][5]) s += '<rect class="sp ' + (D[a][5] > 0 ? 'up' : 'dn') + '" x="' + f1(x(a)) + '" y="' + (base + 7) + '" width="' + f1(Math.max(1, x(Math.min(i, n - 1)) - x(a) - 0.6)) + '" height="' + strip + '"/>';
    a = i;
  }
  s += '<text class="ax" x="' + (W - R + 7) + '" y="' + (base + 15) + '">SPY</text>';
  let prev = null, last = -99;
  for (let i = 0; i < n; i++) {
    const d = toDate(D[i][0]), key = WK ? d.getUTCFullYear() : d.getUTCFullYear() * 12 + d.getUTCMonth();
    if (prev !== null && key !== prev && (WK || d.getUTCMonth() % 3 === 0) && x(i) - last > 44 && x(i) < W - R - 26) {
      s += '<text class="ax" x="' + f1(x(i)) + '" y="' + (H - 6) + '">' + (WK ? d.getUTCFullYear() : d.getUTCMonth() === 0 ? d.getUTCFullYear() : MON[d.getUTCMonth()]) + '</text>';
      last = x(i);
    }
    prev = key;
  }
  s += '<circle class="tn" cx="' + f1(x(n - 1)) + '" cy="' + f1(y(v[n - 1])) + '" r="4.5"/><g class="hv" hidden><path class="xh" d=""/><circle class="tn" r="4.5"/></g></svg>';
  host.innerHTML = s;
  const svg = $('svg', host), g = $('.hv', host);
  svg.onpointermove = (e) => {
    const b = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - b.left) / b.width * W - L) / (W - L - R) * (n - 1)))), d = D[i];
    g.removeAttribute('hidden');
    $('path', g).setAttribute('d', 'M' + f1(x(i)) + ' ' + T + 'V' + (base + 7 + strip));
    $('circle', g).setAttribute('cx', f1(x(i)));
    $('circle', g).setAttribute('cy', f1(y(v[i])));
    Tip.show('<b>' + pct(v[i], 0, false) + '</b> above, ' + (WK ? 'week to ' : '') + dYear(d[0]) + '<br><span>' + d[3] + ' crossed up, ' + d[4] + ' down, of ' + d[1].toLocaleString() + ' names' + (d[5] ? spyTxt(d) : '') + '</span>', e.clientX, e.clientY);
  };
  svg.onpointerleave = () => { g.setAttribute('hidden', ''); Tip.hide(); };
}
