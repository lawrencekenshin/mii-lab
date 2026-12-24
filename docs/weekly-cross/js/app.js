'use strict';
function header() {
  const m = M(), at = m.built_utc ? new Date(m.built_utc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  $('#asof').innerHTML = '<span class="cl">Closes of </span><b>' + dFull(m.asof) + '</b>' + (running() ? '<span class="up">, week still running</span>' : '') + headNote(m, at);
  twin();
}
function twin() {
  $('#twin').innerHTML = ['w', 'd'].map((t) => (t === TF ? '<b class="on" aria-current="page">' + capital(NAME[t]) + '</b>' : '<a href="' + twinUrl(t) + esc(location.hash.replace(/&tf=\w/, '')) + '">' + capital(NAME[t]) + '</a>')).join('');
}
function suggest() {
  const box = $('#sugg'), q = S.q.toUpperCase();
  if (!q) { box.hidden = true; return; }
  const v = S.rows.concat(S.market).filter((r) => r.s.startsWith(q) || (r.n || '').toUpperCase().includes(q)).sort((a, b) => (b.s === q) - (a.s === q) || b.s.startsWith(q) - a.s.startsWith(q) || b.mc - a.mc).slice(0, 8);
  box.innerHTML = v.length ? v.map((r) => '<a href="#s=' + esc(r.s) + '"><i class="k ' + (r.sd > 0 ? 'up' : 'dn') + '"></i><b>' + esc(r.s) + '</b><span>' + esc(r.n) + '</span><em>' + (crossing(r) ? 'set to cross ' + (r.sd > 0 ? 'down' : 'up') : sideTxt(r.sd) + ' ' + since(r)) + '</em></a>').join('') : '<p>No name matches.</p>';
  box.hidden = false;
}
const VIEWS = Object.assign({ crosses: renderCrosses, table: renderTable }, MORE);
function setView(v) {
  Map1.stop();
  Tip.hide();
  S.view = v;
  $$('#tabs a').forEach((a) => { const on = a.dataset.v === v; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  return VIEWS[v]();
}
function route() {
  const h = location.hash.slice(1);
  $('#sugg').hidden = true;
  twin();
  if (h.startsWith('s=')) {
    const p = new URLSearchParams(h);
    if (!$('#view').innerHTML) setView(S.view);
    S.more.past = false;
    openName(p.get('s').toUpperCase(), ['w', 'd'].includes(p.get('tf')) ? p.get('tf') : null);
    return;
  }
  if (S.sym) closeName();
  const v = VIEWS[h] ? h : 'crosses';
  if (v !== S.view || !$('#view').innerHTML) { setView(v); scrollTo(0, 0); }
}
function load(b) {
  S.board = b;
  S.rows = b.rows;
  S.market = b.market;
  S.by = {};
  b.rows.concat(b.market).forEach((r) => { S.by[r.s] = r; });
  S.cache = {}; S.tick = null;
  onLoad();
}
async function redraw() {
  const y = scrollY;
  header();
  await VIEWS[S.view]();
  scrollTo(0, y);
}
async function refresh() {
  try {
    if ((await getStamp()) !== S.board.stamp) {
      load(await getBoard());
      await redraw();
      if (S.sym) openName(S.sym, S.tf);
    }
    await live();
  } catch (e) {  }
}
async function init() {
  try { load(await getBoard()); } catch (e) { $('#asof').textContent = ''; $('#view').innerHTML = '<p class="late">' + LOST + '</p>'; return; }
  header();
  $$('#cap button').forEach((b) => { b.onclick = () => { S.cap = b.dataset.v; S.more = {}; $$('#cap button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); setView(S.view); }; });
  const q = $('#q');
  let qt;
  q.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { S.q = q.value.trim(); suggest(); if (S.view === 'table') renderTable(); else if (S.view === 'crosses') { drawLists(); Map1.paint(); } }, 120); };
  q.onkeydown = (e) => {
    if (e.key === 'Enter') { const a = $('#sugg a'), t = q.value.trim().toUpperCase(); if (S.by[t]) location.hash = 's=' + t; else if (a) location.hash = a.getAttribute('href').slice(1); }
    if (e.key === 'Escape') { q.value = ''; q.dispatchEvent(new Event('input')); q.blur(); }
  };
  q.onfocus = () => { if (S.q) suggest(); };
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search')) $('#sugg').hidden = true;
    if (S.view === 'crosses') onCrossesClick(e);
    if (e.target.closest('a[href],button,input,select,label')) return;
    const t = e.target.closest('[data-s]');
    if (t) location.hash = 's=' + t.dataset.s;
  });
  $('#view').addEventListener('change', (e) => { if (e.target.id === 'agree') { S.agree = e.target.checked; drawLists(); } });
  let said = null;
  document.addEventListener('pointerover', (e) => {
    const t = e.pointerType === 'mouse' && e.target.closest && e.target.closest('[data-say]');
    if (t) { said = t; Tip.show(esc(t.dataset.say).split(', ').join('<br>'), e.clientX, e.clientY); } else if (said) { said = null; Tip.hide(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.sym) closeName();
    if (e.key === 'Enter' && e.target.matches('.card')) location.hash = 's=' + e.target.dataset.s;
    if (e.key === '/' && !e.target.closest('input,select')) { e.preventDefault(); q.focus(); }
  });
  $('#scrim').onclick = closeName;
  window.addEventListener('hashchange', route);
  let rt, lw = innerWidth;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (innerWidth === lw) return;
      lw = innerWidth;
      if (S.sym && S.cache[S.sym]) chart(S.cache[S.sym]);
      if (S.view === 'crosses') { Map1.mount($('#map')); Map1.line($('#line')); drawTide(); drawLists(); }
      onFit();
    }, 160);
  });
  await live();
  route();
  setInterval(refresh, EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
}
init();
