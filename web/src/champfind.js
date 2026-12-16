// ===== v6.5: buscador de campeonatos (oficiales, míos y de la comunidad) =====
var CFIND = { origin: 'all', cls: '', cv: 0, kind: '', mine: false, q: '', sort: 'top', comm: null, commKey: '' };

// potencia máxima de los coches admitidos en un campeonato
function champCvMax(c) { var m = 0; CARS.forEach(function (k) { if (eligible(c, k)) m = Math.max(m, k.cv); }); return m; }
function champMatches(c, f) {
  if (f.cls && champCls(c) !== f.cls) return false;
  if (f.cv && champCvMax(c) > f.cv) return false;
  if (f.kind === 'ana' && c.digital) return false;
  if (f.kind === 'dig' && !c.digital) return false;
  if (f.kind === 'nm' && !c.noMag) return false;
  if (f.kind === 'end' && !c.timed) return false;
  if (f.kind === 'mono' && c.model == null) return false;
  if (f.mine && !Object.keys(S.owned).some(function (id) { return eligible(c, CARS[id]); })) return false;
  if (f.q) {
    var q = f.q.toLowerCase(), cars = CARS.filter(function (k) { return eligible(c, k); }).map(function (k) { return k.name.toLowerCase(); });
    if (c.name.toLowerCase().indexOf(q) < 0 && !cars.some(function (n) { return n.indexOf(q) >= 0; }) && (CLASSES[champCls(c)].name.toLowerCase().indexOf(q) < 0)) return false;
  }
  return true;
}
// un campeonato de la comunidad se guarda con la economía recalculada aquí (nadie puede inflar los premios)
function champFromShared(row) {
  var d = row.def || {}, diff = DIFFS[d.diff] ? d.diff : 'normal', D = DIFFS[diff];
  var tracks = (d.tracks || []).filter(function (t) { return typeof t === 'string'; }).slice(0, 20);
  (d.trackDefs || []).forEach(function (td) { if (td && td.id && td.segs && !trackDef(td.id)) { try { buildTrack(td); var nd = { id: td.id, name: String(td.name || 'Circuito').slice(0, 28), segs: td.segs, user: true, digital: !!td.digital, shared: td.shared || null, author: row.author }; S.userTracks.push(nd); TRACKS.push(nd); } catch (e) { } } });
  tracks = tracks.filter(function (t) { try { return !!getTrack(t); } catch (e) { return false; } });
  if (tracks.length < 2) throw new Error('A este campeonato le faltan circuitos');
  var model = d.model != null && CARS[+d.model] ? +d.model : null, cls = model == null && CLASSES[d.cls] ? d.cls : null;
  if (model == null && !cls) throw new Error('Categoría desconocida');
  var cf = { cat: model != null ? 'm:' + model : cls, diff: diff, laps: Math.max(3, Math.min(20, +d.laps || 6)), noMag: !!d.noMag, fuel: !!d.tank, digital: !!d.digital, tracks: tracks, friendly: !!d.friendly };
  var v = valueChamp(cf);
  var c = { id: d.id, name: String(row.name).slice(0, 32), tracks: tracks, laps: cf.laps, lvl: D.lvl, skill: D.skill, diff: diff, prize: v.prize, bonus: v.bonus, fee: v.fee,
    noMag: cf.noMag || undefined, friendly: cf.friendly || undefined, digital: cf.digital || undefined, weather: d.weather || 'mix', light: d.light || 'mix', custom: true, shared: row.code, author: row.author };
  if (cf.fuel) c.tank = Math.max(2, Math.ceil(cf.laps * 0.58));
  if (model != null) c.model = model; else c.cls = cls;
  return c;
}
function champPublish(c) {
  if (!netOn()) return Promise.reject(new Error('Crea tu cuenta en Online para publicar'));
  if (!cleanName(c.name)) return Promise.reject(new Error('Cambia el nombre del campeonato: contiene palabras no permitidas'));
  var defs = [];
  c.tracks.forEach(function (t) { var td = trackDef(String(t).split('@')[0]); if (td && td.user) defs.push({ id: td.id, name: td.name, segs: td.segs, digital: !!td.digital, shared: td.shared || null }); });
  var d = { id: c.id, tracks: c.tracks, laps: c.laps, diff: c.diff, noMag: !!c.noMag, tank: c.tank || 0, digital: !!c.digital, friendly: !!c.friendly, weather: c.weather, light: c.light, model: c.model != null ? c.model : null, cls: c.cls || null, trackDefs: defs };
  return netRpc('sr_champ_publish', { p_id: S.online.id, p_secret: S.online.secret, p_def: d, p_name: c.name, p_cls: champCls(c) })
    .then(function (code) { c.shared = code; c.author = S.online.name; save(); return code; });
}
function champEnterFlow(c, root) {
  var info = nativeChampInfo(c, !!c.custom);
  if (!info.unlocked) { toast('🔒 ' + info.lock); return; }
  var go = function (a) { if (c.shared) netRpc('sr_champ_played', { p_code: c.shared }).catch(function () { }); if (!nativeChampAction(a, c.id)) toast('No se ha podido inscribir'); };
  var cur = S.current && champById(S.current.champ), warn = cur && cur.id !== c.id ? 'Abandonarás «' + esc(cur.name) + '». ' : '';
  if (info.eligible) confirmBox(warn + '<b>' + esc(c.name) + '</b><br>' + (info.fee ? 'Inscripción: ' + fmt(info.fee) : 'Inscripción gratuita') + '.', function () { if (S.money < info.fee) { toast('No te llega el dinero'); return; } go('enter'); }, 'Inscribirme');
  else if (info.rentFee) confirmBox(warn + 'No tienes un coche válido. Puedes alquilar un <b>' + esc(info.rentCar) + '</b> por ' + fmt(info.rentFee) + ' (más la inscripción).', function () { go('rent'); }, 'Alquilar e inscribirme');
  else toast('Necesitas un coche de ' + info.req.toLowerCase());
}
function champCard(c, opts) {
  var info = nativeChampInfo(c, !!c.custom), cls = champCls(c), res = S.results[c.id];
  var rows = '<div class="cn">' + (info.unlocked ? '' : '🔒 ') + esc(c.name) + (res && res <= 3 ? ' <span class="badge">' + ['🥇', '🥈', '🥉'][res - 1] + '</span>' : '') + '</div>' +
    '<div class="meta">' + esc(info.req) + ' · hasta ' + champCvMax(c) + ' CV · ' + c.tracks.length + ' carreras · ' + (c.timed ? Math.round(c.timed / 60) + ' min' : c.laps + ' vueltas') + '</div>' +
    '<div class="meta tiny">' + info.badges.map(esc).join(' · ') + (info.badges.length ? ' · ' : '') + (c.friendly ? 'Amistoso' : 'Inscripción ' + fmt(info.fee) + ' · premio ' + fmt(info.prize) + '/carrera') + ' · dificultad ' + info.diff + '/10</div>' +
    (opts.extra || '');
  var d = el('<div class="card"><div class="grow">' + rows + '<div class="row">' + (opts.buttons || '<button class="btn small" data-a="go">Inscribirme</button>') + '</div></div></div>');
  var g = d.querySelector('[data-a=go]'); if (g) g.onclick = function () { champEnterFlow(c); };
  return d;
}
function stars(v) { var n = Math.round(v || 0); return '★★★★★'.slice(0, n) + '<span style="opacity:.3">' + '★★★★★'.slice(n) + '</span>'; }

SCREENS.champfind = function scrChampFind(root) {
  var F = CFIND;
  var chips = function (key, vals) { return '<div class="chips">' + vals.map(function (x) { return '<button class="chip' + (F[key] === x[0] ? ' on' : '') + '" data-k="' + key + '" data-v="' + JSON.stringify(x[0]).replace(/"/g, '&quot;') + '">' + x[1] + '</button>'; }).join('') + '</div>'; };
  root.innerHTML = topbar('Buscar campeonatos', 'champs') +
    '<div class="card col"><div class="row"><input id="fq" placeholder="Nombre, coche o categoría" value="' + esc(F.q) + '" style="flex:1"><button class="btn small" id="fgo">Buscar</button></div>' +
    chips('origin', [['all', 'Todos'], ['off', 'Oficiales'], ['mine', 'Míos'], ['comm', '🌍 Comunidad']]) +
    '<div class="cu-lbl">Categoría</div>' + chips('cls', [['', 'Todas']].concat(CLASS_ORDER.map(function (k) { return [k, CLASSES[k].name]; }))) +
    '<div class="cu-lbl">Potencia máxima</div>' + chips('cv', [[0, 'Sin límite'], [150, '≤ 150 CV'], [300, '≤ 300 CV'], [500, '≤ 500 CV'], [800, '≤ 800 CV']]) +
    '<div class="cu-lbl">Tipo</div>' + chips('kind', [['', 'Todos'], ['ana', 'Analógico'], ['dig', 'Digital'], ['nm', 'Sin imán'], ['end', 'Resistencia'], ['mono', 'Monomarca']]) +
    chips('mine', [[false, 'Cualquier coche'], [true, '🚗 Con mis coches']]) +
    (F.origin === 'comm' ? '<div class="cu-lbl">Orden</div>' + chips('sort', [['top', 'Más jugados'], ['rating', 'Mejor valorados'], ['new', 'Nuevos']]) : '') +
    '</div><div id="fres"></div>';
  bindNav(root);
  // los filtros solo repintan la lista de resultados (más rápido en móviles antiguos); cambiar el origen rehace la pantalla
  root.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () {
    var k = b.getAttribute('data-k'); F[k] = JSON.parse(b.getAttribute('data-v')); F.q = root.querySelector('#fq').value.trim();
    if (k === 'origin') { rerender(scrChampFind, root); return; }
    root.querySelectorAll('[data-k="' + k + '"]').forEach(function (x) { x.classList.toggle('on', x === b); });
    results();
  }; });
  root.querySelector('#fgo').onclick = function () { F.q = root.querySelector('#fq').value.trim(); results(); };
  root.querySelector('#fq').onkeydown = function (e) { if (e.key === 'Enter') root.querySelector('#fgo').onclick(); };
  var out = root.querySelector('#fres');
  function results() {
  out.innerHTML = '';
  // locales: oficiales y míos
  if (F.origin !== 'comm') {
    var list = [];
    if (F.origin !== 'mine') CHAMPS.forEach(function (c) { if (!c.hidden && champMatches(c, F)) list.push(c); });
    if (F.origin !== 'off') S.customs.forEach(function (c) { if (champMatches(c, F)) list.push(c); });
    out.appendChild(el('<h3>' + list.length + ' campeonato' + (list.length === 1 ? '' : 's') + '</h3>'));
    if (!list.length) out.appendChild(el('<p class="hint">Ningún campeonato cumple los filtros. Prueba a quitar alguno.</p>'));
    list.forEach(function (c) {
      var mine = !!c.custom, pub = mine && !c.shared;
      var card = champCard(c, {
        extra: mine && c.shared ? '<div class="meta tiny">🌍 Publicado · código <b>' + esc(c.shared) + '</b>' + (c.author ? ' · de ' + esc(c.author) : '') + '</div>' : '',
        buttons: '<button class="btn small" data-a="go">Inscribirme</button>' + (pub ? '<button class="btn small ghost" data-a="pub">🌍 Publicar</button>' : '') + (c.shared && c.author !== (S.online && S.online.name) ? '<button class="btn small ghost" data-a="rate">★ Valorar</button>' : '')
      });
      var pb = card.querySelector('[data-a=pub]'); if (pb) pb.onclick = function () { pb.disabled = true; champPublish(c).then(function (code) { sfx('buy'); infoBox('<b>¡Publicado!</b><br>Código: <b style="font-size:22px">' + code + '</b><br>Otros jugadores podrán encontrarlo en «Comunidad», jugarlo y valorarlo.', 'Genial'); results(); }, function (e) { pb.disabled = false; toast(e.message || 'Sin conexión'); }); };
      var rb = card.querySelector('[data-a=rate]'); if (rb) rb.onclick = function () { rateChamp(c); };
      out.appendChild(card);
    });
    return;
  }
  // comunidad
  out.innerHTML = '<p class="hint">Cargando campeonatos de la comunidad…</p>';
  netRpc('sr_champ_list', { p_sort: F.sort, p_q: F.q || null, p_cls: F.cls || null }).then(function (rows) {
    if (!root.isConnected) return;
    var list = (rows || []).map(function (row) { try { var c = champFromShared(row); c._row = row; return c; } catch (e) { return null; } }).filter(function (c) { return c && champMatches(c, Object.assign({}, F, { q: '' })); });
    out.innerHTML = '<h3>' + list.length + ' de la comunidad</h3>' + (list.length ? '' : '<p class="hint">No hay campeonatos con estos filtros. ¡Crea uno y publícalo!</p>');
    list.forEach(function (c) {
      var row = c._row, have = S.customs.filter(function (x) { return x.id === c.id; })[0];
      var card = champCard(have || c, {
        extra: '<div class="meta">' + stars(row.rating) + ' ' + (row.votes ? row.rating.toFixed(1) + ' (' + row.votes + ')' : 'sin valoraciones') + ' · ▶ ' + row.plays + ' · de ' + esc(row.author) + ' · código <b>' + esc(row.code) + '</b></div>',
        buttons: (have ? '<button class="btn small" data-a="go">Inscribirme</button><button class="btn small ghost" data-a="rate">★ Valorar</button>' : '<button class="btn small" data-a="get">⬇ Guardar en mis campeonatos</button>') + '<button class="btn small ghost" data-a="rep">⚑</button>'
      });
      card.querySelector('[data-a=rep]').onclick = function () { confirmBox('¿Denunciar «' + esc(row.name) + '» por contenido inapropiado? Con 3 denuncias deja de mostrarse.', function () { netReport('champ', row.code).then(function () { toast('Denuncia enviada'); card.remove(); }, function (e) { toast(e.message || 'Sin conexión'); }); }, 'Denunciar'); };
      var gb = card.querySelector('[data-a=get]');
      if (gb) gb.onclick = function () { delete c._row; S.customs.push(c); save(); sfx('buy'); toast('Guardado en «Mis campeonatos»'); results(); };
      var rb = card.querySelector('[data-a=rate]'); if (rb) rb.onclick = function () { rateChamp(have || c); };
      out.appendChild(card);
    });
  }, function () { if (root.isConnected) out.innerHTML = '<p class="hint">Sin conexión: no se pueden cargar los campeonatos de la comunidad.</p>'; });
  }
  results();
};

function rateChamp(c) {
  if (!netOn()) { toast('Crea tu cuenta en Online para valorar'); return; }
  var m = modal('<p><b>Valora «' + esc(c.name) + '»</b></p><div class="chips" id="rs">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="chip" data-s="' + n + '">' + '★'.repeat(n) + '</button>'; }).join('') + '</div><button class="btn ghost" id="rc" style="width:100%">Cancelar</button>');
  m.querySelector('#rc').onclick = function () { m.close(); };
  m.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { var n = +b.getAttribute('data-s'); m.close();
    netRpc('sr_champ_rate', { p_id: S.online.id, p_secret: S.online.secret, p_code: c.shared, p_stars: n }).then(function (avg) { c.myStars = n; save(); toast('¡Gracias! Media: ' + (+avg).toFixed(1) + ' ★'); }, function () { toast('Sin conexión'); }); }; });
}
