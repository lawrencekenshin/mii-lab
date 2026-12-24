'use strict';
const Zone = {
  COLS: [1.7, 1.25, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.7, 1.7, 1.2],
  ROWS: [['9', 1.6], ['8', 1], ['7', 1], ['6', 1]],
  nodes: new Map(), timer: null,
  at(r, t) {
    const a = r.tr.charAt(t * 3), w = r.tr.charAt(t * 3 + 1), f = r.tr.charAt(t * 3 + 2);
    if (a === '-' || !(w >= '6' && w <= '9')) return null;
    return { d: a === 'a' ? 10 : Number(a), w, at: f === '2' };
  },
  fires(t) {
    let n = 0, full = 0;
    for (const r of S.rows) {
      if (!capOK(r)) continue;
      const p = this.at(r, t);
      if (p && p.w === '9' && hot(p.d)) { n++; if (p.at) full++; }
    }
    return { n, full };
  },
  mount(host) {
    this.stop();
    this.host = host;
    this.nodes.clear();
    const W = Math.max(700, host.clientWidth), H = Math.round(Math.min(560, Math.max(410, W * 0.5)));
    const tight = W > host.clientWidth + 1, L = 34, R = tight ? 26 : 6, T = 10, B = 40;
    const cw = (W - L - R) / this.COLS.reduce((a, b) => a + b, 0), rh = (H - T - B) / this.ROWS.reduce((a, b) => a + b[1], 0);
    this.x = [L];
    this.COLS.forEach((c) => this.x.push(this.x[this.x.length - 1] + c * cw));
    this.y = [T];
    this.ROWS.forEach((r) => this.y.push(this.y[this.y.length - 1] + r[1] * rh));
    const X = this.x, Y = this.y, bot = Y[4];
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Every name by monthly and weekly count. The same names are in the All names table.">';
    s += '<rect class="z-past" x="' + f1(X[10]) + '" y="' + T + '" width="' + f1(X[11] - X[10]) + '" height="' + f1(bot - T) + '"/>';
    s += '<rect class="z-lane" x="' + X[0] + '" y="' + T + '" width="' + f1(X[8] - X[0]) + '" height="' + f1(Y[1] - T) + '"/>';
    for (let i = 1; i < 11; i++) s += '<line class="z-g" x1="' + f1(X[i]) + '" x2="' + f1(X[i]) + '" y1="' + T + '" y2="' + f1(bot) + '"/>';
    for (let i = 0; i <= 4; i++) s += '<line class="z-g" x1="' + L + '" x2="' + f1(X[11]) + '" y1="' + f1(Y[i]) + '" y2="' + f1(Y[i]) + '"/>';
    this.ROWS.forEach((r, i) => { s += '<text class="z-r' + (i ? '' : ' hot') + '" x="' + (L - 12) + '" y="' + f1((Y[i] + Y[i + 1]) / 2 + 5) + '" text-anchor="end">' + r[0] + '</text>' + (tight ? '<text class="z-r' + (i ? '' : ' hot') + '" x="' + f1(X[11] + 9) + '" y="' + f1((Y[i] + Y[i + 1]) / 2 + 5) + '">' + r[0] + '</text>' : ''); });
    for (let i = 0; i < 11; i++) s += '<text class="z-c' + (hot(i) ? ' hot' : '') + '" x="' + f1((X[i] + X[i + 1]) / 2) + '" y="' + f1(bot + 17) + '" text-anchor="middle">' + (i === 10 ? '10+' : i) + '</text>';
    s += '<text class="z-t" x="' + f1(tight ? X[11] : X[0]) + '" y="' + f1(bot + 34) + '"' + (tight ? ' text-anchor="end"' : '') + '>' + (tight ? 'Weekly count' : 'Weekly count, closes in a row under the close four weeks earlier. Monthly count up the side.') + '</text>';
    const x0 = X[8] + 2, x1 = X[10] - 2, y0 = Y[0] + 2, y1 = Y[1] - 2, k = 16;
    s += '<rect class="z-hot" x="' + f1(x0) + '" y="' + f1(y0) + '" width="' + f1(x1 - x0) + '" height="' + f1(y1 - y0) + '"/>';
    s += '<path class="z-br" d="M' + f1(x0) + ' ' + f1(y0 + k) + 'V' + f1(y0) + 'h' + k + 'M' + f1(x1 - k) + ' ' + f1(y0) + 'H' + f1(x1) + 'v' + k + 'M' + f1(x1) + ' ' + f1(y1 - k) + 'V' + f1(y1) + 'h-' + k + 'M' + f1(x0 + k) + ' ' + f1(y1) + 'H' + f1(x0) + 'v-' + k + '"/>';
    s += '<text class="z-none" id="z-none" x="' + f1((x0 + x1) / 2) + '" y="' + f1((y0 + y1) / 2 + 4) + '" text-anchor="middle"></text>';
    s += '<path id="z-trail" class="z-trail"/><g id="z-steps"></g><g id="z-dots"></g></svg>';
    host.innerHTML = s;
    host.scrollLeft = host.scrollWidth;
    const svg = $('svg', host);
    svg.addEventListener('pointermove', (e) => this.hover(e));
    svg.addEventListener('pointerleave', () => this.leave());
    svg.addEventListener('click', (e) => { const n = this.near(e); if (n) location.hash = 's=' + n; });
    this.draw(S.week, true);
  },
  layout(t) {
    const cells = new Map();
    for (const r of S.rows) {
      if (!capOK(r)) continue;
      const p = this.at(r, t);
      if (!p) continue;
      const key = p.w + p.d;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push([r, p]);
    }
    const out = new Map();
    for (const [key, v] of cells) {
      const ri = 9 - Number(key[0]), d = Number(key.slice(1)), corner = ri === 0 && hot(d);
      const x0 = this.x[d], x1 = this.x[d + 1], y0 = this.y[ri], y1 = this.y[ri + 1], w = x1 - x0, h = y1 - y0;
      v.sort((a, b) => b[1].at - a[1].at || b[0].mc - a[0].mc);
      const cwid = 51, cols = Math.max(1, Math.floor((w - 4) / cwid)), lh = corner ? 15 : 13.4, rows = Math.max(1, Math.floor((h - 9) / lh)), all = rows * cols >= v.length;
      const per = all ? rows : Math.max(0, rows - 1), cap = per * cols, used = Math.min(cols, Math.ceil(Math.min(v.length, cap || 1) / Math.max(1, per))), pad = Math.max(8, (w - used * cwid) / 2 + 5);
      const g = Math.min(9, (w - 14) / Math.max(1, v.length - cap)), over = Math.max(1, Math.floor((w - 12) / Math.max(5.5, g)));
      v.forEach(([r, p], i) => {
        if (i < cap) out.set(r.s, { r, p, x: x0 + pad + Math.floor(i / per) * cwid, y: y0 + (corner ? 14 : 12) + (i % per) * lh, lab: true, sm: w < 56 && r.s.length > 4 });
        else out.set(r.s, { r, p, x: x0 + 9 + ((i - cap) % over) * Math.max(5.5, g), y: y1 - 7 - Math.floor((i - cap) / over) * 6, g: 7 });
      });
    }
    return out;
  },
  draw(t, first) {
    const G = $('#z-dots', this.host);
    if (!G) return;
    const L = this.layout(t), last = S.board.meta.trail.length - 1;
    this.pos = L;
    this.t = t;
    let zone = 0;
    for (const [s, o] of L) {
      let n = this.nodes.get(s);
      const isNew = !n;
      if (isNew) {
        n = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        n.innerHTML = '<circle/><text x="8" y="3.9">' + esc(s) + '</text>';
        G.appendChild(n);
        this.nodes.set(s, n);
      }
      const lit = o.p.w === '9' && hot(o.p.d);
      if (lit) zone++;
      const base = o.r.cap === 'mega' ? 4.6 : o.r.cap === 'large' ? 3.6 : 2.7;
      n.firstChild.setAttribute('r', lit ? 4.2 : Math.min(base, (o.g || 12) / 2 - 0.4));
      n.setAttribute('class', 'zd' + (o.p.at ? ' at' : '') + (lit ? ' hot' : '') + (o.lab ? (lit ? ' lab' : ' name') + (o.sm ? ' sm' : '') : '') + (lit && t === last ? ' now' : '') + (S.q && !qOK(o.r) ? ' off' : ''));
      const put = () => { n.style.transform = 'translate(' + f1(o.x) + 'px,' + f1(o.y) + 'px)'; n.style.opacity = ''; };
      if (isNew && !first) { n.style.transition = 'none'; put(); n.style.opacity = 0; n.getBoundingClientRect(); n.style.transition = ''; n.style.opacity = ''; } else put();
    }
    for (const [s, n] of this.nodes) {
      if (L.has(s)) continue;
      this.nodes.delete(s);
      n.style.opacity = 0;
      setTimeout(() => n.remove(), 420);
    }
    $('#z-none', this.host).textContent = zone ? '' : 'Empty on ' + dShort(S.board.meta.trail[t]);
    this.leave();
  },
  near(e) {
    const m = $('svg', this.host).getScreenCTM();
    const x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d;
    let best = null, bd = 200;
    for (const [s, o] of this.pos) {
      const dx = o.lab && x > o.x ? Math.max(0, x - o.x - 36) : x - o.x, q = dx * dx + (y - o.y) * (y - o.y);
      if (q < bd) { bd = q; best = s; }
    }
    return best;
  },
  hover(e) {
    const s = this.near(e);
    this.host.style.cursor = s ? 'pointer' : '';
    if (!s) return this.leave();
    if (this.on !== s) {
      if (this.on && this.nodes.get(this.on)) this.nodes.get(this.on).classList.remove('on');
      this.on = s;
      this.nodes.get(s).classList.add('on');
      this.trail(s);
    }
    const o = this.pos.get(s), r = o.r;
    Tip.show('<b>' + esc(s) + '</b> ' + esc(r.n) + '<br><span>Monthly ' + o.p.w + ', weekly ' + (o.p.d === 10 ? 'past 9' : o.p.d) + (o.p.at ? ', at a line' : '') + ' on ' + dShort(S.board.meta.trail[this.t]) + (r.rk && this.t === S.board.meta.trail.length - 1 ? '<br>Score ' + sum(r.sc) + ', rank ' + r.rk : '') + '</span>', e.clientX, e.clientY);
  },
  leave() {
    if (this.on && this.nodes.get(this.on)) this.nodes.get(this.on).classList.remove('on');
    this.on = null;
    if (!this.host) return;
    this.host.style.cursor = '';
    const t = $('#z-trail', this.host);
    if (t) { t.setAttribute('d', ''); $('#z-steps', this.host).innerHTML = ''; }
    Tip.hide();
  },
  trail(s) {
    const r = S.by[s], pts = [];
    for (let t = Math.max(0, this.t - 10); t < this.t; t++) {
      const p = this.at(r, t);
      if (!p) { pts.length = 0; continue; }
      pts.push([(this.x[p.d] + this.x[p.d + 1]) / 2, (this.y[9 - Number(p.w)] + this.y[10 - Number(p.w)]) / 2]);
    }
    const o = this.pos.get(s);
    pts.push([o.x, o.y]);
    $('#z-trail', this.host).setAttribute('d', pts.map((p, i) => (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1])).join(''));
    $('#z-steps', this.host).innerHTML = pts.slice(0, -1).map((p) => '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="2.4"/>').join('');
  },
  scrub(host) {
    const m = S.board.meta, D = m.trail, v = D.map((_, t) => this.fires(t)), mx = Math.max(4, ...v.map((q) => q.n));
    this.counts = v;
    host.innerHTML = '<button class="play" id="z-play" aria-label="Replay the last ' + D.length + ' weeks"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="i-play" d="M4.5 2.8v10.4L13 8z"/><path class="i-stop" d="M4 3h3v10H4zM9 3h3v10H9z"/></svg></button>' +
      '<div class="ticks" role="group" aria-label="Pick a week">' + D.map((d, t) => {
        const q = v[t], h = (n) => (n / mx * 100).toFixed(1) + '%', mo = d.slice(5, 7);
        const label = t === 0 || (mo !== D[t - 1].slice(5, 7) && t > 2);
        return '<button data-t="' + t + '" aria-label="' + dFull(d) + ': ' + q.n + ' in the zone, ' + q.full + ' at a line"><span class="col"><i class="r" style="height:' + h(q.n - q.full) + '"></i><i class="f" style="height:' + h(q.full) + '"></i></span>' + (label ? '<em>' + MON[Number(mo) - 1] + '</em>' : '') + '</button>';
      }).join('') + '</div><p class="when" id="z-when"></p>';
    $('#z-play', host).onclick = () => (this.timer ? this.stop() : this.play());
    const T = $('.ticks', host);
    T.onclick = (e) => { const b = e.target.closest('button'); if (b) { this.stop(); this.go(Number(b.dataset.t)); } };
    T.onpointermove = (e) => {
      const b = e.target.closest('button');
      if (!b) return Tip.hide();
      const t = Number(b.dataset.t);
      Tip.show('<b>' + v[t].n + '</b> in the zone<br><span>' + dFull(D[t]) + (v[t].full ? ', ' + v[t].full + ' at a line' : '') + '</span>', e.clientX, e.clientY);
    };
    T.onpointerleave = () => Tip.hide();
    this.mark();
  },
  mark() {
    const m = S.board.meta, D = m.trail, t = S.week, q = this.counts[t];
    $$('.ticks button').forEach((b, i) => { b.classList.toggle('on', i === t); b.setAttribute('aria-pressed', i === t); });
    let more = '';
    if (!q.n && t === D.length - 1) {
      let k = t;
      while (k >= 0 && !this.counts[k].n) k--;
      if (k >= 0) more = ' <button class="link" data-go="' + k + '">Last in the zone: ' + word(this.counts[k].n) + ' on ' + dShort(D[k]) + '</button>';
    }
    const w = $('#z-when');
    w.innerHTML = '<b>' + (t === D.length - 1 && !m.wdone ? 'This week so far, ' + dFull(D[t]) : 'Week to ' + dFull(D[t])) + '</b> ' + (q.n ? word(q.n) + ' in the zone' + (q.full ? ', ' + word(q.full) + ' at a line' : '') : 'none in the zone') + more;
    const g = $('[data-go]', w);
    if (g) g.onclick = () => this.go(Number(g.dataset.go));
  },
  go(t) { S.week = t; this.draw(t); this.mark(); },
  play() {
    const n = S.board.meta.trail.length;
    $('#z-play').classList.add('on');
    if (S.week === n - 1) this.go(0);
    this.timer = setInterval(() => { if (S.week >= n - 1 || !document.body.contains(this.host)) return this.stop(); this.go(S.week + 1); }, 720);
  },
  stop() { clearInterval(this.timer); this.timer = null; const b = $('#z-play'); if (b) b.classList.remove('on'); },
};
