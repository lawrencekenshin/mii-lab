'use strict';
function header() {
  const m = S.board.meta, el = $('#asof'), at = m.built_utc ? new Date(m.built_utc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const note = headNote(m);
  el.innerHTML = '<span class="cl">Closes of </span><b>' + dFull(m.asof) + '</b>' + (m.wdone ? '' : ', week still running') + (at ? '<span class="up">, updated ' + at + '</span>' : '') + (note ? ' <em>' + note + '</em>' : '');
  $('#sib').href = sibling();
}
function suggest() {
  const box = $('#sugg'), q = S.q.toUpperCase();
  if (!q) { box.hidden = true; return; }
  const v = S.rows.filter((r) => r.s.startsWith(q) || (r.n || '').toUpperCase().includes(q)).sort((a, b) => (b.s === q) - (a.s === q) || b.s.startsWith(q) - a.s.startsWith(q) || b.mc - a.mc).slice(0, 8);
  box.innerHTML = v.length ? v.map((r) => '<a href="#s=' + esc(r.s) + '">' + sbar(parts(r)) + '<b>' + esc(r.s) + '</b><span>' + esc(r.n) + '</span><em>' + (stage(r).replace(/<\/?b>/g, '') || 'monthly ' + r.m + ', weekly ' + r.w) + '</em></a>').join('') : '<p>No name matches.</p>';
  box.hidden = false;
}
const VIEWS = Object.assign({ hunt: renderHunt, table: renderTable }, MORE);
function setView(v) {
  Zone.stop();
  Tip.hide();
  S.view = v;
  $$('#tabs a').forEach((a) => { const on = a.dataset.v === v; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  VIEWS[v]();
}
function route() {
  const h = location.hash.slice(1);
  $('#sugg').hidden = true;
  if (h.startsWith('s=')) {
    const p = new URLSearchParams(h);
    if (!$('#view').innerHTML) setView(S.view);
    openName(p.get('s').toUpperCase(), ['D', 'W', 'M', 'Q'].includes(p.get('tf')) ? p.get('tf') : null);
    return;
  }
  if (S.sym) closeName();
  const v = VIEWS[h] ? h : 'hunt';
  if (v !== S.view || !$('#view').innerHTML) { setView(v); scrollTo(0, 0); }
}
function load(b) {
  S.board = b;
  S.rows = b.rows;
  S.by = {};
  S.rows.forEach((r) => { S.by[r.s] = r; });
  onLoad();
  S.cache = {};
  S.week = null;
  header();
}
async function refresh() {
  try {
    if (await getStamp() === stampOf(S.board)) return;
    load(await getBoard());
    if (S.sym) openName(S.sym);
    const y = scrollY;
    await VIEWS[S.view]();
    scrollTo(0, y);
  } catch (e) {  }
}
async function init() {
  try { load(await getBoard()); } catch (e) { $('#asof').textContent = ''; $('#view').innerHTML = '<p class="late">' + LOST + '</p>'; return; }
  $$('#cap button').forEach((b) => { b.onclick = () => { S.cap = b.dataset.v; $$('#cap button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); setView(S.view); }; });
  const q = $('#q');
  let qt;
  q.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { S.q = q.value.trim(); suggest(); if (S.view === 'table') renderTable(); else if (S.view === 'hunt') Zone.draw(S.week, true); else onFind(); }, 110); };
  q.onkeydown = (e) => {
    if (e.key === 'Enter') { const a = $('#sugg a'); if (S.by[q.value.trim().toUpperCase()]) location.hash = 's=' + q.value.trim().toUpperCase(); else if (a) location.hash = a.getAttribute('href').slice(1); }
    if (e.key === 'Escape') { q.value = ''; S.q = ''; q.dispatchEvent(new Event('input')); q.blur(); }
  };
  q.onfocus = () => { if (S.q) suggest(); };
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search')) $('#sugg').hidden = true;
    if (e.target.closest('a[href]')) return;
    const t = e.target.closest('[data-s]');
    if (t) location.hash = 's=' + t.dataset.s;
  });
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
      if (S.view === 'hunt') { ranks($('#ranks')); Zone.mount($('#z-plot')); tide($('#tide')); paintMinis(); }
      onFit();
    }, 160);
  });
  route();
  setInterval(refresh, 4 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
}
init();
