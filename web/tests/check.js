// Pruebas automáticas del motor (v6.22). Se inyectan en la página construida y se ejecutan en Chrome sin ventana:
//   web/tests/run.sh      (en GitHub Actions se lanza antes de compilar: si falla, no se publica)
window.SYNC_START = true;
window.addEventListener('load', function () { setTimeout(function () {
  var out = [], bad = 0, half = function () { return 0.5; };
  window.addEventListener('error', function (e) { bad++; out.push('ERROR ' + e.message); });
  function test(name, fn) { try { var r = fn(); if (r) { bad++; out.push('FALLO ' + name + ': ' + r); } else out.push('ok ' + name); } catch (e) { bad++; out.push('FALLO ' + name + ': ' + e.message); } }
  function car(c, up) { var pool = CARS.filter(function (k) { return eligible(c, k); }).sort(function (a, b) { return a.cv / a.kg - b.cv / b.kg; }), k = pool[pool.length >> 1]; S.owned = {}; S.owned[k.id] = { up: up || {}, spent: 0, setup: {}, wear: { tyre: 0, braid: 0 }, custom: null }; S.active = k.id; return k; }
  function begin(c, up) { S.current = null; S.money = 1e6; var k = car(c, up); startChamp(c, [k.id], true); var cur = S.current; cur.sponsor = null; delete cur.offers; delete cur.fmt; cur.event = null; cur.cond = []; return cur; }
  S.lang = 'es'; S.gfx3d = false; S.sound = false; S.tutorialAsked = S.tutorialDone = true; S.replayMode = 'never'; S.season = 1; S.results = {}; S.tips = {};
  var normal = CHAMPS.filter(function (c) { return !c.club && !c.timed && !c.hidden; });

  test('todos los campeonatos tienen coche, circuito y premio', function () { return CHAMPS.filter(function (c) { return !CARS.some(function (k) { return eligible(c, k); }) || c.tracks.some(function (t) { return !trackDef(t); }) || !isFinite(c.prize || 0); }).map(function (c) { return c.id; }).join(', '); });
  test('ninguna pista se pisa a sí misma', function () { var ids = {}; TRACKS.forEach(function (d) { ids[d.id] = 1; }); CHAMPS.concat(SPECIAL_TRACKS.map(function (t) { return { tracks: [t.id] }; })).forEach(function (c) { c.tracks.forEach(function (t) { ids[t] = 1; }); });
    return Object.keys(ids).filter(function (id) { var t = getTrack(id); return !t.drag && trackMinSep(t) < (t.stage ? 0.2 : 0.5); }).join(', '); });
  test('los tramos de rally tienen un solo carril estrecho', function () { return SPECIAL_TRACKS.filter(function (d) { return d.stage && getTrack(d.id).half > 0.06; }).map(function (d) { return d.id; }).join(', '); });
  test('los reglajes guardados llegan a la carrera', function () { var k = car(champById('gtopen')), v = { mag: 1, gear: -1, tyre: 'D', fuel: 0.8, qtyre: true, groove: true, wf: 1, wr: -2 }; carRec(k.id).setup.ovalo = v; var g = setupFor(k.id, 'ovalo'); return Object.keys(v).filter(function (x) { return g[x] !== v[x]; }).join(', '); });
  test('mejorar el coche da ventaja en todos los campeonatos', function () { return normal.filter(function (c) { return champDisc(c) !== 'drag'; }).filter(function (c) {
      var gap = function (lv) { var cur = begin(c, { mot: lv, mag: lv, tyr: lv, tra: lv, cha: lv, gui: lv }); cur.rivals.forEach(function (r) { r.skill = c.skill; }); aiPace(cur, c, c.tracks[0]); return cur.aiq.pT ? Math.min.apply(null, cur.aiq.rt) / cur.aiq.pT : NaN; };
      return !(gap(5) > gap(0) + 0.02); }).map(function (c) { return c.id; }).join(', '); });
  test('en cualquier puesto el dinero y los puntos son números', function () { var err = []; ['ini', 'rt_novel', 'dg_calle'].concat(CHAMPS.filter(function (c) { return c.digital; }).slice(0, 1).map(function (c) { return c.id; })).forEach(function (id) {
      var c = champById(id), n = begin(c).rivals.length + 1;
      for (var pos = 1; pos <= n; pos++) {
        var cur = begin(c); finishQuali(0); if (cur.quali) { cur.quali.picking = false; if (!cur.quali.lanes || cur.quali.lanes.some(function (x) { return x == null; })) cur.quali.lanes = cur.rivals.concat([0]).map(function (x, i) { return [1, 0, 2, 3][i % 4] % (c.digital ? 2 : 4); }); }
        startSession('race'); var P = R.player, rest = R.racers.filter(function (r) { return r !== P; }); R.phase = 'race'; R.t = 60;
        rest.splice(pos - 1, 0, P); rest.forEach(function (r, i) { r.finished = true; r.finishTime = 50 + i; r.lap = R.laps; r.bestLap = 15 + i * 0.1; r.lastLap = r.bestLap; }); R.done = true; R.bracket = null; R.forceOrder = rest;
        var got = null, sh0 = show; show = function (n, a) { if (n === 'result') got = a; }; try { endRace(); } finally { show = sh0; }
        if (!got || !isFinite(got.prize) || got.res.some(function (x) { return !isFinite(x.pts); }) || !isFinite(S.money) || S.money == null || (S.current && S.current.pts.some(function (x) { return !isFinite(x); }))) err.push(id + ' ' + pos + 'º');
        R = null;
      } }); return err.join(', '); });
  test('una partida con el dinero roto se repara', function () { var keep = localStorage.getItem(SAVE_KEY); localStorage.setItem(SAVE_KEY, JSON.stringify({ owned: { 1: { up: {}, setup: {}, wear: {} } }, money: null, moneyOk: 777 })); load(); var ok = S.money === 777 && S.owned[1]; if (keep) localStorage.setItem(SAVE_KEY, keep); return ok ? '' : 'dinero ' + S.money; });
  document.body.innerHTML = '<pre id="res">' + (bad ? 'RESULTADO: ' + bad + ' FALLOS' : 'RESULTADO: TODO BIEN') + '\n' + out.join('\n').replace(/</g, '&lt;') + '</pre>';
}, 300); });
