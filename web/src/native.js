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
    _webShow(name);
    if (opts.paint != null) customize(opts.paint, function () { _webShow('garage'); });
    return true;
  };
  show = function (name, arg) {
    if (NATIVE_SCREENS[name] && NATIVE.hasNativeScreen && NATIVE.hasNativeScreen(name)) {
      try { NATIVE.openScreen(name); return; } catch (e) { }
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
