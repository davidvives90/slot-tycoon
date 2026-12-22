// ===== v6.14: disciplinas — tramos de rally sobre tierra y dragster =====
// Los tramos y las rectas de dragster no se mezclan con los circuitos (TRACKS): van en SPECIAL_TRACKS
// para que no salgan en el reto del día, el evento semanal ni las carreras online.
//
// · Tramo de rally: un recorrido largo de tierra con salida y meta en puntos distintos (unos 50-60 s).
//   Los rivales corren el mismo tramo a la vez pero no se ven (como en un rally de verdad, cada uno con su crono);
//   cada ~10 s hay un parcial que te dice en qué puesto vas y a cuánto del mejor.
// · Dragster: recta de aceleración con árbol de luces (ámbar, ámbar, ámbar… ¡verde!). Cuenta el tiempo de
//   reacción; si sales antes, luz roja. Si aprietas a fondo parado, las ruedas patinan.

// curva en S simétrica: entra, contracurva larga y sale con el mismo rumbo
function W(a, r) { return [['T', a, r], ['T', -2 * a, r], ['T', a, r]]; }
function cat() { var out = []; for (var i = 0; i < arguments.length; i++) { var x = arguments[i]; if (typeof x[0] === 'string') out.push(x); else x.forEach(function (s) { out.push(s); }); } return out; }
var RS = 0.95, RL = 1.25; // radios largos de tramo

// Un tramo es una «serpiente»: filas de curvas enlazadas por horquillas, y por fuera un enlace (sin cronometrar)
// que vuelve a la salida. rows: filas de ['w', grados, radio] (curva en S) y ['s', largo]; turns: horquillas
// ['r', radio] redonda o ['q', radio, recta] cuadrada. Todas las filas miden lo mismo de ancho (se rellenan con recta).
function stageSegs(rows, turns, width) {
  var segs = [];
  rows.forEach(function (row, i) {
    var ext = 0, toks = [];
    row.forEach(function (t, j) { if (t[0] === 'w') { ext += 4 * t[2] * Math.sin(t[1] * Math.PI / 180); var wv = W(t[1], t[2]); if ((i * 3 + j) % 5 === 3) wv = wv.map(function (sg) { return sg.concat([{ mud: true }]); }); toks.push(wv); } /* v6.21: barro en algunas curvas */ else { ext += t[1]; toks.push([['S', t[1]]]); } });
    toks.splice(Math.ceil(toks.length / 2), 0, [['S', Math.max(0.05, width - ext)]]); // el relleno va entre dos curvas, nunca dentro de una
    toks.forEach(function (tk) { segs = segs.concat(tk); });
    if (i < rows.length - 1) {
      var tu = turns[i % turns.length], sg = i % 2 === 0 ? 1 : -1;
      if (tu[0] === 'r') segs.push(['T', 180 * sg, tu[1]]);
      else segs.push(['T', 90 * sg, tu[1]], ['S', tu[2]], ['T', 90 * sg, tu[1]]);
    }
  });
  var maxR = Math.max.apply(null, turns.map(function (t) { return t[0] === 'r' ? t[1] : t[1]; }));
  // enlace (sin cronometrar): bajada por la derecha, vuelta por abajo y subida a la salida
  segs.push(['S', maxR + 0.55, { link: true }], ['T', -90, R3], ['S', null], ['T', -90, R3], ['S', null], ['T', -90, R3], ['S', 0.7], ['T', -90, R3]);
  return segs;
}
// recta de dragster: salida, meta y zona de frenada; la vuelta a la parrilla va bajo tierra (no se ve)
function dragSegs(d) {
  var out = [], k = Math.ceil(d / 16), i; // las rectas se trocean (cada pieza como mucho 16 m)
  for (i = 0; i < k; i++) out.push(['S', d / k]);
  out.push(['S', 3.0], ['T', 180, R3, { under: true }]);
  for (i = 0; i < k; i++) out.push(['S', (d + 4.2) / k, { under: true }]);
  out.push(['T', 180, R3, { under: true }], ['S', 1.2]); // 1,2 m de pista visible detrás de la línea: ahí espera el coche
  return out;
}
var SPECIAL_TRACKS = [
  // ---- tramos de rally (tierra) ----
  { id: 'st_pinar', name: 'Tramo del Pinar', stage: true, dirt: true, km: 8.4,
    segs: stageSegs([[['w', 30, RL], ['w', 40, RS], ['w', 30, RL]], [['w', 45, R3], ['w', 30, RL], ['w', 38, RS]], [['w', 30, RL], ['w', 50, R3], ['w', 30, RL]], [['w', 38, RS], ['w', 30, RL], ['w', 45, R3]], [['w', 30, RL], ['w', 38, RS], ['w', 30, RL]]],
      [['r', 0.9], ['q', R2, 0.8]], 6.4) },
  { id: 'st_cortal', name: 'Tramo El Cortal', stage: true, dirt: true, km: 9.1,
    segs: stageSegs([[['w', 38, RS], ['s', 0.6], ['w', 30, RL], ['w', 50, R3]], [['w', 30, RL], ['w', 55, R2], ['w', 38, RS]], [['w', 50, R3], ['w', 30, RL], ['s', 0.5], ['w', 38, RS]], [['w', 38, RS], ['w', 30, RL], ['w', 55, R2]], [['w', 30, RL], ['w', 50, R3], ['w', 30, RL]]],
      [['q', R2, 0.8], ['r', 0.85], ['q', R1, 1.0]], 6.6) },
  { id: 'st_sierra', name: 'Tramo de la Sierra', stage: true, dirt: true, km: 10.2,
    segs: stageSegs([[['w', 30, RL], ['w', 30, RL], ['w', 40, RS]], [['w', 55, R2], ['w', 50, R3], ['w', 30, RL]], [['w', 38, RS], ['w', 30, RL], ['w', 38, RS]], [['w', 30, RL], ['w', 55, R2], ['w', 50, R3]], [['w', 40, RS], ['w', 50, R3], ['w', 55, R2]]],
      [['r', 0.95], ['q', R1, 1.0], ['r', 0.85]], 6.6) },
  { id: 'st_rambla', name: 'Tramo La Rambla', stage: true, dirt: true, km: 7.6,
    segs: stageSegs([[['w', 30, RL], ['s', 0.8], ['w', 30, RL]], [['w', 40, RS], ['w', 50, R3], ['w', 40, RS]], [['w', 30, RL], ['w', 30, RL], ['w', 30, RL]], [['w', 55, R2], ['w', 38, RS], ['w', 55, R2]], [['w', 30, RL], ['s', 0.6], ['w', 40, RS]]],
      [['r', 1.0], ['r', 0.85]], 6.8) },
  { id: 'st_volcan', name: 'Tramo del Volcán', stage: true, dirt: true, km: 9.8,
    segs: stageSegs([[['w', 50, R3], ['w', 30, RL], ['w', 55, R2]], [['w', 38, RS], ['w', 38, RS], ['w', 30, RL]], [['w', 55, R2], ['w', 50, R3], ['w', 30, RL]], [['w', 30, RL], ['w', 38, RS], ['w', 50, R3]], [['w', 55, R2], ['w', 30, RL], ['w', 38, RS]]],
      [['q', R1, 1.0], ['r', 0.9], ['q', R2, 0.8]], 6.6) },
  // ---- dragster: recta de salida, meta al final y vuelta por detrás para volver a la parrilla ----
  { id: 'dr_cuarto', name: '1/4 de milla', drag: true, dist: 8.0, segs: dragSegs(8.0) },
  { id: 'dr_media', name: 'Media milla', drag: true, dist: 16.0, segs: dragSegs(16.0) },
  { id: 'dr_milla', name: 'Milla entera', drag: true, dist: 32.0, segs: dragSegs(32.0) },
  { id: 'dr_2millas', name: '2 millas bestial', drag: true, dist: 64.0, segs: dragSegs(64.0) }
];
function discOf(def) { return !def ? 'circuito' : def.stage ? 'rally' : def.drag ? 'drag' : 'circuito'; }
var DISC_NAMES = { circuito: 'Circuito', rally: 'Rally', drag: 'Dragster' };

// ---- campeonatos de rally y dragster ----
CHAMPS.push(
  { id: 'rt_novel', name: 'Rally de Tierra Novel', cls: 'RAL', req: null, fee: 300, cup: 'stage', tracks: ['st_rambla', 'st_pinar', 'st_cortal'], laps: 1, lvl: 0.35, skill: 0.9, prize: 900, bonus: 2600 },
  { id: 'rt_nacional', name: 'Nacional de Tramos', cls: 'RAL', req: 'rt_novel', fee: 900, cup: 'stage', tracks: ['st_pinar', 'st_sierra', 'st_volcan', 'st_cortal', 'st_rambla'], laps: 1, lvl: 0.7, skill: 0.94, prize: 1600, bonus: 6500 },
  { id: 'rt_raid', name: 'Raid por Tramos', cls: 'RAID', req: 'rt_novel', fee: 1400, cup: 'stage', tracks: ['st_volcan', 'st_sierra', 'st_cortal', 'st_pinar'], laps: 1, lvl: 0.8, skill: 0.95, prize: 2100, bonus: 8000 },
  { id: 'dg_calle', name: 'Drag de Calle', cls: 'TUR', req: null, fee: 200, cup: 'drag', tracks: ['dr_cuarto', 'dr_media', 'dr_cuarto', 'dr_media'], laps: 1, lvl: 0.3, skill: 0.9, prize: 700, bonus: 1800 },
  { id: 'dg_gt', name: 'Drag GT', cls: 'GT', req: 'dg_calle', fee: 1500, cup: 'drag', tracks: ['dr_cuarto', 'dr_media', 'dr_milla', 'dr_cuarto', 'dr_media'], laps: 1, lvl: 0.75, skill: 0.95, prize: 2600, bonus: 9000 },
  { id: 'dg_junior', name: 'Dragster Júnior', cls: 'DRAG', req: 'dg_calle', fee: 2500, cup: 'drag', tracks: ['dr_cuarto', 'dr_media', 'dr_cuarto', 'dr_milla'], laps: 1, lvl: 0.6, skill: 0.93, prize: 3000, bonus: 9000 },
  { id: 'dg_top', name: 'Top Fuel Scalextric', cls: 'DRAG', req: 'dg_junior', fee: 6000, cup: 'drag', tracks: ['dr_cuarto', 'dr_milla', 'dr_media', 'dr_2millas', 'dr_cuarto'], laps: 1, lvl: 0.9, skill: 0.97, prize: 5200, bonus: 20000 }
);
function champDisc(c) { if (!c || !c.tracks || !c.tracks.length) return 'circuito'; return discOf(trackDef(c.tracks[0])); }

// ---------- en carrera ----------
function discInit(opt) {
  var tr = R.track;
  R.disc = tr.stage ? 'rally' : tr.drag ? 'drag' : '';
  if (!R.disc) return;
  R.finIdx = tr.finIdx;
  if (R.mode === 'race' || R.mode === 'quali' || R.mode === 'online') R.laps = 1;
  R.racers.forEach(function (r) { r.raceLaps = 1; r.lap = 0; r.s = 0; r.idx = 0; });
  if (R.disc === 'rally') {
    // todos corren a la vez el mismo carril; los rivales no se ven (crono contra crono)
    var lane = R.player.lane;
    R.racers.forEach(function (r) {
      if (r.isPlayer) return;
      r.hidden = true;
      if (r.lane !== lane) { r.lane = lane; if (r.profiles) r.profile = r.profiles[lane]; }
    });
    // parciales cada ~10 s según el ritmo ideal del jugador
    var L = tr.lanes[lane], t = 0, next = 10, sp = [];
    for (var q = 0; q < tr.finIdx; q++) { t += (L.s[q + 1] - L.s[q]) / Math.max(0.2, R.prof[q]); if (t >= next && q < tr.finIdx - 40) { sp.push(q); next += 10; } }
    R.splits = sp; R.splitBest = sp.map(function () { return 0; });
    R.racers.forEach(function (r) { r.splitT = []; r.splitK = 0; });
  }
  if (R.disc === 'drag' && R.mode === 'race' && R.racers.length >= 3) dragBracketInit(); // v6.21: eliminatorias
  if (R.disc === 'drag') {
    R.goDelay = 0.4; // árbol «pro»: verde 0,4 s después del último ámbar
    R.racers.forEach(function (r) { if (!r.isPlayer && !r.remote) r.launch = Math.min(0.92, 0.6 + (r.skill - 0.85) * 1.3 + (Math.random() - 0.5) * 0.08); });
  }
}
// cada paso de física de cada coche (stepAll)
function discStep(r, silent) {
  if (r.finished || r.off) return;
  if (R.disc === 'rally' && R.splits && r.splitK < R.splits.length && r.idx >= R.splits[r.splitK] && r.idx < R.finIdx) {
    var k = r.splitK++, t = R.t;
    r.splitT[k] = t;
    if (r.isPlayer && !silent && R.mode !== 'practice') {
      var ahead = R.racers.filter(function (o) { return o !== r && o.splitT && o.splitT[k] != null; });
      var best = ahead.length ? Math.min.apply(null, ahead.map(function (o) { return o.splitT[k]; })) : 0;
      var pos = ahead.length + 1;
      flash('⏱ Parcial ' + (k + 1) + ' · ' + pos + 'º' + (best ? ' · +' + (t - best).toFixed(2) : ' · el más rápido'), false, pos === 1 ? 'p' : pos <= 3 ? 'g' : 'y');
      sfx('lap');
    } else if (r.isPlayer && !silent) flash('⏱ Parcial ' + (k + 1) + ' · ' + fmtT(t - r.lapStart), false, 'y');
  }
  if (r.idx >= R.finIdx && r.idx < R.finIdx + 60) discFinish(r, silent);
}
function discFinish(r, silent) {
  var t = R.t - (r.lapStart || 0);
  // cierra el último sector (no se cruza la línea de salida)
  if (r.sec === 2 && r.secStart) { var s3 = R.t - r.secStart; if (!r.secBest[2] || s3 < r.secBest[2]) r.secBest[2] = s3; if (!R.sessSec[2] || s3 < R.sessSec[2]) R.sessSec[2] = s3; r.secLast[2] = s3; }
  r.sec = 0; r.secStart = R.t;
  if (R.mode === 'practice' || R.mode === 'tutorial') {
    if (!r.isPlayer) return;
    // entrenamiento: tiempo del tramo / de la pasada y vuelta a la salida
    r.lap++; r.lastLap = t; var wasBest = !r.bestLap || t < r.bestLap; if (wasBest) r.bestLap = t;
    r.lapCol = wasBest ? 'p' : 'y';
    if (!silent) {
      onPlayerLap(t);
      if (R.disc === 'rally') flash('🏁 Tramo ' + fmtT(t) + (wasBest ? ' · tu mejor' : ''), false, wasBest ? 'p' : 'y');
      if (R.disc === 'drag') flash('🏁 ET ' + t.toFixed(3) + ' s · ' + kmhOf(r.v, r.car.cls) + ' km/h' + (r.rt != null ? ' · reacción ' + r.rt.toFixed(3) : ''), false, wasBest ? 'p' : 'y');
    }
    R.ghostStart = R.disc === 'drag' ? 0 : R.t; // el fantasma sale contigo en la siguiente pasada
    r.s = 0; r.idx = 0; r.v = 0; r.slide = 0; r.slideW = 0; r.lapStart = R.t; r.splitK = 0; r.rt = null; r.spinWarned = false;
    if (R.disc === 'drag') { R.phase = 'lights'; R.lightT = 0; R.jumped = false; R.goAt = 0; $('hudLights').className = 'lights on'; }
    return;
  }
  r.finished = true; r.lap = 1; r.finishTime = R.t + (r.pen || 0); r.lastLap = t; r.bestLap = t;
  r.trapEnd = kmhOf(r.v, r.car.cls); r.trapBest = Math.max(r.trapBest || 0, r.trapEnd);
  if (!R.sessLap || t < R.sessLap) R.sessLap = t;
  if (r.isPlayer) {
    R.done = true;
    if (!silent) { if (R.mode !== 'quali') onPlayerLap(t); sfx('lap'); }
  }
}
// dragster: si aprietas a fondo con el coche parado, las ruedas patinan y no empuja
function dragLaunch(r, thr) {
  if (!R || R.disc !== 'drag' || r.finished) return 1;
  var st = r.st, slow = r.v < st.vmax * 0.42;
  if (!slow) { r.spin = false; return 1; }
  var lim = 0.7 + 0.12 * Math.min(1, (racerGrip(r) / st.grip - 0.9) * 2); // con más agarre se puede apretar más
  r.spin = thr > lim + 0.04;
  if (r.spin && r.isPlayer && !r.spinWarned && R.mode !== 'tutorial') { r.spinWarned = true; flash('💨 ¡Patina! Aprieta un poco menos al salir', true); }
  return r.spin ? 0.42 : 1 - Math.max(0, lim - thr) * 0.6;
}
// el árbol de luces del dragster: ámbar · ámbar · ámbar · ámbar · ámbar → verde
function discLight(i, n) {
  if (R.disc !== 'drag') return i < n ? 'on' : '';
  var t = R.lightT; // 0-1,5 s: todo en rojo (en posición) · luego se encienden los ámbar de uno en uno · y verde
  if (t < 1.5) return 'on';
  return i < Math.floor((t - 1.5) / 0.4) + 1 ? 'amb' : 'on';
}
function discNotes(p) {
  if (!R || !R.disc) return [];
  var out = [];
  if (R.disc === 'drag') out.push('🏁 ET ' + Math.max(0, (p.lastLap || 0) - (p.rt || 0)).toFixed(3) + ' s · ' + (p.trapEnd || 0) + ' km/h en meta' + (p.rt != null ? ' · reacción ' + p.rt.toFixed(3) + ' s' : '') + (R.jumped ? ' · 🔴 luz roja' : ''));
  if (R.disc === 'rally') out.push('🏔 Tramo: ' + fmtT(p.lastLap || 0) + ' · ' + (p.offs || 0) + ' salidas');
  if (R.bracket) R.bracket.log.forEach(function (x) { out.push('🚦 ' + x); });
  return out;
}
// la clasificación de los tramos y del dragster se ve en el campeonato: no hay parrilla que elegir
function discQuali(c) {
  var cur = S.current, n = cur.rivals.length + 1, tr = trackDef(c.tracks[cur.race]);
  var lanes = [];
  for (var i = 0; i < n; i++) lanes.push(tr && tr.drag ? i % 4 : 1);
  cur.quali = { times: lanes.map(function () { return 0; }), order: lanes.map(function (x, i) { return i; }), lanes: lanes, picking: false };
  save();
}

// v6.15: ¿este coche tiene reglaje de alerones? ('ok', 'lock' por nivel o '')
// 'both' = delantero y trasero · 'rear' = solo trasero (rally y raid, desde nivel 5) · '' = nada (no se enseña)
function wingsFor(car) {
  var lvl = (pilot() || {}).lvl || 1;
  if (car.cls === 'RAL' || car.cls === 'RAID') return lvl >= 5 ? 'rear' : '';
  if (['GT', 'PRO', 'F', 'DRAG'].indexOf(car.cls) < 0) return '';
  return lvl >= 3 ? 'both' : '';
}

// ---------- v6.17: Fórmula, prototipos y GT en circuitos más grandes ----------
// La Fórmula da vueltas de unos 30 s (antes ~20) y se corren menos vueltas; prototipos y GT, algo más grandes.
var BIG_LAP = { F: 1.55, PRO: 1.25, GT: 1.15 };
CHAMPS.forEach(function (c) {
  var cls = c.cls || (c.model != null && CARS[c.model] ? CARS[c.model].cls : null), k = BIG_LAP[cls];
  if (!k || c.timed || c.custom || champDisc(c) !== 'circuito') return;
  c.tracks = c.tracks.map(function (t) { var p = String(t).split('@'), sc = (p[1] ? +p[1] : 1) * k; return p[0] + '@' + sc.toFixed(2); });
  if (c.laps && c.laps < 900) c.laps = Math.max(3, Math.round(c.laps / (cls === 'F' ? k * 1.6 : k)));
});


// ---------- v6.19: rivales que aprietan, límites de potencia y siguiente reto ----------
// Límite de potencia de cada campeonato (CV por tonelada). Monomarca: el coche de serie +15 %.
// Por categoría: el más potente de serie de la clase +10 %. Las mejoras de motor por encima se cortan (limitador).
var PW_CAP = {};
function champPwCap(c) {
  if (!c) return 0;
  if (c.pwCap) return c.pwCap;
  if (PW_CAP[c.id]) return PW_CAP[c.id];
  var pool = CARS.filter(function (k) { return eligible(c, k); });
  if (!pool.length) return 0;
  var mx = Math.max.apply(null, pool.map(function (k) { return k.cv / k.kg * 1000; }));
  return (PW_CAP[c.id] = Math.round(mx * (c.model != null ? 1.15 : 1.1)));
}
function capCv(c, car) { var cap = champPwCap(c); return cap ? Math.round(cap * car.kg / 1000) : 0; }

// v6.22: el nivel de los rivales lo pone el campeonato, no tu coche (en la 6.19 se copiaba el ritmo de tu coche y mejorarlo no servía).
// Se parte de un coche de referencia de la categoría con la preparación que pide el campeonato:
//   · tu coche: si va mejor o peor que esa referencia, se nota (la mitad de la diferencia, para que siga habiendo pelea)
//   · tu pilotaje: se aprende de tus carreras (tu mejor vuelta frente a la ideal de TU coche), así aprietan si vas muy rápido
//   · la dificultad del campeonato, la temporada y las revanchas
function champGap(c) {
  var sea = Math.min(4, (S.season || 1) - 1), won = S.results && S.results[c.id] === 1;
  return 0.03 - 0.052 * (c.lvl || 0.5) - 0.004 * sea - (won ? 0.01 : 0) - (c.skill > 0.95 ? 0.005 : 0);
}
function paceSim(car, up, tr, lane, skill, setup, c, cap) {
  return simLapTime(car, up, tr, lane, skill, 2, function () { return 0.5; }, setup, c.noMag, { pwCap: cap, fin: tr.stage ? tr.finIdx : 0 });
}
// coche de referencia: el mediano de los que pueden correr, con más o menos preparación según el campeonato
function champRef(c) {
  var pool = CARS.filter(function (k) { return eligible(c, k); }).sort(function (a, b) { return a.cv / a.kg - b.cv / b.kg; });
  var car = pool[pool.length >> 1]; if (!car) return null;
  return { car: car, up: rivalUpgrades(car, Math.min(1, 0.15 + 0.75 * (c.lvl || 0.5))) };
}
function pilotKey(tr) { return tr.dirt ? 'r' : 'c'; }
function pilotK(tr) { var k = pilotKey(tr); return ((S.pilotK && S.pilotK[k]) || 1) + ((S.pilotAdj && S.pilotAdj[k]) || 0); }
// tras cada carrera en seco: ¿a qué ritmo pilotas respecto a la vuelta ideal de tu coche?
function pilotLearn(cur, c, pos) {
  var tr = R.track, best = R.player.bestLap; if (!best || !c || tr.drag || c.club || R.endur || (R.wx && R.wx.wet > 0.05)) return;
  if (R.wx && R.wx.wins && R.wx.wins.length) return;
  var ideal = cur.aiq && cur.aiq.pT; if (!ideal) return;
  var k = Math.max(0.82, Math.min(1.1, best / ideal)), key = pilotKey(tr);
  S.pilotK = S.pilotK || {}; var old = S.pilotK[key];
  S.pilotK[key] = Math.round((old ? old * 0.6 + k * 0.4 : 0.5 + k * 0.5) * 1000) / 1000;
  // y según el resultado: si ganas de paliza aprietan un poco; si acabas último con un coche al nivel, aflojan (como mucho un 2,5 %)
  var P = R.player, o = pos.filter(function (r) { return r !== P && r.finished; })[0]; if (!P.finished || !P.finishTime) return;
  S.pilotAdj = S.pilotAdj || {}; var a = S.pilotAdj[key] || 0, m = o ? o.finishTime / P.finishTime - 1 : 0.03;
  if (pos[0] === P && m > 0.012) a -= Math.min(0.012, (m - 0.012) * 0.6);
  else if (pos[pos.length - 1] === P && (cur.aiq.adv || 0) > -0.03) a += 0.006;
  S.pilotAdj[key] = Math.round(Math.max(-0.025, Math.min(0.025, a)) * 1000) / 1000;
}
function aiPace(cur, c, tid) {
  var key = ['v22', cur.race, tid, JSON.stringify(carRec(cur.car) ? carRec(cur.car).up : {}), JSON.stringify(setupFor(cur.car, tid))].join('|');
  if (cur.aiq && cur.aiq.key === key) return cur.aiq.q;
  var q = cur.rivals.map(function () { return 1; }), tr = getTrack(tid), out = { key: key, q: q };
  if (tr.drag) { cur.aiq = out; return q; } // dragster: se decide en la pista, uno contra uno
  try {
    var lane = c.digital ? 0 : 1, cap = champPwCap(c), ref = champRef(c);
    var pT = paceSim(CARS[cur.car], carRec(cur.car).up, tr, lane, 0.985, setupFor(cur.car, tid), c, cap);
    var refT = paceSim(ref.car, ref.up, tr, lane, 0.985, null, c, cap);
    var nat = cur.rivals.map(function (r) { return paceSim(CARS[r.car], r.up, tr, lane, r.skill, null, c, cap); });
    var adv = refT / pT - 1;                                       // + = tu coche es mejor que lo que pide el campeonato
    var eff = Math.max(-0.08, Math.min(0.02, adv * 0.5));
    var best = Math.min.apply(null, nat), target = pT * pilotK(tr) * (1 + eff + champGap(c));
    q = nat.map(function (t) { var tt = target * (1 + Math.min(0.03, t / best - 1) * 0.7); return Math.max(0.8, Math.min(1.3, t / tt)); });
    out = { key: key, q: q, pT: pT, adv: adv, rt: nat.map(function (t, k) { return t / q[k]; }) };
  } catch (e) { console.warn('aiPace', e); }
  cur.aiq = out; save();
  return q;
}

// La portada propone el siguiente campeonato por calidad y premio (no el primero del calendario)
function bestNextChamp() {
  var mineCls = {}, money = S.money || 0;
  Object.keys(S.owned).forEach(function (id) { if (S.owned[id] && !S.owned[id].rented) mineCls[id] = 1; });
  var canRun = function (c) {
    if (Object.keys(mineCls).some(function (id) { return eligible(c, CARS[id]); })) return 'own';
    var cheap = CARS.filter(function (k) { return eligible(c, k); }).sort(function (a, b) { return a.price - b.price; })[0];
    return cheap && cheap.price + (c.fee || 0) <= money ? 'buy' : '';
  };
  var list = CHAMPS.filter(function (c) { return !c.hidden && !c.club && !c.custom && champUnlocked(c) && (c.fee || 0) <= money; })
    .map(function (c) { return { c: c, how: canRun(c), won: S.results[c.id] === 1, val: (c.prize || 0) * (c.tracks ? c.tracks.length : 1) + (c.bonus || 0) }; })
    .filter(function (x) { return x.how; });
  if (!list.length) return null;
  list.sort(function (a, b) { return (a.won - b.won) || (b.val - a.val); });
  return list[0];
}


// ---------- v6.21: eliminatorias de dragster (semifinal y final, uno contra uno) ----------
function dragScore(r) { return r.st.vmax * Math.sqrt(r.st.kAcc) * (r.skill || 0.9); }
function dragBracketInit() {
  var riv = R.racers.filter(function (r) { return !r.isPlayer; }).sort(function (a, b) { return dragScore(a) - dragScore(b); });
  var opp = riv[0];
  R.bracket = { round: 'semi', opp: opp, semiB: riv.slice(1, 3), extra: riv.slice(3), log: [] };
  R.racers.forEach(function (r) { if (!r.isPlayer && r !== opp) { r.parked = true; r.hidden = true; } });
}
function dragNextRun(nu, old) {
  var P = R.player;
  old.parked = true; old.hidden = true;
  nu.parked = false; nu.hidden = false;
  if (nu.lane === P.lane) { nu.lane = (P.lane + 1) % 4; nu.profile = aiProfile(R.track.lanes[nu.lane], nu.st, nu.skill || 0.9); }
  [P, nu].forEach(function (r) { r.finished = false; r.finishTime = 0; r.lap = 0; r.s = 0; r.idx = 0; r.v = 0; r.slide = 0; r.slideW = 0; r.off = null; r.lapStart = 0; r.rt = null; r.pen = 0; r.spinWarned = false; r.sec = 0; r.secStart = 0; });
  R.done = false; R.phase = 'lights'; R.lightT = 0; R.jumped = false; R.goAt = 0; R.reactDone = false;
  var hl = document.getElementById('hudLights'); if (hl) hl.className = 'lights on';
}
// se llama cuando el jugador ha cruzado la meta; true = la eliminatoria sigue (o esperamos al rival)
function dragBracketNext() {
  var B = R && R.bracket; if (!B || B.over) return false;
  var P = R.player, o = B.opp;
  if (!o.finished) { if (!B.waitT) B.waitT = performance.now(); if (performance.now() - B.waitT < 6000) return true; o.finished = true; o.finishTime = 99; }
  B.waitT = 0;
  var pT = P.finishTime, oT = o.finishTime, win = pT <= oT;
  var est = function (r) { return oT * dragScore(o) / dragScore(r) * (1 + (Math.random() - 0.5) * 0.03); };
  B.log.push((B.round === 'semi' ? 'Semifinal' : 'Final') + ': ' + (win ? 'ganas a ' : 'pierdes con ') + o.name + ' (' + pT.toFixed(3) + ' / ' + oT.toFixed(3) + ' s)');
  if (B.round === 'semi') {
    var a = B.semiB[0], b = B.semiB[1];
    a.simT = est(a); if (b) b.simT = est(b);
    B.finB = !b || a.simT <= b.simT ? a : b; B.loseB = b ? (B.finB === a ? b : a) : null;
    if (win) {
      B.loseA = o; o.simT = oT; B.round = 'final'; B.opp = B.finB;
      flash('🏁 ¡Ganas la semifinal! Final contra ' + B.finB.name, false, 'g'); sfx('record');
      dragNextRun(B.finB, o);
      return true;
    }
    // eliminado en semifinal: la final se simula; el 3.º puesto, por tiempo contra el otro eliminado
    var fo = est(o), ff = B.finB.simT * (1 + (Math.random() - 0.5) * 0.02);
    o.simT = fo; B.finB.simT = ff;
    B.order = fo <= ff ? [o, B.finB] : [B.finB, o];
    var los = [P]; if (B.loseB) los.push(B.loseB);
    los.sort(function (x, y) { return (x === P ? pT : x.simT) - (y === P ? pT : y.simT); });
    B.order = B.order.concat(los);
    B.log.push('Final: ' + B.order[0].name + ' gana a ' + B.order[1].name);
    flash('🏁 Eliminado en semifinal', true);
  } else {
    B.order = win ? [P, o] : [o, P];
    var l = [B.loseA, B.loseB].filter(Boolean).sort(function (x, y) { return (x.simT || 99) - (y.simT || 99); });
    B.order = B.order.concat(l);
    flash(win ? '🏆 ¡Ganas la final!' : '🥈 Subcampeón: ' + o.name + ' gana la final', !win, win ? 'p' : 'y');
  }
  B.extra.forEach(function (r) { r.simT = est(r) * 1.02; B.order.push(r); });
  B.over = true;
  B.order.forEach(function (r, i) {
    r.hidden = false;
    if (r !== P && (r.parked || !r.finishTime || r.finishTime >= 99)) { r.finishTime = r.simT || 99; r.lastLap = r.finishTime; r.bestLap = 0; } // simulados: sin vuelta rápida
    if (i >= 2) r.finishTime = Math.max(r.finishTime, B.order[i - 1].finishTime + 0.005); // el orden de la eliminatoria manda
    r.finished = true; r.lap = 1;
  });
  R.forceOrder = B.order;
  return false;
}

// ---------- v6.21: explicaciones la primera vez que te encuentras cada novedad ----------
function tipFor(cur, c, kind) {
  var key = cur.race + kind;
  if (cur.tipKey === key) return cur.tip || '';
  S.tips = S.tips || {};
  var car = CARS[cur.car], o = carRec(cur.car), tr = getTrack(c.tracks[cur.race]), cap = capCv(c, car), tip = '', id = '';
  if (tr.stage && !S.tips.rally) { id = 'rally'; tip = '🏔 Rally de tramos: un solo carril de tierra. Los rivales corren a la vez pero no se ven; cada ~10 s un parcial te dice en qué puesto vas. En tierra se derrapa mucho: entra suave y abre gas al salir.'; }
  else if (tr.drag && !S.tips.drag) { id = 'drag'; tip = '🚦 Dragster por eliminatorias: semifinal uno contra uno y, si ganas, la final. Rojo → ámbar → verde: sal justo con el verde (si te adelantas, luz roja) y no aprietes a fondo parado, que patina.'; }
  else if (cap && cvEff(car, o.up) > cap && !S.tips.limiter) { id = 'limiter'; tip = '🔒 Este campeonato tiene límite de potencia: tu coche corre a ' + cap + ' CV aunque lo hayas mejorado más. Aquí ganan los reglajes y el pilotaje.'; }
  else if (wingsFor(car) && !S.tips.wings) { id = 'wings'; tip = '🪽 Tu coche ya tiene alerones en la puesta a punto: alto detrás derrapa menos; alto delante entra mejor en curva. Los dos restan algo de punta.'; }
  else if (!S.tips.rivals) { id = 'rivals'; tip = '📊 Cada campeonato pide un nivel de coche. Si el tuyo va por debajo, los rivales se escapan: mejóralo. Si va por encima, tendrás ventaja. Abajo ves cómo vienen.'; }
  if (id) { S.tips[id] = 1; save(); }
  cur.tipKey = key; cur.tip = tip;
  return tip;
}
