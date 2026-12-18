// ===== Carrera rápida, selector de circuitos, concesionario con buscador y favoritos =====

// ---------- selector de circuitos (modal con buscador y favoritos) ----------
function trackGroups() {
  return [['⭐ Favoritos', function (t) { return S.favT && S.favT[t.id] && !t.hidden; }], ['Circuitos Scalextric', function (t) { return !t.real && !t.user && !t.digital; }], ['🌍 Circuitos del mundo', function (t) { return t.real; }], ['Mis circuitos', function (t) { return t.user; }], ['🏔 Tramos de rally (tierra)', function (t) { return t.stage; }, typeof SPECIAL_TRACKS !== 'undefined' ? SPECIAL_TRACKS : []], ['🏁 Dragster', function (t) { return t.drag; }, typeof SPECIAL_TRACKS !== 'undefined' ? SPECIAL_TRACKS : []]];
}
function trackInfo(t) {
  if (t.real) return '🌍 ' + esc(t.country) + ' · ' + t.km + ' km';
  return (t.digital ? 'Digital · ' : '') + (t.user ? 'Creado por ti' : 'Scalextric');
}
function pickTrack(sel, done, filterFn) {
  S.favT = S.favT || {};
  var m = modal('<p><b>Elige circuito</b></p><input id="tq" class="search" placeholder="🔍 Buscar circuito o país…" autocomplete="off"><div id="tl" class="picklist"></div><button class="btn ghost" id="tc" style="width:100%">Cerrar</button>');
  var box = m.querySelector('#tl'), q = m.querySelector('#tq');
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function draw() {
    var f = norm(q.value), html = '';
    trackGroups().forEach(function (g) {
      var l = TRACKS.filter(g[1]).filter(function (t) { return (!filterFn || filterFn(t)) && (!f || norm(t.name + ' ' + (t.country || '')).indexOf(f) >= 0); });
      if (g[0].indexOf('mundo') >= 0) l.sort(function (a, b) { return a.name.localeCompare(b.name); });
      if (!l.length) return;
      html += '<div class="pg">' + g[0] + ' <small>' + l.length + '</small></div>' + l.map(function (t) {
        return '<div class="pi' + (t.id === sel ? ' on' : '') + '" data-t="' + t.id + '"><div class="grow"><b>' + esc(t.name) + '</b><div class="tiny">' + trackInfo(t) + (S.records[t.id] ? ' · Récord ' + fmtT(S.records[t.id]) : '') + '</div></div><button class="star' + (S.favT[t.id] ? ' on' : '') + '" data-f="' + t.id + '">★</button></div>';
      }).join('');
    });
    box.innerHTML = html || '<p class="hint">Ningún circuito coincide.</p>';
  }
  box.onclick = function (e) {
    var f = e.target.closest('[data-f]');
    if (f) { var id = f.getAttribute('data-f'); if (S.favT[id]) delete S.favT[id]; else S.favT[id] = 1; save(); draw(); return; }
    var it = e.target.closest('[data-t]'); if (it) { m.close(); done(it.getAttribute('data-t')); }
  };
  q.oninput = draw; m.querySelector('#tc').onclick = function () { m.close(); };
  draw();
  var on = box.querySelector('.pi.on'); if (on) on.scrollIntoView({ block: 'center' });
}

// ---------- carrera rápida ----------
var QR = null;
SCREENS.quick = function scrQuick(root) {
  var ids = Object.keys(S.owned).map(Number);
  if (!ids.length) { root.innerHTML = topbar('Carrera rápida', 'home') + '<div class="card warn">Necesitas un coche. Pasa por el concesionario.</div>'; bindNav(root); return; }
  if (!QR) QR = { car: S.active != null ? S.active : ids[0], tid: 'judia', laps: 5, diff: 'normal', weather: 'dry', light: 'day', nm: false };
  if (!S.owned[QR.car]) QR.car = ids[0];
  var car = CARS[QR.car], def = trackDef(QR.tid) || TRACKS[0], tr = getTrack(def.id);
  function chips(k, vals) { return '<div class="chips">' + vals.map(function (v) { return '<button class="chip' + (QR[k] === v[0] ? ' on' : '') + '" data-k="' + k + '" data-v="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>'; }
  root.innerHTML = topbar('Carrera rápida', 'home') +
    '<p class="hint">Una carrera suelta contra la máquina, sin dinero en juego ni desgaste. Ideal para probar coches y circuitos.</p>' +
    '<div class="card active-car tap" id="pc">' + carIcon(car) + '<div class="grow"><div class="meta">Tu coche · toca para cambiar</div><div class="cn">' + esc(car.name) + '</div>' + bars(carStats(car, S.owned[QR.car].up)) + '</div></div>' +
    '<div class="card tap" id="pt"><div class="grow"><div class="meta">Circuito · toca para cambiar</div><div class="cn big">' + esc(def.name) + '</div><div class="meta">' + trackInfo(def) + ' · ' + (def.digital ? '8 coches, 2 carriles' : '4 coches, 4 carriles') + '</div></div>' + miniMap(tr, 110, 74) + '</div>' +
    '<div class="card col"><div class="cn">Vueltas: <b id="lv">' + QR.laps + '</b></div><input type="range" min="1" max="15" id="laps" value="' + QR.laps + '"></div>' +
    '<div class="card col"><div class="cn">Rivales</div>' + chips('diff', [['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil'], ['leyenda', 'Leyenda']]) +
    '<div class="cn" style="margin-top:10px">Condiciones</div>' + chips('weather', [['dry', '☀️ Seco'], ['rain', '🌧 Lluvia']]) + chips('light', [['day', '🌤 Mañana'], ['dusk', '🌇 Tarde'], ['night', '🌙 Noche']]) +
    (def.digital ? '' : chips('nm', [[false, '🧲 Con imán'], [true, 'Sin imán']])) + '</div>' +
    '<button class="btn big" id="go">⚡ ¡A correr!</button>';
  bindNav(root);
  root.querySelector('#pc').onclick = function () {
    var m = modal('<p><b>Elige coche</b></p><div class="picklist">' + ids.map(function (id) { return '<div class="pi' + (id === QR.car ? ' on' : '') + '" data-c="' + id + '"><div class="grow"><b>' + esc(CARS[id].name) + '</b><div class="tiny">' + CLASSES[CARS[id].cls].name + ' · ' + upgradeTotal(S.owned[id].up) + ' mejoras</div></div></div>'; }).join('') + '</div><button class="btn ghost" id="cc" style="width:100%">Cerrar</button>');
    m.querySelector('.picklist').onclick = function (e) { var it = e.target.closest('[data-c]'); if (it) { QR.car = +it.getAttribute('data-c'); m.close(); rerender(scrQuick, root); } };
    m.querySelector('#cc').onclick = function () { m.close(); };
  };
  root.querySelector('#pt').onclick = function () { pickTrack(QR.tid, function (t) { QR.tid = t; rerender(scrQuick, root); }); };
  root.querySelector('#laps').oninput = function (e) { QR.laps = +e.target.value; root.querySelector('#lv').textContent = QR.laps; };
  root.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-k'), v = b.getAttribute('data-v'); QR[k] = v === 'true' ? true : v === 'false' ? false : v; rerender(scrQuick, root); }; });
  root.querySelector('#go').onclick = function () {
    audioInit();
    var d = DIFFS[QR.diff];
    var c = { id: 'quick', name: 'Carrera rápida', quick: true, friendly: true, cls: car.cls, tracks: [def.id], laps: QR.laps, lvl: d.lvl, skill: d.skill, diff: QR.diff,
      digital: def.digital || undefined, noMag: !def.digital && QR.nm || undefined, weather: QR.weather, light: QR.light, prize: 0, bonus: 0, fee: 0 };
    S.quickChamp = c; S.active = QR.car; save();
    startChamp(c, [QR.car], true);
  };
};

// ---------- concesionario: buscador, orden, filtros y favoritos ----------
var DQ = { q: '', sort: 'price', afford: false };
function renderDealerList(list, root) {
  S.fav = S.fav || {};
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  var f = norm(DQ.q);
  var cars = CARS.filter(function (c) {
    if (dealerTab === 'FAV') { if (!S.fav[c.id]) return false; } else if (dealerTab !== 'ALL' && c.cls !== dealerTab) return false;
    if (f && norm(c.name + ' ' + c.year + ' ' + CLASSES[c.cls].name).indexOf(f) < 0) return false;
    if (DQ.afford && !S.owned[c.id] && c.price > S.money) return false;
    return true;
  });
  var key = { price: function (c) { return c.price; }, cv: function (c) { return -c.cv; }, pw: function (c) { return -c.cv / c.kg; }, year: function (c) { return c.year; }, pot: function (c) { return -c.pot; } }[DQ.sort];
  cars.sort(function (a, b) { return key(a) - key(b); });
  list.innerHTML = '';
  if (!cars.length) { list.innerHTML = '<p class="hint">' + (dealerTab === 'FAV' ? 'Marca coches con ★ para tenerlos aquí.' : 'Ningún coche coincide con la búsqueda.') + '</p>'; return; }
  list.appendChild(el('<div class="tiny count">' + cars.length + ' coches</div>'));
  cars.forEach(function (car) {
    var own = !!S.owned[car.id];
    var d = el('<div class="card car cls-' + car.cls + '">' + carIcon(car, true) + '<div class="grow"><div class="cn">' + esc(car.name) + ' <small>' + car.year + '</small></div>' +
      '<div class="meta">' + (dealerTab === 'ALL' || dealerTab === 'FAV' ? '<span class="clsb">' + CLASSES[car.cls].name + '</span> ' : '') + car.cv + ' CV · ' + car.kg + ' kg · ' + Math.round(car.cv / car.kg * 1000) + ' CV/t</div>' + potStars(car) +
      (MONO_MODELS[car.id] ? '<span class="badge">Monomarca: ' + esc(MONO_MODELS[car.id]) + '</span>' : '') +
      bars(carStats(car, {})) + '</div><div class="buy"><button class="star' + (S.fav[car.id] ? ' on' : '') + '" data-fav="1">★</button>' + (own ? '<span class="owned">En garaje</span>' : '<div class="price">' + fmt(car.price) + '</div><button class="btn small" data-buy="1"' + (S.money < car.price ? ' disabled' : '') + '>Comprar</button>') + '</div></div>');
    d.querySelector('[data-fav]').onclick = function (e) { e.stopPropagation(); if (S.fav[car.id]) delete S.fav[car.id]; else S.fav[car.id] = 1; save(); this.classList.toggle('on'); if (dealerTab === 'FAV') renderDealerList(list, root); };
    var b = d.querySelector('[data-buy]');
    if (b) b.onclick = function () {
      confirmBox('¿Comprar <b>' + esc(car.name) + '</b> por ' + fmt(car.price) + '?', function () {
        S.money -= car.price; S.owned[car.id] = { up: {}, spent: 0, setup: {}, wear: { tyre: 0, braid: 0 }, custom: null };
        UPGRADES.forEach(function (u) { S.owned[car.id].up[u.id] = 0; });
        S.active = car.id; save(); sfx('buy'); toast('¡' + car.name + ' comprado!'); checkAch('buy'); rerender(SCREENS.dealer, root);
      });
    };
    list.appendChild(d);
  });
  paintCarIcons(list);
}
