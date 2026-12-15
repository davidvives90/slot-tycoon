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
  var p = pilot(), ups = 0; p.xp += Math.max(0, Math.round(n));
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
  S.owned[car.id] = { up: rivalUpgrades(car, 0.55), spent: 0, setup: {}, wear: { tyre: 0, braid: 0 }, custom: { num: p.num, c1: t.c1, c2: t.c2 }, team: t.id };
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
  if (myPos === 1) p.titles++;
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
  GT: { name: 'Marco Bellini', trait: 'agresivo' }, PRO: { name: 'Hélène Durand', trait: 'lluvia' }, F: { name: 'Max Steiner', trait: 'metodico' }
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
    money: S.money
  };
}
function nativePilotAction(a, x, y) {
  var p = pilot();
  if (a === 'skill') { var s = p.sk[x]; if (p.pts <= 0) return 'No te quedan puntos'; if (s >= SKILL_MAX) return 'Ya está al máximo'; p.sk[x] = s + 1; p.pts--; save(); return 'Hecho'; }
  if (a === 'name') { var nm = String(x || '').trim().slice(0, 18); if (!nm) return 'Escribe un nombre'; p.name = nm; save(); return 'Hecho'; }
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
