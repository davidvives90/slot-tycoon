// ===== ONLINE (v6.2): cuenta, guardado en la nube, rankings globales, sombras de otros jugadores y carreras en directo =====
// Servidor: Supabase (proyecto «La Bolsa», tablas y funciones sr_*). Todo pasa por funciones del servidor que comprueban
// el secreto del jugador; las tablas no se pueden leer ni escribir directamente.
var NET_URL = 'https://qglbfkdllorvozaswxbr.supabase.co';
var NET_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFnbGJma2RsbG9ydm96YXN3eGJyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0Njc3OTIsImV4cCI6MjExMjA0Mzc5Mn0.W7yYhI3W7JOvUvFCamX-giCtSsaUGVy6yHplNYQA7I8';
var NET = { busy: false, msg: '', rank: null, rankKey: '', mine: null, wr: {}, lastSync: 0, dirty: false, room: null };

function netRpc(fn, args) {
  // v6.9: tiempo máximo de 20 s; antes una petición colgada (cambio de red) dejaba «Guardando en la nube…» para siempre
  var ac = window.AbortController ? new AbortController() : null, to = ac ? setTimeout(function () { ac.abort(); }, 20000) : 0;
  return fetch(NET_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers: { 'apikey': NET_KEY, 'Authorization': 'Bearer ' + NET_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}), signal: ac ? ac.signal : undefined
  }).catch(function (e) { throw new Error(e && e.name === 'AbortError' ? 'Sin respuesta del servidor' : 'Sin conexión'); }).finally(function () { clearTimeout(to); }).then(function (r) { return r.text().then(function (t) { var d = t ? JSON.parse(t) : null; if (!r.ok) throw new Error((d && d.message) || ('Error ' + r.status)); return d; }); });
}
function netOn() { return !!(S.online && S.online.id); }
function netSecret() { var a = new Uint8Array(24); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; }); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
function netTask(label, p) {
  // v6.9: contador de tareas en marcha (antes, si una acababa, la otra seguía «en marcha» o al revés)
  NET.jobs = (NET.jobs || 0) + 1; NET.busy = true; NET.msg = label + '…';
  var done = function () { NET.jobs = Math.max(0, NET.jobs - 1); NET.busy = NET.jobs > 0; };
  return p.then(function (r) { done(); if (NET.msg === label + '…') NET.msg = ''; return r; }, function (e) { done(); NET.msg = '⚠ ' + (e && e.message ? e.message : 'Sin conexión'); throw e; });
}
// ---------- cuenta ----------
function placeholderName(n) { n = String(n || '').trim(); return /^(t[uú]|yo|piloto)$/i.test(n) || /^Piloto \d{4}$/.test(n); }
function nameProblem(n) { n = String(n || '').trim(); if (n.length < 3) return 'Escribe tu nombre (mínimo 3 letras)'; if (n.length > 20) return 'Máximo 20 letras'; if (placeholderName(n)) return 'Elige tu nombre de piloto'; if (!cleanName(n)) return 'Ese nombre no está permitido'; return ''; }
// v6.9: nombre de piloto obligatorio. Lo pone en el perfil y, si la cuenta online tenía uno provisional, también en la nube
function netSetName(n) {
  n = String(n || '').trim(); var bad = nameProblem(n); if (bad) { NET.msg = bad; return Promise.resolve(null); }
  pilot().name = n; save();
  if (netOn() && (placeholderName(S.online.name) || S.online.name !== n && !S.online.renamed)) return netTask('Guardando tu nombre', netRpc('sr_rename', { p_id: S.online.id, p_secret: S.online.secret, p_name: n }).then(function (nm) { S.online.name = nm; save(); NET.msg = '✅ Ahora eres ' + nm; netProfile(); return nm; }));
  NET.msg = '✅ Ahora eres ' + n; return Promise.resolve(n);
}
function needName() { return !hasName() || placeholderName(myName()) || (netOn() && placeholderName(S.online.name)); }
function netRegister(name) {
  var sec = netSecret(), nm = String(name || (hasName() ? myName() : '')).trim().slice(0, 20);
  // v6.9: hace falta un nombre de verdad (antes se registraba como «Tú» o «Piloto 1234»)
  var bad = nameProblem(nm); if (bad) { NET.msg = bad; return Promise.resolve(null); }
  pilot().name = nm; save();
  return netTask('Creando cuenta', netRpc('sr_register', { p_name: nm, p_secret: sec }).then(function (id) {
    S.online = { id: id, secret: sec, name: nm }; save(); NET.msg = '✅ Cuenta creada. Guarda tu código de recuperación.';
    netProfile(); return id;
  }));
}
function netProfile() {
  if (!netOn()) return Promise.resolve(false);
  var p = pilot();
  return netRpc('sr_profile', { p_id: S.online.id, p_secret: S.online.secret, p_name: S.online.name, p_pilot: { lvl: p.lvl, rep: p.rep, wins: p.wins, titles: p.titles, num: p.num, helmet: p.helmet } }).catch(function () { return false; });
}
// código de recuperación: id + secreto (para jugar con la misma cuenta en otro móvil)
function netCode() { return netOn() ? 'SR1-' + btoa(S.online.id + ':' + S.online.secret).replace(/=+$/, '') : ''; }
function netParseCode(code) {
  try { var raw = atob(String(code || '').trim().replace(/^SR1-/, '')), k = raw.indexOf(':'); if (k < 0) return null; return { id: raw.slice(0, k), secret: raw.slice(k + 1) }; } catch (e) { return null; }
}
// ---------- guardado en la nube ----------
function netSnapshot() { var c = JSON.parse(JSON.stringify(S)); delete c.online; return c; }
function netUpload(silent) {
  if (!netOn()) return Promise.resolve(false);
  var pr = netRpc('sr_save_put', { p_id: S.online.id, p_secret: S.online.secret, p_data: netSnapshot() }).then(function (t) { S.online.saved = t; NET.dirty = false; NET.lastSync = Date.now(); save(); if (!silent) NET.msg = '☁ Partida guardada en la nube'; return true; });
  return silent ? pr.catch(function () { return false; }) : netTask('Guardando en la nube', pr);
}
function netRestore(code) {
  var c = netParseCode(code); if (!c) { NET.msg = '⚠ Código no válido'; return Promise.reject(new Error('código')); }
  return netTask('Recuperando partida', netRpc('sr_save_get', { p_id: c.id, p_secret: c.secret }).then(function (d) {
    if (!d || !d.data) { S.online = { id: c.id, secret: c.secret, name: (d && d.name) || 'Piloto' }; save(); NET.msg = 'Cuenta vinculada (no tenía partida en la nube)'; return false; }
    var keep = { id: c.id, secret: c.secret, name: d.name || 'Piloto', saved: d.updated_at };
    S = d.data; S.online = keep; save(); NET.msg = '✅ Partida recuperada'; return true;
  }));
}
// subida automática: tras cada carrera, como mucho cada 2 minutos
function netAutoSync() { NET.dirty = true; if (netOn() && Date.now() - NET.lastSync > 120000) { NET.lastSync = Date.now(); netUpload(true); netProfile(); } }
// v6.13: guardado 100 % automático — lo pendiente se sube a los 2 min aunque no corras más, y al salir del juego
function netFlush() { if (netOn() && NET.dirty) { NET.lastSync = Date.now(); netUpload(true); } }
setInterval(function () { if (NET.dirty && netOn() && Date.now() - NET.lastSync > 120000) netFlush(); }, 30000);

// ---------- vueltas, rankings y sombras ----------
function netTrackKey(track, nm) { if (R && R.event && R.track === track) return R.event.key; return track.def.id + (nm ? '_nm' : ''); }
// se envía la vuelta si mejora tu mejor marca local para ese circuito, carril y coche (con su sombra si la hay)
function netLap(p, lt, ghost) {
  if (!netOn() || !R || R.mode === 'tutorial' || R.mode === 'online' || R.aided || lt < 2) return; // con ayudas no cuenta para los rankings
  var key = netTrackKey(R.track, R.noMag) + '|' + p.lane + '|' + p.car.id; S.netBest = S.netBest || {};
  if (S.netBest[key] && lt >= S.netBest[key]) return;
  S.netBest[key] = lt; save();
  var setup = setupFor(p.car.id, R.track.def.id) || {};
  netRpc('sr_lap_submit', { p_id: S.online.id, p_secret: S.online.secret, p_track: netTrackKey(R.track, R.noMag), p_lane: p.lane, p_cls: p.car.cls, p_car: p.car.id, p_time: +lt.toFixed(3),
    p_setup: setup, p_up: p.up || {}, p_ghost: ghost ? JSON.stringify(ghost) : null })
    .then(function (r) { if (r && R && r.rank && raceLike()) { R.postRank = '🌍 Puesto ' + r.rank + ' de ' + r.total + ' en el ranking mundial de este carril'; return; } if (r && R && r.rank) flash('🌍 Puesto ' + r.rank + ' de ' + r.total + ' en el ranking mundial de este carril', false, r.rank === 1 ? 'p' : 'g'); })
    .catch(function () { delete S.netBest[key]; });
}
function netRanking(track, lane, cls) {
  var k = track + '|' + lane + '|' + (cls || '');
  return netTask('Cargando ranking', netRpc('sr_ranking', { p_track: track, p_lane: lane == null ? null : +lane, p_cls: cls || null, p_limit: 100 }).then(function (rows) {
    NET.rank = rows || []; NET.rankKey = k; NET.msg = ''; return rows;
  }));
}
// v6.10: todas las vueltas registradas (la tabla del ranking filtra en el móvil por circuito, clase, potencia y carril)
function netAllLaps(force) {
  if (NET.allBusy || (!force && NET.all && Date.now() - NET.allAt < 120000)) return;
  NET.allBusy = true;
  netTask('Cargando tiempos', netRpc('sr_laps_all', { p_track: null, p_limit: 1500 })).then(function (rows) { NET.all = Array.isArray(rows) ? rows : []; NET.allAt = Date.now(); NET.allBusy = false; }, function () { NET.allBusy = false; });
}
function allLapsData() {
  var me = S.online && S.online.id, cnt = {};
  return (Array.isArray(NET.all) ? NET.all : []).map(function (r) {
    var c = CARS[r.car], g = r.track + '|' + r.lane; cnt[g] = (cnt[g] || 0) + 1;
    return { lapId: r.lap_id, pid: r.player_id || '', me: r.player_id === me, name: r.name, trackId: r.track, track: trackName(r.track), laneId: r.lane, lane: LANE_NAMES[r.lane] || '',
      car: c ? c.name : '?', clsId: r.cls, cls: CLASSES[r.cls] ? CLASSES[r.cls].name : r.cls, cv: c ? cvEff(c, r.up || {}) : 0, t: +r.lap_time, time: fmtT(+r.lap_time), pos: cnt[g],
      ghost: !!r.has_ghost, setup: setupSummary(r.setup), up: upSummary(r.up) };
  });
}
function netMine() {
  if (!netOn()) return Promise.resolve([]);
  return netTask('Cargando tus puestos', netRpc('sr_my_ranks', { p_id: S.online.id }).then(function (rows) { NET.mine = rows || []; NET.msg = ''; return rows; }));
}
// sombra de un jugador (o la del récord del circuito y carril)
function netGhost(lapId) { return netRpc('sr_ghost', { p_lap_id: lapId }).then(function (g) { if (!g || !g.ghost) throw new Error('Esa vuelta no tiene sombra'); var gh = JSON.parse(g.ghost); gh.who = g.name; gh.t = g.time; gh.car = g.car; return gh; }); }
function netRecordGhost(track, lane) {
  return netRpc('sr_ranking', { p_track: track, p_lane: lane, p_cls: null, p_limit: 20 }).then(function (rows) {
    var top = (rows || []).filter(function (r) { return r.has_ghost; })[0]; if (!top) throw new Error('Aún no hay sombra de récord aquí');
    return netGhost(top.lap_id);
  });
}

// ---------- sombra en entrenamiento: tu mejor con este coche, tu mejor total o la del récord ----------
var GHOST_MODES = [['car', '👻 Mi mejor (este coche)'], ['best', '👻 Mi mejor sombra'], ['wr', '🌍 Sombra del récord'], ['off', '👻 Sin sombra']];
function practiceGhost() {
  if (!R || R.mode !== 'practice') return;
  var gk = R.track.def.id + '_' + R.player.lane + (R.noMag ? '_nm' : ''), m = S.ghostMode || 'best';
  S.ghostsCar = S.ghostsCar || {};
  if (m === 'off') R.ghost = null;
  else if (m === 'car') R.ghost = S.ghostsCar[gk + '_c' + R.player.car.id] || null;
  else if (m === 'best') R.ghost = S.ghosts[gk] || null;
  else if (m === 'wr') {
    R.ghost = NET.wr[gk] || null;
    if (!NET.wr[gk]) netRecordGhost(netTrackKey(R.track, R.noMag), R.player.lane).then(function (g) { NET.wr[gk] = g; if (R && R.mode === 'practice' && S.ghostMode === 'wr') { R.ghost = g; flash('🌍 Sombra de ' + g.who + ' · ' + fmtT(g.t)); } })
      .catch(function (e) { flash('⚠ ' + (e.message || 'Sin conexión'), true); });
  }
  var b = $('btnGhost'); if (b) { b.textContent = GHOST_MODES.filter(function (x) { return x[0] === m; })[0][1] + (R.ghost ? ' · ' + fmtT(R.ghost.t) : ''); }
}
function cycleGhost() {
  var i = GHOST_MODES.map(function (x) { return x[0]; }).indexOf(S.ghostMode || 'best');
  S.ghostMode = GHOST_MODES[(i + 1) % GHOST_MODES.length][0]; save(); practiceGhost();
}
// correr contra la sombra de otro jugador (desde el ranking)
function netRaceGhost(lapId, tid, lane) {
  return netTask('Descargando sombra', netGhost(lapId).then(function (g) {
    var base = tid.replace(/_nm$/, ''), gk = base + '_' + lane + (/_nm$/.test(tid) ? '_nm' : '');
    NET.wr[gk] = g; S.ghostMode = 'wr'; save();
    audioInit(); startSession('practice', { tid: base, lane: +lane, noMag: /_nm$/.test(tid) });
    return true;
  }));
}

// ---------- carreras en directo (Supabase Realtime) ----------
// Cada móvil simula su coche y envía su posición 10 veces por segundo; los rivales se dibujan donde dicen estar.
function netClient() { if (!NET.sb && window.supabaseCreate) NET.sb = window.supabaseCreate(NET_URL, NET_KEY, { realtime: { params: { eventsPerSecond: 20 } } }); return NET.sb; }
function roomCode() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ', s = ''; for (var i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function netRoomJoin(code, host, cfg) {
  var sb = netClient(); if (!sb) { NET.msg = '⚠ Sin módulo de tiempo real'; return; }
  netRoomLeave();
  var me = { id: S.online ? S.online.id : 'anon-' + netSecret().slice(0, 8), name: hasName() ? myName() : 'Piloto', car: S.active, lvl: pilot().lvl };
  var room = NET.room = { code: code, host: host, me: me, players: {}, cfg: cfg || null, started: false, ch: null, results: {} };
  room.players[me.id] = me;
  var ch = sb.channel('sr-room-' + code, { config: { broadcast: { self: false } } });
  ch.on('broadcast', { event: 'hello' }, function (m) {
    var p = m.payload; room.players[p.id] = p;
    if (room.host) { assignLanes(room); ch.send({ type: 'broadcast', event: 'lobby', payload: { players: room.players, cfg: room.cfg } }); }
  });
  ch.on('broadcast', { event: 'lobby' }, function (m) { room.players = m.payload.players; room.cfg = m.payload.cfg; room.players[me.id] = room.players[me.id] || me; });
  ch.on('broadcast', { event: 'start' }, function (m) { room.cfg = m.payload.cfg; room.players = m.payload.players; onlineStart(room, m.payload.at); });
  ch.on('broadcast', { event: 'st' }, function (m) { if (R && R.mode === 'online') onlineRemote(m.payload); });
  ch.on('broadcast', { event: 'fin' }, function (m) { onlineGotFin(m.payload); });
  ch.on('broadcast', { event: 'bye' }, function (m) { delete room.players[m.payload.id]; });
  ch.subscribe(function (status) {
    if (status === 'SUBSCRIBED') { netClockSync(); NET.msg = host ? 'Sala ' + code + ' creada. Pasa el código a tus amigos.' : 'Conectado a la sala ' + code; ch.send({ type: 'broadcast', event: 'hello', payload: me }); }
    else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') NET.msg = '⚠ No se pudo conectar a la sala';
  });
  room.ch = ch;
  if (host) assignLanes(room);
  if (host && cfg && cfg.pub) { netRoomPub(); clearInterval(NET.pubT); NET.pubT = setInterval(netRoomPub, 20000); }
}
// v6.10: salas públicas (aparecen en la lista de «Salas abiertas» mientras el anfitrión espera)
function netRoomPub(started) {
  var r = NET.room; if (!r || !r.host || !r.cfg || !r.cfg.pub || !netOn()) { clearInterval(NET.pubT); return; }
  netRpc('sr_room_publish', { p_id: S.online.id, p_secret: S.online.secret, p_code: r.code, p_track: r.cfg.tid, p_laps: r.cfg.laps, p_spec: r.cfg.spec == null ? null : r.cfg.spec, p_players: Object.keys(r.players).length, p_started: !!started }).catch(function () { });
}
function netRoomsList() { netTask('Buscando salas', netRpc('sr_rooms_open', {})).then(function (rows) { NET.rooms = Array.isArray(rows) ? rows : []; NET.msg = NET.rooms.length ? '' : 'No hay salas abiertas ahora mismo. Crea una pública y espera a que entre alguien.'; }, function () { }); }
// retos entre amigos: un código con la vuelta para correr contra su sombra
function netChallenge(lapId) {
  if (!lapId) return 'Sin vuelta';
  var code = 'SR' + lapId.toString(36).toUpperCase(), row = (NET.all || []).filter(function (r) { return r.lap_id === lapId; })[0];
  var txt = '🏁 Te reto en Slot Racing: bate mi vuelta' + (row ? ' de ' + fmtT(+row.lap_time) + ' en ' + trackName(row.track) : '') + '. Abre Online → «Aceptar reto» y escribe el código ' + code;
  if (NATIVE && NATIVE.shareText) { NATIVE.shareText(txt); return ''; }
  return 'Código del reto: ' + code;
}
function netAccept(code) {
  code = String(code || '').trim().toUpperCase().replace(/^SR/, ''); var id = parseInt(code, 36);
  if (!id) return 'Código no válido';
  netTask('Buscando el reto', netRpc('sr_lap_info', { p_lap_id: id })).then(function (rows) {
    var r = Array.isArray(rows) ? rows[0] : rows; if (!r) { NET.msg = '⚠ No existe ese reto'; return; }
    if (!r.has_ghost) { NET.msg = '⚠ Esa vuelta de ' + r.name + ' no tiene sombra (no se hizo en entrenamiento). Su tiempo: ' + fmtT(+r.lap_time); return; }
    NET.msg = ''; nativeOnlineAction('ghost', id, r.track, r.lane);
  }, function () { });
  return '';
}
function assignLanes(room) { Object.keys(room.players).slice(0, 4).forEach(function (id, i) { room.players[id].lane = [1, 2, 0, 3][i]; }); }
function netRoomLeave() { var r = NET.room; if (r && r.host && r.cfg && r.cfg.pub && netOn()) netRpc('sr_room_close', { p_id: S.online.id, p_secret: S.online.secret, p_code: r.code }).catch(function () { }); clearInterval(NET.pubT); if (r && r.ch) { try { r.ch.send({ type: 'broadcast', event: 'bye', payload: { id: r.me.id } }); NET.sb.removeChannel(r.ch); } catch (e) { } } NET.room = null; }
function netRoomStart() {
  var room = NET.room; if (!room || !room.host) return 'Solo quien crea la sala puede empezar';
  if (Object.keys(room.players).length < 2) return 'Hace falta al menos otro jugador';
  assignLanes(room);
  var at = serverNow() + 3500; // hora del servidor: los dos móviles salen a la vez
  room.ch.send({ type: 'broadcast', event: 'start', payload: { cfg: room.cfg, players: room.players, at: at } });
  room.started = false; if (room.cfg.pub) { clearInterval(NET.pubT); netRoomPub(true); }
  onlineStart(room, at); return '';
}
// ---------- v6.13: reloj común con el servidor ----------
// Cada móvil tiene su hora y pueden diferir segundos: la salida y los mensajes usan la hora del servidor.
function serverNow() { return Date.now() + (NET.off || 0); }
function netClockSync() {
  var best = null, n = 0;
  var one = function () {
    var t0 = Date.now();
    return netRpc('sr_now', {}).then(function (sv) {
      var t1 = Date.now(), rtt = t1 - t0, off = +sv - (t0 + t1) / 2;
      if (isFinite(off) && (!best || rtt < best.rtt)) best = { rtt: rtt, off: off };
      if (++n < 4) return one();
      if (best) { NET.off = best.off; NET.rtt = best.rtt; }
    });
  };
  return one().catch(function () { });
}
function onlineStart(room, at) {
  if (room.started) return; room.started = true; room.results = {};
  var me = room.players[room.me.id] || room.me;
  audioInit();
  // «at» viene en hora del servidor: se pasa a la hora de este móvil
  startSession('online', { tid: room.cfg.tid, laps: room.cfg.laps, lane: me.lane == null ? 1 : me.lane, room: room, at: at - (NET.off || 0) });
}
// estado de un rival recibido por la red
function onlineRemote(st) {
  if (!R || !R.track) return;
  var r = R.racers.filter(function (x) { return x.netId === st.id; })[0]; if (!r || r.finished) return;
  var L = R.track.lanes[r.lane], len = L.len;
  r.netV = st.v; r.netT = performance.now(); r.offs = st.offs || r.offs || 0; r.trapBest = Math.max(r.trapBest || 0, st.top || 0);
  // fuera de pista: se ve el trompo; al volver a la pista se reengancha (antes se quedaba congelado)
  if (st.off && !r.off) { knockOff(r, R.track); r.offs = st.offs || r.offs; }
  if (!st.off && r.off) { r.off = null; r.slide = 0; r.slideW = 0; }
  // vueltas y tiempos del rival
  if (st.lt && st.lap > (r.lapSeen || 0)) { r.lapSeen = st.lap; r.lastLap = st.lt; if (st.bl) r.bestLap = st.bl; if (st.sb) r.secBest = st.sb.slice(); r.lapStart = R.t; }
  if (st.fin && !r.finished) { r.finished = true; r.finishTime = st.ft; }
  // posición: se compensa el retraso del mensaje y se corrige poco a poco para que no dé saltos
  var age = Math.max(0, Math.min(0.6, (serverNow() - (st.t || serverNow())) / 1000));
  var target = st.lap * len + st.s + (st.off || st.fin ? 0 : st.v * age), cur = r.lap * len + r.s, err = target - cur;
  if (Math.abs(err) > 1.2 || r.off) { r.lap = Math.floor(target / len); r.s = Math.max(0, target - r.lap * len); r.idx = laneSample(L, r.s, r.idx || 0).i; r.netErr = 0; }
  else r.netErr = err;
  r.v = st.v;
}
// cada fotograma: los rivales remotos avanzan con su velocidad y absorben el error poco a poco; el jugador envía su estado
function onlineTick(dt) {
  if (!R || R.mode !== 'online' || !NET.room) return;
  var room = NET.room, p = R.player;
  R.racers.forEach(function (r) {
    if (!r.remote || r.finished || r.off || R.phase !== 'race') return;
    var L = R.track.lanes[r.lane], corr = (r.netErr || 0) * Math.min(1, dt * 6);
    r.netErr = (r.netErr || 0) - corr;
    r.s += (r.netV || 0) * dt + corr;
    while (r.s >= L.len) { r.s -= L.len; r.lap++; } if (r.s < 0) r.s = 0;
    r.idx = laneSample(L, r.s, r.idx || 0).i;
  });
  R.netT = (R.netT || 0) + dt;
  if (R.netT >= 0.08) {
    R.netT = 0;
    room.ch.send({ type: 'broadcast', event: 'st', payload: { id: room.me.id, t: serverNow(), lap: p.lap, s: +p.s.toFixed(4), v: +p.v.toFixed(3), off: !!p.off, fin: !!p.finished, ft: p.finishTime || 0,
      lt: p.lastLap || 0, bl: p.bestLap || 0, sb: p.secBest ? p.secBest.map(function (x) { return +(x || 0).toFixed(3); }) : null, offs: p.offs || 0, top: p.trapBest || 0 } });
  }
  if (p.finished && !R.finSent) onlineSendFin();
}
// al cruzar la meta se manda la telemetría de la vuelta rápida (una vez)
function onlineSendFin() {
  var room = NET.room, p = R.player; if (!room || R.finSent) return;
  R.finSent = true; R.doneAt = performance.now();
  var tb = p.telBest ? { v: p.telBest.v.map(function (x) { return +x.toFixed(3); }), t: p.telBest.t.map(function (x) { return +x.toFixed(2); }), lap: p.telBest.lap || 0 } : null;
  room.ch.send({ type: 'broadcast', event: 'fin', payload: { id: room.me.id, name: room.me.name, t: p.finishTime, best: p.bestLap || 0, tel: tb } });
}
// ¿seguimos esperando a que lleguen los demás? (máximo 25 s desde que cruzas la meta)
function onlineWaiting() {
  if (!R || R.mode !== 'online') return false;
  if (!R.finSent) onlineSendFin();
  var pending = R.racers.filter(function (r) { return r.remote && !r.finished; });
  if (!pending.length) return false;
  if (!R.waitMsg) { R.waitMsg = true; flash('🏁 Esperando a que lleguen los demás…', false, 'y'); }
  return performance.now() - (R.doneAt || performance.now()) < 25000;
}
function onlineGotFin(m) {
  var room = NET.room; if (room) room.results[m.id] = m;
  if (!R || R.mode !== 'online') return;
  var r = R.racers.filter(function (x) { return x.netId === m.id; })[0]; if (!r) return;
  r.finished = true; r.finishTime = m.t; if (m.best) r.bestLap = m.best; if (m.tel) r.telBest = m.tel;
}
// v6.13: al acabar, la misma hoja de resultados que una carrera normal (clasificación, ritmo, sectores y telemetría)
function onlineFinish() {
  var room = NET.room, p = R.player;
  var pos = positions();
  var fastest = R.racers.filter(function (r) { return r.bestLap; }).sort(function (a, b) { return a.bestLap - b.bestLap; })[0];
  var res = pos.map(function (r, i) {
    return { name: r.isPlayer ? myName() : r.name, car: r.car.name, best: r.bestLap || 0, offs: r.offs || 0, pts: 0, me: r.isPlayer, fl: r === fastest,
      stops: r.stops || 0, laps: r.finished ? R.laps : r.lap, kmh: r.finishTime && R.laps ? kmhOf(R.track.lanes[r.lane].len * R.laps / r.finishTime, r.car.cls) : 0, pen: r.pen || 0,
      total: r.finished ? r.finishTime : null, gap: i && pos[0].finished && r.finished ? r.finishTime - pos[0].finishTime : null, secB: (r.secBest || [0, 0, 0]).slice(), lane: r.lane, color: r.color, top: r.trapBest || 0 };
  });
  var sess = [0, 1, 2].map(function (k) { var v = res.map(function (x) { return x.secB[k]; }).filter(function (x) { return x; }); return v.length ? Math.min.apply(null, v) : 0; });
  res.forEach(function (x) { x.secC = x.secB.map(function (v, k) { return !v ? '' : v <= sess[k] ? 'p' : 'g'; }); });
  var myPos = pos.indexOf(p) + 1, notes = [];
  if (myPos === 1) { notes.push('🏆 ¡Has ganado la carrera online! +40 XP'); addXP(40); sfx('record'); }
  if (R.postRec) notes.push('🏆 ¡Nuevo récord del circuito! ' + fmtT(R.postRec));
  if (R.postRank) notes.push(R.postRank);
  save(); netAutoSync();
  var report = null; try { report = raceReportData(pos); } catch (e) { }
  var last = { online: true, room: room ? room.code : '', myPos: myPos, track: R.track.def.name, prize: 0, laps: R.laps, res: res, notes: notes, report: report, extras: [], wear: { t: 0, b: 0 } };
  R = null; if (room) room.started = false;
  show('result', last);
}

// ---------- datos para la pantalla nativa «Online» ----------
function upSummary(up) { return UPGRADES.map(function (u) { return (up && up[u.id]) ? u.name + ' ' + up[u.id] : null; }).filter(Boolean).join(' · ') || 'De serie'; }
function setupSummary(st) { if (!st) return ''; var tyre = { B: 'blando', M: 'medio', D: 'duro' }[st.tyre] || st.tyre || 'medio'; return 'Neumático ' + tyre + ' · imán ' + (st.mag > 0 ? '+' : '') + (st.mag || 0) + ' · desarrollo ' + (st.gear > 0 ? '+' : '') + (st.gear || 0); }
function trackName(key) {
  var em = /^ev(\d{4})w(\d{2})_(.+)$/.exec(key); if (em) return 'Evento semana ' + (+em[2]) + ' · ' + trackName(em[3]); var nm = /_nm$/.test(key), base = key.replace(/_nm$/, ''), id = base.split('@')[0], t = trackDef(id); return (t ? t.name : id) + (nm ? ' (sin imán)' : ''); }
function nativeOnline() {
  var keys = {}; Object.keys(S.records || {}).forEach(function (k) { keys[k] = 1; }); Object.keys(S.netBest || {}).forEach(function (k) { keys[k.split('|')[0]] = 1; });
  TRACKS.forEach(function (t) { if (!t.user) keys[t.id] = 1; });
  SPECIAL_TRACKS.forEach(function (t) { keys[t.id] = 1; }); // v6.21: salas y rankings de rally y dragster
  var room = NET.room, rk = NET.rankKey.split('|');
  return {
    on: netOn(), name: S.online ? S.online.name : '', needName: needName(), pilotName: hasName() && !placeholderName(myName()) ? myName() : '', code: netCode(), saved: S.online && S.online.saved ? String(S.online.saved).slice(0, 16).replace('T', ' ') : '', busy: NET.busy, msg: NET.msg,
    tracks: Object.keys(keys).sort(function (a, b) { return (S.records[b] ? 1 : 0) - (S.records[a] ? 1 : 0) || (a < b ? -1 : 1); }).slice(0, 120).map(function (k) { return { id: k, name: trackName(k), mine: S.records[k] ? fmtT(S.records[k]) : '' }; }),
    rankTrack: rk[0] || '', rankTrackName: rk[0] ? trackName(rk[0]) : '', rankLane: rk[1] === '' || rk[1] == null ? -1 : +rk[1],
    rank: (NET.rank || []).map(function (r) { return { pos: r.pos, lapId: r.lap_id, pid: r.player_id || '', helmet: r.helmet && r.helmet.length ? r.helmet.slice(0, 2) : ['#9AA8B8', '#ffffff'], name: r.name, lvl: r.lvl, car: CARS[r.car] ? CARS[r.car].name : '?', cls: CLASSES[r.cls] ? CLASSES[r.cls].name : r.cls, lane: LANE_NAMES[r.lane] || '', laneId: r.lane, time: fmtT(r.lap_time), setup: setupSummary(r.setup), up: upSummary(r.up), ghost: !!r.has_ghost, me: !!(S.online && r.player_id === S.online.id) }; }),
    mine: (NET.mine || []).map(function (r) { return { track: trackName(r.track), lane: LANE_NAMES[r.lane] || '', time: fmtT(r.lap_time), car: CARS[r.car] ? CARS[r.car].name : '', pos: r.pos, total: r.total }; }),
    room: room ? { code: room.code, host: room.host, started: room.started, track: room.cfg ? trackName(room.cfg.tid) : '', laps: room.cfg ? room.cfg.laps : 0,
      spec: room.cfg && room.cfg.spec != null && CARS[room.cfg.spec] ? CARS[room.cfg.spec].name : '',
      players: Object.keys(room.players).map(function (id) { var p = room.players[id]; return { name: p.name + (id === room.me.id ? ' (tú)' : ''), car: room.cfg && room.cfg.spec != null && CARS[room.cfg.spec] ? CARS[room.cfg.spec].name : CARS[p.car] ? CARS[p.car].name : '', lane: LANE_NAMES[p.lane] || '' }; }) } : null,
    activeCar: S.active != null && CARS[S.active] ? CARS[S.active].name : '', lanes: LANE_NAMES.slice(0, 4),
    canRename: !!S.online && !(S.online.renamed && Date.now() - S.online.renamed < 30 * 86400000), helmet: (pilot().helmet || ['#E3141B', '#ffffff']).slice(0, 2),
    ev: nativeEvent(),
    rooms: (NET.rooms || []).map(function (r) { return { code: r.code, host: r.host, track: trackName(r.track), laps: r.laps, spec: r.spec != null && CARS[r.spec] ? CARS[r.spec].name : '', players: r.players }; }),
    roomPub: !!(room && room.cfg && room.cfg.pub),
    all: (netAllLaps(false), allLapsData()), allLoaded: !!NET.all
  };
}
function nativeOnlineAction(a, x, y, z) {
  if (a === 'register') { netRegister(x); return ''; }
  if (a === 'setName') { netSetName(x); return ''; }
  if (a === 'upload') { netUpload(false); return ''; }
  if (a === 'restore') { netRestore(x).then(function (ok) { if (ok) { try { nativeGo('home'); } catch (e) { } } }); return ''; }
  if (a === 'allLaps') { netAllLaps(true); return ''; }
  if (a === 'ranking') { netRanking(x, y === '' || y == null || +y < 0 ? null : +y, z || null); return ''; }
  if (a === 'mine') { netMine(); return ''; }
  if (a === 'ghost') { netRaceGhost(+x, y, +z).catch(function () { }); return ''; }
  if (a === 'msg') { NET.msg = ''; return ''; }
  if (a === 'rename') { netRename(x); return ''; }
  if (a === 'report') { netReport(x, y).then(function () { NET.msg = 'Gracias: lo revisaremos. Con 3 denuncias deja de mostrarse.'; }, function () { }); return 'Denuncia enviada'; }
  if (a === 'evRun') { var ev = weekEvent(0); audioInit(); startSession('practice', { tid: ev.tid, lane: ev.lane, rain: ev.rain, night: ev.tod === 'night', dusk: ev.tod === 'dusk', event: ev }); return ''; }
  if (a === 'evRank') { evLoadTop(true); return ''; }
  if (a === 'evSetup') { var e2 = weekEvent(0); SPEC_CAR = e2.car; SHOP_CAR = null; setupBack = 'online'; setupTrack = e2.tid; show('setup'); return ''; }
  if (a === 'roomSetup') { var rc = NET.room && NET.room.cfg; if (!rc) return 'Sin sala'; SPEC_CAR = rc.spec != null ? rc.spec : null; SHOP_CAR = null; if (SPEC_CAR == null && S.active == null) return 'Necesitas un coche'; setupBack = 'online'; setupTrack = rc.tid; show('setup'); return ''; }
  if (a === 'roomCreate') { if (S.active == null) return 'Necesitas un coche'; var fl = String(z || ''); netRoomJoin(roomCode(), true, { tid: x, laps: Math.max(2, Math.min(20, +y || 5)), spec: fl.indexOf('spec') >= 0 ? S.active : null, pub: fl.indexOf('pub') >= 0 }); return ''; }
  if (a === 'rooms') { netRoomsList(); return ''; }
  if (a === 'challenge') return netChallenge(+x);
  if (a === 'accept') return netAccept(x);
  if (a === 'roomJoin') { if (S.active == null) return 'Necesitas un coche'; var c = String(x || '').trim().toUpperCase(); if (c.length !== 4) return 'El código tiene 4 letras'; netRoomJoin(c, false, null); return ''; }
  if (a === 'roomStart') return netRoomStart();
  if (a === 'roomLeave') { netRoomLeave(); NET.msg = ''; return ''; }
  return '';
}
// pantalla web de respaldo (navegador sin Android)
SCREENS.online = function scrOnline(root) {
  var d = nativeOnline();
  root.innerHTML = topbar('Online', 'home') + '<div class="card col"><div class="cn">' + (d.on ? esc(d.name) : 'Sin cuenta') + '</div><div class="meta">' + esc(d.msg || '') + '</div></div>' +
    (d.on ? '' : '<button class="btn big" id="reg">Crear cuenta online</button>');
  bindNav(root);
  var r = root.querySelector('#reg'); if (r) r.onclick = function () { netRegister(pilot().name).then(function () { rerender(scrOnline, root); }); };
};

// ---------- v6.4: circuitos de la comunidad ----------
function netTrackPublish(def) {
  if (!netOn()) return Promise.reject(new Error('Crea tu cuenta en Online para publicar'));
  if (!cleanName(def.name)) return Promise.reject(new Error('Cambia el nombre del circuito: contiene palabras no permitidas'));
  var tr = getTrack(def.id);
  return netRpc('sr_track_publish', { p_id: S.online.id, p_secret: S.online.secret, p_def: { id: def.id, name: def.name, segs: def.segs, digital: !!def.digital }, p_name: def.name, p_len: +tr.len.toFixed(1) })
    .then(function (code) { def.shared = code; def.author = S.online.name || pilot().name; save(); return code; });
}
function netTrackList(sort, q) { return netRpc('sr_track_list', { p_sort: sort || 'top', p_q: q || null }); }
// guarda un circuito compartido en «Mis circuitos» con su id original: así comparte ranking y sombras con todos
function netTrackImport(row) {
  var d = row.def || {}; if (!d.id || !d.segs) throw new Error('Circuito no válido');
  var have = trackDef(d.id);
  if (!have) {
    var def = { id: d.id, name: row.name, segs: d.segs, user: true, digital: !!d.digital, shared: row.code, author: row.author };
    try { var tr = buildTrack(def); if (!tr || !tr.n) throw 0; } catch (e) { throw new Error('No se ha podido montar este circuito'); }
    S.userTracks.push(def); TRACKS.push(def); save();
  }
  return trackDef(d.id);
}
function netTrackGet(code) { return netRpc('sr_track_get', { p_code: String(code || '').trim().toUpperCase() }).then(function (rows) { if (!rows || !rows.length) throw new Error('No hay ningún circuito con ese código'); return netTrackImport(rows[0]); }); }

// ---------- v6.4: evento semanal ----------
// cada semana (lunes a domingo) un circuito, una categoría y un coche de serie iguales para todos; gana la vuelta más rápida
function isoWeek(d) {
  var t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())), day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  var y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { y: t.getUTCFullYear(), w: Math.ceil(((t - y0) / 86400000 + 1) / 7) };
}
function weekEvent(off) {
  var now = new Date(Date.now() + (off || 0) * 7 * 86400000), iw = isoWeek(now), id = iw.y + 'w' + ('0' + iw.w).slice(-2);
  var r = seeded(iw.y * 100 + iw.w + 7919); for (var k = 0; k < 5; k++) r();
  var cls = CLASS_ORDER[Math.floor(r() * (CLASS_ORDER.length - 1))]; // sin dragsters en el evento semanal
  var cars = CARS.map(function (c, i) { return i; }).filter(function (i) { return CARS[i].cls === cls; });
  var car = cars[Math.floor(r() * cars.length)];
  var pool = []; CHAMPS.forEach(function (c) { if (c.cls === cls && !c.hidden) c.tracks.forEach(function (t) { if (pool.indexOf(t) < 0 && !getTrack(t).digital && !getTrack(t).stage && !getTrack(t).drag) pool.push(t); }); });
  if (!pool.length) pool = TRACKS.filter(function (t) { return !t.user && !t.digital; }).map(function (t) { return t.id; });
  var tid = pool[Math.floor(r() * pool.length)], lane = Math.floor(r() * 4), rain = r() < 0.2, tod = ['day', 'day', 'dusk', 'night'][Math.floor(r() * 4)];
  // fin: el domingo a medianoche (UTC)
  var end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())); end.setUTCDate(end.getUTCDate() + (7 - (end.getUTCDay() || 7)) + 1);
  return { id: id, week: iw.w, key: 'ev' + id + '_' + tid, tid: tid, cls: cls, car: car, lane: lane, rain: rain, tod: tod, end: end.getTime() };
}
var EVPRIZE = [[1, 6000, 150], [3, 3000, 100], [10, 1500, 60]];
function evPrizeFor(pos, total) {
  for (var i = 0; i < EVPRIZE.length; i++) if (pos <= EVPRIZE[i][0]) return { money: EVPRIZE[i][1], xp: EVPRIZE[i][2] };
  return pos <= Math.max(1, Math.ceil(total * 0.25)) ? { money: 800, xp: 40 } : { money: 300, xp: 20 };
}
// premio de la semana pasada: se cobra una vez, al abrir Online
function evCheckPrize() {
  var last = weekEvent(-1); S.evClaim = S.evClaim || {}; S.evBest = S.evBest || {};
  if (!netOn() || S.evClaim[last.id] || !S.evBest[last.id] || NET.evChecking || NET.evChecked) return;
  NET.evChecking = true; NET.evChecked = true; // una vez por sesión: si no salías en el ranking no se repite en bucle
  netTask('Comprobando el evento anterior', netRpc('sr_my_ranks', { p_id: S.online.id })).then(function (rows) {
    NET.evChecking = false; NET.msg = '';
    var me = (rows || []).filter(function (x) { return x.track === last.key && x.lane === last.lane; })[0];
    if (!me || S.evClaim[last.id]) return;
    var pz = evPrizeFor(+me.pos, +me.total);
    S.money += pz.money; S.earned += pz.money; addXP(pz.xp);
    S.evClaim[last.id] = { pos: +me.pos, total: +me.total, money: pz.money, xp: pz.xp }; save();
    NET.msg = '🏆 Evento de la semana ' + last.week + ': ' + me.pos + 'º de ' + me.total + ' · +' + fmt(pz.money) + ' y +' + pz.xp + ' XP';
    sfx('record');
  }, function () { NET.evChecking = false; });
}
function evLoadTop(force) {
  var ev = weekEvent(0);
  if (!force && NET.evTopKey === ev.key) return;
  NET.evTopKey = ev.key;
  netTask('Cargando el evento', netRpc('sr_ranking', { p_track: ev.key, p_lane: ev.lane, p_cls: null, p_limit: 10 })).then(function (rows) { NET.evTop = rows || []; NET.msg = ''; }, function () { NET.evTop = null; });
}
function nativeEvent() {
  var ev = weekEvent(0), car = CARS[ev.car], left = Math.max(0, ev.end - Date.now()), dd = Math.floor(left / 86400000), hh = Math.floor(left % 86400000 / 3600000);
  S.evBest = S.evBest || {}; S.evClaim = S.evClaim || {};
  evCheckPrize(); evLoadTop(false);
  var last = weekEvent(-1), lc = S.evClaim[last.id];
  var me = S.online && S.online.id;
  return {
    title: 'Semana ' + ev.week + ' · ' + trackName(ev.tid), car: car.name, cls: CLASSES[ev.cls].name, lane: LANE_NAMES[ev.lane] || '',
    cond: (ev.rain ? '🌧 lluvia' : '☀ seco') + ' · ' + ({ day: 'de día', dusk: 'al atardecer', night: 'de noche' })[ev.tod],
    left: dd ? dd + ' d ' + hh + ' h' : hh + ' h', best: (function () { var mine = (NET.evTop || []).filter(function (r) { return r.player_id === me; })[0], b = S.evBest[ev.id];
      if (mine && (!b || +mine.lap_time <= b + 0.0005)) return fmtT(+mine.lap_time); return b ? fmtT(b) + (mine ? ' (en la nube: ' + fmtT(+mine.lap_time) + ')' : '') : ''; })(),
    top: (NET.evTop || []).map(function (r) { return { pos: r.pos, name: r.name, time: fmtT(r.lap_time), me: r.player_id === me }; }),
    warn: S.trigTap || (+S.assist || 0) >= 3 ? 'Tienes activado ' + (S.trigTap ? 'el botón pulsador' : 'la frenada automática') + ': tus vueltas no cuentan para el ranking. Desactívalo en Ajustes.' : '',
    prizes: '1º ' + fmt(6000) + ' · podio ' + fmt(3000) + ' · top 10 ' + fmt(1500) + ' · mejor 25 % ' + fmt(800) + ' · por participar ' + fmt(300),
    last: lc ? 'Semana ' + last.week + ': quedaste ' + lc.pos + 'º de ' + lc.total + ' (+' + fmt(lc.money) + ', +' + lc.xp + ' XP)' : ''
  };
}

// ---------- v6.6: identidad y moderación ----------
function netRename(name) {
  name = String(name || '').trim().slice(0, 20);
  if (name.length < 3) { NET.msg = 'El nombre necesita al menos 3 letras'; return Promise.resolve(null); }
  if (!cleanName(name)) { NET.msg = 'Ese nombre no está permitido'; return Promise.resolve(null); }
  return netTask('Cambiando el nombre', netRpc('sr_rename', { p_id: S.online.id, p_secret: S.online.secret, p_name: name }).then(function (nm) {
    S.online.name = nm; S.online.renamed = Date.now(); pilot().name = nm; save(); NET.msg = '✅ Ahora eres ' + nm; return nm;
  }, function (e) { NET.msg = /30 d/.test(String(e && e.message)) ? 'Solo puedes cambiar el nombre una vez cada 30 días' : /permitido/.test(String(e && e.message)) ? 'Ese nombre no está permitido' : 'No se ha podido cambiar el nombre'; throw e; }));
}
function netReport(kind, code) {
  if (!netOn()) return Promise.reject(new Error('Crea tu cuenta para denunciar'));
  return netRpc('sr_report', { p_id: S.online.id, p_secret: S.online.secret, p_kind: kind, p_code: String(code) });
}
