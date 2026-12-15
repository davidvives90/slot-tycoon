// ===== ONLINE (v6.2): cuenta, guardado en la nube, rankings globales, sombras de otros jugadores y carreras en directo =====
// Servidor: Supabase (proyecto «La Bolsa», tablas y funciones sr_*). Todo pasa por funciones del servidor que comprueban
// el secreto del jugador; las tablas no se pueden leer ni escribir directamente.
var NET_URL = 'https://qglbfkdllorvozaswxbr.supabase.co';
var NET_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFnbGJma2RsbG9ydm96YXN3eGJyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0Njc3OTIsImV4cCI6MjExMjA0Mzc5Mn0.W7yYhI3W7JOvUvFCamX-giCtSsaUGVy6yHplNYQA7I8';
var NET = { busy: false, msg: '', rank: null, rankKey: '', mine: null, wr: {}, lastSync: 0, dirty: false, room: null };

function netRpc(fn, args) {
  return fetch(NET_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers: { 'apikey': NET_KEY, 'Authorization': 'Bearer ' + NET_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {})
  }).then(function (r) { return r.text().then(function (t) { var d = t ? JSON.parse(t) : null; if (!r.ok) throw new Error((d && d.message) || ('Error ' + r.status)); return d; }); });
}
function netOn() { return !!(S.online && S.online.id); }
function netSecret() { var a = new Uint8Array(24); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; }); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
function netTask(label, p) {
  NET.busy = true; NET.msg = label + '…';
  return p.then(function (r) { NET.busy = false; return r; }, function (e) { NET.busy = false; NET.msg = '⚠ ' + (e && e.message ? e.message : 'Sin conexión'); throw e; });
}
// ---------- cuenta ----------
function netRegister(name) {
  var sec = netSecret(), nm = (name || pilot().name || 'Piloto').slice(0, 24);
  return netTask('Creando cuenta', netRpc('sr_register', { p_name: nm, p_secret: sec }).then(function (id) {
    S.online = { id: id, secret: sec, name: nm }; save(); NET.msg = '✅ Cuenta creada. Guarda tu código de recuperación.';
    netProfile(); return id;
  }));
}
function netProfile() {
  if (!netOn()) return Promise.resolve(false);
  var p = pilot();
  return netRpc('sr_profile', { p_id: S.online.id, p_secret: S.online.secret, p_name: p.name !== 'Tú' ? p.name : S.online.name, p_pilot: { lvl: p.lvl, rep: p.rep, wins: p.wins, titles: p.titles, num: p.num, helmet: p.helmet } }).catch(function () { return false; });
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

// ---------- vueltas, rankings y sombras ----------
function netTrackKey(track, nm) { return track.def.id + (nm ? '_nm' : ''); }
// se envía la vuelta si mejora tu mejor marca local para ese circuito, carril y coche (con su sombra si la hay)
function netLap(p, lt, ghost) {
  if (!netOn() || !R || R.mode === 'tutorial' || R.mode === 'online' || lt < 2) return;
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
  var me = { id: S.online ? S.online.id : 'anon-' + netSecret().slice(0, 8), name: pilot().name !== 'Tú' ? pilot().name : (S.online ? S.online.name : 'Piloto'), car: S.active, lvl: pilot().lvl };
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
  ch.on('broadcast', { event: 'fin' }, function (m) { room.results[m.payload.id] = m.payload; });
  ch.on('broadcast', { event: 'bye' }, function (m) { delete room.players[m.payload.id]; });
  ch.subscribe(function (status) {
    if (status === 'SUBSCRIBED') { NET.msg = host ? 'Sala ' + code + ' creada. Pasa el código a tus amigos.' : 'Conectado a la sala ' + code; ch.send({ type: 'broadcast', event: 'hello', payload: me }); }
    else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') NET.msg = '⚠ No se pudo conectar a la sala';
  });
  room.ch = ch;
  if (host) assignLanes(room);
}
function assignLanes(room) { Object.keys(room.players).slice(0, 4).forEach(function (id, i) { room.players[id].lane = [1, 2, 0, 3][i]; }); }
function netRoomLeave() { var r = NET.room; if (r && r.ch) { try { r.ch.send({ type: 'broadcast', event: 'bye', payload: { id: r.me.id } }); NET.sb.removeChannel(r.ch); } catch (e) { } } NET.room = null; }
function netRoomStart() {
  var room = NET.room; if (!room || !room.host) return 'Solo quien crea la sala puede empezar';
  if (Object.keys(room.players).length < 2) return 'Hace falta al menos otro jugador';
  assignLanes(room);
  var at = Date.now() + 2500;
  room.ch.send({ type: 'broadcast', event: 'start', payload: { cfg: room.cfg, players: room.players, at: at } });
  onlineStart(room, at); return '';
}
function onlineStart(room, at) {
  if (room.started) return; room.started = true; room.results = {};
  var me = room.players[room.me.id] || room.me;
  audioInit();
  startSession('online', { tid: room.cfg.tid, laps: room.cfg.laps, lane: me.lane == null ? 1 : me.lane, room: room, at: at });
}
// estado de un rival recibido por la red
function onlineRemote(st) {
  var r = R.racers.filter(function (x) { return x.netId === st.id; })[0]; if (!r) return;
  var L = R.track.lanes[r.lane];
  r.lap = st.lap; r.s = Math.max(0, Math.min(L.len - 0.0001, st.s)); r.idx = laneSample(L, r.s, r.idx || 0).i; r.v = st.v; r.netT = performance.now(); r.netV = st.v;
  if (st.off && !r.off) knockOff(r, R.track); r.finished = !!st.fin; if (st.fin && st.ft) r.finishTime = st.ft;
}
// cada fotograma: los rivales remotos avanzan con su última velocidad hasta el siguiente mensaje; el jugador envía su estado
function onlineTick(dt) {
  if (!R || R.mode !== 'online' || !NET.room) return;
  var room = NET.room, p = R.player;
  R.racers.forEach(function (r) {
    if (!r.remote || r.finished || r.off) return;
    var L = R.track.lanes[r.lane]; r.s += (r.netV || 0) * dt; if (r.s >= L.len) { r.s -= L.len; r.lap++; } r.idx = laneSample(L, r.s, r.idx || 0).i;
  });
  R.netT = (R.netT || 0) + dt;
  if (R.netT >= 0.1) {
    R.netT = 0;
    room.ch.send({ type: 'broadcast', event: 'st', payload: { id: room.me.id, lap: p.lap, s: +p.s.toFixed(4), v: +p.v.toFixed(3), off: !!p.off, fin: !!p.finished, ft: p.finishTime || 0 } });
  }
}
function onlineFinish() {
  var room = NET.room, p = R.player;
  if (room) room.ch.send({ type: 'broadcast', event: 'fin', payload: { id: room.me.id, name: room.me.name, t: p.finishTime, best: p.bestLap || 0 } });
  var rows = R.racers.map(function (r) { return { name: r.remote ? r.name : 'Tú', t: r.finished ? r.finishTime : null, prog: racerProgress(r, R.track) }; })
    .sort(function (a, b) { return (a.t || 1e9) - (b.t || 1e9) || b.prog - a.prog; });
  var html = '<b>Carrera online · sala ' + (room ? room.code : '') + '</b><br><br>' + rows.map(function (x, i) { return (i + 1) + 'º ' + esc(x.name) + (x.t ? ' · ' + fmtT(x.t) : ' · en pista'); }).join('<br>');
  var won = rows[0] && rows[0].name === 'Tú';
  if (p.bestLap) html += '<br><br>Tu vuelta rápida: ' + fmtT(p.bestLap);
  if (R.postRec) html += '<br>🏆 ¡Nuevo récord del circuito! ' + fmtT(R.postRec);
  if (R.postRank) html += '<br>' + esc(R.postRank);
  if (won) { addXP(40); sfx('record'); }
  R = null; if (room) room.started = false;
  confirmBox(html, function () { show('online'); }, 'Volver a la sala');
}

// ---------- datos para la pantalla nativa «Online» ----------
function upSummary(up) { return UPGRADES.map(function (u) { return (up && up[u.id]) ? u.name + ' ' + up[u.id] : null; }).filter(Boolean).join(' · ') || 'De serie'; }
function setupSummary(st) { if (!st) return ''; var tyre = { B: 'blando', M: 'medio', D: 'duro' }[st.tyre] || st.tyre || 'medio'; return 'Neumático ' + tyre + ' · imán ' + (st.mag > 0 ? '+' : '') + (st.mag || 0) + ' · desarrollo ' + (st.gear > 0 ? '+' : '') + (st.gear || 0); }
function trackName(key) { var nm = /_nm$/.test(key), base = key.replace(/_nm$/, ''), id = base.split('@')[0], t = TRACKS.filter(function (x) { return x.id === id; })[0]; return (t ? t.name : id) + (base.indexOf('@') > 0 ? ' ×' + base.split('@')[1] : '') + (nm ? ' (sin imán)' : ''); }
function nativeOnline() {
  var keys = {}; Object.keys(S.records || {}).forEach(function (k) { keys[k] = 1; }); Object.keys(S.netBest || {}).forEach(function (k) { keys[k.split('|')[0]] = 1; });
  TRACKS.forEach(function (t) { if (!t.user) keys[t.id] = 1; });
  var room = NET.room, rk = NET.rankKey.split('|');
  return {
    on: netOn(), name: S.online ? S.online.name : '', code: netCode(), saved: S.online && S.online.saved ? String(S.online.saved).slice(0, 16).replace('T', ' ') : '', busy: NET.busy, msg: NET.msg,
    tracks: Object.keys(keys).sort(function (a, b) { return (S.records[b] ? 1 : 0) - (S.records[a] ? 1 : 0) || (a < b ? -1 : 1); }).slice(0, 120).map(function (k) { return { id: k, name: trackName(k), mine: S.records[k] ? fmtT(S.records[k]) : '' }; }),
    rankTrack: rk[0] || '', rankTrackName: rk[0] ? trackName(rk[0]) : '', rankLane: rk[1] === '' || rk[1] == null ? -1 : +rk[1],
    rank: (NET.rank || []).map(function (r) { return { pos: r.pos, lapId: r.lap_id, name: r.name, lvl: r.lvl, car: CARS[r.car] ? CARS[r.car].name : '?', cls: CLASSES[r.cls] ? CLASSES[r.cls].name : r.cls, lane: LANE_NAMES[r.lane] || '', laneId: r.lane, time: fmtT(r.lap_time), setup: setupSummary(r.setup), up: upSummary(r.up), ghost: !!r.has_ghost, me: !!(S.online && r.player_id === S.online.id) }; }),
    mine: (NET.mine || []).map(function (r) { return { track: trackName(r.track), lane: LANE_NAMES[r.lane] || '', time: fmtT(r.lap_time), car: CARS[r.car] ? CARS[r.car].name : '', pos: r.pos, total: r.total }; }),
    room: room ? { code: room.code, host: room.host, started: room.started, track: room.cfg ? trackName(room.cfg.tid) : '', laps: room.cfg ? room.cfg.laps : 0,
      players: Object.keys(room.players).map(function (id) { var p = room.players[id]; return { name: p.name + (id === room.me.id ? ' (tú)' : ''), car: CARS[p.car] ? CARS[p.car].name : '', lane: LANE_NAMES[p.lane] || '' }; }) } : null,
    activeCar: S.active != null && CARS[S.active] ? CARS[S.active].name : '', lanes: LANE_NAMES.slice(0, 4)
  };
}
function nativeOnlineAction(a, x, y, z) {
  if (a === 'register') { netRegister(x); return ''; }
  if (a === 'upload') { netUpload(false); return ''; }
  if (a === 'restore') { netRestore(x).then(function (ok) { if (ok) { try { nativeGo('home'); } catch (e) { } } }); return ''; }
  if (a === 'ranking') { netRanking(x, y === '' || y == null || +y < 0 ? null : +y, z || null); return ''; }
  if (a === 'mine') { netMine(); return ''; }
  if (a === 'ghost') { netRaceGhost(+x, y, +z).catch(function () { }); return ''; }
  if (a === 'msg') { NET.msg = ''; return ''; }
  if (a === 'roomCreate') { if (S.active == null) return 'Necesitas un coche'; netRoomJoin(roomCode(), true, { tid: x, laps: Math.max(2, Math.min(20, +y || 5)) }); return ''; }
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
