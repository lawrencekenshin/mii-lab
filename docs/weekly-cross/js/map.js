'use strict';
const Map1 = {
  XM: 2200, YM: 240,
  t: null, from: null, k: 1, raf: 0, timer: null, on: null, pts: [],
  X(g) { return this.cx + Math.sign(g) * Math.min(1, Math.sqrt(Math.abs(g) / this.XM)) * this.hw; },
  Y(p) { return this.cy - Math.max(-1, Math.min(1, p / this.YM)) * this.hh; },
  mount(host) {
    this.stop();
    this.host = host;
    const W = Math.max(240, host.clientWidth), H = Math.round(Math.max(330, Math.min(520, W * 0.52)));
    this.W = W; this.H = H; this.cx = W / 2; this.cy = H / 2; this.hw = W / 2 - 14; this.hh = H / 2 - 25;
    host.innerHTML = '<canvas role="img" aria-label="Every name by the gap between its averages and the pull of price. The same names are in the All names table."></canvas>';
    const c = this.c = $('canvas', host), q = this.q = Math.min(3, devicePixelRatio || 1);
    c.width = W * q; c.height = H * q; c.style.width = W + 'px'; c.style.height = H + 'px';
    this.g = c.getContext('2d');
    this.rows = S.rows.filter((r) => r.m).sort((a, b) => a.mc - b.mc);
    this.funds = S.market.filter((r) => r.s === 'SPY' || r.s === 'QQQ');
    this.back();
    c.onpointermove = (e) => this.hover(e);
    c.onpointerleave = () => { this.on = null; Tip.hide(); this.paint(); };
    c.onclick = (e) => { const p = this.near(e); if (p) location.hash = 's=' + p.r.s; };
    this.t = this.from = S.tick;
    this.k = 1;
    this.paint();
  },
  back() {
    const b = this.b = document.createElement('canvas'), q = this.q, W = this.W, H = this.H;
    b.width = W * q; b.height = H * q;
    const g = b.getContext('2d');
    g.scale(q, q);
    const T = this.cy - this.hh, B = this.cy + this.hh, small = W < 560;
    g.fillStyle = 'rgba(201,85,58,.055)'; g.fillRect(0, 0, this.cx, H);
    g.fillStyle = 'rgba(69,176,140,.055)'; g.fillRect(this.cx, 0, W - this.cx, H);
    const horn = (s) => {
      g.beginPath(); g.moveTo(this.cx, this.cy);
      for (let p = 0; p <= this.YM; p += 4) g.lineTo(this.X(-s * p), this.Y(s * p));
      g.lineTo(this.cx, s > 0 ? T : B); g.closePath();
    };
    horn(1); g.fillStyle = 'rgba(69,176,140,.17)'; g.fill();
    horn(-1); g.fillStyle = 'rgba(201,85,58,.2)'; g.fill();
    g.strokeStyle = '#1f2534'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, this.cy); g.lineTo(W, this.cy);
    for (const v of [-2000, -1000, -500, 500, 1000, 2000]) { g.moveTo(this.X(v), T); g.lineTo(this.X(v), B); }
    g.stroke();
    g.strokeStyle = '#8a96ab'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(this.cx, T - 10); g.lineTo(this.cx, B + 10); g.stroke();
    g.font = '500 ' + (small ? 11.5 : 12.5) + 'px "Avenir Next", Avenir, sans-serif';
    g.fillStyle = '#8a96ab'; g.textBaseline = 'alphabetic';
    g.textAlign = 'left'; g.fillText('8 below the 21', 10, H - 9);
    g.textAlign = 'right'; g.fillText('8 above the 21', W - 10, H - 9);
    g.textAlign = 'left'; g.fillText(small ? 'Price pulls it up' : 'Price is pulling the 8 up', 10, 19);
    g.textAlign = 'left'; g.fillText(small ? 'Pulls it down' : 'Price is pulling the 8 down', 10, H - 26);
    g.textAlign = 'center'; g.fillStyle = '#5b667d'; g.font = '500 11px "Avenir Next", Avenir, sans-serif';
    if (!small) for (const [v, s] of [[-2000, '2'], [-1000, '1'], [-500, '½'], [500, '½'], [1000, '1'], [2000, '2']]) { g.fillStyle = '#10131c'; g.fillRect(this.X(v) - 7, this.cy - 8, 14, 16); g.fillStyle = '#76829a'; g.fillText(s, this.X(v), this.cy + 4); }
  },
  at(r, t) {
    const g = r.m[2 * t], q = r.m[2 * t + 1], p = t === M().ticks.length - 1 ? pullNow(r, q) : q;
    return g ? [this.X(g), this.Y(p), g, p] : null;
  },
  go(t, slow) {
    if (t === this.t && this.k === 1) return;
    this.from = this.t; this.t = t; this.k = 0;
    const span = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : slow || 460, t0 = performance.now();
    cancelAnimationFrame(this.raf);
    const step = (now) => { this.k = Math.min(1, (now - t0) / span); this.paint(); if (this.k < 1) this.raf = requestAnimationFrame(step); };
    this.raf = requestAnimationFrame(step);
  },
  paint() {
    const g = this.g, t = this.t, e = this.k < 0.5 ? 2 * this.k * this.k : 1 - Math.pow(-2 * this.k + 2, 2) / 2;
    if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.c.width, this.c.height);
    g.drawImage(this.b, 0, 0);
    g.setTransform(this.q, 0, 0, this.q, 0, 0);
    const end = t === M().ticks.length - 1, pts = this.pts = [], hot = [], also = running() && end ? t - 1 : t;
    const pt = (r) => {
      const b = this.at(r, t);
      if (!b) return null;
      const a = this.k < 1 && this.from !== t ? this.at(r, this.from) || b : b;
      const x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e, c = r.tx.find((q) => q[0] === t || q[0] === also);
      return { r, x, y, g: b[2], p: b[3], c: c ? c[2] : 0, ct: c ? c[0] : t, next: end ? crossing(r) : b[2] * (b[2] + b[3]) < 0 };
    };
    g.globalAlpha = 0.62; g.fillStyle = '#77839b';
    for (const r of this.rows) {
      if (!capOK(r)) continue;
      const p = pt(r);
      if (!p) continue;
      p.d = (r.cap === 'mega' ? 4.6 : r.cap === 'large' ? 3.1 : 2.1) * (this.W < 560 ? 0.78 : 1);
      p.off = S.q && !qOK(r);
      pts.push(p);
      if ((p.c || p.next || (S.q && !p.off)) && !p.off) { hot.push(p); continue; }
      if (p.off) g.globalAlpha = 0.12;
      g.beginPath(); g.arc(p.x, p.y, p.d, 0, 6.283); g.fill();
      if (p.off) g.globalAlpha = 0.62;
    }
    g.globalAlpha = 1;
    for (const p of hot) {
      const d = p.d + 0.9, col = p.c ? (p.c > 0 ? '#45b08c' : '#c9553a') : p.next ? (p.g < 0 ? '#6bd3aa' : '#f39a80') : '#eef1f7';
      g.beginPath(); g.arc(p.x, p.y, p.c ? d + 0.6 : d, 0, 6.283);
      if (p.c || !p.next) { g.fillStyle = col; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#10131c'; g.stroke(); } else { g.fillStyle = '#10131c'; g.fill(); g.lineWidth = 1.7; g.strokeStyle = col; g.stroke(); }
    }
    for (const r of this.funds) {
      const p = pt(r);
      if (!p) continue;
      p.d = 6; p.fund = true;
      pts.push(p);
      g.beginPath(); g.moveTo(p.x, p.y - 6.5); g.lineTo(p.x + 6.5, p.y); g.lineTo(p.x, p.y + 6.5); g.lineTo(p.x - 6.5, p.y); g.closePath();
      g.fillStyle = '#10131c'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#eef1f7'; g.stroke();
    }
    this.names(g, hot);
    if (this.on) this.trail(g);
  },
  names(g, hot) {
    const box = [], want = this.pts.filter((p) => p.fund).concat(hot.slice().sort((a, b) => (b.c !== 0) - (a.c !== 0) || b.r.mc - a.r.mc)), most = this.W < 560 ? 12 : 34;
    g.font = '600 11.5px "Avenir Next", Avenir, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    let n = 0;
    for (const p of want) {
      if (n >= most) break;
      const w = g.measureText(p.r.s).width, d = p.d + 5;
      for (const [x, y] of [[p.x + d, p.y], [p.x - d - w, p.y], [p.x - w / 2, p.y - d - 5], [p.x - w / 2, p.y + d + 6]]) {
        const b = [x - 2, y - 7, x + w + 2, y + 7];
        if (b[0] < 2 || b[2] > this.W - 2 || b[1] < 2 || b[3] > this.H - 2 || box.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
        box.push(b);
        g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(16,19,28,.92)'; g.strokeText(p.r.s, x, y);
        g.fillStyle = p.fund || p.c ? '#eef1f7' : '#bcc4d3'; g.fillText(p.r.s, x, y);
        n++;
        break;
      }
    }
  },
  trail(g) {
    const r = this.on, P = [];
    for (let t = 0; t <= this.t; t++) { const p = this.at(r, t); if (p) P.push(p); }
    if (!P.length) return;
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (let i = 1; i < P.length; i++) { g.globalAlpha = 0.15 + 0.75 * i / P.length; g.lineWidth = 1.6; g.strokeStyle = '#eef1f7'; g.beginPath(); g.moveTo(P[i - 1][0], P[i - 1][1]); g.lineTo(P[i][0], P[i][1]); g.stroke(); }
    g.globalAlpha = 1;
    const [x, y] = P[P.length - 1];
    g.beginPath(); g.arc(x, y, 7.5, 0, 6.283); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
  },
  near(e) {
    const b = this.c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * this.W, y = (e.clientY - b.top) / b.height * this.H;
    let best = null, bd = 260;
    for (const p of this.pts) {
      if (p.off) continue;
      const q = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) - (p.c || p.next || p.fund ? 40 : 0);
      if (q < bd) { bd = q; best = p; }
    }
    return best;
  },
  hover(e) {
    const p = this.near(e);
    this.c.style.cursor = p ? 'pointer' : '';
    if (!p) { if (this.on) { this.on = null; this.paint(); } return Tip.hide(); }
    if (this.on !== p.r) { this.on = p.r; if (this.k === 1) this.paint(); }
    const m = M(), end = this.t === m.ticks.length - 1, u = Math.abs(p.g) / 1000, r = p.r;
    const gap = 'Its 8 is ' + (u < 0.05 ? 'just ' : u.toFixed(u < 1 ? 2 : 1) + ' usual ' + (WK ? 'weeks' : 'days') + ' ') + sideTxt(p.g) + ' its 21';
    const what = p.c ? 'Crossed ' + (p.c > 0 ? 'up' : 'down') + ' ' + barTxt(m.ticks[p.ct]) : p.next ? (end ? 'Crosses ' + (p.g < 0 ? 'up' : 'down') + ' at the next close if price holds' : 'Would have crossed next if price had held') : gap;
    Tip.show('<b>' + esc(r.s) + '</b> ' + esc(r.n) + '<br><span>' + what + (what !== gap ? '<br>' + gap : '') + (end && !what.startsWith('Crosses') && r.fp > 0 ? '<br>' + flipSay(r) : '') + '</span>', e.clientX, e.clientY);
  },
  counts() {
    const n = M().ticks.length, up = new Array(n).fill(0), dn = new Array(n).fill(0);
    for (const r of S.rows) if (capOK(r)) for (const q of r.tx) (q[2] > 0 ? up : dn)[q[0]]++;
    if (running()) for (const r of S.rows) if (capOK(r) && crossing(r)) (r.sd < 0 ? up : dn)[n - 1]++;
    return { up, dn };
  },
  line(host) {
    const m = M(), { up, dn } = this.counts(), n = m.ticks.length, top = Math.max(...up, 1), low = Math.max(...dn, 1), hU = 40 * top / Math.max(top, low), hD = 40 * low / Math.max(top, low);
    let mon = null;
    host.innerHTML = '<button class="play" aria-label="Play the last ' + n + ' ' + BAR + 's"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="i-play" d="M4 2.2v11.6L13.6 8z"/><path class="i-stop" d="M3.5 3h3.2v10H3.5zM9.3 3h3.2v10H9.3z"/></svg></button><div class="ticks" style="--hu:' + Math.round(hU) + 'px;--hd:' + Math.round(hD) + 'px">' + m.ticks.map((d, t) => {
      const q = d.slice(0, 7), lab = q !== mon && t < n - 1 && (t || m.ticks[2].slice(0, 7) === q) ? dShort(d).slice(0, 3) : '', soft = t === n - 1 && running();
      mon = q;
      return '<button data-t="' + t + '" class="' + (t === this.t ? 'on' : '') + (soft ? ' soft' : '') + '" aria-label="' + dFull(d) + ', ' + up[t] + ' up, ' + dn[t] + ' down"><i class="u" style="height:' + f1(up[t] / top * hU) + 'px"></i><i class="d" style="height:' + f1(dn[t] / low * hD) + 'px"></i>' + (lab ? '<em>' + lab + '</em>' : '') + '</button>';
    }).join('') + '</div><p class="when" id="when"></p>';
    $('.play', host).onclick = () => (this.timer ? this.stop() : this.play());
    const T = $('.ticks', host);
    T.onclick = (e) => { const b = e.target.closest('button'); if (b) { this.stop(); pick(Number(b.dataset.t)); } };
    T.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); const t = Math.max(0, Math.min(n - 1, S.tick + d)); pick(t); $('[data-t="' + t + '"]', T).focus(); } };
    T.onpointerover = (e) => { const b = e.target.closest('button'); if (b && e.pointerType === 'mouse') { const t = Number(b.dataset.t); Tip.show('<b>' + (WK ? 'Week to ' : '') + dFull(m.ticks[t]) + '</b>' + (b.classList.contains('soft') ? ', still running<br><span>At these prices ' : '<br><span>') + up[t] + ' up, ' + dn[t] + ' down</span>', e.clientX, e.clientY); } };
    T.onpointerleave = () => Tip.hide();
    this.say();
  },
  say() {
    const w = $('#when');
    if (!w) return;
    const { up, dn } = this.counts(), t = S.tick, m = M(), end = t === m.ticks.length - 1, now = end || t === lastTick();
    w.innerHTML = (running() && end ? '<b>This week so far.</b> At ' + pricesAt() + ' ' + up[t] + ' would cross up and ' + dn[t] + ' down. Filled dots crossed last week.' : '<b>' + (WK ? 'Week to ' : '') + dFull(m.ticks[t]) + '.</b> ' + up[t] + ' crossed up, ' + dn[t] + ' down.') + (now ? '' : ' <button class="link" id="back">Back to now</button>');
    if ($('#back')) $('#back').onclick = () => { this.stop(); pick(m.ticks.length - 1); };
    $$('.ticks button').forEach((b) => b.classList.toggle('on', Number(b.dataset.t) === t));
  },
  play() {
    const n = M().ticks.length;
    let t = S.tick >= n - 1 ? 0 : S.tick;
    $('.play').classList.add('on');
    const step = () => { S.tick = t; this.go(t, 340); this.say(); if (++t >= n) { this.stop(); pick(n - 1); } };
    step();
    this.timer = setInterval(step, 380);
  },
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    const b = $('.play');
    if (b) b.classList.remove('on');
  },
};
