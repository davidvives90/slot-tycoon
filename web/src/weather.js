// ===== v6.10: meteorología con previsión, neumáticos por tipo y regla de dos compuestos =====
// Cada carrera de campeonato tiene un parte: seco, lluvia toda la carrera, chaparrón a mitad o pista que se seca.
// Se ve antes de correr («Previsión») para decidir neumático y paradas. Durante la carrera la pista se moja y se
// seca poco a poco (R.wx.wet de 0 a 1) y cada tipo de neumático rinde distinto según lo mojada que esté.

// Tipos de neumático (además de B/M/D/Q, que siguen en TYRE_C de sim.js):
//   I · Rayado (intermedio): un 5 % menos de agarre en seco, aguanta bien la pista húmeda.
//   W · Tacos / lluvia: el peor en seco y se destroza si la pista se seca; el mejor con mucha agua, barro o nieve.
TYRE_C.I = { g: 0.95, life: 7, w: 1.25, n: 'Intermedio' };
TYRE_C.W = { g: 0.90, life: 6, w: 1.45, n: 'Lluvia' };
var TYRE_INFO = {
  B: { icon: '🔴', short: 'Blando', desc: 'Slick blando: el que más agarra en seco, pero se gasta rápido.' },
  M: { icon: '🟡', short: 'Medio', desc: 'Slick medio: equilibrio entre agarre y duración.' },
  D: { icon: '⚪', short: 'Duro', desc: 'Slick duro: agarra menos y casi no se gasta. Para carreras largas.' },
  I: { icon: '🟢', short: 'Intermedio', desc: 'Intermedio: con la pista húmeda o secándose. En seco va un 5 % peor y se gasta más.' },
  W: { icon: '🔵', short: 'Lluvia', desc: 'Lluvia (tacos): para mucha agua, barro o nieve. En seco es lento y se destroza.' },
  Q: { icon: '🟣', short: 'Clasif.', desc: 'Clasificación: máximo agarre durante 1-2 vueltas.' }
};
function isSlick(t) { return t === 'B' || t === 'M' || t === 'D' || t === 'Q'; }
// agarre según lo mojada que esté la pista (0 seco … 1 encharcada)
function wetGripMul(type, wet) {
  if (type === 'W') return 1 + 0.02 * wet;
  if (type === 'I') return 1 - 0.08 * wet;
  return 1 - 0.30 * wet; // slicks
}
// el mejor neumático para una humedad dada (lo que haría un ingeniero)
function bestTyreFor(wet, dryC) { return wet > 0.53 ? 'W' : wet > 0.22 ? 'I' : (dryC || 'M'); }

// ---------- parte meteorológico de cada carrera ----------
// devuelve { start: 0|1, wins: [[desde, hasta]] en fracción de carrera, kind }
function genWeather(c, rainy) {
  if (!rainy) return { start: 0, wins: [], kind: 'dry' };
  var x = Math.random(), laps = c.laps || 8;
  if (laps < 6 || x < 0.4) return { start: 1, wins: [[0, 1.01]], kind: 'wet' };
  if (x < 0.75) { var a = 0.25 + Math.random() * 0.3; return { start: 0, wins: [[a, Math.min(1.01, a + 0.25 + Math.random() * 0.3)]], kind: 'shower' }; }
  return { start: 1, wins: [[0, 0.3 + Math.random() * 0.3]], kind: 'drying' };
}
// texto de la previsión (para la ficha de la carrera y el box)
function wxForecast(wx, laps) {
  if (!wx || !wx.wins || !wx.wins.length) return '☀️ Seco toda la carrera';
  var L = function (f) { return Math.max(1, Math.min(laps, Math.round(f * laps) + (f > 0 ? 1 : 0))); }, w = wx.wins[0];
  if (wx.kind === 'wet' || (w[0] <= 0 && w[1] >= 1)) return '🌧 Lluvia toda la carrera';
  if (w[0] <= 0) return '🌧→☀️ Pista mojada al salir; deja de llover hacia la vuelta ' + L(w[1]) + ' y se va secando';
  return '☀️→🌧 Seco al salir; lluvia de la vuelta ' + L(w[0]) + ' a la ' + L(w[1]) + (w[1] < 1 ? ', luego se seca' : '');
}
function wxFromOpt(opt, laps) {
  if (opt.wx) return JSON.parse(JSON.stringify(opt.wx));
  return opt.rain ? { start: 1, wins: [[0, 1.01]], kind: 'wet' } : { start: 0, wins: [], kind: 'dry' };
}

// ---------- en carrera ----------
function wxInit(opt) {
  if (R.endur) return; // la resistencia tiene su propio tiempo
  var wx = wxFromOpt(opt, R.laps);
  R.wx = { wins: wx.wins, kind: wx.kind, wet: wx.start ? 1 : 0, maxWet: wx.start ? 1 : 0, raining: !!wx.start, tick: 0, warned: {} };
  R.rain = R.wx.raining;
  R.twoComp = !!opt.twoComp;
  R.racers.forEach(function (r) {
    r.wxTyres = true; r.compound = r.compound || 'M'; r.tyreType = r.compound; r.usedC = {}; r.usedC[r.compound] = 1;
    r.dryC = isSlick(r.compound) && r.compound !== 'Q' ? r.compound : 'M'; r.tyreF0 = r.tyreF; r.profGrip = r.st.grip;
    // la IA con lluvia al salir monta neumático de agua
    if (!r.isPlayer && R.wx.wet > 0.5 && isSlick(r.compound)) wxSwapTyre(r, 'W', true);
  });
}
// cambia el neumático montado (en boxes o en la parrilla)
function wxSwapTyre(r, t, quiet) {
  var a = TYRE_C[r.compound] || TYRE_C.M, b = TYRE_C[t]; if (!b) return;
  r.st.grip *= b.g / a.g; r.compound = t; r.tyreType = t; r.tyreF0 = (r.tyreF0 || r.tyreF) * b.w / a.w; r.tyreF = r.tyreF0;
  r.usedC = r.usedC || {}; r.usedC[t] = 1; if (t === 'B' || t === 'M' || t === 'D') r.dryC = t; r.wearAdd = 0; r.tyreLaps = 0; r.tyreUse = 0; r.tyreLife = 1; r.tyreM = 1;
}
function raceProgress() {
  var best = 0; R.racers.forEach(function (r) { best = Math.max(best, r.lap + (r.s || 0) / R.track.lanes[r.lane].len); });
  return R.laps ? best / R.laps : 0;
}
function wxTick(dt) {
  var W = R.wx; if (!W || R.phase !== 'race') return;
  var f = raceProgress(), rain = W.wins.some(function (w) { return f >= w[0] && f < w[1]; });
  // la pista se moja en unos 12 s y se seca en unos 35 s
  W.wet += Math.max(-dt / 35, Math.min(dt / 12, (rain ? 1 : 0) - W.wet));
  W.maxWet = Math.max(W.maxWet, W.wet);
  if (rain && !W.raining) { flash('🌧 ¡Empieza a llover! Rayados o tacos en boxes', true); vibrate(60); if (R.is3d && G3 && !G3.puddles) try { G3.puddles = fxPuddles(G3.scene, R.track); } catch (x) { } }
  if (!rain && W.raining) flash('☀ Deja de llover · la pista se irá secando');
  W.raining = rain; R.rain = rain || W.wet > 0.3;
  // aviso de lluvia una vuelta antes
  W.wins.forEach(function (w, i) { if (w[0] > 0 && !W.warned[i] && f >= w[0] - 1 / Math.max(3, R.laps) && f < w[0]) { W.warned[i] = true; flash('📡 Radio: lluvia en menos de una vuelta', false, 'y'); } });
  if (R.is3d && G3 && G3.asph) { var m = G3.asph; m.roughness = 0.86 - 0.56 * W.wet; m.metalness = 0.15 * W.wet; m.color.setRGB(1 - 0.4 * W.wet, 1 - 0.37 * W.wet, 1 - 0.33 * W.wet); }
  W.tick += dt; if (W.tick < 0.5) return; W.tick = 0;
  R.racers.forEach(function (r) {
    // neumático de lluvia en seco: se destroza
    r.tyreF = r.tyreF0 * (r.compound === 'W' && W.wet < 0.25 ? 2.6 : r.compound === 'I' && W.wet < 0.1 ? 1.7 : 1);
    if (r.isPlayer && !r.aiDrive) return;
    if (r.finished) return;
    // IA: si lleva el neumático equivocado un rato, para a cambiarlo
    var want = bestTyreFor(W.wet, r.dryC), left = R.laps - r.lap;
    var wrong = want !== r.compound && !(isSlick(want) && isSlick(r.compound)); // en seco cualquier slick vale
    if (wrong && left > 1.2) { r.wrongT = (r.wrongT || 0) + 0.5; if (r.wrongT > 5 + (1 - r.skill) * 12 && !r.pitPlan) { r.tyreWant = want; r.pitPlan = true; } } else r.wrongT = 0;
    // IA y regla de dos compuestos: una parada a mitad de carrera para poner otro de seco
    if (R.twoComp && W.maxWet < 0.3 && !r.pitPlan && dryCount(r) < 2 && f > 0.4 + (r.skill % 0.1) && left > 1) { r.tyreWant = r.compound === 'B' ? 'M' : 'B'; r.dryC = r.tyreWant; r.pitPlan = true; }
    // la IA recalcula su forma de conducir si el agarre cambia mucho
    var g = racerGrip(r);
    if (Math.abs(g - r.profGrip) / g > 0.03) { var st2 = Object.create(r.st); st2.grip = g; r.profile = aiProfile(R.track.lanes[r.lane], st2, r.skill); r.profGrip = g; }
  });
}
function wxGrip(r) {
  if (!R.wx) return 1;
  var t = r.compound || 'M', g = isSlick(t) && grooveOn(r) ? 1 - 0.2 * R.wx.wet : wetGripMul(t, R.wx.wet), f = R.track.feat && R.track.feat[r.idx];
  if (f === 'mud' || f === 'slip') g *= t === 'W' ? 1.1 : t === 'I' ? 1.04 : 0.96; // tacos en barro y nieve
  return g;
}
function dryCount(r) { var n = 0; ['B', 'M', 'D'].forEach(function (k) { if (r.usedC && r.usedC[k]) n++; }); return n; }
// al cruzar la meta: penalización si no ha usado dos compuestos de seco (si ha llovido no se aplica)
function twoCompCheck(r) {
  if (!R.twoComp || !R.wx || R.wx.maxWet >= 0.3 || dryCount(r) >= 2) return;
  r.pen = (r.pen || 0) + 20;
  if (r.isPlayer) flash('⚠ No has usado dos compuestos: +20 s', true);
}
// marcador: estado de la pista
function wxHud() {
  if (!R || !R.wx) return '';
  var w = R.wx.wet, p = R.player, inf = TYRE_INFO[p.compound] || {};
  var st = w > 0.66 ? '🌧 Muy mojada' : w > 0.3 ? '🌦 Mojada' : w > 0.08 ? '💧 Secándose' : '☀ Seca';
  var best = bestTyreFor(w, p.dryC), hint = best !== p.compound && R.phase === 'race' ? ' · ideal: ' + TYRE_INFO[best].short : '';
  var two = R.twoComp && R.wx.maxWet < 0.3 && dryCount(p) < 2 ? ' · ⚠ falta 2º compuesto' : '';
  return st + ' · ' + (inf.icon || '') + ' ' + (inf.short || '') + hint + two;
}
// panel de boxes para cambiar neumático (carreras normales)
function tyrePanel() {
  var el = $('tyrePanel'), p = R && R.player; if (!el) return;
  var show = !!(R && R.wx && !R.endur && pitAvailable() && !p.finished && (p.wantPit || p.pitting));
  el.style.display = show ? 'flex' : 'none'; if (!show) return;
  var tw = p.tyreWant || p.compound;
  Array.prototype.forEach.call(el.querySelectorAll('[data-tc]'), function (b) { b.className = b.dataset.tc === tw ? 'on' : ''; });
}
function bindTyrePanel() {
  var el = $('tyrePanel'); if (!el || el._b) return; el._b = true;
  el.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('button'); if (!b || !R || !R.wx) return; e.preventDefault(); e.stopPropagation();
    var p = R.player, t = b.dataset.tc; p.tyreWant = t === p.compound ? null : t; sfx('click'); tyrePanel();
  });
}
