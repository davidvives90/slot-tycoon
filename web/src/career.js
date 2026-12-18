// ===== CARRERA PROFESIONAL (v6.0): piloto con habilidades, contratos de equipo y némesis por categoría =====

// ---------- piloto ----------
var PILOT_SKILLS = [
  { id: 'fren', name: 'Frenada tardía', desc: 'Frenas más fuerte y más tarde: +3,5 % de frenada por nivel.' },
  { id: 'gat', name: 'Gatillo fino', desc: 'El coche aguanta más cruzado antes de salirse y derrapa menos: +5 % de margen por nivel.' },
  { id: 'recu', name: 'Recuperación', desc: 'Vuelves antes a la pista tras salirte: −10 % de tiempo por nivel.' },
  { id: 'gest', name: 'Gestión', desc: 'Gastas menos neumático (−6 %) y combustible (−5 %) por nivel.' },
  { id: 'sal', name: 'Salidas', desc: 'Más empuje en los primeros 2,5 s tras el semáforo: +8 % por nivel.' },
  { id: 'lluv', name: 'Lluvia', desc: 'Pierdes menos agarre con pista mojada: recupera 3 puntos de los 18 que se pierden, por nivel.' }
];
var SKILL_MAX = 5;
// v6.9: nombre del jugador en carreras y tablas (antes salía «Tú»)
function myName() {
  var n = S.pilot && S.pilot.name;
  if (n && n !== 'Tú') return n;
  if (S.online && S.online.name && S.online.name !== 'Tú') return S.online.name;
  return curLang() === 'en' ? 'You' : 'Tú';
}
function hasName() { var n = myName(); return n !== 'Tú' && n !== 'You'; }
// iniciales para la marca encima de tu coche («DV»)
function myTag() { if (!hasName()) return curLang() === 'en' ? 'YOU' : 'TÚ'; var w = myName().trim().split(/\s+/); return (w[0].charAt(0) + (w[1] ? w[1].charAt(0) : w[0].charAt(1) || '')).toUpperCase(); }
function pilot() {
  if (!S.pilot) S.pilot = { name: 'Tú', num: 7, helmet: ['#E3141B', '#FFFFFF'], xp: 0, lvl: 1, pts: 0, sk: {}, rep: 0, wins: 0, podiums: 0, races: 0, titles: 0 };
  PILOT_SKILLS.forEach(function (k) { if (S.pilot.sk[k.id] == null) S.pilot.sk[k.id] = 0; });
  if (!S.career) S.career = { contract: null, history: [] };
  if (!S.nemesis) S.nemesis = {};
  return S.pilot;
}
function xpForLevel(l) { return 120 + 80 * l; }
// suma experiencia; devuelve los niveles subidos
function addXP(n) {
  var p = pilot(), ups = 0; n *= (1 + 0.25 * (typeof facLvl === 'function' ? facLvl('sim') : 0)) * (typeof R !== 'undefined' && R && R.aided ? (R.aidMul || 0.85) : 1); p.xp += Math.max(0, Math.round(n));
  while (p.xp >= xpForLevel(p.lvl)) { p.xp -= xpForLevel(p.lvl); p.lvl++; p.pts++; ups++; }
  return ups;
}
function addRep(n) { var p = pilot(); p.rep = Math.max(0, Math.min(100, p.rep + n)); }
// efectos del piloto sobre su coche en una sesión
function applyPilot(r, opt) {
  var k = pilot().sk;
  r.st.kBrake *= 1 + 0.035 * k.fren;
  r.st.slideMax *= 1 + 0.05 * k.gat; r.st.driftGain *= 1 - 0.05 * k.gat;
  r.offTime = OFF_TIME * (1 - 0.1 * k.recu);
  r.tyreF *= 1 - 0.06 * k.gest; r.fuelF = 1 - 0.05 * k.gest;
  r.startBoost = 0.08 * k.sal;
  if (opt && opt.rain) r.st.grip *= (0.82 + 0.03 * k.lluv) / 0.82;
}
// experiencia de una carrera de campeonato
function raceXP(myPos, n, p, fastest, quick) {
  var xp = 40 + (n - myPos) * 25 + (myPos === 1 ? 60 : 0) + (fastest ? 20 : 0) + (p.offs === 0 ? 15 : 0);
  return Math.round(xp * (quick ? 0.5 : 1));
}

// ---------- equipos y contratos ----------
var TEAMS = [
  { id: 'rayo', name: 'Kart Club Rayo', cls: 'KART', rep: 0, c1: '#ffcc00', c2: '#111111' },
  { id: 'retro', name: 'Escudería Retro', cls: 'CLA', rep: 0, c1: '#0b3d91', c2: '#f4f1e6' },
  { id: 'iberica', name: 'Ibérica Turismos', cls: 'TUR', rep: 10, c1: '#c62828', c2: '#ffd600' },
  { id: 'titan', name: 'Camiones Titán', cls: 'CAM', rep: 15, c1: '#37474f', c2: '#ff6d00' },
  { id: 'sierra', name: 'Rally Team Sierra', cls: 'RAL', rep: 20, c1: '#ffffff', c2: '#1565c0' },
  { id: 'dunas', name: 'Dunas Raid Team', cls: 'RAID', rep: 25, c1: '#d7a65b', c2: '#3e2723' },
  { id: 'velox', name: 'Scuderia Velox GT', cls: 'GT', rep: 35, c1: '#b71c1c', c2: '#ffffff' },
  { id: 'aurora', name: 'Aurora Endurance', cls: 'PRO', rep: 55, c1: '#0d47a1', c2: '#00e5ff' },
  { id: 'brio', name: 'Brío Fórmula', cls: 'F', rep: 70, c1: '#1b5e20', c2: '#ffd54f' }
];
// ===== v6.9: desarrollo del coche del equipo (nivel 1 a 5) =====
// El equipo invierte lo que ganas: cada carrera con su coche suma puntos de desarrollo según tu posición.
// Con 100 puntos el coche sube un nivel y el equipo le monta las mejoras que tocan (no las paga el jugador).
var DEV_MAX = 5, DEV_F = [0, 0.40, 0.52, 0.64, 0.76, 0.88], DEV_PTS = [25, 18, 13, 9, 6, 4, 3, 2];
function teamDev(o, carId) {
  if (!o || !o.team) return null;
  if (!o.dev) { var used = upgradeTotal(o.up), p = CARS[carId] ? CARS[carId].pot : 0, f = p ? used / p : 0.5, l = 1; for (var i = 1; i <= DEV_MAX; i++) if (f >= DEV_F[i] - 0.02) l = i; o.dev = { lvl: l, pts: 0 }; }
  return o.dev;
}
function teamDevAfterRace(carId, myPos, c) {
  var o = S.owned[carId]; if (!o || !o.team || !c || c.quick || c.friendly) return '';
  var d = teamDev(o, carId), car = CARS[carId], add = DEV_PTS[myPos - 1] || 2;
  if (d.lvl >= DEV_MAX) return '';
  d.pts += add;
  if (d.pts < 100) return '🔧 Desarrollo del coche del equipo: +' + add + ' (' + d.pts + '/100 para el nivel ' + (d.lvl + 1) + ')';
  d.pts -= 100; d.lvl++;
  var before = carStats(car, o.up), nu = rivalUpgrades(car, DEV_F[d.lvl]);
  for (var k in nu) o.up[k] = Math.max(o.up[k] || 0, nu[k]);
  var dk = kmhOf(carStats(car, o.up).vmax, car.cls) - kmhOf(before.vmax, car.cls);
  return '🔧 ¡' + teamById(o.team).name + ' sube tu coche al nivel ' + d.lvl + ' de ' + DEV_MAX + '! Nuevas mejoras montadas' + (dk > 0 ? ' (+' + dk + ' km/h de punta)' : '') + '.';
}
function teamById(id) { return TEAMS.filter(function (t) { return t.id === id; })[0]; }
function champCls(c) { return c.model != null ? CARS[c.model].cls : c.cls; }
function clsPrize(cls) {
  var l = CHAMPS.filter(function (c) { return champCls(c) === cls && !c.hidden; }).map(function (c) { return c.prize; }).sort(function (a, b) { return a - b; });
  return l.length ? l[Math.floor(l.length / 2)] : 1000;
}
// coche que pone el equipo: de los más potentes de la clase que no tengas ya
function teamCarFor(t) {
  var pool = CARS.filter(function (k) { return k.cls === t.cls && !S.owned[k.id]; }).sort(function (a, b) { return b.cv / b.kg - a.cv / a.kg; });
  return pool.length ? pool[Math.min(pool.length - 1, Math.floor(pool.length * 0.25))] : null;
}
function teamOffers() {
  var p = pilot(), cur = S.career.contract;
  return TEAMS.map(function (t) {
    var ok = p.rep >= t.rep, car = teamCarFor(t), pr = clsPrize(t.cls) * seasonPrize();
    var goalPos = p.rep >= t.rep + 25 ? 1 : 3;
    return { id: t.id, name: t.name, cls: t.cls, clsName: CLASSES[t.cls].name, c1: t.c1, c2: t.c2, needRep: t.rep, open: ok && !!car, car: car ? car.id : -1, carName: car ? car.name : '',
      salary: Math.round(pr * 0.12 / 10) * 10, bonus: Math.round(pr * (goalPos === 1 ? 2.2 : 1.4) / 10) * 10, goalPos: goalPos,
      goal: goalPos === 1 ? 'Ganar un campeonato de ' + CLASSES[t.cls].name + ' esta temporada' : 'Acabar en el podio de un campeonato de ' + CLASSES[t.cls].name + ' esta temporada',
      signed: !!(cur && cur.team === t.id) };
  });
}
function signTeam(id) {
  var p = pilot(), t = teamById(id); if (!t) return 'Equipo desconocido';
  if (S.career.contract) return 'Ya tienes contrato con ' + teamById(S.career.contract.team).name;
  if (p.rep < t.rep) return 'Necesitas ' + t.rep + ' de reputación';
  if (S.current) return 'Termina o abandona antes tu campeonato en curso';
  var of = teamOffers().filter(function (o) { return o.id === id; })[0], car = CARS[of.car];
  if (!car) return 'No hay coche disponible';
  S.owned[car.id] = { up: rivalUpgrades(car, DEV_F[1]), spent: 0, setup: {}, wear: { tyre: 0, braid: 0 }, custom: { num: p.num, c1: t.c1, c2: t.c2 }, team: t.id, dev: { lvl: 1, pts: 0 } };
  S.career.contract = { team: t.id, cls: t.cls, car: car.id, salary: of.salary, bonus: of.bonus, goalPos: of.goalPos, goal: of.goal, season: S.season || 1, done: false, races: 0, earned: 0 };
  S.active = car.id; save();
  return 'Has firmado con ' + t.name + '. Te dan un ' + car.name + '.';
}
function returnTeamCar() {
  var gone = null;
  for (var id in S.owned) if (S.owned[id].team && !(S.current && S.current.car === +id)) { gone = CARS[id].name; delete S.owned[id]; }
  if (S.active != null && !S.owned[S.active]) { var ks = Object.keys(S.owned); S.active = ks.length ? Number(ks[0]) : null; }
  return gone;
}
function leaveTeam(penal) {
  var k = S.career.contract; if (!k) return '';
  if (S.current && S.current.car === k.car) return 'Estás corriendo con el coche del equipo: acaba el campeonato antes';
  S.career.history.push({ team: k.team, season: k.season, done: k.done, earned: k.earned });
  S.career.contract = null; returnTeamCar(); if (penal) addRep(-5); save();
  return 'Has dejado el equipo' + (penal ? ' (−5 de reputación)' : '');
}
// el equipo paga la inscripción si corres con su coche en su categoría
function teamCovers(c, carId) { var k = S.career && S.career.contract; return !!(k && carId === k.car && champCls(c) === k.cls); }
// sueldo por carrera con el coche del equipo
function teamSalary(c) {
  var k = S.career && S.career.contract; if (!k || !S.current || S.current.car !== k.car || champCls(c) !== k.cls || c.quick) return 0;
  k.races++; k.earned += k.salary; return k.salary;
}
// fin de un campeonato: reputación, objetivo del contrato y némesis
function careerChampEnd(c, myPos, cur) {
  var notes = [], p = pilot(), n = cur.pts.length;
  if (c.quick || c.friendly) return notes;
  var tier = CLASS_ORDER.indexOf(champCls(c)) / (CLASS_ORDER.length - 1);
  var rg = myPos === 1 ? 10 + 6 * tier : myPos <= 3 ? 5 + 3 * tier : myPos <= n / 2 ? 2 : 0;
  if (rg) { addRep(Math.round(rg)); notes.push('⭐ +' + Math.round(rg) + ' de reputación (ahora ' + p.rep + ')'); }
  if (myPos === 1) { p.titles++; p.clsWins = p.clsWins || {}; p.clsWins[champCls(c)] = 1; }
  if (myPos <= 3) { p.pal = p.pal || []; p.pal.unshift({ n: c.name, s: S.season || 1, pos: myPos, car: CARS[cur.car].name, cls: CLASSES[champCls(c)].name }); }
  var xp = myPos === 1 ? 200 : myPos <= 3 ? 110 : 50, ups = addXP(xp);
  notes.push('📈 +' + xp + ' XP de campeonato' + (ups ? ' · ¡Nivel ' + p.lvl + '! +' + ups + ' punto' + (ups > 1 ? 's' : '') + ' de habilidad' : ''));
  var k = S.career.contract;
  if (k && !k.done && cur.car === k.car && champCls(c) === k.cls && myPos <= k.goalPos) {
    k.done = true; S.money += k.bonus; S.earned += k.bonus; k.earned += k.bonus; addRep(8);
    notes.push('🏁 Objetivo del equipo cumplido: +' + fmt(k.bonus) + ' y +8 de reputación');
  }
  // némesis de la categoría
  var ni = -1; cur.rivals.forEach(function (r, i) { if (r.nemesis) ni = i; });
  if (ni >= 0) {
    var nm = cur.rivals[ni], nemPos = cur.pts.map(function (pp, i) { return { pp: pp, i: i }; }).sort(function (a, b) { return b.pp - a.pp || (a.i === 0 ? -1 : 1); }).map(function (o) { return o.i; }).indexOf(ni + 1) + 1;
    var rec = S.nemesis[champCls(c)] || (S.nemesis[champCls(c)] = { w: 0, l: 0 });
    if (myPos < nemPos) { rec.w++; addXP(60); notes.push('⚔️ Has quedado por delante de tu némesis ' + nm.name + ' (' + rec.w + '–' + rec.l + ' en campeonatos): +60 XP'); }
    else { rec.l++; notes.push('⚔️ ' + nm.name + ' te ha ganado este campeonato (' + rec.w + '–' + rec.l + ')'); }
  }
  notes = notes.concat(checkHitos());
  save();
  return notes;
}
// fin de temporada: el contrato se acaba; si no cumpliste, pierdes reputación
function careerSeasonEnd() {
  var k = S.career && S.career.contract; if (!k) return '';
  var t = teamById(k.team), msg = k.done ? 'Contrato con ' + t.name + ' cumplido.' : 'No cumpliste el objetivo de ' + t.name + ': −8 de reputación.';
  if (!k.done) addRep(-8);
  S.career.history.push({ team: k.team, season: k.season, done: k.done, earned: k.earned });
  S.career.contract = null; returnTeamCar(); save();
  return msg;
}

// ---------- némesis: un rival fijo por categoría ----------
var NEMESES = {
  KART: { name: 'Iván «Turbo» Ruiz', trait: 'agresivo' }, CLA: { name: 'Don Ernesto Valls', trait: 'veterano' }, TUR: { name: 'Clara Montes', trait: 'metodico' },
  CAM: { name: 'Paco «Gordo» Herrera', trait: 'agresivo' }, RAL: { name: 'Iker Etxebarria', trait: 'lluvia' }, RAID: { name: 'Sara Dunas', trait: 'metodico' },
  GT: { name: 'Marco Bellini', trait: 'agresivo' }, PRO: { name: 'Hélène Durand', trait: 'lluvia' }, F: { name: 'Max Steiner', trait: 'metodico' },
  DRAG: { name: 'Big Joe Cortés', trait: 'agresivo' }
};
TRAITS.lluvia = { label: 'Especialista en lluvia', skill: 0.004, mis: 0.9, lines: ['Ojalá llueva. Entonces verás lo que es pilotar.', 'Con agua el gatillo se toca con la yema, no con el dedo.', 'El seco es para los que no saben conducir.'] };
// añade la némesis a la parrilla de un campeonato (sustituye al último rival)
function addNemesis(c, rivals, pool, sea) {
  var nm = NEMESES[champCls(c)]; if (!nm || !rivals.length || c.quick) return;
  if (rivals.some(function (r) { return r.name === nm.name; })) return;
  var best = pool.slice().sort(function (a, b) { return b.cv / b.kg - a.cv / a.kg; })[0], last = rivals.length - 1, tr = TRAITS[nm.trait];
  rivals[last] = { name: nm.name, trait: nm.trait, car: best.id, up: rivalUpgrades(best, Math.min(1, c.lvl + 0.2 + sea * 0.06)), skill: Math.min(0.996, c.skill + 0.01 + sea * 0.006 + tr.skill), nemesis: true };
}
// personalidad al volante: los agresivos apuran más la frenada; los de lluvia pierden menos agarre mojado
function applyTrait(r, opt) {
  if (r.trait === 'lluvia' && opt.rain) r.st.grip *= 1.12;
  if (r.trait === 'agresivo' && r.profile) for (var i = 0; i < r.profile.length; i++) r.profile[i] *= 1.012;
  if (r.trait === 'veterano') r.tyreDegK = 0.5; // cuida los neumáticos: se le degradan la mitad
  if (r.trait === 'agresivo') r.tyreDegK = 1.3; // y el agresivo los machaca
}

// ---------- datos para la pantalla nativa «Piloto» ----------
function nativePilot() {
  var p = pilot(), k = S.career.contract, t = k ? teamById(k.team) : null;
  return {
    name: p.name, num: p.num, helmet: p.helmet, lvl: p.lvl, xp: p.xp, xpNext: xpForLevel(p.lvl), pts: p.pts, rep: p.rep,
    stats: { races: p.races, wins: p.wins, podiums: p.podiums, titles: p.titles },
    skills: PILOT_SKILLS.map(function (s) { return { id: s.id, name: s.name, desc: s.desc, lvl: p.sk[s.id], max: SKILL_MAX }; }),
    contract: k ? { team: t.name, c1: t.c1, c2: t.c2, cls: CLASSES[k.cls].name, car: CARS[k.car].name, salary: k.salary, bonus: k.bonus, goal: k.goal, done: k.done, races: k.races, earned: k.earned, inUse: !!(S.current && S.current.car === k.car) } : null,
    offers: teamOffers(),
    nemeses: CLASS_ORDER.map(function (cls) { var nm = NEMESES[cls], h = h2hOf(nm.name), rc = S.nemesis[cls] || { w: 0, l: 0 }; return { cls: CLASSES[cls].name, name: nm.name, style: TRAITS[nm.trait].label, races: h.w + '–' + h.l, champs: rc.w + '–' + rc.l }; }),
    money: S.money, extra: pilotExtra()
  };
}
function nativePilotAction(a, x, y) {
  var p = pilot();
  if (a === 'skill') { var s = p.sk[x]; if (p.pts <= 0) return 'No te quedan puntos'; if (s >= SKILL_MAX) return 'Ya está al máximo'; p.sk[x] = s + 1; p.pts--; save(); return 'Hecho'; }
  if (a === 'name') { var nm = String(x || '').trim().slice(0, 20), bad = nameProblem(nm); if (bad) return bad; netSetName(nm); return 'Hecho'; } // v6.9: también en la nube si allí eras «Tú»
  if (a === 'num') { var n = Math.max(1, Math.min(99, parseInt(x, 10) || 7)); p.num = n; if (S.career.contract) { var o = S.owned[S.career.contract.car]; if (o && o.custom) o.custom.num = n; } save(); return 'Hecho'; }
  if (a === 'helmet') { p.helmet = [x || p.helmet[0], y || p.helmet[1]]; save(); return 'Hecho'; }
  if (a === 'sign') return signTeam(x);
  if (a === 'leave') return leaveTeam(true);
  return '';
}

// pantalla web de respaldo (solo fuera de la app Android)
SCREENS.pilot = function scrPilot(root) {
  var d = nativePilot();
  root.innerHTML = topbar('Piloto', 'home') +
    '<div class="card col"><div class="cn">' + esc(d.name) + ' · #' + d.num + '</div><div class="meta">Nivel ' + d.lvl + ' (' + d.xp + '/' + d.xpNext + ' XP) · Reputación ' + d.rep + '/100 · Puntos: ' + d.pts + '</div></div>' +
    d.skills.map(function (k) { return '<div class="card"><div class="grow"><div class="cn">' + k.name + ' ' + '●'.repeat(k.lvl) + '○'.repeat(k.max - k.lvl) + '</div><div class="meta">' + k.desc + '</div></div><button class="btn small" data-sk="' + k.id + '"' + (d.pts && k.lvl < k.max ? '' : ' disabled') + '>+1</button></div>'; }).join('') +
    '<h3>Equipos</h3>' + d.offers.map(function (o) { return '<div class="card"><div class="grow"><div class="cn">' + esc(o.name) + ' <small>' + o.clsName + '</small></div><div class="meta">' + (o.open ? esc(o.carName) + ' · Sueldo ' + fmt(o.salary) + '/carrera · ' + esc(o.goal) + ' (' + fmt(o.bonus) + ')' : 'Necesitas ' + o.needRep + ' de reputación') + '</div></div>' + (o.signed ? '<span class="owned">Firmado</span>' : o.open && !d.contract ? '<button class="btn small" data-sign="' + o.id + '">Firmar</button>' : '') + '</div>'; }).join('');
  bindNav(root);
  root.querySelectorAll('[data-sk]').forEach(function (b) { b.onclick = function () { nativePilotAction('skill', b.dataset.sk); rerender(scrPilot, root); }; });
  root.querySelectorAll('[data-sign]').forEach(function (b) { b.onclick = function () { toast(nativePilotAction('sign', b.dataset.sign)); rerender(scrPilot, root); }; });
};

// ---------- hitos del piloto: retos con recompensa ----------
function nemWins() { var n = 0; for (var k in (S.nemesis || {})) n += S.nemesis[k].w; return n; }
var HITOS = [
  { id: 'r10', name: 'Primeros pasos', desc: 'Corre 10 carreras', goal: 10, val: function (p) { return p.races; }, xp: 100 },
  { id: 'r50', name: 'Habitual del circuito', desc: 'Corre 50 carreras', goal: 50, val: function (p) { return p.races; }, xp: 300 },
  { id: 'r150', name: 'Piloto de oficio', desc: 'Corre 150 carreras', goal: 150, val: function (p) { return p.races; }, xp: 800 },
  { id: 'w1', name: 'Primera victoria', desc: 'Gana una carrera', goal: 1, val: function (p) { return p.wins; }, xp: 80 },
  { id: 'w10', name: 'Ganador', desc: 'Gana 10 carreras', goal: 10, val: function (p) { return p.wins; }, xp: 300 },
  { id: 'w50', name: 'Leyenda', desc: 'Gana 50 carreras', goal: 50, val: function (p) { return p.wins; }, xp: 900 },
  { id: 'p10', name: 'Habitual del podio', desc: 'Sube 10 veces al podio', goal: 10, val: function (p) { return p.podiums; }, xp: 150 },
  { id: 'p50', name: 'Coleccionista de trofeos', desc: 'Sube 50 veces al podio', goal: 50, val: function (p) { return p.podiums; }, xp: 500 },
  { id: 't1', name: 'Campeón', desc: 'Gana un campeonato', goal: 1, val: function (p) { return p.titles; }, xp: 200 },
  { id: 't5', name: 'Pentacampeón', desc: 'Gana 5 campeonatos', goal: 5, val: function (p) { return p.titles; }, xp: 600 },
  { id: 't15', name: 'Dinastía', desc: 'Gana 15 campeonatos', goal: 15, val: function (p) { return p.titles; }, xp: 1500 },
  { id: 'cls3', name: 'Todoterreno', desc: 'Gana campeonatos de 3 categorías', goal: 3, val: function (p) { return Object.keys(p.clsWins || {}).length; }, xp: 300 },
  { id: 'cls9', name: 'Maestro de todas las clases', desc: 'Gana campeonatos de las 9 categorías', goal: 9, val: function (p) { return Object.keys(p.clsWins || {}).length; }, xp: 1500 },
  { id: 'pole5', name: 'Rey del sábado', desc: 'Consigue 5 poles', goal: 5, val: function (p) { return p.poles || 0; }, xp: 150 },
  { id: 'pole25', name: 'Especialista en clasificación', desc: 'Consigue 25 poles', goal: 25, val: function (p) { return p.poles || 0; }, xp: 500 },
  { id: 'fl10', name: 'Cronómetro', desc: 'Haz 10 vueltas rápidas en carrera', goal: 10, val: function (p) { return p.fl || 0; }, xp: 200 },
  { id: 'end1', name: 'Rey de la noche', desc: 'Gana una carrera de 24 horas', goal: 1, val: function (p) { return p.endWins || 0; }, xp: 400 },
  { id: 'rel10', name: 'Trabajo en equipo', desc: 'Haz 10 relevos', goal: 10, val: function (p) { return p.relays || 0; }, xp: 200 },
  { id: 'nem5', name: 'Azote de némesis', desc: 'Queda por delante de tus némesis en 5 campeonatos', goal: 5, val: function () { return nemWins(); }, xp: 400 },
  { id: 'rec10', name: 'Cazarrécords', desc: 'Ten récord de vuelta en 10 circuitos', goal: 10, val: function () { return Object.keys(S.records || {}).length; }, xp: 200 },
  { id: 'lvl10', name: 'Piloto curtido', desc: 'Llega al nivel 10 (premio: 8.000 €)', goal: 10, val: function (p) { return p.lvl; }, money: 8000 },
  { id: 'rep100', name: 'Estrella', desc: 'Llega a 100 de reputación (premio: 25.000 €)', goal: 100, val: function (p) { return p.rep; }, money: 25000 }
];
function checkHitos() {
  var p = pilot(), notes = []; p.hitos = p.hitos || {};
  for (var pass = 0; pass < 3; pass++) HITOS.forEach(function (h) {
    if (p.hitos[h.id] || h.val(p) < h.goal) return;
    p.hitos[h.id] = Date.now();
    if (h.xp) addXP(h.xp); if (h.money) { S.money += h.money; S.earned += h.money; }
    notes.push('🏅 Hito: ' + h.name + (h.xp ? ' (+' + h.xp + ' XP)' : ' (+' + fmt(h.money) + ')'));
  });
  if (notes.length) save();
  return notes;
}
function pilotExtra() {
  var p = pilot(), rec = [];
  for (var tid in (S.records || {})) {
    var info = (S.recInfo || {})[tid], t = (typeof getTrack === 'function') ? TRACKS.filter(function (x) { return x.id === tid.split('@')[0]; })[0] : null;
    rec.push({ track: (t ? t.name : tid) + (tid.indexOf('@') > 0 ? ' ×' + tid.split('@')[1] : ''), time: fmtT(S.records[tid]), car: info ? CARS[info.car].name : '', lane: info && LANE_NAMES[info.lane] ? LANE_NAMES[info.lane] : '' });
  }
  rec.sort(function (a, b) { return a.track < b.track ? -1 : 1; });
  return {
    ficha: { races: p.races, wins: p.wins, podiums: p.podiums, titles: p.titles, poles: p.poles || 0, fl: p.fl || 0, endWins: p.endWins || 0, relays: p.relays || 0, classes: Object.keys(p.clsWins || {}).map(function (k) { return CLASSES[k].name; }).join(', ') },
    hitos: HITOS.map(function (h) { var v = h.val(p); return { name: h.name, desc: h.desc, cur: Math.min(v, h.goal), goal: h.goal, done: !!(p.hitos || {})[h.id], reward: h.xp ? '+' + h.xp + ' XP' : '+' + fmt(h.money) }; }),
    palmares: (p.pal || []).slice(0, 40).map(function (x) { return { text: (x.pos === 1 ? '🥇 ' : x.pos === 2 ? '🥈 ' : '🥉 ') + x.n, sub: 'Temporada ' + x.s + ' · ' + x.car + ' · ' + x.cls }; }),
    records: rec
  };
}
