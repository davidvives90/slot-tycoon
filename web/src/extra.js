// ===== EXTRAS: equipo, segunda mano, temporadas, logros, reto diario, fantasmas, podio, fotos =====

// ---------- equipo ----------
var DRIVER_POOL = [
  { name: 'Rubén «Rayo» Gas', skill: 0.9, pay: 0.08 }, { name: 'Laia Freixas', skill: 0.93, pay: 0.11 }, { name: 'Óscar Tirado', skill: 0.95, pay: 0.15 },
  { name: 'Sofía Arnau', skill: 0.965, pay: 0.19 }, { name: 'Mateo Brío', skill: 0.975, pay: 0.24 }, { name: 'Valeria Ponce', skill: 0.985, pay: 0.3 }
];
var STAFF = {
  mech: [{ label: 'Sin mecánico', pay: 0 }, { label: 'Mecánico (−30 % desgaste, boxes un 25 % más rápidos)', pay: 0.03 }, { label: 'Jefe de mecánicos (−50 % desgaste, boxes un 50 % más rápidos)', pay: 0.06 }],
  eng: [{ label: 'Sin ingeniero', pay: 0 }, { label: 'Ingeniero (−12 % en mejoras y recambios, +1 % de agarre con sus reglajes)', pay: 0.03 }, { label: 'Ingeniero jefe (−25 % en mejoras y recambios, +2 % de agarre)', pay: 0.06 }]
};
function engDiscount() { return [1, 0.88, 0.75][S.team.eng || 0]; }
// sueldos por carrera: porcentaje del premio al ganador de esa competición
function teamWages(c) {
  if (!c || c.friendly) return 0;
  var f = (S.team.driver ? S.team.driver.pay : 0) + STAFF.mech[S.team.mech || 0].pay + STAFF.eng[S.team.eng || 0].pay;
  return Math.round(c.prize * f * seasonPrize() / 10) * 10;
}
SCREENS.team = function scrTeam(root) {
  var t = S.team, ref = refPrize();
  root.innerHTML = topbar('Mi equipo', 'home') +
    '<p class="hint">Los sueldos se cobran en cada carrera de campeonato, como porcentaje del premio al ganador. Referencia actual: ' + fmt(ref) + ' por victoria.</p>' +
    '<h3>Segundo piloto</h3><div class="meta">Corre con otro de tus coches válidos para el campeonato (sustituye a un rival). Te llevas el 50 % de sus premios.</div><div id="drv"></div>' +
    '<h3>Taller</h3><div id="mech"></div><h3>Ingeniería</h3><div id="eng"></div>';
  bindNav(root);
  var drv = root.querySelector('#drv');
  if (t.driver) {
    var d0 = el('<div class="card sel"><div class="grow"><div class="cn">🤝 ' + esc(t.driver.name) + '</div><div class="meta">Nivel ' + Math.round((t.driver.skill - 0.85) * 1000) / 10 + ' · Sueldo ' + Math.round(t.driver.pay * 100) + ' % (~' + fmt(ref * t.driver.pay) + ')</div></div><button class="btn small danger">Despedir</button></div>');
    d0.querySelector('button').onclick = function () { confirmBox('¿Despedir a ' + esc(t.driver.name) + '?', function () { t.driver = null; save(); rerender(scrTeam, root); }); };
    drv.appendChild(d0);
  }
  DRIVER_POOL.forEach(function (d, di) {
    if (t.driver && t.driver.name === d.name) return;
    var fee = Math.round(ref * d.pay * 2 / 10) * 10;
    var c = el('<div class="card"><div class="grow"><div class="cn">' + esc(d.name) + '</div><div class="meta">Nivel ' + '★'.repeat(di + 1) + '☆'.repeat(Math.max(0, 5 - di)) + ' · Sueldo ' + Math.round(d.pay * 100) + ' % (~' + fmt(ref * d.pay) + ') · Fichaje ' + fmt(fee) + '</div></div><button class="btn small"' + (S.money < fee ? ' disabled' : '') + '>Fichar</button></div>');
    c.querySelector('button').onclick = function () { S.money -= fee; t.driver = d; save(); sfx('buy'); checkAch('team'); rerender(scrTeam, root); };
    drv.appendChild(c);
  });
  ['mech', 'eng'].forEach(function (k) {
    var box = root.querySelector('#' + k);
    STAFF[k].forEach(function (st, lv) {
      var c = el('<div class="card' + ((t[k] || 0) === lv ? ' sel' : '') + '"><div class="grow"><div class="cn">' + st.label + '</div><div class="meta">' + (st.pay ? 'Sueldo ' + Math.round(st.pay * 100) + ' % (~' + fmt(ref * st.pay) + ' por carrera)' : 'Gratis') + '</div></div>' + ((t[k] || 0) === lv ? '<span class="owned">Contratado</span>' : '<button class="btn small">Elegir</button>') + '</div>');
      var b = c.querySelector('button'); if (b) b.onclick = function () { t[k] = lv; save(); sfx('click'); rerender(scrTeam, root); };
      box.appendChild(c);
    });
  });
};
function refPrize() {
  var best = CHAMPS[0];
  CHAMPS.forEach(function (c) { if (champUnlocked(c) && c.prize > best.prize) best = c; });
  return Math.round(best.prize * seasonPrize());
}

// ---------- mercado de segunda mano (cambia cada día) ----------
function todayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function hashStr(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function market() {
  var k = todayKey() + '_' + S.season + '_2';
  if (S.market && S.market.key === k) return S.market;
  var rnd = seeded(hashStr(k) % 2147483646 + 1), items = [];
  var pool = CARS.filter(function (c) { return CLASS_ORDER.indexOf(c.cls) <= Math.max(1, CLASS_ORDER.indexOf(highestClass()) + 1); });
  for (var i = 0; i < 7; i++) {
    var car = pool[Math.floor(rnd() * pool.length)], frac = rnd() * 0.7, up = rivalUpgrades(car, frac);
    var wear = { tyre: Math.round(rnd() * 70) / 100, braid: Math.round(rnd() * 70) / 100 };
    var upVal = 0; UPGRADES.forEach(function (u) { for (var l = 0; l < up[u.id]; l++) upVal += upgCost(car, u.id, l); });
    var price = Math.round((car.price * (0.45 + rnd() * 0.25) + upVal * 0.4) / 50) * 50;
    items.push({ car: car.id, up: up, wear: wear, price: price, nv: car.price + upVal, sold: false });
  }
  S.market = { key: k, items: items }; save();
  return S.market;
}
function highestClass() { var h = 'CLA'; Object.keys(S.owned).forEach(function (id) { if (CLASS_ORDER.indexOf(CARS[id].cls) > CLASS_ORDER.indexOf(h)) h = CARS[id].cls; }); return h; }
function renderMarket(list, root) {
  var m = market();
  list.appendChild(el('<p class="hint">Coches de ocasión con mejoras y desgaste. La oferta cambia cada día.</p>'));
  m.items.forEach(function (it) {
    var car = CARS[it.car], own = !!S.owned[it.car], lv = upgradeTotal(it.up);
    var d = el('<div class="card car">' + carIcon(car, true) + '<div class="grow"><div class="cn">' + esc(car.name) + ' <small>' + CLASSES[car.cls].name + '</small></div>' +
      '<div class="meta">Mejoras: ' + lv + ' niveles · Neum. ' + Math.round(it.wear.tyre * 100) + ' % · Trenc. ' + Math.round(it.wear.braid * 100) + ' % gastado</div>' + bars(carStats(car, it.up, null, it.wear)) +
      '<div class="meta tiny">Nuevo con esas mejoras: ' + fmt(it.nv || car.price) + '</div></div><div class="buy">' + (it.sold ? '<span class="owned">Vendido</span>' : own ? '<span class="owned">Ya lo tienes</span>' : '<div class="price">' + fmt(it.price) + '</div><button class="btn small"' + (S.money < it.price ? ' disabled' : '') + '>Comprar</button>') + '</div></div>');
    var b = d.querySelector('button');
    if (b) b.onclick = function () {
      confirmBox('¿Comprar este <b>' + esc(car.name) + '</b> de ocasión por ' + fmt(it.price) + '?', function () {
        S.money -= it.price; it.sold = true;
        S.owned[it.car] = { up: JSON.parse(JSON.stringify(it.up)), spent: Math.round(it.price * 0.3), setup: {}, wear: JSON.parse(JSON.stringify(it.wear)), custom: null };
        S.active = it.car; save(); sfx('buy'); toast('¡Comprado!'); checkAch('buy'); rerender(SCREENS.dealer, root);
      });
    };
    list.appendChild(d);
  });
}

// ---------- temporadas ----------
function canNewSeason() { return !S.current && S.results.f1 && S.results.f1 <= 3; }
function newSeason() {
  confirmBox('<b>Temporada ' + (S.season + 1) + '</b><br>Los campeonatos vuelven a bloquearse y empiezas de nuevo la escalera, pero los rivales serán más rápidos y llevarán más mejoras. Los premios suben un 25 %. Conservas coches, dinero y equipo.', function () {
    var cm = careerSeasonEnd(); S.season++; S.results = {}; save(); checkAch('season'); show('home'); toast('¡Temporada ' + S.season + '!' + (cm ? ' ' + cm : ''));
  }, 'Empezar');
}

// ---------- logros ----------
var ACH = [
  { id: 'win1', name: 'Primera victoria', desc: 'Gana una carrera de campeonato', r: 500 },
  { id: 'clean', name: 'Guante blanco', desc: 'Gana una carrera sin salirte ni una vez', r: 1000 },
  { id: 'champ', name: 'Campeón', desc: 'Gana un campeonato', r: 2000 },
  { id: 'mono', name: 'Rey de la monomarca', desc: 'Gana un campeonato monomarca', r: 3000 },
  { id: 'kart', name: 'Escuela de karting', desc: 'Gana la Copa Karting', r: 1500 },
  { id: 'nomag', name: 'Sin red', desc: 'Gana una carrera sin imán', r: 1500 },
  { id: 'rain', name: 'Pies de lluvia', desc: 'Gana una carrera con la pista mojada', r: 1500 },
  { id: 'night', name: 'Búho', desc: 'Gana una carrera de noche', r: 1500 },
  { id: 'pit', name: 'Estratega', desc: 'Gana una carrera con repostaje', r: 2500 },
  { id: 'ovt10', name: 'Tiburón digital', desc: 'Haz 10 adelantamientos en una carrera digital', r: 2000 },
  { id: 'pole', name: 'Pole position', desc: 'Consigue una pole en clasificación', r: 400 },
  { id: 'cars10', name: 'Coleccionista', desc: 'Ten 10 coches en el garaje', r: 3000 },
  { id: 'cars25', name: 'Museo del slot', desc: 'Ten 25 coches en el garaje', r: 15000 },
  { id: 'maxed', name: 'Al límite', desc: 'Usa todo el potencial de un coche', r: 1500 },
  { id: 'records', name: 'Recordman', desc: 'Marca récord en 20 circuitos', r: 8000 },
  { id: 'builder', name: 'Ingeniero de pistas', desc: 'Crea y guarda un circuito', r: 500 },
  { id: 'daily', name: 'Reto superado', desc: 'Supera un reto del día', r: 1000 },
  { id: 'ghost', name: 'Cazafantasmas', desc: 'Bate un fantasma importado de un amigo', r: 800 },
  { id: 'team', name: 'Jefe de equipo', desc: 'Ficha a un segundo piloto', r: 500 },
  { id: 'season', name: 'Otra temporada', desc: 'Empieza la temporada 2', r: 10000 }
];
function award(id) {
  if (S.ach[id]) return;
  var a = ACH.filter(function (x) { return x.id === id; })[0]; if (!a) return;
  S.ach[id] = todayKey(); S.money += a.r; S.earned += a.r; save();
  setTimeout(function () { toast('🏅 Logro: ' + a.name + ' (+' + fmt(a.r) + ')'); sfx('record'); }, 600);
}
function checkAch(type, d) {
  d = d || {};
  if (type === 'race' && !d.abandon) {
    if (d.pos === 1) { award('win1'); if (!d.offs) award('clean'); if (d.noMag) award('nomag'); if (d.rain) award('rain'); if (d.night) award('night'); if (d.tank) award('pit'); }
    if (d.digital && d.ovt >= 10) award('ovt10');
  }
  if (type === 'champ' && d.pos === 1) { award('champ'); if (d.c.model != null) award('mono'); if (d.c.id === 'kart') award('kart'); }
  if (type === 'pole') award('pole');
  if (type === 'team') award('team');
  if (type === 'season' && S.season >= 2) award('season');
  if (type === 'builder') award('builder');
  if (type === 'daily') award('daily');
  if (type === 'ghost') award('ghost');
  var n = Object.keys(S.owned).length; if (n >= 10) award('cars10'); if (n >= 25) award('cars25');
  for (var id in S.owned) if (upgradeTotal(S.owned[id].up) >= CARS[id].pot) { award('maxed'); break; }
  if (Object.keys(S.records).length >= 20) award('records');
}
SCREENS.ach = function (root) {
  var got = ACH.filter(function (a) { return S.ach[a.id]; }).length;
  root.innerHTML = topbar('Logros', 'home') + '<div class="statline">Conseguidos: <b>' + got + ' / ' + ACH.length + '</b></div><div id="list"></div>';
  bindNav(root);
  var list = root.querySelector('#list');
  ACH.forEach(function (a) {
    list.appendChild(el('<div class="card ach' + (S.ach[a.id] ? ' got' : '') + '"><div class="medal2">' + (S.ach[a.id] ? '🏅' : '🔒') + '</div><div class="grow"><div class="cn">' + a.name + '</div><div class="meta">' + a.desc + '</div></div><b class="pz">' + fmt(a.r) + '</b></div>'));
  });
};

// ---------- reto del día ----------
function dailyChallenge() {
  var k = todayKey(), rnd = seeded(hashStr('reto' + k) % 2147483646 + 1);
  var tracks = TRACKS.filter(function (t) { return !t.user && !t.digital && !t.hidden; });
  var cars = CARS.filter(function (c) { return c.cls !== 'CAM'; });
  for (var tries = 0; tries < 30; tries++) {
    var tid = tracks[Math.floor(rnd() * tracks.length)].id, car = cars[Math.floor(rnd() * cars.length)];
    var up = rivalUpgrades(car, 0.5), rain = rnd() < 0.3, night = rnd() < 0.3, dusk = !night && rnd() < 0.35;
    var rg = lapRange('m:' + car.id, tid, false);
    if (rg[0] >= 6.3 && rg[1] <= 19) {
      var key = k + tid + car.id;
      if (!dailyChallenge.cache || dailyChallenge.cache.key !== key)
        dailyChallenge.cache = { key: key, target: simLapTime(car, up, getTrack(tid), 1, 0.955, 3, function () { return 0.5; }, null, false) * (rain ? 1.06 : 1) };
      return { date: k, tid: tid, car: car.id, up: up, rain: rain, night: night, dusk: dusk, target: dailyChallenge.cache.target, reward: Math.round(CLASSES[car.cls].price * 0.25 / 50) * 50 + 500 };
    }
  }
  return { date: k, tid: 'judia', car: 0, up: {}, rain: false, night: false, target: 9, reward: 600 };
}
SCREENS.daily = function (root) {
  var dc = dailyChallenge(), st = S.daily[dc.date] || {};
  var car = CARS[dc.car], tr = getTrack(dc.tid);
  root.innerHTML = topbar('Reto del día', 'home') +
    '<div class="card"><div class="grow"><div class="meta">' + dc.date + '</div><div class="cn big">' + esc(tr.name) + '</div><div class="meta">' + (dc.rain ? '🌧 Lluvia · ' : '☀️ Seco · ') + (dc.night ? '🌙 Noche' : 'Día') + ' · 3 vueltas</div></div>' + miniMap(tr, 110, 70) + '</div>' +
    '<div class="card active-car">' + carIcon(car, true) + '<div class="grow"><div class="cn">' + esc(car.name) + '</div><div class="meta">Coche de préstamo con la mitad del potencial mejorado</div>' + bars(carStats(car, dc.up)) + '</div></div>' +
    '<div class="card col valuation"><div class="vrow"><span>Tiempo a batir</span><b>' + fmtT(dc.target) + '</b></div><div class="vrow"><span>Tu mejor vuelta hoy</span><b>' + fmtT(st.best) + '</b></div><div class="vrow"><span>Premio</span><b>' + (st.done ? 'Cobrado ✓' : fmt(dc.reward)) + '</b></div></div>' +
    '<button class="btn big" id="go">Intentarlo</button><p class="hint">Mismo reto para todo el mundo durante el día. Puedes repetirlo tantas veces como quieras.</p>';
  bindNav(root);
  root.querySelector('#go').onclick = function () { audioInit(); startSession('daily'); };
};
function finishDaily() {
  var dc = dailyChallenge(), best = R.player.bestLap, st = S.daily[dc.date] || (S.daily[dc.date] = {});
  if (best && (!st.best || best < st.best)) st.best = best;
  var won = best && best <= dc.target && !st.done;
  if (won) { st.done = true; S.money += dc.reward; S.earned += dc.reward; checkAch('daily'); }
  R = null; save(); show('daily');
  infoBox(best ? 'Mejor vuelta: <b>' + fmtT(best) + '</b><br>Objetivo: ' + fmtT(dc.target) + '<br>' + (won ? '¡Reto superado! <b>+' + fmt(dc.reward) + '</b>' : best <= dc.target ? 'Ya habías cobrado el premio de hoy.' : 'Te faltan ' + (best - dc.target).toFixed(3) + ' s. ¡Otra!') : 'Sin vuelta completada.');
}

// ---------- fantasmas compartibles ----------
function ghostCode(tid, lane, nm) {
  var gk = tid + '_' + lane + (nm ? '_nm' : ''), gh = S.ghosts[gk]; if (!gh) return null;
  var d = [], prev = 0; gh.s.forEach(function (v) { var q = Math.round(v * 1000); d.push(q - prev); prev = q; });
  var o = { v: 1, tid: tid, lane: lane, nm: nm ? 1 : 0, t: Math.round(gh.t * 1000), car: gh.car, d: d };
  var td = trackDef(tid); if (td && td.user) o.def = td;
  return 'SLOT1:' + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
}
function importGhost(code) {
  try {
    code = code.trim(); if (code.indexOf('SLOT1:') !== 0) throw 0;
    var o = JSON.parse(decodeURIComponent(escape(atob(code.slice(6)))));
    if (o.def && !trackDef(o.def.id)) { o.def.user = true; S.userTracks.push(o.def); TRACKS.push(o.def); }
    if (!trackDef(o.tid)) throw 0;
    var s = [], acc = 0; o.d.forEach(function (x) { acc += x; s.push(acc / 1000); });
    S.ghosts[o.tid + '_' + o.lane + (o.nm ? '_nm' : '')] = { t: o.t / 1000, car: o.car, s: s, imported: true };
    save(); return o;
  } catch (e) { return null; }
}
function shareGhostBox(tid, lane, nm) {
  var code = ghostCode(tid, lane, nm);
  if (!code) { toast('Aún no tienes fantasma en este circuito y carril'); return; }
  var m = modal('<p><b>Tu fantasma</b><br><small>Copia este código y mándalo. Tu amigo lo pega en «Cargar fantasma».</small></p><textarea id="gc" readonly>' + code + '</textarea><div class="row"><button class="btn ghost" id="gcl">Cerrar</button><button class="btn" id="gcp">Copiar</button></div>');
  var ta = m.querySelector('#gc'); ta.focus(); ta.select();
  m.querySelector('#gcl').onclick = function () { m.close(); };
  m.querySelector('#gcp').onclick = function () { ta.select(); try { document.execCommand('copy'); toast('Copiado'); } catch (e) { } if (navigator.clipboard) navigator.clipboard.writeText(code).then(function () { toast('Copiado'); }, function () { }); };
}
function importGhostBox(done) {
  var m = modal('<p><b>Cargar fantasma</b><br><small>Pega el código que te han pasado.</small></p><textarea id="gi" placeholder="SLOT1:…"></textarea><div class="row"><button class="btn ghost" id="gcl">Cancelar</button><button class="btn" id="gok">Cargar</button></div>');
  m.querySelector('#gcl').onclick = function () { m.close(); };
  m.querySelector('#gok').onclick = function () {
    var o = importGhost(m.querySelector('#gi').value);
    if (!o) { toast('Código no válido'); return; }
    m.close(); SCREENS.practice.tid = o.tid; SCREENS.practice.lane = o.lane; SCREENS.practice.nm = !!o.nm; toast('Fantasma cargado: ' + fmtT(o.t / 1000)); done();
  };
}

// ---------- podio animado ----------
function animatePodium(cvs, podium) {
  if (!cvs) return;
  var dpr = Math.min(2, window.devicePixelRatio || 1), W = cvs.clientWidth, H = cvs.clientHeight;
  cvs.width = W * dpr; cvs.height = H * dpr;
  var g2 = cvs.getContext('2d'); g2.scale(dpr, dpr);
  var conf = []; for (var i = 0; i < 90; i++) conf.push({ x: Math.random() * W, y: -Math.random() * H, v: 40 + Math.random() * 70, r: Math.random() * 6, c: ['#ffd54a', '#e53935', '#1e88e5', '#43a047', '#fff'][i % 5], w: 3 + Math.random() * 4 });
  var t0 = performance.now(), blocks = [[0, W * 0.5, 0.62], [1, W * 0.2, 0.45], [2, W * 0.8, 0.32]];
  function fr(ts) {
    if (!document.body.contains(cvs)) return;
    var t = (ts - t0) / 1000;
    var bg = g2.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b2030'); bg.addColorStop(1, '#0d0f14'); g2.fillStyle = bg; g2.fillRect(0, 0, W, H);
    // focos
    g2.globalCompositeOperation = 'lighter';
    [W * 0.2, W * 0.5, W * 0.8].forEach(function (x, k) { var gr = g2.createRadialGradient(x, 0, 5, x, H * 0.6, H * 0.8); gr.addColorStop(0, 'rgba(255,240,200,' + (0.12 + 0.05 * Math.sin(t * 2 + k)) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, H); });
    g2.globalCompositeOperation = 'source-over';
    blocks.forEach(function (b) {
      var p = podium[b[0]]; if (!p) return;
      var rise = Math.min(1, Math.max(0, (t - b[0] * 0.35) * 1.6)), bh = H * b[2] * rise, bw = W * 0.26, x = b[1] - bw / 2, y = H - bh;
      g2.fillStyle = ['#d4af37', '#c0c4c8', '#cd7f32'][b[0]]; g2.fillRect(x, y, bw, bh);
      g2.fillStyle = 'rgba(0,0,0,.25)'; g2.fillRect(x, y, bw, 6);
      g2.fillStyle = '#111'; g2.font = '900 ' + Math.round(bw * 0.3) + 'px "Saira Condensed",system-ui'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; if (bh > 40) g2.fillText(b[0] + 1, b[1], y + bh * 0.5);
      if (rise >= 1) {
        var car = CARS[p.car], a = ARCH[LIVERY[car.id][0]], ppm = Math.round(Math.min(bw * 0.9 / (a.W * 1.3), 70 / (a.L * 1.1)) * dpr);
        var sp = carSprite(car, ppm, p.me && S.owned[car.id] ? S.owned[car.id].custom : null);
        g2.save(); g2.translate(b[1], y - sp.w / dpr / 2 - 4 + Math.sin(t * 3 + b[0]) * 2); g2.rotate(-Math.PI / 2); g2.drawImage(sp.cv, -sp.w / dpr / 2, -sp.h / dpr / 2, sp.w / dpr, sp.h / dpr); g2.restore();
        g2.fillStyle = p.me ? '#ffd54a' : '#fff'; g2.font = '700 11px "Saira Condensed",system-ui'; g2.fillText(p.name.length > 14 ? p.name.split(' ')[0] : p.name, b[1], H - 8);
      }
    });
    conf.forEach(function (q) { q.y += q.v / 60; q.x += Math.sin(t * 3 + q.r) * 0.6; if (q.y > H) { q.y = -10; q.x = Math.random() * W; } g2.fillStyle = q.c; g2.save(); g2.translate(q.x, q.y); g2.rotate(t * 4 + q.r); g2.fillRect(-q.w / 2, -2, q.w, 4); g2.restore(); });
    if (t < 30) requestAnimationFrame(fr);
  }
  requestAnimationFrame(fr);
}

// ---------- fotos ----------
var PHOTO_KEY = 'slot_tycoon_photos';
function loadPhotos() { try { return JSON.parse(localStorage.getItem(PHOTO_KEY) || '[]'); } catch (e) { return []; } }
function takePhoto() {
  if (!cv) return;
  var c2 = document.createElement('canvas'), sc = Math.min(1, 720 / cv.width);
  c2.width = Math.round(cv.width * sc); c2.height = Math.round(cv.height * sc);
  var g2 = c2.getContext('2d'); if (R && R.is3d && G3) g2.drawImage(G3.canvas, 0, 0, c2.width, c2.height); g2.drawImage(cv, 0, 0, c2.width, c2.height);
  g2.fillStyle = 'rgba(0,0,0,.55)'; g2.fillRect(0, c2.height - 26, c2.width, 26);
  g2.fillStyle = '#fff'; g2.font = '700 13px "Saira Condensed",system-ui'; g2.fillText('SLOT RACING · ' + (R ? R.track.name : '') + ' · ' + todayKey(), 10, c2.height - 9);
  var ph = loadPhotos(); ph.unshift({ d: c2.toDataURL('image/jpeg', 0.78), t: todayKey(), n: R ? R.track.name : '' });
  while (ph.length > 12) ph.pop();
  try { localStorage.setItem(PHOTO_KEY, JSON.stringify(ph)); toast('📸 Foto guardada en la galería'); } catch (e) { toast('No queda espacio: borra fotos de la galería'); }
  var fl = $('photoFlash'); fl.className = 'on'; setTimeout(function () { fl.className = ''; }, 250);
}
SCREENS.gallery = function scrGal(root) {
  var ph = loadPhotos();
  root.innerHTML = topbar('Galería', 'home') + '<p class="hint">Haz fotos con 📸 durante la repetición o en pausa. Se guardan 12 como máximo' + (NATIVE ? '; con 📲 pasan a la galería del móvil' : '') + '.</p><div id="gal" class="gal"></div>';
  bindNav(root);
  var box = root.querySelector('#gal');
  if (!ph.length) box.innerHTML = '<p class="hint">Todavía no hay fotos.</p>';
  ph.forEach(function (p, i) {
    var d = el('<div class="ph"><img src="' + p.d + '"><div class="meta">' + esc(p.n) + ' · ' + p.t + '</div><div class="row">' + (NATIVE ? '<button class="btn small" data-dl="1">📲 Al móvil</button>' : '') + '<button class="btn small danger" data-del="1">🗑</button></div></div>');
    var dl = d.querySelector('[data-dl]'); if (dl) dl.onclick = function () { toast(nativePhoto(p.d, 'Slot Racing ' + p.n + ' ' + p.t) ? '📲 Guardada en la galería del móvil' : 'No se pudo guardar'); };
    d.querySelector('img').onclick = function () { var m = modal('<img src="' + p.d + '" style="width:100%;border-radius:8px"><p class="tiny">Mantén pulsada la imagen para guardarla, si tu móvil lo permite.</p><button class="btn" id="mOk" style="width:100%">Cerrar</button>'); m.querySelector('#mOk').onclick = function () { m.close(); }; };
    d.querySelector('[data-del]').onclick = function () { ph.splice(i, 1); localStorage.setItem(PHOTO_KEY, JSON.stringify(ph)); rerender(scrGal, root); };
    box.appendChild(d);
  });
};
