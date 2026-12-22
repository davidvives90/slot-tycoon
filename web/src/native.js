// ===== Puente con la app nativa (Kotlin). Si no hay app nativa (navegador), no hace nada. =====
var NATIVE = typeof SlotNative !== 'undefined' ? SlotNative : null;
(function () {
  if (!NATIVE) return;
  document.documentElement.classList.add('native');
  // vibración con el motor háptico del móvil
  vibrate = function (ms) { if (S && S.vibe) try { NATIVE.vibrate(Math.round(ms)); } catch (e) { } };
  // copia espejo de la partida en el almacenamiento de la app (sobrevive a borrar los datos del WebView)
  var _save = save;
  save = function () { _save(); try { NATIVE.saveState(JSON.stringify(S)); } catch (e) { } };
  // si el WebView perdió la partida pero la app tiene copia, se restaura
  try {
    if (!localStorage.getItem(SAVE_KEY)) {
      var m = NATIVE.loadMirror();
      if (m && m.length > 2) localStorage.setItem(SAVE_KEY, m); // boot() la cargará
    }
  } catch (e) { }
})();
// la app nativa llama a esto al importar una copia de seguridad
window.nativeImportSave = function (json) {
  try { JSON.parse(json); localStorage.setItem(SAVE_KEY, json); location.reload(); return true; } catch (e) { return false; }
};
window.nativeSaveSummary = function () {
  return JSON.stringify({ money: S.money, season: S.season || 1, cars: Object.keys(S.owned).length, titles: Object.keys(S.results).filter(function (k) { return S.results[k] === 1; }).length, earned: S.earned || 0 });
};
function nativePhoto(dataUrl, name) {
  if (!NATIVE) return false;
  try { return NATIVE.savePhoto(dataUrl, name || 'SlotRacing'); } catch (e) { return false; }
}

// ===== Pantallas nativas (Compose). El motor sigue siendo la fuente de verdad del estado =====
var NATIVE_SCREENS = { dealer: 1, garage: 1 };
if (NATIVE) {
  var _webShow = show;
  // abre una pantalla web aunque exista versión nativa (p. ej. el mercado de ocasión)
  window.nativeOpenWeb = function (name, opts) {
    opts = opts || {};
    if (opts.tab) dealerTab = opts.tab;
    if (opts.back) setupBack = opts.back;
    window.NATIVE_ON = false; _webShow(name);
    if (opts.paint != null) customize(opts.paint, function () { _webShow('garage'); });
    return true;
  };
  window.NATIVE_ARG = {};
  show = function (name, arg) {
    if (NATIVE_SCREENS[name] && NATIVE.hasNativeScreen && NATIVE.hasNativeScreen(name)) {
      // el campeonato necesita sus pasos web (patrocinador, elección de carril) antes de la pantalla nativa
      if ((name === 'champ' || name === 'sponsor') && S.current) repairSponsor(S.current);
      if (name === 'champ' && S.current && S.current.offers && S.current.sponsor === undefined) name = 'sponsor';
      else if (name === 'champ' && S.current && S.current.quali && S.current.quali.picking) name = 'quali';
      if (!NATIVE.hasNativeScreen(name)) { _webShow(name, arg); return; }
      try {
        NATIVE_ARG[name] = arg;
        if (screen === 'race' || screen === 'result') _webShow('home'); // debajo queda el menú, no la pista congelada
        window.NATIVE_ON = true; NATIVE.openScreen(name); return;
      } catch (e) { }
    }
    _webShow(name, arg);
  };
  // al volver de una pantalla nativa se repinta la web (dinero, coche activo…)
  window.nativeScreenClosed = function () { window.NATIVE_ON = false; if (screen && screen !== 'race' && SCREENS[screen]) _webShow(screen); };
  // atrás desde una pantalla nativa: vuelve al menú principal (también nativo)
  window.nativeBack = function () { show('home'); return true; };
}

function nativeBars(car, up, wear) { var b = statBars(carStats(car, up || {}, null, wear)); return [Math.round(b.vel), Math.round(b.acc), Math.round(b.agr)]; }

// catálogo fijo: coches y clases (se manda una vez al arrancar)
function nativeCatalog() {
  return {
    classes: CLASS_ORDER.map(function (c) { return { id: c, name: CLASSES[c].name }; }),
    cars: CARS.map(function (c) {
      return { id: c.id, name: c.name, year: c.year, cls: c.cls, cv: c.cv, kg: c.kg, pot: c.pot, price: c.price, pc: powerCat(c), mono: MONO_MODELS[c.id] || null, bars: nativeBars(c, {}) };
    })
  };
}
// estado de la partida que necesitan las pantallas nativas
function nativeState() {
  return {
    money: S.money,
    active: S.active == null ? -1 : S.active,
    inChamp: S.current ? S.current.car : -1,
    favs: Object.keys(S.fav || {}).map(Number),
    owned: Object.keys(S.owned).map(Number).map(function (id) {
      var o = S.owned[id];
      var mo = motorOf(CARS[id], o.up); return { id: id, rented: !!o.rented, used: upgradeTotal(o.up), cv: cvEff(CARS[id], o.up), kg: kgEff(CARS[id], o.up), motor: mo.brand + ' ' + mo.name, tyre: o.wear.tyre || 0, braid: o.wear.braid || 0, value: carValue(id), bars: nativeBars(CARS[id], o.up, o.wear) };
    })
  };
}
// acciones que pide la app nativa; devuelven {ok, msg, state}
function nativeAction(a, id) {
  var car = CARS[id], msg = '';
  if (a === 'buy') {
    if (S.owned[id]) return { ok: false, msg: 'Ya lo tienes', state: nativeState() };
    if (S.money < car.price) return { ok: false, msg: 'No te llega el dinero', state: nativeState() };
    S.money -= car.price; S.owned[id] = { up: {}, spent: 0, setup: {}, wear: { tyre: 0, braid: 0 }, custom: null };
    UPGRADES.forEach(function (u) { S.owned[id].up[u.id] = 0; });
    S.active = id; sfx('buy'); msg = '¡' + car.name + ' comprado!'; save(); checkAch('buy');
    // v6.9: aviso si aún no tienes ningún campeonato de su categoría (p. ej. comprar un Fórmula sin haber desbloqueado sus campeonatos)
    var cc = CHAMPS.filter(function (x) { return x.cls === car.cls && !x.hidden && !x.quick && (x.model == null || x.model === id); });
    if (cc.length && !cc.some(champUnlocked)) { var first = cc.filter(function (x) { return x.req && champUnlocked(champById(x.req)); })[0] || cc[0]; msg += ' Aún no tienes campeonatos de su categoría: para el primero, «' + first.name + '», acaba en el podio de «' + (first.req ? champById(first.req).name : '') + '». Mientras, puedes usarlo en carreras rápidas, entrenamientos y online.'; }
  } else if (a === 'fav') {
    S.fav = S.fav || {}; if (S.fav[id]) delete S.fav[id]; else S.fav[id] = 1; save();
  } else if (a === 'use') {
    if (!S.owned[id]) return { ok: false, msg: '', state: nativeState() };
    S.active = id; save(); msg = car.name + ' es tu coche activo';
  } else if (a === 'sell') {
    if (!S.owned[id]) return { ok: false, msg: '', state: nativeState() };
    if (S.owned[id].rented) return { ok: false, msg: 'Es de alquiler: se devuelve al acabar el campeonato', state: nativeState() };
    if (S.owned[id].team) return { ok: false, msg: 'Es el coche de tu equipo: se devuelve al acabar el contrato', state: nativeState() };
    if (S.current && S.current.car === id) return { ok: false, msg: 'Lo estás usando en un campeonato', state: nativeState() };
    var v = carValue(id); S.money += v; delete S.owned[id];
    if (S.active === id) S.active = Object.keys(S.owned).length ? Number(Object.keys(S.owned)[0]) : null;
    sfx('buy'); save(); msg = 'Vendido por ' + fmt(v);
  } else if (a === 'shop') {
    if (S.owned[id]) { S.active = id; save(); }
  }
  return { ok: true, msg: msg, state: nativeState() };
}
// dibujo del coche (con su decoración personalizada si es tuyo) como PNG
function nativeCarIcon(id, w, h) {
  var car = CARS[id], a = ARCH[LIVERY[car.id][0]], cv2 = document.createElement('canvas');
  cv2.width = w; cv2.height = h;
  var g = cv2.getContext('2d'), ppm = Math.min((w - 8) / (a.L * 1.1), (h - 8) / (a.W * 1.3));
  var cu = S.owned[id] && S.owned[id].custom || null, sp = carSprite(car, Math.round(ppm), cu);
  g.save(); g.translate(w / 2 + 3, h / 2 + 4); g.globalAlpha = 0.35; g.filter = 'blur(3px)'; g.drawImage(sp.sil, -sp.w / 2, -sp.h / 2); g.restore();
  g.drawImage(sp.cv, (w - sp.w) / 2, (h - sp.h) / 2);
  return cv2.toDataURL('image/png');
}
if (NATIVE && NATIVE.setCatalog) window.addEventListener('load', function () { try { NATIVE.setCatalog(JSON.stringify(nativeCatalog())); } catch (e) { } });

// ===== Taller y campeonatos nativos (v4.2) =====
NATIVE_SCREENS.shop = 1; NATIVE_SCREENS.champs = 1;
// v6.8.1: el taller abierto desde un campeonato trabaja sobre el coche del campeonato, no sobre el activo
var SHOP_CAR = null;
var SPEC_CAR = null; // v6.9: reglajes de un coche monomarca que no tienes
function shopCarId() { if (SPEC_CAR != null) return SPEC_CAR; return SHOP_CAR != null && S.owned[SHOP_CAR] ? SHOP_CAR : S.active; }
function nativeShop() {
  // v6.9: el taller nunca se queda en blanco: si algo falla, lo dice
  try { return nativeShop0(); } catch (e) { console.warn('taller', e); return { carId: -1, error: 'No se ha podido abrir el taller de este coche (' + (e && e.message || 'error') + ')' }; }
}
function nativeShop0() {
  var id = shopCarId();
  if (id == null || !S.owned[id]) return { carId: -1 };
  var car = CARS[id], o = S.owned[id], used = upgradeTotal(o.up), st = carStats(car, o.up, null, o.wear);
  var info = { tyre: ['Neumáticos', 'Gastados pierden agarre (hasta −14 %). Los blandos se gastan antes.'], braid: ['Trencillas', 'Gastadas provocan cortes de corriente y peor aceleración.'], dmg: ['Chasis y carrocería', 'Los golpes y las salidas de pista dejan daños: menos punta, aceleración y agarre.'] };
  return {
    carId: id, name: car.name, cls: car.cls, used: used, pot: car.pot, bars: nativeBars(car, o.up, o.wear), vmaxKmh: kmhOf(st.vmax, car.cls), money: S.money,
    maint: ['tyre', 'braid', 'dmg'].map(function (k) { return { part: k, name: info[k][0], desc: info[k][1], wear: o.wear[k] || 0, cost: maintCost(car, k) }; }),
    upgrades: UPGRADES.filter(function (u) { return u.id !== 'mot'; }).map(function (u) { var lv = o.up[u.id] || 0; return { id: u.id, name: u.name, desc: upgDesc(car, o, u, lv), level: lv, max: UPG_MAX, cost: lv >= UPG_MAX ? 0 : upgCost(car, u.id, lv), gain: lv >= UPG_MAX ? '' : statGain(car, o.up, function (u2) { u2[u.id] = lv + 1; }), now: lv ? statGain(car, o.up, function () { }, function (u2) { u2[u.id] = 0; }) : '' }; }),
    cvBase: car.cv, cv: cvEff(car, o.up), kgBase: car.kg, kg: kgEff(car, o.up), accPct: Math.round((st.kAcc / carStats(car, {}).kAcc - 1) * 100), gripPct: Math.round((st.grip / carStats(car, {}).grip - 1) * 100),
    motor: motorInfo(car, o, motorOf(car, o.up)), legacyMot: !o.up.motor ? (o.up.mot || 0) : 0,
    motors: motorList(car, o),
    // v6.9: coche de alquiler o de equipo: se ven sus mejoras, pero no las eliges tú
    locked: o.rented ? 'Coche de alquiler: lleva las mejoras que trae. Solo puedes cambiar neumáticos, trencillas y reparar.' : o.team ? 'Coche de ' + teamById(o.team).name + ': las mejoras las monta el equipo según tus resultados.' : '',
    dev: o.team ? (function () { var d = teamDev(o, id); return { team: teamById(o.team).name, lvl: d.lvl, max: DEV_MAX, pts: d.pts, next: d.lvl >= DEV_MAX ? 0 : 100,
      how: 'Cada carrera de campeonato con este coche suma desarrollo: 25 si ganas, 18 si eres 2º, 13 si eres 3º… Con 100 el equipo sube el coche un nivel y le monta más mejoras.' }; })() : null
  };
}
function nativeShopAction(a, key) {
  var id = shopCarId(), car = CARS[id], o = S.owned[id], msg = '';
  if (id == null || !o) return { ok: false, msg: 'Necesitas un coche', shop: nativeShop() };
  if ((a === 'upgrade' || a === 'motor' || a === 'downgrade') && o.rented) return { ok: false, msg: 'Es un coche de alquiler: no se puede modificar', shop: nativeShop() };
  if ((a === 'upgrade' || a === 'motor' || a === 'downgrade') && o.team) return { ok: false, msg: 'Las mejoras del coche del equipo las decide el equipo', shop: nativeShop() };
  if (a === 'upgrade') {
    var lv = o.up[key] || 0; if (lv >= UPG_MAX) return { ok: false, msg: 'Ya está al máximo', shop: nativeShop() };
    if (upgradeTotal(o.up) >= car.pot) return { ok: false, msg: 'Este coche no admite más mejoras', shop: nativeShop() };
    var cost = upgCost(car, key, lv); if (S.money < cost) return { ok: false, msg: 'No te llega el dinero', shop: nativeShop() };
    var g = statGain(car, o.up, function (u2) { u2[key] = lv + 1; });
    S.money -= cost; o.up[key] = lv + 1; o.spent += cost; sfx('buy'); save(); checkAch('buy');
    msg = UPGRADES.filter(function (u) { return u.id === key; })[0].name + ' a nivel ' + (lv + 1) + (g ? ': ' + g : '');
  } else if (a === 'motor') {
    var m = motorById(key); if (!m) return { ok: false, msg: 'Motor desconocido', shop: nativeShop() };
    if (key !== MOTOR_STOCK[car.cls] && (MOTOR_SETS[car.cls] || []).indexOf(key) < 0) return { ok: false, msg: 'Este coche no admite ese motor', shop: nativeShop() };
    var t = Math.max(0, motorTier(car.cls, m)), curT = o.up.mot || 0, stock = MOTOR_STOCK[car.cls] === key;
    if (t > 5 || upgradeTotal(o.up) - curT + t > car.pot) return { ok: false, msg: 'No cabe en el potencial de este coche', shop: nativeShop() };
    o.motors = o.motors || [];
    var have = stock || o.motors.indexOf(key) >= 0, price = have ? 0 : motorPrice(car, m);
    if (S.money < price) return { ok: false, msg: 'No te llega el dinero', shop: nativeShop() };
    var cv0 = cvEff(car, o.up), v0 = carStats(car, o.up).vmax;
    if (!have) { S.money -= price; o.spent += price; o.motors.push(key); sfx('buy'); checkAch('buy'); }
    if (stock) { delete o.up.motor; o.up.mot = 0; } else { o.up.motor = key; o.up.mot = t; }
    save();
    var dk = kmhOf(carStats(car, o.up).vmax, car.cls) - kmhOf(v0, car.cls);
    msg = 'Montado ' + m.brand + ' ' + m.name + ': ' + cv0 + ' → ' + cvEff(car, o.up) + ' CV' + (dk ? ', ' + (dk > 0 ? '+' : '−') + Math.abs(dk) + ' km/h de punta' : '');
  } else if (a === 'downgrade') {
    // v6.9: quitar un nivel de una mejora para liberar potencial y montar otra; se recupera la mitad de lo que costó
    var lv2 = o.up[key] || 0; if (lv2 <= 0) return { ok: false, msg: 'No tiene esa mejora', shop: nativeShop() };
    var back = Math.round(upgCost(car, key, lv2 - 1) * 0.5 / 10) * 10;
    o.up[key] = lv2 - 1; S.money += back; o.spent = Math.max(0, (o.spent || 0) - back); save();
    msg = 'Quitado un nivel de ' + UPGRADES.filter(function (u) { return u.id === key; })[0].name + ': recuperas ' + fmt(back) + '. Ya tienes potencial libre para otra mejora.';
  } else if (a === 'maint') {
    var mc = maintCost(car, key); if (S.money < mc) return { ok: false, msg: 'No te llega el dinero', shop: nativeShop() };
    S.money -= mc; o.wear[key] = 0; sfx('buy'); save(); msg = key === 'tyre' ? 'Neumáticos nuevos' : key === 'dmg' ? 'Coche reparado' : 'Trencillas nuevas';
  }
  return { ok: true, msg: msg, shop: nativeShop() };
}
function nativeChampInfo(c, custom) {
  var res = S.results[c.id] || 0, owned = Object.keys(S.owned).map(Number).filter(function (id) { return eligible(c, CARS[id]); });
  var un = custom ? true : champUnlocked(c);
  var badges = [];
  if (c.model != null) badges.push('Monomarca');
  if (c.cup) badges.push({ vel: 'Velocidad', ral: 'Rally', tec: 'Técnica', dig: 'Digital', real: 'Mundo' }[c.cup] || '');
  if (c.digital && c.cup !== 'dig') badges.push('Digital');
  if (c.noMag) badges.push('Sin imán'); if (c.tank) badges.push('Repostaje'); if (c.timed) badges.push('Resistencia'); if (c.friendly) badges.push('Amistoso');
  return {
    id: c.id, name: c.name, custom: !!custom, cls: c.model != null ? CARS[c.model].cls : c.cls,
    req: (c.model != null ? 'Solo ' + CARS[c.model].name : 'Clase ' + CLASSES[c.cls].name) + (champPwCap(c) ? ' · límite ' + champPwCap(c) + ' CV/t' : ''),
    races: c.tracks.length, laps: c.timed ? 0 : c.laps, minutes: c.timed ? Math.round(c.timed / 60) : 0,
    fee: c.fee || 0, prize: Math.round((c.prize || 0) * seasonPrize()), bonus: Math.round((c.bonus || 0) * seasonPrize()), friendly: !!c.friendly,
    diff: Math.max(1, Math.min(10, Math.round((c.skill - 0.86) * 60 + c.lvl * 3))), badges: badges.filter(Boolean),
    unlocked: un, lock: un ? '' : 'Acaba en el podio de ' + champById(c.req).name, result: res, eligible: owned.length,
    rentFee: owned.length ? 0 : rentalFee(c), rentCar: owned.length ? '' : CARS[rentalCar(c)].name, buyFrom: owned.length ? 0 : Math.min.apply(null, CARS.filter(function (k) { return eligible(c, k); }).map(function (k) { return k.price; })), dealerCls: c.model != null ? CARS[c.model].cls : c.cls
  };
}
function nativeChamps() {
  var cur = S.current && champById(S.current.champ);
  var CUPS = [['stage', '🏔 Rally de tramos (tierra)'], ['drag', '🏁 Dragster'], [null, 'Temporada oficial'], ['club', 'Modo Club · mangas por carriles'], ['end', 'Resistencia · 24 horas con relevos'], ['vel', 'Copas de velocidad'], ['ral', 'Copas de rally'], ['tec', 'Copas técnicas'], ['real', 'Circuitos del mundo']];
  var sections = [{ title: 'Mis campeonatos', custom: true, champs: S.customs.map(function (c) { return nativeChampInfo(c, true); }) }];
  CUPS.forEach(function (cp) { var list = CHAMPS.filter(function (c) { return (c.cup || null) === cp[0] && !c.hidden; }); sections.push({ title: cp[1], custom: false, disc: cp[0] === 'stage' ? 'rally' : cp[0] === 'drag' ? 'drag' : '', sub: sectionNext(list), champs: list.map(function (c) { return nativeChampInfo(c, false); }) }); });
  // calendario de la temporada, arriba del todo
  var P = planInfo(), pc = planEnsure().events.filter(function (e) { return e.t === 'champ'; }).map(function (e) { var ch = champById(e.id); if (!ch) return null; var inf = nativeChampInfo(ch, false), dn = S.plan.done[e.id]; if (dn) inf.badges = ['✓ ' + dn.pos + 'º · +' + dn.pts + ' pts'].concat(inf.badges); return inf; }).filter(Boolean);
  var wk = P.events.filter(function (e) { return e.type === 'weekly'; })[0];
  sections.unshift({ title: 'Calendario ' + P.n + ' · División ' + P.div, custom: false, plan: true, sub: P.pts + (P.goal ? ' de ' + P.goal + ' puntos para subir' : ' puntos') + ' · los premios de tu división: +' + P.prize + ' %' + (wk ? ' · ' + (wk.done ? '✓ ' : '') + 'Evento semanal online (en Online)' : ''), champs: pc });
  return { money: S.money, season: S.season || 1, current: cur && !cur.quick ? { id: cur.id, name: cur.name, race: S.current.race, total: cur.tracks.length } : null, sections: sections };
}
function nativeChampAction(a, id) {
  if (a === 'rent') {
    var rc = champById(id); if (!rc) return false;
    var rid = rentalCar(rc), fee = rentalFee(rc);
    if (S.money < fee + (rc.fee || 0)) { toast('No te llega para el alquiler y la inscripción'); return false; }
    if (S.current) S.current = null;
    S.money -= fee;
    if (!S.owned[rid]) S.owned[rid] = { up: {}, spent: 0, setup: {}, wear: { tyre: 0, braid: 0 }, custom: null, rented: rc.id };
    S.active = rid; save();
    toast('Has alquilado un ' + CARS[rid].name + ' para el campeonato');
    startChamp(rc, [rid], true); return true;
  }
  if (a === 'enter') {
    var c = champById(id); if (!c) return false;
    var owned = Object.keys(S.owned).map(Number).filter(function (x) { return eligible(c, CARS[x]); });
    if (!owned.length) return false;
    if (S.current) S.current = null;
    returnRentals(); owned = owned.filter(function (x) { return S.owned[x]; }); if (!owned.length) return false;
    startChamp(c, owned, true); return true;
  }
  if (a === 'continue') { show('champ'); return true; }
  if (a === 'create') { show('custom'); return true; }
  if (a === 'find') { show('champfind'); return true; }
  if (a === 'delete') {
    if (S.current && S.current.champ === id) return false;
    S.customs = S.customs.filter(function (c) { return c.id !== id; }); save(); return true;
  }
  return false;
}

// ===== Campeonato en curso y resultados nativos (v4.3) =====
NATIVE_SCREENS.champ = 1; NATIVE_SCREENS.result = 1;
function nativeStrip(html) { var d = document.createElement('div'); d.innerHTML = html; return d.textContent.trim(); }
function nativeMapPoints(tr) {
  var bb = tr.bbox, w = bb[2] - bb[0], h = bb[3] - bb[1], k = Math.max(w, h) || 1, pts = [], step = Math.max(1, Math.floor(tr.n / 90));
  for (var i = 0; i < tr.n; i += step) pts.push([+((tr.cx[i] - bb[0] + (k - w) / 2) / k).toFixed(3), +(1 - (tr.cy[i] - bb[1] + (k - h) / 2) / k).toFixed(3)]);
  return pts;
}
function nativeStandings(cur) {
  var rows = [{ n: myName(), car: cur.car, p: cur.pts[0], me: true }].concat(cur.rivals.map(function (r, i) { return { n: r.name, car: r.car, p: cur.pts[i + 1], tr: r.trait, mate: !!r.mate, nem: !!r.nemesis }; }));
  rows.sort(function (a, b) { return b.p - a.p; });
  return rows.map(function (r, i) { var h = r.me ? null : h2hOf(r.n); return { pos: i + 1, name: r.n, car: CARS[r.car].name, trait: (r.nem ? '⚔️ Némesis · ' : '') + (r.tr ? TRAITS[r.tr].label : ''), duels: h ? h.w + '–' + h.l : '', pts: r.p, me: !!r.me, mate: !!r.mate }; });
}
function nativeChamp() {
  var cur = S.current; if (!cur) return { active: false };
  ensureDepth(cur); rollEvent(cur);
  if (roundFmt(cur) === 'reverse' && !cur.quali) reverseGrid(cur);
  if (!cur.quali && champById(cur.champ).club) clubGrid(cur);
  if (!cur.quali && champDisc(champById(cur.champ)) !== 'circuito') discQuali(champById(cur.champ)); // v6.14: sin clasificación
  var c = champById(cur.champ), tid = c.tracks[cur.race], tr = getTrack(tid), car = CARS[cur.car], o = S.owned[cur.car], q = cur.quali, cd = (cur.cond || [])[cur.race] || {};
  var notes = [];
  if (c.noMag) notes.push('Sin imán: el coche se cruza mucho más en las curvas.');
  var capN = capCv(c, car), cvNow = cvEff(car, o.up); if (capN && cvNow > capN) notes.push('🔒 Limitador del campeonato: ' + champPwCap(c) + ' CV/t. Tu coche (' + cvNow + ' CV) corre aquí a ' + capN + ' CV.');
  if (c.tank) notes.push('Depósito para ' + c.tank + ' vueltas: tendrás que parar en boxes: en carrera pulsa 🔧 BOXES y el coche entra solo en la zona PIT, justo después de la meta. Sales con ' + Math.round(setupFor(cur.car, tid).fuel * 100) + ' %.');
  var sp = cur.sponsor;
  return {
    active: true, quick: !!c.quick, name: c.name, race: cur.race + 1, total: c.tracks.length, money: S.money,
    track: { name: tr.name, country: tr.def.real ? tr.def.country : '', km: tr.def.real ? tr.def.km : 0, length: +tr.len.toFixed(1), record: S.records[tid] ? fmtT(S.records[tid]) : '', map: nativeMapPoints(tr) },
    rain: !!cd.rain, forecast: c.timed ? '' : wxForecast(cd.wx || (cd.rain ? { start: 1, wins: [[0, 1.01]], kind: 'wet' } : null), roundLaps(cur, c)), twoComp: roundFmt(cur) === 'two', night: !!cd.night, dusk: !!cd.dusk, laps: c.timed ? 0 : roundLaps(cur, c), minutes: c.timed ? Math.round(c.timed / 60) : 0, digital: !!c.digital, notes: notes,
    banter: cur.rivals.length ? (function () { var d = document.createElement('div'); d.innerHTML = banter(cur); return { who: d.querySelector('.meta').textContent, line: d.querySelector('.qt').textContent }; })() : null,
    sponsor: sp ? { name: sp.name, color: sp.color, goal: nativeStrip(GOALS[sp.goal]), bonus: sp.bonus || 0 } : null,
    car: { id: cur.car, name: car.name, bars: (function () { var b = statBars(playerStats(cur.car, tid, c.noMag)); return [Math.round(b.vel), Math.round(b.acc), Math.round(b.agr)]; })(), tyre: o.wear.tyre || 0, braid: o.wear.braid || 0 },
    quali: q ? { done: true, pos: q.order.indexOf(0) + 1, text: tr.stage ? 'Tramo: crono contra crono, sin parrilla' : c.digital ? 'Sales en la fila ' + (Math.floor(q.order.indexOf(0) / 2) + 1) : 'Carril ' + LANE_NAMES[q.lanes[0]], laneColor: c.digital ? '' : LANE_COLORS[q.lanes[0]] }
      : { done: false, pos: 0, text: c.digital ? '2 vueltas en solitario. El orden decide la parrilla, dos coches por fila. La pole suma 1 punto.' : '2 vueltas en solitario por el carril azul. Quien clasifica antes elige carril antes. La pole suma 1 punto.', laneColor: '' },
    standings: nativeStandings(cur),
    team: c.quick ? '' : nativeStrip(teamStandings(cur)),
    log: cur.log.map(function (l, i) { return { track: getTrack(c.tracks[i]).name, pos: l }; }),
    format: (function () { var f = roundFmt(cur); return f === 'normal' ? null : { id: f, label: FORMATS[f].label, desc: FORMATS[f].desc + (f === 'sprint' ? ' (' + roundLaps(cur, c) + ' vueltas)' : '') }; })(),
    upcoming: (cur.fmt || []).map(function (f, i) { return { track: getTrack(c.tracks[i]).name, format: FORMATS[f].label, done: i < cur.race, now: i === cur.race }; }),
    event: cur.event ? { title: cur.event.title, text: cur.event.text, a: cur.event.a, ad: cur.event.ad, b: cur.event.b, bd: cur.event.bd } : null,
    nemesis: c.quick ? null : nemesisOf(cur),
    news: (cur.news || []).slice(0, 6),
    mods: (function () { var m = cur.mods || {}, l = []; if (m.pow) l.push('Motor rodado'); if (m.grip) l.push('Pista conocida'); if (m.wet) l.push('Neumáticos de lluvia'); if (m.bet) l.push('Apuesta: top ' + m.bet.top); if (m.provoke) l.push('Has picado a ' + m.provoke); return l; })()
  };
}
function resGap(res, i, j) {
  if (i === 0 || j < 0) return '';
  var a = res[i], b = res[j]; if (a.total == null) return '';
  if (b.laps > a.laps) { var n = b.laps - a.laps; return '+' + n + (n > 1 ? ' vueltas' : ' vuelta'); }
  return b.total != null ? fmtGap(a.total - b.total) : '';
}
function nativeResult() {
  var last = NATIVE_ARG.result; if (!last || (!S.current && !last.online)) return { ok: false };
  var c = last.online ? null : champById(S.current.champ);
  return {
    ok: true, clip: !!(LAST_CLIP || CLIP_PEND), pos: last.myPos, track: last.track, prize: last.prize, replay: !!last.replay, timed: !!last.timed, laps: last.laps || 0, money: S.money,
    mate: last.mate ? { name: last.mate.name, pos: last.mate.pos, prize: last.mate.prize } : null, wages: last.wages || 0,
    sponsor: last.spon ? { name: last.spon.name, goal: nativeStrip(last.spon.goal), ok: !!last.spon.ok, pay: last.spon.pay || 0 } : null,
    tyre: last.wear.t, braid: last.wear.b, dmg: last.dmg ? last.dmg.now : 0, hits: last.dmg ? last.dmg.hits : 0, final: c ? S.current.race >= c.tracks.length : false, online: !!last.online,
    extras: (last.extras || []).map(function (x) { return { label: x.label, amount: x.amount }; }), notes: last.notes || [], report: last.report || null,
    format: last.fmt && last.fmt !== 'normal' ? FORMATS[last.fmt].label : '',
    rows: last.res.map(function (r, i) {
      return { pos: i + 1, name: r.name, car: r.car, color: r.color || LANE_COLORS[r.lane], me: !!r.me, total: r.total == null ? -1 : r.total, gap: r.gap == null ? -1 : r.gap,
        best: r.best || 0, fastest: !!r.fl, sectors: r.secB.map(function (v) { return v || 0; }), secColors: r.secC.slice(), pts: r.pts, offs: r.offs || 0, stops: r.stops || 0, pen: r.pen || 0, top: r.top || 0,
        // v6.9: clasificación tipo F1, ya formateada: tiempo total, intervalo con el de delante y diferencia con el líder
        tTotal: r.total == null ? 'Abandono' : fmtClock(r.total), tInt: resGap(last.res, i, i - 1), tLead: resGap(last.res, i, 0),
        tBest: r.best ? fmtClock(r.best) : '--', tAvg: r.total && r.laps ? fmtClock(r.total / r.laps) : '--', kmh: r.kmh || 0, lapsDone: r.laps || 0,
        tSec: r.secB.map(function (v) { return v ? v.toFixed(2) : '--'; }) };
    })
  };
}
var _nativeChampAction = nativeChampAction;
nativeChampAction = function (a, id) {
  // v6.13: tras una carrera online, «Siguiente» vuelve a la sala
  if (a === 'next' && NATIVE_ARG.result && NATIVE_ARG.result.online) { NATIVE_ARG.result = null; show('online'); return true; }
  var cur = S.current;
  if (a === 'quali') { if (!cur) return false; if (champDisc(champById(cur.champ)) !== 'circuito') { finishQuali(0); return true; } audioInit(); startSession('quali'); return true; }
  if (a === 'skip') { if (!cur) return false; finishQuali(0); return true; }
  if (a === 'race' && cur && !cur.quali && champById(cur.champ).club) clubGrid(cur);
  if (a === 'race') { if (!cur || !cur.quali || cur.event) return false; audioInit(); startSession('race'); return true; }
  if (a === 'eventA' || a === 'eventB') { if (!cur) return false; var msg = chooseEvent(cur, a === 'eventA'); return msg; }
  if (a === 'setup') { if (!cur) return false; var c = champById(cur.champ); setupBack = 'champ'; SHOP_CAR = S.owned[cur.car] ? cur.car : null; setupTrack = c.tracks[cur.race]; show('setup'); return true; }
  if (a === 'quit') { S.current = null; returnRentals(); save(); show('home'); return true; }
  if (a === 'home') { show('home'); return true; }
  if (a === 'next') { if (!cur) { show('home'); return true; } var cc = champById(cur.champ); if (cur.race >= cc.tracks.length) show('final'); else show('champ'); return true; }
  return _nativeChampAction(a, id);
};

// ===== Todo nativo (v4.4): API única para las pantallas Compose =====
['home', 'practice', 'quick', 'settings', 'team', 'ach', 'gallery', 'daily', 'sponsor', 'quali', 'final', 'custom', 'setup', 'pilot', 'online'].forEach(function (k) { NATIVE_SCREENS[k] = 1; });
window.NATIVE_ON = false; // lo pone la app: true mientras hay una pantalla nativa encima
if (NATIVE) {
  // mensajes del juego: si hay pantalla nativa encima, los muestra la app
  var _toast = toast, _info = infoBox;
  toast = function (t) { if (window.NATIVE_ON && NATIVE.toast) NATIVE.toast(T(nativeStrip(String(t)))); else _toast(t); };
  infoBox = function (html, btn, cb) { if (window.NATIVE_ON && NATIVE.message) { NATIVE.message(T(nativeStrip(String(html).replace(/<br\s*\/?>/g, '\n')))); if (cb) cb(); } else _info(html, btn, cb); };
  // al empezar una sesión en pista se quita la pantalla nativa
  var _startSession = startSession;
  startSession = function (mode, opt) { window.NATIVE_ON = false; if (NATIVE.toWeb) NATIVE.toWeb(); return _startSession(mode, opt); };
}
function carBrief(id, up, wear, tid, nm) {
  if (id == null || !CARS[id]) return null;
  var c = CARS[id], st = tid && S.owned[id] ? playerStats(id, tid, nm) : carStats(c, up || (S.owned[id] ? S.owned[id].up : {}), null, wear || (S.owned[id] ? S.owned[id].wear : null));
  var b = statBars(st);
  var uu = up || (S.owned[id] ? S.owned[id].up : {}); return { id: id, name: c.name, cls: c.cls, clsName: CLASSES[c.cls].name, cv: cvEff(c, uu), kg: kgEff(c, uu), bars: [Math.round(b.vel), Math.round(b.acc), Math.round(b.agr)] };
}
function trackBrief(t) { return { id: t.id, name: t.name, info: nativeStrip(trackInfo(t)), record: S.records[t.id] ? fmtT(S.records[t.id]) : '', fav: !!(S.favT && S.favT[t.id]), digital: !!t.digital }; }
var NATIVE_API = {
  home: function () {
    var cur = S.current && champById(S.current.champ);
    return { money: S.money, car: carBrief(S.active), season: S.season || 1, titles: CHAMPS.filter(function (c) { return S.results[c.id] === 1; }).length, totalChamps: CHAMPS.length,
      races: S.races || 0, earned: S.earned || 0, online: netOn(), pilotLvl: pilot().lvl, pilotPts: pilot().pts, tutorialDone: !!S.tutorialDone, tutorialAsked: !!S.tutorialAsked, dailyDone: !!(S.daily[todayKey()] || {}).done,
      notice: S.unlockMsg ? (function () { var m = S.unlockMsg; S.unlockMsg = ''; save(); return m; })() : S.physReset ? (function () { S.physReset = false; save(); return 'Nueva física en la 4.5: cada clase tiene su ritmo y los circuitos se adaptan para que la vuelta dure entre 14 y 20 segundos. Los récords y fantasmas anteriores se han borrado porque ya no son comparables.'; })() : '',
      unlock: homeUnlocks(), unlockNext: unlockNext(),
      canNewSeason: canNewSeason(), current: cur && !cur.quick ? { name: cur.name, race: S.current.race + 1, total: cur.tracks.length } : null,
      next: nextStep(), plan: planInfo(), planMsg: (function () { var m = S.planMsg || ''; if (m) { S.planMsg = ''; save(); } return m; })() };
  },
  homeAction: function (a) {
    if (a === 'tutorial') { audioInit(); startTutorial(); return true; }
    if (a === 'tutorialAsked') { S.tutorialAsked = true; save(); return true; }
    if (a === 'season') { if (!canNewSeason()) return false; var cm = careerSeasonEnd(); if (cm) toast(cm); S.season++; S.results = {}; save(); checkAch('season'); return true; }
    if (a === 'builder') { _webShow('builder'); return true; }
    return false;
  },
  tracks: function (filter) {
    var groups = trackGroups().map(function (g) { return { title: g[0], tracks: (g[2] || TRACKS).filter(g[1]).filter(function (t) { return !filter || (filter === 'analog' ? !t.digital : t.digital); }).map(trackBrief) }; });
    return groups.filter(function (g) { return g.tracks.length; });
  },
  trackFav: function (id) { S.favT = S.favT || {}; if (S.favT[id]) delete S.favT[id]; else S.favT[id] = 1; save(); return true; },
  trackMap: function (id) { var t = getTrack(id); return { id: id, name: t.name, info: nativeStrip(trackInfo(t.def)), map: nativeMapPoints(t), digital: !!t.digital }; },
  practice: function (o) {
    if (S.active == null) return { car: null };
    o = o || {}; var tid = o.tid || SCREENS.practice.tid || TRACKS[0].id, dig = getTrack(tid).digital, lane = o.lane != null ? o.lane : (SCREENS.practice.lane || 1);
    if (o.disc) tid = o.disc === 'rally' ? 'st_pinar' : o.disc === 'drag' ? 'dr_cuarto' : TRACKS[0].id; // v6.14: elegir disciplina
    var stg = getTrack(tid).stage; if (stg) lane = 1; // el tramo tiene un solo carril
    if (o.tyre) { var su0 = setupFor(S.active, tid); su0.tyre = o.tyre; carRec(S.active).setup[tid] = su0; save(); } // v6.16: neumático elegido en la pantalla de entrenar
    if (dig && lane > 1) lane = 0;
    var nm = !!o.nm, gh = S.ghosts[tid + '_' + lane + (nm ? '_nm' : '')] || S.ghosts[tid + '_' + lane];
    SCREENS.practice.tid = tid; SCREENS.practice.lane = lane; SCREENS.practice.nm = nm;
    if (o.rain != null) SCREENS.practice.rain = !!o.rain; if (o.tod) { SCREENS.practice.night = o.tod === 'night'; SCREENS.practice.dusk = o.tod === 'dusk'; }
    return { car: carBrief(S.active, null, null, tid, nm), tid: tid, lane: lane, nm: nm, rain: !!SCREENS.practice.rain, tod: SCREENS.practice.night ? 'night' : SCREENS.practice.dusk ? 'dusk' : 'day', track: NATIVE_API.trackMap(tid), record: S.records[tid] ? fmtT(S.records[tid]) : '',
      ghost: gh ? { t: fmtT(gh.t), car: CARS[gh.car] ? CARS[gh.car].name : '', imported: !!gh.imported } : null,
      tyre: setupFor(S.active, tid).tyre,
      disc: discOf(trackDef(tid)), discHelp: stg ? 'Tramo de tierra de salida a meta (unos 50-60 s). Derrapa mucho más: entra suave y abre gas a la salida.' : getTrack(tid).drag ? 'Sal al verde (cuenta tu reacción) y dosifica el gatillo: a fondo parado, patina. Gana quien llega antes a la meta.' : '',
      lanes: (stg ? [1] : dig ? [0, 1] : [0, 1, 2, 3]).map(function (l) { return { id: l, name: LANE_NAMES[l], color: LANE_COLORS[l] }; }),
      laneRecs: (stg ? [1] : dig ? [0, 1] : [0, 1, 2, 3]).map(function (l) { var r = ((S.laneRec || {})[tid] || {})[l + (nm ? '_nm' : '')]; return { id: l, name: LANE_NAMES[l], color: LANE_COLORS[l], t: r ? fmtT(r.t) : '', avg: r ? r.avg : 0, top: r ? r.top || 0 : 0, car: r && CARS[r.car] ? CARS[r.car].name : '' }; }),
      trap: (S.trapRec || {})[tid] || 0 };
  },
  practiceAction: function (a, o) {
    o = o || {};
    if (a === 'start') { SCREENS.practice.rain = !!o.rain; SCREENS.practice.night = o.tod === 'night'; SCREENS.practice.dusk = o.tod === 'dusk'; audioInit(); startSession('practice', { tid: o.tid, lane: getTrack(o.tid).stage ? 1 : o.lane, noMag: !!o.nm, rain: !!o.rain, night: o.tod === 'night', dusk: o.tod === 'dusk' }); return true; }
    if (a === 'delGhost') { delete S.ghosts[o.tid + '_' + o.lane]; delete S.ghosts[o.tid + '_' + o.lane + '_nm']; save(); return true; }
    if (a === 'share') return ghostCode(o.tid, o.lane, !!o.nm) || '';
    if (a === 'import') { var r = importGhost(o.code || ''); return r ? { tid: r.tid, lane: r.lane, nm: !!r.nm, t: fmtT(r.t / 1000) } : null; }
    return false;
  },
  quick: function () {
    return { cars: Object.keys(S.owned).map(Number).map(function (id) { return carBrief(id); }), active: S.active == null ? -1 : S.active,
      diffs: Object.keys(DIFFS).map(function (k) { return { id: k, label: DIFFS[k].label }; }),
      last: QR ? { car: QR.car, tid: QR.tid, laps: QR.laps, diff: QR.diff, rain: QR.weather === 'rain', tod: QR.light === 'night' || QR.light === 'dusk' ? QR.light : 'day', nm: !!QR.nm } : null };
  },
  quickStart: function (o) {
    QR = { car: o.car, tid: o.tid, laps: o.laps, diff: o.diff, weather: o.rain ? 'rain' : 'dry', light: o.tod || 'day', nm: !!o.nm };
    var car = CARS[o.car], base = trackDef(o.tid), d = DIFFS[o.diff] || DIFFS.normal; if (!car || !base || !S.owned[o.car]) return false;
    var def = trackDef(autoTrack(o.tid, car.cls, !base.digital && o.nm));
    var c = { id: 'quick', name: 'Carrera rápida', quick: true, friendly: true, cls: car.cls, tracks: [def.id], laps: o.laps, lvl: d.lvl, skill: d.skill, diff: o.diff,
      digital: def.digital || undefined, noMag: !def.digital && o.nm || undefined, weather: o.rain ? 'rain' : 'dry', light: o.tod || 'day', prize: 0, bonus: 0, fee: 0 };
    S.quickChamp = c; S.active = o.car; save(); audioInit(); startChamp(c, [o.car], true); return true;
  },
  settings: function () {
    return { trig: S.trig || 'lin', cam: S.cam || 'follow', assist: +S.assist || 0, trigMin: S.trigMin || 0.03, trigMax: S.trigMax || 1, tilt: S.tilt !== false, gfx3d: S.gfx3d !== false, has3d: webglOK(), gfxQ: S.gfxQ || 'high', fps: !!S.fps, replayMode: S.replayMode || 'close',
      ctl: S.ctl || 'vert', proStart: !!S.proStart, trigTap: !!S.trigTap, hudFull: !!S.hudFull, fpsMode: S.fpsMode || 'auto', lefty: !!S.lefty, sound: !!S.sound, vibe: !!S.vibe, sndStyle: S.sndStyle || 'mix', lang: curLang() };
  },
  shareClip: function () { return shareClip(); },
  mandos: function () { return nativeMandos(); },
  mandoAction: function (a, id, k, v) { return nativeMandoAction(a, id, k, v); },
  backup: function () { NATIVE.openBackup(); return true; },
  galleryExport: function (i) { var p = loadPhotos()[i]; return p ? !!NATIVE.savePhoto(p.d, p.n || 'Slot Racing') : false; },
  setSetting: function (k, v) {
    if (k === 'reset') { S = newState(); S.tutorialAsked = true; save(); return true; }
    S[k] = v; save();
    if (k === 'sound') { if (v) audioInit(); else audioSilence(); }
    if (k === 'lefty') document.body.classList.toggle('lefty', !!v);
    if (k === 'lang') { I18N.memo = {}; if (v === 'en') i18nStart(); else i18nStop(); if (NATIVE && NATIVE.setLang) NATIVE.setLang(v); }
    return true;
  },
  team: function () {
    var t = S.team, ref = refPrize();
    return { ref: ref, driver: t.driver ? { name: t.driver.name, pay: t.driver.pay, stars: DRIVER_POOL.map(function (d) { return d.name; }).indexOf(t.driver.name) + 1 } : null,
      pool: DRIVER_POOL.map(function (d, i) { return { name: d.name, stars: i + 1, pay: d.pay, wage: Math.round(ref * d.pay), fee: Math.round(ref * d.pay * 2 / 10) * 10, hired: !!(t.driver && t.driver.name === d.name) }; }),
      mech: STAFF.mech.map(function (s, i) { return { level: i, label: s.label, wage: Math.round(ref * s.pay), on: (t.mech || 0) === i }; }),
      eng: STAFF.eng.map(function (s, i) { return { level: i, label: s.label, wage: Math.round(ref * s.pay), on: (t.eng || 0) === i }; }), money: S.money, fac: facInfo() };
  },
  teamAction: function (a, x, y) {
    var t = S.team;
    if (a === 'hire') { var d = DRIVER_POOL.filter(function (q) { return q.name === x; })[0], fee = Math.round(refPrize() * d.pay * 2 / 10) * 10; if (S.money < fee) return 'No te llega el dinero'; S.money -= fee; t.driver = d; save(); checkAch('team'); return 'Has fichado a ' + d.name; }
    if (a === 'fire') { t.driver = null; save(); return 'Piloto despedido'; }
    if (a === 'staff') { t[x] = y; save(); return 'Hecho'; }
    if (a === 'fac') return facBuy(x);
    return '';
  },
  pilot: function () { return nativePilot(); },
  online: function () { return nativeOnline(); },
  onlineAction: function (a, x, y, z) { return nativeOnlineAction(a, x, y, z); },
  pilotAction: function (a, x, y) { return nativePilotAction(a, x, y); },
  ach: function () { return ACH.map(function (a) { return { id: a.id, name: a.name, desc: a.desc, reward: a.r, got: !!S.ach[a.id] }; }); },
  gallery: function () { return loadPhotos().map(function (p, i) { return { i: i, d: p.d, n: p.n, t: p.t }; }); },
  galleryDel: function (i) { var ph = loadPhotos(); ph.splice(i, 1); localStorage.setItem(PHOTO_KEY, JSON.stringify(ph)); return true; },
  daily: function () {
    var dc = dailyChallenge(), st = S.daily[dc.date] || {}, t = getTrack(dc.tid);
    return { date: dc.date, track: { name: t.name, map: nativeMapPoints(t) }, car: carBrief(dc.car, dc.up), rain: dc.rain, night: dc.night, dusk: !!dc.dusk, target: fmtT(dc.target), best: st.best ? fmtT(st.best) : '', done: !!st.done, reward: dc.reward };
  },
  dailyStart: function () { audioInit(); startSession('daily'); return true; },
  sponsor: function () {
    var cur = S.current; if (!cur || !cur.offers) return { offers: [] };
    return { champ: champById(cur.champ).name, offers: cur.offers.map(function (o) { return { name: o.name, color: o.color, goal: nativeStrip(GOALS[o.goal]), retainer: o.retainer, bonus: o.bonus }; }) };
  },
  sponsorSign: function (i) {
    var cur = S.current; if (!cur) return false;
    if (i >= 0 && cur.offers[i]) { var of = cur.offers[i]; cur.sponsor = of; S.money += of.retainer; S.earned += of.retainer; sfx('buy'); }
    else cur.sponsor = null;
    save(); return true;
  },
  quali: function () {
    var cur = S.current, q = cur && cur.quali; if (!q) return { ok: false };
    var c = champById(cur.champ), tr = getTrack(c.tracks[cur.race]);
    var taken = function (l) { return q.lanes.indexOf(l) >= 0; }, k = q.grid ? q.order.length : 0, NE = q.order.length;
    while (k < NE && q.lanes[q.order[k]] != null) k++;
    while (k < NE && q.order[k] !== 0) { // la IA elige en su turno
      var e = q.order[k], est = q.laneEst[e - 1], free = [0, 1, 2, 3].filter(function (l) { return !taken(l); });
      free.sort(function (a, b) { return est[a] - est[b]; });
      q.lanes[e] = cur.rivals[e - 1].trait === 'veterano' || Math.random() < 0.7 ? free[0] : pick(free); k++;
    }
    var mine = k < NE && q.order[k] === 0 && q.lanes[0] == null; save();
    return { ok: true, track: tr.name, grid: !!q.grid, mine: mine,
      rows: q.order.map(function (e, i) { var t = q.times[e], l = q.lanes[e]; return { pos: i + 1, name: e === 0 ? myName() : cur.rivals[e - 1].name, time: t ? t.toFixed(3) : '', me: e === 0, pole: i === 0 && !!t,
        slot: q.grid ? 'Fila ' + (Math.floor(i / 2) + 1) : (l == null ? '' : LANE_NAMES[l]), color: q.grid || l == null ? '' : LANE_COLORS[l] }; }),
      lanes: mine ? [0, 1, 2, 3].filter(function (l) { return !taken(l); }).map(function (l) {
        var L = tr.lanes[l], rmin = 1e9; for (var i = 0; i < L.n; i += 5) if (Math.abs(L.k[i]) > 0) rmin = Math.min(rmin, 1 / Math.abs(L.k[i]));
        return { id: l, name: LANE_NAMES[l], color: LANE_COLORS[l], len: +L.len.toFixed(2), rmin: rmin < 1e8 ? +rmin.toFixed(2) : 0, est: fmtT(simLapTime(CARS[cur.car], S.owned[cur.car].up, tr, l, 0.97, 2, Math.random, setupFor(cur.car, tr.def.id), c.noMag)) };
      }) : [] };
  },
  qualiPick: function (l) { var q = S.current.quali; q.lanes[0] = l; save(); return true; },
  qualiDone: function () { S.current.quali.picking = false; save(); return true; },
  final: function () {
    if (NATIVE_ARG.finalData) return NATIVE_ARG.finalData;
    var cur = S.current; if (!cur) return { ok: false };
    var c = champById(cur.champ);
    var order = cur.pts.map(function (p, i) { return { p: p, i: i }; }).sort(function (a, b) { return b.p - a.p || (a.i === 0 ? -1 : 1); });
    var myPos = order.map(function (o) { return o.i; }).indexOf(0) + 1, replay = S.results[c.id] === 1;
    var bonus = Math.round(c.bonus * ((cur.pts.length > 4 ? BONUS8 : BONUS_SPLIT)[myPos - 1] || 0) * (replay ? 0.6 : 1) * seasonPrize() / 10) * 10;
    var before = CHAMPS.filter(champUnlocked).map(function (x) { return x.id; });
    S.money += bonus; S.earned += bonus;
    if (!c.quick && (!S.results[c.id] || myPos < S.results[c.id])) S.results[c.id] = myPos;
    var news = CHAMPS.filter(function (x) { return champUnlocked(x) && before.indexOf(x.id) < 0; }).map(function (x) { return x.name; });
    var standings = nativeStandings(cur);
    var podium = order.slice(0, 3).map(function (o2) { return o2.i === 0 ? { name: myName(), carId: cur.car, car: CARS[cur.car].name, me: true } : { name: cur.rivals[o2.i - 1].name, carId: cur.rivals[o2.i - 1].car, car: CARS[cur.rivals[o2.i - 1].car].name, me: false }; });
    var cnotes = careerChampEnd(c, myPos, cur);
    if (!c.quick && !c.friendly) try { cnotes = (cnotes || []).concat(planChampEnd(c, myPos)); } catch (e) { }
    S.current = null; var gone = returnRentals(); save();
    if (!c.friendly) checkAch('champ', { pos: myPos, c: c });
    if (myPos === 1) sfx('record');
    NATIVE_ARG.finalData = { ok: true, notes: cnotes, rentalBack: gone, pos: myPos, champ: c.name, quick: !!c.quick, bonus: bonus, standings: standings, podium: podium, unlocked: news, needPodium: !c.quick && !news.length && myPos > 3, canNewSeason: canNewSeason(), money: S.money };
    return NATIVE_ARG.finalData;
  },
  finalDone: function () { NATIVE_ARG.finalData = null; return true; },
  custom: function () {
    if (!CF) CF = { name: 'Mi campeonato ' + (S.customs.length + 1), cat: S.active != null ? CARS[S.active].cls : 'CLA', tracks: [], laps: 6, diff: 'normal', noMag: false, fuel: false, friendly: false, digital: false, weather: 'mix', light: 'mix' };
    var v = valueChamp(CF);
    return { cf: CF, money: S.money, value: v, tank: Math.max(2, Math.ceil(CF.laps * 0.58)),
      prizes: PRIZE_SPLIT.map(function (f) { return Math.round(v.prize * f / 10) * 10; }), bonuses: BONUS_SPLIT.slice(0, 3).map(function (f) { return Math.round(v.bonus * f / 10) * 10; }),
      digitalOff: true, cats: CLASS_ORDER.map(function (c) { return { id: c, name: 'Clase ' + CLASSES[c].name, models: CARS.filter(function (k) { return k.cls === c; }).map(function (k) { return { id: 'm:' + k.id, name: k.name }; }) }; }),
      catName: CF.cat.indexOf('m:') === 0 ? 'Solo ' + CARS[+CF.cat.slice(2)].name : 'Clase ' + CLASSES[CF.cat].name,
      diffs: Object.keys(DIFFS).map(function (k) { return { id: k, label: DIFFS[k].label }; }),
      tracks: TRACKS.filter(function (t) { return !t.digital && !t.hidden; }).map(function (t) {
        return { id: t.id, name: t.name, real: !!t.real, info: t.real ? t.km + ' km' : '', ok: true, order: CF.tracks.indexOf(t.id) + 1 };
      }) };
  },
  customSet: function (k, v) { CF[k] = v; if (k === 'cat' || k === 'noMag' || k === 'digital') CF.tracks = []; return true; },
  customTrack: function (id) { var i = CF.tracks.indexOf(id); if (i >= 0) CF.tracks.splice(i, 1); else if (CF.tracks.length < 8) CF.tracks.push(id); return true; },
  customCreate: function () {
    if (CF.tracks.length < 2) return 'Elige al menos 2 circuitos';
    var d = DIFFS[CF.diff], val = valueChamp(CF);
    var ccls = CF.cat.indexOf('m:') === 0 ? CARS[+CF.cat.slice(2)].cls : CF.cat;
    var c = { id: 'cu_' + Date.now(), name: (CF.name || 'Mi campeonato').slice(0, 32), tracks: CF.tracks.map(function (t) { return autoTrack(t, ccls, CF.noMag && !CF.digital); }), laps: CF.laps, lvl: d.lvl, skill: d.skill, diff: CF.diff,
      prize: val.prize, bonus: val.bonus, fee: val.fee, noMag: CF.noMag || undefined, friendly: CF.friendly || undefined, digital: CF.digital || undefined, weather: CF.weather, light: CF.light, custom: true };
    if (CF.cat.indexOf('m:') === 0) c.model = +CF.cat.slice(2); else c.cls = CF.cat;
    if (CF.fuel) c.tank = Math.max(2, Math.ceil(CF.laps * 0.58));
    S.customs.push(c); save(); CF = null; sfx('buy'); return '';
  },
  setup: function (tid) {
    if (shopCarId() == null) return { ok: false };
    tid = tid || setupTrack || TRACKS[0].id; setupTrack = tid;
    var id = shopCarId(), car = CARS[id], o = carRec(id), su = setupFor(id, tid), t = getTrack(tid);
    var a1 = carStats(car, o.up, su, o.wear), a2 = carStats(car, o.up, su, o.wear, { noMag: true }), b = statBars(a1);
    return { ok: true, tid: tid, track: t.name, saved: !!o.setup[tid], car: { id: id, name: car.name }, su: su, hp: highPerf(car.cls), bars: [Math.round(b.vel), Math.round(b.acc), Math.round(b.agr)],
      gMag: +(a1.grip / 9.81).toFixed(2), gNoMag: +(a2.grip / 9.81).toFixed(2), less: Math.round((1 - a2.grip / a1.grip) * 100), back: setupBack || 'shop', est: setupEst(car, o, su, tid),
      // v6.15: alerones para GT, prototipos, fórmulas, rally y dragster (desde el nivel 3 de piloto)
      wings: wingsFor(car), wf: su.wf || 0, wr: su.wr || 0, tank: (function () { var cur = S.current; return cur && setupBack === 'champ' ? (champById(cur.champ).tank || 0) : 0; })(),
      // v6.13: familia de neumáticos del coche, surcos y reglamento del campeonato
      tyreFam: tyreFamily(car.cls), groove: tyreFamily(car.cls) === 'rally' || !!su.groove,
      tyreRule: (function () { var cur = S.current; if (!cur || setupBack !== 'champ') return ''; return tyreRuleText(champTyreRule(champById(cur.champ))); })(),
      tyreLife: { B: TYRE_C.B.life, M: TYRE_C.M.life, D: TYRE_C.D.life, I: TYRE_C.I.life, W: TYRE_C.W.life },
      // v6.10: previsión de la carrera del campeonato si es este circuito
      forecast: (function () { var cur = S.current; if (!cur || setupBack !== 'champ') return ''; var c = champById(cur.champ); if (!c || c.timed || c.tracks[cur.race] !== tid) return ''; var cd = (cur.cond || [])[cur.race] || {}; return wxForecast(cd.wx || (cd.rain ? { start: 1, wins: [[0, 1.01]], kind: 'wet' } : null), roundLaps(cur, c)) + (roundFmt(cur) === 'two' ? '\nRegla: dos compuestos de seco obligatorios (si no llueve).' : ''); })() };
  },
  shopFor: function () { SHOP_CAR = S.current && S.owned[S.current.car] ? S.current.car : null; return true; },
  setupSet: function (tid, k, v) { var id = shopCarId(), o = carRec(id), su = setupFor(id, tid); su[k] = v; o.setup[tid] = su; save(); return true; },
  // v6.16: ventana rápida antes de clasificar o salir a la parrilla: tiempo por vueltas, neumáticos y (si hay repostaje) combustible
  preRace: function (kind) {
    var cur = S.current; if (!cur) return { ok: false };
    var c = champById(cur.champ), tid = c.tracks[cur.race], t = getTrack(tid), car = CARS[cur.car], su = setupFor(cur.car, tid);
    var cd = (cur.cond || [])[cur.race] || {}, quali = kind === 'quali', laps = c.timed ? 0 : roundLaps(cur, c);
    var wx = cd.wx || (cd.rain ? { start: 1, wins: [[0, 1.01]], kind: 'wet' } : null);
    var rainAt = function (f) { return !!(wx && wx.wins && wx.wins.some(function (w) { return f >= w[0] && f < w[1]; })); };
    var blocks = [];
    if (quali) blocks.push({ label: 'Clasif.', rain: rainAt(0) });
    else if (!laps) blocks.push({ label: Math.round((c.time || 0) / 60) + ' min', rain: rainAt(0.5) });
    else {
      var nb = Math.min(8, laps);
      for (var k = 0; k < nb; k++) {
        var a = Math.floor(k * laps / nb) + 1, b = Math.floor((k + 1) * laps / nb);
        blocks.push({ label: a === b ? 'V' + a : 'V' + a + '-' + b, rain: rainAt((k + 0.5) / nb) });
      }
    }
    var wetStart = blocks[0].rain, anyRain = blocks.some(function (x) { return x.rain; }), firstRain = -1;
    blocks.forEach(function (x, i) { if (x.rain && firstRain < 0) firstRain = i; });
    var slick = isSlick(su.tyre), warn = '';
    if (wetStart && slick) warn = '⚠️ ¡Ojo, llueve! Con slicks en mojado pierdes hasta un 30 % de agarre.';
    else if (!wetStart && anyRain && slick && !quali) warn = '🌧 Ojo: lloverá hacia ' + blocks[firstRain].label + '. Tendrás que entrar a boxes o salir con intermedios.';
    else if (!anyRain && !slick) warn = quali ? '☀️ Pista seca en la clasificación: con neumático de agua irás lentísimo.' : '☀️ Pista seca toda la carrera: con neumático de agua irás lentísimo y se destroza.';
    var rally = tyreFamily(car.cls) === 'rally', rule = champTyreRule(c);
    return { ok: true, kind: kind, track: t.name, laps: quali ? 0 : laps, blocks: blocks, forecast: wxForecast(wx, laps || c.laps), warn: warn,
      tyre: su.tyre, groove: rally || (rule ? rule === 'surcos' : !!su.groove), grooveChoice: !rally && !rule, rule: tyreRuleText(rule), rally: rally,
      life: { B: TYRE_C.B.life, M: TYRE_C.M.life, D: TYRE_C.D.life, I: TYRE_C.I.life, W: TYRE_C.W.life },
      qtyre: quali && highPerf(car.cls), qOn: !!su.qtyre, twoComp: !quali && roundFmt(cur) === 'two',
      fuel: c.tank && !quali ? su.fuel : 0, tank: c.tank || 0,
      tip: tipFor(cur, c, kind),
      rivals: (function () { // v6.21: cómo vienen los rivales respecto a tu vuelta ideal
        if (c.club) return null;
        var aq = aiPace(cur, c, tid), pT = aq && cur.aiq ? cur.aiq.pT : 0, rt = cur.aiq ? cur.aiq.rt || [] : [];
        if (!pT || !rt.length) return null;
        var list = cur.rivals.map(function (r, i) { return { name: r.name, car: CARS[r.car].name, gap: +((rt[i] / pT - 1) * 100).toFixed(1) }; }).sort(function (a, b) { return a.gap - b.gap; });
        var g = list[0].gap, ad = cur.aiq.adv || 0;
        var carTxt = ad < -0.03 ? '🔧 Tu coche está un ' + Math.round(-ad * 100) + ' % por debajo de lo que pide este campeonato: mejóralo en el taller. ' : ad > 0.03 ? '💪 Tu coche va un ' + Math.round(ad * 100) + ' % por encima de lo que pide este campeonato. ' : '👌 Tu coche está al nivel de este campeonato. ';
        return { car: carTxt, summary: carTxt + (g < -0.2 ? 'Duro: el más rápido viene un ' + Math.abs(g).toFixed(1) + ' % por delante de tu vuelta ideal.' : g < 1.5 ? 'Muy reñido: el más rápido está a un ' + g.toFixed(1) + ' % de tu vuelta ideal.' : 'Vas con ventaja: el más rápido va un ' + g.toFixed(1) + ' % más lento que tu vuelta ideal.'), list: list.slice(0, 6) };
      })() };
  },
  preRaceSet: function (k, v) {
    var cur = S.current; if (!cur) return false;
    var c = champById(cur.champ), tid = c.tracks[cur.race], o = carRec(cur.car), su = setupFor(cur.car, tid);
    su[k] = v; o.setup[tid] = su; save(); return true;
  }
};
// v6.10: primeros pasos guiados. El menú se abre poco a poco según las carreras corridas, para no abrumar al empezar.
var UNLOCKS = [
  { k: 'quick', n: 'Carrera rápida', races: 1 }, { k: 'ach', n: 'Logros', races: 1 }, { k: 'gallery', n: 'Fotos', races: 1 },
  { k: 'daily', n: 'Reto del día', races: 2 }, { k: 'online', n: 'Online (evento semanal y rankings)', races: 3 },
  { k: 'builder', n: 'Crear circuito', races: 5 }, { k: 'team', n: 'Equipo', races: 8 }
];
function homeUnlocks() { var r = S.races || 0, out = {}; UNLOCKS.forEach(function (u) { out[u.k] = r >= u.races || Object.keys(S.results || {}).some(function (k) { return S.results[k] === 1; }); }); return out; }
function unlockNext() { var r = S.races || 0, u = UNLOCKS.filter(function (x) { return r < x.races; })[0]; if (!u) return ''; var left = u.races - r; return '🔓 ' + u.n + ' se abre ' + (left === 1 ? 'en la próxima carrera' : 'dentro de ' + left + ' carreras'); }
// tras cada carrera: avisa de lo que se acaba de abrir
function checkUnlocks() {
  var r = S.races || 0, now = UNLOCKS.filter(function (u) { return u.races === r; });
  if (now.length) S.unlockMsg = '¡Nuevo en el menú! ' + now.map(function (u) { return u.n; }).join(', ') + '.';
}
function nativeCall(name, a, b, c, d) {
  if (typeof a === 'string' && a.charAt(0) === '{') try { a = JSON.parse(a); } catch (e) { } var f = NATIVE_API[name]; if (!f) return null;
  var res = f(a, b, c, d);
  // v6.12: en inglés se traduce una copia (nunca el estado del juego)
  if (curLang() === 'en' && res && (typeof res === 'object' || typeof res === 'string')) { try { res = trDeep(typeof res === 'string' ? res : JSON.parse(JSON.stringify(res)), 0); } catch (e) { } }
  return res; }

// navegación desde Compose: abre otra pantalla (nativa si existe)
function nativeGo(name, o) {
  o = typeof o === 'string' && o ? JSON.parse(o) : (o || {});
  if (name === 'shop') SHOP_CAR = null;
  if (o.back) setupBack = o.back;
  if (o.tid) { setupTrack = o.tid; if (name === 'practice') SCREENS.practice.tid = o.tid; }
  if (name === 'setupBack') name = setupBack || 'shop';
  if (name !== 'setup') SPEC_CAR = null;
  show(name); return true;
}

// ===== Mejoras que se ven: qué gana el coche con cada cambio =====
function cloneUp(up) { var u = {}; for (var k in up) u[k] = up[k]; return u; }
// diferencia de prestaciones entre dos configuraciones, en texto corto: «+12 CV · +3 km/h · −8 kg»
function statGain(car, up, change, base) {
  var a = cloneUp(up), b = cloneUp(up); if (base) base(a); change(b);
  var s0 = carStats(car, a), s1 = carStats(car, b), out = [];
  var dcv = cvEff(car, b) - cvEff(car, a), dkg = kgEff(car, b) - kgEff(car, a), dk = kmhOf(s1.vmax, car.cls) - kmhOf(s0.vmax, car.cls);
  var pct = function (x, y) { return Math.round((y / x - 1) * 100); };
  var sg = function (n) { return (n > 0 ? '+' : '−') + Math.abs(n); };
  if (dcv) out.push(sg(dcv) + ' CV');
  if (dk) out.push(sg(dk) + ' km/h punta');
  var da = pct(s0.kAcc, s1.kAcc), dg = pct(s0.grip, s1.grip), db = pct(s0.kBrake, s1.kBrake), ds = pct(s0.slideMax, s1.slideMax);
  if (da) out.push(sg(da) + ' % aceleración');
  if (dg) out.push(sg(dg) + ' % agarre');
  if (db) out.push(sg(db) + ' % frenada');
  if (ds) out.push(sg(ds) + ' % aguante en derrape');
  if (dkg) out.push(sg(dkg) + ' kg');
  return out.join(' · ');
}
function motorPrice(car, m) { var t = Math.max(0, motorTier(car.cls, m)); return Math.round(CLASSES[car.cls].upg * 1.3 * (1.5 + Math.pow(t, 1.55) * 1.6) * engDiscount() / 10) * 10; }
var CAN_NAME = { S: 'lata corta', L: 'lata larga', F: 'plano', N: 'estrecho' };
function motorInfo(car, o, m) {
  return { id: m.id, brand: m.brand, name: m.name, rpm: m.rpm, tq: m.tq, can: CAN_NAME[m.can] || '', tier: Math.max(0, motorTier(car.cls, m)), stock: MOTOR_STOCK[car.cls] === m.id };
}
function motorList(car, o) {
  var used = upgradeTotal(o.up), curT = o.up.mot || 0, cur = motorOf(car, o.up), owned = o.motors || [];
  var allowed = [MOTOR_STOCK[car.cls]].concat(MOTOR_SETS[car.cls] || []);
  return MOTORS.map(function (m) {
    if (allowed.indexOf(m.id) < 0 && cur.id !== m.id) return null; // solo los motores que admite la clase (y el que lleve montado)
    var t = motorTier(car.cls, m); if (t > 5 || (t < 0 && MOTOR_STOCK[car.cls] !== m.id)) return null;
    t = Math.max(0, t);
    var stock = MOTOR_STOCK[car.cls] === m.id, have = stock || owned.indexOf(m.id) >= 0;
    var mi = motorInfo(car, o, m);
    mi.price = have ? 0 : motorPrice(car, m); mi.owned = have; mi.current = cur.id === m.id && !(stock && o.up.mot && !o.up.motor);
    mi.fits = used - curT + t <= car.pot;
    mi.gain = mi.current ? '' : statGain(car, o.up, function (u2) { if (stock) { delete u2.motor; u2.mot = 0; } else { u2.motor = m.id; u2.mot = t; } });
    mi.cv = cvEff(car, (function () { var u2 = cloneUp(o.up); if (stock) { delete u2.motor; u2.mot = 0; } else { u2.motor = m.id; u2.mot = t; } return u2; })());
    return mi;
  }).filter(Boolean).sort(function (a, b) { return a.tier - b.tier || a.rpm - b.rpm; });
}

// ===== Alquiler de coches para un campeonato =====
// el coche de alquiler: el modelo de la monomarca o uno de potencia media de la clase
function rentalCar(c) {
  if (c.model != null) return c.model;
  var l = CARS.filter(function (k) { return eligible(c, k); }).sort(function (a, b) { return a.cv / a.kg - b.cv / b.kg; });
  return l[Math.floor(l.length / 2)].id;
}
function rentalFee(c) { return Math.round((CARS[rentalCar(c)].price * 0.15 + (c.prize || 0) * 0.5) / 10) * 10; }
function returnRentals() {
  var gone = [];
  for (var id in S.owned) if (S.owned[id].rented && !(S.current && S.current.car === +id)) { gone.push(CARS[id].name); delete S.owned[id]; }
  if (S.active != null && !S.owned[S.active]) { var ks = Object.keys(S.owned); S.active = ks.length ? Number(ks[0]) : null; }
  return gone;
}

// ===== v6.3: pantalla de carga al entrar en pista =====
// el montaje del circuito 3D bloquea unos instantes: primero se pinta la pantalla de carga y después se monta
var LOAD_TIPS = ['Suelta el gatillo antes de la curva: frenar tarde es la forma más rápida de salirte.',
  'Las trencillas gastadas cortan la corriente: cámbialas en el taller.',
  'En carrera solo se avisa de la vuelta rápida; tus récords los verás al terminar.',
  'Con lluvia, entra en las curvas un poco más despacio: hay menos agarre.',
  'Pulsa 🔧 BOXES y el coche entrará solo en la zona PIT.',
  'Un buen reglaje del imán te deja apurar más en las curvas.'];
var _ssNoLoad = startSession;
startSession = function (mode, opt) {
  var ld = $('loader'), name = '', lbl = { race: 'CARRERA', quali: 'CLASIFICACIÓN', practice: 'ENTRENAMIENTO', daily: 'RETO DEL DÍA', online: 'CARRERA ONLINE', tutorial: 'TUTORIAL' }[mode] || '';
  try {
    var tid = opt && opt.tid;
    if (mode === 'race' || mode === 'quali') { var c = champById(S.current.champ); tid = c.tracks[S.current.race]; lbl += ' · ' + c.name; }
    else if (mode === 'daily') tid = dailyChallenge().tid;
    name = getTrack(tid).name;
  } catch (e) { }
  if (!ld || window.SYNC_START) return _ssNoLoad(mode, opt); // SYNC_START: solo para pruebas automáticas
  $('ldMode').textContent = lbl; $('ldTrack').textContent = name || 'Preparando la pista';
  $('ldTip').textContent = LOAD_TIPS[Math.floor(Math.random() * LOAD_TIPS.length)];
  ld.className = 'on';
  window.NATIVE_ON = false; if (NATIVE && NATIVE.toWeb) NATIVE.toWeb();
  // dos fotogramas para que la pantalla de carga llegue a verse antes del trabajo pesado
  requestAnimationFrame(function () { setTimeout(function () {
    try { _ssNoLoad(mode, opt); }
    finally {
      // se quita cuando la pista ya se ha dibujado un par de veces
      requestAnimationFrame(function () { requestAnimationFrame(function () { ld.className = 'on out'; setTimeout(function () { ld.className = ''; }, 320); }); });
    }
  }, 30); });
};

// v6.6: descripción de cada mejora del taller: la pieza que llevas, la siguiente y (con banco de pruebas) cuánto gana por vuelta
function upgDesc(car, o, u, lv) {
  var d = u.desc + '. Montado: ' + partName(u.id, lv) + '.';
  if (lv < UPG_MAX && facLvl('bench')) {
    try { var tid = refTrack(), up1 = cloneUp(o.up); up1[u.id] = lv + 1; var dt = lapEst(car, up1, tid, null, false) - lapEst(car, o.up, tid, null, false); if (dt < -0.005) d += ' ≈ ' + (-dt).toFixed(2).replace('.', ',') + ' s/vuelta más rápido.'; } catch (e) { }
  }
  return d;
}
// v6.6: secciones de campeonatos con el calendario arriba y el siguiente desbloqueo de cada sección
function sectionNext(list) {
  var nx = list.filter(function (c) { return !champUnlocked(c) && c.req && champUnlocked(champById(c.req)); })[0];
  return nx ? 'Siguiente: ' + nx.name + ' (sube al podio en ' + champById(nx.req).name + ')' : list.every(function (c) { return S.results[c.id] && S.results[c.id] <= 3; }) ? 'Sección completada 🏆' : '';
}

// v6.8: reglajes con indicaciones genéricas según el tipo de circuito (sin decimales por ajuste)
function trackCharacter(tid) {
  var tr = getTrack(tid), segs = tr.def.segs || [], st = 0, cu = 0, longest = 0, run = 0, nC = 0, tight = 0;
  segs.forEach(function (sg) {
    if (sg[0] === 'S') { var l = sg[1] || 0; st += l; run += l; longest = Math.max(longest, run); }
    else if (sg[0] === 'T') { var r = Math.abs(sg[2] || 0.3), l2 = Math.abs(sg[1]) * Math.PI / 180 * r; cu += l2; run = 0; nC++; if (r < 0.25) tight++; }
  });
  var tot = Math.max(0.1, st + cu), fs = st / tot;
  if (fs > 0.55 && longest > 1.3) return { id: 'speed', name: 'Circuito de velocidad punta', desc: 'Rectas largas: manda la punta. Conviene piñón largo e imán algo más alto para que no frene en recta.', mag: 'Recomendado: alto o normal (−1 a 0)', gear: 'Recomendado: larga (+1 a +2)' };
  if (tight >= Math.max(2, nC * 0.4) || fs < 0.35) return { id: 'tech', name: 'Circuito técnico', desc: 'Muchas curvas cerradas: gana quien pasa rápido por ellas. Conviene imán bajo y piñón corto.', mag: 'Recomendado: bajo (+1 a +2)', gear: 'Recomendado: corta (−1 a −2)' };
  if (nC >= 6 && longest < 1.2) return { id: 'acc', name: 'Circuito de aceleración', desc: 'Rectas cortas entre curvas: importa salir disparado. Conviene piñón corto.', mag: 'Recomendado: normal o algo bajo (0 a +1)', gear: 'Recomendado: corta (−1)' };
  return { id: 'mix', name: 'Circuito mixto', desc: 'Equilibrado entre curvas y rectas: reglaje intermedio.', mag: 'Recomendado: normal (0 a +1)', gear: 'Recomendado: neutra (0)' };
}
function setupEst(car, o, su, tid) {
  try {
    var cur = S.current && champById(S.current.champ), nm = cur && cur.tracks[S.current.race] === tid ? !!cur.noMag : false;
    var t0 = lapEst(car, o.up, tid, { mag: su.mag, gear: su.gear, tyre: su.tyre, fuel: su.fuel, wf: su.wf, wr: su.wr }, nm), ch = trackCharacter(tid);
    var laps = cur && cur.tracks[S.current.race] === tid && !cur.timed ? cur.laps : 0;
    var best = laps ? (laps <= 6 ? 'B' : laps <= 14 ? 'M' : 'D') : '';
    return { lap: fmtT(t0), type: ch.name, typeDesc: ch.desc, mag: ch.mag, gear: ch.gear, tyre: best ? 'Para ' + laps + ' vueltas: ' + TYRE_C[best].n.toLowerCase() : 'Corta: blando · media: medio · larga: duro' };
  } catch (e) { return null; }
}

// v6.12: las pantallas nativas también leen estos datos directamente (sin nativeCall): en inglés, copia traducida
['nativeState', 'nativeAction', 'nativeShop', 'nativeShopAction', 'nativeChamp', 'nativeResult', 'nativeChamps', 'nativeChampAction'].forEach(function (n) {
  var f = window[n]; if (typeof f !== 'function') return;
  window[n] = function () {
    var r = f.apply(this, arguments);
    if (curLang() !== 'en' || r == null) return r;
    try { return typeof r === 'string' ? T(r) : typeof r === 'object' ? trDeep(JSON.parse(JSON.stringify(r)), 0) : r; } catch (e) { return r; }
  };
});
