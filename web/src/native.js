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
    _webShow(name);
    if (opts.paint != null) customize(opts.paint, function () { _webShow('garage'); });
    return true;
  };
  window.NATIVE_ARG = {};
  show = function (name, arg) {
    if (NATIVE_SCREENS[name] && NATIVE.hasNativeScreen && NATIVE.hasNativeScreen(name)) {
      // el campeonato necesita sus pasos web (patrocinador, elección de carril) antes de la pantalla nativa
      if (name === 'champ' && S.current && ((S.current.offers && S.current.sponsor === undefined) || (S.current.quali && S.current.quali.picking))) { _webShow(name, arg); return; }
      try {
        NATIVE_ARG[name] = arg;
        if (screen === 'race' || screen === 'result') _webShow('home'); // debajo queda el menú, no la pista congelada
        NATIVE.openScreen(name); return;
      } catch (e) { }
    }
    _webShow(name, arg);
  };
  // al volver de una pantalla nativa se repinta la web (dinero, coche activo…)
  window.nativeScreenClosed = function () { if (screen && screen !== 'race' && SCREENS[screen]) _webShow(screen); };
}

function nativeBars(car, up, wear) { var b = statBars(carStats(car, up || {}, null, wear)); return [Math.round(b.vel), Math.round(b.acc), Math.round(b.agr)]; }

// catálogo fijo: coches y clases (se manda una vez al arrancar)
function nativeCatalog() {
  return {
    classes: CLASS_ORDER.map(function (c) { return { id: c, name: CLASSES[c].name }; }),
    cars: CARS.map(function (c) {
      return { id: c.id, name: c.name, year: c.year, cls: c.cls, cv: c.cv, kg: c.kg, pot: c.pot, price: c.price, mono: MONO_MODELS[c.id] || null, bars: nativeBars(c, {}) };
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
      return { id: id, used: upgradeTotal(o.up), tyre: o.wear.tyre || 0, braid: o.wear.braid || 0, value: carValue(id), bars: nativeBars(CARS[id], o.up, o.wear) };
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
  } else if (a === 'fav') {
    S.fav = S.fav || {}; if (S.fav[id]) delete S.fav[id]; else S.fav[id] = 1; save();
  } else if (a === 'use') {
    if (!S.owned[id]) return { ok: false, msg: '', state: nativeState() };
    S.active = id; save(); msg = car.name + ' es tu coche activo';
  } else if (a === 'sell') {
    if (!S.owned[id]) return { ok: false, msg: '', state: nativeState() };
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
function nativeShop() {
  if (S.active == null || !S.owned[S.active]) return { carId: -1 };
  var id = S.active, car = CARS[id], o = S.owned[id], used = upgradeTotal(o.up), st = carStats(car, o.up, null, o.wear);
  var info = { tyre: ['Neumáticos', 'Gastados pierden agarre (hasta −14 %). Los blandos se gastan antes.'], braid: ['Trencillas', 'Gastadas provocan cortes de corriente y peor aceleración.'] };
  return {
    carId: id, name: car.name, cls: car.cls, used: used, pot: car.pot, bars: nativeBars(car, o.up, o.wear), vmaxKmh: Math.round(st.vmax * 3.6 * 32), money: S.money,
    maint: ['tyre', 'braid'].map(function (k) { return { part: k, name: info[k][0], desc: info[k][1], wear: o.wear[k] || 0, cost: maintCost(car, k) }; }),
    upgrades: UPGRADES.map(function (u) { var lv = o.up[u.id] || 0; return { id: u.id, name: u.name, desc: u.desc, level: lv, max: UPG_MAX, cost: lv >= UPG_MAX ? 0 : upgCost(car, u.id, lv) }; })
  };
}
function nativeShopAction(a, key) {
  var id = S.active, car = CARS[id], o = S.owned[id], msg = '';
  if (id == null || !o) return { ok: false, msg: 'Necesitas un coche', shop: nativeShop() };
  if (a === 'upgrade') {
    var lv = o.up[key] || 0; if (lv >= UPG_MAX) return { ok: false, msg: 'Ya está al máximo', shop: nativeShop() };
    if (upgradeTotal(o.up) >= car.pot) return { ok: false, msg: 'Este coche no admite más mejoras', shop: nativeShop() };
    var cost = upgCost(car, key, lv); if (S.money < cost) return { ok: false, msg: 'No te llega el dinero', shop: nativeShop() };
    S.money -= cost; o.up[key] = lv + 1; o.spent += cost; sfx('buy'); save(); checkAch('buy');
    msg = UPGRADES.filter(function (u) { return u.id === key; })[0].name + ' a nivel ' + (lv + 1);
  } else if (a === 'maint') {
    var mc = maintCost(car, key); if (S.money < mc) return { ok: false, msg: 'No te llega el dinero', shop: nativeShop() };
    S.money -= mc; o.wear[key] = 0; sfx('buy'); save(); msg = key === 'tyre' ? 'Neumáticos nuevos' : 'Trencillas nuevas';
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
    req: c.model != null ? 'Solo ' + CARS[c.model].name : 'Clase ' + CLASSES[c.cls].name,
    races: c.tracks.length, laps: c.timed ? 0 : c.laps, minutes: c.timed ? Math.round(c.timed / 60) : 0,
    fee: c.fee || 0, prize: Math.round((c.prize || 0) * seasonPrize()), bonus: Math.round((c.bonus || 0) * seasonPrize()), friendly: !!c.friendly,
    diff: Math.max(1, Math.min(10, Math.round((c.skill - 0.86) * 60 + c.lvl * 3))), badges: badges.filter(Boolean),
    unlocked: un, lock: un ? '' : 'Acaba en el podio de ' + champById(c.req).name, result: res, eligible: owned.length
  };
}
function nativeChamps() {
  var cur = S.current && champById(S.current.champ);
  var CUPS = [[null, 'Temporada oficial'], ['dig', 'Digital: 8 coches con cambio de carril'], ['vel', 'Copas de velocidad'], ['ral', 'Copas de rally'], ['tec', 'Copas técnicas'], ['real', 'Circuitos del mundo']];
  var sections = [{ title: 'Mis campeonatos', custom: true, champs: S.customs.map(function (c) { return nativeChampInfo(c, true); }) }];
  CUPS.forEach(function (cp) { sections.push({ title: cp[1], custom: false, champs: CHAMPS.filter(function (c) { return (c.cup || null) === cp[0]; }).map(function (c) { return nativeChampInfo(c, false); }) }); });
  return { money: S.money, season: S.season || 1, current: cur && !cur.quick ? { id: cur.id, name: cur.name, race: S.current.race, total: cur.tracks.length } : null, sections: sections };
}
function nativeChampAction(a, id) {
  if (a === 'enter') {
    var c = champById(id); if (!c) return false;
    var owned = Object.keys(S.owned).map(Number).filter(function (x) { return eligible(c, CARS[x]); });
    if (!owned.length) return false;
    if (S.current) S.current = null;
    startChamp(c, owned, true); return true;
  }
  if (a === 'continue') { _webShow('champ'); return true; }
  if (a === 'create') { _webShow('custom'); return true; }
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
  var rows = [{ n: 'Tú', car: cur.car, p: cur.pts[0], me: true }].concat(cur.rivals.map(function (r, i) { return { n: r.name, car: r.car, p: cur.pts[i + 1], tr: r.trait, mate: !!r.mate }; }));
  rows.sort(function (a, b) { return b.p - a.p; });
  return rows.map(function (r, i) { var h = r.me ? null : h2hOf(r.n); return { pos: i + 1, name: r.n, car: CARS[r.car].name, trait: r.tr ? TRAITS[r.tr].label : '', duels: h ? h.w + '–' + h.l : '', pts: r.p, me: !!r.me, mate: !!r.mate }; });
}
function nativeChamp() {
  var cur = S.current; if (!cur) return { active: false };
  var c = champById(cur.champ), tid = c.tracks[cur.race], tr = getTrack(tid), car = CARS[cur.car], o = S.owned[cur.car], q = cur.quali, cd = (cur.cond || [])[cur.race] || {};
  var notes = [];
  if (c.noMag) notes.push('Sin imán: el coche se cruza mucho más en las curvas.');
  if (c.tank) notes.push('Depósito para ' + c.tank + ' vueltas: tendrás que parar en boxes (zona PIT tras la meta). Sales con ' + Math.round(setupFor(cur.car, tid).fuel * 100) + ' %.');
  var sp = cur.sponsor;
  return {
    active: true, quick: !!c.quick, name: c.name, race: cur.race + 1, total: c.tracks.length, money: S.money,
    track: { name: tr.name, country: tr.def.real ? tr.def.country : '', km: tr.def.real ? tr.def.km : 0, length: +tr.len.toFixed(1), record: S.records[tid] ? fmtT(S.records[tid]) : '', map: nativeMapPoints(tr) },
    rain: !!cd.rain, night: !!cd.night, laps: c.timed ? 0 : c.laps, minutes: c.timed ? Math.round(c.timed / 60) : 0, digital: !!c.digital, notes: notes,
    banter: cur.rivals.length ? (function () { var d = document.createElement('div'); d.innerHTML = banter(cur); return { who: d.querySelector('.meta').textContent, line: d.querySelector('.qt').textContent }; })() : null,
    sponsor: sp ? { name: sp.name, color: sp.color, goal: nativeStrip(GOALS[sp.goal]), bonus: sp.bonus || 0 } : null,
    car: { id: cur.car, name: car.name, bars: (function () { var b = statBars(playerStats(cur.car, tid, c.noMag)); return [Math.round(b.vel), Math.round(b.acc), Math.round(b.agr)]; })(), tyre: o.wear.tyre || 0, braid: o.wear.braid || 0 },
    quali: q ? { done: true, pos: q.order.indexOf(0) + 1, text: c.digital ? 'Sales en la fila ' + (Math.floor(q.order.indexOf(0) / 2) + 1) : 'Carril ' + LANE_NAMES[q.lanes[0]], laneColor: c.digital ? '' : LANE_COLORS[q.lanes[0]] }
      : { done: false, pos: 0, text: c.digital ? '2 vueltas en solitario. El orden decide la parrilla, dos coches por fila. La pole suma 1 punto.' : '2 vueltas en solitario por el carril azul. Quien clasifica antes elige carril antes. La pole suma 1 punto.', laneColor: '' },
    standings: nativeStandings(cur),
    team: c.quick ? '' : nativeStrip(teamStandings(cur)),
    log: cur.log.map(function (l, i) { return { track: getTrack(c.tracks[i]).name, pos: l }; })
  };
}
function nativeResult() {
  var last = NATIVE_ARG.result; if (!last || !S.current) return { ok: false };
  var c = champById(S.current.champ);
  return {
    ok: true, pos: last.myPos, track: last.track, prize: last.prize, replay: !!last.replay, timed: !!last.timed, laps: last.laps || 0, money: S.money,
    mate: last.mate ? { name: last.mate.name, pos: last.mate.pos, prize: last.mate.prize } : null, wages: last.wages || 0,
    sponsor: last.spon ? { name: last.spon.name, goal: nativeStrip(last.spon.goal), ok: !!last.spon.ok, pay: last.spon.pay || 0 } : null,
    tyre: last.wear.t, braid: last.wear.b, final: S.current.race >= c.tracks.length,
    rows: last.res.map(function (r, i) {
      return { pos: i + 1, name: r.name, car: r.car, color: r.color || LANE_COLORS[r.lane], me: !!r.me, total: r.total == null ? -1 : r.total, gap: r.gap == null ? -1 : r.gap,
        best: r.best || 0, fastest: !!r.fl, sectors: r.secB.map(function (v) { return v || 0; }), secColors: r.secC.slice(), pts: r.pts, offs: r.offs || 0, stops: r.stops || 0, pen: r.pen || 0 };
    })
  };
}
var _nativeChampAction = nativeChampAction;
nativeChampAction = function (a, id) {
  var cur = S.current;
  if (a === 'quali') { if (!cur) return false; audioInit(); startSession('quali'); return true; }
  if (a === 'skip') { if (!cur) return false; finishQuali(0); return true; }
  if (a === 'race') { if (!cur || !cur.quali) return false; audioInit(); startSession('race'); return true; }
  if (a === 'setup') { if (!cur) return false; var c = champById(cur.champ); setupBack = 'champ'; setupTrack = c.tracks[cur.race]; _webShow('setup'); return true; }
  if (a === 'quit') { S.current = null; save(); _webShow('home'); return true; }
  if (a === 'home') { _webShow('home'); return true; }
  if (a === 'next') { if (!cur) { _webShow('home'); return true; } var cc = champById(cur.champ); if (cur.race >= cc.tracks.length) _webShow('final'); else show('champ'); return true; }
  return _nativeChampAction(a, id);
};
