// ===== v6.6: calendario de temporada con divisiones, «siguiente paso», instalaciones del equipo,
// piezas reales del taller, estimaciones de «qué cambia», informe de carrera, eventos en carrera y dificultad adaptativa

// ---------- divisiones y calendario ----------
var DIVS = [
  { id: 0, name: 'Bronce', goal: 60, prize: 1.0, col: '#b0723f' },
  { id: 1, name: 'Plata', goal: 75, prize: 1.06, col: '#8e99a6' },
  { id: 2, name: 'Oro', goal: 90, prize: 1.12, col: '#c9a227' },
  { id: 3, name: 'Élite', goal: 999, prize: 1.2, col: '#E3141B' }
];
var PLAN_PTS = [25, 18, 15, 12, 10, 8, 6, 5];
function divPrize() { return S.plan ? DIVS[S.plan.div].prize : 1; }
// elige las citas: campeonatos desbloqueados que puedes correr (con tus coches o alquilando), una resistencia y el evento online
function planMake(div, n) {
  var pool = CHAMPS.filter(function (c) { return !c.hidden && champUnlocked(c) && !c.timed && !c.club; });
  var mine = pool.filter(function (c) { return Object.keys(S.owned).some(function (id) { return S.owned[id] && !S.owned[id].rented && eligible(c, CARS[id]); }); });
  // en divisiones altas, más campeonatos de categorías rápidas
  var order = function (c) { return -CLASS_ORDER.indexOf(champCls(c)) - (c.prize || 0) / 10000 + (S.results[c.id] === 1 ? 3 : 0); }; // v6.19: primero lo mejor que aún no has ganado
  var rest = pool.filter(function (c) { return mine.indexOf(c) < 0; });
  var pick = mine.slice().sort(function (a, b) { return order(a) - order(b); }).concat(rest.sort(function (a, b) { return order(a) - order(b); })); // primero los que puedes correr con tus coches
  var from = Math.floor(Math.min(Math.max(0, mine.length - 1), mine.length * div / 4));
  var ev = [], seen = {};
  for (var i = from; i < pick.length && ev.length < n; i++) if (!seen[pick[i].id]) { seen[pick[i].id] = 1; ev.push({ t: 'champ', id: pick[i].id }); }
  for (var j = 0; j < pick.length && ev.length < n; j++) if (!seen[pick[j].id]) { seen[pick[j].id] = 1; ev.push({ t: 'champ', id: pick[j].id }); }
  var endur = CHAMPS.filter(function (c) { return c.timed && !c.hidden && !c.club && champUnlocked(c); })[0];
  if (endur) ev.push({ t: 'champ', id: endur.id });
  ev.push({ t: 'weekly' });
  return ev;
}
function planEnsure() {
  if (S.plan && S.plan.events && S.plan.events.length) return S.plan;
  var div = S.plan ? S.plan.div : 0;
  S.plan = { n: (S.plan ? S.plan.n : 0) + 1, div: div, events: planMake(div, 4), pts: 0, done: {} };
  save(); return S.plan;
}
function planEventName(e) { return e.t === 'weekly' ? 'Evento semanal online' : (champById(e.id) || { name: '?' }).name; }
function planKey(e) { return e.t === 'weekly' ? 'weekly' : e.id; }
function planChampEnd(c, pos) {
  var P = planEnsure(), notes = [];
  var e = P.events.filter(function (x) { return x.t === 'champ' && x.id === c.id; })[0];
  if (!e || P.done[c.id]) return notes;
  var pts = PLAN_PTS[Math.min(PLAN_PTS.length - 1, pos - 1)];
  P.done[c.id] = { pos: pos, pts: pts }; P.pts += pts; save();
  notes.push('📅 Calendario: +' + pts + ' puntos (' + P.pts + ' de ' + DIVS[P.div].goal + ' para subir de división)');
  planCheckEnd(notes);
  return notes;
}
function planWeekly(pos, total) {
  var P = planEnsure(); if (!P.events.some(function (e) { return e.t === 'weekly'; }) || P.done.weekly) return;
  var pts = pos <= 3 ? 20 : pos <= 10 ? 15 : pos <= Math.ceil(total * 0.25) ? 12 : 8;
  P.done.weekly = { pos: pos, pts: pts }; P.pts += pts; save(); planCheckEnd([]);
}
// al correr el evento semanal con tiempo, cuenta como participación aunque el premio llegue la semana siguiente
function planWeeklyRun() { var P = planEnsure(); if (P.done.weekly || !P.events.some(function (e) { return e.t === 'weekly'; })) return; P.done.weekly = { pos: 0, pts: 8 }; P.pts += 8; save(); planCheckEnd([]); }
function planCheckEnd(notes) {
  var P = S.plan; if (!P) return;
  var left = P.events.filter(function (e) { return !P.done[planKey(e)]; }).length;
  if (left) return;
  var d = DIVS[P.div], up = P.pts >= d.goal && P.div < DIVS.length - 1, down = P.pts < d.goal * 0.45 && P.div > 0;
  var bonus = Math.round((2000 + 2500 * P.div) * (P.pts / Math.max(60, d.goal)) / 10) * 10;
  S.money += bonus; S.earned += bonus;
  var msg = '📅 Calendario ' + P.n + ' terminado: ' + P.pts + ' puntos · +' + fmt(bonus) + (up ? ' · ¡Subes a División ' + DIVS[P.div + 1].name + '!' : down ? ' · Bajas a División ' + DIVS[P.div - 1].name : ' · Sigues en División ' + d.name);
  S.planHist = S.planHist || []; S.planHist.unshift({ n: P.n, div: d.name, pts: P.pts });
  S.plan = { n: P.n + 1, div: P.div + (up ? 1 : down ? -1 : 0), events: [], pts: 0, done: {} };
  S.plan.events = planMake(S.plan.div, 4);
  S.planMsg = msg; save();
  notes.push(msg);
}
function planInfo() {
  var P = planEnsure(), d = DIVS[P.div];
  return {
    n: P.n, div: d.name, divCol: d.col, pts: P.pts, goal: d.goal < 999 ? d.goal : 0, prize: Math.round((d.prize - 1) * 100),
    events: P.events.map(function (e) { var k = planKey(e), dn = P.done[k]; return { key: k, type: e.t, name: planEventName(e), done: !!dn, pos: dn ? dn.pos : 0, pts: dn ? dn.pts : 0 }; })
  };
}

// ---------- el siguiente paso, para la portada ----------
function nextStep() {
  var cur = S.current && champById(S.current.champ);
  if (S.active == null || !Object.keys(S.owned).length) return { title: 'Compra tu primer coche', sub: 'Con 1.500 € tienes para un clásico. Luego, a la Copa Iniciación.', btn: 'Ir al concesionario', go: 'dealer', icon: 'store' };
  if (!S.tutorialDone) return { title: 'Aprende a dominar el gatillo', sub: 'Tutorial de 2 minutos: frenar antes de la curva y salir acelerando. Te llevas 500 €.', btn: 'Hacer el tutorial', act: 'tutorial', icon: 'cap' };
  if (cur && !cur.quick) { var tr = getTrack(cur.tracks[S.current.race]); return { title: cur.name, sub: 'Carrera ' + (S.current.race + 1) + ' de ' + cur.tracks.length + ' · ' + tr.name + (S.current.quali ? '' : ' · falta la clasificación'), btn: 'Continuar', go: 'champ', icon: 'flag' }; }
  if (pilot().pts > 0) return { title: 'Tienes ' + pilot().pts + ' punto' + (pilot().pts > 1 ? 's' : '') + ' de piloto', sub: 'Repártelos en frenada, gatillo, salidas… y se nota en pista.', btn: 'Ver piloto', go: 'pilot', icon: 'helmet' };
  var P = planEnsure(), e = P.events.filter(function (x) { return !P.done[planKey(x)]; })[0];
  // v6.19: el siguiente reto por calidad y premio
  var bn = bestNextChamp();
  if (bn) {
    var inCal = P.events.some(function (x) { return x.t === 'champ' && x.id === bn.c.id && !P.done[x.id]; });
    return { title: bn.c.name, sub: (bn.won ? 'Revancha (más difícil)' : 'Tu siguiente reto') + ' · ' + CLASSES[champCls(bn.c)].name + ' · premio ' + fmt(bn.c.prize || 0) + ' por carrera' + (bn.c.bonus ? ' + ' + fmt(bn.c.bonus) + ' al ganarlo' : '') + (bn.how === 'buy' ? ' · necesitas comprar un coche' : '') + (inCal ? ' · cuenta para el calendario' : ''), btn: bn.how === 'buy' ? 'Ir al concesionario' : 'Ir a campeonatos', go: bn.how === 'buy' ? 'dealer' : 'champs', icon: 'flag' };
  }
  if (e && e.t === 'champ') { var c = champById(e.id); if (c) return { title: c.name, sub: 'Siguiente cita del calendario · División ' + DIVS[P.div].name + ' · ' + P.pts + '/' + DIVS[P.div].goal + ' pts', btn: 'Ir a campeonatos', go: 'champs', icon: 'calendar' }; }
  if (e && e.t === 'weekly') return { title: 'Evento semanal online', sub: 'Siguiente cita del calendario: mismo coche para todos, gana la vuelta más rápida.', btn: 'Correr el evento', go: 'online', icon: 'globe' };
  return { title: 'Elige tu próximo campeonato', sub: 'Usa el buscador para encontrar uno a tu medida.', btn: 'Campeonatos', go: 'champs', icon: 'flag' };
}

// ---------- instalaciones del equipo (en qué gastar el dinero) ----------
var FACILITIES = [
  { id: 'tunnel', name: 'Túnel de viento', desc: 'Afina la aerodinámica de todos tus coches: +0,6 % de velocidad punta por nivel.', cost: [15000, 40000, 90000] },
  { id: 'sim', name: 'Simulador', desc: 'Tu piloto aprende más rápido: +25 % de XP por nivel.', cost: [10000, 25000, 60000] },
  { id: 'bench', name: 'Banco de pruebas', desc: 'Mide cada mejora del taller y te dice cuánto tiempo por vuelta gana en tu próximo circuito.', cost: [8000] }
];
function facLvl(id) { return ((S.team && S.team.fac) || {})[id] || 0; }
function facInfo() {
  return FACILITIES.map(function (f) { var lv = facLvl(f.id); return { id: f.id, name: f.name, desc: f.desc, level: lv, max: f.cost.length, cost: lv < f.cost.length ? f.cost[lv] : 0 }; });
}
function facBuy(id) {
  var f = FACILITIES.filter(function (x) { return x.id === id; })[0]; if (!f) return 'No existe';
  var lv = facLvl(id); if (lv >= f.cost.length) return 'Ya está al máximo';
  if (S.money < f.cost[lv]) return 'No te llega el dinero';
  S.money -= f.cost[lv]; S.team.fac = S.team.fac || {}; S.team.fac[id] = lv + 1; sfx('buy'); save();
  return f.name + (f.cost.length > 1 ? ' a nivel ' + (lv + 1) : ' instalado');
}

// ---------- piezas reales para cada nivel del taller (fase 1: nombres y descripción; los efectos son los de siempre) ----------
var PARTS = {
  mag: ['Imán de serie', 'Imán de neodimio Slot.it, fuerza baja', 'Neodimio Slot.it, fuerza media', 'Neodimio NSR con soporte regulable', 'Neodimio NSR fuerte, soporte Scaleauto', 'Kit de imán de competición (Slot.it)'],
  tyr: ['Neumáticos de serie', 'Slot.it P6 (pista de plástico)', 'Slot.it N22 rectificados', 'Slot.it F22 rectificados', 'NSR Supergrip', 'Ortmann de competición'],
  tra: ['Piñón y corona de serie', 'Corona de plástico Slot.it', 'Corona de plástico NSR + piñón de latón', 'Corona de aluminio (ergal) Slot.it', 'Corona de aluminio Sloting Plus', 'Transmisión NSR de competición'],
  cha: ['Chasis de serie', 'Llantas de aluminio y eje hueco', 'Chasis Slot.it de competición', 'Chasis NSR (dureza media)', 'Chasis NSR duro y rodamientos de bolas', 'Chasis de aluminio Scaleauto'],
  gui: ['Guía y trencillas de serie', 'Trencillas de cobre Slot.it', 'Guía Slot.it de competición', 'Guía NSR profunda + trencillas blandas', 'Guía Sloting Plus ligera', 'Kit de guía de competición (Slot.it)']
};
function partName(uid, lvl) { var p = PARTS[uid]; return p ? p[Math.max(0, Math.min(p.length - 1, lvl))] : ''; }

// ---------- estimaciones de «qué cambia» (simulando una vuelta con y sin el cambio) ----------
var EST_CACHE = {};
function refTrack() {
  var cur = S.current && champById(S.current.champ);
  if (cur) return cur.tracks[S.current.race];
  return (SCREENS.practice && SCREENS.practice.tid) || 'salon';
}
function lapEst(car, up, tid, setup, nm) {
  var tr = getTrack(tid), lane = Math.min(1, tr.nMain - 1), k = car.id + '|' + JSON.stringify(up) + '|' + tid + '|' + JSON.stringify(setup || {}) + '|' + (nm ? 1 : 0);
  if (EST_CACHE[k] == null) { var seed = 7; EST_CACHE[k] = simLapTime(car, up, tr, lane, 0.97, 2, function () { seed = (seed * 16807) % 2147483647; return 0.5; }, setup || null, nm); }
  return EST_CACHE[k];
}
function deltaTxt(d) { if (d == null || !isFinite(d)) return ''; if (Math.abs(d) < 0.005) return 'sin cambio apreciable'; return (d < 0 ? '−' : '+') + Math.abs(d).toFixed(2).replace('.', ',') + ' s por vuelta'; }

// ---------- informe de carrera ----------
// curva en la que estaba el coche (numeradas en orden de los tramos curvos del trazado)
function curveAt(track, idx) {
  var c = track.cnum, N = c ? c.length : 0; if (!N) return 1;
  idx = ((Math.round(idx) % N) + N) % N;
  for (var k = 0; k < N; k++) { var v = c[(idx - k + N) % N]; if (v) return v; } // la última curva recorrida
  return 1;
}
function raceReport(pos) {
  var p = R.player, out = [], win = pos[0];
  var fl = R.racers.filter(function (r) { return r.bestLap; }).sort(function (a, b) { return a.bestLap - b.bestLap; })[0];
  if (p.bestLap) out.push('⏱ Tu vuelta rápida: ' + fmtT(p.bestLap) + (fl && fl !== p ? ' · la mejor fue de ' + (fl.isPlayer ? 'ti' : fl.name) + ' (' + fmtT(fl.bestLap) + ', ' + (p.bestLap - fl.bestLap).toFixed(2) + ' s más rápida)' : ' · ¡la mejor de la carrera!'));
  if (win !== p && win.finishTime && p.finishTime && p.lap > 1) {
    var per = (p.finishTime - win.finishTime) / Math.max(1, p.lap);
    if (per > 0) out.push('📉 Perdiste ' + per.toFixed(2) + ' s por vuelta de media con ' + win.name + (p.offs ? ', con ' + p.offs + ' salida' + (p.offs > 1 ? 's' : '') + ' de pista' : ''));
  }
  // sectores: dónde estás más lejos de tu mejor sector de la carrera
  if (p.secBest && p.secLast) {
    var worst = -1, wd = 0;
    for (var s = 0; s < 3; s++) { var b = p.secBest[s], ra = R.sessSec && R.sessSec[s]; if (b && ra && b - ra > wd) { wd = b - ra; worst = s; } }
    if (worst >= 0 && wd > 0.02) out.push('🧭 Donde más pierdes: sector ' + (worst + 1) + ' (' + wd.toFixed(2) + ' s respecto al mejor de la carrera)');
  }
  if (p.offLog && p.offLog.length) {
    var cnt = {}; p.offLog.forEach(function (c) { cnt[c] = (cnt[c] || 0) + 1; });
    var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; });
    out.push('💥 Salidas: ' + top.map(function (c) { return 'curva ' + c + (cnt[c] > 1 ? ' (×' + cnt[c] + ')' : ''); }).join(', '));
  }
  if (p.compound) out.push('🛞 Neumático ' + TYRE_C[p.compound].n.toLowerCase() + ': acabaste con el ' + Math.round((p.tyreLife == null ? 1 : p.tyreLife) * 100) + ' % de vida (' + Math.round((p.tyreM || 1) * 100) + ' % del agarre)');
  return out;
}

// ---------- eventos en carrera ----------
// aceite en una curva (menos agarre unas vueltas) y lluvia que empieza a mitad de carrera
function raceEventsInit() {
  if (R.mode !== 'race' || R.timed || R.endur) return;
  R.evs = [];
  var rnd = Math.random;
  if (R.laps >= 5 && rnd() < 0.3) R.evs.push({ t: 'oil', at: 1 + Math.floor(rnd() * (R.laps - 3)), dur: 2 });
  // v6.10: la lluvia ya no es una sorpresa: va en la previsión de la carrera (weather.js)
}
function raceEventsLap(lead) {
  if (!R.evs) return;
  R.evs.forEach(function (e) {
    if (e.t === 'oil' && !e.on && lead >= e.at) {
      var segs = R.track.def.segs, curves = []; for (var i = 0, n = 0; i < segs.length; i++) if (segs[i][0] === 'T') { n++; curves.push(n); }
      e.on = true; e.curve = curves.length ? curves[Math.floor(Math.random() * curves.length)] : 1; e.until = lead + e.dur;
      R.oil = { curve: e.curve, f: 0.86 };
      flash('⚠ ¡Aceite en la curva ' + e.curve + '! Hay menos agarre durante ' + e.dur + ' vueltas', true); sfx('crash');
    }
    if (e.t === 'oil' && e.on && !e.off && lead >= e.until) { e.off = true; R.oil = null; flash('✅ Pista limpia en la curva ' + e.curve); }
    if (e.t === 'rain' && !e.on && lead >= e.at) {
      e.on = true; R.rainStart = R.t; R.rain = true;
      flash('🌧 ¡Empieza a llover! Menos agarre a partir de ahora', true);
      if (R.is3d && G3 && !G3.puddles) try { G3.puddles = fxPuddles(G3.scene, R.track); } catch (x) { }
    }
  });
}
// agarre de los eventos sobre un coche en su posición actual (multiplicador)
function eventGrip(r) {
  var g = 1;
  if (R.oil && R.track.cnum && R.track.cnum[r.idx] === R.oil.curve) g *= R.oil.f;
  if (R.rainStart != null) g *= 1 - 0.18 * Math.min(1, (R.t - R.rainStart) / 20); // la pista se moja en 20 s
  return g;
}

// ---------- dificultad adaptativa (dentro de cada campeonato, suave) ----------
function adaptAfterRace(cur, pos, gapToSecond, myPos) {
  if (!cur) return;
  var a = cur.adapt || 0;
  if (myPos === 1 && gapToSecond > 2) a = Math.min(0.03, a + 0.01);
  else if (myPos === pos.length) a = Math.max(-0.03, a - 0.01);
  else a = a * 0.6;
  cur.adapt = Math.round(a * 1000) / 1000;
}

// ---------- filtro de nombres para lo que se publica ----------
var BAD_WORDS = ['puta', 'puto', 'mierda', 'coño', 'joder', 'cabron', 'cabrón', 'gilipollas', 'subnormal', 'maricon', 'maricón', 'nazi', 'polla', 'zorra', 'fuck', 'shit', 'bitch'];
function cleanName(s) {
  var t = String(s || '').replace(/[<>]/g, '').trim(), low = t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return BAD_WORDS.some(function (w) { return low.indexOf(w.normalize('NFD').replace(/[̀-ͯ]/g, '')) >= 0; }) ? null : t;
}

// ---------- v6.7: telemetría por vuelta (velocidad y gas en 150 tramos) e informe de carrera en datos ----------
var TEL_B = 150;
function telRec(r, h) {
  if (!R.track || r.remote) return;
  var L = R.track.lanes[r.lane]; if (!L) return;
  var c = r.telCur || (r.telCur = { v: new Float32Array(TEL_B), t: new Float32Array(TEL_B), n: new Float32Array(TEL_B) });
  var b = Math.min(TEL_B - 1, Math.floor(r.idx / L.n * TEL_B));
  c.v[b] += r.off ? 0 : r.v * h; c.t[b] += (r.off ? 0 : (r.throttle || 0)) * h; c.n[b] += h;
}
function telLap(r, keep) {
  var c = r.telCur; r.telCur = null; if (!c || !keep) return;
  var v = [], t = [], ok = 0;
  for (var b = 0; b < TEL_B; b++) { if (c.n[b] > 0) { ok++; v.push(c.v[b] / c.n[b]); t.push(c.t[b] / c.n[b]); } else { v.push(v.length ? v[v.length - 1] : 0); t.push(t.length ? t[t.length - 1] : 0); } }
  if (ok > TEL_B * 0.8) r.telBest = { v: v, t: t };
}
// tramos (de 150) que ocupa cada curva
function telCurves(track) {
  var c = track.cnum, N = c.length, out = {}, list = [];
  for (var i = 0; i < N; i++) if (c[i]) { var b = Math.floor(i / N * TEL_B); var o = out[c[i]] || (out[c[i]] = { n: c[i], b0: b, b1: b }); o.b0 = Math.min(o.b0, b); o.b1 = Math.max(o.b1, b); }
  for (var k in out) list.push(out[k]);
  return list.sort(function (a, b) { return a.b0 - b.b0; });
}
function telCurveStats(tel, cv, cls, segLen) {
  var mn = 1e9, th = 0, n = 0;
  for (var b = cv.b0; b <= cv.b1; b++) { mn = Math.min(mn, tel.v[b]); th += tel.t[b]; n++; }
  // punto de frenada: dónde soltó el gas antes de la curva
  var bb = cv.b0; while (bb > cv.b0 - 25 && tel.t[(bb - 1 + TEL_B) % TEL_B] < 0.15) bb--;
  return { min: Math.round(kmhOf(mn, cls)), thr: Math.round(th / Math.max(1, n) * 100), brake: Math.round((cv.b0 - bb) * segLen * 100) };
}
function raceReportData(pos) {
  var p = R.player, cls = p.car.cls, rows = [];
  var byBest = R.racers.filter(function (r) { return r.bestLap; }).slice().sort(function (a, b) { return a.bestLap - b.bestLap; });
  var fl = byBest[0];
  var name = function (r) { return r.isPlayer ? myName().split(' ')[0] : r.name.split(' ')[0]; };
  if (p.bestLap && fl) rows.push({ k: 'Vuelta rápida', you: fmtT(p.bestLap), ref: fl === p ? 'la mejor' : fmtT(fl.bestLap) + ' · ' + name(fl), d: fl === p ? '🏆' : '+' + (p.bestLap - fl.bestLap).toFixed(3), good: fl === p });
  var win = pos[0];
  if (win !== p && win.finishTime && p.finishTime && p.lap > 1) rows.push({ k: 'Ritmo por vuelta', you: '', ref: 'vs ' + name(win), d: '+' + ((p.finishTime - win.finishTime) / Math.max(1, p.lap)).toFixed(2) + ' s', good: false });
  if (p.secBest && R.sessSec) for (var s = 0; s < 3; s++) if (p.secBest[s] && R.sessSec[s]) { var dd = p.secBest[s] - R.sessSec[s]; rows.push({ k: 'Sector ' + (s + 1), you: p.secBest[s].toFixed(2), ref: R.sessSec[s].toFixed(2), d: dd < 0.005 ? 'mejor' : '+' + dd.toFixed(2), good: dd < 0.005 }); }
  var offs = p.offLog || [], cnt = {}; offs.forEach(function (c) { cnt[c] = (cnt[c] || 0) + 1; });
  rows.push({ k: 'Salidas de pista', you: String(p.offs || 0), ref: Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).map(function (c) { return 'C' + c + (cnt[c] > 1 ? '×' + cnt[c] : ''); }).join(' '), d: p.offs ? String(p.offs) : '0', good: !p.offs });
  if (p.compound) { var tp = Math.round((p.tyreLife == null ? 1 : p.tyreLife) * 100); rows.push({ k: 'Neumático ' + TYRE_C[p.compound].n.toLowerCase(), you: tp + ' %', ref: 'vida al final', d: Math.round((p.tyreM || 1) * 100) + ' % agarre', good: tp >= 25 }); }
  // telemetría: tu vuelta rápida contra la de cada rival
  var tel = null;
  if (p.telBest) {
    var curves = telCurves(R.track), L = R.track.lanes[p.lane], segLen = (L ? L.len : R.track.len) / TEL_B;
    var kmh = function (a) { return a.map(function (x) { return Math.round(kmhOf(x, cls)); }); }, pct = function (a) { return a.map(function (x) { return Math.round(x * 100); }); };
    var refs = byBest.filter(function (r) { return r !== p && r.telBest; }).map(function (r) {
      return { name: name(r), lap: fmtT(r.bestLap), v: kmh(r.telBest.v), t: pct(r.telBest.t),
        curves: curves.map(function (cv) { var a = telCurveStats(p.telBest, cv, cls, segLen), b = telCurveStats(r.telBest, cv, cls, segLen); return { n: cv.n, b0: cv.b0, b1: cv.b1, youMin: a.min, refMin: b.min, youThr: a.thr, refThr: b.thr, youBrake: a.brake, refBrake: b.brake }; }) };
    });
    tel = { lap: fmtT(p.bestLap), v: kmh(p.telBest.v), t: pct(p.telBest.t), curves: curves.map(function (cv) { return { n: cv.n, b0: cv.b0, b1: cv.b1 }; }), refs: refs, len: Math.round((L ? L.len : R.track.len) * 100) / 100 };
  }
  return { rows: rows, tel: tel };
}
