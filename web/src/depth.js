// ===== Profundidad del campeonato (v4.4): formatos, sucesos, rival directo, desarrollo de rivales, noticias =====
var FORMATS = {
  normal: { label: '', desc: '' },
  sprint: { label: 'Sprint', desc: 'Carrera corta: algo más de media distancia, mitad de puntos y 60 % del premio.' },
  reverse: { label: 'Parrilla invertida', desc: 'Sin clasificación: la general al revés decide la salida. El líder sale el último.' },
  double: { label: 'Doble puntuación', desc: 'Última carrera: los puntos valen el doble.' },
  two: { label: 'Dos compuestos', desc: 'Obligatorio usar dos compuestos de seco distintos (blando, medio o duro): hay que parar en boxes. Si no, +20 s. Si llueve, no se aplica.' }
};
function ensureDepth(cur) {
  if (!cur || cur.fmt) return;
  var c = champById(cur.champ), n = c.tracks.length, f = c.tracks.map(function () { return 'normal'; });
  if (!c.quick && !c.timed && n >= 3) {
    f[n - 1] = 'double';
    if (n >= 4) f[1 + Math.floor(Math.random() * (n - 2))] = 'reverse';
    if (n >= 4 && c.laps >= 8) { var cd2 = []; for (var j = 1; j < n - 1; j++) if (f[j] === 'normal') cd2.push(j); if (cd2.length) f[cd2[Math.floor(Math.random() * cd2.length)]] = 'two'; } // v6.10
    if (n >= 5) { var cand = []; for (var i = 1; i < n - 1; i++) if (f[i] === 'normal') cand.push(i); if (cand.length) f[cand[Math.floor(Math.random() * cand.length)]] = 'sprint'; }
  }
  cur.fmt = f; cur.news = cur.news || []; cur.mods = null; cur.event = null; cur.evRace = -1;
}
function roundFmt(cur) { ensureDepth(cur); return (cur.fmt && cur.fmt[cur.race]) || 'normal'; }
function roundPtsMul(cur) { var f = roundFmt(cur); return f === 'double' ? 2 : f === 'sprint' ? 0.5 : 1; }
function roundPrizeMul(cur) { return roundFmt(cur) === 'sprint' ? 0.6 : 1; }
function roundLaps(cur, c) {
  var L = c.laps;
  // v6.20: si el circuito se ha tenido que agrandar para que no se crucen las pistas, se corren menos vueltas
  if (L && L < 900 && cur && c.tracks && c.tracks[cur.race]) { try { var tid = c.tracks[cur.race], t = getTrack(tid), want = +(String(tid).split('@')[1] || 1), k = (t.def.scale || 1) / want; if (k > 1.15) L = Math.max(3, Math.round(L / k)); } catch (e) { } }
  return roundFmt(cur) === 'sprint' ? Math.max(3, Math.round(L * 0.55)) : L;
}
// parrilla invertida: la general al revés (sin clasificación)
// modo Club: sin clasificación; en cada manga todos rotan de carril
function clubGrid(cur) {
  var ent = cur.pts.length, lanes = [], order = [];
  for (var e = 0; e < ent; e++) { lanes.push((e + cur.race) % 4); order.push(e); }
  cur.quali = { times: order.map(function () { return 0; }), order: order, lanes: lanes, picking: false, grid: false, club: true };
}
function reverseGrid(cur) {
  var c = champById(cur.champ), ent = cur.pts.length;
  var idx = [0]; for (var i = 1; i < ent; i++) idx.push(i);
  // cur.pts y las entradas de carrera comparten índice: 0 = tú, i = rival i-1
  var ptsOf = function (e) { return cur.pts[e]; };
  var order = idx.sort(function (a, b) { return ptsOf(a) - ptsOf(b) || (a === 0 ? -1 : 1); });
  var lanes = idx.map(function () { return 0; });
  order.forEach(function (e, k) { lanes[e] = c.digital ? k % 2 : Math.min(3, k); });
  cur.quali = { times: order.map(function () { return 0; }), order: order, lanes: lanes, picking: false, grid: !!c.digital, reverse: true };
  save();
}
// rival directo: el que está más cerca de ti en puntos
function nemesisOf(cur) {
  var me = cur.pts[0], best = null;
  cur.rivals.forEach(function (r, i) { if (r.mate) return; var pv = cur.pts[i + 1], d = Math.abs(pv - me); if (!best || d < best.d || (d === best.d && pv > best.p)) best = { i: i, d: d, p: pv }; });
  return best ? { name: cur.rivals[best.i].name, diff: best.p - me } : null;
}
// ---- sucesos antes de la carrera ----
var EVENTS = [
  { id: 'engine', title: 'Motor recién rodado', text: 'Tu mecánico tiene un motor con más vueltas. Corre más, pero castiga neumáticos y trencillas.', a: 'Montarlo', ad: '+4 % de potencia, 40 % más desgaste', b: 'Mejor no' },
  { id: 'press', title: 'Rueda de prensa', text: 'Un periodista te pregunta por {riv}.', a: 'Picarle', ad: '+{cash} de patrocinadores; {riv} correrá más agresivo y fallará más', b: 'Respeto total' },
  { id: 'tyres', title: 'Previsión cambiante', text: 'Puedes montar neumáticos de lluvia para esta carrera.', a: 'Neumáticos de lluvia ({cost})', ad: '+8 % de agarre si llueve, −4 % si está seco', b: 'Los de siempre' },
  { id: 'bet', title: 'Apuesta local', text: 'Un patrocinador de la zona te ofrece {cash} si acabas entre los {top} primeros.', a: 'Aceptar', ad: 'Si no lo consigues, pagas la mitad', b: 'Rechazar' },
  { id: 'braid', title: 'Chispas en el calentamiento', text: 'Las trencillas chispean más de la cuenta.', a: 'Cambiarlas ({cost})', ad: 'Trencillas nuevas', b: 'Correr así', bd: 'Se desgastarán un 25 % más' },
  { id: 'practice', title: 'Pista libre', text: 'Puedes alquilar el circuito una hora para conocerlo mejor.', a: 'Alquilarlo ({cost})', ad: '+2,5 % de agarre en esta carrera', b: 'No hace falta' }
];
function rollEvent(cur) {
  ensureDepth(cur);
  if (cur.evRace === cur.race) return;
  cur.evRace = cur.race; cur.event = null; cur.mods = null;
  var c = champById(cur.champ);
  if (c.quick || cur.race === 0 || Math.random() > 0.65) { save(); return; }
  var ev = EVENTS[Math.floor(Math.random() * EVENTS.length)], riv = cur.rivals.filter(function (r) { return !r.mate; });
  var rv = riv[Math.floor(Math.random() * riv.length)], base = Math.max(100, c.prize || 300);
  var vals = { riv: rv ? rv.name : 'un rival', cash: Math.round(base * 0.35 / 10) * 10, cost: Math.round(base * 0.25 / 10) * 10, top: c.digital ? 4 : 2 };
  if (ev.id === 'braid') vals.cost = maintCost(CARS[cur.car], 'braid');
  var fill = function (t) { return (t || '').replace(/\{(\w+)\}/g, function (m, k) { return k === 'cash' || k === 'cost' ? fmt(vals[k]) : vals[k]; }); };
  cur.event = { id: ev.id, title: ev.title, text: fill(ev.text), a: fill(ev.a), ad: fill(ev.ad), b: fill(ev.b), bd: fill(ev.bd || ''), vals: vals };
  save();
}
function chooseEvent(cur, pickA) {
  var ev = cur.event; if (!ev) return '';
  var v = ev.vals, m = {}, note = '';
  if (pickA) {
    if (ev.id === 'engine') { m.pow = 1.04; m.wear = 1.4; note = 'Montas el motor rodado.'; }
    if (ev.id === 'press') { m.provoke = v.riv; S.money += v.cash; S.earned += v.cash; note = 'Picas a ' + v.riv + ' en la prensa (+' + fmt(v.cash) + ').'; }
    if (ev.id === 'tyres') { if (S.money < v.cost) return 'No te llega el dinero'; S.money -= v.cost; m.wet = true; note = 'Montas neumáticos de lluvia.'; }
    if (ev.id === 'bet') { m.bet = { cash: v.cash, top: v.top }; note = 'Aceptas la apuesta: entre los ' + v.top + ' primeros.'; }
    if (ev.id === 'braid') { if (S.money < v.cost) return 'No te llega el dinero'; S.money -= v.cost; S.owned[cur.car].wear.braid = 0; note = 'Trencillas nuevas.'; }
    if (ev.id === 'practice') { if (S.money < v.cost) return 'No te llega el dinero'; S.money -= v.cost; m.grip = 1.025; note = 'Entrenas en pista libre.'; }
  } else {
    if (ev.id === 'braid') m.braidWear = 1.25;
    note = ev.b + '.';
  }
  cur.mods = m; cur.event = null; cur.news.unshift(note); cur.news = cur.news.slice(0, 8); save();
  return note;
}
// se aplican al empezar la carrera
function applyRaceMods(cur) {
  var m = cur.mods || {}, p = R.player, c = champById(cur.champ);
  if (m.pow) { p.st.vmax *= m.pow; p.st.kAcc *= m.pow; }
  if (m.grip) p.st.grip *= m.grip;
  if (m.wet) p.st.grip *= R.rain ? 1.08 : 0.96;
  if (m.provoke) R.racers.forEach(function (r) {
    if (r.name !== m.provoke) return;
    r.skill = Math.min(0.997, (r.skill || 0.9) + 0.01); r.mistakeMul = (r.mistakeMul || 1) * 1.6;
    if (r.profiles) { r.profiles = R.track.lanes.map(function (L) { return aiProfile(L, r.st, r.skill); }); r.profile = r.profiles[r.lane]; }
  });
  var nem = nemesisOf(cur); R.nemesis = nem ? nem.name : null;
  var laps = roundLaps(cur, c);
  if (!c.timed && laps !== R.laps) { R.laps = laps; R.racers.forEach(function (r) { r.raceLaps = laps; }); }
}
// tras la carrera: rival directo, apuesta, desarrollo de rivales y noticias. Devuelve líneas de dinero extra.
function depthAfterRace(cur, c, pos, p, myPos, abandon) {
  var extras = [], m = cur.mods || {};
  if (!c.quick && !abandon) {
    if (R.nemesis) {
      var nr = R.racers.filter(function (r) { return r.name === R.nemesis; })[0];
      if (nr && pos.indexOf(p) < pos.indexOf(nr)) { var b = Math.round((c.prize || 300) * 0.15 / 10) * 10; S.money += b; S.earned += b; extras.push({ label: 'Has batido a tu rival directo, ' + R.nemesis, amount: b }); cur.news.unshift('Vences a ' + R.nemesis + ', tu rival directo.'); }
      else if (nr) cur.news.unshift(R.nemesis + ' te gana el duelo directo.');
    }
    if (m.bet) {
      if (myPos <= m.bet.top) { S.money += m.bet.cash; S.earned += m.bet.cash; extras.push({ label: 'Apuesta local ganada', amount: m.bet.cash }); }
      else { var lose = Math.round(m.bet.cash / 2); S.money -= lose; extras.push({ label: 'Apuesta local perdida', amount: -lose }); }
    }
    // dos rivales mejoran su coche entre carreras
    shuffle(cur.rivals.filter(function (r) { return !r.mate; })).slice(0, 2).forEach(function (r) {
      var car = CARS[r.car], tot = upgradeTotal(r.up); if (tot >= car.pot) return;
      var opts = UPGRADES.filter(function (u) { return (r.up[u.id] || 0) < UPG_MAX; }); if (!opts.length) return;
      var u = opts[Math.floor(Math.random() * opts.length)]; r.up[u.id] = (r.up[u.id] || 0) + 1;
      cur.news.unshift(r.name + ' mejora: ' + u.name.toLowerCase() + ' a nivel ' + r.up[u.id] + '.');
    });
  }
  cur.mods = null; cur.event = null; cur.news = cur.news.slice(0, 8);
  return extras;
}
