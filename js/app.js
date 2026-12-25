/* CappySimGraph · aplikacja: start, zapis i odczyt .CappySimGraph, autozapis, ostatnie projekty, język, motyw */
'use strict';
(function () {
const { t, $ } = KG;
const APP = KG.app = {};
const Q = new URLSearchParams(location.search.slice(1) + '&' + location.hash.slice(1)); // parametry także po „#” (osadzanie w kursie, adresy blob:)
const AUTO = 'kapisimgraph.autosave', RECENT = 'kapisimgraph.recent';
KG.LOGO = (s = 32) => { const id = "lg" + s + Math.random().toString(36).slice(2, 6); return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset=".55" stop-color="#0369a1"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs><rect x="4" y="4" width="92" height="92" rx="24" fill="url(#${id})"/><path d="M22 24L52 18M22 24L30 52M52 18L76 34M30 52L52 18M76 34L66 58" stroke="#e0f2fe" stroke-width="3.2" stroke-linecap="round"/><circle cx="22" cy="24" r="7" fill="#fde047"/><circle cx="52" cy="18" r="7" fill="#fff"/><circle cx="76" cy="34" r="7" fill="#fff"/><circle cx="30" cy="52" r="7" fill="#fff"/><circle cx="66" cy="58" r="7" fill="#4ade80"/><ellipse cx="58" cy="88" rx="26" ry="4" fill="#000" opacity=".15"/><g transform="translate(44 54) scale(1.1)"><ellipse cx="18" cy="19" rx="16" ry="10" fill="#b98258"/><rect x="6" y="24" width="4.5" height="8" rx="2" fill="#7a4f31"/><rect x="11.5" y="24.5" width="4.5" height="7.5" rx="2" fill="#8a5c3b"/><rect x="21" y="24" width="4.5" height="8" rx="2" fill="#7a4f31"/><rect x="26" y="24.5" width="4.5" height="7.5" rx="2" fill="#8a5c3b"/><ellipse cx="14" cy="15" rx="10" ry="4" fill="#c8946a" opacity=".55"/><ellipse cx="27" cy="13" rx="9" ry="8" fill="#b98258"/><rect x="28" y="8" width="13" height="13" rx="6" fill="#a3714b"/><ellipse cx="23" cy="6" rx="3.2" ry="2.8" fill="#7a4f31"/><ellipse cx="23" cy="6.4" rx="1.7" ry="1.5" fill="#5d3a22"/><circle cx="29" cy="11.5" r="1.9" fill="#2b1a10"/><circle cx="29.6" cy="10.9" r=".6" fill="#fff"/><ellipse cx="38.6" cy="12.6" rx=".9" ry="1.5" fill="#3b2414"/><circle cx="31.5" cy="16.5" r="2" fill="#ff8fa3" opacity=".5"/><path d="M35 17.5 q2 1.8 4 0" stroke="#5a3a24" stroke-width=".8" fill="none"/></g></svg>`; };

APP.setLang = l => { KG.lang = l; KG.prefs.lang = l; KG.savePrefs(); document.documentElement.lang = l; KG.ui._leftMode = null; KG.render(); };
APP.theme = () => { const d = !document.body.classList.contains('dark'); document.body.classList.toggle('dark', d); KG.prefs.dark = d; KG.savePrefs(); };

APP.newProject = (tpl, kind) => {
  KG.player.clear(true);
  let P = tpl ? tpl.make() : kind === 'graph' || !kind ? KG.newProject('graph') : KG.newProject('auto', kind);
  KG.P = KG.normalize(P); APP.handle = null; KG.clearHist(); KG.ed.sel.clear(); KG.ui._trans = null; KG.ui._words = null;
  KG.render(); APP.autosave(); setTimeout(() => { if (KG.P.nodes.length) KG.ed.fit(); else { KG.P.view = { x: 40, y: 30, z: 1 }; KG.ed.applyView(); } }, 30);
};
APP.loadProject = (obj, name) => {
  try { obj = KG.normalize(obj); } catch (e) { KG.ui.toast('⛔ ' + e.message, 'err'); return; }
  KG.player.clear(true); const nf = !obj.view; KG.P = obj; KG.clearHist(); KG.ed.sel.clear(); KG.ui._words = null; KG.render(); if (nf) setTimeout(() => KG.ed.fit(), 30);
  APP.autosave(); APP.addRecent(); if (name) KG.ui.toast('📂 ' + t('Otwarto', 'Opened') + ': ' + name);
};
const serialize = () => JSON.stringify(Object.assign({}, KG.P, { format: KG.FORMAT, version: KG.VERSION, app: 'CappySimGraph 1.0 – CappySoft.pl', modified: new Date().toISOString() }));
APP.serialize = serialize;
APP.save = async (asNew) => {
  const data = serialize(); const name = KG.safeName(KG.P.title) + KG.EXT;
  if (window.showSaveFilePicker) { try { if (!APP.handle || asNew) APP.handle = await showSaveFilePicker({ suggestedName: name, types: [{ description: 'CappySimGraph', accept: { 'application/json': [KG.EXT] } }] }); const w = await APP.handle.createWritable(); await w.write(data); await w.close(); KG.ui.toast('💾 ' + t('Zapisano', 'Saved') + ': ' + APP.handle.name); APP.addRecent(); return; } catch (e) { if (e && e.name === 'AbortError') return; APP.handle = null; } }
  KG.download(name, data, 'application/json'); APP.addRecent(); KG.ui.toast('💾 ' + t('Pobrano plik', 'Downloaded') + ': ' + name);
};
APP.open = async () => {
  if (window.showOpenFilePicker) { try { const [h] = await showOpenFilePicker({ types: [{ description: 'CappySimGraph', accept: { 'application/octet-stream': KG.io.accept.split(',') } }] }); const f = await h.getFile(); if (/\.(?:cappy|kapi)simgraph$/i.test(f.name)) APP.handle = h; await KG.io.openFile(f); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  const i = document.createElement('input'); i.type = 'file'; i.accept = KG.io.accept; i.onchange = () => { if (i.files[0]) KG.io.openFile(i.files[0]); }; i.click();
};
let saveT = 0;
APP.autosave = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(AUTO, serialize()); APP.autoAt = new Date(); } catch (e) { APP.autoAt = null; } KG.ui.status(); }, 700); };
APP.saveView = () => APP.autosave();
APP.hasAutosave = () => { try { return !!localStorage.getItem(AUTO); } catch (e) { return false; } };
APP.savedLabel = () => (APP.autoAt ? `✓ ${t('autozapis', 'autosaved')} ${APP.autoAt.toLocaleTimeString(KG.lang === 'en' ? 'en-GB' : 'pl-PL', { hour: '2-digit', minute: '2-digit' })}` : '');
APP.recent = () => { try { const L = JSON.parse(localStorage.getItem(RECENT)); return Array.isArray(L) ? L.filter(r => r && typeof r.title === 'string' && typeof r.data === 'string') : []; } catch (e) { return []; } };
APP.addRecent = () => { try { const data = serialize(); if (data.length > 2500000) return; const L = APP.recent().filter(r => r.title !== KG.P.title); L.unshift({ title: KG.P.title, at: Date.now(), n: KG.P.nodes.length + (KG.P.mode === 'auto' ? ' ' + t('stanów', 'states') : ' ' + t('wierzch.', 'vertices')), data }); localStorage.setItem(RECENT, JSON.stringify(L.slice(0, 5))); } catch (e) { } };
APP.openRecent = i => { const r = APP.recent()[i]; if (!r) return; let P = null; try { P = JSON.parse(r.data); } catch (e) { /* uszkodzony wpis: komunikat z loadProject */ } APP.loadProject(P); };

APP.init = () => {
  KG.lang = KG.oneOf(Q.get('lang'), ['pl', 'en'], '') || KG.prefs.lang || ((navigator.language || 'pl').startsWith('pl') ? 'pl' : 'en'); document.documentElement.lang = KG.lang;
  if (Q.get('dark') === '1' || (Q.get('dark') !== '0' && KG.prefs.dark)) document.body.classList.add('dark');
  $('#logo').innerHTML = KG.LOGO(30);
  let P = null; try { P = JSON.parse(localStorage.getItem(AUTO)); if (P) P = KG.normalize(P); } catch (e) { P = null; }
  const tp = Q.get('template') && KG.template(Q.get('template')); if (tp) P = KG.normalize(tp.make());
  if (!P) P = KG.normalize(KG.TEMPLATES[0].make());
  KG.P = P; const fit = !P.view || !!tp;
  KG.ed.init(); KG.ui.init(); KG.render(); if (fit) requestAnimationFrame(() => KG.ed.fit());
  if (Q.get('embed') === '1') { document.body.classList.add('embed'); APP.autosave = () => KG.ui.status(); APP.addRecent = () => { }; } // osadzony w kursie: nie nadpisuje własnych projektów ucznia
  if (tp && !KG.isAuto()) { const lab = l => (KG.byLabel(l) || {}).id || ''; if (Q.get('algo') && KG.algo(Q.get('algo'))) KG.P.run = { algo: Q.get('algo'), src: Q.get('src') ? lab(Q.get('src')) : (KG.P.run.src || ''), dst: Q.get('dst') ? lab(Q.get('dst')) : (Q.get('algo') === KG.P.run.algo ? KG.P.run.dst : '') }; else { if (Q.get('src')) KG.P.run.src = lab(Q.get('src')); if (Q.get('dst')) KG.P.run.dst = lab(Q.get('dst')); } }
  if (tp) { const k = KG.isAuto() ? 'sim' : 'algo'; KG.ui.bottom(Q.get('tab') || k); if (Q.get('run') === '1') setTimeout(() => { if (KG.isAuto()) { KG.ui.prepSim(Q.get('word') ?? (KG.P.words[0] ? KG.P.words[0].w : '')); KG.player.play(); } else KG.ui.runAlgo(); }, 300); }
  if (!Q.get('nostart') && !tp && !KG.prefs.seen) KG.ui.start(true);
  KG.prefs.seen = true; KG.savePrefs();
  window.addEventListener('beforeunload', () => { try { localStorage.setItem(AUTO, serialize()); } catch (e) { } });
  KG.app.ready = true;
};
document.addEventListener('DOMContentLoaded', APP.init);
})();
