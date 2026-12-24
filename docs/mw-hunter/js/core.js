'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const S = {
  board: null, rows: [], by: {}, cache: {}, view: 'hunt', sym: null, tf: 'W',
  cap: 'all', q: '', sort: { k: 'rk', d: 1 }, every: false, more: false, list: 'all', week: null,
};
const FRESH = 2;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const word = (n) => WORDS[n] || n.toLocaleString();
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, a, b) => (n === 1 ? a : b || a + 's');
const has = (x) => x != null && isFinite(x);
function pct(x, d = 1, plus = true) {
  if (!has(x)) return '–';
  const s = Math.abs(x * 100).toFixed(d);
  if (Number(s) === 0) return (0).toFixed(d) + '%';
  return (x > 0 ? (plus ? '+' : '') : '−') + s + '%';
}
const oddsTxt = (p) => (p >= 0.995 ? 'over 99%' : p > 0 && p < 0.005 ? 'under 1%' : pct(p, 0, false));
const tone = (x) => (!has(x) || Math.abs(x) < 5e-4 ? '' : x > 0 ? 'pos' : 'neg');
function toDate(x) {
  if (typeof x === 'number') return new Date(Date.UTC(Math.floor(x / 10000), Math.floor(x / 100) % 100 - 1, x % 100));
  const [y, m, d] = x.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
const num8 = (iso) => Number(iso.replace(/-/g, ''));
const dShort = (x) => { const d = toDate(x); return MON[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
const dYear = (x) => dShort(x) + ', ' + toDate(x).getUTCFullYear();
const dDay = (x) => DOW[toDate(x).getUTCDay()];
const dFull = (x) => dDay(x).slice(0, 3) + ' ' + dShort(x);
const dSpan = (a, b) => (a === b ? dShort(a) : a.slice(0, 7) === b.slice(0, 7) ? dShort(a) + '–' + toDate(b).getUTCDate() : dShort(a) + '–' + dShort(b));
const mName = (x) => MONTHS[toDate(x).getUTCMonth()];
const weeks = (n) => n + ' ' + plural(n, 'week');
const sessions = (n) => n + ' ' + plural(n, 'session');
const FULL = [25, 25, 30, 20], PART = ['m', 'w', 'l', 'kn'], PNAME = ['Monthly', 'Weekly', 'Line', 'King'];
const sum = (a) => a.reduce((x, y) => x + y, 0);
const hunted = (r) => r.rk != null;
const fresh = (r) => r.ma != null && r.ma <= FRESH;
const hot = (k) => k === 8 || k === 9;
const lineP = (f2, fb) => (f2 && f2[2] === 2 ? 20 : f2 && f2[2] === 1 ? 5 : 0) + (fb && fb[3] === 2 ? 10 : 0);
const kingP = (r) => (r.kg && r.kg.pts) || 0;
const parts = (r) => r.sc || [fresh(r) ? 25 : 0, hot(r.w) ? 25 : 0, lineP(r.f2, r.fb), kingP(r)];
const fireParts = (r) => [r.fi.undone ? 0 : 25, 25, lineP(r.fi.f2, r.fi.fb), kingP(r)];
const pointsSay = (p) => p.map((v, i) => PNAME[i] + ' ' + v + ' of ' + FULL[i]).join(', ');
function sbar(p, cls = '') {
  return '<span class="sbar ' + cls + '" role="img" aria-label="' + pointsSay(p) + '" data-say="' + pointsSay(p) + '">' + p.map((v, i) => '<i class="' + PART[i] + '"><u style="width:' + Math.round(v / FULL[i] * 100) + '%"></u></i>').join('') + '</span>';
}
const CROWN = 'M1 3.4l3.6 2.8L8 1l3.4 5.2L15 3.4 13.8 11H2.2z';
const crown = '<svg class="cr" viewBox="0 0 16 12" aria-hidden="true"><path d="' + CROWN + '"/></svg>';
const daysLeft = (ex) => { const n = Math.round((toDate(ex) - toDate(S.board.meta.asof)) / 864e5); return 'in ' + n + ' ' + plural(n, 'day'); };
const strike = (k) => (k >= 1000 ? k.toLocaleString('en-US', { maximumFractionDigits: 1 }) : String(+k.toFixed(2)));
const STRENGTH = ['weak', 'weak', 'fair', 'strong'];
const PLACE = { reach: 'in reach', stretch: 'a stretch', far: 'out of reach', at: 'at the price', under: 'under the price' };
const away = (d) => (Math.abs(d) < 5e-4 ? 'right at the close' : pct(Math.abs(d), Math.abs(d) < 0.0995 ? 1 : 0, false) + (d > 0 ? ' above' : ' below'));
function kingSay(K, late = true) {
  if (!K || !K.k) return NOKING[K && K.why] || 'not read';
  const old = late && S.board && K.on < S.board.meta.asof ? ', as of ' + dShort(K.on) : '';
  return away(K.d) + (K.pl === 'under' ? '' : ', ' + PLACE[K.pl]) + (K.pts ? ', ' + STRENGTH[K.st] : '') + old;
}
const kingCell = (K) => (K && K.k ? '<span class="kg' + (K.pts ? '' : ' off') + '" data-say="King ' + strike(K.k) + ', ' + kingSay(K) + '">' + crown + '<b>' + strike(K.k) + '</b><small>' + pct(K.d, Math.abs(K.d) < 0.0995 ? 1 : 0) + '</small></span>' : '<span class="kg none" data-say="No king, ' + kingSay(K) + '">–</span>');
function nine(k, cls, label) {
  let s = '<span class="nine ' + cls + (k >= 8 && k <= 9 ? ' hot' : k > 9 ? ' past' : '') + '" role="img" aria-label="' + label + ' ' + k + '">';
  for (let i = 1; i <= 9; i++) s += '<i' + (i <= k ? ' class="on"' : '') + '></i>';
  return s + '<b>' + k + '</b></span>';
}
const monthly = (r) => (fresh(r) ? 9 : r.m);
function lineWords(f2, fb, fl) {
  const side = (d) => (d > 0 ? 'above' : 'below');
  const parts = [];
  if (f2) parts.push({ st: f2[2], d: f2[1], name: '200-week', at: lvl(f2[0]) });
  if (fb) parts.push({ st: fb[3], d: fb[2], name: '3M band', at: lvl(fb[0], fb[1]) });
  if (!parts.length) return { txt: 'No 200-week or 3M band yet', short: 'too young' };
  parts.sort((a, b) => b.st - a.st || Math.abs(a.d) - Math.abs(b.d));
  const p = parts[0];
  const where = p.d === 0 ? 'inside' : Math.abs(p.d) < 5e-4 ? 'right on it' : pct(Math.abs(p.d), Math.abs(p.d) < 0.095 ? 1 : 0, false) + ' ' + side(p.d);
  return { txt: (fl === 2 ? 'At its ' : fl === 1 ? 'Near its ' : '') + p.name + p.at, short: p.name + p.at, where, name: p.name };
}
function niceStep(span, n) {
  const raw = span / Math.max(1, n), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  return (f < 1.5 ? 1 : f < 2.25 ? 2 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10) * p;
}
function scaleY(lo, hi, top, bot, log) {
  if (log) {
    const a = Math.log(lo), b = Math.log(hi);
    const f = (v) => top + (b - Math.log(v)) / (b - a) * (bot - top);
    f.ticks = () => {
      let out = [];
      for (let e = Math.floor(Math.log10(lo)) - 1; e <= Math.ceil(Math.log10(hi)); e++) for (const m of [1, 2, 5]) { const v = m * Math.pow(10, e); if (v >= lo && v <= hi) out.push(v); }
      if (out.length < 3) { out = []; const s = niceStep(hi - lo, 4); for (let v = Math.ceil(lo / s) * s; v <= hi; v += s) out.push(v); }
      return out;
    };
    return f;
  }
  const f = (v) => top + (hi - v) / (hi - lo) * (bot - top);
  f.ticks = (n = 5) => { const s = niceStep(hi - lo, n), out = []; for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + 1e-9; v += s) out.push(+v.toFixed(10)); return out; };
  return f;
}
const f1 = (v) => v.toFixed(1);
function candles(B, a, b, x, y, bw) {
  let s = '';
  const w = Math.max(1.6, Math.min(bw * 0.62, 13));
  for (let i = a; i < b; i++) {
    const o = B.o[i], h = B.h[i], l = B.l[i], c = B.c[i];
    if (c == null) continue;
    const cx = x(i);
    if (o == null) {
      s += '<path class="cn none" d="M' + f1(cx) + ' ' + f1(y(h)) + 'V' + f1(y(l)) + 'M' + f1(cx) + ' ' + f1(y(c)) + 'h' + f1(w * 0.7) + '"/>';
      continue;
    }
    const up = c >= o, t = y(Math.max(o, c)), z = Math.max(1, y(Math.min(o, c)) - t);
    if (up && w > 3.4) s += '<path class="cn up" d="M' + f1(cx) + ' ' + f1(y(h)) + 'V' + f1(t) + 'M' + f1(cx) + ' ' + f1(t + z) + 'V' + f1(y(l)) + '"/><rect class="cb up" x="' + f1(cx - w / 2 + 0.5) + '" y="' + f1(t + 0.5) + '" width="' + f1(w - 1) + '" height="' + f1(Math.max(0.6, z - 1)) + '"/>';
    else s += '<path class="cn ' + (up ? 'up' : 'dn') + '" d="M' + f1(cx) + ' ' + f1(y(h)) + 'V' + f1(y(l)) + '"/><rect class="cb ' + (up ? 'upf' : 'dn') + '" x="' + f1(cx - w / 2) + '" y="' + f1(t) + '" width="' + f1(w) + '" height="' + f1(z) + '"/>';
  }
  return s;
}
function linePath(arr, a, b, x, y) {
  let d = '', pen = false;
  for (let i = a; i < b; i++) {
    const v = arr[i];
    if (v == null) { pen = false; continue; }
    d += (pen ? 'L' : 'M') + f1(x(i)) + ' ' + f1(y(v));
    pen = true;
  }
  return d;
}
function stepPath(v, a, b, x, y, bw) {
  let d = '', last = null;
  for (let i = a; i < b; i++) {
    if (v[i] == null) { last = null; continue; }
    const l = f1(x(i) - bw / 2), r = f1(x(i) + bw / 2), q = f1(y(v[i]));
    d += (last == null ? 'M' + l + ' ' + q : q === last ? '' : 'V' + q) + 'H' + r;
    last = q;
  }
  return d;
}
function bandPath(lo, hi, a, b, x, y) {
  let out = '', run = [];
  const close = () => {
    if (run.length) out += run.map((i, k) => (k ? 'L' : 'M') + f1(x(i)) + ' ' + f1(y(hi[i]))).join('') + run.slice().reverse().map((i) => 'L' + f1(x(i)) + ' ' + f1(y(lo[i]))).join('') + 'Z';
    run = [];
  };
  for (let i = a; i < b; i++) { if (lo[i] == null || hi[i] == null) close(); else run.push(i); }
  close();
  return out;
}
function monthStrip(mc, mo, a, b, x, bw, top, h, yl) {
  let s = '', prev = null;
  const cells = new Map(mc);
  for (let i = a; i < b;) {
    let j = i;
    while (j < b && mo[j] === mo[i]) j++;
    const k = cells.get(mo[i]) || 0, l = x(i) - bw / 2 + 1, w = (j - i) * bw - 2, c = (2 * x(i) + (j - i - 1) * bw) / 2, past = k > 9, big = hot(k);
    if (w > 1) {
      s += '<rect class="mc' + (past ? ' past' : k ? ' on' : '') + '" x="' + f1(l + (past ? 0.5 : 0)) + '" y="' + (top + (past ? 0.5 : 0)) + '" width="' + f1(Math.max(1, w - (past ? 1 : 0))) + '" height="' + (h - (past ? 1 : 0)) + '" rx="3"' + (k && !past && !big ? ' fill-opacity="' + (0.16 + k * 0.045).toFixed(2) + '"' : '') + '/>';
      if (k && w > 12) s += '<text class="mt' + (past ? ' past' : big ? ' hot' : '') + '" x="' + f1(c) + '" y="' + (top + h - 4) + '">' + k + '</text>';
      if (yl && w > 19) { const m = mo[i] % 100; s += '<text class="mx" x="' + f1(c) + '" y="' + yl + '">' + (m === 1 ? "’" + String(Math.floor(mo[i] / 100)).slice(2) : MON[m - 1]) + '</text>'; }
    }
    prev = mo[i];
    i = j;
  }
  return s;
}
const lastOf = (a) => { for (let i = a.length - 1; i >= 0; i--) if (a[i] != null) return a[i]; return null; };
const Tip = {
  el: null,
  show(html, cx, cy) {
    const t = this.el || (this.el = $('#tip'));
    t.innerHTML = html;
    t.hidden = false;
    const w = t.offsetWidth, h = t.offsetHeight, m = 12;
    let x = cx + 16, y = cy - h - 12;
    if (x + w + m > innerWidth) x = cx - w - 16;
    if (x < m) x = Math.max(m, Math.min(innerWidth - w - m, cx - w / 2));
    if (y < m) y = cy + 18;
    t.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  },
  hide() { if (this.el) this.el.hidden = true; },
};
const capOK = (r) => S.cap === 'all' || r.cap === S.cap;
function qOK(r) {
  if (!S.q) return true;
  const q = S.q.toLowerCase();
  return r.s.toLowerCase().startsWith(q) || (r.n || '').toLowerCase().includes(q);
}
const shown = (r) => capOK(r) && qOK(r);
