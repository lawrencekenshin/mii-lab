'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const TF = document.documentElement.dataset.tf === 'd' ? 'd' : 'w', WK = TF === 'w';
const NAME = { w: 'weekly', d: 'daily' }, OTHER = WK ? 'd' : 'w';
const S = {
  board: null, rows: [], by: {}, market: [], cache: {}, view: 'crosses', sym: null, tf: TF,
  cap: 'all', q: '', tick: null, order: 'mc', agree: false, more: {}, sort: { k: 'mc', d: -1 }, list: 'all', sector: '', full: false,
};
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = (n) => WORDS[n] || n.toLocaleString();
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, a, b) => (n === 1 ? a : b || a + 's');
const has = (x) => x != null && isFinite(x);
const f1 = (v) => v.toFixed(1);
function pct(x, d = 1, plus = true) {
  if (!has(x)) return '–';
  const s = Math.abs(x * 100).toFixed(d);
  if (Number(s) === 0) return (0).toFixed(d) + '%';
  return (x > 0 ? (plus ? '+' : '') : '−') + s + '%';
}
const near = (x) => (Math.abs(x) < 0.0995 ? 1 : 0);
const oddsTxt = (p) => (p >= 0.995 ? 'over 99%' : p < 0.005 ? 'under 1%' : pct(p, 0, false));
const oddsCell = (p) => (p >= 0.995 ? '&gt;99%' : p < 0.005 ? '&lt;1%' : pct(p, 0, false));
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
const long = (x) => toDate(S.board.meta.asof) - toDate(x) > 330 * 864e5;
const dAuto = (x) => (long(x) ? dYear(x) : dShort(x));
const dBrief = (x) => (long(x) ? MON[toDate(x).getUTCMonth()] + ' ' + toDate(x).getUTCFullYear() : dShort(x));
const BAR = WK ? 'week' : 'session';
const barsOf = (n, tf = TF) => n.toLocaleString() + ' ' + plural(n, tf === 'w' ? 'week' : 'session');
const barTxt = (d) => (WK ? 'in the week to ' + dShort(d) : 'on ' + dFull(d));
const M = () => S.board.meta;
const running = () => WK && !M().done;
const lastTick = () => M().ticks.length - (running() ? 2 : 1);
const coming = () => M().next[0];
const past = (r, p = priceNow(r)) => (r.fp > 0 ? r.sd * (r.fp / p - 1) : -1);
const crossing = (r) => past(r) > 0;
const sideTxt = (s) => (s > 0 ? 'above' : 'below');
const since = (r) => (r.x ? 'since ' + dAuto(r.x[0]) : 'as far back as its prices go');
const waitTxt = (x) => (x[2] > 0 ? barsOf(x[2]) : 'over ' + barsOf(-x[2]));
const RANK = { mc: ['Biggest', (a, b) => b.r.mc - a.r.mc], wait: ['Longest wait', (a, b) => Math.abs(b.x[2]) - Math.abs(a.x[2]) || b.r.mc - a.r.mc], mv: ['Best move', (a, b) => (has(b.big) ? b.big : -9) - (has(a.big) ? a.big : -9) || b.r.mc - a.r.mc] };
const plainName = (n) => (n || '').replace(/\s*\((class|series)\s+\w+\)\s*$/i, '').toLowerCase();
const CROWN = 'M1 3.4l3.6 2.8L8 1l3.4 5.2L15 3.4 13.8 11H2.2z';
const crown = '<svg class="cr" viewBox="0 0 16 12" aria-hidden="true"><path d="' + CROWN + '"/></svg>';
const strike = (k) => (k >= 1000 ? k.toLocaleString('en-US', { maximumFractionDigits: 1 }) : String(+k.toFixed(2)));
const STRENGTH = ['weak', 'weak', 'fair', 'strong'];
const PLACE = { reach: 'in reach', stretch: 'a stretch', far: 'out of reach' };
const away = (d) => (Math.abs(d) < 5e-4 ? 'right at the close' : pct(Math.abs(d), near(d), false) + (d > 0 ? ' above' : ' below'));
function kingSay(K) {
  if (!K || !K.k) return NOKING[K && K.why] || 'not read';
  return away(K.d) + (PLACE[K.pl] ? ', ' + PLACE[K.pl] : '') + (K.on < M().asof ? ', as of ' + dShort(K.on) : '');
}
function niceStep(span, n) {
  const raw = span / Math.max(1, n), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  return (f < 1.5 ? 1 : f < 2.25 ? 2 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10) * p;
}
function scaleY(lo, hi, top, bot) {
  const f = (v) => top + (hi - v) / (hi - lo) * (bot - top);
  f.ticks = (n = 5) => { const s = niceStep(hi - lo, n), out = []; for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + 1e-9; v += s) out.push(+v.toFixed(10)); return out; };
  f.inv = (y) => hi - (y - top) / (bot - top) * (hi - lo);
  return f;
}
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
const poolTxt = () => ({ all: 'names', mega: 'mega caps', large: 'large caps', mid: 'mid caps' }[S.cap]);
