// ===== JUEGO: estado, pantallas, sesiones de pista =====
var SAVE_KEY = 'slot_tycoon_v1';
var S; // estado guardado
var TRACK_CACHE = {};
function getTrack(id) {
  if (!TRACK_CACHE[id]) {
    var d = trackDef(id), t = buildTrack(d);
    // v6.20: ningún tramo puede pasar por encima de otro (salvo en un puente). Si al reducir el circuito se tocan,
    // se agranda hasta que haya hueco para los 4 carriles.
    if (d && !d.stage && !d.drag && !d.user) {
      var base = d.base || d.id, k = d.scale || 1, tries = 0;
      while (trackMinSep(t) < 0.5 && tries++ < 18) {
        k *= 1.1; var d2 = {}, dk = trackDef(base + '@' + k.toFixed(3)); for (var key in dk) d2[key] = dk[key];
        d2.id = id; t = buildTrack(d2);
      }
    }
    TRACK_CACHE[id] = t;
  }
  return TRACK_CACHE[id];
}
// distancia mínima entre dos partes del trazado que no son vecinas (a la misma altura): rejilla espacial
function trackMinSep(t) {
  var n = t.n, cell = 0.5, gap = Math.round(1.5 / SIM_DS), grid = {}, m = 9, i;
  for (i = 0; i < n; i += 3) { var k = Math.floor(t.cx[i] / cell) + ',' + Math.floor(t.cy[i] / cell); (grid[k] = grid[k] || []).push(i); }
  for (i = 0; i < n; i += 3) {
    var gx = Math.floor(t.cx[i] / cell), gy = Math.floor(t.cy[i] / cell);
    for (var ax = -1; ax <= 1; ax++) for (var ay = -1; ay <= 1; ay++) {
      var L = grid[(gx + ax) + ',' + (gy + ay)]; if (!L) continue;
      for (var q = 0; q < L.length; q++) {
        var j = L[q], dd = Math.abs(i - j); if (Math.min(dd, n - dd) < gap) continue;
        if (Math.abs(t.cz[i] - t.cz[j]) > 0.03) continue;
        var d = Math.hypot(t.cx[i] - t.cx[j], t.cy[i] - t.cy[j]); if (d < m) m = d;
      }
    }
  }
  return m;
}
function trackOptions(sel) {
  function opt(t) { return '<option value="' + t.id + '"' + (t.id === sel ? ' selected' : '') + '>' + esc(t.name) + (t.real ? ' (' + t.country + ')' : '') + '</option>'; }
  var groups = [['Circuitos Scalextric', function (t) { return !t.real && !t.user && !t.digital; }], ['Digital', function (t) { return !t.real && !t.user && t.digital; }],
    ['🌍 Circuitos del mundo', function (t) { return t.real; }], ['Mis circuitos', function (t) { return t.user; }]];
  return groups.map(function (g) { var l = TRACKS.filter(g[1]); if (g[0].indexOf('mundo') >= 0) l = l.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }); return l.length ? '<optgroup label="' + g[0] + '">' + l.map(opt).join('') + '</optgroup>' : ''; }).join('');
}
// «judia@1.35»: el mismo trazado ampliado (rectas y radios por 1,35; la anchura del carril no cambia).
// Los campeonatos de coches rápidos usan versiones más grandes para que la vuelta dure lo mismo.
var SCALED_DEFS = {};
function trackDef(id) {
  if (id && id.indexOf('@') > 0) {
    if (SCALED_DEFS[id]) return SCALED_DEFS[id];
    var parts = id.split('@'), base = trackDef(parts[0]), k = +parts[1]; if (!base) return undefined;
    var d = {}; for (var key in base) d[key] = base[key];
    d.id = id; d.base = base.id; d.scale = k;
    d.segs = base.segs.map(function (sg) { var c = sg.slice(); if (c[0] === 'S') { if (c[1] != null) c[1] = c[1] * k; } else if (c[0] === 'T') c[2] = Math.max(c[2] * k, Math.min(c[2], R1)); return c; }); // las curvas no bajan de R1: caben los 4 carriles
    return (SCALED_DEFS[id] = d);
  }
  return TRACKS.filter(function (t) { return t.id === id; })[0] || (typeof SPECIAL_TRACKS !== 'undefined' ? SPECIAL_TRACKS.filter(function (t) { return t.id === id; })[0] : undefined);
}
function champById(id) { return CHAMPS.filter(function (c) { return c.id === id; })[0] || ((typeof S !== 'undefined' && S && S.customs) || []).filter(function (c) { return c.id === id; })[0] || (id === 'quick' && typeof S !== 'undefined' && S ? S.quickChamp : undefined); }

function newState() {
  return { physV: 2, money: 1500, owned: {}, active: null, results: {}, current: null, records: {}, sound: true, vibe: true, trig: 'lin', assist: false, cam: 'follow',
    races: 0, earned: 0, ghosts: {}, customs: [], userTracks: [], season: 1, team: { driver: null, mech: 0, eng: 0 }, market: null, ach: {}, daily: {}, trigMin: 0.03, trigMax: 1, lefty: false, stats: { wins: 0, poles: 0 }, h2h: {}, tutorialDone: false, tutorialAsked: false, tilt: true, replayMode: 'close', gfxQ: 'high', fps: false, ctl: 'vert', proStart: false };
}
function migrate() {
  var d = newState();
  for (var k in d) if (S[k] === undefined) S[k] = d[k];
  if (S.current && S.current.rivals) S.current.rivals.forEach(function (r) {
    if (!r.trait) { var f = RIVALS.filter(function (x) { return x.name === r.name; })[0]; r.trait = f ? f.trait : 'metodico'; }
  });
  if (S.current && S.current.sponsor === undefined && !S.current.offers) S.current.sponsor = null;
  if (S.assist === true) S.assist = 1; if (S.assist === false || S.assist == null) S.assist = 0;
  // v4.5: nuevo ritmo por clase y circuitos a escala: los récords y fantasmas antiguos ya no son comparables
  if ((S.physV || 1) < 2) { S.records = {}; S.ghosts = {}; S.physV = 2; S.physReset = true; }
  for (var id in S.owned) {
    var o = S.owned[id];
    o.setup = o.setup || {}; o.wear = o.wear || { tyre: 0, braid: 0 }; if (o.custom === undefined) o.custom = null;
  }
}
function load() {
  try { var t = localStorage.getItem(SAVE_KEY); S = t ? JSON.parse(t) : newState(); } catch (e) { S = newState(); }
  // v6.21: una partida con el dinero estropeado (NaN se guarda como null) se repara, nunca se borra
  if (!S || typeof S !== 'object' || !S.owned) S = newState();
  else if (typeof S.money !== 'number' || !isFinite(S.money)) S.money = typeof S.moneyOk === 'number' ? S.moneyOk : 30000;
  if (typeof S.earned !== 'number' || !isFinite(S.earned)) S.earned = 0;
  if (S.current && S.current.pts) S.current.pts = S.current.pts.map(function (p) { return typeof p === 'number' && isFinite(p) ? p : 0; });
  migrate();
  S.userTracks.forEach(function (t) { if (!trackDef(t.id)) TRACKS.push(t); });
}
function save() {
  if (typeof S.money === 'number' && isFinite(S.money)) S.moneyOk = S.money; else S.money = S.moneyOk || 0; // v6.21: nunca se guarda un dinero roto
  if (S.current && S.current.pts) S.current.pts = S.current.pts.map(function (p) { return isFinite(p) ? p : 0; });
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { }
}

function fmt(n) { return Math.round(n).toLocaleString('es-ES') + ' €'; }
// v6.9: a partir del minuto, formato de reloj (1:05.123) en vez de 65.123 s
function fmtClock(t) { if (!t && t !== 0) return '--'; if (t < 59.9995) return t.toFixed(3); var m = Math.floor(t / 60), s = t - m * 60; if (s >= 59.9995) { m++; s = 0; } return m + ':' + (s < 10 ? '0' : '') + s.toFixed(3); }
function fmtT(t) { if (!t) return '--.---'; return t < 59.9995 ? t.toFixed(3) + ' s' : fmtClock(t); }
function fmtGap(d) { return '+' + fmtClock(Math.max(0, d)); }
function $(id) { return document.getElementById(id); }
function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
var LANE_NAMES = ['Rojo', 'Azul', 'Amarillo', 'Verde'];

var MONO_MODELS = {};
CHAMPS.forEach(function (c) { if (c.model != null) MONO_MODELS[c.model] = c.name; });

function upgCost(car, comp, lvl) {
  var g = UPGRADES.filter(function (u) { return u.id === comp; })[0];
  return Math.round(CLASSES[car.cls].upg * g.w * Math.pow(lvl + 1, 1.55) * engDiscount() / 10) * 10;
}
function maintCost(car, part) {
  if (part === 'dmg') { var dw = S.owned[car.id] && S.owned[car.id].wear.dmg || 0; return Math.round(CLASSES[car.cls].upg * (0.25 + 1.6 * dw) * engDiscount() / 10) * 10; }
  return Math.round(CLASSES[car.cls].upg * (part === 'tyre' ? 0.7 : 0.45) * engDiscount() / 10) * 10;
}
function carValue(id) {
  var o = S.owned[id], car = CARS[id];
  return Math.round((car.price * 0.5 + (o ? o.spent * 0.35 : 0)) / 10) * 10;
}
function eligible(c, car) { return c.model != null ? car.id === c.model : car.cls === c.cls; }
function seasonPrize() { return (1 + 0.25 * Math.min(4, (S.season || 1) - 1)) * (typeof divPrize === 'function' ? divPrize() : 1); } // tope: x2 desde la temporada 5
function teamStandings(cur) {
  var mi = -1; cur.rivals.forEach(function (r, i) { if (r.mate) mi = i; }); if (mi < 0) return '';
  var me = cur.pts[0], mate = cur.pts[mi + 1], others = cur.rivals.map(function (r, i) { return i === mi ? -1 : cur.pts[i + 1]; }).sort(function (a, b) { return b - a; });
  var best2 = (others[0] || 0) + (others[1] || 0);
  return '<div class="card"><div class="grow"><div class="cn">🤝 Campeonato de equipos</div><div class="meta">Tu equipo: <b>' + (me + mate) + ' pts</b> (tú ' + me + ' + ' + esc(cur.rivals[mi].name.split(' ')[0]) + ' ' + mate + ') · Mejor pareja rival: ' + best2 + ' pts</div></div></div>';
}
function champUnlocked(c) { return !c.req || (S.results[c.req] && S.results[c.req] <= 3); }
// v6.9: monomarca online: reglajes guardados también para coches que no tienes (evento semanal y salas monomarca)
function specRec(id) { S.specSetup = S.specSetup || {}; S.specSetup[id] = S.specSetup[id] || {}; return { up: {}, wear: { tyre: 0, braid: 0, dmg: 0 }, setup: S.specSetup[id], spec: true }; }
function carRec(id) { return S.owned[id] || specRec(id); }
// v6.16: también surcos y alerones (antes se guardaban pero no llegaban a la carrera)
function setupFor(id, tid) { var o = carRec(id), s0 = (o && o.setup[tid]) || {}; return { mag: s0.mag || 0, gear: s0.gear || 0, tyre: s0.tyre || 'M', fuel: s0.fuel || 1, qtyre: !!s0.qtyre, groove: !!s0.groove, wf: s0.wf || 0, wr: s0.wr || 0 }; }
function playerStats(id, tid, nm) { var o = S.owned[id]; return carStats(CARS[id], o.up, setupFor(id, tid), o.wear, { noMag: nm }); }
function curveThr(x) {
  var a = S.trigMin || 0.03, b = S.trigMax || 1;
  if (x < a) return 0;
  x = Math.min(1, (x - a) / Math.max(0.2, b - a));
  return mandoCurve(x); // v6.10: depende del mando (mandos.js)
}
function vibrate(ms) { if (S.vibe && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } }

// ---------- audio sintetizado ----------
var AU = null;
function noiseBuf(ctx, brown) {
  var b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0), last = 0;
  for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  return b;
}
function audioInit() {
  if (AU || !S.sound) return;
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    var comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    var master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp);
    function gainNode(v) { var gn = ctx.createGain(); gn.gain.value = v; gn.connect(master); return gn; }
    // motor de combustión: dos osciladores graves, distorsión suave, filtro que se abre con el gatillo y pulsos de explosión
    var gM = gainNode(0), bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.Q.value = 2.2; bp.connect(gM);
    var shp = ctx.createWaveShaper(), curve = new Float32Array(1024);
    for (var ci = 0; ci < 1024; ci++) { var xx = ci / 512 - 1; curve[ci] = Math.tanh(xx * 2.6) * 0.9; }
    shp.curve = curve; shp.oversample = '2x'; shp.connect(bp);
    var am = ctx.createGain(); am.gain.value = 0.62; am.connect(shp);
    var o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.connect(am); o1.start();
    var o2 = ctx.createOscillator(); o2.type = 'square'; var g2 = ctx.createGain(); g2.gain.value = 0.55; o2.connect(g2); g2.connect(am); o2.start();
    var lfo = ctx.createOscillator(); lfo.type = 'sine'; var lfoG = ctx.createGain(); lfoG.gain.value = 0.38; lfo.connect(lfoG); lfoG.connect(am.gain); lfo.start();
    // un poco del zumbido del motor eléctrico del slot, muy de fondo
    var gW = gainNode(0), o3 = ctx.createOscillator(); o3.type = 'sine'; o3.connect(gW); o3.start();
    // coches rivales (de fondo)
    var gR = gainNode(0), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.connect(gR);
    var o4 = ctx.createOscillator(); o4.type = 'sawtooth'; o4.connect(lp); o4.start();
    // chirrido de neumáticos
    var gS = gainNode(0), sq = ctx.createBiquadFilter(); sq.type = 'bandpass'; sq.frequency.value = 2700; sq.Q.value = 7; sq.connect(gS);
    var n1 = ctx.createBufferSource(); n1.buffer = noiseBuf(ctx, false); n1.loop = true; n1.connect(sq); n1.start();
    // público
    var gC = gainNode(0), cl = ctx.createBiquadFilter(); cl.type = 'lowpass'; cl.frequency.value = 700; cl.connect(gC);
    var n2 = ctx.createBufferSource(); n2.buffer = noiseBuf(ctx, true); n2.loop = true; n2.connect(cl); n2.start();
    // v6.10: sonido de slot de verdad: zumbido agudo del motor eléctrico (sube con la velocidad y se carga con el gatillo),
    // siseo de las trencillas sobre los raíles y murmullo de club de fondo
    var gE = gainNode(0), eb = ctx.createBiquadFilter(); eb.type = 'bandpass'; eb.Q.value = 2.4; eb.connect(gE);
    var o5 = ctx.createOscillator(); o5.type = 'sawtooth'; o5.connect(eb); o5.start();
    var o6 = ctx.createOscillator(); o6.type = 'square'; var g6 = ctx.createGain(); g6.gain.value = 0.25; o6.connect(g6); g6.connect(eb); o6.start();
    var gB = gainNode(0), hb = ctx.createBiquadFilter(); hb.type = 'highpass'; hb.frequency.value = 5200; hb.connect(gB);
    var n3 = ctx.createBufferSource(); n3.buffer = noiseBuf(ctx, false); n3.loop = true; n3.connect(hb); n3.start();
    var gA = gainNode(0), la = ctx.createBiquadFilter(); la.type = 'bandpass'; la.frequency.value = 420; la.Q.value = 0.7; la.connect(gA);
    var n4 = ctx.createBufferSource(); n4.buffer = noiseBuf(ctx, true); n4.loop = true; n4.connect(la); n4.start();
    AU = { ctx: ctx, master: master, gM: gM, bp: bp, o1: o1, o2: o2, lfo: lfo, lfoG: lfoG, gW: gW, o3: o3, gR: gR, o4: o4, gS: gS, sq: sq, gC: gC, white: noiseBuf(ctx, false),
      gE: gE, eb: eb, o5: o5, o6: o6, gB: gB, gA: gA, joint: 0 };
  } catch (e) { AU = null; }
}
// régimen del motor con marchas: sube de vueltas en cada marcha y cae al cambiar
var GEARS = [0, 0.2, 0.38, 0.56, 0.74, 0.9, 1.01];
function engineRpm(sf, thr) {
  var g = 0; while (g < GEARS.length - 2 && sf > GEARS[g + 1]) g++;
  var frac = (sf - GEARS[g]) / (GEARS[g + 1] - GEARS[g]);
  return Math.min(1.05, 0.28 + frac * 0.62 + thr * 0.1 + (g === 0 ? 0 : 0.04));
}
// ofertas de patrocinio para un campeonato
var ECON_PRIZE = 0.85, ECON_BONUS = 0.8; // v6.10: el dinero llegaba demasiado fácil
function sponsorOffers(c) { return shuffle(SPONSORS).slice(0, 3).map(function (sp) { return { name: sp.name, color: sp.color, goal: sp.goal, retainer: Math.round(c.prize * 0.25 / 10) * 10, bonus: Math.round(c.prize * GOAL_PAY[sp.goal] / 10) * 10 }; }); }
// repara partidas guardadas con ofertas rotas (5.1.0–5.2.1 pisaban la lista de patrocinadores): se vuelven a ofrecer
function repairSponsor(cur) {
  if (!cur || !cur.champ) return;
  var bad = function (o) { return !o || !o.name || !GOALS[o.goal] || !isFinite(o.bonus); };
  var c = champById(cur.champ); if (!c) return;
  if (cur.offers && cur.offers.some(bad)) { cur.offers = sponsorOffers(c); if (cur.sponsor !== undefined && (cur.sponsor === null || bad(cur.sponsor)) && cur.race === 0) cur.sponsor = undefined; }
  if (cur.sponsor && bad(cur.sponsor)) cur.sponsor = null;
  if (!isFinite(S.money)) S.money = 0;
  save();
}
// voces de motor por categoría: tono base, recorrido, forma de onda, petardeo y brillo; el motor y el piñón mejorados suenan más bravos
var VOICES = {
  KART: { base: 62, range: 250, w1: 'square', w2: 'square', o2: 2, lfo: 0.18, q: 1.6, bp: 600, bpT: 1700, vol: 0.85 },
  CAM: { base: 20, range: 72, w1: 'sawtooth', w2: 'square', o2: 0.5, lfo: 0.62, q: 3, bp: 170, bpT: 700, vol: 1.15 },
  RAID: { base: 26, range: 105, w1: 'sawtooth', w2: 'square', o2: 0.5, lfo: 0.5, q: 2.6, bp: 220, bpT: 1000, vol: 1.05 },
  CLA: { base: 28, range: 118, w1: 'sawtooth', w2: 'square', o2: 0.5, lfo: 0.48, q: 2.4, bp: 240, bpT: 1100, vol: 1 },
  TUR: { base: 34, range: 150, w1: 'sawtooth', w2: 'square', o2: 0.5, lfo: 0.38, q: 2.2, bp: 260, bpT: 1500, vol: 1 },
  RAL: { base: 38, range: 170, w1: 'sawtooth', w2: 'sawtooth', o2: 0.5, lfo: 0.42, q: 2.8, bp: 300, bpT: 1700, vol: 1.05 },
  GT: { base: 25, range: 150, w1: 'sawtooth', w2: 'square', o2: 0.5, lfo: 0.55, q: 2.4, bp: 220, bpT: 1500, vol: 1.15 },
  PRO: { base: 44, range: 230, w1: 'sawtooth', w2: 'sawtooth', o2: 1, lfo: 0.22, q: 2, bp: 380, bpT: 2100, vol: 1.05 },
  F: { base: 58, range: 330, w1: 'sawtooth', w2: 'triangle', o2: 2, lfo: 0.1, q: 1.8, bp: 500, bpT: 2600, vol: 1 },
  DRAG: { base: 30, range: 300, w1: 'sawtooth', w2: 'square', o2: 0.5, lfo: 0.6, q: 1.4, bp: 320, bpT: 2400, vol: 1.1 }
};
var VOICE = { id: 'TUR0', base: 34, range: 150, w1: 'sawtooth', w2: 'square', o2: 0.5, lfo: 0.38, q: 2.2, bp: 260, bpT: 1500, vol: 1, wh: 1, whF: 1 };
function setEngineVoice(cls, up) {
  var b = VOICES[cls] || VOICES.TUR, m = (up && up.mot) || 0, tr = (up && up.tra) || 0, v = {};
  for (var k in b) v[k] = b[k];
  v.range = b.range * (1 + m * 0.05); v.vol = b.vol * (1 + m * 0.05); v.bpT = b.bpT * (1 + m * 0.08); v.wh = 1 + tr * 0.8; v.whF = 1 + tr * 0.12;
  v.id = cls + m + '_' + tr; VOICE = v;
}
function audioMotor(speedFrac, thr, slide, rivalFrac, crowd) {
  if (!AU) return;
  // valores no numéricos (p. ej. al empezar sin velocidad máxima calculada) romperían el audio
  speedFrac = isFinite(speedFrac) ? speedFrac : 0; thr = isFinite(thr) ? thr : 0; slide = isFinite(slide) ? slide : 0; rivalFrac = isFinite(rivalFrac) ? rivalFrac : 0;
  var t = AU.ctx.currentTime, on = S.sound ? 1 : 0;
  var V = VOICE, rpm = engineRpm(speedFrac, thr), jit = 1 + (Math.random() - 0.5) * 0.012;
  if (AU.vid !== V.id) { AU.vid = V.id; AU.o1.type = V.w1; AU.o2.type = V.w2; AU.lfoG.gain.value = V.lfo; AU.bp.Q.value = V.q; }
  var f = (V.base + rpm * V.range) * jit;     // frecuencia de explosiones (cada categoría suena distinta)
  AU.o1.frequency.setTargetAtTime(f, t, 0.025); AU.o2.frequency.setTargetAtTime(f * V.o2, t, 0.025);
  AU.lfo.frequency.setTargetAtTime(f * 0.5, t, 0.025);
  AU.bp.frequency.setTargetAtTime(V.bp + thr * V.bpT + rpm * 700, t, 0.05);
  AU.gM.gain.setTargetAtTime(on * V.vol * (0.035 + 0.11 * thr + 0.05 * rpm), t, 0.04);
  AU.o3.frequency.setTargetAtTime(300 + speedFrac * 900 * V.whF, t, 0.04);
  AU.gW.gain.setTargetAtTime(on * 0.004 * speedFrac * V.wh, t, 0.05);
  AU.o4.frequency.setTargetAtTime(40 + rivalFrac * 120, t, 0.12);
  AU.gR.gain.setTargetAtTime(on * 0.03 * Math.min(1, rivalFrac * 1.5), t, 0.1);
  var dirt = R && R.track && R.track.dirt; // v6.21: en tierra, crujido de grava en vez de chirrido
  AU.gS.gain.setTargetAtTime(on * (dirt ? Math.min(0.22, 0.05 * speedFrac + slide * 0.45) : Math.min(0.16, slide * 0.35)), t, 0.03);
  AU.sq.frequency.setTargetAtTime(dirt ? 420 + speedFrac * 650 + slide * 300 : 2200 + slide * 1500, t, 0.05);
  AU.gC.gain.setTargetAtTime(on * (crowd || 0), t, 0.4);
  // v6.10: estilo de sonido (Ajustes): «slot» = motor eléctrico real; «tv» = motor de coche; «mix» = los dos
  var st = S.sndStyle || 'mix', comb = st === 'slot' ? 0 : 1, el = st === 'tv' ? 0.25 : st === 'slot' ? 1.25 : 0.85;
  if (comb === 0) AU.gM.gain.setTargetAtTime(0, t, 0.04);
  var ef = 900 + speedFrac * 3400 + thr * 250;
  AU.o5.frequency.setTargetAtTime(ef, t, 0.03); AU.o6.frequency.setTargetAtTime(ef * 0.5, t, 0.03); AU.eb.frequency.setTargetAtTime(ef * 1.1, t, 0.05);
  AU.gE.gain.setTargetAtTime(on * el * (0.006 + 0.03 * thr) * Math.min(1, 0.15 + speedFrac * 1.2), t, 0.03);
  var braid = (R && R.player && R.player.st && R.player.st.braid) || 0, crack = braid > 0.4 && Math.random() < braid * 0.15 ? 2.5 : 1;
  AU.gB.gain.setTargetAtTime(on * el * 0.012 * speedFrac * crack, t, 0.02);
  AU.gA.gain.setTargetAtTime(on * (st === 'tv' ? 0 : 0.012), t, 0.5);
}
// v6.10: «tac» de las juntas entre piezas de pista (cada ~35 cm a escala de maqueta)
function audioJoints(dist, speedFrac) {
  if (!AU || !S.sound || (S.sndStyle || 'mix') === 'tv' || (R && R.track && R.track.dirt)) return;
  AU.joint += dist; if (AU.joint < 0.35) return; AU.joint = 0;
  if (speedFrac > 0.08) noiseHit(0.025, 1800, 0.02 + speedFrac * 0.03);
}
function audioSilence() { if (AU) { var t = AU.ctx.currentTime; [AU.gM, AU.gW, AU.gR, AU.gS, AU.gC, AU.gE, AU.gB, AU.gA].forEach(function (gn) { gn.gain.cancelScheduledValues(t); gn.gain.setValueAtTime(0, t); }); } }
function tone(f, dur, type, vol, when) {
  if (!AU || !S.sound) return;
  var t = AU.ctx.currentTime + (when || 0), o = AU.ctx.createOscillator(), gn = AU.ctx.createGain();
  o.type = type || 'square'; o.frequency.value = f; gn.gain.setValueAtTime(vol || 0.06, t); gn.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(gn); gn.connect(AU.master); o.start(t); o.stop(t + dur + 0.05);
}
function noiseHit(dur, freq, vol) {
  if (!AU || !S.sound) return;
  var t = AU.ctx.currentTime, s = AU.ctx.createBufferSource(), f = AU.ctx.createBiquadFilter(), gn = AU.ctx.createGain();
  s.buffer = AU.white; f.type = 'lowpass'; f.frequency.value = freq; gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(gn); gn.connect(AU.master); s.start(t); s.stop(t + dur + 0.05);
}
function sfx(name) {
  if (name === 'light') tone(520, 0.18, 'square', 0.07);
  else if (name === 'go') { tone(1040, 0.5, 'square', 0.08); }
  else if (name === 'lap') { tone(1320, 0.07, 'sine', 0.05); tone(1760, 0.09, 'sine', 0.05, 0.08); }
  else if (name === 'record') { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.07, i * 0.1); }); }
  else if (name === 'crash') { noiseHit(0.35, 900, 0.35); tone(70, 0.3, 'sine', 0.2); if (typeof G3 !== 'undefined' && G3 && R && R.is3d) fxShake(1); }
  else if (name === 'click') tone(1800, 0.025, 'square', 0.025);
  else if (name === 'buy') { tone(880, 0.08, 'triangle', 0.05); tone(1320, 0.12, 'triangle', 0.05, 0.07); }
  else if (name === 'cheer') { if (AU && S.sound) { var t = AU.ctx.currentTime; AU.gC.gain.cancelScheduledValues(t); AU.gC.gain.setValueAtTime(0.25, t); AU.gC.gain.setTargetAtTime(0.04, t + 1.2, 0.6); } }
  else if (name === 'cut') tone(95, 0.06, 'sawtooth', 0.05);
}

// ---------- navegación ----------
var screen = 'home';
var SCREENS = {};
var BACK = { champfind: 'champs', quick: 'home', pilot: 'home', online: 'home', team: 'home', ach: 'home', daily: 'home', gallery: 'home', builder: 'home', custom: 'champs', dealer: 'home', garage: 'home', shop: 'home', champs: 'home', settings: 'home', practice: 'home', champ: 'home', final: 'home', setup: null };
var setupBack = 'shop', setupTrack = null;
function setHash(h) { try { location.replace('#' + h); } catch (e) { } }
function show(name, arg) {
  screen = name;
  setHash(name);
  var root = $('app');
  root.innerHTML = '';
  $('race').style.display = name === 'race' ? 'block' : 'none';
  root.style.display = name === 'race' ? 'none' : 'block';
  if (name !== 'race') audioSilence();
  if (SCREENS[name]) SCREENS[name](root, arg);
  root.scrollTop = 0;
  paintCarIcons(root);
}
function rerender(fn, root, arg) { var y = root.scrollTop; fn(root, arg); paintCarIcons(root); root.scrollTop = y; }
function topbar(title, back) {
  return '<div class="top">' + (back ? '<button class="back" data-go="' + back + '">‹</button>' : '<span class="logo-s">SLOT<b>RACING</b></span>') +
    '<div class="ttl">' + title + '</div><div class="money">' + fmt(S.money) + '</div></div>';
}
function bindNav(root) {
  root.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { audioInit(); show(b.getAttribute('data-go')); }; });
}
function toast(msg) {
  var t = $('toast'); t.textContent = msg; t.className = 'show';
  clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = ''; }, 1900);
}
function modal(html, onclose) {
  var m = el('<div class="modal"><div class="mbox">' + html + '</div></div>');
  document.body.appendChild(m); setHash('modal');
  m.close = function () { m.remove(); setHash(screen); if (onclose) onclose(); };
  return m;
}
function confirmBox(msg, ok, okLabel) {
  var m = modal('<p>' + msg + '</p><div class="row"><button class="btn ghost" id="mNo">Cancelar</button><button class="btn" id="mYes">' + (okLabel || 'Aceptar') + '</button></div>');
  m.querySelector('#mNo').onclick = function () { m.close(); };
  m.querySelector('#mYes').onclick = function () { m.close(); ok(); };
}
function infoBox(msg, label, cb) {
  var m = modal('<p>' + msg + '</p><button class="btn" id="mOk" style="width:100%">' + (label || 'Vale') + '</button>');
  m.querySelector('#mOk').onclick = function () { m.close(); if (cb) cb(); };
}

// Botón «atrás» de Android (lo llama la actividad nativa)
window.onAndroidBack = function () {
  var m = document.querySelector('.modal:not(#pauseMenu)');
  if (m && m.close) { m.close(); return; }
  if (m) { m.remove(); return; }
  if (screen === 'race') {
    if (!R) return;
    if (R.phase === 'replay') { skipReplay(); return; }
    if (R.phase === 'podium') { podiumEnd(); return; }
    if (R.paused) resumeRace(); else pauseRace();
    return;
  }
  if (screen === 'setup') { show(setupBack); return; }
  var b = BACK[screen];
  if (b) show(b);
  else if (screen === 'result') { var n = $('next'); if (n) n.click(); }
};

function bars(st) {
  var b = statBars(st);
  return '<div class="bars"><div><span>Velocidad</span><i style="width:' + b.vel + '%"></i></div><div><span>Aceleración</span><i style="width:' + b.acc + '%"></i></div><div><span>Agarre</span><i style="width:' + b.agr + '%"></i></div></div>';
}
function carIcon(car, orig) { return '<div class="cicon"><canvas data-car="' + car.id + '"' + (orig ? ' data-orig="1"' : '') + '></canvas></div>'; }
function potStars(car) {
  var used = S.owned[car.id] ? upgradeTotal(S.owned[car.id].up) : 0;
  return '<span class="pot">Potencial ' + car.pot + (S.owned[car.id] ? ' <small>(' + used + ' usados)</small>' : '') + '</span>';
}
function wearBar(v) { var c = v > 0.6 ? '#ff3d00' : v > 0.35 ? '#ffc400' : '#00e676'; return '<div class="wbar"><i style="width:' + Math.round(v * 100) + '%;background:' + c + '"></i></div>'; }

// ---------- pantallas ----------
SCREENS.home = function (root) {
  var car = S.active != null ? CARS[S.active] : null;
  var cur = S.current ? champById(S.current.champ) : null;
  var done = Object.keys(S.results).filter(function (k) { return S.results[k] === 1; }).length;
  var o = car ? S.owned[car.id] : null;
  root.innerHTML = topbar('', null) +
    '<div class="hero"><div class="logo-img"></div><div class="logo">SLOT<b>RACING</b></div><div class="sub">Campeonato de Scalextric</div></div>' +
    (car ? '<div class="card active-car">' + carIcon(car) + '<div class="grow"><div class="cn">' + esc(car.name) + '</div><div class="meta">' + CLASSES[car.cls].name + ' · ' + car.cv + ' CV · ' + car.kg + ' kg</div>' + bars(carStats(car, o.up, null, o.wear)) +
      (o.wear.tyre > 0.5 || o.wear.braid > 0.5 ? '<div class="meta warnc">⚠ Desgaste alto: pasa por el taller</div>' : '') + '</div></div>'
      : '<div class="card warn">No tienes coche. Ve al <b>Concesionario</b> y compra tu primer clásico.</div>') +
    (cur ? '<button class="btn big" data-go="champ">Continuar: ' + esc(cur.name) + ' · Carrera ' + (S.current.race + 1) + '/' + cur.tracks.length + '</button>' : '') +
    '<div class="grid">' +
    '<button class="tile" data-go="champs"><span>🏆</span>Campeonatos</button>' +
    '<button class="tile" data-go="practice"><span>⏱️</span>Entrenamientos</button>' +
    '<button class="tile" data-go="shop"><span>🔧</span>Taller</button>' +
    '<button class="tile" data-go="dealer"><span>🏁</span>Concesionario</button>' +
    '<button class="tile" data-go="garage"><span>🚗</span>Garaje</button>' +
    '<button class="tile" id="tutBtn"><span>🎓</span>Tutorial' + (S.tutorialDone ? '' : '<em>+500 €</em>') + '</button>' +
    '</div>' +
    '<button class="tile wide quick" data-go="quick"><span>⚡</span>Carrera rápida</button>' +
    '<button class="tile wide" data-go="builder"><span>🛠️</span>Creador de circuitos</button>' +
    '<div class="grid g4"><button class="tile sm" data-go="daily"><span>📅</span>Reto del día' + ((S.daily[todayKey()] || {}).done ? ' ✓' : '') + '</button><button class="tile sm" data-go="team"><span>🤝</span>Equipo</button>' +
    '<button class="tile sm" data-go="ach"><span>🏅</span>Logros</button><button class="tile sm" data-go="gallery"><span>📸</span>Galería</button></div>' +
    (canNewSeason() ? '<button class="btn big" id="seasonBtn">🏁 Empezar temporada ' + (S.season + 1) + '</button>' : '') +
    '<div class="statline">Temporada <b>' + S.season + '</b> · Títulos: <b>' + done + '/' + CHAMPS.length + '</b> · Carreras: <b>' + S.races + '</b> · Ganado: <b>' + fmt(S.earned) + '</b></div>' +
    '<button class="btn ghost small" data-go="settings">Ajustes</button>';
  bindNav(root);
  root.querySelector('#tutBtn').onclick = function () { audioInit(); startTutorial(); };
  var sb = root.querySelector('#seasonBtn'); if (sb) sb.onclick = newSeason;
  if (!S.tutorialAsked) {
    S.tutorialAsked = true; save();
    setTimeout(function () {
      confirmBox('<b>¡Bienvenido a Slot Racing!</b><br>¿Quieres hacer el tutorial? Aprenderás a dominar el gatillo y te llevas <b>500 €</b>.', function () { audioInit(); startTutorial(); }, 'Hacer tutorial');
    }, 300);
  }
};

var dealerTab = 'CLA';
SCREENS.dealer = function scrDealer(root) {
  var tabs = [['USED', '♻️ Ocasión'], ['FAV', '★'], ['ALL', 'Todos']].concat(CLASS_ORDER.map(function (c) { return [c, CLASSES[c].name]; }));
  root.innerHTML = topbar('Concesionario', 'home') +
    '<div class="tabs">' + tabs.map(function (t) { return '<button class="tab' + (t[0] === dealerTab ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    (dealerTab === 'USED' ? '' : '<div class="filters"><input id="dq" class="search" placeholder="🔍 Buscar por nombre, año…" value="' + esc(DQ.q) + '" autocomplete="off">' +
      '<div class="chips sm">' + [['price', 'Precio'], ['cv', 'Potencia'], ['pw', 'CV/t'], ['pot', 'Potencial'], ['year', 'Año']].map(function (o) { return '<button class="chip' + (DQ.sort === o[0] ? ' on' : '') + '" data-sort="' + o[0] + '">' + o[1] + '</button>'; }).join('') +
      '<button class="chip' + (DQ.afford ? ' on' : '') + '" id="aff">💶 Me lo puedo permitir</button></div></div>') +
    '<div id="list"></div>';
  bindNav(root);
  root.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { dealerTab = b.getAttribute('data-tab'); rerender(scrDealer, root); }; });
  var on = root.querySelector('.tab.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  var list = root.querySelector('#list');
  if (dealerTab === 'USED') { renderMarket(list, root); return; }
  root.querySelector('#dq').oninput = function (e) { DQ.q = e.target.value; renderDealerList(list, root); };
  root.querySelectorAll('[data-sort]').forEach(function (b) { b.onclick = function () { DQ.sort = b.getAttribute('data-sort'); rerender(scrDealer, root); }; });
  root.querySelector('#aff').onclick = function () { DQ.afford = !DQ.afford; rerender(scrDealer, root); };
  renderDealerList(list, root);
};

var PALETTE = ['#c8102e', '#e53935', '#ff7a00', '#f5c400', '#9ccc00', '#2e7d32', '#00a19b', '#69b3e7', '#1e57b8', '#1b2a52', '#5a2a82', '#d81b60', '#f2f2f2', '#9aa1aa', '#3b3b3b', '#111111'];
// v6.4: con 3D, «Pintar» abre la vitrina giratoria; si no, el editor plano de siempre
function customize(id, done) { if (webglOK()) { try { showroom3D(id, done); return; } catch (e) { console.warn('vitrina', e); } } customize2D(id, done); }
function customize2D(id, done) {
  var o = S.owned[id], cu = o.custom ? JSON.parse(JSON.stringify(o.custom)) : { num: LIVERY[id][5], c1: null, c2: null };
  var m = modal('<p><b>Personalizar ' + esc(CARS[id].name) + '</b></p><canvas id="cuPrev" style="width:220px;height:110px"></canvas>' +
    '<div class="cu-row"><span>Dorsal</span><button class="btn small ghost" id="nm">−</button><b id="nv"></b><button class="btn small ghost" id="np">+</button></div>' +
    '<div class="cu-lbl">Color principal</div><div class="sw" id="sw1"></div><div class="cu-lbl">Color secundario</div><div class="sw" id="sw2"></div>' +
    '<div class="row"><button class="btn ghost" id="cuReset">Original</button><button class="btn" id="cuOk">Guardar</button></div>');
  function sw(idd, key) {
    var box = m.querySelector(idd);
    box.innerHTML = PALETTE.map(function (c) { return '<i data-c="' + c + '" style="background:' + c + '"' + (cu[key] === c ? ' class="on"' : '') + '></i>'; }).join('');
    box.querySelectorAll('i').forEach(function (i) { i.onclick = function () { cu[key] = i.getAttribute('data-c'); refresh(); }; });
  }
  function refresh() {
    m.querySelector('#nv').textContent = cu.num; sw('#sw1', 'c1'); sw('#sw2', 'c2');
    var c = m.querySelector('#cuPrev'), dpr = Math.min(2, window.devicePixelRatio || 1); c.width = 220 * dpr; c.height = 110 * dpr;
    var g2 = c.getContext('2d'), a = ARCH[LIVERY[id][0]], ppm = Math.min(200 / (a.L * 1.1), 100 / (a.W * 1.3)) * dpr;
    var sp = carSprite(CARS[id], Math.round(ppm), cu); g2.drawImage(sp.cv, (c.width - sp.w) / 2, (c.height - sp.h) / 2);
  }
  m.querySelector('#nm').onclick = function () { cu.num = (cu.num + 99) % 100; refresh(); };
  m.querySelector('#np').onclick = function () { cu.num = (cu.num + 1) % 100; refresh(); };
  m.querySelector('#cuReset').onclick = function () { o.custom = null; save(); m.close(); done(); };
  m.querySelector('#cuOk').onclick = function () { o.custom = cu; save(); sfx('buy'); m.close(); done(); };
  refresh();
}

SCREENS.garage = function scrGarage(root) {
  var ids = Object.keys(S.owned).map(Number);
  root.innerHTML = topbar('Garaje', 'home') + (ids.length ? '' : '<div class="card warn">El garaje está vacío.</div>') + '<div id="list"></div>';
  bindNav(root);
  var list = root.querySelector('#list');
  ids.forEach(function (id) {
    var car = CARS[id], o = S.owned[id], act = S.active === id;
    var d = el('<div class="card car' + (act ? ' sel' : '') + '">' + carIcon(car) + '<div class="grow"><div class="cn">' + esc(car.name) + '</div><div class="meta">' + CLASSES[car.cls].name + ' · ' + car.cv + ' CV · ' + car.kg + ' kg</div>' + potStars(car) + bars(carStats(car, o.up, null, o.wear)) +
      '<div class="meta">Neumáticos ' + wearBar(o.wear.tyre) + ' Trencillas ' + wearBar(o.wear.braid) + '</div>' +
      '<div class="row">' + (act ? '<span class="owned">Coche activo</span>' : '<button class="btn small" data-a="use">Usar</button>') + '<button class="btn small ghost" data-a="paint">Personalizar</button><button class="btn small ghost" data-a="shop">Taller</button><button class="btn small danger" data-a="sell">Vender ' + fmt(carValue(id)) + '</button></div></div></div>');
    d.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-a');
        if (a === 'use') { S.active = id; save(); rerender(scrGarage, root); }
        if (a === 'paint') customize(id, function () { rerender(scrGarage, root); });
        if (a === 'shop') { S.active = id; save(); show('shop'); }
        if (a === 'sell') {
          if (S.current && S.current.car === id) { toast('Lo estás usando en un campeonato'); return; }
          confirmBox('¿Vender ' + esc(car.name) + ' por ' + fmt(carValue(id)) + '?', function () {
            S.money += carValue(id); delete S.owned[id]; if (S.active === id) S.active = Object.keys(S.owned).length ? Number(Object.keys(S.owned)[0]) : null; save(); rerender(scrGarage, root);
          });
        }
      };
    });
    list.appendChild(d);
  });
};

SCREENS.shop = function scrShop(root) {
  if (S.active == null) { root.innerHTML = topbar('Taller', 'home') + '<div class="card warn">Necesitas un coche.</div>'; bindNav(root); return; }
  var car = CARS[S.active], o = S.owned[S.active], used = upgradeTotal(o.up);
  var st = carStats(car, o.up, null, o.wear);
  root.innerHTML = topbar('Taller', 'home') +
    '<div class="card active-car">' + carIcon(car) + '<div class="grow"><div class="cn">' + esc(car.name) + '</div>' +
    '<div class="meta">Puntos de potencial: <b>' + used + ' / ' + car.pot + '</b></div><div class="potbar"><i style="width:' + (used / car.pot * 100) + '%"></i></div>' + bars(st) +
    '<div class="meta tiny">V. punta ' + kmhOf(st.vmax, car.cls) + ' km/h</div></div></div>' +
    '<button class="btn ghost" id="toSetup" style="width:100%">⚙️ Puesta a punto por circuito</button>' +
    '<h3>Mantenimiento</h3><div id="maint"></div>' +
    '<h3>Mejoras</h3><div id="list"></div><p class="hint">Cada coche tiene un potencial distinto: es el máximo de niveles de mejora que admite entre todas las piezas.</p>';
  bindNav(root);
  root.querySelector('#toSetup').onclick = function () { setupBack = 'shop'; show('setup'); };
  var mt = root.querySelector('#maint');
  [['tyre', 'Neumáticos', 'Gastados pierden agarre (hasta −14 %). Los blandos se gastan antes.'], ['braid', 'Trencillas', 'Gastadas provocan cortes de corriente y peor aceleración.']].forEach(function (p) {
    var w = o.wear[p[0]], cost = maintCost(car, p[0]);
    var d = el('<div class="card upg"><div class="grow"><div class="cn">' + p[1] + ' <small>' + Math.round(w * 100) + '% gastado</small></div>' + wearBar(w) + '<div class="meta">' + p[2] + '</div></div><div class="buy">' +
      (w < 0.02 ? '<span class="owned">Nuevas</span>' : '<div class="price">' + fmt(cost) + '</div><button class="btn small"' + (S.money < cost ? ' disabled' : '') + '>Cambiar</button>') + '</div></div>');
    var b = d.querySelector('button');
    if (b) b.onclick = function () { S.money -= cost; o.wear[p[0]] = 0; save(); sfx('buy'); rerender(scrShop, root); };
    mt.appendChild(d);
  });
  var list = root.querySelector('#list');
  UPGRADES.forEach(function (u) {
    var lv = o.up[u.id] || 0, max = lv >= UPG_MAX, cap = used >= car.pot;
    var cost = max ? 0 : upgCost(car, u.id, lv);
    var pips = ''; for (var i = 0; i < UPG_MAX; i++) pips += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
    var d = el('<div class="card upg"><div class="grow"><div class="cn">' + u.name + '</div><div class="meta">' + u.desc + '</div><div class="pips">' + pips + '</div></div>' +
      '<div class="buy">' + (max ? '<span class="owned">Máximo</span>' : cap ? '<span class="owned">Sin potencial</span>' : '<div class="price">' + fmt(cost) + '</div><button class="btn small"' + (S.money < cost ? ' disabled' : '') + '>Mejorar</button>') + '</div></div>');
    var b = d.querySelector('button');
    if (b) b.onclick = function () { S.money -= cost; o.up[u.id] = lv + 1; o.spent += cost; save(); sfx('buy'); checkAch('buy'); rerender(scrShop, root); };
    list.appendChild(d);
  });
};

// Puesta a punto por circuito
SCREENS.setup = function scrSetup(root) {
  if (S.active == null) { show('home'); return; }
  var id = S.active, car = CARS[id], o = S.owned[id];
  var tid = setupTrack || TRACKS[0].id;
  var su = JSON.parse(JSON.stringify(setupFor(id, tid)));
  root.innerHTML = '<div class="top"><button class="back" id="sb">‹</button><div class="ttl">Puesta a punto</div><div class="money">' + fmt(S.money) + '</div></div>' +
    '<div class="card"><div class="grow"><div class="meta">Circuito</div><button class="btn ghost trkbtn" id="trk">' + esc(trackDef(tid).name) + (o.setup[tid] ? ' ✓' : '') + ' ▾</button></div>' + miniMap(getTrack(tid), 100, 64) + '</div>' +
    '<div class="card active-car">' + carIcon(car) + '<div class="grow"><div class="cn">' + esc(car.name) + '</div><div id="sbars"></div></div></div>' +
    '<div class="card col"><div class="cn">Altura del imán</div><div class="meta">Más bajo: más agarre y frenada, pero frena el coche en recta. Sin efecto en campeonatos sin imán.</div><div class="rng"><span>Alto</span><input type="range" min="-2" max="2" step="1" id="mag" value="' + su.mag + '"><span>Bajo</span></div></div>' +
    '<div class="card col"><div class="cn">Relación piñón / corona</div><div class="meta">Corta: sale disparado de las curvas. Larga: más punta en las rectas.</div><div class="rng"><span>Corta</span><input type="range" min="-2" max="2" step="1" id="gear" value="' + su.gear + '"><span>Larga</span></div></div>' +
    '<div class="card col"><div class="cn">Compuesto de neumático</div><div class="meta">Blando +6 % agarre pero se gasta 1,7× más rápido. Duro −4 % agarre y dura casi el doble.</div><div class="chips" id="tyre">' +
    [['B', 'Blando'], ['M', 'Medio'], ['D', 'Duro']].map(function (t) { return '<button data-t="' + t[0] + '" class="chip' + (su.tyre === t[0] ? ' on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
    '<div class="card col"><div class="cn">Combustible de salida <b id="fv"></b></div><div class="meta">Solo en carreras con repostaje. Menos carga = coche más ligero y rápido, pero tendrás que parar antes en boxes.</div><div class="rng"><span>40 %</span><input type="range" min="0.4" max="1" step="0.05" id="fuel" value="' + (su.fuel || 1) + '"><span>Lleno</span></div></div>' +
    '<div class="card col"><div class="cn">Comparativa</div><div class="meta">Con imán vs sin imán (mismo coche y reglajes):</div><div id="cmp"></div></div>' +
    '<p class="hint">Se guarda automáticamente para este coche y este circuito.</p>';
  root.querySelector('#sb').onclick = function () { show(setupBack); };
  function upd() {
    o.setup[tid] = su; save();
    root.querySelector('#sbars').innerHTML = bars(carStats(car, o.up, su, o.wear));
    root.querySelector('#fv').textContent = Math.round((su.fuel || 1) * 100) + ' %';
    var a1 = carStats(car, o.up, su, o.wear), a2 = carStats(car, o.up, su, o.wear, { noMag: true });
    root.querySelector('#cmp').innerHTML = '<div class="meta">Con imán: agarre ' + (a1.grip / 9.81).toFixed(2) + ' g · Sin imán: ' + (a2.grip / 9.81).toFixed(2) + ' g (' + Math.round((1 - a2.grip / a1.grip) * 100) + ' % menos). Sin imán el coche derrapa antes pero se deja cruzar más.</div>';
  }
  root.querySelector('#fuel').oninput = function (e) { su.fuel = +e.target.value; upd(); };
  root.querySelector('#trk').onclick = function () { pickTrack(tid, function (t) { setupTrack = t; rerender(scrSetup, root); }); };
  root.querySelector('#mag').oninput = function (e) { su.mag = +e.target.value; upd(); };
  root.querySelector('#gear').oninput = function (e) { su.gear = +e.target.value; upd(); };
  root.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { su.tyre = b.getAttribute('data-t'); root.querySelectorAll('[data-t]').forEach(function (x) { x.className = 'chip' + (x === b ? ' on' : ''); }); upd(); }; });
  upd();
};

function champBadges(c) { return (c.cup ? '<span class="badge cup' + c.cup + '">' + { vel: 'VELOCIDAD', ral: 'RALLY', tec: 'TÉCNICA', dig: 'DIGITAL' }[c.cup] + '</span> ' : '') + (c.noMag ? '<span class="badge nm">SIN IMÁN</span> ' : '') + (c.tank ? '<span class="badge fu">REPOSTAJE</span> ' : '') + (c.friendly ? '<span class="badge fr">AMISTOSO</span> ' : ''); }
SCREENS.champs = function scrChamps(root) {
  root.innerHTML = topbar('Campeonatos', 'home') + '<h3>Mis campeonatos</h3><div id="mine"></div><button class="btn ghost" id="mk" style="width:100%">＋ Crear campeonato a medida</button><h3>Temporada oficial</h3><div id="list"></div>';
  bindNav(root);
  root.querySelector('#mk').onclick = function () { show('custom'); };
  var mine = root.querySelector('#mine');
  if (!S.customs.length) mine.innerHTML = '<p class="hint">Todavía no has creado ninguno.</p>';
  S.customs.forEach(function (c, ci) {
    var owned = Object.keys(S.owned).map(Number).filter(function (id) { return eligible(c, CARS[id]); });
    var res = S.results[c.id];
    var d = el('<div class="card champ mine"><div class="grow"><div class="cn">' + champBadges(c) + esc(c.name) + (res ? ' <span class="medal">' + (res === 1 ? '🥇' : res + 'º') + '</span>' : '') + '</div>' +
      '<div class="meta">' + (c.model != null ? 'Solo ' + esc(CARS[c.model].name) : 'Clase ' + CLASSES[c.cls].name) + ' · ' + c.tracks.length + ' carreras · ' + c.laps + ' vueltas · ' + DIFFS[c.diff].label + '</div>' +
      (c.friendly ? '<div class="meta">Sin premios</div>' : '<div class="meta">Inscripción ' + fmt(c.fee) + ' · 1º ' + fmt(c.prize) + ' · Campeón ' + fmt(c.bonus) + '</div>') + '</div>' +
      '<div class="buy"><button class="btn small" data-a="go"' + (owned.length ? '' : ' disabled') + '>Correr</button>' + (owned.length ? '' : '<div class="tiny">Sin coche válido</div>') + '<button class="btn small ghost" data-a="del">🗑</button></div></div>');
    d.querySelector('[data-a=go]').onclick = function () {
      if (S.current) { confirmBox('Ya estás en ' + esc(champById(S.current.champ).name) + '. ¿Abandonarlo?', function () { S.current = null; startChamp(c, owned); }); return; }
      startChamp(c, owned);
    };
    d.querySelector('[data-a=del]').onclick = function () {
      if (S.current && S.current.champ === c.id) { toast('Está en curso'); return; }
      confirmBox('¿Borrar «' + esc(c.name) + '»?', function () { S.customs.splice(ci, 1); save(); rerender(scrChamps, root); });
    };
    mine.appendChild(d);
  });
  var list = root.querySelector('#list');
  var CUPS = [[null, 'Temporada oficial'], ['end', '🌙 Resistencia · 24 horas con relevos'], ['dig', '🔀 Digital · 8 coches con cambio de carril'], ['vel', '🏎️ Copas de velocidad'], ['ral', '🌨️ Copas de rally'], ['tec', '🧩 Copas técnicas'], ['real', '🌍 Circuitos del mundo · Digital, 8 coches']];
  list.previousElementSibling.style.display = 'none';
  CUPS.forEach(function (cp) {
    list.appendChild(el('<h3>' + cp[1] + '</h3>'));
    CHAMPS.filter(function (c) { return (c.cup || null) === cp[0]; }).forEach(addChamp);
  });
  function addChamp(c) {
    var un = champUnlocked(c), res = S.results[c.id];
    var reqTxt = c.model != null ? 'Solo ' + esc(CARS[c.model].name) : 'Clase ' + CLASSES[c.cls].name;
    var medal = res ? (res === 1 ? '🥇' : res === 2 ? '🥈' : res === 3 ? '🥉' : res + 'º') : '';
    var owned = Object.keys(S.owned).map(Number).filter(function (id) { return eligible(c, CARS[id]); });
    var d = el('<div class="card champ' + (un ? '' : ' locked') + (c.model != null ? ' mono' : '') + '"><div class="grow"><div class="cn">' + (c.model != null ? '<span class="badge">MONOMARCA</span> ' : '') + champBadges(c) + esc(c.name) + ' <span class="medal">' + medal + '</span></div>' +
      '<div class="meta">' + reqTxt + ' · ' + c.tracks.length + ' carreras · ' + c.laps + ' vueltas</div>' +
      '<div class="meta">Inscripción ' + fmt(c.fee) + ' · 1º por carrera ' + fmt(c.prize) + ' · Campeón ' + fmt(c.bonus) + '</div>' +
      '<div class="diff">Dificultad ' + '▮'.repeat(Math.max(1, Math.round((c.skill - 0.86) * 60 + c.lvl * 3))) + '</div>' +
      (un ? '' : '<div class="meta lock">🔒 Acaba en el podio de ' + esc(champById(c.req).name) + '</div>') + '</div>' +
      '<div class="buy">' + (un ? '<button class="btn small"' + (owned.length ? '' : ' disabled') + '>Inscribirse</button>' + (owned.length ? '' : '<div class="tiny">Sin coche válido</div>') : '') + '</div></div>');
    var b = d.querySelector('button');
    if (b) b.onclick = function () {
      if (S.current) { confirmBox('Ya estás en ' + esc(champById(S.current.champ).name) + '. ¿Abandonarlo y apuntarte a este?', function () { S.current = null; startChamp(c, owned); }); return; }
      startChamp(c, owned);
    };
    list.appendChild(d);
  }
};

function startChamp(c, owned, direct) {
  var pickId = S.active != null && eligible(c, CARS[S.active]) ? S.active : owned[0];
  var fee0 = teamCovers(c, pickId) ? 0 : c.fee; // con el coche de tu equipo, la inscripción la paga el equipo
  if (S.money < fee0) { toast('No tienes dinero para la inscripción'); return; }
  (direct ? function (m, cb) { cb(); } : confirmBox)('Inscribirse en <b>' + esc(c.name) + '</b> con el <b>' + esc(CARS[pickId].name) + '</b>' + (c.fee ? ' por ' + fmt(c.fee) : '') + '?<br><small>Puedes mejorar el coche entre carreras.</small>', function () {
    S.money -= fee0;
    var pool = CARS.filter(function (k) { return eligible(c, k); });
    // rivales de la misma categoría de potencia que tu coche, para carreras más igualadas
    if (c.model == null) { var pc0 = powerCat(CARS[pickId]), same = pool.filter(function (k) { return powerCat(k) === pc0; }); if (same.length >= 2) pool = same; }
    var nRiv = c.digital ? 7 : champDisc(c) === 'rally' ? 9 : 3, sea = (S.season || 1) - 1;
    var riv = shuffle(RIVALS).slice(0, nRiv);
    var rivals = riv.map(function (rv, i) {
      var car = pool[Math.floor(Math.random() * pool.length)], tr = TRAITS[rv.trait];
      var frac = Math.max(0, Math.min(1, c.lvl + (i - (nRiv - 1) / 2) * (c.digital ? 0.05 : 0.1)));
      return { name: rv.name, trait: rv.trait, car: car.id, up: rivalUpgrades(car, Math.min(1, frac + sea * 0.06)), skill: Math.min(0.995, c.skill + sea * 0.006 + (i - (nRiv - 1) / 2) * (c.digital ? 0.006 : 0.012) + tr.skill) };
    });
    addNemesis(c, rivals, pool, sea);
    var offers = sponsorOffers(c);
    // compañero de equipo: corre con otro de tus coches válidos
    var mateCar = Object.keys(S.owned).map(Number).filter(function (id) { return id !== pickId && eligible(c, CARS[id]); })[0];
    if (S.team.driver && mateCar != null) {
      var dr = S.team.driver;
      rivals[0] = { name: dr.name, trait: 'metodico', car: mateCar, up: JSON.parse(JSON.stringify(S.owned[mateCar].up)), skill: dr.skill, mate: true };
    }
    // condiciones de cada carrera: lluvia y noche
    var cond = c.tracks.map(function () {
      var pr = c.cup === 'ral' ? 0.35 : 0.15, pn = c.tank || c.timed ? 0.5 : 0.18;
      var night = c.light === 'night' || (c.light !== 'day' && c.light !== 'dusk' && Math.random() < pn);
      var rainy = c.weather === 'rain' || (c.weather !== 'dry' && Math.random() < pr), wx = genWeather(c, rainy);
      return { rain: !!wx.start, wx: wx, night: night, dusk: !night && (c.light === 'dusk' || (c.light !== 'day' && c.light !== 'night' && Math.random() < 0.25)) };
    });
    S.current = { cond: cond, champ: c.id, car: pickId, race: 0, rivals: rivals, pts: rivals.map(function () { return 0; }).concat([0]), log: [], offers: offers, quali: null };
    if (c.friendly) { S.current.sponsor = null; delete S.current.offers; }
    S.active = pickId; save(); show(c.friendly ? 'champ' : 'sponsor');
  });
}

SCREENS.sponsor = function (root) {
  var cur = S.current;
  root.innerHTML = topbar('Patrocinador', null) + '<p class="hint">Elige patrocinador para este campeonato: te paga al firmar y una prima en cada carrera en la que cumplas su objetivo.</p><div id="list"></div>' +
    '<button class="btn ghost" id="none" style="width:100%">Correr sin patrocinador</button>';
  var list = root.querySelector('#list');
  cur.offers.forEach(function (of, i) {
    var d = el('<div class="card spon"><div class="slogo" style="background:' + of.color + '">' + esc(of.name.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2)) + '</div><div class="grow"><div class="cn">' + esc(of.name) + '</div>' +
      '<div class="meta">🎯 ' + GOALS[of.goal] + '</div><div class="meta">Firma <b>' + fmt(of.retainer) + '</b> · Prima <b>' + fmt(of.bonus) + '</b> por carrera</div></div><button class="btn small">Firmar</button></div>');
    d.querySelector('button').onclick = function () { cur.sponsor = of; S.money += of.retainer; S.earned += of.retainer; save(); sfx('buy'); toast('Contrato firmado con ' + of.name); show('champ'); };
    list.appendChild(d);
  });
  root.querySelector('#none').onclick = function () { cur.sponsor = null; save(); show('champ'); };
};

function h2hOf(name) { return S.h2h[name] || { w: 0, l: 0 }; }
function standingsHTML(cur) {
  var rows = [{ n: myName(), car: cur.car, p: cur.pts[0], me: true }].concat(cur.rivals.map(function (r, i) { return { n: r.name, car: r.car, p: cur.pts[i + 1], tr: r.trait }; }));
  rows.sort(function (a, b) { return b.p - a.p; });
  return '<table class="tbl"><tr><th>#</th><th>Piloto</th><th>Coche</th><th>Duelos</th><th>Pts</th></tr>' + rows.map(function (r, i) {
    var h = r.me ? null : h2hOf(r.n);
    return '<tr class="' + (r.me ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + esc(r.n) + (r.tr ? '<div class="tiny">' + TRAITS[r.tr].label + '</div>' : '') + '</td><td class="tiny">' + esc(CARS[r.car].name) + '</td><td class="tiny">' + (h ? h.w + '–' + h.l : '') + '</td><td><b>' + r.p + '</b></td></tr>';
  }).join('') + '</table>';
}
function miniMap(track, w, h) {
  var bb = track.bbox, sc = Math.min((w - 10) / (bb[2] - bb[0] + 0.5), (h - 10) / (bb[3] - bb[1] + 0.5));
  var pts = [];
  for (var i = 0; i < track.n; i += 6) pts.push(((track.cx[i] - (bb[0] + bb[2]) / 2) * sc + w / 2).toFixed(1) + ',' + (h / 2 - (track.cy[i] - (bb[1] + bb[3]) / 2) * sc).toFixed(1));
  return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><polygon points="' + pts.join(' ') + '" fill="none" stroke="#444" stroke-width="9" stroke-linejoin="round"/><polygon points="' + pts.join(' ') + '" fill="none" stroke="#ddd" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="' + pts[0].split(',')[0] + '" cy="' + pts[0].split(',')[1] + '" r="4" fill="#e53935"/></svg>';
}
function banter(cur) {
  var best = null;
  cur.rivals.forEach(function (r) { var h = h2hOf(r.name); var sc = h.l - h.w + Math.random() * 0.5 + (r.nemesis ? 3 : 0); if (!best || sc > best.sc) best = { r: r, sc: sc, h: h }; });
  var r = best.r, h = best.h, line;
  if (h.l > h.w && h.l >= 2) line = 'Te llevo ' + h.l + '–' + h.w + ' en duelos. Sigue intentándolo.';
  else if (h.w > h.l && h.w >= 2) line = 'Me has ganado ' + h.w + ' veces... hoy toca revancha.';
  else line = pick(TRAITS[r.trait].lines);
  return '<div class="card quote"><div class="grow"><div class="meta">' + esc(r.name) + ' · ' + TRAITS[r.trait].label + '</div><div class="qt">«' + esc(line) + '»</div></div></div>';
}

SCREENS.champ = function scrChamp(root) {
  var cur = S.current;
  if (!cur) { show('champs'); return; }
  if (cur.offers && cur.sponsor === undefined) { show('sponsor'); return; }
  var c = champById(cur.champ), tid = c.tracks[cur.race], tr = getTrack(tid);
  var car = CARS[cur.car], o = S.owned[cur.car];
  ensureDepth(cur); rollEvent(cur);
  if (roundFmt(cur) === 'reverse' && !cur.quali) reverseGrid(cur);
  if (!cur.quali && c.club) clubGrid(cur);
  var q = cur.quali, qHtml;
  if (q && q.picking) { show('quali'); return; }
  if (!q) qHtml = '<div class="card col"><div class="cn">Clasificación</div><div class="meta">' + (c.digital ? '2 vueltas en solitario. El orden decide la parrilla (2 coches por fila). La pole suma 1 punto.' : '2 vueltas en solitario por el carril azul. El orden de la clasificación decide quién elige carril primero. La pole suma 1 punto.') + '</div>' +
    '<div class="row"><button class="btn" id="qgo">Clasificar</button><button class="btn ghost" id="qskip">Saltar (eliges el último)</button></div></div>';
  else qHtml = '<div class="card"><div class="grow"><div class="meta">Clasificación</div><div class="cn">' + (q.order.indexOf(0) + 1) + 'º · ' + (c.digital ? 'sales en la fila ' + (Math.floor(q.order.indexOf(0) / 2) + 1) : 'carril <b style="color:' + LANE_COLORS[q.lanes[0]] + '">' + LANE_NAMES[q.lanes[0]] + '</b>') + '</div></div></div>';
  var sp = cur.sponsor;
  root.innerHTML = topbar(esc(c.name), 'home') +
    '<div class="card"><div class="grow"><div class="meta">Carrera ' + (cur.race + 1) + ' de ' + c.tracks.length + '</div><div class="cn big">' + esc(tr.name) + '</div>' + (tr.def.real ? '<div class="meta">🌍 ' + esc(tr.def.country) + ' · ' + tr.def.km + ' km reales</div>' : '') +
    (function () { var cd = (cur.cond || [])[cur.race] || {}; return '<div class="meta cond">' + (cd.rain ? '🌧 Lluvia (−18 % agarre)' : '☀️ Seco') + ' · ' + (cd.night ? '🌙 Noche' : cd.dusk ? '🌇 Atardecer' : '🌤 Mañana') + '</div>'; })() +
    '<div class="meta">' + (c.timed ? 'Resistencia ' + Math.round(c.timed / 60) + ' min' : roundLaps(cur, c) + ' vueltas') + ' · Cuerda ' + tr.len.toFixed(1) + ' m' + (S.records[tid] ? ' · Récord ' + fmtT(S.records[tid]) : '') + '</div>' +
    (c.noMag || c.tank ? '<div class="meta">' + champBadges(c) + (c.tank ? 'Depósito para ' + c.tank + ' vueltas: tendrás que parar en boxes: en carrera pulsa 🔧 BOXES y el coche entra solo en la zona PIT, justo después de la meta. Sales con ' + Math.round(setupFor(cur.car, tid).fuel * 100) + ' %.' : '') + '</div>' : '') + '</div>' + miniMap(tr, 120, 80) + '</div>' +
    banter(cur) +
    (roundFmt(cur) !== 'normal' ? '<div class="card"><div class="grow"><div class="cn">' + FORMATS[roundFmt(cur)].label + '</div><div class="meta">' + FORMATS[roundFmt(cur)].desc + '</div></div></div>' : '') +
    (cur.event ? '<div class="card col ev"><div class="cn">' + esc(cur.event.title) + '</div><div class="meta">' + esc(cur.event.text) + '</div><div class="row"><button class="btn small" id="evA">' + esc(cur.event.a) + '</button><button class="btn small ghost" id="evB">' + esc(cur.event.b) + '</button></div><div class="tiny">' + esc(cur.event.ad) + '</div></div>' : '') +
    (sp ? '<div class="card spon"><div class="slogo" style="background:' + sp.color + '">' + esc(sp.name.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2)) + '</div><div class="grow"><div class="meta">' + esc(sp.name) + '</div><div class="cn">🎯 ' + GOALS[sp.goal] + '</div><div class="meta">Prima ' + fmt(sp.bonus) + '</div></div></div>' : '') +
    '<div class="card active-car">' + carIcon(car) + '<div class="grow"><div class="cn">' + esc(car.name) + '</div>' + bars(playerStats(cur.car, tid, c.noMag)) +
    '<div class="meta">Neum. ' + wearBar(o.wear.tyre) + ' Trenc. ' + wearBar(o.wear.braid) + '</div></div></div>' +
    qHtml +
    (q ? '<button class="btn big" id="go">¡A la parrilla!</button>' : '') +
    '<div class="row"><button class="btn ghost" id="toSetup">⚙️ Puesta a punto</button><button class="btn ghost" data-go="shop">Taller</button></div>' +
    '<button class="btn danger ghost small" id="quit" style="width:100%;margin-top:8px">' + (c.quick ? 'Cancelar carrera' : 'Abandonar campeonato') + '</button>' +
    (c.quick ? '<h3>Parrilla</h3>' : '<h3>Clasificación general</h3>') + standingsHTML(cur) + (c.quick ? '' : teamStandings(cur)) +
    (cur.log.length ? '<h3>Resultados</h3><div class="tiny">' + cur.log.map(function (l, i) { return (i + 1) + '. ' + esc(getTrack(c.tracks[i]).name) + ': ' + l + 'º'; }).join(' · ') + '</div>' : '');
  bindNav(root);
  S.active = cur.car;
  root.querySelector('#toSetup').onclick = function () { setupBack = 'champ'; setupTrack = tid; show('setup'); };
  if (!q) {
    root.querySelector('#qgo').onclick = function () { audioInit(); startSession('quali'); };
    root.querySelector('#qskip').onclick = function () { finishQuali(0); };
  } else root.querySelector('#go').onclick = function () { audioInit(); startSession('race'); };
  if (cur.event) { root.querySelector('#evA').onclick = function () { var m = chooseEvent(cur, true); toast(m); rerender(scrChamp, root); }; root.querySelector('#evB').onclick = function () { toast(chooseEvent(cur, false)); rerender(scrChamp, root); }; var gb = root.querySelector('#go'); if (gb) gb.disabled = true; }
  root.querySelector('#quit').onclick = function () { confirmBox('¿Abandonar? Perderás la inscripción.', function () { S.current = null; save(); show('home'); }); };
};

// Clasificación: tiempos de la IA y elección de carriles
function finishQuali(playerTime) {
  var cur = S.current, c = champById(cur.champ), tr = getTrack(c.tracks[cur.race]);
  if (tr.stage || tr.drag) { discQuali(c); show('champ'); return; } // v6.14
  var rnd = Math.random;
  var aq = aiPace(cur, c, c.tracks[cur.race]), cap = champPwCap(c);
  var times = [playerTime || 0].concat(cur.rivals.map(function (r, i) { return simLapTime(CARS[r.car], r.up, tr, c.digital ? 0 : 1, r.skill * (0.985 + Math.random() * 0.02), 2, rnd, null, c.noMag, { q: aq[i], pwCap: cap }); }));
  var order = times.map(function (t, i) { return i; }).sort(function (a, b) { var ta = times[a] || 999, tb = times[b] || 999; return ta - tb; });
  if (c.digital) {
    // parrilla: dos coches por fila, alternando carril
    var lanesD = times.map(function () { return 0; }); order.forEach(function (e, k) { lanesD[e] = k % 2; });
    cur.quali = { times: times, order: order, lanes: lanesD, picking: true, grid: true };
    if (order[0] !== 0 || times[0]) cur.pts[order[0]] += 1;
    if (order[0] === 0 && times[0]) { checkAch('pole'); pilot().poles = (pilot().poles || 0) + 1; }
    save(); show('quali'); return;
  }
  // estimación de cada carril para cada rival
  var laneEst = cur.rivals.map(function (r) { return [0, 1, 2, 3].map(function (l) { return simLapTime(CARS[r.car], r.up, tr, l, r.skill, 2, rnd, null, c.noMag); }); });
  cur.quali = { times: times, order: order, lanes: [null, null, null, null], laneEst: laneEst, picking: true };
  if (order[0] !== 0 || times[0]) cur.pts[order[0]] += 1; // pole
  if (order[0] === 0 && times[0]) { checkAch('pole'); pilot().poles = (pilot().poles || 0) + 1; }
  save();
  show('quali');
}
SCREENS.quali = function scrQuali(root) {
  var cur = S.current, q = cur.quali, c = champById(cur.champ), tr = getTrack(c.tracks[cur.race]);
  // la IA elige en su turno
  var taken = function (l) { return q.lanes.indexOf(l) >= 0; };
  var k = 0, NE = q.order.length;
  if (q.grid) k = NE;
  while (k < NE && q.lanes[q.order[k]] != null) k++;
  while (k < NE && q.order[k] !== 0) {
    var e = q.order[k], est = q.laneEst[e - 1], free = [0, 1, 2, 3].filter(function (l) { return !taken(l); });
    free.sort(function (a, b) { return est[a] - est[b]; });
    var tr8 = cur.rivals[e - 1].trait;
    q.lanes[e] = tr8 === 'veterano' || Math.random() < 0.7 ? free[0] : pick(free);
    k++;
  }
  var mine = k < NE && q.order[k] === 0 && q.lanes[0] == null;
  var rows = q.order.map(function (e, i) {
    var nm = e === 0 ? myName() : cur.rivals[e - 1].name, t = q.times[e];
    return '<tr class="' + (e === 0 ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + esc(nm) + (i === 0 && t ? ' <span class="badge">POLE +1</span>' : '') + '</td><td class="mono">' + (t ? t.toFixed(3) : 'sin tiempo') + '</td><td>' + (q.grid ? 'Fila ' + (Math.floor(i / 2) + 1) : q.lanes[e] != null ? '<i class="ln" style="background:' + LANE_COLORS[q.lanes[e]] + '"></i>' + LANE_NAMES[q.lanes[e]] : '—') + '</td></tr>';
  }).join('');
  root.innerHTML = topbar('Clasificación', null) + '<div class="card"><div class="grow"><div class="cn big">' + esc(tr.name) + '</div><div class="meta">' + (q.grid ? 'Parrilla de salida: el más rápido sale delante.' : 'El más rápido elige carril primero.') + '</div></div></div>' +
    '<table class="tbl"><tr><th>#</th><th>Piloto</th><th>Tiempo</th><th>' + (q.grid ? 'Salida' : 'Carril') + '</th></tr>' + rows + '</table>' +
    (mine ? '<h3>Elige tu carril</h3><div id="lanes"></div>' : '<button class="btn big" id="ok">Continuar</button>');
  if (mine) {
    var box = root.querySelector('#lanes');
    [0, 1, 2, 3].forEach(function (l) {
      if (taken(l)) return;
      var L = tr.lanes[l], rmin = 1e9; for (var i = 0; i < L.n; i += 5) if (Math.abs(L.k[i]) > 0) rmin = Math.min(rmin, 1 / Math.abs(L.k[i]));
      var d = el('<div class="card lanepick"><i class="ln big" style="background:' + LANE_COLORS[l] + '"></i><div class="grow"><div class="cn">Carril ' + LANE_NAMES[l] + '</div><div class="meta">Cuerda ' + L.len.toFixed(2) + ' m · curva más cerrada R ' + (rmin * 100).toFixed(0) + ' cm</div></div><button class="btn small">Elegir</button></div>');
      d.querySelector('button').onclick = function () { q.lanes[0] = l; save(); rerender(scrQuali, root); };
      box.appendChild(d);
    });
  } else root.querySelector('#ok').onclick = function () { q.picking = false; save(); show('champ'); };
};

SCREENS.practice = function scrPractice(root) {
  if (S.active == null) { root.innerHTML = topbar('Entrenamientos', 'home') + '<div class="card warn">Necesitas un coche.</div>'; bindNav(root); return; }
  var car = CARS[S.active];
  var tid = SCREENS.practice.tid || TRACKS[0].id, lane = SCREENS.practice.lane || 1, nm = !!SCREENS.practice.nm;
  if (getTrack(tid).digital && lane > 1) lane = 1;
  var gh = S.ghosts[tid + '_' + lane];
  root.innerHTML = topbar('Entrenamientos', 'home') +
    '<p class="hint">Vueltas libres sin dinero en juego. Tu mejor vuelta en cada circuito y carril queda guardada como coche fantasma.</p>' +
    '<div class="card active-car">' + carIcon(car) + '<div class="grow"><div class="cn">' + esc(car.name) + '</div>' + bars(playerStats(S.active, tid, nm)) + '</div></div>' +
    '<div class="card"><div class="grow"><div class="meta">Circuito</div><button class="btn ghost trkbtn" id="trk">' + esc(trackDef(tid).name) + ' ▾</button><div class="tiny">' + trackInfo(trackDef(tid)) + '</div>' +
    '<div class="meta">Récord: ' + fmtT(S.records[tid]) + (gh ? ' · Fantasma: ' + fmtT(gh.t) + ' (' + esc(CARS[gh.car].name) + ')' : ' · Sin fantasma') + '</div></div>' + miniMap(getTrack(tid), 100, 64) + '</div>' +
    '<div class="chips lanes">' + (getTrack(tid).digital ? [0, 1] : [0, 1, 2, 3]).map(function (l) { return '<button data-l="' + l + '" class="chip' + (l === lane ? ' on' : '') + '"><i class="ln" style="background:' + LANE_COLORS[l] + '"></i>' + LANE_NAMES[l] + '</button>'; }).join('') + '</div>' +
    '<div class="chips"><button class="chip' + (nm ? '' : ' on') + '" data-m="0">🧲 Con imán</button><button class="chip' + (nm ? ' on' : '') + '" data-m="1">Sin imán</button>' +
    '<button class="chip' + (SCREENS.practice.rain ? ' on' : '') + '" data-w="rain">🌧 Lluvia</button><button class="chip' + (SCREENS.practice.night ? ' on' : '') + '" data-w="night">🌙 Noche</button></div>' +
    '<button class="btn big" id="go">Salir a pista</button><div class="row"><button class="btn ghost" id="toSetup">⚙️ Puesta a punto</button>' + (gh ? '<button class="btn ghost danger" id="delg">Borrar fantasma</button>' : '') + '</div>' +
    '<div class="row"><button class="btn ghost small" id="shg">📤 Compartir mi fantasma</button><button class="btn ghost small" id="ldg">📥 Cargar fantasma</button></div>';
  bindNav(root);
  root.querySelector('#trk').onclick = function () { pickTrack(tid, function (t) { SCREENS.practice.tid = t; if (getTrack(t).digital && SCREENS.practice.lane > 1) SCREENS.practice.lane = 0; rerender(scrPractice, root); }); };
  root.querySelectorAll('[data-l]').forEach(function (b) { b.onclick = function () { SCREENS.practice.lane = +b.getAttribute('data-l'); rerender(scrPractice, root); }; });
  root.querySelector('#toSetup').onclick = function () { setupBack = 'practice'; setupTrack = tid; show('setup'); };
  if (gh) root.querySelector('#delg').onclick = function () { delete S.ghosts[tid + '_' + lane]; save(); rerender(scrPractice, root); };
  root.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-w'); SCREENS.practice[k] = !SCREENS.practice[k]; rerender(scrPractice, root); }; });
  root.querySelector('#shg').onclick = function () { shareGhostBox(tid, lane, nm); };
  root.querySelector('#ldg').onclick = function () { importGhostBox(function () { rerender(scrPractice, root); }); };
  root.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { SCREENS.practice.nm = b.getAttribute('data-m') === '1'; rerender(scrPractice, root); }; });
  root.querySelector('#go').onclick = function () { audioInit(); startSession('practice', { tid: tid, lane: lane, noMag: nm, rain: SCREENS.practice.rain, night: SCREENS.practice.night }); };
};

SCREENS.settings = function scrSettings(root) {
  function opt(key, vals) { return '<div class="chips">' + vals.map(function (v) { return '<button class="chip' + (S[key] == v[0] ? ' on' : '') + '" data-k="' + key + '" data-v="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>'; }
  root.innerHTML = topbar('Ajustes', 'home') +
    '<div class="card col"><div class="cn">Respuesta del gatillo</div><div class="meta">Progresiva da más control a poca tensión; agresiva entrega potencia antes.</div>' + opt('trig', [['lin', 'Lineal'], ['prog', 'Progresiva'], ['agr', 'Agresiva']]) + '</div>' +
    '<div class="card col"><div class="cn">Cámara</div><div class="meta">También se cambia en carrera con el botón 🎥.</div>' + opt('cam', [['follow', 'Seguimiento'], ['tv', 'TV a pie de pista'], ['pano', 'Panorámica']]) + '</div>' +
    '<div class="card col"><div class="cn">Ayudas</div><div class="meta">1: aviso «FRENA». 2: además, línea ideal pintada en la pista (verde acelera, roja frena). 3: además, frenada automática.</div>' + opt('assist', [[0, 'Ninguna'], [1, 'Aviso'], [2, 'Línea ideal'], [3, 'Total']]) + '</div>' +
    '<div class="card col"><div class="cn">Calibrar gatillo</div><div class="meta">Recorrido muerto al principio y punto de máxima potencia. Útil con dedos grandes o tablet.</div>' +
    '<div class="rng"><span>Inicio ' + Math.round(S.trigMin * 100) + ' %</span><input type="range" min="0" max="0.3" step="0.01" id="tmin" value="' + S.trigMin + '"></div><div class="rng"><span>Máximo ' + Math.round(S.trigMax * 100) + ' %</span><input type="range" min="0.6" max="1" step="0.01" id="tmax" value="' + S.trigMax + '"></div></div>' +
    '<div class="card"><div class="grow"><div class="cn">Efecto maqueta</div><div class="meta">Desenfoca arriba y abajo como una foto de una maqueta. Desactívalo si el móvil va justo.</div></div><button class="btn small" data-tg="tilt">' + (S.tilt !== false ? 'Sí' : 'No') + '</button></div>' +
    '<div class="card"><div class="grow"><div class="cn">Salida pro</div><div class="meta">El semáforo acaba en verde. Si aprietas el gatillo en rojo, salida en falso: +3 s en carrera.</div></div><button class="btn small" data-tg="proStart">' + (S.proStart ? 'Sí' : 'No') + '</button></div>' +
    '<div class="card col"><div class="cn">Mandos en carrera</div><div class="meta">Vertical: gatillo en la esquina inferior (derecha, o izquierda en modo zurdo) y BOXES en la otra mano. Horizontal: la barra clásica.</div>' + opt('ctl', [['vert', 'Vertical'], ['horiz', 'Horizontal']]) + '</div>' +
    (webglOK() ? '<div class="card col"><div class="cn">Calidad gráfica</div><div class="meta">Bajo: menos resolución, texturas a la mitad y menos decorado. Alto: todo el detalle.</div>' + opt('gfxQ', [['low', 'Bajo'], ['med', 'Medio'], ['high', 'Alto']]) + '</div>' : '') +
    '<div class="card"><div class="grow"><div class="cn">Contador de FPS</div><div class="meta">Fotogramas por segundo en una esquina durante la carrera.</div></div><button class="btn small" data-tg="fps">' + (S.fps ? 'Sí' : 'No') + '</button></div>' +
    '<div class="card col"><div class="cn">Repetición del final</div><div class="meta">Siempre se puede saltar con «Saltar».</div>' + opt('replayMode', [['always', 'Siempre'], ['close', 'Solo finales ajustados'], ['never', 'Nunca']]) + '</div>' +
    '<div class="card"><div class="grow"><div class="cn">Modo zurdo</div><div class="meta">Gatillo de derecha a izquierda y botón de cambio a la izquierda.</div></div><button class="btn small" data-tg="lefty">' + (S.lefty ? 'Sí' : 'No') + '</button></div>' +
    '<div class="card"><div class="grow"><div class="cn">Sonido</div></div><button class="btn small" data-tg="sound">' + (S.sound ? 'Sí' : 'No') + '</button></div>' +
    '<div class="card"><div class="grow"><div class="cn">Vibración</div></div><button class="btn small" data-tg="vibe">' + (S.vibe ? 'Sí' : 'No') + '</button></div>' +
    '<div class="card"><div class="grow"><div class="cn">Tutorial</div><div class="meta">Vuelve a hacerlo cuando quieras.</div></div><button class="btn small ghost" id="tut">Empezar</button></div>' +
    (typeof NATIVE !== 'undefined' && NATIVE ? '<div class="card"><div class="grow"><div class="cn">💾 Copia de seguridad</div><div class="meta">Exporta o importa tu partida a un archivo.</div></div><button class="btn small" id="bkp">Abrir</button></div>' : '') +
    '<div class="card"><div class="grow"><div class="cn">Borrar partida</div><div class="meta">Empieza de cero.</div></div><button class="btn small danger" id="rst">Borrar</button></div>';
  bindNav(root);
  root.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-k'), v = b.getAttribute('data-v'); S[k] = k === 'assist' ? +v : v; save(); rerender(scrSettings, root); }; });
  var bk = root.querySelector('#bkp'); if (bk) bk.onclick = function () { NATIVE.openBackup(); };
  root.querySelector('#tmin').onchange = function (e) { S.trigMin = +e.target.value; save(); rerender(scrSettings, root); };
  root.querySelector('#tmax').onchange = function (e) { S.trigMax = +e.target.value; save(); rerender(scrSettings, root); };
  root.querySelectorAll('[data-tg]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-tg'); S[k] = k === 'tilt' ? S.tilt === false : !S[k]; save(); if (k === 'sound' && S.sound) audioInit(); if (k === 'sound' && !S.sound) audioSilence(); document.body.classList.toggle('lefty', !!S.lefty); rerender(scrSettings, root); }; });
  root.querySelector('#tut').onclick = function () { audioInit(); startTutorial(); };
  root.querySelector('#rst').onclick = function () { confirmBox('¿Seguro? Se perderá todo.', function () { S = newState(); S.tutorialAsked = true; save(); show('home'); }); };
};



// ---------- creador de circuitos (pieza a pieza, como un Scalextric de verdad) ----------
var PIECES = [
  { id: 'st', label: 'Recta', icon: '▮', segs: function () { return [['S', ST]]; } },
  { id: 'hs', label: '½ recta', icon: '▯', segs: function () { return [['S', HS]]; } },
  { id: 'qs', label: '¼ recta', icon: '▫', segs: function () { return [['S', QS]]; } },
  { id: 'r1', label: 'R1 45°', icon: '⤺', curve: [45, R1] },
  { id: 'r1h', label: 'Horquilla R1 180°', icon: '↺', curve: [180, R1] },
  { id: 'r2', label: 'R2 45°', icon: '⤺', curve: [45, R2] },
  { id: 'r2b', label: 'R2 90°', icon: '⤺', curve: [90, R2] },
  { id: 'r3', label: 'R3 45°', icon: '⤺', curve: [45, R3] },
  { id: 'r4', label: 'R4 22,5°', icon: '⤺', curve: [22.5, R4] },
  { id: 'merge', label: 'Embudo', icon: '⋈', special: true, segs: function () { return [['S', 2 * ST, { merge: true }]]; } },
  { id: 'bridge', label: 'Puente', icon: '⌒', special: true, segs: function () { return [['S', 3 * ST, { bridge: true }]]; } },
  { id: 'hump', label: 'Salto', icon: '⩘', special: true, segs: function () { return [['S', ST, { hump: true }]]; } },
  { id: 'chic', label: 'Chicane', icon: '〰', special: true, segs: function (d) { return [['T', -30 * d, R2], ['T', 60 * d, R2], ['T', -30 * d, R2]]; } },
  { id: 'chg', label: 'Cambio de carril', icon: '⇄', special: true, digital: true, segs: function () { return [['S', ST, { changer: true }]]; } },
  { id: 'skid', label: 'Chicane deslizante', icon: '≋', special: true, segs: function (d) { return [['T', -30 * d, R2, { skid: true }], ['T', 60 * d, R2, { skid: true }], ['T', -30 * d, R2, { skid: true }]]; } }
];
var BT = null; // circuito en edición
function btSegs() { var out = []; BT.groups.forEach(function (gp) { gp.forEach(function (sg) { out.push(sg); }); }); return out; }
// recorre las piezas sin cerrar el circuito
function tracePath(segs) {
  var x = 0, y = 0, h = 0, pts = [[0, 0, 0, '']], turn = 0;
  segs.forEach(function (s) {
    var len, k, o;
    if (s[0] === 'S') { len = s[1]; k = 0; o = s[2] || {}; } else { len = Math.abs(s[1]) * Math.PI / 180 * s[2]; k = (s[1] > 0 ? 1 : -1) / s[2]; o = s[3] || {}; turn += s[1]; }
    var f = o.changer ? 'changer' : o.bridge ? 'bridge' : o.merge ? 'merge' : o.hump ? 'hump' : o.slip ? 'slip' : o.skid ? 'skid' : o.bank ? 'bank' : '';
    var n = Math.max(2, Math.round(len / 0.03)), st = len / n;
    for (var i = 0; i < n; i++) {
      if (k === 0) { x += st * Math.cos(h); y += st * Math.sin(h); }
      else { var h2 = h + st * k; x += (Math.sin(h2) - Math.sin(h)) / k; y += -(Math.cos(h2) - Math.cos(h)) / k; h = h2; }
      pts.push([x, y, h, f]);
    }
  });
  return { pts: pts, x: x, y: y, h: h, turn: turn };
}
function headingClosed(turn) { var m = ((turn % 360) + 360) % 360; return m < 0.5 || m > 359.5; }
// Cierre automático: alarga dos rectas normales en direcciones distintas
function autoClose() {
  var segs = btSegs(), tp = tracePath(segs);
  if (!headingClosed(tp.turn)) return 'El giro total tiene que ser 360° (o 0° si haces un ocho). Ahora llevas ' + Math.round(tp.turn) + '°.';
  if (Math.hypot(tp.x, tp.y) < 0.01) return null;
  // direcciones de cada recta normal
  var refs = [], h = 0;
  BT.groups.forEach(function (gp, gi) { gp.forEach(function (sg, si) {
    if (sg[0] === 'S' && !sg[2]) refs.push({ g: gi, s: si, dx: Math.cos(h), dy: Math.sin(h), len: sg[1] });
    if (sg[0] === 'T') h += sg[1] * Math.PI / 180;
  }); });
  var best = null;
  for (var i = 0; i < refs.length; i++) for (var j = i + 1; j < refs.length; j++) {
    var A = refs[i], B = refs[j], d = A.dx * B.dy - A.dy * B.dx;
    if (Math.abs(d) < 0.3) continue;
    var a = (-tp.x * B.dy + tp.y * B.dx) / d, b = (-A.dx * tp.y + A.dy * tp.x) / d;
    if (A.len + a < 0.1 || B.len + b < 0.1) continue;
    var cost = Math.abs(a) + Math.abs(b);
    if (!best || cost < best.cost) best = { A: A, B: B, a: a, b: b, cost: cost };
  }
  if (!best) {
    var hasPair = false;
    for (var i2 = 0; i2 < refs.length; i2++) for (var j2 = i2 + 1; j2 < refs.length; j2++) if (Math.abs(refs[i2].dx * refs[j2].dy - refs[i2].dy * refs[j2].dx) > 0.3) hasPair = true;
    return hasPair ? 'El final queda demasiado lejos de la salida (' + Math.hypot(tp.x, tp.y).toFixed(1) + ' m) para cerrarlo alargando o acortando rectas. Cambia alguna curva para que vuelva hacia la salida.'
      : 'No puedo cerrarlo: añade rectas normales en dos direcciones distintas (por ejemplo, una horizontal y una vertical).';
  }
  BT.groups[best.A.g][best.A.s] = ['S', best.A.len + best.a];
  BT.groups[best.B.g][best.B.s] = ['S', best.B.len + best.b];
  return null;
}
// Comprueba que no haya tramos montados unos encima de otros (salvo puentes)
function overlapCheck(tr) {
  for (var i = 0; i < tr.n; i += 5) for (var j = i + 50; j < tr.n; j += 5) {
    if (tr.n - (j - i) < 50) continue;
    var d = Math.hypot(tr.cx[i] - tr.cx[j], tr.cy[i] - tr.cy[j]);
    if (d > 2 * tr.half - 0.01) continue;
    if (Math.abs(tr.cz[i] - tr.cz[j]) > 0.08) continue; // pasa por encima en un puente
    var da = Math.abs(((tr.ch[i] - tr.ch[j]) % Math.PI + Math.PI) % Math.PI);
    if (da < 0.9 || da > Math.PI - 0.9) return 'Hay tramos montados unos encima de otros. Sepáralos o usa un puente.';
  }
  return null;
}
function drawBuilder(cvs) {
  var dpr = Math.min(2, window.devicePixelRatio || 1), W = cvs.clientWidth, H = cvs.clientHeight;
  cvs.width = W * dpr; cvs.height = H * dpr;
  var g2 = cvs.getContext('2d'); g2.scale(dpr, dpr);
  var tp = tracePath(btSegs()), xs = tp.pts.map(function (p) { return p[0]; }).concat([0]), ys = tp.pts.map(function (p) { return p[1]; }).concat([0]);
  var mnx = Math.min.apply(null, xs) - 0.5, mxx = Math.max.apply(null, xs) + 0.5, mny = Math.min.apply(null, ys) - 0.5, mxy = Math.max.apply(null, ys) + 0.5;
  var sc = Math.min(W / (mxx - mnx), H / (mxy - mny), 90);
  var ox = W / 2 - (mnx + mxx) / 2 * sc, oy = H / 2 + (mny + mxy) / 2 * sc;
  var P = function (x, y) { return [ox + x * sc, oy - y * sc]; };
  g2.fillStyle = '#2f6b34'; g2.fillRect(0, 0, W, H);
  g2.strokeStyle = 'rgba(255,255,255,0.06)'; g2.lineWidth = 1;
  for (var gx = Math.floor(mnx); gx < mxx; gx += 0.5) { var a = P(gx, 0); g2.beginPath(); g2.moveTo(a[0], 0); g2.lineTo(a[0], H); g2.stroke(); }
  for (var gy = Math.floor(mny); gy < mxy; gy += 0.5) { var b = P(0, gy); g2.beginPath(); g2.moveTo(0, b[1]); g2.lineTo(W, b[1]); g2.stroke(); }
  function path(w, col, filt) {
    g2.lineWidth = w; g2.strokeStyle = col; g2.lineJoin = 'round'; g2.lineCap = 'butt';
    for (var i = 1; i < tp.pts.length; i++) {
      if (filt && tp.pts[i][3] !== filt) continue;
      var a = P(tp.pts[i - 1][0], tp.pts[i - 1][1]), b = P(tp.pts[i][0], tp.pts[i][1]);
      g2.beginPath(); g2.moveTo(a[0], a[1]); g2.lineTo(b[0], b[1]); g2.stroke();
    }
  }
  var HW = BT.digital ? DIG_HALF : TRACK_HALF_STD;
  path((HW + 0.035) * 2 * sc, '#9aa1aa');
  path(HW * 2 * sc, '#3a3d44');
  var FC = { changer: '#00e5ff', bridge: '#5c9ded', merge: '#ffd54a', hump: '#ff7043', slip: '#e3f2fd', skid: '#ffcc80', bank: '#90caf9' };
  for (var f in FC) path(HW * 1.2 * sc, FC[f], f);
  // ranuras y trencillas de cada carril, como en una pista de verdad
  var OFS = BT.digital ? DIG_OFFS : LANE_OFFS;
  OFS.forEach(function (o) {
    g2.beginPath();
    for (var i = 0; i < tp.pts.length; i++) { var q = tp.pts[i], a = P(q[0] - Math.sin(q[2]) * o, q[1] + Math.cos(q[2]) * o); if (i) g2.lineTo(a[0], a[1]); else g2.moveTo(a[0], a[1]); }
    g2.strokeStyle = '#c3c8ce'; g2.lineWidth = Math.max(1, 0.012 * sc); g2.stroke(); g2.strokeStyle = '#15171b'; g2.lineWidth = Math.max(0.6, 0.005 * sc); g2.stroke();
  });
  // juntas entre piezas
  var acc = [];
  BT.groups.forEach(function (gp) { gp.forEach(function (sg) { acc.push(sg); }); var e2 = tracePath(acc), nx = -Math.sin(e2.h) * HW, ny = Math.cos(e2.h) * HW, j1 = P(e2.x + nx, e2.y + ny), j2 = P(e2.x - nx, e2.y - ny);
    g2.strokeStyle = 'rgba(255,255,255,0.35)'; g2.lineWidth = 1; g2.beginPath(); g2.moveTo(j1[0], j1[1]); g2.lineTo(j2[0], j2[1]); g2.stroke(); });
  // salida
  var s0 = P(0, 0); g2.fillStyle = '#fff'; g2.fillRect(s0[0] - 2, s0[1] - HW * sc, 4, HW * 2 * sc);
  // final + hueco
  var e = P(tp.x, tp.y), gap = Math.hypot(tp.x, tp.y);
  if (gap > 0.01) { g2.setLineDash([5, 4]); g2.strokeStyle = '#ff5252'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(e[0], e[1]); g2.lineTo(s0[0], s0[1]); g2.stroke(); g2.setLineDash([]); }
  g2.save(); g2.translate(e[0], e[1]); g2.rotate(-tp.h); g2.fillStyle = '#ffd54a';
  g2.beginPath(); g2.moveTo(12, 0); g2.lineTo(-6, -8); g2.lineTo(-6, 8); g2.closePath(); g2.fill(); g2.restore();
  return { tp: tp, gap: gap };
}
SCREENS.builder = function scrBuilder(root) {
  if (!BT) BT = { name: 'Mi circuito ' + (S.userTracks.length + 1), groups: [[['S', ST]], [['S', ST]]], dir: 1, bank: false, slip: false, digital: false };
  var typeChips = '<div class="chips"><button class="chip' + (BT.digital ? '' : ' on') + '" data-dg="0">Analógico · 4 carriles</button><button class="chip' + (BT.digital ? ' on' : '') + '" data-dg="1">🔀 Digital · 2 carriles</button></div>' +
    (BT.digital ? '<div class="meta tiny">Pista digital: hasta 8 coches y entre 2 y 8 cambios de carril (pieza ⇄).</div>' : '');
  var mods = '<div class="chips"><button class="chip' + (BT.dir > 0 ? ' on' : '') + '" data-dir="1">↶ Izquierda</button><button class="chip' + (BT.dir < 0 ? ' on' : '') + '" data-dir="-1">↷ Derecha</button>' +
    '<button class="chip' + (BT.bank ? ' on' : '') + '" data-mod="bank">Peraltada</button><button class="chip' + (BT.slip ? ' on' : '') + '" data-mod="slip">❄ Nieve</button>' + (BT.digital ? '<button class="chip' + (BT.chg ? ' on' : '') + '" data-mod="chg">⇄ Cambio en curva</button>' : '') + '</div>';
  root.innerHTML = '<div class="top"><button class="back" data-go="home">‹</button><div class="ttl">Creador de circuitos</div><div class="money">' + fmt(S.money) + '</div></div>' +
    typeChips + '<canvas id="bcv" style="width:100%;height:300px;border-radius:12px;display:block;margin-top:8px"></canvas>' +
    '<div class="meta" id="binfo"></div>' +
    '<div class="row"><button class="btn ghost small" id="undo">↩ Deshacer</button><button class="btn ghost small" id="clr">Borrar todo</button><button class="btn small" id="close">🔗 Cerrar circuito</button></div>' +
    '<h3>Curvas</h3>' + mods + '<div class="pgrid" id="pc"></div><h3>Rectas y piezas especiales</h3><div class="pgrid" id="ps"></div>' +
    '<div class="card col"><div class="cn">Nombre</div><input id="nm" maxlength="28" value="' + esc(BT.name) + '"></div>' +
    '<div class="row"><button class="btn" id="save">💾 Guardar circuito</button></div><div id="bmsg" class="hint"></div>' +
    '<h3>Mis circuitos</h3><div id="mine"></div>' +
    '<h3>🌍 Circuitos de la comunidad</h3><div class="chips"><button class="chip' + (BCOM.sort === 'top' ? ' on' : '') + '" data-cs="top">Más jugados</button><button class="chip' + (BCOM.sort === 'new' ? ' on' : '') + '" data-cs="new">Nuevos</button></div>' +
    '<div class="row"><input id="cq" placeholder="Nombre o código (p. ej. K7QX2D)" value="' + esc(BCOM.q || '') + '" style="flex:1"><button class="btn small" id="cgo">Buscar</button></div><div id="com"><p class="hint">Cargando…</p></div>';
  bindNav(root);
  var cvs = root.querySelector('#bcv');
  function refresh() {
    var r = drawBuilder(cvs);
    root.querySelector('#binfo').innerHTML = 'Piezas: <b>' + BT.groups.length + '</b> · Giro total <b>' + Math.round(r.tp.turn) + '°</b> · ' + (r.gap < 0.01 && headingClosed(r.tp.turn) ? '<b style="color:#3ee07a">Circuito cerrado ✓</b>' : 'Hueco hasta la salida: <b>' + r.gap.toFixed(2) + ' m</b>');
  }
  function msg(t, ok) { var m = root.querySelector('#bmsg'); m.innerHTML = t; m.style.color = ok ? '#3ee07a' : '#ffcf70'; }
  var pc = root.querySelector('#pc'), ps = root.querySelector('#ps');
  PIECES.forEach(function (pz) {
    if (pz.digital && !BT.digital) return;
    if (BT.digital && pz.id === 'merge') return;
    var b = el('<button class="piece' + (pz.special ? ' sp' : '') + (pz.digital ? ' dg' : '') + '"><span>' + pz.icon + '</span>' + pz.label + '</button>');
    b.onclick = function () {
      var segs;
      if (pz.curve) { var o = {}; if (BT.bank) o.bank = true; if (BT.slip) o.slip = true; if (BT.chg && BT.digital) o.changer = true; segs = [['T', pz.curve[0] * BT.dir, pz.curve[1], o]]; }
      else segs = pz.segs(BT.dir);
      BT.groups.push(segs); refresh(); msg('');
    };
    (pz.curve ? pc : ps).appendChild(b);
  });
  root.querySelectorAll('[data-dir]').forEach(function (b) { b.onclick = function () { BT.dir = +b.getAttribute('data-dir'); BT.name = root.querySelector('#nm').value; rerender(scrBuilder, root); }; });
  root.querySelectorAll('[data-mod]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-mod'); BT[k] = !BT[k]; BT.name = root.querySelector('#nm').value; rerender(scrBuilder, root); }; });
  root.querySelectorAll('[data-dg]').forEach(function (b) { b.onclick = function () {
    BT.digital = b.getAttribute('data-dg') === '1'; BT.name = root.querySelector('#nm').value;
    BT.groups = BT.groups.map(function (gp) { return gp.map(function (sg) { if (!BT.digital && sg[0] === 'S' && sg[2] && sg[2].changer) return ['S', sg[1]]; if (BT.digital && sg[0] === 'S' && sg[2] && sg[2].merge) return ['S', sg[1]]; return sg; }); });
    rerender(scrBuilder, root); }; });
  root.querySelector('#undo').onclick = function () { if (BT.groups.length > 1) BT.groups.pop(); refresh(); };
  root.querySelector('#clr').onclick = function () { BT.groups = [[['S', ST]]]; refresh(); };
  root.querySelector('#close').onclick = function () { var e = autoClose(); refresh(); if (e) msg(e); else msg('¡Cerrado! He ajustado la longitud de dos rectas.', true); };
  root.querySelector('#nm').oninput = function (e) { BT.name = e.target.value; };
  root.querySelector('#save').onclick = function () {
    var e = autoClose(); refresh();
    if (e) { msg(e); return; }
    var def = { id: 'ut_' + Date.now(), name: (BT.name || 'Mi circuito').slice(0, 28), segs: JSON.parse(JSON.stringify(btSegs())), user: true };
    if (BT.digital) {
      def.digital = true;
      var nch = def.segs.filter(function (sg) { var o2 = sg[0] === 'S' ? sg[2] : sg[3]; return o2 && o2.changer; }).length;
      if (nch < 2 || nch > 8) { msg('Una pista digital necesita entre 2 y 8 cambios de carril (ahora tiene ' + nch + ').'); return; }
    }
    var tr;
    try { tr = buildTrack(def); } catch (x) { msg('Hay una recta demasiado corta o larga. Ajusta las piezas.'); return; }
    if (tr.len < 4) { msg('Es demasiado corto: necesita al menos 4 m de cuerda.'); return; }
    if (tr.len > 30) { msg('Es demasiado largo: máximo 30 m.'); return; }
    var ov = overlapCheck(tr); if (ov) { msg(ov); return; }
    S.userTracks.push(def); TRACKS.push(def); save(); sfx('buy'); checkAch('builder');
    BT = null; toast('Circuito guardado'); rerender(scrBuilder, root);
  };
  var mine = root.querySelector('#mine');
  if (!S.userTracks.length) mine.innerHTML = '<p class="hint">Aún no has guardado ninguno. Pon piezas, pulsa «Cerrar circuito» y guárdalo.</p>';
  S.userTracks.forEach(function (t, ti) {
    var tr = getTrack(t.id);
    var d = el('<div class="card"><div class="grow"><div class="cn">' + (t.digital ? '<span class="badge cupdig">DIGITAL</span> ' : '') + esc(t.name) + '</div><div class="meta">Cuerda ' + tr.len.toFixed(1) + ' m' + (t.digital ? ' · ' + tr.changers.length + ' cambios' : '') + (S.records[t.id] ? ' · Récord ' + fmtT(S.records[t.id]) : '') + '</div>' +
      (t.shared ? '<div class="meta tiny">🌍 Código <b>' + esc(t.shared) + '</b>' + (t.author ? ' · de ' + esc(t.author) : '') + '</div>' : '') +
      '<div class="row"><button class="btn small" data-a="try">Probar</button><button class="btn small ghost" data-a="edit">Editar copia</button>' + (t.shared ? '' : '<button class="btn small ghost" data-a="pub">🌍 Publicar</button>') + '<button class="btn small danger" data-a="del">🗑</button></div></div>' + miniMap(tr, 100, 64) + '</div>');
    var pb = d.querySelector('[data-a=pub]'); if (pb) pb.onclick = function () { pb.disabled = true; netTrackPublish(t).then(function (code) { sfx('buy'); infoBox('<b>¡Publicado!</b><br>Código del circuito: <b style="font-size:22px">' + code + '</b><br>Cualquiera puede buscarlo en «Circuitos de la comunidad» y correr en él, con su ranking y sus sombras.', 'Genial'); rerender(scrBuilder, root); }, function (e) { pb.disabled = false; toast(e.message || 'Sin conexión'); }); };
    d.querySelector('[data-a=try]').onclick = function () { if (S.active == null) { toast('Necesitas un coche'); return; } SCREENS.practice.tid = t.id; show('practice'); };
    d.querySelector('[data-a=edit]').onclick = function () { BT = { name: t.name + ' (2)', groups: t.segs.map(function (sg) { return [sg.slice()]; }), dir: 1, bank: false, slip: false, digital: !!t.digital }; rerender(scrBuilder, root); root.scrollTop = 0; };
    d.querySelector('[data-a=del]').onclick = function () {
      var used = S.customs.some(function (c) { return c.tracks.indexOf(t.id) >= 0; }) || (S.current && champById(S.current.champ).tracks.indexOf(t.id) >= 0);
      if (used) { toast('Lo usa uno de tus campeonatos'); return; }
      confirmBox('¿Borrar «' + esc(t.name) + '»?', function () { S.userTracks.splice(ti, 1); var k = TRACKS.indexOf(trackDef(t.id)); if (k >= 0) TRACKS.splice(k, 1); delete TRACK_CACHE[t.id]; save(); rerender(scrBuilder, root); });
    };
    mine.appendChild(d);
  });
  // comunidad: lista de circuitos publicados por otros jugadores
  var com = root.querySelector('#com');
  root.querySelectorAll('[data-cs]').forEach(function (b) { b.onclick = function () { BCOM.sort = b.getAttribute('data-cs'); BCOM.q = root.querySelector('#cq').value; rerender(scrBuilder, root); }; });
  root.querySelector('#cgo').onclick = function () { BCOM.q = root.querySelector('#cq').value.trim(); loadCom(); };
  function loadCom() {
    com.innerHTML = '<p class="hint">Cargando…</p>';
    netTrackList(BCOM.sort, BCOM.q).then(function (rows) {
      if (!root.isConnected) return;
      com.innerHTML = rows && rows.length ? '' : '<p class="hint">No hay circuitos' + (BCOM.q ? ' con «' + esc(BCOM.q) + '»' : ' todavía') + '. ¡Publica el tuyo!</p>';
      (rows || []).forEach(function (row) {
        var mineT = trackDef(row.track_id), tr2 = null;
        try { tr2 = buildTrack({ id: 'prev_' + row.code, segs: row.def.segs, digital: !!row.def.digital }); } catch (e) { return; }
        var d = el('<div class="card"><div class="grow"><div class="cn">' + (row.def.digital ? '<span class="badge cupdig">DIGITAL</span> ' : '') + esc(row.name) + '</div><div class="meta">de ' + esc(row.author) + ' · ' + (row.len ? row.len.toFixed(1) + ' m' : '') + ' · ▶ ' + row.plays + ' · código <b>' + esc(row.code) + '</b></div>' +
          '<div class="row"><button class="btn small" data-a="get">' + (mineT ? 'Correr' : '⬇ Descargar y correr') + '</button><button class="btn small ghost" data-a="rep">⚑ Denunciar</button></div></div>' + miniMap(tr2, 100, 64) + '</div>');
        d.querySelector('[data-a=rep]').onclick = function () { confirmBox('¿Denunciar «' + esc(row.name) + '» por contenido inapropiado? Con 3 denuncias deja de mostrarse.', function () { netReport('track', row.code).then(function () { toast('Denuncia enviada'); d.remove(); }, function (e) { toast(e.message || 'Sin conexión'); }); }, 'Denunciar'); };
        d.querySelector('[data-a=get]').onclick = function () {
          var go = function (def) { if (S.active == null) { toast('Necesitas un coche'); rerender(scrBuilder, root); return; } SCREENS.practice.tid = def.id; show('practice'); };
          if (mineT) { go(mineT); return; }
          try { var def = netTrackImport(row); netRpc('sr_track_get', { p_code: row.code }).catch(function () { }); toast('Guardado en «Mis circuitos»'); go(def); } catch (e) { toast(e.message); }
        };
        com.appendChild(d);
      });
    }, function () { if (root.isConnected) com.innerHTML = '<p class="hint">Sin conexión: no se pueden cargar los circuitos de la comunidad.</p>'; });
  }
  loadCom();
  refresh();
};
var BCOM = { sort: 'top', q: '' };

// ---------- creador de campeonatos a medida ----------
var DIFFS = {
  facil: { label: 'Fácil', lvl: 0.2, skill: 0.9, f: 0.35 }, normal: { label: 'Normal', lvl: 0.5, skill: 0.94, f: 0.7 },
  dificil: { label: 'Difícil', lvl: 0.75, skill: 0.965, f: 1.05 }, leyenda: { label: 'Leyenda', lvl: 0.95, skill: 0.98, f: 1.45 }
};
var LAP_EST = {};
// Circuito a la medida de la clase: si la vuelta típica se aleja del objetivo, usa el trazado ampliado o reducido
var CLASS_LAP = { DRAG: 19, KART: 14.5, CLA: 14.5, TUR: 15.5, CAM: 15.5, RAL: 16.5, RAID: 16.5, GT: 20, PRO: 23, F: 30 }; // v6.17: Fórmula ~30 s por vuelta
var AUTO_TRACK = {};
function autoTrack(tid, cls, nm) {
  tid = String(tid).split('@')[0];
  var key = tid + '|' + cls + '|' + (nm ? 1 : 0); if (AUTO_TRACK[key]) return AUTO_TRACK[key];
  var T = CLASS_LAP[cls] || 15, pool = CARS.filter(function (k) { return k.cls === cls; }).sort(function (a, b) { return a.cv / a.kg - b.cv / b.kg; });
  var car = pool[Math.floor(pool.length / 2)], rnd = function () { return 0.5; };
  var lt = function (id) { try { var tr = getTrack(id); return simLapTime(car, rivalUpgrades(car, 0.5), tr, Math.min(1, tr.nMain - 1), 0.95, 2, rnd, null, nm); } catch (e) { return null; } };
  var t0 = lt(tid), out = tid;
  if (t0 != null && Math.abs(t0 - T) > 0.9) {
    var lo = 0.4, hi = 6.5, k = 1;
    for (var i = 0; i < 10; i++) { k = (lo + hi) / 2; var t = lt(tid + '@' + k.toFixed(3)); if (t == null || t > T) hi = k; else lo = k; }
    k = Math.round(k * 100) / 100; if (lt(tid + '@' + k.toFixed(2)) != null) out = tid + '@' + k.toFixed(2);
  }
  return (AUTO_TRACK[key] = out);
}
function lapRange(cat, tid, nm) {
  var key = cat + '|' + tid + '|' + (nm ? 1 : 0);
  if (LAP_EST[key]) return LAP_EST[key];
  var pool = cat.indexOf('m:') === 0 ? [CARS[+cat.slice(2)]] : CARS.filter(function (k) { return k.cls === cat; });
  var pw = function (k) { return k.cv / k.kg; };
  var fast = pool.slice().sort(function (a, b) { return pw(b) - pw(a); })[0], slow = pool.slice().sort(function (a, b) { return pw(a) - pw(b); })[0];
  var tr = getTrack(tid), rnd = function () { return 0.5; };
  var r = [simLapTime(fast, rivalUpgrades(fast, 1), tr, 0, 0.99, 2, rnd, null, nm), simLapTime(slow, {}, tr, tr.nMain - 1, 0.9, 2, rnd, null, nm)];
  LAP_EST[key] = r; return r;
}
// Valoración automática del reparto económico
function valueChamp(cf) {
  if (cf.friendly) return { prize: 0, bonus: 0, fee: 0 };
  var cls = cf.cat.indexOf('m:') === 0 ? CARS[+cf.cat.slice(2)].cls : cf.cat;
  var d = DIFFS[cf.diff];
  var lengthF = Math.max(0.6, Math.min(2, 0.55 + 0.45 * cf.laps / 8));
  var prize = CLASSES[cls].price * 0.45 * d.f * lengthF * (cf.noMag ? 1.3 : 1) * (cf.fuel ? 1.1 : 1) * (cf.digital ? 1.15 : 1) * (cf.cat.indexOf('m:') === 0 ? 0.9 : 1);
  prize = Math.round(prize / 10) * 10;
  var races = cf.tracks.length;
  return { prize: prize, bonus: Math.round(prize * races * 0.75 / 10) * 10, fee: Math.round(prize * 0.35 * races / 4 / 10) * 10 };
}
var CF = null;
SCREENS.custom = function scrCustom(root) {
  if (!CF) CF = { name: 'Mi campeonato ' + (S.customs.length + 1), cat: S.active != null ? CARS[S.active].cls : 'CLA', tracks: [], laps: 6, diff: 'normal', noMag: false, fuel: false, friendly: false, digital: false, weather: 'mix', light: 'mix' };
  var v = valueChamp(CF);
  var catOpts = CLASS_ORDER.map(function (c) { return '<option value="' + c + '"' + (CF.cat === c ? ' selected' : '') + '>Clase ' + CLASSES[c].name + '</option>'; }).join('') +
    CLASS_ORDER.map(function (c) { return '<optgroup label="Monomarca · ' + CLASSES[c].name + '">' + CARS.filter(function (k) { return k.cls === c; }).map(function (k) { return '<option value="m:' + k.id + '"' + (CF.cat === 'm:' + k.id ? ' selected' : '') + '>' + esc(k.name) + '</option>'; }).join('') + '</optgroup>'; }).join('');
  var chips = function (key, vals) { return '<div class="chips">' + vals.map(function (x) { return '<button class="chip' + (CF[key] === x[0] ? ' on' : '') + '" data-k="' + key + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; };
  root.innerHTML = '<div class="top"><button class="back" id="cb">‹</button><div class="ttl">Crear campeonato</div><div class="money">' + fmt(S.money) + '</div></div>' +
    '<div class="card col"><div class="cn">Nombre</div><input id="nm" maxlength="32" value="' + esc(CF.name) + '"></div>' +
    '<div class="card col"><div class="cn">Categoría</div><select id="cat">' + catOpts + '</select></div>' +
    '<div class="card col"><div class="cn">Sistema</div>' + chips('digital', [[false, 'Analógico · 4 coches'], [true, '🔀 Digital · 8 coches']]) + '</div>' +
    '<div class="card col"><div class="cn">Circuitos <small>(' + CF.tracks.length + ' carreras, en el orden en que los marques)</small></div><div class="chips" id="trk"></div><div class="meta tiny">Se desactivan los circuitos donde esta categoría daría vueltas de menos de 6 s o más de 20 s.</div></div>' +
    '<div class="card col"><div class="cn">Vueltas por carrera <b id="lv">' + CF.laps + '</b></div><div class="rng"><span>3</span><input type="range" min="3" max="20" step="1" id="laps" value="' + CF.laps + '"><span>20</span></div></div>' +
    '<div class="card col"><div class="cn">Rivales</div>' + chips('diff', Object.keys(DIFFS).map(function (k) { return [k, DIFFS[k].label]; })) + '</div>' +
    '<div class="card col"><div class="cn">Imán</div>' + chips('noMag', [[false, '🧲 Con imán'], [true, 'Sin imán (más difícil)']]) + '</div>' +
    '<div class="card col"><div class="cn">Repostajes</div>' + chips('fuel', [[false, 'No'], [true, '⛽ Sí, obligatorios']]) + (CF.fuel ? '<div class="meta tiny">Depósito para ' + Math.max(2, Math.ceil(CF.laps * 0.58)) + ' vueltas.</div>' : '') + '</div>' +
    '<div class="card col"><div class="cn">Meteo</div>' + chips('weather', [['dry', '☀️ Seco'], ['mix', 'Aleatorio'], ['rain', '🌧 Lluvia']]) + chips('light', [['day', '🌤 Mañana'], ['dusk', '🌇 Tarde'], ['mix', 'Aleatorio'], ['night', '🌙 Noche']]) + '</div>' +
    '<div class="card col"><div class="cn">Economía</div>' + chips('friendly', [[false, '💰 Con premios'], [true, 'Amistoso (sin dinero)']]) + '</div>' +
    '<div class="card col valuation"><div class="cn">Valoración automática</div>' + (CF.friendly ? '<div class="meta">Campeonato amistoso: sin inscripción ni premios.</div>' :
      '<div class="vrow"><span>Inscripción</span><b>' + fmt(v.fee) + '</b></div><div class="vrow"><span>Premio por carrera (1º / 2º / 3º / 4º)</span><b>' + PRIZE_SPLIT.map(function (f) { return fmt(Math.round(v.prize * f / 10) * 10); }).join(' / ') + '</b></div>' +
      '<div class="vrow"><span>Premio de campeón (1º / 2º / 3º)</span><b>' + BONUS_SPLIT.slice(0, 3).map(function (f) { return fmt(Math.round(v.bonus * f / 10) * 10); }).join(' / ') + '</b></div>' +
      '<div class="meta tiny">Calculado según categoría, dificultad de los rivales, vueltas, imán y repostajes. Si ya lo has ganado, repetirlo paga el 45 %.</div>') + '</div>' +
    '<button class="btn big" id="mk">Crear campeonato</button>';
  root.querySelector('#cb').onclick = function () { show('champs'); };
  root.querySelector('#nm').oninput = function (e) { CF.name = e.target.value; };
  root.querySelector('#cat').onchange = function (e) { CF.cat = e.target.value; CF.tracks = []; rerender(scrCustom, root); };
  root.querySelector('#laps').oninput = function (e) { CF.laps = +e.target.value; root.querySelector('#lv').textContent = CF.laps; };
  root.querySelector('#laps').onchange = function () { rerender(scrCustom, root); };
  root.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-k'), val = b.getAttribute('data-v'); CF[k] = val === 'true' ? true : val === 'false' ? false : val; if (k === 'noMag' || k === 'digital') CF.tracks = []; rerender(scrCustom, root); }; });
  var tb = root.querySelector('#trk');
  TRACKS.forEach(function (t) {
    if (!!t.digital !== !!CF.digital) return;
    var rg = t.real ? null : lapRange(CF.cat, t.id, CF.noMag), ok = t.real || (rg[0] >= 6 && rg[1] <= 20), idx = CF.tracks.indexOf(t.id);
    var b = el('<button class="chip' + (idx >= 0 ? ' on' : '') + '"' + (ok ? '' : ' disabled') + '>' + (t.real ? '🌍 ' : '') + (idx >= 0 ? (idx + 1) + '. ' : '') + esc(t.name) + '<small>' + (t.real ? t.km + ' km' : rg[0].toFixed(1) + '–' + rg[1].toFixed(1) + ' s') + '</small></button>');
    b.onclick = function () { if (!ok) return; if (idx >= 0) CF.tracks.splice(idx, 1); else if (CF.tracks.length < 8) CF.tracks.push(t.id); rerender(scrCustom, root); };
    tb.appendChild(b);
  });
  root.querySelector('#mk').onclick = function () {
    if (CF.tracks.length < 2) { toast('Elige al menos 2 circuitos'); return; }
    var d = DIFFS[CF.diff], val = valueChamp(CF);
    var c = { id: 'cu_' + Date.now(), name: (CF.name || 'Mi campeonato').slice(0, 32), tracks: CF.tracks.slice(), laps: CF.laps, lvl: d.lvl, skill: d.skill, diff: CF.diff,
      prize: val.prize, bonus: val.bonus, fee: val.fee, noMag: CF.noMag || undefined, friendly: CF.friendly || undefined, digital: CF.digital || undefined, weather: CF.weather, light: CF.light, custom: true };
    if (CF.fuel) c.tank = Math.max(2, Math.ceil(CF.laps * 0.58));
    if (CF.cat.indexOf('m:') === 0) c.model = +CF.cat.slice(2); else c.cls = CF.cat;
    S.customs.push(c); save(); CF = null; sfx('buy'); toast('Campeonato creado'); show('champs');
  };
};

// ---------- sesiones de pista: carrera, clasificación, entrenamiento, tutorial ----------
var R = null;
var input = { thr: 0, id: null };
// v6.10: mando Bluetooth (MainActivity manda el gatillo analógico). Mientras se usa, la pantalla no pisa el valor.
var PAD = { on: false, t: 0 };
function padThr(v) {
  PAD.on = true; PAD.t = Date.now();
  if (input.id != null) return; // si estás tocando la pantalla, manda el dedo
  input.thr = S.trigTap ? (v > 0.15 ? 1 : 0) : Math.max(0, Math.min(1, v)); if (typeof updateTrigger === 'function' && R) updateTrigger();
  if (R && R.phase === 'lights' && v > 0.05 && !R.padToast) { R.padToast = true; flash('🎮 Mando conectado', false, 'g'); }
}
function padButton(b) { if (b === 'pit' && R && pitAvailable() && !R.player.finished) { R.player.wantPit = !R.player.wantPit; sfx('click'); if (R.player.wantPit) flash('🔧 Entrarás en boxes tras la meta', false, 'y'); } }

function startTutorial() {
  startSession('tutorial', { tid: 'ovalo', lane: 1 });
}

function startSession(mode, opt) {
  PACE.mode = null; PACE.t0 = 0;
  opt = opt || {};
  var cur = S.current, track, laps, entrants = [], c = null, nm = false, tank = 0, pwCap = 0;
  if (mode === 'race' || mode === 'quali') {
    c = champById(cur.champ); track = getTrack(c.tracks[cur.race]); nm = !!c.noMag; tank = mode === 'race' ? (c.tank || 0) : 0;
    var aiq = mode === 'race' && !c.club ? aiPace(cur, c, c.tracks[cur.race]) : cur.rivals.map(function () { return 1; }); pwCap = champPwCap(c); // v6.19
    var o = S.owned[cur.car];
    entrants.push({ name: myName(), car: CARS[cur.car], up: o.up, setup: setupFor(cur.car, track.def.id), wear: o.wear, isPlayer: true, custom: o.custom, lane: mode === 'quali' ? (c.digital ? 0 : 1) : cur.quali.lanes[0], fuel: tank * setupFor(cur.car, track.def.id).fuel });
    if (mode === 'race') cur.rivals.forEach(function (r, i) {
      var tr = TRAITS[r.trait];
      entrants.push({ name: r.name, car: CARS[r.car], up: r.up, q: mode === 'race' ? aiq[i] : 1, skill: Math.min(0.995, r.skill), mistakeMul: tr.mis, trait: r.trait, lane: cur.quali.lanes[i + 1], mate: r.mate, custom: r.mate && S.owned[r.car] ? S.owned[r.car].custom : null });
    });
    laps = mode === 'quali' ? 2 : c.laps;
    var cd = (cur.cond && cur.cond[cur.race]) || {}; opt.rain = cd.rain; opt.wx = cd.wx; opt.twoComp = roundFmt(cur) === 'two'; opt.night = cd.night; opt.dusk = cd.dusk;
  } else if (mode === 'daily') {
    var dc = dailyChallenge(); track = getTrack(dc.tid); opt.rain = dc.rain; opt.night = dc.night; opt.dusk = dc.dusk;
    entrants.push({ name: myName(), car: CARS[dc.car], up: dc.up, isPlayer: true, lane: 1 });
    laps = 3;
  } else if (mode === 'practice') {
    track = getTrack(opt.tid); var o2 = S.owned[S.active]; nm = !!opt.noMag;
    if (opt.event) entrants.push({ name: myName(), car: CARS[opt.event.car], up: {}, setup: setupFor(opt.event.car, opt.tid), isPlayer: true, lane: opt.lane }); // evento semanal: mismo coche de serie; solo cambian los reglajes y el piloto
    else entrants.push({ name: myName(), car: CARS[S.active], up: o2.up, setup: setupFor(S.active, opt.tid), wear: o2.wear, isPlayer: true, custom: o2.custom, lane: opt.lane });
    laps = 9999;
  } else if (mode === 'online') { // carrera en directo: tu coche + los de los demás jugadores (sus posiciones llegan por la red)
    track = getTrack(opt.tid); var o3 = S.owned[S.active], spec = opt.room.cfg && opt.room.cfg.spec != null ? opt.room.cfg.spec : null;
    if (spec != null) entrants.push({ name: myName(), car: CARS[spec], up: {}, setup: setupFor(spec, opt.tid), isPlayer: true, lane: opt.lane }); // sala monomarca
    else entrants.push({ name: myName(), car: CARS[S.active], up: o3.up, setup: setupFor(S.active, opt.tid), wear: o3.wear, isPlayer: true, custom: o3.custom, lane: opt.lane });
    Object.keys(opt.room.players).forEach(function (id) { var pl = opt.room.players[id]; if (id === opt.room.me.id) return; entrants.push({ name: pl.name, car: spec != null ? CARS[spec] : CARS[pl.car] || CARS[0], up: {}, lane: pl.lane == null ? 0 : pl.lane, remote: true, netId: id, skill: 0.9 }); });
    laps = opt.laps || 5;
  } else { // tutorial: Mini de préstamo
    track = getTrack(opt.tid);
    entrants.push({ name: myName(), car: CARS[0], up: {}, isPlayer: true, lane: opt.lane });
    laps = 3;
  }
  var racers = entrants.map(function (e, i) {
    // compuesto: la IA elige según la distancia; en clasificación, el neumático de clasificación si el coche es de alto rendimiento
    if (!e.isPlayer && !e.setup) e.setup = { tyre: aiTyre(mode, c && c.timed ? 0 : laps, e.car.cls) };
    if (e.isPlayer && mode === 'quali' && e.setup && e.setup.qtyre && highPerf(e.car.cls)) e.setup = Object.assign({}, e.setup, { tyre: 'Q' });
    var r = makeRacer({ name: e.name, car: e.car, up: e.up, setup: e.setup, wear: e.wear, lane: e.lane, isPlayer: e.isPlayer, skill: e.skill, mistakeMul: e.mistakeMul, noMag: nm, q: e.q, pwCap: pwCap, tank: tank, fuel: e.fuel, raceLaps: laps, repairable: mode === 'race' && (laps >= 10 || !!(c && c.timed) || !!tank) });
    r.offsLap = 0; r.mate = !!e.mate; r.pen = 0;
    if (r.isPlayer && mode !== 'tutorial' && mode !== 'daily') { applyPilot(r, opt); r.pitF = [1, 1.25, 1.5][S.team.mech || 0]; r.st.grip *= [1, 1.01, 1.02][S.team.eng || 0]; } // piloto y equipo
    if (!r.isPlayer) { r.trait = e.trait; r.profile = aiProfile(track.lanes[r.lane], r.st, r.skill); applyTrait(r, opt); }
    r.idx = 0; r.ent = i; r.trait = e.trait; r.custom = e.custom || null; r.remote = !!e.remote; r.netId = e.netId || null;
    r.color = track.digital ? CAR_COLORS[i % 8] : LANE_COLORS[r.lane];
    if (!r.isPlayer) { r.profiles = track.lanes.map(function (L) { return aiProfile(L, r.st, r.skill); }); r.profile = r.profiles[r.lane]; }
    if (track.digital && mode === 'race' && cur.quali && cur.quali.grid) {
      // parrilla escalonada detrás de la línea de meta
      var slot = cur.quali.order.indexOf(i), row = Math.floor(slot / 2), LL = track.lanes[r.lane];
      r.s = LL.len - 0.14 - row * 0.32 - (slot % 2) * 0.12; r.idx = laneSample(LL, r.s, 0).i; r.lap = -1;
    }
    r.sec = 0; r.secStart = 0; r.secBest = [0, 0, 0]; r.secLast = [0, 0, 0]; r.secCol = ['', '', '']; r.lapCol = ''; r.lastK = 0; r.cpT = 0;
    return r;
  });
  var seed = (Date.now() & 0xffff) + 7;
  var p = racers[0];
  R = { mode: mode, track: track, champ: c, racers: racers, player: p, laps: laps, t: 0, phase: 'lights', lightT: 0, goDelay: 0.4 + Math.random() * 0.8,
    sessSec: [0, 0, 0], sessLap: 0, cpFirst: {}, recordLap: S.records[track.def.id] || 0, smoke: new Smoke(), spray: new Spray(), sparks: new Sparks(), msgT: 0, msg: '', paused: false,
    buf: [], ghostRec: [], ghost: null, tutStep: 0, cutWarned: false, noMag: nm, tank: tank, rain: !!opt.rain, night: !!opt.night, dusk: !opt.night && !!opt.dusk,
    timed: mode === 'race' && c.timed ? c.timed : 0, yellow: 0, sc: 0, flagOut: false, ovt: 0, lastPos: 0, vibT: 0, rainP: [],
    prof: aiProfile(track.lanes[p.lane], p.st, 1.0),
    rnd: function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; } };
  // mejor rival antes de la carrera (para el patrocinador)
  if (mode === 'race') { var bi = 1; for (var i = 2; i < cur.pts.length; i++) if (cur.pts[i] > cur.pts[bi]) bi = i; R.bestRival = bi; }
  if (mode === 'tutorial') { var gk = track.def.id + '_' + p.lane + (nm ? '_nm' : ''); if (S.ghosts[gk]) R.ghost = S.ghosts[gk]; }
  if (opt.event) R.event = opt.event;
  R.aided = !!S.trigTap || (+S.assist || 0) >= 3; // pulsador o frenada automática = carrera con ayudas
  R.aidMul = (+S.assist || 0) >= 3 ? 0.85 : S.trigTap ? 0.95 : 1; // v6.8.2: el pulsador ya no frena solo, castiga menos
  if (mode === 'race') raceEventsInit();
  // instalaciones: el túnel de viento da algo de punta a tus coches
  if (mode !== 'tutorial' && mode !== 'daily' && !opt.event && facLvl('tunnel')) R.racers.forEach(function (r) { if (r.isPlayer) r.st.vmax *= 1 + 0.006 * facLvl('tunnel'); });
  setEngineVoice(p.car.cls, p.up);
  if (mode === 'online') { R.at = opt.at; R.goDelay = 0; }
  if (mode === 'tutorial') { R.phase = 'race'; R.t = 0; }
  if (R.timed) racers.forEach(function (r) { var est = 0, L = track.lanes[r.lane]; for (var q = 0; q < L.n; q++) est += (L.s[q + 1] - L.s[q]) / Math.max(0.2, (r.profile || R.prof)[q]); r.raceLaps = Math.ceil(R.timed / est) + 1; });
  show('race');
  if (mode === 'race' && cur) applyRaceMods(cur);
  if (mode === 'race' && c && c.endur && R.timed) initEndur(c);
  if (!S.trigTap) R.player.brakeMul = mandoBrake(); // v6.10: freno según el mando
  wxInit(opt); // v6.10: lluvia con previsión, neumáticos de agua y regla de dos compuestos
  discInit(opt); // v6.14: tramo de rally o dragster
  R.tyreRule = c && (mode === 'race' || mode === 'quali' || mode === 'practice') ? champTyreRule(c) : ''; // v6.13: surcos o slicks por reglamento
  if (R.tyreRule && !R.endur) setTimeout(function () { if (R && R.tyreRule) flash('🛞 ' + tyreRuleText(R.tyreRule), false, 'y'); }, 900);
  setupRaceCanvas(); bindEndurPanel(); bindTyrePanel();
  if (mode === 'practice') practiceGhost();
  $('btnGhost').style.display = mode === 'practice' ? 'block' : 'none'; $('btnGhost').style.top = ($('hud').offsetHeight + 8) + 'px';
  input.thr = 0; updateTrigger();
  $('hudLights').className = R.phase === 'lights' ? 'lights on' : 'lights'; $('hudLights').querySelectorAll('i').forEach(function (x) { x.className = ''; });
  $('pauseMenu').style.display = 'none'; $('replayBar').style.display = 'none';
  $('hList').style.display = mode === 'race' ? 'block' : 'none';
  $('race').classList.toggle('hudmin', !S.hudFull); R.hudShowT = performance.now() + 5000;
  $('btnQuit').textContent = mode === 'race' ? 'Abandonar carrera' : mode === 'quali' ? 'Abandonar clasificación' : 'Salir';
  $('tut').style.display = mode === 'tutorial' ? 'block' : 'none';
  $('fuelBox').style.display = tank ? 'flex' : 'none';
  if (nm) flash('SIN IMÁN · cuidado en las curvas');
  if (R.rain) flash('🌧 PISTA MOJADA · menos agarre');
  if (mode === 'daily') flash('RETO DEL DÍA · 3 vueltas');
  if (mode === 'tutorial') tutText('Toca la barra de abajo y <b>desliza a la derecha</b> para acelerar. Cuanto más a la derecha, más corriente.');
  if (mode === 'quali') flash('CLASIFICACIÓN · 2 vueltas');
  lastFrame = 0;
  requestAnimationFrame(frame);
}
function tutText(h) { $('tut').innerHTML = h; }

var cv, g, layer, cam, CW, CH, DPR, LDPR, ZOOM = 1, LW, LH, PX = 0, PY = 0, vignette, mmg;
function setupRaceCanvas() {
  cv = $('cv');
  var area = $('race');
  DPR = Math.min(2, window.devicePixelRatio || 1);
  applyCtlLayout();
  CW = area.clientWidth; CH = area.clientHeight - (vertTrig() ? 0 : $('trigger').offsetHeight) - $('hud').offsetHeight;
  cv.style.width = CW + 'px'; cv.style.height = CH + 'px'; cv.style.top = $('hud').offsetHeight + 'px';
  cv.width = Math.round(CW * DPR); cv.height = Math.round(CH * DPR);
  g = cv.getContext('2d');
  TRACK_HALF = R.track.half;
  $('btnLane').style.display = R.track.changers.length ? 'flex' : 'none';
  $('btnPit').style.display = pitAvailable() ? 'flex' : 'none';
  var pitch = S.cam === 'tv' ? 33 : 54;
  var cam0 = makeCamera(R.track, CW, CH, pitch);
  var carPx = cam0.px(R.track.cx[0], R.track.cy[0], 0) * 0.14 * CAR_VIS;
  ZOOM = S.cam === 'pano' ? 1 : Math.max(1, Math.min(S.cam === 'tv' ? 3.2 : 4.0, (S.cam === 'tv' ? 80 : 74) / carPx));
  PX = S.cam === 'pano' ? 0 : Math.round(CW * 0.35); PY = S.cam === 'pano' ? 0 : Math.round(CH * 0.4);
  var iw = CW * ZOOM, ih = CH * ZOOM;
  LW = iw + 2 * PX; LH = ih + 2 * PY;
  var c0 = makeCamera(R.track, iw, ih, pitch);
  cam = { yaw: c0.yaw, scale: c0.scale, p: function (x, y, z) { var q = c0.p(x, y, z); q[0] += PX; q[1] += PY; return q; }, px: c0.px };
  // resolución del escenario limitada para no agotar memoria en móviles modestos
  LDPR = Math.min(DPR, 3000 / Math.max(LW, LH));
  // v5.0: maqueta en 3D (Three.js) si el móvil tiene WebGL; si no, el dibujo 2D de siempre
  R.is3d = false;
  if (use3D()) { try { R.is3d = !!setup3D(R.track, CW, CH, DPR, { night: !!R.night, dusk: !!R.dusk, rain: !!R.rain, pit: pitAvailable(), dyn: !!R.endur }); } catch (e) { console.warn('3D', e); dispose3D(); R.is3d = false; } }
  if (R.is3d) { try { preload3D(R.racers, R.ghost); } catch (e) { console.warn('preload', e); } }
  else dispose3D();
  if (R.is3d) { layer = null; R.upper = null; }
  else {
    layer = renderTrackLayer(R.track, cam, LW, LH, LDPR, { pit: !!R.tank || pitAvailable(), rain: !!R.rain });
    R.upper = R.track.hasUpper ? renderTrackLayer(R.track, cam, LW, LH, LDPR, { pass: 'upper' }) : null;
  }
  R.skid = new SkidLayer(LW, LH, LDPR);
  vignette = makeVignette(CW, CH, DPR);
  var mmc = $('mm'); mmc.width = 92 * DPR; mmc.height = 92 * DPR; mmc.style.width = mmc.style.height = '92px';
  mmg = mmc.getContext('2d'); mmg.setTransform(DPR, 0, 0, DPR, 0, 0);
  R.mm = makeMiniMap(R.track, 92);
  var p0 = carPose(R.player, R.track), sp = cam.p(p0.x, p0.y, 0);
  VIEW.x = Math.max(0, Math.min(LW - CW, sp[0] - CW / 2)); VIEW.y = Math.max(0, Math.min(LH - CH, sp[1] - CH * 0.55));
  $('btnCam').textContent = S.cam === 'tv' ? '🎥TV' : S.cam === 'pano' ? '🎥Pan' : '🎥Seg';
}

// boxes: con el botón BOXES armado, el coche frena solo hasta pararse en la zona PIT (tras la meta),
// espera a repostar/reparar y avisa para salir. El gatillo nunca puede superar la velocidad de entrada.
function pitNeedsDone(r) {
  var L = R.track.lanes[r.lane], left = R.laps - r.lap - r.s / L.len;
  return (!r.fuelOn || r.fuel >= Math.min(r.tank, left * 1.05 + 0.3)) && (!r.repairable || (r.dmg < 0.02 && r.wearAdd < 0.06)) && !(r.tyreWant && r.tyreWant !== r.tyreType) && !r.swapWant;
}
function pitPilot(r) {
  var tr = R.track, pi = r.idx, n = tr.lanes[r.lane].n, inZone = pi >= tr.pit[0] && pi <= tr.pit[1];
  if (r.pitting) {
    if (pitNeedsDone(r)) { r.wantPit = false; flash('✅ ¡Listo! Acelera para salir', false, 'g'); sfx('go'); vibrate(40); return; }
    r.throttle = 0; return;
  }
  if (inZone && r.v < 0.04 && pitNeedsDone(r)) { r.wantPit = false; return; } // nada que hacer en el box
  var d = ((tr.pit[0] + 6 - pi + n) % n) * SIM_DS, tgt = inZone ? 0 : Math.min(r.st.vmax, Math.max(0.12, r.st.kBrake * 0.8 * d));
  if (r.v > tgt + 0.01) r.throttle = 0; else r.throttle = Math.min(r.throttle, Math.max(tgt, 0.12) / r.st.vmax);
}
function pitAvailable() { return R && R.mode === 'race' && R.player && (R.player.fuelOn || R.player.repairable || (R.wx && R.laps >= 4)); }
var lastFrame = 0, FPS = { n: 0, t0: 0, v: 0 };
// contador de FPS (Ajustes → Contador de FPS)
function fpsTick(ts) {
  var el = $('fps'); if (!el) return;
  if (!S.fps) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
  el.style.display = 'block';
  FPS.n++; if (!FPS.t0) FPS.t0 = ts;
  if (ts - FPS.t0 >= 500) { FPS.v = FPS.n * 1000 / (ts - FPS.t0); FPS.n = 0; FPS.t0 = ts; el.textContent = Math.round(FPS.v) + ' FPS'; el.className = FPS.v >= 50 ? 'ok' : FPS.v >= 30 ? 'mid' : 'bad'; }
}
var PACE = { mode: null, n: 0, t0: 0, slow: 0 };
function frame(ts) {
  if (screen !== 'race' || !R) return;
  // ritmo de fotogramas: un ritmo fijo (aunque sea 60) se ve más fluido que uno que va y viene entre 80 y 120
  var fm = S.fpsMode || 'auto', cap = fm === '60' ? 60 : fm === '30' ? 30 : fm === 'auto' && PACE.mode === 60 ? 60 : 0;
  if (cap && lastFrame && ts - lastFrame < 1000 / cap - 2.5) { requestAnimationFrame(frame); return; }
  if (fm === 'auto' && PACE.mode == null && R.phase === 'race') {
    if (!PACE.t0) { PACE.t0 = ts; PACE.n = 0; PACE.slow = 0; }
    PACE.n++; if (lastFrame && ts - lastFrame > 12.5) PACE.slow++;
    if (ts - PACE.t0 > 2500) { var hz = PACE.n * 1000 / (ts - PACE.t0); PACE.mode = hz > 70 && (hz < 108 || PACE.slow > PACE.n * 0.08) ? 60 : 0; }
  }
  var dt = lastFrame ? Math.min(0.05, (ts - lastFrame) / 1000) : 0.016;
  lastFrame = ts;
  if (R.phase === 'replay') { replayStep(dt); if (!R) return; requestAnimationFrame(frame); return; }
  if (R.phase === 'podium') { podiumStep(dt); if (R) requestAnimationFrame(frame); return; }
  if (!R.paused) { update(dt); if (R && R.player.aiDrive && (R.ff || 1) > 1) for (var ffk = 1; ffk < R.ff && R; ffk++) update(dt); }
  if (!R) return;
  draw(dt);
  R.frames = (R.frames || 0) + 1;
  fpsTick(ts);
  requestAnimationFrame(frame);
}

function update(dt) {
  var p = R.player;
  if (R.phase === 'lights') {
    if ((R.frames || 0) < 3 && !R.at) return;
    if (R.at) R.lightT = 3.5 - (R.at - Date.now()) / 1000; else R.lightT += dt;
    var n = Math.min(5, Math.floor(R.lightT / 0.7));
    var L = $('hudLights').querySelectorAll('i');
    for (var i = 0; i < 5; i++) {
      var want = discLight(i, n);
      if (L[i].className !== want) { L[i].className = want; if (want) sfx('light'); }
    }
    // salida pro: si aprietas el gatillo con el semáforo en rojo, salida en falso (+3 s en carrera)
    if ((S.proStart || R.disc === 'drag') && R.mode !== 'tutorial' && !R.jumped && R.lightT > 0.5 && curveThr(input.thr) > 0.12) {
      R.jumped = true; vibrate(200); sfx('cut');
      if (R.disc === 'drag') { if (R.mode === 'race') R.player.pen = (R.player.pen || 0) + 2; flash('🔴 ¡LUZ ROJA! Has salido antes del verde' + (R.mode === 'race' ? ' (+2 s)' : ''), true); }
      else if (R.mode === 'race') { R.player.pen = (R.player.pen || 0) + 3; flash('🚫 ¡SALIDA EN FALSO! +3 s', true); } else flash('🚫 ¡Salida en falso! Espera al verde', true);
    }
    if (!R.startHint && R.mode !== 'tutorial' && R.mode !== 'online') { R.startHint = true; flash(R.disc === 'drag' ? '🚦 Dragster: sal al verde y no aprietes a fondo parado (patina)' : S.proStart ? '🚦 Salida pro: espera al verde' : '🚦 Puedes apretar ya: arrancas al apagarse las luces'); }
    if (R.lightT > 3.5 + R.goDelay) {
      R.phase = 'race'; R.t = 0; sfx('go');
      if (S.proStart || R.disc === 'drag') { for (var gi = 0; gi < 5; gi++) L[gi].className = 'go'; R.goAt = performance.now(); R.reactDone = false; setTimeout(function () { if (R) $('hudLights').className = 'lights'; }, 900); }
      else $('hudLights').className = 'lights';
      R.racers.forEach(function (r) { r.lapStart = 0; });
      // salida pro: cada rival reacciona al verde entre 0,2 y 0,6 s (los más hábiles, algo antes)
      if (S.proStart || R.disc === 'drag') R.racers.forEach(function (r) { if (r.isPlayer || r.remote) return; var sk = Math.max(0, Math.min(1, ((r.skill || 0.9) - 0.82) / 0.2)); r.react = 0.2 + 0.4 * Math.min(1, Math.max(0, Math.random() * 0.75 + (1 - sk) * 0.25)); });
    }
    audioMotor(0, curveThr(input.thr) * 0.6, 0, 0, R.mode === 'race' ? 0.05 : 0);
    return;
  }
  if (R.endur) endurTick(dt);
  if (R.wx) wxTick(dt);
  if (R.mode === 'online') onlineTick(dt);
  if ((S.proStart || R.disc === 'drag') && R.goAt && !R.reactDone && curveThr(input.thr) > 0.12) { R.reactDone = true; R.player.rt = (performance.now() - R.goAt) / 1000; if (!R.jumped) flash('⏱ Reacción ' + R.player.rt.toFixed(R.disc === 'drag' ? 3 : 2) + ' s', false, 'g'); }
  var P0 = R.player; // habilidad «Salidas»: más empuje los primeros segundos
  if (P0 && P0.startBoost) { if (P0.kAcc0 == null) P0.kAcc0 = P0.st.kAcc; P0.st.kAcc = P0.kAcc0 * (R.t < 2.5 ? 1 + P0.startBoost : 1); }
  var sub = 4, h = dt / sub;
  for (var k = 0; k < sub; k++) stepAll(h, false);
  // vibración que crece cuando la cola se va (pulsos más largos y seguidos cuanto más derrapas)
  if (S.vibe && !P0.off && P0.st) {
    var vsf = Math.abs(P0.slide || 0) / (P0.st.slideMax || 0.9);
    R.vibT = (R.vibT || 0) - dt;
    if (vsf > 0.3 && R.vibT <= 0) { vibrate(Math.round(8 + vsf * 28)); R.vibT = 0.32 - Math.min(0.22, vsf * 0.25); }
  }
  // grabación para repetición y fantasma
  if (R.mode === 'race') {
    R.buf.push(R.racers.map(function (r) { var ps = carPose(r, R.track); return { x: ps.x, y: ps.y, yaw: ps.yaw, z: ps.z, slide: r.slide, off: !!r.off }; }));
    if (R.buf.length > 420) R.buf.shift();
  }
  if (R.mode === 'practice' || R.mode === 'tutorial') {
    R.gT = (R.gT || 0) + dt;
    while (R.gT >= 0.05) { R.gT -= 0.05; R.ghostRec.push(Math.round(p.s * 1000) / 1000); }
  }
  if (R.mode === 'tutorial') tutorialLogic();
  // vibración proporcional al derrape
  R.vibT -= dt;
  if (Math.abs(p.slide) > 0.12 && R.vibT <= 0 && !p.off) { vibrate(Math.round(8 + Math.abs(p.slide) * 40)); R.vibT = 0.16; }
  if (R.mode === 'race' && R.t > 2) { var mp = positions().indexOf(p) + 1; if (R.lastPos && mp < R.lastPos) R.ovt += R.lastPos - mp; R.lastPos = mp; }
  if (R.done && !onlineWaiting() && !dragBracketNext()) { finishSession(); return; } // v6.13: en online se espera a los demás · v6.21: eliminatorias de dragster
  var riv = 0, nr = 0; R.racers.forEach(function (r) { if (!r.isPlayer && !r.hidden) { riv += r.v / r.st.vmax; nr++; } });
  audioMotor(p.v / p.st.vmax, S.trigTap ? (R.tapT || 0) : curveThr(input.thr), Math.abs(p.slide), nr ? riv / nr : 0, R.mode === 'race' ? 0.05 : 0.0);
  audioJoints(p.v * dt, p.v / p.st.vmax);
}

function tutorialLogic() {
  var p = R.player;
  if (R.tutStep === 0 && p.v > 0.35) { R.tutStep = 1; tutText('¡Bien! Ahora mira la luz de aviso: cuando ponga <b style="color:#ff5a4a">FRENA</b>, <b>desliza a la izquierda</b> (o suelta) antes de la curva.'); }
  else if (R.tutStep === 1 && p.lap >= 1) { R.tutStep = 2; tutText('Si entras pasado, el coche <b>derrapa</b>: la cola se abre. Si aún así no levantas, <b>se sale</b> y pierdes 2 segundos. Completa <b>3 vueltas</b>.'); }
  else if (R.tutStep === 2 && p.lap >= 2) { R.tutStep = 3; tutText('Última vuelta. Busca el límite: acelera a fondo en recta y frena justo antes de la curva. Los sectores de arriba se ponen <b style="color:#3ee07a">verdes</b> cuando mejoras.'); }
}


// ---------- modo digital: cambios de carril y tráfico ----------
function tr0Lane(r) { var P = R.track.paths[r.lane]; return P.main != null ? P.main : P.to; }
function laneSwitch(r, nl) {
  var tr = R.track, Lo = tr.lanes[r.lane], Ln = tr.lanes[nl];
  var past = Math.max(0, r.s - Lo.s[r.idx]);
  r.lane = nl; r.s = Math.min(Ln.len - 1e-4, Ln.s[r.idx] + past);
  if (r.profiles) r.profile = r.profiles[nl];
}
function laneChangers(r) {
  var tr = R.track; if (r.off) return;
  var P = tr.paths[r.lane];
  if (P.main != null) {
    for (var c = 0; c < tr.changers.length; c++) {
      var c0 = tr.changers[c][0], key = c + '_' + r.lap;
      if (r.idx >= c0 && r.idx < c0 + 8 && r.chgKey !== key) {
        r.chgKey = key;
        if (r.wantChange && !(R.yellow > 0 || R.sc > 0)) {
          laneSwitch(r, 2 + 2 * c + (P.main === 0 ? 0 : 1)); r.wantChange = false; r.changing = true;
          if (r.isPlayer) sfx('click');
        }
      }
    }
  } else if (r.idx > tr.changers[P.c][1] || r.idx < tr.changers[P.c][0] - 10) { laneSwitch(r, P.to); r.changing = false; }
}
function latOf(r) { return R.track.lanes[r.lane].lat[r.idx]; }
function traffic(n) {
  var L = R.racers, tr = R.track, CL = 19;
  L.forEach(function (r) { r.followCap = null; });
  for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) {
    var a = L[i], b = L[j];
    if (a.off || b.off || a.finished || b.finished) continue;
    if (Math.abs(latOf(a) - latOf(b)) > 0.075) continue;
    var d = (b.idx - a.idx + n) % n, front = b, back = a;
    if (d > n / 2) { d = n - d; front = a; back = b; }
    if (d < CL) {
      if ((back.changing || front.changing) && d < 13) {
        // choque al cambiar de carril con un coche al lado
        var vic = back.changing ? back : front;
        knockOff(vic, tr); var ps0 = carPose(vic, tr); R.sparks.add(ps0.x, ps0.y, 18); R.yellow = Math.max(R.yellow, 3);
        if (L.filter(function (x) { return x.off; }).length >= 2 && R.sc <= 0) { R.sc = 7; flash('🚨 COCHE DE SEGURIDAD', true); }
        if (vic.isPlayer || back.isPlayer || front.isPlayer) { flash('💥 ¡CHOQUE AL CAMBIAR DE CARRIL!', true); vibrate(200); sfx('crash'); }
        continue;
      }
      if (tr.inCross && a.lane !== b.lane && tr.inCross[a.idx] && tr.inCross[b.idx] && d < 11) {
        if ((back.crossHit || -9) > R.t - 0.8) continue; back.crossHit = R.t;
        // dos coches en el cruce a la vez: toque y, a veces, el de detrás sale despedido
        if (Math.random() < 0.45) {
          knockOff(back, tr); var ps1 = carPose(back, tr); R.sparks.add(ps1.x, ps1.y, 14); R.yellow = Math.max(R.yellow, 2);
          if (back.isPlayer || front.isPlayer) { flash('💥 ¡Choque en el cruce!', true); vibrate(160); sfx('crash'); }
        } else { back.v *= 0.8; front.v *= 0.92; addDamage(back, 0.02); if (back.isPlayer) { flash('¡Toque en el cruce!', true); vibrate(50); } }
        continue;
      }
      if (back.v > front.v) {
        // roces y golpes por detrás: los dos coches se tocan
        var dv = back.v - front.v; if (dv > 0.25) { addDamage(back, dv * 0.025); addDamage(front, dv * 0.015); }
        if (back.v - front.v > 0.8) { front.slideW += (Math.random() < 0.5 ? -1 : 1) * 2.2; if (back.isPlayer) { flash('¡Golpe por detrás!', true); vibrate(60); } }
        back.v = front.v * 0.97;
      }
    }
    // la IA no atraviesa al de delante: frena o intenta cambiar de carril
    if (!back.isPlayer && d < 150) {
      var cap = front.v + back.st.kBrake * 0.8 * Math.max(0, (d - CL - 3) * SIM_DS);
      back.followCap = back.followCap == null ? cap : Math.min(back.followCap, cap);
      if (!back.wantChange && tr.changers.length && tr.paths[back.lane].main != null && (front.st.vmax < back.st.vmax * 1.02 || front.v < back.v * 0.92) && Math.random() < 0.02) {
        var other = tr.offs[1 - tr.paths[back.lane].main];
        var clear = !L.some(function (o) { if (o === back || o.off) return false; var dd = (o.idx - back.idx + n) % n; if (dd > n / 2) dd -= n; return Math.abs(latOf(o) - other) < 0.075 && Math.abs(dd) < 45; });
        if (clear) back.wantChange = true;
      }
    }
  }
}
function nextChangerDist(r) {
  var tr = R.track, n = tr.n, best = 1e9;
  tr.changers.forEach(function (c) { var d = (c[0] - r.idx + n) % n; if (d < best) best = d; });
  return best * SIM_DS;
}

// colorea un tiempo: 'p' lila (mejor de la sesión), 'g' verde (mejor personal), 'y' amarillo (peor)
function classify(t, pb, sb) { return (!sb || t < sb) ? 'p' : (!pb || t < pb) ? 'g' : 'y'; }

var CP_PER_LAP = 40; // puntos de control para las diferencias en directo
function bottleneck(n) {
  var tr = R.track; if (!tr.merges.length) return;
  tr.merges.forEach(function (m) {
    var a = (m[0] - 25 + n) % n, b = m[1];
    var inZ = function (r) { return !r.off && !r.finished && (a < b ? r.idx >= a && r.idx <= b + 8 : (r.idx >= a || r.idx <= b + 8)); };
    var dist = function (r) { return ((m[0] - r.idx + n) % n) * SIM_DS; };
    var occ = R.racers.filter(inZ);
    R.racers.forEach(function (r) {
      r.holdAt = null; if (r.off || r.finished) return;
      var d = dist(r); if (d > 1.6 || inZ(r)) return;
      // cede si otro coche ya está dentro o llega antes (empate: pasa el de carril más interior)
      var eta = d / Math.max(0.25, r.v);
      var block = occ.length > 0 || R.racers.some(function (o) {
        if (o === r || o.off || o.finished || inZ(o) || dist(o) > 1.6 || o.holdAt != null) return false;
        var eo = dist(o) / Math.max(0.25, o.v);
        return eo < eta - 0.04 || (Math.abs(eo - eta) <= 0.04 && o.lane < r.lane);
      });
      if (block) { if (r.isPlayer) r.warnMerge = true; else r.holdAt = (m[0] - 6 + n) % n; }
    });
    // choques dentro del embudo
    for (var i = 0; i < occ.length; i++) for (var j = i + 1; j < occ.length; j++) {
      var A = occ[i], B = occ[j], gap = (A.idx - B.idx + n) % n; if (gap > n / 2) gap -= n;
      var both = tr.mw[A.idx] < 0.75 && tr.mw[B.idx] < 0.75;
      if (both && Math.abs(gap) < 18) {
        var back = gap > 0 ? B : A, front = back === A ? B : A;
        knockOff(back, tr); front.v *= 0.6; addDamage(front, 0.04); front.slideW += (Math.random() < 0.5 ? -1 : 1) * 3;
        var ps0 = carPose(back, tr); R.sparks.add(ps0.x, ps0.y, 20);
        if (back.isPlayer || front.isPlayer) { flash('💥 ¡CHOQUE EN EL EMBUDO!', true); vibrate(200); sfx('crash'); }
      }
    }
  });
}

function playerProf(lane) { R.profs = R.profs || {}; if (!R.profs[lane]) R.profs[lane] = aiProfile(R.track.lanes[lane], R.player.st, 1.0); return R.profs[lane]; }
function stepAll(h, silent) {
  R.t += h;
  if (R.yellow > 0) R.yellow -= h; if (R.sc > 0) R.sc -= h;
  var n = R.track.n, P = R.player;
  P.warnMerge = false;
  bottleneck(n);
  if (R.track.digital) traffic(n);
  R.racers.forEach(function (r) {
    if (r.remote || r.parked) return; // coche de otro jugador: lo mueve la red · aparcado: espera su eliminatoria
    if (r.finished) { r.throttle = 0.25; }
    else if (r.isPlayer && !r.aiDrive) {
      if (S.trigTap) { // v6.8.2 pulsador puro: pulsado = gas a fondo, soltado = freno. Sin limitador: hay que levantar antes de las curvas
        r.tapAid = true; // única ayuda: algo más de margen de derrape antes de salirse (sim.js)
        R.tapT = input.thr > 0.04 ? 1 : (R.tapT || 0) * Math.exp(-h * 11);
        r.throttle = R.tapT < 0.03 ? 0 : R.tapT;
      } else { var tq = curveThr(input.thr), rise = mandoRise(); r.throttle = tq > r.throttle ? Math.min(tq, r.throttle + rise * h) : tq; } // antipatinaje del mando electrónico
      if (S.assist >= 3 && !r.off) { // frenada automática
        var pf = playerProf(r.lane), Lp = R.track.lanes[r.lane], mn = 99, ah = Math.round((0.1 + r.v * 0.2) / SIM_DS);
        for (var q = 0; q < ah; q += 3) mn = Math.min(mn, pf[(r.idx + q) % Lp.n]);
        if (r.v > mn * 1.02) r.throttle = 0;
      }
      if (r.wantPit) pitPilot(r);
      if (R.sc > 0 && r.v > r.st.vmax * 0.62) { R.scOver = (R.scOver || 0) + h; if (R.scOver > 0.7) { R.scOver = 0; r.pen += 1; if (!silent) { flash('⚠ Penalización +1 s (coche de seguridad)', true); sfx('cut'); } } }
    }
    if (R.sc > 0 && !r.isPlayer && !r.finished) r.followCap = Math.min(r.followCap == null ? 9 : r.followCap, r.st.vmax * 0.55);
    if (r.trait === 'nervioso') { var d = r.lastK - P.lastK; r.pressure = d >= 0 && d <= 2 && !P.finished; }
    var wasOff = !!r.off, pi0 = r.idx, pl0 = r.lane;
    var ev = stepRacer(r, R.track, h, R.t, R.rnd);
    if (R.finIdx) discStep(r, silent); // v6.14: meta del tramo / de la recta
    if (!silent || R.mode === 'race') telRec(r, h);
    // speed trap: se mide al pasar por el punto más rápido del carril
    if (!r.off && r.lane === pl0 && !r.finished) {
      var ti = trapIdx(R.track.lanes[r.lane]);
      if ((r._lapped && (pi0 < ti || r.idx >= ti)) || (!r._lapped && pi0 < ti && r.idx >= ti)) {
        var tk = kmhOf(r.v, r.car.cls); r.trapV = tk; r.trapBest = Math.max(r.trapBest || 0, tk); r.trapLap = Math.max(r.trapLap || 0, tk);
        if (r.isPlayer && !silent) showTrap(tk);
      }
    }
    if (R.track.changers.length) laneChangers(r);
    if (!r.finished) {
      var ns = Math.min(2, Math.floor(r.idx * 3 / (R.finIdx || n))); // v6.14: en tramos y rectas, los sectores van hasta la meta
      if (r._lapped) ns = 0;
      if (r.lap < 0 && !r._lapped) { r.sec = ns; r.secStart = R.t; }
      else if (ns !== r.sec && r.lap < 0) { r.sec = ns; r.secStart = R.t; }
      else if (ns !== r.sec) {
        var sc = r.sec, st = R.t - r.secStart;
        var col = classify(st, r.secBest[sc], R.sessSec[sc]);
        if (!r.secBest[sc] || st < r.secBest[sc]) r.secBest[sc] = st;
        if (!R.sessSec[sc] || st < R.sessSec[sc]) R.sessSec[sc] = st;
        r.secLast[sc] = st; r.secCol[sc] = col; r.secStart = R.t; r.sec = ns;
        if (ns === 0) r.newLapSec = true; else if (ns === 1 && r.newLapSec) { r.secCol[1] = r.secCol[2] = ''; r.newLapSec = false; }
      }
      var kk = Math.floor((r.lap + (r._lapped ? 1 : 0) + (r._lapped ? 0 : r.idx / n)) * CP_PER_LAP);
      while (r.lastK < kk) { r.lastK++; r.cpT = R.t; if (R.cpFirst[r.lastK] == null) R.cpFirst[r.lastK] = R.t; }
    }
    if (r._lapped && !r.finished && r.lap < 0) { r.lap = 0; r.lapStart = R.t; }
    else if (r._lapped && !r.finished) {
      var lt = R.t - r.lapStart; r.lapStart = R.t; r.lap++;
      if (r.lap > 1) r.tyreLaps = (r.tyreLaps || 0) + 1; // v6.13: la vida se gasta por distancia en sim.js
      if (r.isPlayer && !silent && r.tyreLife < 0.35 && !r.tyreWarned && R.phase === 'race') { r.tyreWarned = true; flash('🛞 Neumático al ' + Math.round(r.tyreLife * 100) + ' %: cada vez agarra menos', true); }
      if (R.evs && r.lap > (R.leadLap || 0)) { R.leadLap = r.lap; raceEventsLap(r.lap); }
      if (r.isPlayer && !silent) R.hudShowT = performance.now() + 3500; // al pasar por meta se ven un momento sectores y rivales
      r.lapCol = classify(lt, r.bestLap, R.sessLap);
      r.lastLap = lt; var wasBest = !r.bestLap || lt < r.bestLap; if (wasBest) r.bestLap = lt;
      telLap(r, wasBest || !r.telBest); // v6.8.3: también la 1ª vuelta si es la mejor (en sprints de 3 vueltas a veces lo es); el filtro de tramos descarta vueltas incompletas
      var newFL = R.sessLap && lt < R.sessLap;
      if (!R.sessLap || lt < R.sessLap) R.sessLap = lt;
      if (newFL && !silent && raceLike()) fastLapAnnounce(r, lt);
      if (r.isPlayer && !silent) onPlayerLap(lt);
      var fin = R.timed ? (R.t >= R.timed && (R.flagOut || positions()[0] === r)) : r.lap >= R.laps;
      if (fin) { if (R.timed) R.flagOut = true; twoCompCheck(r); r.finished = true; r.finishTime = R.t + (r.pen || 0); if (r.isPlayer) R.done = true; }
    }
    if (silent) return;
    if (ev === 'off' && !wasOff) {
      var ps0 = carPose(r, R.track); R.sparks.add(ps0.x, ps0.y, 14);
      if (R.track.digital && R.mode === 'race') {
        R.yellow = Math.max(R.yellow, 3);
        var nOff = R.racers.filter(function (x) { return x.off; }).length;
        if (nOff >= 2 && R.sc <= 0) { R.sc = 7; if (!silent) { flash('🚨 COCHE DE SEGURIDAD', true); sfx('cut'); } }
      }
      if (r.isPlayer) { flash('¡FUERA DE PISTA!', true); vibrate(150); sfx('crash'); }
    }
    if (ev === 'pit' && r.isPlayer) { flash('⛽ Repostando…', false, 'y'); sfx('lap'); }
    if (r.isPlayer && r.cutEv) { r.cutEv = false; sfx('cut'); if (!R.cutWarned) { R.cutWarned = true; flash('⚡ Corte: trencillas gastadas', true); } }
    if (!r.off && r.v > 0.6 && (R.rain || R.track.feat[r.idx] === 'mud') && Math.random() < (R.rain ? 0.5 : 0.8)) {
      var sp0 = carPose(r, R.track), bk = carArch(r.car).L * CAR_VIS * 0.45;
      R.spray.add(sp0.x - Math.cos(sp0.yaw) * bk, sp0.y - Math.sin(sp0.yaw) * bk, sp0.yaw, r.v, R.rain ? 1 : 2);
    }
    if (Math.abs(r.slide) > 0.05 && !r.off) {
      var pose = carPose(r, R.track), bl = carArch(r.car).L * CAR_VIS * 0.4;
      if (Math.random() < 0.45) R.smoke.add(pose.x - Math.cos(pose.yaw) * bl, pose.y - Math.sin(pose.yaw) * bl, 1);
      R.skid.mark(cam, r, pose);
    }
  });
}

// aviso flotante de vueltas restantes (y de última vuelta)
function lapAnnounce(txt, cls) {
  var el = $('lapAnn'); if (!el) return;
  el.textContent = txt; el.className = ''; void el.offsetWidth; el.className = 'show ' + (cls || '');
  if (cls === 'last') { sfx('record'); vibrate([40, 60, 40]); }
  clearTimeout(lapAnnounce.t); lapAnnounce.t = setTimeout(function () { el.className = ''; }, 2200);
}
function onPlayerLap(lt) {
  var p = R.player, tid = R.track.def.id;
  if (R.mode !== 'tutorial') saveLaneRecord(tid, p, lt);
  var rec = R.recordLap && lt < R.recordLap;
  if (R.event && p.offsLap === p.offs && !R.aided) { S.evBest = S.evBest || {}; var ek = R.event.id; if (!S.evBest[ek] || lt < S.evBest[ek]) { S.evBest[ek] = lt; save(); } planWeeklyRun(); }
  if (R.mode !== 'tutorial' && !R.event && (!S.records[tid] || lt < S.records[tid])) { S.records[tid] = lt; S.recInfo = S.recInfo || {}; S.recInfo[tid] = { car: p.car.id, lane: p.lane, up: JSON.parse(JSON.stringify(p.up || {})), d: Date.now() }; save(); }
  if (raceLike()) { // en carrera solo se avisa de la vuelta rápida; los récords se cuentan al terminar
    if (rec) { R.recordLap = lt; R.postRec = lt; }
    sfx('lap');
  } else if (rec) { flash('¡RÉCORD! ' + fmtT(lt)); sfx('record'); R.recordLap = lt; }
  else { flash('Vuelta ' + fmtT(lt), false, p.lapCol); sfx('lap'); }
  if ((R.mode === 'race' || R.mode === 'quali' || R.mode === 'daily') && p.offsLap === p.offs) netLap(p, lt, null);
  if (R.mode === 'race' && !R.timed && R.laps > 1 && !p.finished) {
    var rem = R.laps - p.lap;
    if (rem === 1) lapAnnounce('¡ÚLTIMA VUELTA!', 'last');
    else if (rem > 1) lapAnnounce('Quedan ' + rem + ' vueltas', '');
  }
  if (R.mode === 'practice' && p.offsLap === p.offs && (R.pxp || 0) < 60) { R.pxp = (R.pxp || 0) + 4; if (addXP(4)) flash('📈 ¡Nivel ' + pilot().lvl + '! Reparte tu punto en Piloto', false, 'g'); save(); }
  if (R.mode === 'practice' || R.mode === 'tutorial') {
    var gk = tid + '_' + p.lane + (R.noMag ? '_nm' : ''), gh = S.ghosts[gk];
    var cleanG = R.mode === 'practice' && p.lap >= 2 && R.ghostRec.length > 10 && p.offsLap === p.offs ? { t: lt, car: p.car.id, s: R.ghostRec.slice() } : null;
    if (cleanG) { S.ghostsCar = S.ghostsCar || {}; var gc = S.ghostsCar[gk + '_c' + p.car.id]; if (!gc || lt < gc.t) { S.ghostsCar[gk + '_c' + p.car.id] = cleanG; save(); } }
    if (cleanG || (R.event && p.offsLap === p.offs)) netLap(p, lt, cleanG); // v6.9: en el evento cuenta cualquier vuelta limpia, también la primera
    if (R.mode === 'practice' && p.lap >= 2 && R.ghostRec.length > 10 && p.offsLap === p.offs && (!gh || lt < gh.t)) {
      if (gh && gh.imported) checkAch('ghost');
      S.ghosts[gk] = { t: lt, car: p.car.id, s: R.ghostRec.slice() }; save(); practiceGhost();
      if (gh) flash('Nuevo fantasma ' + fmtT(lt), false, 'p');
    }
    R.ghostRec = []; R.gT = 0; R.ghostStart = R.t;
    p.offsLap = p.offs;
    if (R.mode === 'practice') {
      var o = S.owned[S.active], f = setupFor(S.active, tid).tyre === 'B' ? 1.7 : setupFor(S.active, tid).tyre === 'D' ? 0.55 : 1;
      // en entrenamiento no se gastan componentes (v6.0.1)
    }
  }
}

// diferencia con el líder (texto)
function gapText(r, leader) {
  if (r === leader) return 'Líder';
  if (r.finished && leader.finished) return fmtGap(r.finishTime - leader.finishTime);
  var dk = leader.lastK - r.lastK;
  if (dk >= CP_PER_LAP) return '+' + Math.floor(dk / CP_PER_LAP) + ' V';
  var ft = R.cpFirst[r.lastK];
  return ft == null ? '' : '+' + Math.max(0, r.cpT - ft).toFixed(3);
}

function raceLike() { return !!R && (R.mode === 'race' || R.mode === 'online'); }
// aviso de vuelta rápida de la carrera (de cualquier piloto), arriba, debajo del marcador
function fastLapAnnounce(r, lt) {
  var el = $('fastAnn'); if (!el) return;
  el.innerHTML = '<i style="background:' + (r.color || '#8e44ad') + '"></i><span>VUELTA RÁPIDA</span><b>' + esc(r.isPlayer ? myName() : r.name) + '</b><em>' + fmtT(lt) + '</em>';
  el.className = ''; void el.offsetWidth; el.className = 'show' + (r.isPlayer ? ' me' : '');
  if (r.isPlayer) { sfx('record'); vibrate(40); }
  clearTimeout(fastLapAnnounce.t); fastLapAnnounce.t = setTimeout(function () { el.className = ''; }, 2600);
}
function flash(msg, bad, col) { R.msg = msg; R.msgT = 1.4; R.msgBad = !!bad; R.msgCol = col || ''; }

// clasificación en directo: una línea por piloto (con 8 coches, solo los que importan)
function raceBoard(pos) {
  var me = pos.indexOf(R.player), top = Math.max.apply(null, R.racers.map(function (q) { return q.trapV || 0; }));
  var h = '<div class="hd"><i style="background:transparent"></i><span class="nm"></span><span class="gp"></span><span class="fl">vuelta</span><span class="tp">km/h</span></div>', skipped = false;
  pos.forEach(function (r, i) {
    if (r.hidden && !r.isPlayer) return;
    if (pos.length > 6 && i > 2 && Math.abs(i - me) > 1) { if (!skipped && i < me) { h += '<div class="gap">···</div>'; skipped = true; } return; }
    var gap = gapText(r, pos[0]);
    h += '<div class="' + (r.isPlayer ? 'me' : '') + '"><i style="background:' + r.color + '"></i><span class="nm">' + (i + 1) + '. ' + esc(r.isPlayer ? myName().split(' ')[0] : r.name.split(' ')[0]) + (r.off ? ' ✖' : '') + '</span>' +
      '<span class="gp"><em class="tc t' + (r.compound || 'M') + '">' + (r.compound || 'M') + '</em>' + gap + '</span>' +
      '<span class="fl ' + (r.lastLap ? r.lapCol : '') + '">' + (r.lastLap ? r.lastLap.toFixed(2) : '') + '</span>' +
      '<span class="tp' + (r.trapV && r.trapV >= top ? ' best' : '') + '">' + (r.trapV || '') + '</span></div>';
  });
  return h;
}
// tramo de rally: clasificación en tu último parcial
function stageBoard(p) {
  var k = (p.splitK || 0) - 1; if (k < 0) return '<div class="stg"><b>Tramo</b><span>Primer parcial en unos ' + Math.max(1, Math.ceil(10 - R.t)) + ' s</span></div>';
  var arr = R.racers.filter(function (r) { return r.splitT && r.splitT[k] != null; }).sort(function (a, b) { return a.splitT[k] - b.splitT[k]; }), me = arr.indexOf(p), t = p.splitT[k];
  var h = '<div class="stg"><b>Parcial ' + (k + 1) + '/' + R.splits.length + '</b><span>' + (me + 1) + 'º de ' + R.racers.length + '</span></div>';
  for (var i = Math.max(0, me - 1); i <= Math.min(arr.length - 1, me + 1); i++) { var r = arr[i], d = r.splitT[k] - t; h += '<div class="stg' + (r === p ? ' me' : '') + '"><b>' + (i + 1) + '. ' + esc(r === p ? myName().split(' ')[0] : r.name.split(' ')[0]) + '</b><span>' + (r === p ? t.toFixed(2) : (d > 0 ? '+' : '−') + Math.abs(d).toFixed(2)) + '</span></div>'; }
  return h;
}
function positions() {
  if (R.forceOrder) return R.forceOrder.slice(); // v6.21: orden de la eliminatoria de dragster
  var arr = R.racers.slice();
  arr.sort(function (a, b) {
    if (a.finished && b.finished) return (b.lap - a.lap) || (a.finishTime - b.finishTime);
    if (a.finished) return -1; if (b.finished) return 1;
    return (b.lastK - a.lastK) || (a.cpT - b.cpT) || (racerProgress(b, R.track) - racerProgress(a, R.track));
  });
  return arr;
}

function ghostPose() {
  var gh = R.ghost; if (!gh || R.phase !== 'race') return null;
  var t = (R.t - (R.ghostStart || 0)) / 0.05, i = Math.floor(t);
  if (i < 0 || i >= gh.s.length - 1) return null;
  var s = gh.s[i] + (gh.s[i + 1] - gh.s[i]) * (t - i);
  var L = R.track.lanes[R.player.lane], sm = laneSample(L, s, 0), a = carArch(CARS[gh.car]), pv = a.L * CAR_VIS * 0.36;
  return { x: sm.x - Math.cos(sm.h) * pv, y: sm.y - Math.sin(sm.h) * pv, yaw: sm.h, z: 0 };
}

function drawScene(dt, poses, followPose) {
  if (R.is3d && G3) {
    drawScene3D(R.paused ? 0 : dt, poses, followPose);
    // capa 2D transparente encima: marcadores, línea ideal, lluvia
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (S.assist >= 2 && !poses.replay && R.phase === 'race' && !R.player.off && !R.player.finished) drawIdeal3D(g, R.player, playerProf(R.player.lane));
    drawMarkers3D(g, poses);
    if (R.wx ? R.wx.raining : R.rain) drawRain(g, CW, CH, DPR, performance.now() / 1000); // v6.10: reloj propio; antes la lluvia no caía hasta que se apagaba el semáforo
    var mnow = performance.now(); if (mnow - (R.mmT || 0) > 33) { R.mmT = mnow; drawMiniMap(mmg, R.mm, R.track, R.racers.filter(function (r) { return !r.hidden; })); }
    return;
  }
  // la cámara se adelanta en la dirección de marcha según la velocidad
  var fr = followPose.r, la = fr && fr.v ? fr.v * 0.32 : 0;
  var sp = cam.p(followPose.x + Math.cos(followPose.yaw) * la, followPose.y + Math.sin(followPose.yaw) * la, 0);
  var tx = Math.max(0, Math.min(LW - CW, sp[0] - CW / 2)), ty = Math.max(0, Math.min(LH - CH, sp[1] - CH * 0.55));
  if (S.cam === 'pano') { tx = 0; ty = 0; }
  var kf = Math.min(1, dt * 4);
  VIEW.x += (tx - VIEW.x) * kf; VIEW.y += (ty - VIEW.y) * kf;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#C3CDD8'; g.fillRect(0, 0, cv.width, cv.height);
  var sx = Math.max(0, VIEW.x * LDPR), sy = Math.max(0, VIEW.y * LDPR), sw = Math.min(CW * LDPR, layer.width - sx), sh = Math.min(CH * LDPR, layer.height - sy);
  var dw = sw / LDPR * DPR, dh = sh / LDPR * DPR;
  g.drawImage(layer, sx, sy, sw, sh, 0, 0, dw, dh);
  g.drawImage(R.skid.cv, sx, sy, sw, sh, 0, 0, dw, dh);
  baseT(g, DPR);
  var gp = poses.ghost;
  if (gp) drawCar(g, cam, { car: CARS[R.ghost.car], lane: R.player.lane }, gp, null, DPR, true);
  var list = poses.cars.slice();
  setTimeOfDay(R.night ? 'night' : R.dusk ? 'dusk' : 'day');
  list.sort(function (a, b) { return b.d - a.d; });
  if (S.assist >= 2 && !poses.replay && R.phase === 'race' && !R.player.off && !R.player.finished) drawIdealLine(g, cam, R.track, R.player, playerProf(R.player.lane));
  R.smoke.draw(g, cam, R.paused ? 0 : dt);
  if (R.spray) R.spray.draw(g, cam, R.paused ? 0 : dt, R.rain ? null : 'rgba(110,75,40,0.8)');
  // primero los coches a nivel del suelo, luego el puente, luego los coches que van por encima
  list.forEach(function (ps) { if (ps.z <= Z_SPLIT) drawCar(g, cam, ps.r, ps, R.mode === 'race' ? ps.r.ent + 1 : null, DPR); });
  if (R.upper) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(R.upper, sx, sy, sw, sh, 0, 0, dw, dh); baseT(g, DPR); }
  drawGantry(g, cam, R.track, R.phase === 'lights' ? Math.min(5, Math.floor(R.lightT / 0.7)) : 0);
  list.forEach(function (ps) { if (ps.z > Z_SPLIT) drawCar(g, cam, ps.r, ps, R.mode === 'race' ? ps.r.ent + 1 : null, DPR); });
  list.forEach(function (ps) { if (ps.r.off && !poses.replay) drawMarshal(g, cam, ps.r, ps, R.track); });
  R.sparks.draw(g, cam, R.paused ? 0 : dt);
  if (R.night) drawNight(g, cam, R.track, list, CW, CH, DPR);
  if (R.wx ? R.wx.raining : R.rain) drawRain(g, CW, CH, DPR, performance.now() / 1000);
  if (S.tilt !== false && S.cam !== 'pano') tiltShift(g, cv.width, cv.height);
  colorGrade(g, cv.width, cv.height, R.night ? 'night' : R.dusk ? 'dusk' : 'day');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(vignette, 0, 0);
  drawMiniMap(mmg, R.mm, R.track, R.racers);
}

// escrituras al DOM solo cuando cambia el valor (cada escritura puede forzar un recálculo de la página)
function setTxt(el, v) { v = String(v); if (el._t !== v) { el._t = v; el.textContent = v; } }
function setCls(el, v) { if (el.className !== v) el.className = v; }
function setCls2(el, c, on) { var has = el.classList.contains(c); if (has !== !!on) el.classList.toggle(c, !!on); }
function setStyle(el, k, v) { var c = el._st || (el._st = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } }
function draw(dt) {
  var cars = R.racers.filter(function (r) { return !r.hidden; }).map(function (r) { var ps = carPose(r, R.track); ps.r = r; ps.d = cam.p(ps.x, ps.y, 0)[2]; return ps; });
  drawScene(dt, { cars: cars, ghost: ghostPose() }, cars[0]);
  // HUD
  var p = R.player, pos = positions(), myPos = pos.indexOf(p) + 1;
  setCls2($('race'), 'hudx', S.hudFull || performance.now() < (R.hudShowT || 0) || R.phase !== 'race');
  // el marcador (DOM) se rehace como mucho 10 veces por segundo, o al momento si cambia vuelta, posición, sector o estado
  var hnow = performance.now(), hkey = p.lap + '|' + myPos + '|' + p.sec + '|' + R.phase + '|' + (p.pitting ? 1 : 0) + (p.wantPit ? 1 : 0) + (p.aiDrive ? 1 : 0) + '|' + (R.sc > 0 ? 1 : 0) + (R.yellow > 0 ? 1 : 0);
  if (hnow - (R.hudT || 0) >= 100 || hkey !== R.hudK) {
  R.hudT = hnow; R.hudK = hkey;
    $('hPos').innerHTML = R.mode === 'race' || R.mode === 'online' ? myPos + '<small>/' + (R.bracket ? 2 : R.racers.length) + '</small>' : R.mode === 'quali' ? 'Q' : '—';
    if (R.endur) $('hLap').innerHTML = endurClock();
    else if (R.timed) { var rem = Math.max(0, R.timed - R.t); $('hLap').innerHTML = R.flagOut ? '🏁' : Math.floor(rem / 60) + ':' + ('0' + Math.floor(rem % 60)).slice(-2); }
    else $('hLap').innerHTML = R.laps > 99 ? (p.lap + 1) : Math.min(R.laps, p.lap + 1) + '<small>/' + R.laps + '</small>';
    var fl = $('flag');
    if (R.sc > 0) { fl.className = 'sc'; fl.textContent = '🚨 COCHE DE SEGURIDAD · máx. 55 % · sin cambios'; }
    else if (R.yellow > 0) { fl.className = 'yel'; fl.textContent = '🟨 BANDERA AMARILLA · prohibido cambiar de carril'; }
    else fl.className = '';
    $('hTime').textContent = R.phase === 'race' ? (R.t - p.lapStart).toFixed(2) : '0.00';
    $('hBest').textContent = p.bestLap ? p.bestLap.toFixed(3) : '--';
    $('hBest').className = p.bestLap && p.bestLap <= R.sessLap && R.mode === 'race' ? 'p' : '';
    // v6.22: durante el semáforo no se tapa la parrilla; en rally solo tu parcial, el de delante y el de detrás
    setStyle($('hList'), 'display', R.phase === 'lights' || (R.mode !== 'race' && R.mode !== 'online') ? 'none' : 'block');
    if ((R.mode === 'race' || R.mode === 'online') && R.phase !== 'lights') $('hList').innerHTML = R.disc === 'rally' ? stageBoard(p) : raceBoard(pos);
    var sh = '';
    for (var si = 0; si < 3; si++) {
      var curS = R.phase === 'race' && p.sec === si && !p.finished;
      var txt = curS ? (R.t - p.secStart).toFixed(1) : (p.secCol[si] ? p.secLast[si].toFixed(3) : '--');
      sh += '<div class="sb ' + (curS ? 'cur' : p.secCol[si]) + '"><span>S' + (si + 1) + '</span>' + txt + '</div>';
    }
    var gh = R.ghost && R.phase === 'race' && R.mode !== 'race' ? ghostDelta() : null;
    sh += '<div class="sb lap ' + (p.lastLap ? p.lapCol : '') + '"><span>' + (gh != null ? 'VS FANTASMA' : 'ÚLTIMA') + '</span>' + (gh != null ? (gh > 0 ? '+' : '') + gh.toFixed(2) : (p.lastLap ? p.lastLap.toFixed(3) : '--')) + '</div>';
    $('hSec').innerHTML = sh;
    if (R.tank) {
      var left = R.laps - p.lap - p.s / R.track.lanes[p.lane].len, need = p.fuel < left - 0.05;
      $('fuelFill').style.width = Math.max(0, p.fuel / R.tank * 100) + '%';
      $('fuelFill').style.background = p.fuel < 1 ? '#ff3d00' : p.fuel < 2 ? '#ffc400' : '#00e676';
      if (R.endur) { $('fuelTxt').textContent = (p.pitting ? (p.swapWant ? 'RELEVO… ' : 'EN BOXES ') : '') + p.fuel.toFixed(1) + ' v. · ' + endurInfo(); } else
      $('fuelTxt').textContent = p.pitting ? 'REPOSTANDO ' + p.fuel.toFixed(1) + ' v.' : p.empty ? '¡SIN COMBUSTIBLE!' : p.fuel.toFixed(1) + ' v.' + (need && p.fuel < 1.6 && !p.wantPit ? ' · PULSA BOXES' : '');
      $('fuelBox').className = (need && p.fuel < 1.6) || p.empty ? 'warn' : p.pitting ? 'pit' : '';
    }
    if (pitAvailable()) {
      var bp = $('btnPit'), pn = R.track.lanes[p.lane].n, pd = ((R.track.pit[0] - p.idx + pn) % pn) * SIM_DS;
      bp.className = p.pitting ? 'doing' : p.wantPit ? 'armed' : (R.tank && p.fuel < 1.6 && p.fuel < R.laps - p.lap - 0.05) || p.dmg > 0.3 || p.wearAdd > 0.45 ? 'hint' : '';
      if (p.aiDrive) { bp.className = 'armed'; bp.querySelector('b').textContent = '🔁 VOLANTE'; } else bp.querySelector('b').textContent = '🔧 BOXES';
      endurPanel(); tyrePanel(); $('btnFF').style.display = p.aiDrive ? 'flex' : 'none'; setTxt($('ffTxt'), 'x' + (R.ff || 1));
      $('pitTxt').textContent = p.aiDrive ? (p.swapWant ? 'Entrando a boxes…' : 'Tocar para volver') : p.pitting ? (p.wantPit ? 'En el box…' : 'Acelera') : p.wantPit ? 'Entrada en ' + pd.toFixed(1) + ' m' : 'Tocar para entrar';
    }
    if (R.track.changers.length) {
      var bl = $('btnLane'); bl.className = p.wantChange ? 'armed' : p.changing ? 'doing' : '';
      $('laneTxt').textContent = p.changing ? 'Cambiando…' : p.wantChange ? 'Cambio en ' + nextChangerDist(p).toFixed(1) + ' m' : 'Carril ' + (tr0Lane(p) === 0 ? 'interior' : 'exterior');
    }
  var kmh = kmhOf(p.v, p.car.cls);
  setTxt($('hSpd'), kmh);
  setStyle($('spdFill'), 'width', Math.round(Math.min(100, p.v / p.st.vmax * 100)) + '%');
  }
  // medidor de carga lateral
  var L = R.track.lanes[p.lane], k = Math.abs(L.k[p.idx]);
  var load = p.off ? 1.3 : (p.v * p.v * k) / racerGrip(p);
  hudCarState(p);
  var gm = $('gload');
  setStyle(gm, 'width', Math.round(Math.min(100, load / 1.3 * 100)) + '%');
  setStyle(gm, 'background', load > 1 ? '#ff3d00' : load > 0.85 ? '#ffc400' : '#00e676');
  // asistente de frenada
  var as = $('assist');
  if (p.warnMerge && R.phase === 'race') { as.textContent = '⚠ EMBUDO OCUPADO'; as.className = 'brk'; } else
  if ((S.assist || R.mode === 'tutorial') && R.phase === 'race' && !p.off) {
    var ahead = Math.round((0.12 + p.v * 0.18) / SIM_DS), mn = 99;
    for (var j = 0; j < ahead; j += 3) mn = Math.min(mn, R.prof[(p.idx + j) % L.n]);
    if (p.v > mn * 1.04) { setTxt(as, 'FRENA'); setCls(as, 'brk'); }
    else if (curveThr(input.thr) < 0.5 && p.v < R.prof[p.idx] * 0.8) { setTxt(as, 'ACELERA'); setCls(as, 'acc'); }
    else setCls(as, '');
  } else setCls(as, '');
  if (R.msgT > 0) {
    R.msgT -= dt;
    setTxt($('hMsg'), R.msg); setCls($('hMsg'), 'msg show' + (R.msgBad ? ' bad' : '') + (R.msgCol ? ' c' + R.msgCol : ''));
  } else setCls($('hMsg'), 'msg');
}
function ghostDelta() {
  var gh = R.ghost, p = R.player, t = R.t - (R.ghostStart || 0);
  // tiempo del fantasma al pasar por la posición actual del jugador
  for (var i = 0; i < gh.s.length - 1; i++) if (gh.s[i + 1] >= p.s && gh.s[i] <= p.s) return t - (i * 0.05);
  return null;
}

// disposición de mandos: 'vert' (gatillo vertical en una esquina, BOXES en la otra) o 'horiz' (barra clásica)
function vertTrig() { return S.ctl !== 'horiz'; }
function applyCtlLayout() { var rc = $('race'); rc.classList.toggle('vtrig', vertTrig()); rc.classList.toggle('tapmode', !!S.trigTap); }
function updateTrigger() {
  var t = input.thr, vt = vertTrig();
  $('tapBtn').classList.toggle('on', t > 0);
  $('tFill').style.width = vt ? '' : (t * 100) + '%'; $('tFill').style.height = vt ? (t * 100) + '%' : '';
  $('tKnob').style.left = vt ? '' : (t * 100) + '%'; $('tKnob').style.bottom = vt ? (t * 100) + '%' : '';
  $('tVal').textContent = Math.round(curveThr(t) * 100) + '%';
}
function bindTrigger() {
  var tr = $('trigger'), rail = $('tRail');
  function setFrom(e) {
    var r = rail.getBoundingClientRect();
    var fx = vertTrig() ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left) / r.width; if (S.lefty && !vertTrig()) fx = 1 - fx;
    input.thr = S.trigTap ? 1 : Math.max(0, Math.min(1, fx)); // pulsador: cualquier toque es gas a fondo
    updateTrigger();
  }
  tr.addEventListener('pointerdown', function (e) { audioInit(); input.id = e.pointerId; try { tr.setPointerCapture(e.pointerId); } catch (x) { } setFrom(e); e.preventDefault(); });
  tr.addEventListener('pointermove', function (e) { if (e.pointerId === input.id) setFrom(e); });
  function rel(e) { if (e.pointerId === input.id) { input.id = null; input.thr = 0; updateTrigger(); } }
  tr.addEventListener('pointerup', rel); tr.addEventListener('pointercancel', rel);
}
function pauseRace() { if (!R || R.phase === 'replay' || R.phase === 'podium') return; R.paused = true; audioSilence(); $('pauseMenu').style.display = 'flex'; }
function resumeRace() { if (!R) return; R.paused = false; lastFrame = 0; $('pauseMenu').style.display = 'none'; }

// ---------- final de sesión ----------
function finishSession() {
  if (R.mode === 'race') { // repetición del final antes de los resultados, según el ajuste
    var mode = S.replayMode || 'close';
    if (mode === 'never' || R.disc || (mode === 'close' && !closeFinish())) { sfx('cheer'); endRace(false); return; }
    R.phase = 'replay'; R.rp = Math.max(0, R.buf.length - 300); audioSilence(); sfx('cheer'); clipStart();
    $('replayBar').style.display = 'flex';
    return;
  }
  if (R.mode === 'quali') {
    var best = R.player.bestLap;
    // la clasificación no gasta componentes (v6.0.1)
    R = null; finishQuali(best); return;
  }
  if (R.mode === 'daily') { finishDaily(); return; }
  if (R.mode === 'online') { onlineFinish(); return; }
  if (R.mode === 'tutorial') {
    var first = !S.tutorialDone; S.tutorialDone = true;
    if (first) { S.money += 500; S.earned += 500; }
    var best2 = R.player.bestLap; R = null; save(); show('home');
    infoBox('<b>¡Tutorial completado!</b><br>Mejor vuelta: ' + fmtT(best2) + (first ? '<br>Has ganado <b>500 €</b>.' : '') + '<br><br>Ahora compra un coche, mejóralo en el taller y apúntate a la Copa Iniciación.', '¡Vamos!');
  }
}
// ¿final ajustado? Tu llegada a menos de medio segundo de otro coche, o los dos primeros a menos de 0,3 s
function closeFinish() {
  var p = R.player, done = R.racers.filter(function (r) { return r.finished; });
  if (!p.finished) return false;
  var near = done.some(function (r) { return r !== p && Math.abs(r.finishTime - p.finishTime) < 0.5; });
  // los que aún no han cruzado pero están a punto (misma vuelta, a menos de medio segundo)
  near = near || R.racers.some(function (r) {
    if (r.finished || r === p) return false;
    var L = R.track.lanes[r.lane], rem = (L.len - (r.s % L.len)) % L.len;
    return r.lap >= R.laps - 1 && r.v > 0.2 && rem / r.v < 0.5;
  });
  var top = done.slice().sort(function (a, b) { return a.finishTime - b.finishTime; });
  if (top.length >= 2 && top[1].finishTime - top[0].finishTime < 0.3) near = true;
  return near;
}
// v6.10: grabación de la repetición del final para compartirla (3D y marcador compuestos en un solo vídeo)
var CLIP = null, LAST_CLIP = null, CLIP_PEND = false;
function clipStart() {
  LAST_CLIP = null; CLIP = null;
  try {
    var cv = $('cv'); if (!window.MediaRecorder || !cv) return;
    var w = Math.min(720, cv.clientWidth * 2), h = Math.round(w * cv.clientHeight / Math.max(1, cv.clientWidth));
    var c = document.createElement('canvas'); c.width = w; c.height = h; if (!c.captureStream) return;
    var types = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'], mt = types.filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0];
    if (!mt) return;
    var rec = new MediaRecorder(c.captureStream(30), { mimeType: mt, videoBitsPerSecond: 3000000 }), chunks = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () { CLIP_PEND = false; if (chunks.length) LAST_CLIP = new Blob(chunks, { type: mt.split(';')[0] }); };
    rec.start(500); CLIP = { c: c, g: c.getContext('2d'), rec: rec, w: w, h: h };
  } catch (e) { CLIP = null; }
}
function clipFrame() {
  if (!CLIP) return;
  var g = CLIP.g, gl = $('gl3d');
  g.fillStyle = '#0c1828'; g.fillRect(0, 0, CLIP.w, CLIP.h);
  try { if (R && R.is3d && gl && gl.style.display !== 'none') g.drawImage(gl, 0, 0, CLIP.w, CLIP.h); g.drawImage($('cv'), 0, 0, CLIP.w, CLIP.h); } catch (e) { }
  g.font = '800 ' + Math.round(CLIP.w / 22) + 'px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,.92)'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 6;
  g.fillText('SLOT RACING', CLIP.w * 0.04, CLIP.h * 0.96); g.shadowBlur = 0;
}
function clipStop() { if (!CLIP) return; CLIP_PEND = true; try { CLIP.rec.stop(); } catch (e) { CLIP_PEND = false; } CLIP = null; }
function shareClip() {
  if (!LAST_CLIP && CLIP_PEND) { setTimeout(shareClip, 400); return 'Preparando el vídeo…'; }
  if (!LAST_CLIP) return 'No hay vídeo de esta carrera';
  var fr = new FileReader();
  fr.onload = function () { var ok = NATIVE && NATIVE.shareVideo ? NATIVE.shareVideo(fr.result, 'Mi carrera en Slot Racing') : false; if (!ok) toast('No se ha podido compartir el vídeo'); };
  fr.readAsDataURL(LAST_CLIP); return '';
}
function replayStep(dt) {
  R.rp += dt * 60 * 0.55;
  var i = Math.floor(R.rp);
  if (i >= R.buf.length) { skipReplay(); return; }
  var fr = R.buf[i];
  var cars = fr.map(function (q, k) { var r = R.racers[k]; return { x: q.x, y: q.y, yaw: q.yaw, z: q.z, r: r, d: cam.p(q.x, q.y, 0)[2] }; });
  drawScene(dt, { cars: cars, replay: true }, cars[0]);
  clipFrame();
}
function skipReplay() { clipStop(); $('replayBar').style.display = 'none'; endRace(false); }

function endRace(abandon) {
  if (!R) return;
  var guard = 0;
  while (R.racers.some(function (r) { return !r.finished && !(r.isPlayer && abandon); }) && guard < 240 * 200) {
    R.racers.forEach(function (r) { if (r.isPlayer && !r.finished) r.throttle = 0; });
    stepAll(1 / 240, true); guard++;
  }
  var pos = positions();
  if (abandon) { pos.splice(pos.indexOf(R.player), 1); pos.push(R.player); }
  var cur = S.current, c = R.champ, p = R.player;
  var replay = S.results[c.id] === 1;
  // v6.10 economía: premios un 15 % más bajos y repetir un campeonato ya ganado paga el 45 % (antes el 60 %)
  var mult = (replay ? 0.45 : 1) * seasonPrize() * ECON_PRIZE;
  var fastest = R.racers.filter(function (r) { return r.bestLap; }).sort(function (a, b) { return a.bestLap - b.bestLap; })[0];
  var res = pos.map(function (r, i) {
    var pts = c.club ? r.lap : Math.ceil((((R.racers.length > 4 ? POINTS8 : POINTS)[i] || 0) + (r === fastest ? 1 : 0)) * roundPtsMul(cur)); // en el Club se suman vueltas
    cur.pts[r.ent] += pts;
    return { name: r.isPlayer ? myName() : r.name, car: r.car.name, best: r.bestLap, offs: r.offs, pts: pts, me: r.isPlayer, fl: r === fastest,
      stops: r.stops, laps: r.lap, kmh: r.finishTime && r.lap ? kmhOf(R.track.lanes[r.lane].len * r.lap / r.finishTime, r.car.cls) : 0, pen: r.pen || 0, total: r.isPlayer && abandon ? null : r.finishTime, gap: i && pos[0].finished && r.finished && !(r.isPlayer && abandon) ? r.finishTime - pos[0].finishTime : null, secB: r.secBest.slice(), lane: r.lane, color: r.color, top: r.trapBest || 0 };
  });
  var myPos = pos.indexOf(p) + 1;
  var prize = abandon ? 0 : Math.round(c.prize * ((R.racers.length > 4 ? PRIZE8 : PRIZE_SPLIT)[myPos - 1] || 0) * mult * roundPrizeMul(cur) * (R.aidMul || 1) / 10) * 10;
  S.money += prize; S.earned += prize; S.races++; checkUnlocks();
  // patrocinador
  // equipo: premio del compañero (50 %) y sueldos del personal
  var mate = R.racers.filter(function (r) { return r.mate; })[0], mateInfo = null;
  var split = R.racers.length > 4 ? PRIZE8 : PRIZE_SPLIT;
  if (mate) { var mp = pos.indexOf(mate) + 1, mpz = Math.round(c.prize * (split[mp - 1] || 0) * mult * 0.5 / 10) * 10; S.money += mpz; S.earned += mpz; mateInfo = { name: mate.name, pos: mp, prize: mpz }; }
  var wages = teamWages(c);
  S.money -= wages;
  var spon = null;
  if (cur.sponsor && !abandon) {
    var sp = cur.sponsor, okk = false;
    var purples = p.secBest.filter(function (v, i) { return v && v <= R.sessSec[i]; }).length;
    var br = R.racers[R.bestRival];
    if (sp.goal === 'top3clean') okk = myPos <= 3 && p.offs === 0;
    else if (sp.goal === 'fastest') okk = fastest === p;
    else if (sp.goal === 'win') okk = myPos === 1;
    else if (sp.goal === 'top2') okk = myPos <= 2;
    else if (sp.goal === 'noOff') okk = p.offs === 0;
    else if (sp.goal === 'purple') okk = purples >= 2;
    else if (sp.goal === 'beatBest') okk = pos.indexOf(p) < pos.indexOf(br);
    spon = { name: sp.name, goal: GOALS[sp.goal], ok: okk, pay: okk ? sp.bonus : 0 };
    S.money += spon.pay; S.earned += spon.pay;
  }
  // duelos personales
  R.racers.forEach(function (r) {
    if (r.isPlayer) return;
    var h = S.h2h[r.name] || (S.h2h[r.name] = { w: 0, l: 0 });
    if (pos.indexOf(p) < pos.indexOf(r)) h.w++; else h.l++;
  });
  // desgaste
  var o = c.quick ? { wear: { tyre: 0, braid: 0 } } : S.owned[cur.car], tyreF = (TYRE_C[setupFor(cur.car, R.track.def.id).tyre] || TYRE_C.M).w;
  var mechF = [1, 0.7, 0.5][S.team.mech || 0], lapsDone = Math.min(R.laps, p.lap + 1), md = cur.mods || {};
  // el neumático se ha ido gastando en carrera (más cuanto más derrapas); los golpes dejan daños en chasis y carrocería
  o.wear.tyre = Math.min(1, o.wear.tyre + p.wearAdd * mechF * (md.wear || 1));
  o.wear.braid = Math.min(1, o.wear.braid + (lapsDone * 0.01 + p.offs * 0.012) * mechF * (md.wear || 1) * (md.braidWear || 1));
  o.wear.dmg = Math.min(1, (o.wear.dmg || 0) + p.dmg * 0.6 * mechF);
  var sessSec = R.sessSec.slice();
  res.forEach(function (x) { x.secC = x.secB.map(function (v, i) { return !v ? '' : v <= sessSec[i] ? 'p' : 'g'; }); });
  var extras = depthAfterRace(cur, c, pos, p, myPos, abandon), fmtWas = roundFmt(cur);
  // carrera profesional: sueldo del equipo, experiencia y estadísticas del piloto
  var notes = [], sal = abandon ? 0 : teamSalary(c);
  try { R.reportData = raceReportData(pos); } catch (e) { console.warn('informe', e); }
  if (!abandon) { var dv = teamDevAfterRace(cur.car, myPos, c); if (dv) notes.push(dv); } // v6.9: el equipo desarrolla su coche con tus resultados
  discNotes(p).forEach(function (x) { notes.push(x); });
  if (R.aided) notes.push('🛟 Carrera con ayudas: premio y XP −' + Math.round((1 - (R.aidMul || 0.85)) * 100) + ' %');
  if (!abandon) adaptAfterRace(cur, pos, pos[1] && pos[0].finishTime && pos[1].finishTime ? pos[1].finishTime - pos[0].finishTime : 0, pos.indexOf(R.player) + 1);
  if (R.postRec) notes.push('🏆 ¡Nuevo récord del circuito en carrera! ' + fmtT(R.postRec));
  if (R.postRank) notes.push(R.postRank);
  if (sal) { S.money += sal; S.earned += sal; extras = (extras || []).concat([{ label: 'Sueldo de ' + teamById(S.career.contract.team).name, amount: sal }]); }
  if (!abandon && !c.friendly) {
    var pl = pilot(), gx = raceXP(myPos, pos.length, p, fastest === p, !!c.quick), ups = addXP(gx);
    pl.races++; if (myPos === 1) pl.wins++; if (myPos <= 3) pl.podiums++; if (fastest === p) pl.fl = (pl.fl || 0) + 1;
    if (R.endur) { pl.relays = (pl.relays || 0) + R.endur.relays; if (myPos === 1) pl.endWins = (pl.endWins || 0) + 1; notes.push('🔁 Relevos: ' + R.endur.relays + ' · paradas: ' + p.stops); }
    notes = notes.concat(checkHitos());
    notes.push('📈 +' + gx + ' XP' + (ups ? ' · ¡Nivel ' + pl.lvl + '! Tienes ' + pl.pts + ' punto' + (pl.pts > 1 ? 's' : '') + ' de habilidad' : ' · nivel ' + pl.lvl + ' (' + pl.xp + '/' + xpForLevel(pl.lvl) + ')'));
    R.racers.forEach(function (r) { if (r.isPlayer || !(cur.rivals[r.ent - 1] || {}).nemesis) return; notes.push(pos.indexOf(p) < pos.indexOf(r) ? '⚔️ Has ganado el duelo a tu némesis ' + r.name : '⚔️ Tu némesis ' + r.name + ' ha quedado por delante'); });
  }
  cur.log.push(myPos);
  cur.race++; cur.quali = null;
  var achRace = { pos: myPos, offs: p.offs, noMag: R.noMag, rain: R.rain, night: R.night, tank: !!R.tank, digital: R.track.digital, ovt: R.ovt, abandon: abandon };
  var last = { mate: mateInfo, wages: wages, timed: !!R.timed, track: R.track.name, res: res, myPos: myPos, prize: prize, replay: replay, laps: R.laps, spon: spon, dmg: { now: o.wear.dmg || 0, race: p.dmg, hits: p.hits }, wear: { t: o.wear.tyre, b: o.wear.braid }, extras: extras, fmt: fmtWas, notes: notes, report: R.reportData || null };
  save(); netAutoSync();
  var toResults = function () { R = null; if (!c.friendly) checkAch('race', achRace); show('result', last); };
  // v6.9: sin podio animado; se va directo a la hoja de resultados
  toResults();
}

SCREENS.result = function (root, last) {
  if (last && last.online) { var c = { tracks: [] }, cur0 = S.current; S.current = S.current || { race: 0 }; }
  else var c = champById(S.current.champ);
  root.innerHTML = topbar('Resultado', null) +
    '<div class="hero small"><div class="place p' + last.myPos + '">' + last.myPos + 'º</div><div class="sub">' + esc(last.track) + '</div></div>' +
    '<div class="card prize"><div class="grow">Premio' + (last.replay ? ' <small>(campeonato ya ganado: 45%)</small>' : '') + '</div><b>+' + fmt(last.prize) + '</b></div>' +
    (last.mate ? '<div class="card"><div class="grow">🤝 ' + esc(last.mate.name) + ' acabó ' + last.mate.pos + 'º</div><b class="pz">+' + fmt(last.mate.prize) + '</b></div>' : '') +
    (last.wages ? '<div class="card"><div class="grow">Sueldos del equipo</div><b class="neg">−' + fmt(last.wages) + '</b></div>' : '') +
    (last.extras || []).map(function (x) { return '<div class="card"><div class="grow">' + esc(x.label) + '</div><b class="' + (x.amount < 0 ? 'neg' : 'pz') + '">' + (x.amount < 0 ? '−' : '+') + fmt(Math.abs(x.amount)) + '</b></div>'; }).join('') +
    (last.spon ? '<div class="card ' + (last.spon.ok ? 'good' : 'warn') + '">' + esc(last.spon.name) + ': ' + last.spon.goal + ' — ' + (last.spon.ok ? '<b>¡Cumplido! +' + fmt(last.spon.pay) + '</b>' : 'no cumplido') + '</div>' : '') +
    '<table class="tbl res"><tr><th>#</th><th>Piloto</th><th>' + (last.timed ? 'Total' : 'Total (' + last.laps + ' v.)') + '</th><th>V. rápida</th><th>Pts</th></tr>' + last.res.map(function (r, i) {
      return '<tr class="' + (r.me ? 'me' : '') + '"><td>' + (i + 1) + '</td><td><i class="ln" style="background:' + (r.color || LANE_COLORS[r.lane]) + '"></i>' + esc(r.name) + '<div class="tiny">' + esc(r.car) + (r.offs ? ' · ' + r.offs + ' salida' + (r.offs > 1 ? 's' : '') : '') + (r.stops ? ' · ' + r.stops + ' parada' + (r.stops > 1 ? 's' : '') : '') + (r.pen ? ' · +' + r.pen + ' s pen.' : '') + (last.timed ? ' · ' + r.laps + ' v.' : '') + '</div></td>' +
        '<td class="mono">' + (r.total == null ? 'Abandono' : r.total.toFixed(3)) + (r.gap != null ? '<div class="tiny">+' + r.gap.toFixed(3) + '</div>' : '') + '</td>' +
        '<td class="mono"><span class="tm ' + (r.fl ? 'p' : '') + '">' + fmtT(r.best).replace(' s', '') + '</span><div class="secs">' + r.secB.map(function (v, k) { return '<b class="' + r.secC[k] + '">' + (v ? v.toFixed(2) : '--') + '</b>'; }).join('') + '</div></td>' +
        '<td>+' + r.pts + (r.fl ? '<div class="tiny">+1 VR</div>' : '') + '</td></tr>';
    }).join('') + '</table><p class="hint">Lila: mejor de la carrera · Verde: mejor personal · Sectores: mejores parciales de cada piloto</p>' +
    '<div class="card"><div class="grow"><div class="meta">Desgaste de tu coche</div><div class="meta">Neumáticos ' + wearBar(last.wear.t) + ' Trencillas ' + wearBar(last.wear.b) + '</div></div></div>' +
    '<button class="btn big" id="next">' + (last.online ? 'Volver a la sala' : S.current.race >= c.tracks.length ? 'Ver clasificación final' : 'Continuar') + '</button>';
  if (last.online && !cur0) S.current = null;
  root.querySelector('#next').onclick = function () {
    if (last.online) { show('online'); return; }
    if (S.current.race >= c.tracks.length) show('final'); else show('champ');
  };
};

SCREENS.final = function (root) {
  var cur = S.current; if (!cur) { show('home'); return; }
  var c = champById(cur.champ);
  var order = cur.pts.map(function (p, i) { return { p: p, i: i }; }).sort(function (a, b) { return b.p - a.p || (a.i === 0 ? -1 : 1); });
  var myPos = order.map(function (o) { return o.i; }).indexOf(0) + 1;
  var replay = S.results[c.id] === 1;
  var bonus = Math.round(c.bonus * ((cur.pts.length > 4 ? BONUS8 : BONUS_SPLIT)[myPos - 1] || 0) * (replay ? 0.45 : 1) * seasonPrize() * ECON_BONUS / 10) * 10;
  var before = CHAMPS.filter(champUnlocked).map(function (x) { return x.id; });
  S.money += bonus; S.earned += bonus;
  if (!c.quick && (!S.results[c.id] || myPos < S.results[c.id])) S.results[c.id] = myPos;
  var news = CHAMPS.filter(function (x) { return champUnlocked(x) && before.indexOf(x.id) < 0; });
  var standings = standingsHTML(cur);
  var podium = order.slice(0, 3).map(function (o2) { return o2.i === 0 ? { name: myName(), car: cur.car, me: true } : { name: cur.rivals[o2.i - 1].name, car: cur.rivals[o2.i - 1].car }; });
  S.current = null; save();
  if (!c.friendly) checkAch('champ', { pos: myPos, c: c });
  if (myPos === 1) sfx('record');
  root.innerHTML = topbar('Final del campeonato', null) +
    '<div class="hero small"><div class="place p' + myPos + '">' + (myPos === 1 ? '🏆 CAMPEÓN' : myPos + 'º') + '</div><div class="sub">' + esc(c.name) + '</div></div>' +
    '<canvas id="podium" style="width:100%;height:230px;display:block;border-radius:14px"></canvas>' +
    '<div class="card prize"><div class="grow">Premio final</div><b>+' + fmt(bonus) + '</b></div>' + standings +
    (c.quick ? '' : (news.length ? '<div class="card good">🔓 Desbloqueado: <b>' + news.map(function (n) { return esc(n.name); }).join(', ') + '</b></div>' : (myPos > 3 ? '<div class="card warn">Necesitas acabar en el podio para desbloquear el siguiente campeonato. Mejora el coche y vuelve a intentarlo.</div>' : ''))) +
    (c.quick ? '<button class="btn big" data-go="quick">⚡ Otra carrera rápida</button><button class="btn ghost" data-go="home" style="width:100%">Volver al garaje</button>' : '<button class="btn big" data-go="home">Volver al garaje</button>');
  bindNav(root);
  animatePodium(root.querySelector('#podium'), podium);
};

// ---------- arranque ----------
function boot() {
  load();
  try { if (typeof NATIVE !== 'undefined' && NATIVE && NATIVE.setLang) NATIVE.setLang(curLang()); i18nStart(); } catch (e) { } // v6.12
  bindTrigger();
  $('btnPause').onclick = pauseRace;
  $('btnResume').onclick = resumeRace;
  $('btnQuit').onclick = function () {
    $('pauseMenu').style.display = 'none';
    if (!R) return;
    if (R.mode === 'race') endRace(true);
    else if (R.mode === 'quali') { R = null; show('champ'); }
    else if (R.mode === 'practice') { var wasEv = !!R.event; R = null; show(wasEv ? 'online' : 'practice'); }
    else if (R.mode === 'online') { R = null; show('online'); }
    else { R = null; show('home'); }
  };
  $('btnPit').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (R && R.endur && R.player.aiDrive) { endurBack(); return; } if (pitAvailable() && !R.player.finished) { R.player.wantPit = !R.player.wantPit; sfx('click'); vibrate(20); if (R.player.wantPit) flash('🔧 Entrarás en boxes tras la meta', false, 'y'); } });
  // tocar la pista (fuera del gatillo y los botones) muestra el marcador completo unos segundos
  $('race').addEventListener('pointerdown', function (e) { if (!R || e.target.closest('#trigger,button,.modal')) return; R.hudShowT = performance.now() + 4000; });
  $('btnGhost').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); cycleGhost(); });
  $('btnFF').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (R) R.ff = (R.ff || 1) >= 4 ? 1 : (R.ff || 1) * 2; });
  $('btnLane').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (R && R.player) { R.player.wantChange = !R.player.wantChange; sfx('click'); vibrate(20); } });
  $('btnCam').onclick = function () { S.cam = S.cam === 'follow' ? 'tv' : S.cam === 'tv' ? 'pano' : 'follow'; save(); if (R) setupRaceCanvas(); };
  $('btnSkip').onclick = function () { if (R && R.phase === 'replay') skipReplay(); };
  $('btnPhoto').onclick = takePhoto; $('btnPhoto2').onclick = takePhoto;
  document.body.classList.toggle('lefty', !!S.lefty);
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('.btn,.tile,.tab,.chip,.back'); if (t) sfx('click'); }, true);
  window.addEventListener('resize', function () { if (screen === 'race' && R) setupRaceCanvas(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (R && R.phase === 'race') pauseRace(); audioSilence(); } });
  var start = S.current ? (S.current.sponsor === undefined ? 'sponsor' : (S.current.quali && S.current.quali.picking ? 'quali' : 'champ')) : 'home';
  show(start);
}
window.addEventListener('load', boot);

// estado del coche en carrera: neumático y daños, con aviso para entrar en boxes
function hudCarState(p) {
  var el = $('hCar'); if (!el) return;
  if (R.mode !== 'race' && R.mode !== 'practice') { el.textContent = ''; return; }
  var tyre = Math.max(0, Math.round((p.tyreLife == null ? 1 : p.tyreLife) * (1 - Math.min(1, (p.st.tyreBase || 0) + p.wearAdd * 0.5)) * 100)), dm = Math.round(p.dmg * 100);
  el.innerHTML = '<span class="' + (tyre < 55 ? 'bad' : tyre < 75 ? 'mid' : '') + '">' + ({ B: 'BLANDO', M: 'MEDIO', D: 'DURO', Q: 'CLASIF.', I: 'INTERM.', W: 'LLUVIA' }[p.compound] || 'NEUM') + (isSlick(p.compound) && grooveOn(p) ? '·S' : '') + ' ' + tyre + '%</span>' + (R.wx && (R.wx.maxWet > 0.05 || R.wx.wins.length) ? ' <span class="' + (bestTyreFor(R.wx.wet, p.dryC) !== p.compound ? 'mid' : '') + '">' + (R.wx.wet > 0.66 ? '🌧' : R.wx.wet > 0.3 ? '🌦' : R.wx.wet > 0.08 ? '💧' : '☀') + ' ' + Math.round(R.wx.wet * 100) + '%</span>' : '') + (R.twoComp && R.wx && R.wx.maxWet < 0.3 && dryCount(p) < 2 ? ' <span class="mid">2º COMP.</span>' : '') + (dm > 0 ? ' <span class="' + (dm > 30 ? 'bad' : dm > 12 ? 'mid' : '') + '">DAÑOS ' + dm + '%</span>' : '');
  if (p.repairable && !p.dmgWarned && (p.dmg > 0.3 || p.wearAdd > 0.45) && R.phase === 'race') { p.dmgWarned = true; flash('🔧 Coche tocado: pulsa BOXES para repararlo', true); }
  if (p.dmgWarned && p.dmg < 0.05 && p.wearAdd < 0.1) p.dmgWarned = false;
}

// ----- speed trap en pantalla y récords por carril -----
function showTrap(kmh) {
  var el = $('trapTag'); if (!el) return;
  var rec = (S.trapRec || {})[R.track.def.id] || 0;
  el.innerHTML = '<span>SPEED TRAP</span><b>' + kmh + '</b> km/h' + (kmh > rec ? ' <i>récord</i>' : '');
  el.className = 'show'; clearTimeout(el._t); el._t = setTimeout(function () { el.className = ''; }, 2600);
  if (R.mode !== 'tutorial' && kmh > rec) { S.trapRec = S.trapRec || {}; S.trapRec[R.track.def.id] = kmh; }
}
function laneKey(p) { return p.lane + (R.noMag ? '_nm' : ''); }
function saveLaneRecord(tid, p, lt) {
  S.laneRec = S.laneRec || {}; var tr = S.laneRec[tid] || (S.laneRec[tid] = {}), k = laneKey(p), L = R.track.lanes[p.lane];
  var avg = kmhOf(L.len / lt, p.car.cls), top = p.trapLap || 0; p.trapLap = 0;
  var cur = tr[k];
  if (!cur || lt < cur.t) tr[k] = { t: lt, avg: avg, top: Math.max(top, cur ? cur.top || 0 : 0), car: p.car.id, d: Date.now() };
  else if (top > (cur.top || 0)) cur.top = top;
  save();
}
