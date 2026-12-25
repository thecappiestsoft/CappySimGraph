/* CappySimGraph · odtwarzacz klatek (algorytmy grafowe i symulacja automatów): krok w przód i w tył, odtwarzanie, szybkość */
'use strict';
(function () {
const PL = KG.player = { frames: [], i: 0, timer: 0, meta: null };
PL.has = () => PL.frames.length > 0;
PL.frame = () => (PL.has() ? PL.frames[PL.i] : null);
PL.load = (frames, meta = {}) => { PL.pause(); PL.frames = frames || []; PL.meta = meta; PL.i = 0; KG.render(); };
PL.clear = (quiet) => { PL.pause(); PL.frames = []; PL.meta = null; PL.i = 0; if (!quiet) KG.render(); };
PL.goto = i => { if (!PL.has()) return; PL.i = Math.max(0, Math.min(PL.frames.length - 1, i)); KG.render(); };
PL.step = d => { if (!PL.has()) return; if (PL.i + d >= PL.frames.length || PL.i + d < 0) { PL.pause(); return; } PL.goto(PL.i + d); };
PL.speed = () => KG.prefs.speed || 3; // kroków na sekundę
PL.play = () => { if (!PL.has()) return; if (PL.i >= PL.frames.length - 1) PL.i = 0; PL.pause(); PL.playing = true; PL.timer = setInterval(() => { if (PL.i >= PL.frames.length - 1) { PL.pause(); KG.render(); return; } PL.goto(PL.i + 1); }, 1000 / PL.speed()); KG.render(); };
PL.pause = () => { clearInterval(PL.timer); PL.timer = 0; PL.playing = false; };
PL.toggle = () => (PL.playing ? (PL.pause(), KG.render()) : PL.play());
PL.done = () => PL.has() && PL.i === PL.frames.length - 1;
})();
