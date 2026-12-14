// ===== MOTOR 3D (Three.js): maqueta en miniatura con luz de hora dorada y efecto tilt-shift =====
// La simulación sigue en 2D (x, y en metros y z hacia arriba). En Three: X = x, Y = z, Z = -y.
var G3 = null;
var CAR3D = 1.3; // coches algo más grandes que la escala real para que se lean bien en el móvil

function webglOK() {
  if (!window.THREE) return false;
  if (webglOK.v != null) return webglOK.v;
  try { var c = document.createElement('canvas'); webglOK.v = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { webglOK.v = false; }
  return webglOK.v;
}
function use3D() { return S.gfx3d !== false && webglOK(); }
function V3(x, y, z) { return new THREE.Vector3(x, z, -y); }

// ---------- texturas procedurales ----------
function canvasTex(w, h, draw, repeat) {
  var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4; return t;
}
function noiseFill(g, w, h, base, n, cols, sz, seed) {
  var r = seeded(seed || 99); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (var i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; var s = sz * (0.5 + r()); g.fillRect(r() * w, r() * h, s, s); }
}
function tex3D() {
  if (tex3D.v) return tex3D.v;
  var T = {};
  // asfalto oscuro con grano
  T.asphalt = canvasTex(256, 256, function (g, w, h) {
    noiseFill(g, w, h, '#34373d', 9000, ['rgba(0,0,0,0.35)', 'rgba(255,255,255,0.07)', 'rgba(90,92,98,0.5)', 'rgba(20,20,22,0.5)'], 1.3, 11);
    var r = seeded(5); for (var i = 0; i < 30; i++) { var x = r() * w, y = r() * h, rr = 10 + r() * 30, gg = g.createRadialGradient(x, y, 0, x, y, rr); gg.addColorStop(0, r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.04)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  }, true);
  // césped de fieltro de maqueta, verde oliva
  T.felt = canvasTex(512, 512, function (g, w, h) {
    noiseFill(g, w, h, '#6b7d36', 1, ['#6b7d36'], 1, 1);
    var r = seeded(31);
    for (var b = 0; b < 40; b++) { var x = r() * w, y = r() * h, rr = 30 + r() * 80, gg = g.createRadialGradient(x, y, 0, x, y, rr); gg.addColorStop(0, r() < 0.5 ? 'rgba(60,80,20,0.35)' : 'rgba(150,165,80,0.3)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    var cols = ['#566a28', '#7a8e3e', '#8fa24c', '#4b5e22', '#a3b45e', '#677a30'];
    for (var i = 0; i < 26000; i++) { g.strokeStyle = cols[(r() * cols.length) | 0]; g.globalAlpha = 0.35 + r() * 0.5; g.lineWidth = 0.6 + r() * 0.7; var x0 = r() * w, y0 = r() * h, a = r() * 6.28, l = 1 + r() * 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); g.stroke(); }
    g.globalAlpha = 1;
  }, true);
  T.dirt = canvasTex(256, 256, function (g, w, h) {
    noiseFill(g, w, h, '#b59a6c', 5000, ['rgba(90,65,35,0.55)', 'rgba(235,220,185,0.6)', 'rgba(150,130,105,0.7)', 'rgba(120,95,60,0.5)'], 1.6, 7);
  }, true);
  T.wood = canvasTex(256, 64, function (g, w, h) {
    var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a5d36'); gr.addColorStop(1, '#5b3a1e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    var r = seeded(3); g.strokeStyle = 'rgba(40,22,8,0.35)'; for (var i = 0; i < 14; i++) { g.beginPath(); var y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 10, w * 0.6, y + (r() - 0.5) * 10, w, y); g.stroke(); }
  }, true);
  T.checker = canvasTex(64, 16, function (g, w, h) { for (var i = 0; i < 16; i++) for (var j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; g.fillRect(i * 4, j * 4, 4, 4); } });
  T.checker.magFilter = THREE.NearestFilter;
  // copa de árbol y arbustos: textura moteada
  T.leaf = canvasTex(128, 128, function (g, w, h) { noiseFill(g, w, h, '#ffffff', 3500, ['rgba(0,0,0,0.28)', 'rgba(255,255,255,0.5)', 'rgba(0,0,0,0.12)'], 2.2, 17); }, true);
  // pianos desgastados
  T.wear = canvasTex(128, 32, function (g, w, h) { noiseFill(g, w, h, '#ffffff', 900, ['rgba(70,60,55,0.35)', 'rgba(255,255,255,1)', 'rgba(120,110,100,0.3)'], 2, 23); }, true);
  return (tex3D.v = T);
}

// ---------- geometría a partir del trazado ----------
// cinta entre dos desplazamientos laterales del eje central
function trackRibbon(track, offA, offB, step, lift, keep, uvLen, colorFn) {
  var pos = [], uv = [], col = [], idx = [], n = track.n, vi = 0;
  for (var i = 0; i < n; i += step) {
    var j = Math.min(i + step, n), jj = j % n;
    if (keep && !(keep(i) && keep(jj))) continue;
    var a1 = edgePoint(track, i, offA), b1 = edgePoint(track, i, offB), a2 = edgePoint(track, jj, offA), b2 = edgePoint(track, jj, offB);
    var za1 = zAt(track, i, offA) + lift, zb1 = zAt(track, i, offB) + lift, za2 = zAt(track, jj, offA) + lift, zb2 = zAt(track, jj, offB) + lift;
    pos.push(a1[0], za1, -a1[1], b1[0], zb1, -b1[1], a2[0], za2, -a2[1], b2[0], zb2, -b2[1]);
    var u1 = i * SIM_DS / (uvLen || 1), u2 = j * SIM_DS / (uvLen || 1);
    uv.push(u1, 0, u1, 1, u2, 0, u2, 1);
    if (colorFn) { var c = colorFn(i); for (var q = 0; q < 4; q++) col.push(c[0], c[1], c[2]); }
    idx.push(vi, vi + 2, vi + 1, vi + 1, vi + 2, vi + 3); vi += 4;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (colorFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return faceUp(geo, idx);
}
// las cintas del suelo deben mirar hacia arriba (si no, la cara visible queda oculta)
function faceUp(geo, idx) {
  if (idx.length >= 3) {
    var p = geo.attributes.position.array, A = idx[0] * 3, B = idx[1] * 3, C = idx[2] * 3;
    var ux = p[B] - p[A], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vz = p[C + 2] - p[A + 2];
    var ny = uz * vx - ux * vz; // componente Y de (B-A) x (C-A)
    if (ny < 0) for (var i = 0; i < idx.length; i += 3) { var t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  }
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
// cinta a lo largo de un carril (desplazamientos respecto al propio carril)
function laneRibbon(track, L, dA, dB, lift, uvLen) {
  var pos = [], uv = [], idx = [], n = track.n, vi = 0;
  for (var i = 0; i <= n; i += 2) {
    var j = i % n, nx = -Math.sin(L.h[j]), ny = Math.cos(L.h[j]), z = L.z[j] + lift;
    pos.push(L.x[j] + nx * dA, z, -(L.y[j] + ny * dA), L.x[j] + nx * dB, z, -(L.y[j] + ny * dB));
    var u = i * SIM_DS / (uvLen || 1); uv.push(u, 0, u, 1);
    if (i > 0) { idx.push(vi - 2, vi, vi - 1, vi - 1, vi, vi + 1); }
    vi += 2;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return faceUp(geo, idx);
}
// pared vertical a lo largo de un desplazamiento (canto de pista, guardarraíl)
function wallRibbon(track, off, z0, z1, step, keep) {
  var pos = [], idx = [], n = track.n, vi = 0;
  for (var i = 0; i < n; i += step) {
    var j = Math.min(i + step, n) % n;
    if (keep && !(keep(i) && keep(j))) continue;
    var a = edgePoint(track, i, off), b = edgePoint(track, j, off), za = zAt(track, i, off), zb = zAt(track, j, off);
    pos.push(a[0], za + z0, -a[1], a[0], za + z1, -a[1], b[0], zb + z0, -b[1], b[0], zb + z1, -b[1]);
    idx.push(vi, vi + 2, vi + 1, vi + 1, vi + 2, vi + 3); vi += 4;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
function mesh3(geo, mat, cast, recv) { var m = new THREE.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = recv !== false; return m; }

// ---------- coches ----------
// ===================== COCHES 3D DETALLADOS =====================
// Carrocería de una pieza: secciones transversales a lo largo del coche (de cola a morro). Cada sección tiene
// bajos, taloneras, puerta, hombro (línea de cintura) y, en la zona del habitáculo, ventanillas y techo.
// Pasos de rueda recortados, aletas ensanchadas, morro y zaga redondeados. La decoración se pinta en una
// textura "desenrollada" (x a lo largo, arco de la sección a lo ancho) y los cristales son otra pieza del mismo
// mallado. Encima van alerón con perfil de ala, splitter, faldones, difusor, retrovisores, faros, llantas...
var CAR_GEO = {}, CAR_TEX = {};
var SEG_N = [2, 2, 3, 3, 2, 4, 3, 3], SEG_I = [0]; SEG_N.forEach(function (n, k) { SEG_I.push(SEG_I[k] + n); }); // índices de los puntos de control
var RING_H = SEG_I[8], RING = RING_H * 2; // media sección 0..22, anillo completo 44

// interpolación cúbica monótona (sin sobreoscilaciones) por puntos [u, valor]
function monoInterp(pts) {
  var n = pts.length, xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }), d = [], m = [];
  for (var i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } var a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { var t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  return function (x) {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    var k = 0; while (k < n - 2 && x > xs[k + 1]) k++;
    var hh = xs[k + 1] - xs[k], t = (x - xs[k]) / hh, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * hh * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * hh * m[k + 1];
  };
}
function smooth01(e0, e1, x) { var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
function gauss(x, s) { return Math.exp(-x * x / (2 * s * s)); }

// parámetros de forma por arquetipo (todo en fracciones de largo u ∈ [-0.5 cola, 0.5 morro] y de alto Hr)
function carShape(key, a) {
  var L = a.L * CAR3D, W = a.W * CAR3D;
  var race = ['gtf', 'gtm', 'wedge', 'p911gt', 'proto', 'p917', 'lmp', 'lmh', 'lmhnw', 'dtm', 'tcr', 'wrc', 'groupb', 'r5', 'stratos'].indexOf(key) >= 0;
  var proto = a.cab && a.cab.t === 'canopy';
  var tall = { truck: 1, raidtrk: 1, raid: 1 }[key];
  var Hr = Math.min(a.h * 2.05, a.W * (tall ? 1.15 : 0.88)) * CAR3D;
  if (proto) Hr = a.h * 2.1 * CAR3D;
  var wr = L * (tall ? 0.085 : key === 'mini' || key === 'fiat' ? 0.075 : 0.071), ww = W * (race ? 0.17 : 0.15);
  if (key === 'truck' || key === 'raidtrk') wr = L * 0.07;
  var cab = a.cab || { t: 'open', x: 0 };
  var x0 = cab.x0 != null ? cab.x0 : -0.2, x1 = cab.x1 != null ? cab.x1 : 0.05, ws = cab.ws || 0.12, rw = cab.rw != null ? cab.rw : 0.08;
  if (proto) { ws = Math.min(0.2, 0.5 - x1 - 0.18); rw = 0.12; }
  var open = cab.t === 'open';
  var belt = tall ? 0.56 : proto ? 0.66 : race ? 0.6 : 0.57, nose = tall ? 0.6 : proto ? 0.34 : race ? 0.36 : 0.42, tail = tall ? 0.62 : proto ? 0.6 : 0.56;
  if (open) { x0 = (cab.x || 0) - 0.16; x1 = (cab.x || 0) + 0.06; }
  return { L: L, W: W, Hr: Hr, wr: wr, ww: ww, race: race, proto: proto, tall: tall, open: open, x0: x0, x1: x1, ws: ws, rw: rw, belt: belt, nose: nose, tail: tail, clr: Hr * 0.055, cabW: proto ? cab.w * 0.9 : (cab.w || 0.75) * (tall ? 1.02 : 0.95) };
}

function buildBodyGeo(key, a, P) {
  var L = P.L, W = P.W, Hr = P.Hr, pr = a.prof, clr = P.clr;
  var wf = a.wf, wrr = a.wr, flare = P.race ? 0.08 : 0.035;
  var hwBase = function (u) {
    for (var q = 0; q < pr.length - 1; q++) if (u >= pr[q][0] && u <= pr[q + 1][0]) { var f = (u - pr[q][0]) / (pr[q + 1][0] - pr[q][0]); f = f * f * (3 - 2 * f); return (pr[q][1] + (pr[q + 1][1] - pr[q][1]) * f) * W / 2; }
    return pr[u < 0 ? 0 : pr.length - 1][1] * W / 2;
  };
  var hwF = function (u) { return hwBase(u) * (1 - flare) + W / 2 * flare * 2 * (gauss(u - wf, 0.07) + gauss(u - wrr, 0.075)) * 0.5 + hwBase(u) * flare * 0.0; };
  // línea de cintura con abombado sobre las ruedas (aletas marcadas)
  var fb = P.race ? 0.09 : 0.05;
  var beltBase = monoInterp(P.open
    ? [[-0.5, P.tail * Hr * 0.92], [P.x0 - 0.04, P.belt * Hr], [P.x1 + 0.08, P.belt * Hr * 0.96], [0.5, P.nose * Hr]]
    : [[-0.5, P.tail * Hr * 0.93], [P.x0 - P.rw, P.belt * Hr * 1.0], [P.x1 + P.ws, P.belt * Hr * 0.97], [0.36, P.belt * Hr * 0.82], [0.5, P.nose * Hr * 0.9]]);
  var zB = function (u) { return beltBase(u) + Hr * fb * (gauss(u - wf, 0.075) + 0.8 * gauss(u - wrr, 0.08)); };
  // línea central superior: capó, parabrisas, techo, luneta, maletero
  var crown = Hr * (P.tall ? 0.03 : 0.05);
  var topPts;
  if (P.open) topPts = [[-0.5, P.tail * Hr], [P.x0 - 0.04, P.belt * Hr + crown], [P.x0, P.belt * Hr + crown * 0.4], [P.x1, P.belt * Hr + crown * 0.4], [P.x1 + 0.08, P.belt * Hr + crown], [0.38, P.belt * Hr * 0.88], [0.5, P.nose * Hr]];
  else {
    var deck = P.tall ? P.belt * Hr + crown : P.belt * Hr * 1.04 + crown * 0.6;
    topPts = [[-0.5, P.tail * Hr], [P.x0 - P.rw, deck], [P.x0, Hr], [P.x1, Hr], [P.x1 + P.ws, P.belt * Hr * 0.98 + crown * 0.5], [0.4, P.nose * Hr + crown * 0.8 + (P.belt - P.nose) * Hr * 0.35], [0.5, P.nose * Hr]];
    if (P.x0 - P.rw <= -0.49) topPts.splice(0, 2, [-0.5, Hr * 0.97]);
    if (P.x1 + P.ws >= 0.47) topPts.splice(topPts.length - 3, 3, [0.5, Hr * 0.95]);
  }
  var Tc = monoInterp(topPts);
  // anchura del invernadero (ventanillas y techo)
  var gwF = function (u) { return hwBase(u) * P.cabW; };
  var greenG = function (u) { return P.open ? 0 : Math.max(0, Math.min(1, (Tc(u) - zB(u) - crown) / (Hr * 0.14))); };
  var NL = 72, rows = [], us = [];
  var eN = P.proto ? 0.03 : 0.035, eT = 0.022;
  for (var li = 0; li <= NL; li++) { var t = li / NL; us.push(-0.5 + t - 0.92 * Math.sin(2 * Math.PI * t) / (2 * Math.PI)); }
  var wheelZ = P.wr, rA = P.wr * 1.13;
  function section(u) {
    var hw = hwF(u), zb = zB(u), T = Tc(u), g = greenG(u), gw = gwF(u);
    var cp = [];
    cp.push([0, clr], [hw * 0.84, clr], [hw * 0.985, clr + (zb - clr) * 0.2], [hw, clr + (zb - clr) * 0.6], [hw * 0.955, zb]);
    // capó / maletero (g=0) frente a invernadero (g=1)
    var dz = T - zb;
    var hood = [[hw * 0.8, zb + dz * 0.42], [hw * 0.5, zb + dz * 0.82], [hw * 0.24, zb + dz * 0.97], [0, T]];
    var gh = [[Math.min(gw * 1.03, hw * 0.92), zb + dz * 0.03], [gw * 0.87, zb + dz * 0.74], [gw * 0.6, T - dz * 0.035], [0, T]];
    for (var k = 0; k < 4; k++) cp.push([hood[k][0] + (gh[k][0] - hood[k][0]) * g, hood[k][1] + (gh[k][1] - hood[k][1]) * g]);
    // muestreo Catmull-Rom con un número fijo de puntos por tramo
    var out = [];
    for (var s = 0; s < 8; s++) {
      var p0 = cp[Math.max(0, s - 1)], p1 = cp[s], p2 = cp[s + 1], p3 = cp[Math.min(8, s + 2)];
      for (var j = 0; j < SEG_N[s]; j++) {
        var tt = j / SEG_N[s], t2 = tt * tt, t3 = t2 * tt;
        var f = function (i) { return 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * tt + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3); };
        out.push([Math.max(0, f(0)), f(1)]);
      }
    }
    out.push([0, T]);
    // pasos de rueda: la parte exterior baja de la carrocería sube siguiendo un arco sobre cada rueda
    [wf, wrr].forEach(function (wu) {
      var dx = (u - wu) * L; if (Math.abs(dx) >= rA) return;
      var az = wheelZ + Math.sqrt(rA * rA - dx * dx);
      az = Math.min(az, zb - Hr * 0.05);
      for (var q = 1; q <= SEG_I[4] - 1; q++) if (out[q][0] > hw * 0.5 && out[q][1] < az) out[q][1] = az;
    });
    for (var q2 = 1; q2 <= SEG_I[4]; q2++) if (out[q2][1] < out[q2 - 1][1] && out[q2][0] > hw * 0.5) out[q2][1] = out[q2 - 1][1];
    // morro y zaga redondeados
    var sh = 1, zc = clr + (T - clr) * 0.4;
    if (u > 0.5 - eN) { var qn = (u - (0.5 - eN)) / eN; sh = Math.sqrt(Math.max(0, 1 - qn * qn)); }
    if (u < -0.5 + eT) { var qt = ((-0.5 + eT) - u) / eT; sh = Math.sqrt(Math.max(0, 1 - qt * qt)); zc = clr + (T - clr) * 0.45; }
    if (sh < 1) out = out.map(function (p) { return [p[0] * (0.12 + 0.88 * sh), zc + (p[1] - zc) * (0.25 + 0.75 * sh)]; });
    return out;
  }
  // tabla de arco de referencia (en el centro del habitáculo) para las coordenadas v de la textura
  var refU = P.open ? 0 : (P.x0 + P.x1) / 2, refS = section(refU), arc = [0];
  for (var i = 1; i <= RING_H; i++) arc.push(arc[i - 1] + Math.hypot(refS[i][0] - refS[i - 1][0], refS[i][1] - refS[i - 1][1]));
  var half = arc[RING_H], perim = half * 2, V = [];
  for (i = 0; i <= RING; i++) V.push(i <= RING_H ? arc[i] / perim : (perim - arc[RING - i]) / perim);
  var pos = [], uv = [], grid = [];
  for (li = 0; li <= NL; li++) {
    var u = us[li], sec = section(u), x = u * L;
    for (var j = 0; j <= RING; j++) {
      var pj = j <= RING_H ? sec[j] : sec[RING - j], side = j <= RING_H ? 1 : -1;
      pos.push(x, pj[1], side * pj[0]); uv.push(u + 0.5, V[j]);
    }
  }
  var C = RING + 1, paintI = [], glassI = [];
  var segOf = function (j) { return j < RING_H ? j : RING - 1 - j; };
  for (li = 0; li < NL; li++) for (j = 0; j < RING; j++) {
    var a0 = li * C + j, a1 = a0 + 1, b0 = a0 + C, b1 = b0 + 1;
    var um = (us[li] + us[li + 1]) / 2, k = segOf(j), glass = false;
    if (!P.open && greenG(um) > 0.55) {
      if (k >= SEG_I[5] && k < SEG_I[6] && um > P.x0 - P.rw * 0.55 && um < P.x1 + P.ws * 0.3) {
        glass = true;
        if (P.x1 - P.x0 > 0.3 && Math.abs(um - (P.x0 + P.x1) / 2 - 0.02) < 0.012) glass = false; // pilar B
        if (k === SEG_I[5] && P.race) glass = um > P.x0 - P.rw * 0.2 && um < P.x1 + P.ws * 0.1;
      }
      if (k >= SEG_I[6] && um > P.x1 + P.ws * 0.2 && um < P.x1 + P.ws * 0.95) glass = true;        // parabrisas
      if (k >= SEG_I[6] && um < P.x0 - P.rw * 0.08 && um > P.x0 - P.rw * 0.92 && !P.tall) glass = true; // luneta
      if (P.proto && k >= SEG_I[6] - 1 && um > P.x0 && um < P.x1 + P.ws * 0.95) glass = true;      // burbuja de prototipo
    }
    (glass ? glassI : paintI).push(a0, b0, a1, a1, b0, b1);
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(paintI.concat(glassI)); geo.addGroup(0, paintI.length, 0); geo.addGroup(paintI.length, glassI.length, 1);
  geo.computeVertexNormals();
  // el giro de los triángulos debe dejar la normal hacia fuera (comprobación en el punto más alto)
  var nrm = geo.getAttribute('normal'), topIdx = Math.floor(NL / 2) * C + RING_H;
  if (nrm.getY(topIdx) < 0) { var ix = geo.index.array; for (var w = 0; w < ix.length; w += 3) { var tmp = ix[w + 1]; ix[w + 1] = ix[w + 2]; ix[w + 2] = tmp; } geo.computeVertexNormals(); }
  // piezas que siguen la superficie (faros, pilotos): copia de un trozo del mallado algo separada
  function patch(uA, uB, jA, jB, off) {
    var rs = []; for (var r = 0; r <= NL; r++) if (us[r] >= uA && us[r] <= uB) rs.push(r);
    if (rs.length < 2) { var best = 0; for (r = 0; r <= NL; r++) if (Math.abs(us[r] - (uA + uB) / 2) < Math.abs(us[best] - (uA + uB) / 2)) best = r; rs = [Math.max(0, best - 1), Math.min(NL, best + 1)]; }
    var P2 = [], UV = [], I2 = [], nr = geo.getAttribute('normal'), ps = geo.getAttribute('position'), cols = jB - jA + 1;
    rs.forEach(function (r, ri) { for (var jj = jA; jj <= jB; jj++) { var id = r * C + jj; P2.push(ps.getX(id) + nr.getX(id) * off, ps.getY(id) + nr.getY(id) * off, ps.getZ(id) + nr.getZ(id) * off); UV.push(ri / (rs.length - 1), (jj - jA) / (jB - jA)); } });
    for (var ri = 0; ri < rs.length - 1; ri++) for (var c = 0; c < cols - 1; c++) { var q0 = ri * cols + c, q1 = q0 + 1, q2 = q0 + cols, q3 = q2 + 1; I2.push(q0, q2, q1, q1, q2, q3); }
    var g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g2.setIndex(I2); g2.computeVertexNormals();
    var n2 = g2.getAttribute('normal'), mid = Math.floor(P2.length / 6); if (n2.getX(mid) * nr.getX(rs[0] * C + jA) + n2.getY(mid) * nr.getY(rs[0] * C + jA) + n2.getZ(mid) * nr.getZ(rs[0] * C + jA) < 0) { var ii = g2.index.array; for (var w2 = 0; w2 < ii.length; w2 += 3) { var t2 = ii[w2 + 1]; ii[w2 + 1] = ii[w2 + 2]; ii[w2 + 2] = t2; } g2.computeVertexNormals(); }
    return g2;
  }
  return { geo: geo, perim: perim, V: V, hw: hwF, zB: zB, T: Tc, gw: gwF, green: greenG, patch: patch, C: C, NL: NL };
}

// ---------- texturas ----------
function rrPath(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function tinyText(g, txt, weight, size, x, y, maxW) {
  g.save(); g.translate(x, y); var k = size / 64; g.scale(k, k); g.font = weight + ' 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (maxW) g.fillText(txt, 0, 0, maxW / k); else g.fillText(txt, 0, 0); g.restore();
}
function lumHex(hex) { var n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; }
var SPONSORS = ['VELOX', 'NITRA', 'KOPPA', 'ZENTRO', 'AURIS', 'TORQ', 'MAREA', 'FLUX', 'OLIVA', 'CIRRO', 'BRAVA', 'SOLAR'];

function liveryTexture(car, key, a, P, B) {
  var lv = LIVERY[car.id], pat = lv[1], c1 = lv[2], c2 = lv[3] || '#ffffff', c3 = lv[4] || '#111111', num = lv[5];
  var cu = (car === (S.owned && S.owned[S.active] && CARS[S.owned[S.active].id]) && S.owned[S.active].custom) || null;
  var L = P.L, perim = B.perim, TW, TH;
  if (perim > L) { TH = 1024; TW = Math.round(1024 * L / perim); } else { TW = 1024; TH = Math.round(1024 * perim / L); }
  TW = Math.max(256, TW); TH = Math.max(256, TH);
  var cvs = document.createElement('canvas'); cvs.width = TW; cvs.height = TH; var g = cvs.getContext('2d');
  var sx = TW / L, sy = TH / perim;
  // espacio de dibujo: x a lo largo (m), yy = arco desde el centro del techo (+ derecha)
  var W2 = function () { g.setTransform(sx, 0, 0, sy, TW / 2, TH / 2); };
  W2();
  var yy = function (j) { return perim / 2 - B.V[j] * perim; }; // índice de anillo (lado derecho) → yy
  var yS = yy(SEG_I[4]), yR = yy(SEG_I[2]), yD = yy(SEG_I[3]), yF = yy(SEG_I[1]), yBot = perim / 2;
  var X0 = -L / 2, X1 = L / 2, xc = (P.x0 + P.x1) / 2 * L, xW = (P.x1 + P.ws) * L, xR = (P.x0 - P.rw) * L;
  g.fillStyle = c1; g.fillRect(X0, -perim / 2, L, perim);
  // ----- decoración (equivalente en 3D de los dibujos 2D) -----
  var Y = yS; // ancho visible desde arriba
  function band(x0b, x1b, ya, yb, col) { g.fillStyle = col; g.fillRect(x0b, ya, x1b - x0b, yb - ya); g.fillRect(x0b, -yb, x1b - x0b, yb - ya); }
  g.fillStyle = c2;
  if (pat === 'stripes') { var sw = P.W * 0.07; g.fillRect(X0, -sw * 1.8, L, sw); g.fillRect(X0, sw * 0.8, L, sw); }
  else if (pat === 'side') { band(X0, X1, (yS + yD) / 2 - P.Hr * 0.1, (yS + yD) / 2 + P.Hr * 0.12, c2); band(X0, X1, (yS + yD) / 2 + P.Hr * 0.12, (yS + yD) / 2 + P.Hr * 0.16, c3); }
  else if (pat === 'hood') { g.fillRect(xW + L * 0.01, -Y * 0.8, X1 - xW, Y * 1.6); }
  else if (pat === 'nose') { g.beginPath(); g.moveTo(L * 0.22, -perim / 2); g.lineTo(X1, -perim / 2); g.lineTo(X1, perim / 2); g.lineTo(L * 0.22, perim / 2); g.lineTo(L * 0.22, Y); g.quadraticCurveTo(L * 0.36, 0, L * 0.22, -Y); g.closePath(); g.fill(); g.fillStyle = c3; g.fillRect(L * 0.25, -P.W * 0.04, L * 0.3, P.W * 0.08); }
  else if (pat === 'split') {
    g.beginPath(); g.moveTo(L * 0.05, -perim / 2); g.lineTo(L * 0.05, -Y); g.lineTo(-L * 0.12, Y); g.lineTo(-L * 0.12, perim / 2); g.lineTo(X1, perim / 2); g.lineTo(X1, -perim / 2); g.closePath(); g.fill();
    g.fillStyle = c3; g.beginPath(); g.moveTo(L * 0.05, -perim / 2); g.lineTo(L * 0.1, -perim / 2); g.lineTo(L * 0.1, -Y); g.lineTo(-L * 0.07, Y); g.lineTo(-L * 0.07, perim / 2); g.lineTo(-L * 0.12, perim / 2); g.lineTo(-L * 0.12, Y); g.lineTo(L * 0.05, -Y); g.closePath(); g.fill();
  }
  else if (pat === 'diag') {
    g.beginPath(); g.moveTo(-L * 0.05, -perim / 2); g.lineTo(L * 0.2, -perim / 2); g.lineTo(L * 0.2, -Y); g.lineTo(L * 0.02, Y); g.lineTo(L * 0.02, perim / 2); g.lineTo(-L * 0.23, perim / 2); g.lineTo(-L * 0.23, Y); g.lineTo(-L * 0.05, -Y); g.closePath(); g.fill();
    g.fillStyle = c3; g.beginPath(); g.moveTo(L * 0.24, -perim / 2); g.lineTo(L * 0.3, -perim / 2); g.lineTo(L * 0.3, -Y); g.lineTo(L * 0.12, Y); g.lineTo(L * 0.12, perim / 2); g.lineTo(L * 0.06, perim / 2); g.lineTo(L * 0.06, Y); g.lineTo(L * 0.24, -Y); g.closePath(); g.fill();
  }
  else if (pat === 'tri' || pat === 'martini') {
    var cols = pat === 'martini' ? ['#69b3e7', c2, c3] : [c2, c3, c2];
    cols.forEach(function (c, k) { var o = k * P.Hr * 0.12; [1, -1].forEach(function (sd) { g.fillStyle = c; g.beginPath(); g.moveTo(X0, sd * (yD + P.Hr * 0.05 - o)); g.lineTo(X1, sd * (yS - P.Hr * 0.05 - o)); g.lineTo(X1, sd * (yS - P.Hr * 0.13 - o)); g.lineTo(X0, sd * (yD - P.Hr * 0.03 - o)); g.closePath(); g.fill(); }); });
  }
  else if (pat === 'chevron') { g.beginPath(); g.moveTo(X1, -perim / 2); g.lineTo(L * 0.05, -perim / 2); g.lineTo(L * 0.05, -Y); g.lineTo(L * 0.3, 0); g.lineTo(L * 0.05, Y); g.lineTo(L * 0.05, perim / 2); g.lineTo(X1, perim / 2); g.closePath(); g.fill(); g.fillStyle = c3; g.fillRect(X0, -P.W * 0.03, L * 0.55, P.W * 0.06); }
  else if (pat === 'gulf') { g.fillRect(X0, -P.W * 0.2, L, P.W * 0.4); g.fillStyle = c3; g.fillRect(X0, -P.W * 0.22, L, P.W * 0.025); g.fillRect(X0, P.W * 0.195, L, P.W * 0.025); band(X0, X1, (yS + yD) / 2 - P.Hr * 0.06, (yS + yD) / 2 + P.Hr * 0.06, c2); }
  else if (pat === 'roof') { g.fillRect(P.x0 * L, -perim / 2, (P.x1 - P.x0) * L, perim); g.fillStyle = c1; g.fillRect(P.x0 * L, -perim / 2, (P.x1 - P.x0) * L, perim / 2 - yS * 1.02); g.fillRect(P.x0 * L, yS * 1.02, (P.x1 - P.x0) * L, perim / 2 - yS * 1.02); }
  else if (pat === 'stars') { for (var st = 0; st < 6; st++) { g.beginPath(); g.arc(-L * 0.25 + st * L * 0.06, (st % 2 ? -1 : 1) * Y * 0.6, P.W * 0.05, 0, 7); g.fill(); } }
  else if (pat === 'checker') { var cs = L * 0.035; for (var ci = 0; ci < 10; ci++) for (var cj = -6; cj < 6; cj++) if ((ci + cj + 12) % 2) g.fillRect(-L * 0.05 + ci * cs, cj * cs, cs, cs); }
  else if (pat === 'pin') { g.strokeStyle = c2; g.lineWidth = P.W * 0.012; rrPath(g, X0 + L * 0.06, -Y * 0.85, L * 0.86, Y * 1.7, L * 0.08); g.stroke(); }
  // marco del techo en color c2 (como en el 2D 'roof') o negro brillante en GT modernos
  // ----- bajos, taloneras, morro -----
  g.fillStyle = '#0d0e10'; g.fillRect(X0, yF, L, perim / 2 - yF); g.fillRect(X0, -perim / 2, L, perim / 2 - yF);
  if (P.race) { g.fillStyle = '#1b1c1f'; g.fillRect(X0, yR - P.Hr * 0.02, L, yF - yR + P.Hr * 0.02); g.fillRect(X0, -yF, L, yF - yR + P.Hr * 0.02); }
  // suciedad y polvo en la parte baja
  var dg = g.createLinearGradient(0, yD, 0, yF); dg.addColorStop(0, 'rgba(90,70,45,0)'); dg.addColorStop(1, 'rgba(90,70,45,.35)');
  g.fillStyle = dg; g.fillRect(X0, yD, L, yF - yD); var dg2 = g.createLinearGradient(0, -yD, 0, -yF); dg2.addColorStop(0, 'rgba(90,70,45,0)'); dg2.addColorStop(1, 'rgba(90,70,45,.35)'); g.fillStyle = dg2; g.fillRect(X0, -yF, L, yF - yD);
  // toma de aire frontal y parrilla
  g.fillStyle = '#0a0a0b'; rrPath(g, X1 - L * 0.018, -Y * 0.75, L * 0.03, Y * 1.5, L * 0.004); g.fill();
  g.fillStyle = '#0a0a0b'; g.fillRect(X1 - L * 0.012, -perim / 2, L * 0.02, perim / 2 - yS * 1.2); g.fillRect(X1 - L * 0.012, yS * 1.2, L * 0.02, perim / 2 - yS * 1.2);
  g.strokeStyle = 'rgba(160,160,165,.35)'; g.lineWidth = L * 0.0012; for (var gx = 0; gx < 6; gx++) { g.beginPath(); g.moveTo(X1 - L * 0.016 + gx * L * 0.003, -Y * 0.7); g.lineTo(X1 - L * 0.016 + gx * L * 0.003, Y * 0.7); g.stroke(); }
  // ----- juntas de paneles -----
  g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = L * 0.0016; g.lineCap = 'round';
  var line = function (pts) { g.beginPath(); pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); };
  if (!P.open) [1, -1].forEach(function (sd) {
    var dA = (P.x1 + P.ws * 0.15) * L, dB = (P.x0 + (P.x1 - P.x0) * (P.x1 - P.x0 > 0.3 ? 0.45 : 0.05)) * L;
    line([[dA, sd * yS * 1.03], [dA + L * 0.008, sd * yR], [dB, sd * yR], [dB - L * 0.004, sd * yS * 1.03]]);
    if (P.x1 - P.x0 > 0.3) line([[dB - L * 0.004, sd * yS * 1.03], [P.x0 * L - L * 0.04, sd * yS * 1.03], [P.x0 * L - L * 0.03, sd * yR], [dB, sd * yR]]);
    // manilla
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(dB + L * 0.02, sd * (yS * 1.1) - (sd > 0 ? 0 : P.Hr * 0.03), L * 0.022, P.Hr * 0.03);
    // rejillas de las aletas delanteras (salida de aire del paso de rueda)
    if (P.race) { g.fillStyle = 'rgba(8,8,10,.85)'; for (var lv2 = 0; lv2 < 5; lv2++) g.fillRect(a.wf * L - L * 0.05 + lv2 * L * 0.012, sd > 0 ? yS * 0.55 : -yS * 0.55 - P.W * 0.1, L * 0.006, P.W * 0.1); }
  });
  // capó con su contorno, cierres y salidas de aire
  if (!P.open) {
    var hx = xW + L * 0.035;
    g.beginPath(); g.moveTo(hx, -Y * 0.72); g.quadraticCurveTo(X1 - L * 0.02, -Y * 0.8, X1 - L * 0.03, 0); g.quadraticCurveTo(X1 - L * 0.02, Y * 0.8, hx, Y * 0.72); g.closePath(); g.stroke();
    g.fillStyle = '#c9cdd3'; [[X1 - L * 0.06, -Y * 0.45], [X1 - L * 0.06, Y * 0.45]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], L * 0.005, 0, 7); g.fill(); });
    if (a.vents === 'hood' || P.race) { g.fillStyle = 'rgba(8,8,10,.82)'; [1, -1].forEach(function (sd) { rrPath(g, hx + L * 0.02, sd * Y * 0.28 - P.W * 0.06, L * 0.09, P.W * 0.12, L * 0.006); g.fill(); }); g.strokeStyle = 'rgba(120,120,125,.4)'; g.lineWidth = L * 0.001; [1, -1].forEach(function (sd) { for (var vl = 0; vl < 7; vl++) { g.beginPath(); g.moveTo(hx + L * 0.025 + vl * L * 0.012, sd * Y * 0.28 - P.W * 0.05); g.lineTo(hx + L * 0.025 + vl * L * 0.012, sd * Y * 0.28 + P.W * 0.05); g.stroke(); } }); }
    // tapa del maletero / capó motor
    g.strokeStyle = 'rgba(0,0,0,.38)'; g.lineWidth = L * 0.0016; rrPath(g, X0 + L * 0.03, -Y * 0.66, xR - X0 - L * 0.05 + L * 0.03, Y * 1.32, L * 0.01); g.stroke();
    if (a.vents === 'engine') { g.fillStyle = 'rgba(8,8,10,.8)'; for (var e = 0; e < 6; e++) g.fillRect(X0 + L * 0.05 + e * L * 0.022, -Y * 0.4, L * 0.01, Y * 0.8); }
    // tapón de gasolina
    g.fillStyle = '#b9bec5'; g.beginPath(); g.arc(P.x0 * L - L * 0.02, -yS * 0.92, L * 0.009, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.stroke();
    // franja parasol del parabrisas
    g.fillStyle = '#0b0c0e'; g.fillRect(P.x1 * L - L * 0.01, -yS, P.ws * L * 0.26, yS * 2);
    g.save(); g.translate(P.x1 * L + P.ws * L * 0.12, 0); g.rotate(Math.PI / 2); g.fillStyle = '#f2f2f2'; tinyText(g, 'SLOT RACING', '900', P.ws * L * 0.16, 0, 0, yS * 1.7); g.restore();
  }
  if (P.open) { g.fillStyle = '#121315'; rrPath(g, P.x0 * L, -yS * 0.72, (P.x1 - P.x0) * L, yS * 1.44, L * 0.025); g.fill(); g.strokeStyle = '#3a2a1c'; g.lineWidth = L * 0.006; g.stroke(); }
  // ----- dorsales -----
  var light = lumHex(c1) > 0.55;
  function roundel(x, y, r, rot) {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = '#fbfbf8'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.lineWidth = r * 0.1; g.strokeStyle = light ? '#111' : c2; g.stroke();
    g.fillStyle = '#111'; tinyText(g, String(num), '900', r * 1.3, 0, r * 0.08, r * 1.7); g.restore();
  }
  function plate(x, y, w, h, rot) {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = '#fbfbf8'; rrPath(g, -w / 2, -h / 2, w, h, h * 0.15); g.fill();
    g.fillStyle = '#111'; tinyText(g, String(num), '900', h * 0.9, 0, h * 0.06, w * 0.9); g.restore();
  }
  if (!P.open) {
    var dx = (P.x0 + (P.x1 + P.ws * 0.2 - P.x0) * 0.55) * L, dyy = (yS + yR) / 2, rr = Math.min((yR - yS) * 0.42, L * 0.06);
    roundel(dx, dyy, rr, 0); roundel(dx, -dyy, rr, Math.PI);
    if (!P.proto) plate(xc, 0, Math.min((P.x1 - P.x0) * L * 0.42, L * 0.085), Y * 0.62, Math.PI / 2);
    else plate(X1 - L * 0.1, 0, L * 0.06, Y * 0.5, Math.PI / 2);
  } else plate(X1 - L * 0.14, 0, L * 0.06, Y * 0.6, Math.PI / 2);
  // ----- patrocinadores inventados -----
  var rnd = seeded(car.id * 31 + 7), sp = function () { return SPONSORS[Math.floor(rnd() * SPONSORS.length)]; };
  function decal(x, y, w, h, rot, txt, bg, fg) {
    g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = bg; rrPath(g, -w / 2, -h / 2, w, h, h * 0.18); g.fill();
    g.fillStyle = fg; tinyText(g, txt, 'italic 900', h * 0.78, 0, h * 0.05, w * 0.88); g.restore();
  }
  var dbg = light ? '#16171a' : '#f6f6f4', dfg = light ? '#f6f6f4' : '#16171a', acc = ['#e10600', '#1e57b8', '#f5b800', '#0a8a43'][car.id % 4];
  if (!P.open) {
    [1, -1].forEach(function (sd) {
      var rot = sd > 0 ? 0 : Math.PI, ymid = sd * (yS + yR) / 2;
      decal(a.wf * L - L * 0.005, ymid - sd * P.Hr * 0.02, L * 0.09, P.Hr * 0.11, rot, sp(), dbg, acc);
      decal(a.wr * L + L * 0.02, ymid + sd * P.Hr * 0.03, L * 0.1, P.Hr * 0.1, rot, sp(), acc, '#fff');
      decal(dx, sd * (yR - P.Hr * 0.04), L * 0.11, P.Hr * 0.07, rot, sp(), dbg, dfg);
    });
    decal(X1 - L * 0.12, 0, Y * 0.9, L * 0.03, Math.PI / 2, sp(), dbg, acc);
    decal(X0 + L * 0.05, 0, Y * 0.8, L * 0.025, Math.PI / 2, sp(), acc, '#fff');
    // pegatina de categoría y bandera junto al parabrisas
    g.fillStyle = '#ffd400'; g.fillRect(xW - L * 0.02, yS * 0.98, L * 0.02, P.Hr * 0.06); g.fillStyle = '#1f6f3a'; g.fillRect(xW - L * 0.02, -yS * 0.98 - P.Hr * 0.06, L * 0.02, P.Hr * 0.06);
    // ganchos de remolque (flechas)
    g.fillStyle = '#ff2d16'; [[X1 - L * 0.025, -Y * 0.55, 1], [X0 + L * 0.022, Y * 0.5, -1]].forEach(function (p) { g.beginPath(); g.moveTo(p[0] + p[2] * L * 0.012, p[1]); g.lineTo(p[0], p[1] - P.W * 0.03); g.lineTo(p[0], p[1] + P.W * 0.03); g.closePath(); g.fill(); });
  }
  // brillo/sombra suave de volumen (oclusión en los bajos y junto a los cristales)
  var og = g.createLinearGradient(0, yS, 0, yS * 1.25); og.addColorStop(0, 'rgba(0,0,0,.18)'); og.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = og; g.fillRect(X0, yS, L, yS * 0.25);
  var og2 = g.createLinearGradient(0, -yS, 0, -yS * 1.25); og2.addColorStop(0, 'rgba(0,0,0,.18)'); og2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = og2; g.fillRect(X0, -yS * 1.25, L, yS * 0.25);
  var tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}

var WHEEL_TEX = {};
function rimTexture(style, col) {
  var k = style + col; if (WHEEL_TEX[k]) return WHEEL_TEX[k];
  var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'), R0 = 128;
  g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, 256, 256);
  // disco de freno y pinza
  var dg = g.createRadialGradient(R0, R0, 20, R0, R0, 100); dg.addColorStop(0, '#6d7076'); dg.addColorStop(1, '#4a4d52');
  g.fillStyle = dg; g.beginPath(); g.arc(R0, R0, 98, 0, 7); g.fill();
  g.strokeStyle = 'rgba(30,30,32,.6)'; g.lineWidth = 2; for (var i = 0; i < 24; i++) { var an = i / 24 * Math.PI * 2; g.beginPath(); g.arc(R0 + Math.cos(an) * 80, R0 + Math.sin(an) * 80, 2.5, 0, 7); g.stroke(); }
  g.fillStyle = '#d0201a'; g.save(); g.translate(R0, R0); g.rotate(-2.2); rrPath(g, 62, -30, 34, 60, 8); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.restore();
  // radios
  g.save(); g.translate(R0, R0);
  var n = style === 'classic' ? 8 : style === 'rally' ? 6 : 10;
  for (i = 0; i < n; i++) {
    g.save(); g.rotate(i / n * Math.PI * 2);
    g.fillStyle = col; g.beginPath();
    if (style === 'classic') { g.moveTo(-9, 24); g.lineTo(9, 24); g.lineTo(14, 112); g.lineTo(-14, 112); }
    else if (style === 'rally') { g.moveTo(-15, 22); g.lineTo(15, 22); g.lineTo(22, 112); g.lineTo(-22, 112); }
    else { g.moveTo(-6, 26); g.lineTo(6, 26); g.lineTo(11, 112); g.lineTo(3, 112); g.lineTo(0, 70); g.lineTo(-3, 112); g.lineTo(-11, 112); }
    g.closePath(); g.fill(); g.restore();
  }
  // buje, tuerca central y aro
  g.fillStyle = col; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill();
  g.fillStyle = style === 'classic' ? '#c9ced4' : '#d4a017'; g.beginPath(); for (i = 0; i < 6; i++) { var a2 = i / 6 * Math.PI * 2; g.lineTo(Math.cos(a2) * 14, Math.sin(a2) * 14); } g.closePath(); g.fill();
  g.lineWidth = 12; g.strokeStyle = col; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.stroke();
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(0, 0, 123, 0, 7); g.stroke();
  g.restore();
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; WHEEL_TEX[k] = t; return t;
}
function tyreTexture() {
  if (WHEEL_TEX.tyre) return WHEEL_TEX.tyre;
  var c = document.createElement('canvas'); c.width = 256; c.height = 64; var g = c.getContext('2d');
  g.fillStyle = '#17181a'; g.fillRect(0, 0, 256, 64);
  // flanco con letras (marca inventada) y banda de rodadura lisa con algo de goma pegada
  g.fillStyle = '#26272a'; g.fillRect(0, 18, 256, 28);
  g.fillStyle = 'rgba(230,230,225,.55)'; g.font = 'bold 6px sans-serif';
  for (var i = 0; i < 2; i++) { g.fillText('SLOTGRIP', i * 128 + 10, 9); g.fillText('SLOTGRIP', i * 128 + 74, 61); }
  for (i = 0; i < 300; i++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.35).toFixed(2) + ')'; g.fillRect(Math.random() * 256, 18 + Math.random() * 28, 2 + Math.random() * 5, 1); }
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; WHEEL_TEX.tyre = t; return t;
}
function lightTexture(kind) {
  var k = 'L' + kind; if (WHEEL_TEX[k]) return WHEEL_TEX[k];
  var c = document.createElement('canvas'); c.width = 128; c.height = 64; var g = c.getContext('2d');
  if (kind === 'tail') {
    g.fillStyle = '#2a0604'; g.fillRect(0, 0, 128, 64);
    var tg = g.createLinearGradient(0, 0, 128, 0); tg.addColorStop(0, '#ff3a22'); tg.addColorStop(1, '#c81408'); g.fillStyle = tg; rrPath(g, 6, 8, 116, 48, 10); g.fill();
    g.fillStyle = '#ffd0c8'; for (var i = 0; i < 4; i++) g.fillRect(14, 14 + i * 11, 100, 3);
  } else {
    g.fillStyle = '#16181b'; g.fillRect(0, 0, 128, 64);
    var hg = g.createLinearGradient(0, 0, 0, 64); hg.addColorStop(0, '#3b3f45'); hg.addColorStop(1, '#16181b'); g.fillStyle = hg; g.fillRect(0, 0, 128, 64);
    if (kind === 'round') { [[32, 32, 22], [96, 32, 22]].forEach(function (p) { g.fillStyle = '#c9ccd1'; g.beginPath(); g.arc(p[0], p[1], p[2], 0, 7); g.fill(); g.fillStyle = '#fff7e0'; g.beginPath(); g.arc(p[0], p[1], p[2] * 0.78, 0, 7); g.fill(); }); }
    else { g.fillStyle = '#fff6dc'; g.fillRect(6, 8, 116, 6); [[30, 38], [62, 38], [94, 38]].forEach(function (p) { g.fillStyle = '#9aa0a8'; g.beginPath(); g.arc(p[0], p[1], 13, 0, 7); g.fill(); g.fillStyle = '#fffbe9'; g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.fill(); }); }
  }
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; WHEEL_TEX[k] = t; return t;
}
function contactShadowTex() {
  if (WHEEL_TEX.shadow) return WHEEL_TEX.shadow;
  var c = document.createElement('canvas'); c.width = 128; c.height = 64; var g = c.getContext('2d');
  var rg = g.createRadialGradient(64, 32, 4, 64, 32, 62); rg.addColorStop(0, 'rgba(0,0,0,.75)'); rg.addColorStop(0.55, 'rgba(0,0,0,.45)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.setTransform(1, 0, 0, 0.5, 0, 16); g.fillStyle = rg; g.fillRect(0, -32, 128, 128);
  var t = new THREE.CanvasTexture(c); WHEEL_TEX.shadow = t; return t;
}

// perfil de ala (NACA invertido: genera carga hacia abajo), extruido a lo ancho
function airfoilGeo(chord, span, thick, camber, aoa) {
  var sh = new THREE.Shape(), N = 14, up = [], lo = [];
  for (var i = 0; i <= N; i++) {
    var x = (1 - Math.cos(i / N * Math.PI)) / 2, yt = 5 * thick * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1036 * x * x * x * x);
    var yc = x < 0.4 ? camber / 0.16 * (0.8 * x - x * x) : camber / 0.36 * (0.2 + 0.8 * x - x * x);
    up.push([(0.5 - x) * chord, (-yc + yt) * chord]); lo.push([(0.5 - x) * chord, (-yc - yt) * chord]);
  }
  sh.moveTo(up[0][0], up[0][1]); for (i = 1; i <= N; i++) sh.lineTo(up[i][0], up[i][1]); for (i = N; i >= 0; i--) sh.lineTo(lo[i][0], lo[i][1]);
  var g = new THREE.ExtrudeGeometry(sh, { depth: span, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -span / 2); g.rotateZ(-aoa); return g;
}
function plateGeo(len, h, th, slant) { var s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2 - slant, h); s.lineTo(-len / 2 + h * 0.15, h); s.closePath(); var g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); return g; }
function swanNeckGeo(x0, y0, x1, y1, th, w) {
  var pts = [], N = 10, s = new THREE.Shape();
  for (var i = 0; i <= N; i++) { var t = i / N, cx = x0 - (x1 - x0) * 0.9, cy = y1 + (y1 - y0) * 0.35; pts.push([(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y1]); }
  s.moveTo(pts[0][0] - w, pts[0][1]); pts.forEach(function (p) { s.lineTo(p[0] - w * 0.5, p[1] + w * 0.3); }); for (i = N; i >= 0; i--) s.lineTo(pts[i][0] + w * 0.5, pts[i][1] - w * 0.3); s.closePath();
  var g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); return g;
}

function carModel(car) {
  var lv = LIVERY[car.id], key = lv[0], a = ARCH[key];
  if (a.open && key !== 'roadster') return openWheelModel(car, lv, a, key);
  var P = carShape(key, a), L = P.L, W = P.W, Hr = P.Hr;
  var G = CAR_GEO[key];
  if (!G) {
    G = CAR_GEO[key] = { B: buildBodyGeo(key, a, P) };
    var B = G.B;
    // luces sobre la superficie
    G.headL = B.patch(0.43, 0.493, SEG_I[3] + 1, SEG_I[5], 0.0006);
    G.headR = B.patch(0.43, 0.493, RING - SEG_I[5], RING - SEG_I[3] - 1, 0.0006);
    G.tailL = B.patch(-0.5, -0.483, SEG_I[3] + 1, SEG_I[4] + 1, 0.0006);
    G.tailR = B.patch(-0.5, -0.483, RING - SEG_I[4] - 1, RING - SEG_I[3] - 1, 0.0006);
    // ruedas: neumático torneado con flancos redondeados
    var wr = P.wr, ww = P.ww, prf = [];
    for (var i = 0; i <= 12; i++) { var t = i / 12, an = -Math.PI / 2 + t * Math.PI; prf.push(new THREE.Vector2(wr * 0.7 + (wr * 0.3) * (0.82 + 0.18 * Math.cos(an)) * (Math.abs(Math.sin(an)) > 0.9 ? 1 : 1), ww / 2 * Math.sin(an))); }
    prf = [new THREE.Vector2(wr * 0.66, -ww / 2)].concat(prf.map(function (p, k) { var tt = k / 12, ang = -Math.PI / 2 + tt * Math.PI; return new THREE.Vector2(wr * 0.66 + (wr * 0.34) * Math.pow(Math.cos(ang), 0.25), ww / 2 * Math.sin(ang)); })).concat([new THREE.Vector2(wr * 0.66, ww / 2)]);
    G.tyre = new THREE.LatheGeometry(prf, 28); G.tyre.rotateX(Math.PI / 2);
    G.rimFace = new THREE.CircleGeometry(wr * 0.68, 28);
    G.wheelY = function (wu) { return B.hw(wu) - ww * 0.5 - W * 0.006; };
  }
  var B = G.B, grp = new THREE.Group();
  var tex = CAR_TEX[car.id] || (CAR_TEX[car.id] = liveryTexture(car, key, a, P, B));
  var c1 = lv[2], c2 = lv[3] || '#ffffff', c3 = lv[4] || '#111111';
  var paint = new THREE.MeshPhysicalMaterial({ map: tex, metalness: 0.12, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3 });
  var glass = new THREE.MeshPhysicalMaterial({ color: '#0b1016', metalness: 0.1, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.78, envMapIntensity: 2.2 });
  var carbon = new THREE.MeshPhysicalMaterial({ color: '#1b1c20', metalness: 0.3, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  var black = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.7 });
  var trimMat = new THREE.MeshPhysicalMaterial({ color: c2, metalness: 0.1, roughness: 0.35, clearcoat: 1 });
  var bodyColMat = new THREE.MeshPhysicalMaterial({ color: c1, metalness: 0.12, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05 });
  function add(geo, mat, cast, x, y, z) { var m = new THREE.Mesh(geo, mat); m.castShadow = cast !== false; m.receiveShadow = true; if (x != null) m.position.set(x, y, z); grp.add(m); return m; }
  var body = add(B.geo, [paint, glass]);
  // sombra de contacto bajo el coche (lo "asienta" sobre la pista)
  var shd = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.18, W * 1.45), new THREE.MeshBasicMaterial({ map: contactShadowTex(), transparent: true, depthWrite: false, opacity: 0.85 }));
  shd.rotation.x = -Math.PI / 2; shd.position.y = -0.0038; shd.renderOrder = 1; grp.add(shd);
  // interior: suelo oscuro, baquet, piloto con casco y jaula antivuelco (se intuyen tras los cristales)
  var xm = (P.x0 + P.x1) / 2, gwm = B.gw(xm), zbm = B.zB(xm), Tm = B.T(xm);
  add(new THREE.BoxGeometry((P.x1 - P.x0 + P.ws * 0.6) * L, (Tm - zbm) * 0.25, gwm * 1.8), black, false, (xm + P.ws * 0.2) * L, zbm + (Tm - zbm) * 0.12, 0);
  var hr = L * 0.024, hx = (P.x0 * 0.35 + P.x1 * 0.65) * L, hz = -gwm * 0.38, hy = P.open ? Tm + hr * 0.55 : Tm - hr * 1.35;
  if (P.open) { var scr = add(new THREE.PlaneGeometry(B.gw(P.x1) * 1.7, Hr * 0.2), glass, false, (P.x1 + 0.01) * L, B.T(P.x1 + 0.01) + Hr * 0.08, 0); scr.rotation.y = Math.PI / 2; scr.rotation.x = 0; scr.rotateX(0); scr.rotation.order = 'YXZ'; scr.rotation.x = -0.5; glass.side = THREE.DoubleSide; }
  var helmet = add(new THREE.SphereGeometry(hr, 14, 10), new THREE.MeshPhysicalMaterial({ color: c2, roughness: 0.25, clearcoat: 1 }), false, hx, hy, hz);
  add(new THREE.SphereGeometry(hr * 0.98, 12, 8, -0.9, 1.8, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: '#141619', roughness: 0.1, metalness: 0.6 }), false, hx + hr * 0.08, hy, hz);
  add(new THREE.BoxGeometry(hr * 1.4, (Tm - zbm) * 0.55, hr * 2.4), new THREE.MeshStandardMaterial({ color: '#2a2c31', roughness: 0.8 }), false, hx - hr * 1.2, zbm + (Tm - zbm) * 0.32, hz);
  var cageM = new THREE.MeshStandardMaterial({ color: '#d9dadc', roughness: 0.4, metalness: 0.5 });
  [1, -1].forEach(function (sd) { var cg = new THREE.CylinderGeometry(L * 0.0022, L * 0.0022, (P.x1 - P.x0) * L * 0.95, 5); cg.rotateZ(Math.PI / 2); add(cg, cageM, false, xm * L, Tm - (Tm - zbm) * 0.12, sd * gwm * 0.62); });
  // ruedas con llanta de radios (giran con la velocidad)
  var rimCol = lumHex(c1) > 0.7 ? '#2b2d31' : ['#c9ced4', '#2b2d31', '#d4af37', '#e8e8e8'][car.id % 4];
  var rimStyle = ['mini', 'fiat', 'alpine', 'coupe', 'p911', 'gto', 'roadster', 'estate', 'p917'].indexOf(key) >= 0 ? 'classic' : ['wrc', 'groupb', 'r5', 'raid', 'raidtrk', 'stratos'].indexOf(key) >= 0 ? 'rally' : 'race';
  var tyreMat = new THREE.MeshStandardMaterial({ map: tyreTexture(), roughness: 0.85 });
  var rimMat = new THREE.MeshStandardMaterial({ map: rimTexture(rimStyle, rimCol), metalness: 0.55, roughness: 0.35 });
  var wheels = [];
  [[a.wf, 1], [a.wf, -1], [a.wr, 1], [a.wr, -1]].forEach(function (q) {
    var wg = new THREE.Group(); wg.position.set(q[0] * L, P.wr, q[1] * G.wheelY(q[0]));
    var ty = new THREE.Mesh(G.tyre, tyreMat); ty.castShadow = true; ty.receiveShadow = true; wg.add(ty);
    var rf = new THREE.Mesh(G.rimFace, rimMat); rf.position.z = q[1] * P.ww * 0.38; if (q[1] < 0) rf.rotation.y = Math.PI; wg.add(rf);
    grp.add(wg); wheels.push(wg);
  });
  // faros, pilotos y luz de lluvia
  var hk = a.lights === 'round' || a.lights === 'quad' || ['mini', 'fiat', 'coupe', 'gto', 'roadster', 'estate', 'p917', 'stratos', 'groupb'].indexOf(key) >= 0 ? 'round' : 'led';
  var headMat = new THREE.MeshStandardMaterial({ map: lightTexture(hk), emissive: '#fff1c4', emissiveMap: lightTexture(hk), emissiveIntensity: 1.4, roughness: 0.15, metalness: 0.4 });
  var tailMat = new THREE.MeshStandardMaterial({ map: lightTexture('tail'), emissive: '#ff2a14', emissiveMap: lightTexture('tail'), emissiveIntensity: 1.2, roughness: 0.2 });
  add(G.headL, headMat, false); add(G.headR, headMat, false); add(G.tailL, tailMat, false); add(G.tailR, tailMat, false);
  add(new THREE.BoxGeometry(L * 0.004, Hr * 0.012, B.hw(-0.49) * 1.1), tailMat, false, -L * 0.497, B.zB(-0.49) - Hr * 0.06, 0);
  // splitter, canards, taloneras de carbono y difusor con aletas
  var hwN = B.hw(0.47), hw0 = B.hw(0);
  if (P.race || a.splitter) {
    add(new THREE.BoxGeometry(L * 0.07, L * 0.004, hwN * 2.08), carbon, true, L * 0.47, P.clr * 0.7, 0);
    if (P.race) [1, -1].forEach(function (sd) { [0, 1].forEach(function (k) { var cn = new THREE.BoxGeometry(L * 0.035, L * 0.0025, W * 0.06); var m = add(cn, carbon, false, L * (0.455 - k * 0.012), Hr * (0.17 + k * 0.08), sd * (B.hw(0.455) + W * 0.015)); m.rotation.x = sd * 0.25; m.rotation.z = 0.12; }); });
    [1, -1].forEach(function (sd) { add(new THREE.BoxGeometry((a.wf - a.wr) * L - P.wr * 2.3, Hr * 0.05, W * 0.03), carbon, true, (a.wf + a.wr) / 2 * L, P.clr + Hr * 0.025, sd * (hw0 - W * 0.005)); });
    add(new THREE.BoxGeometry(L * 0.07, L * 0.003, B.hw(-0.47) * 1.5), carbon, false, -L * 0.48, P.clr + Hr * 0.05, 0).rotation.z = -0.25;
    for (var f = -2; f <= 2; f++) add(new THREE.BoxGeometry(L * 0.06, Hr * 0.14, L * 0.002), carbon, false, -L * 0.485, P.clr + Hr * 0.09, f * B.hw(-0.47) * 0.32);
  }
  // escapes
  var exM = new THREE.MeshStandardMaterial({ color: '#8a8d92', metalness: 0.9, roughness: 0.3 });
  [1, -1].forEach(function (sd) { var eg = new THREE.CylinderGeometry(L * 0.009, L * 0.01, L * 0.03, 10, 1, true); eg.rotateZ(Math.PI / 2); add(eg, exM, false, -L * 0.495, Hr * 0.2, sd * W * (P.race ? 0.12 : 0.26)); });
  // retrovisores sobre brazo
  if (!P.proto) {
    var mu = P.x1 + P.ws * 0.32, mz = B.gw(mu) + W * 0.075, my = B.zB(mu) + Hr * 0.1;
    [1, -1].forEach(function (sd) {
      var h = add(new THREE.SphereGeometry(1, 14, 10), bodyColMat, true, mu * L, my, sd * mz); h.scale.set(L * 0.016, Hr * 0.042, W * 0.05); h.rotation.y = sd * 0.25;
      add(new THREE.BoxGeometry(L * 0.006, Hr * 0.015, W * 0.06), carbon, false, mu * L - L * 0.004, my - Hr * 0.03, sd * (mz - W * 0.04));
      var mg = add(new THREE.CircleGeometry(1, 12), new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 1, roughness: 0.05 }), false, mu * L - L * 0.0182, my, sd * mz); mg.rotation.y = -Math.PI / 2; mg.scale.set(W * 0.05, Hr * 0.044, 1);
    });
  } else {
    // retrovisores de prototipo sobre las aletas
    [1, -1].forEach(function (sd) { var mu2 = a.wf - 0.04, h2 = add(new THREE.SphereGeometry(1, 10, 8), bodyColMat, true, mu2 * L, B.zB(mu2) + Hr * 0.08, sd * B.hw(mu2) * 0.75); h2.scale.set(L * 0.018, Hr * 0.06, W * 0.05); });
  }
  // alerón trasero tipo GT3 con perfil de ala, derivas y cuellos de cisne
  var hasWing = a.wing || ['gtf', 'gtm', 'wedge', 'p911gt', 'proto', 'p917', 'lmp', 'lmh', 'lmhnw', 'dtm', 'tcr', 'wrc', 'groupb'].indexOf(key) >= 0;
  if (hasWing && key !== 'p917' && key !== 'proto') {
    var wx = (a.wing && a.wing.x != null ? a.wing.x : -0.44), chord = (a.wing && a.wing.d ? a.wing.d : 0.06) * L * 1.15, span = (a.wing && a.wing.w ? a.wing.w : 0.96) * W * 0.96;
    var deckY = B.T(wx), wyy = P.tall || key === 'estate' || key === 'truck' ? B.T(wx) + Hr * 0.04 : Math.max(deckY + Hr * 0.28, Hr * (P.race ? 0.98 : 0.86));
    if (P.x0 - P.rw <= wx + 0.02 && key !== 'truck') wyy = B.T(wx + 0.03) + Hr * 0.06; // alerón de techo
    var wingG = airfoilGeo(chord, span, 0.12, 0.05, 0.16); var wm = add(wingG, carbon, true, wx * L, wyy, 0);
    add(new THREE.BoxGeometry(L * 0.003, chord * 0.12, span), carbon, false, wx * L - chord * 0.5, wyy + chord * 0.14, 0);
    var ep = plateGeo(chord * 1.5, Hr * 0.24, L * 0.004, chord * 0.3);
    [1, -1].forEach(function (sd) { add(ep, trimMat, true, wx * L - chord * 0.05, wyy - Hr * 0.12, sd * span / 2); });
    if (wyy - deckY > Hr * 0.08) {
      var sn = P.race && ['gtf', 'gtm', 'wedge', 'p911gt', 'lmp', 'lmh', 'lmhnw'].indexOf(key) >= 0
        ? swanNeckGeo(wx * L - chord * 0.2, deckY - Hr * 0.02, wx * L + chord * 0.15, wyy + chord * 0.06, L * 0.004, L * 0.012)
        : new THREE.BoxGeometry(chord * 0.5, wyy - deckY + Hr * 0.02, L * 0.004).translate(wx * L, (wyy + deckY) / 2, 0);
      [1, -1].forEach(function (sd) { add(sn, carbon, true, 0, 0, sd * span * 0.27); });
    }
    if (key !== 'estate' && key !== 'truck') add(new THREE.BoxGeometry(L * 0.006, Hr * 0.05, W * 0.08), new THREE.MeshStandardMaterial({ color: '#300', emissive: '#ff2a14', emissiveIntensity: 1.5 }), false, -L * 0.5 + L * 0.004, Hr * 0.36, 0);
  }
  // limpiaparabrisas sobre el parabrisas
  if (!P.proto) { var wu = P.x1 + P.ws * 0.82, wpy = B.T(wu) + L * 0.0012; var wp = add(new THREE.BoxGeometry(L * 0.0025, L * 0.0016, B.gw(wu) * 1.1), black, false, wu * L, wpy, -B.gw(wu) * 0.1); wp.rotation.y = 0.35; }
  // aleta de tiburón de los LMP/Hypercar
  if (a.fin) { var fs = new THREE.Shape(); fs.moveTo(P.x0 * L, Hr * 0.95); fs.lineTo(-L * 0.46, Hr * 0.95); fs.lineTo(-L * 0.45, Hr * 1.0); fs.lineTo(P.x0 * L + L * 0.02, Hr * 1.06); fs.closePath(); var fg = new THREE.ExtrudeGeometry(fs, { depth: L * 0.003, bevelEnabled: false }); fg.translate(0, 0, -L * 0.0015); add(fg, bodyColMat, true); }
  // toma de aire en el techo (motor central y rally) y antena
  if (a.vents === 'engine' || key === 'wrc' || key === 'groupb' || key === 'r5') {
    var sx = (P.x0 + (P.x1 - P.x0) * 0.25) * L, sc = add(new THREE.BoxGeometry(L * 0.07, Hr * 0.07, W * 0.2), bodyColMat, true, sx, B.T(P.x0 + (P.x1 - P.x0) * 0.25) + Hr * 0.025, 0);
    add(new THREE.BoxGeometry(L * 0.002, Hr * 0.05, W * 0.17), black, false, sx + L * 0.035, B.T(P.x0 + (P.x1 - P.x0) * 0.25) + Hr * 0.03, 0);
  }
  if (!P.proto) { var an2 = new THREE.CylinderGeometry(L * 0.0012, L * 0.0012, Hr * 0.22, 4); add(an2, black, false, P.x0 * L + L * 0.03, B.T(P.x0 + 0.03) + Hr * 0.1, 0); }
  // faros auxiliares de rally y faldillas
  if (a.lights === 'pod' || key === 'wrc' || key === 'r5' || key === 'raid') {
    if (a.lights === 'pod') for (var lp = 0; lp < 4; lp++) { var lg = new THREE.CylinderGeometry(L * 0.014, L * 0.014, L * 0.012, 14); lg.rotateZ(Math.PI / 2); var lm = add(lg, headMat, false, L * 0.36, B.T(0.36) + L * 0.012, (lp - 1.5) * W * 0.17); }
    [[a.wf, 1], [a.wf, -1], [a.wr, 1], [a.wr, -1]].forEach(function (q) { add(new THREE.BoxGeometry(L * 0.003, P.wr * 0.9, P.ww * 1.1), black, false, q[0] * L - P.wr * 1.15, P.wr * 0.55, q[1] * G.wheelY(q[0])); });
  }
  // baca con rueda de repuesto (raid)
  if (a.vents === 'rack') { var rk = add(new THREE.BoxGeometry((P.x1 - P.x0) * L * 0.8, Hr * 0.03, B.gw(xm) * 1.6), black, true, xm * L, B.T(xm) + Hr * 0.04, 0); var sp2 = new THREE.CylinderGeometry(P.wr * 0.9, P.wr * 0.9, P.ww, 16); add(sp2, tyreMat, true, xm * L - L * 0.03, B.T(xm) + Hr * 0.06 + P.ww / 2, 0); }
  grp.userData = { L: L, head: headMat, tail: tailMat, paint: paint, wheels: wheels, wr: P.wr };
  return grp;
}

// ---------- monoplazas y karts ----------
function openWheelModel(car, lv, a, key) {
  var L = a.L * CAR3D, W = a.W * CAR3D, kart = key === 'kart', Hr = a.h * 2.3 * CAR3D;
  var c1 = lv[2], c2 = lv[3] || '#ffffff', c3 = lv[4] || '#111111', grp = new THREE.Group();
  var paint = new THREE.MeshPhysicalMaterial({ color: c1, metalness: 0.15, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
  var paint2 = new THREE.MeshPhysicalMaterial({ color: c2, metalness: 0.15, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
  var carbon = new THREE.MeshPhysicalMaterial({ color: '#1b1c20', metalness: 0.3, roughness: 0.45, clearcoat: 0.6 });
  var black = new THREE.MeshStandardMaterial({ color: '#101113', roughness: 0.7 });
  function add(geo, mat, cast, x, y, z) { var m = new THREE.Mesh(geo, mat); m.castShadow = cast !== false; m.receiveShadow = true; if (x != null) m.position.set(x, y, z); grp.add(m); return m; }
  // monocasco: secciones elípticas a lo largo (morro fino, pontones, cubierta motor)
  var pr = a.prof, hw = function (u) { for (var q = 0; q < pr.length - 1; q++) if (u >= pr[q][0] && u <= pr[q + 1][0]) { var f = (u - pr[q][0]) / (pr[q + 1][0] - pr[q][0]); f = f * f * (3 - 2 * f); return (pr[q][1] + (pr[q + 1][1] - pr[q][1]) * f) * W / 2; } return pr[u < 0 ? 0 : pr.length - 1][1] * W / 2; };
  var cx = (a.cab && a.cab.x) || 0;
  var topF = monoInterp(kart ? [[-0.5, Hr * 0.3], [-0.2, Hr * 0.35], [0.1, Hr * 0.3], [0.5, Hr * 0.22]] : [[-0.5, Hr * 0.42], [cx - 0.3, Hr * 0.62], [cx - 0.12, Hr * 0.95], [cx - 0.04, Hr * 0.8], [cx + 0.08, Hr * 0.62], [0.3, Hr * 0.4], [0.5, Hr * 0.24]]);
  var botF = function (u) { return Hr * (kart ? 0.08 : 0.1) + (u > 0.25 ? (u - 0.25) * Hr * 0.4 : 0); };
  var NL = 56, NS = 32, pos = [], ind = [], us = [];
  for (var li = 0; li <= NL; li++) { var t = li / NL; us.push(-0.5 + t - 0.85 * Math.sin(2 * Math.PI * t) / (2 * Math.PI)); }
  // sección: bañera central estrecha y alta + pontones laterales bajos (donde el contorno es ancho)
  var tubW = function (u) { return Math.min(hw(u), W * (kart ? 0.2 : 0.085)); };
  var spTop = function (u) { return Hr * (kart ? 0.3 : 0.42); };
  us.forEach(function (u) {
    var w = Math.max(0.002, hw(u)), tw = Math.max(0.0015, tubW(u)), top = topF(u), bot = botF(u), sp = Math.min(spTop(u), top), sh = 1;
    if (u > 0.48) sh = Math.sqrt(Math.max(0.02, 1 - Math.pow((u - 0.48) / 0.02, 2))); if (u < -0.485) sh = Math.sqrt(Math.max(0.02, 1 - Math.pow((-0.485 - u) / 0.015, 2)));
    var pod = w > tw * 1.25 ? 1 : 0;
    var cp = pod ? [[0, bot], [w * 0.85, bot], [w, bot + (sp - bot) * 0.35], [w * 0.97, sp * 0.95], [w * 0.75, sp], [tw * 1.1, sp + (top - sp) * 0.15], [tw, top - (top - sp) * 0.3], [tw * 0.55, top], [0, top]]
                 : [[0, bot], [w * 0.8, bot], [w, bot + (top - bot) * 0.3], [w, bot + (top - bot) * 0.55], [w * 0.97, bot + (top - bot) * 0.7], [w * 0.9, bot + (top - bot) * 0.82], [w * 0.75, bot + (top - bot) * 0.93], [w * 0.4, top], [0, top]];
    var half = [];
    for (var sg = 0; sg < 8; sg++) { var p0 = cp[Math.max(0, sg - 1)], p1 = cp[sg], p2 = cp[sg + 1], p3 = cp[Math.min(8, sg + 2)]; for (var j = 0; j < 2; j++) { var tt = j / 2, t2 = tt * tt, t3 = t2 * tt; var f = function (i) { return 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * tt + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3); }; half.push([Math.max(0, f(0)), f(1)]); } }
    half.push([0, top]);
    var zc = (top + bot) / 2;
    for (var k = 0; k < NS; k++) { var hp = k <= NS / 2 ? half[k] : half[NS - k], sd = k <= NS / 2 ? 1 : -1; pos.push(u * L, zc + (hp[1] - zc) * sh, sd * hp[0] * sh); }
  });
  for (li = 0; li < NL; li++) for (var s2 = 0; s2 < NS; s2++) { var a0 = li * NS + s2, a1 = li * NS + (s2 + 1) % NS, b0 = a0 + NS, b1 = a1 + NS; ind.push(a0, b0, a1, a1, b0, b1); }
  var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ind); geo.computeVertexNormals();
  if (geo.getAttribute('normal').getY(Math.floor(NL / 2) * NS + Math.floor(NS / 4)) < 0) { var ix = geo.index.array; for (var w2 = 0; w2 < ix.length; w2 += 3) { var tm = ix[w2 + 1]; ix[w2 + 1] = ix[w2 + 2]; ix[w2 + 2] = tm; } geo.computeVertexNormals(); }
  add(geo, paint);
  var shd = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.15, W * 1.25), new THREE.MeshBasicMaterial({ map: contactShadowTex(), transparent: true, depthWrite: false, opacity: 0.8 }));
  shd.rotation.x = -Math.PI / 2; shd.position.y = -0.0038; grp.add(shd);
  // franja central en color 2 y dorsal
  add(new THREE.BoxGeometry(L * 0.45, L * 0.0015, W * 0.05), paint2, false, L * 0.2, topF(0.2) + L * 0.0008, 0);
  // fondo plano
  add(new THREE.BoxGeometry(L * (kart ? 0.6 : 0.46), L * 0.004, W * (kart ? 0.62 : 0.5)), carbon, true, -L * (kart ? 0.05 : 0.14), Hr * 0.06, 0);
  // habitáculo, piloto y casco
  var hr = L * (kart ? 0.05 : 0.026), hx = cx * L, top0 = topF(cx);
  add(new THREE.BoxGeometry(L * 0.12, Hr * 0.06, W * 0.16), black, false, hx + L * 0.03, top0 - Hr * 0.01, 0);
  if (kart) add(new THREE.BoxGeometry(L * 0.18, Hr * 0.55, W * 0.34), new THREE.MeshStandardMaterial({ color: c2, roughness: 0.7 }), true, hx - L * 0.04, top0 + Hr * 0.25, 0);
  var hy = top0 + (kart ? Hr * 0.75 : hr * 0.9);
  add(new THREE.SphereGeometry(hr, 16, 12), new THREE.MeshPhysicalMaterial({ color: c2, roughness: 0.25, clearcoat: 1 }), true, hx, hy, 0);
  add(new THREE.SphereGeometry(hr * 0.99, 12, 8, -0.9, 1.8, 0.9, 0.8), new THREE.MeshStandardMaterial({ color: '#141619', roughness: 0.1, metalness: 0.6 }), false, hx + hr * 0.06, hy, 0);
  add(new THREE.BoxGeometry(hr * 0.3, hr * 0.15, hr * 1.6), new THREE.MeshStandardMaterial({ color: c3, roughness: 0.4 }), false, hx, hy + hr * 0.75, 0);
  if (!kart) {
    // toma de aire sobre el piloto
    add(new THREE.BoxGeometry(L * 0.003, Hr * 0.12, W * 0.07), black, false, (cx - 0.075) * L, topF(cx - 0.08) - Hr * 0.02, 0);
    if (a.cab && a.cab.halo) { var hp = new THREE.CatmullRomCurve3([new THREE.Vector3(hx - L * 0.05, top0, W * 0.1), new THREE.Vector3(hx + L * 0.02, hy + hr * 0.6, W * 0.06), new THREE.Vector3(hx + L * 0.05, hy + hr * 0.7, 0), new THREE.Vector3(hx + L * 0.02, hy + hr * 0.6, -W * 0.06), new THREE.Vector3(hx - L * 0.05, top0, -W * 0.1)]); add(new THREE.TubeGeometry(hp, 20, L * 0.004, 6, false), carbon, true); add(new THREE.CylinderGeometry(L * 0.004, L * 0.004, hy + hr * 0.7 - top0, 6), carbon, true, hx + L * 0.055, (hy + hr * 0.7 + top0) / 2, 0); }
  }
  // ruedas descubiertas con suspensión
  var tyreMat = new THREE.MeshStandardMaterial({ map: tyreTexture(), roughness: 0.85 }), rimMat = new THREE.MeshStandardMaterial({ map: rimTexture(kart ? 'rally' : 'race', ['#c9ced4', '#2b2d31', '#d4af37'][car.id % 3]), metalness: 0.55, roughness: 0.35 });
  var wheels = [], armM = new THREE.MeshStandardMaterial({ color: '#1a1b1e', roughness: 0.5, metalness: 0.4 });
  [[a.wf, 1, 0], [a.wf, -1, 0], [a.wr, 1, 1], [a.wr, -1, 1]].forEach(function (q) {
    var wr = L * (kart ? 0.085 : q[2] ? 0.074 : 0.066), ww = W * (kart ? 0.17 : q[2] ? 0.25 : 0.19), wz = q[1] * (W / 2 - ww / 2);
    var prf = []; for (var i = 0; i <= 12; i++) { var an = -Math.PI / 2 + i / 12 * Math.PI; prf.push(new THREE.Vector2(wr * 0.62 + wr * 0.38 * Math.pow(Math.cos(an), 0.25), ww / 2 * Math.sin(an))); }
    prf = [new THREE.Vector2(wr * 0.62, -ww / 2)].concat(prf, [new THREE.Vector2(wr * 0.62, ww / 2)]);
    var tg = new THREE.LatheGeometry(prf, 26); tg.rotateX(Math.PI / 2);
    var wg = new THREE.Group(); wg.position.set(q[0] * L, wr, wz);
    var ty = new THREE.Mesh(tg, tyreMat); ty.castShadow = true; wg.add(ty);
    var rf = new THREE.Mesh(new THREE.CircleGeometry(wr * 0.64, 24), rimMat); rf.position.z = q[1] * ww * 0.4; if (q[1] < 0) rf.rotation.y = Math.PI; wg.add(rf);
    grp.add(wg); wheels.push(wg);
    // brazos de suspensión (dos por rueda) desde el chasis hasta el buje
    var inner = hw(q[0]) * 0.8, len = Math.abs(wz) - ww / 2 - inner;
    if (len > 0) [wr * 1.25, wr * 0.75].forEach(function (yy2) { var ag = new THREE.CylinderGeometry(L * 0.0022, L * 0.0022, len, 5); ag.rotateX(Math.PI / 2); add(ag, armM, true, q[0] * L, yy2, q[1] * (inner + len / 2)); });
  });
  // alerones delantero y trasero con derivas
  if (a.fwing) {
    var fc = a.fwing.d * L * 1.2, fsp = a.fwing.w * W, fy = Hr * 0.14;
    add(airfoilGeo(fc, fsp, 0.1, 0.06, 0.12), paint2, true, a.fwing.x * L, fy, 0);
    add(airfoilGeo(fc * 0.6, fsp * 0.9, 0.1, 0.06, 0.35), paint2, true, a.fwing.x * L - fc * 0.6, fy + fc * 0.25, 0);
    var fep = plateGeo(fc * 1.6, Hr * 0.2, L * 0.003, fc * 0.2); [1, -1].forEach(function (sd) { add(fep, carbon, true, a.fwing.x * L - fc * 0.2, fy - Hr * 0.06, sd * fsp / 2); });
  }
  if (a.wing) {
    var rc = a.wing.d * L * 1.2, rsp = a.wing.w * W, ry = Hr * (key === 'f70' ? 1.12 : 0.98);
    add(airfoilGeo(rc, rsp, 0.12, 0.06, 0.2), paint2, true, a.wing.x * L, ry, 0);
    add(airfoilGeo(rc * 0.55, rsp, 0.1, 0.06, 0.45), paint2, true, a.wing.x * L - rc * 0.55, ry + rc * 0.3, 0);
    var rep = plateGeo(rc * 1.9, Hr * 0.42, L * 0.004, rc * 0.4); [1, -1].forEach(function (sd) { add(rep, paint, true, a.wing.x * L - rc * 0.25, ry - Hr * 0.22, sd * rsp / 2); });
    add(new THREE.BoxGeometry(rc * 0.6, ry - topF(a.wing.x), L * 0.004), carbon, true, a.wing.x * L + rc * 0.1, (ry + topF(a.wing.x)) / 2, 0);
    add(new THREE.BoxGeometry(L * 0.006, Hr * 0.06, W * 0.05), new THREE.MeshStandardMaterial({ color: '#300', emissive: '#ff2a14', emissiveIntensity: 1.6 }), false, -L * 0.5, Hr * 0.25, 0);
  }
  if (kart) {
    // parachoques tubulares y pontones laterales
    var tubeM = new THREE.MeshStandardMaterial({ color: '#c9ced4', metalness: 0.8, roughness: 0.3 });
    var bp = new THREE.CylinderGeometry(L * 0.006, L * 0.006, W * 0.7, 8); bp.rotateX(Math.PI / 2); add(bp, tubeM, true, -L * 0.5, Hr * 0.25, 0);
    [1, -1].forEach(function (sd) { add(new THREE.BoxGeometry(L * 0.34, Hr * 0.16, W * 0.12), paint2, true, -L * 0.02, Hr * 0.16, sd * W * 0.34); });
  }
  var headMat = new THREE.MeshStandardMaterial({ color: '#222', emissive: '#000', emissiveIntensity: 0 }), tailMat = headMat;
  grp.userData = { L: L, head: headMat, tail: tailMat, paint: paint, wheels: wheels, wr: L * 0.07 };
  return grp;
}

function mergeGeos(list) {
  var pos = [], nor = [], idx = [], off = 0;
  list.forEach(function (g) {
    var gg = g.index ? g : g; var p = gg.attributes.position.array, n = gg.attributes.normal.array;
    for (var i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
    if (gg.index) { var ix = gg.index.array; for (var k = 0; k < ix.length; k++) idx.push(ix[k] + off); }
    else for (var k2 = 0; k2 < p.length / 3; k2++) idx.push(k2 + off);
    off += p.length / 3;
  });
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx); return geo;
}

// ---------- entorno ----------
function leafyGeo(rnd, detail) {
  var geo = new THREE.IcosahedronGeometry(1, detail || 2), p = geo.attributes.position;
  for (var i = 0; i < p.count; i++) { var v = new THREE.Vector3().fromBufferAttribute(p, i), f = 1 + (Math.sin(v.x * 7.1) * Math.cos(v.y * 6.3) * Math.sin(v.z * 5.7)) * 0.12 + (rnd() - 0.5) * 0.08; v.multiplyScalar(f); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return geo;
}
function buildEnvironment(scene, track, T, rnd, bb, m) {
  var keepFlat = function (i) { return track.cz[i] < 0.005 && !track.bank[i]; };
  var clear = function (x, y, d) { return distToTrack(track, x, y) > TRACK_HALF + d; };
  var inBoard = function (x, y) { return x > bb[0] - m + 0.08 && x < bb[2] + m - 0.08 && y > bb[1] - m + 0.08 && y < bb[3] + m - 0.08; };
  var dummy = new THREE.Object3D();
  // guardarraíl bajo metálico con postes
  var steel = new THREE.MeshStandardMaterial({ color: '#c3c9d0', metalness: 0.85, roughness: 0.32 });
  var posts = [];
  [1, -1].forEach(function (sd) {
    var off = sd * (TRACK_HALF + 0.21);
    var keep = function (i) { if (!keepFlat(i)) return false; var e = edgePoint(track, i, off); return distToTrack(track, e[0], e[1]) > TRACK_HALF + 0.19; };
    var w = mesh3(wallRibbon(track, off, 0.012, 0.03, 3, keep), steel, true); w.material.side = THREE.DoubleSide; scene.add(w);
    for (var i = 0; i < track.n; i += 12) if (keep(i)) { var e = edgePoint(track, i, off); posts.push([e[0], e[1]]); }
  });
  var postGeo = new THREE.BoxGeometry(0.006, 0.032, 0.006); postGeo.translate(0, 0.016, 0);
  var pm = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: '#5b626b', roughness: 0.5, metalness: 0.6 }), posts.length);
  posts.forEach(function (p, k) { dummy.position.set(p[0], 0, -p[1]); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); pm.setMatrixAt(k, dummy.matrix); });
  pm.castShadow = true; scene.add(pm);
  // farolas de circuito en las rectas
  var lamps = [], run = 0;
  for (var i2 = 0; i2 < track.n; i2++) {
    var straight = Math.abs(track.ck[i2]) < 1e-6 && track.cz[i2] < 0.003; run = straight ? run + 1 : 0;
    if (run % 110 === 55) { var sd2 = ((i2 / 110) | 0) % 2 ? 1 : -1, e2 = edgePoint(track, i2, sd2 * (TRACK_HALF + 0.3)); if (clear(e2[0], e2[1], 0.25) && inBoard(e2[0], e2[1])) lamps.push([e2[0], e2[1], track.ch[i2], sd2]); }
  }
  var poleGeo = new THREE.CylinderGeometry(0.004, 0.006, 0.3, 8); poleGeo.translate(0, 0.15, 0);
  var armGeo = new THREE.BoxGeometry(0.004, 0.004, 0.07); armGeo.translate(0, 0.3, 0.035);
  var headGeo = new THREE.BoxGeometry(0.022, 0.008, 0.03); headGeo.translate(0, 0.296, 0.07);
  var poleM = new THREE.MeshStandardMaterial({ color: '#4a5058', metalness: 0.7, roughness: 0.4 });
  var lampHeadM = new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff3c8', emissiveIntensity: 0.6 });
  var lampsOut = [];
  lamps.forEach(function (l) {
    var gq = new THREE.Group(); gq.add(mesh3(poleGeo, poleM, true)); gq.add(mesh3(armGeo, poleM, true)); var hm = mesh3(headGeo, lampHeadM, true); gq.add(hm);
    gq.position.set(l[0], 0, -l[1]); gq.rotation.y = l[2] + (l[3] > 0 ? Math.PI : 0); scene.add(gq); lampsOut.push(gq);
  });
  // árboles frondosos (uno de cada pocos, de otoño) y arbustos esféricos
  var trees = [], bushes = [];
  var area = (bb[2] - bb[0] + 2 * m) * (bb[3] - bb[1] + 2 * m), nT = Math.max(14, Math.min(60, Math.round(area * 0.9)));
  for (var t = 0; t < nT * 14 && trees.length < nT; t++) {
    var tx = bb[0] - m + 0.12 + rnd() * (bb[2] - bb[0] + 2 * m - 0.24), ty = bb[1] - m + 0.12 + rnd() * (bb[3] - bb[1] + 2 * m - 0.24);
    if (!clear(tx, ty, 0.42)) continue;
    trees.push([tx, ty, 0.07 + rnd() * 0.06, rnd()]);
  }
  for (var b2 = 0; b2 < nT * 3 && bushes.length < nT * 1.4; b2++) {
    var bx = bb[0] - m + 0.06 + rnd() * (bb[2] - bb[0] + 2 * m - 0.12), by = bb[1] - m + 0.06 + rnd() * (bb[3] - bb[1] + 2 * m - 0.12);
    if (!clear(bx, by, 0.3)) continue; bushes.push([bx, by, 0.018 + rnd() * 0.02, rnd()]);
  }
  var trunkGeo = new THREE.CylinderGeometry(0.006, 0.01, 1, 7); trunkGeo.translate(0, 0.5, 0);
  var trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: '#5a3d22', roughness: 0.9 }), trees.length);
  trunks.castShadow = true;
  var blob = leafyGeo(rnd, 2);
  var leafMats = [['#6f8f2e', '#4e6b22'], ['#7d9a35', '#55752a'], ['#5f7f2a', '#3f5c1d']].map(function (c) { return new THREE.MeshStandardMaterial({ color: c[0], roughness: 0.95, map: T.leaf }); });
  var autumnMat = new THREE.MeshStandardMaterial({ color: '#c8452a', roughness: 0.95, map: T.leaf });
  var autumn2 = new THREE.MeshStandardMaterial({ color: '#e08a2c', roughness: 0.95, map: T.leaf });
  var groups = leafMats.concat([autumnMat, autumn2]).map(function (mt) { return { mat: mt, list: [] }; });
  trees.forEach(function (tr, k) {
    var h = tr[2] * 1.6; dummy.position.set(tr[0], 0, -tr[1]); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, h, 1); dummy.updateMatrix(); trunks.setMatrixAt(k, dummy.matrix);
    var gi = tr[3] > 0.9 ? 3 : tr[3] > 0.84 ? 4 : (k % 3);
    var R0 = tr[2];
    [[0, 0, 0, 1], [0.5, -0.15, 0.2, 0.7], [-0.45, -0.1, -0.25, 0.72], [0.1, 0.35, -0.1, 0.66], [-0.2, -0.2, 0.45, 0.62], [0.25, 0.15, -0.45, 0.6]].forEach(function (q) {
      groups[gi].list.push([tr[0] + q[0] * R0, h + R0 * 0.55 + q[1] * R0, -(tr[1] + q[2] * R0), R0 * q[3]]);
    });
  });
  scene.add(trunks);
  groups.forEach(function (gq) {
    if (!gq.list.length) return;
    var im = new THREE.InstancedMesh(blob, gq.mat, gq.list.length);
    gq.list.forEach(function (q, k) { dummy.position.set(q[0], q[1], q[2]); dummy.rotation.set(k, k * 2.1, 0); dummy.scale.setScalar(q[3]); dummy.updateMatrix(); im.setMatrixAt(k, dummy.matrix); });
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
  });
  var bushGeo = leafyGeo(rnd, 1);
  var bm = new THREE.InstancedMesh(bushGeo, new THREE.MeshStandardMaterial({ color: '#5c7a28', roughness: 1, map: T.leaf }), bushes.length);
  bushes.forEach(function (b, k) { dummy.position.set(b[0], b[2] * 0.8, -b[1]); dummy.rotation.set(0, k, 0); dummy.scale.set(b[2], b[2] * 0.85, b[2]); dummy.updateMatrix(); bm.setMatrixAt(k, dummy.matrix); });
  bm.castShadow = true; bm.receiveShadow = true; scene.add(bm);
  // público de pie junto a las rectas
  var people = [], run2 = 0, groupsN = 0;
  for (var i3 = 0; i3 < track.n && groupsN < 10; i3++) {
    var st2 = Math.abs(track.ck[i3]) < 1e-6 && track.cz[i3] < 0.003; run2 = st2 ? run2 + 1 : 0;
    if (run2 !== 70) continue;
    var sd3 = rnd() < 0.5 ? 1 : -1, off3 = sd3 * (TRACK_HALF + 0.27), e3 = edgePoint(track, i3, off3);
    if (!clear(e3[0], e3[1], 0.22) || !inBoard(e3[0], e3[1])) continue;
    groupsN++;
    var nP = 3 + ((rnd() * 5) | 0);
    for (var pq = 0; pq < nP; pq++) { var ep = edgePoint(track, Math.max(0, i3 - 30 + ((rnd() * 60) | 0)), off3 + sd3 * rnd() * 0.05); people.push([ep[0], ep[1]]); }
  }
  var bodyGeo = new THREE.CapsuleGeometry(0.0045, 0.012, 3, 8); bodyGeo.translate(0, 0.0115, 0);
  var headGeo2 = new THREE.SphereGeometry(0.0042, 10, 8); headGeo2.translate(0, 0.027, 0);
  var bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), people.length);
  var heads = new THREE.InstancedMesh(headGeo2, new THREE.MeshStandardMaterial({ roughness: 0.6 }), people.length);
  var shirts = ['#e53935', '#1e88e5', '#fdd835', '#fafafa', '#43a047', '#ff7043', '#8e24aa', '#263238', '#00acc1'], skins = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
  var cc = new THREE.Color();
  people.forEach(function (p, k) {
    dummy.position.set(p[0], 0, -p[1]); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.setScalar(1.6); dummy.updateMatrix();
    bodies.setMatrixAt(k, dummy.matrix); heads.setMatrixAt(k, dummy.matrix);
    bodies.setColorAt(k, cc.set(shirts[(rnd() * shirts.length) | 0])); heads.setColorAt(k, cc.set(skins[(rnd() * skins.length) | 0]));
  });
  if (people.length) { bodies.castShadow = heads.castShadow = true; scene.add(bodies); scene.add(heads); }
  return { lamps: lampsOut };
}

// ---------- montaje de la escena ----------
function setup3D(track, W, H, dpr, opts) {
  dispose3D();
  var T = tex3D(), rnd = seeded(track.n * 7 + 13);
  var canvas = document.getElementById('gl3d');
  if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'gl3d'; var cvEl = document.getElementById('cv'); cvEl.parentNode.insertBefore(canvas, cvEl); }
  canvas.style.cssText = 'position:absolute;left:0;display:block;width:' + W + 'px;height:' + H + 'px;top:' + document.getElementById('cv').style.top;
  var pr = Math.min(dpr, 1.75);
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); }
  catch (e) { webglOK.v = false; return null; }
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene();
  var tod = opts.night ? 'night' : opts.dusk ? 'dusk' : 'day';
  var skyCol = tod === 'night' ? '#121a2a' : tod === 'dusk' ? '#f0c48e' : '#f3dcb8';
  scene.background = new THREE.Color(skyCol);
  scene.fog = new THREE.Fog(skyCol, 6, 22);
  // entorno para reflejos (raíles, pintura): degradado cálido
  var pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene();
  var envGeo = new THREE.SphereGeometry(10, 32, 16);
  var envMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { top: { value: new THREE.Color(tod === 'night' ? '#1d2a44' : '#ffe9c9') }, bot: { value: new THREE.Color(tod === 'night' ? '#05070c' : '#6a5a3a') }, sun: { value: new THREE.Color(tod === 'night' ? '#334466' : '#ffc070') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; uniform vec3 sun; varying vec3 vP; void main(){ float h = vP.y*0.5+0.5; vec3 c = mix(bot, top, smoothstep(0.35,0.75,h)); c += sun * pow(max(0.0, dot(vP, normalize(vec3(-0.8,0.35,0.3)))), 12.0) * 2.0; gl_FragColor = vec4(c,1.0); }' });
  envScene.add(new THREE.Mesh(envGeo, envMat));
  var envRT = pm.fromScene(envScene, 0.04); scene.environment = envRT.texture; scene.environmentIntensity = tod === 'night' ? 0.25 : 0.55;
  // luz: sol bajo desde la izquierda (hora dorada), cielo cálido
  var bb = track.bbox, m = 0.62, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, span = Math.max(bb[2] - bb[0], bb[3] - bb[1]) + 2 * m;
  var hemi = new THREE.HemisphereLight(tod === 'night' ? '#3a4d78' : '#ffe1b5', tod === 'night' ? '#0b1220' : '#4c5a2a', tod === 'night' ? 0.35 : tod === 'dusk' ? 0.75 : 0.95);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(tod === 'night' ? '#8fa7ff' : tod === 'dusk' ? '#ffad5c' : '#ffe2b0', tod === 'night' ? 0.35 : tod === 'dusk' ? 2.6 : 2.5);
  var elev = tod === 'dusk' ? 0.42 : tod === 'night' ? 0.9 : 0.75; // altura del sol (pendiente)
  sun.position.set(cx - span * 0.9, span * elev, -cy - span * 0.25); sun.target.position.set(cx, 0, -cy);
  sun.castShadow = true;
  var smap = Math.min(4096, renderer.capabilities.maxTextureSize, span > 6 ? 4096 : 2048); sun.shadow.mapSize.set(smap, smap);
  var sc = sun.shadow.camera, half = span * 0.62; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 0.1; sc.far = span * 3;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);
  // tablero de maqueta con canto de madera
  var bw = bb[2] - bb[0] + 2 * m, bh = bb[3] - bb[1] + 2 * m;
  T.felt.repeat.set(bw / 0.9, bh / 0.9);
  var board = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.12, bh), [
    new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: '#6b7d36', map: T.felt, roughness: 1 }), new THREE.MeshStandardMaterial({ color: '#3a2a18' }),
    new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.8 })]);
  board.material[2].color.set('#ffffff');
  board.position.set(cx, -0.06, -cy); board.receiveShadow = true; scene.add(board);
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: tod === 'night' ? '#141a24' : '#d8c3a0', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(cx, -0.5, -cy); floor.receiveShadow = true; scene.add(floor);
  // arcén de tierra
  T.dirt.repeat.set(1, 1);
  var dirtMat = new THREE.MeshStandardMaterial({ map: T.dirt, roughness: 1 });
  var flat = function (i) { return track.cz[i] < 0.004 && !track.bank[i]; };
  [1, -1].forEach(function (sd) {
    scene.add(mesh3(trackRibbon(track, sd * (TRACK_HALF + 0.03), sd * (TRACK_HALF + 0.14), 3, 0.0008, flat, 0.25), dirtMat, false, true));
  });
  // pista: canto de plástico, bordes grises, asfalto granulado
  var plastic = new THREE.MeshStandardMaterial({ color: '#8f959e', roughness: 0.55 });
  scene.add(mesh3(trackRibbon(track, TRACK_HALF + 0.035, -TRACK_HALF - 0.035, 2, 0.003, null, 1), plastic, true, true));
  [1, -1].forEach(function (sd) { var wgeo = wallRibbon(track, sd * (TRACK_HALF + 0.035), -0.004, 0.003, 2); var wm = mesh3(wgeo, new THREE.MeshStandardMaterial({ color: '#5b6068', roughness: 0.6, side: THREE.DoubleSide }), true); scene.add(wm); });
  T.asphalt.repeat.set(1, 1);
  var asphalt = new THREE.MeshStandardMaterial({ map: T.asphalt, roughness: opts.rain ? 0.35 : 0.88, metalness: opts.rain ? 0.15 : 0, color: opts.rain ? '#9aa0aa' : '#ffffff' });
  scene.add(mesh3(trackRibbon(track, TRACK_HALF - 0.004, -TRACK_HALF + 0.004, 2, 0.0035, null, 0.3), asphalt, false, true));
  // bridges: pilares
  var pillarM = new THREE.MeshStandardMaterial({ color: '#c9ced5', roughness: 0.7 });
  for (var pq = 0; pq < track.n; pq += 30) {
    if (track.cz[pq] < BRIDGE_H * 0.6) continue;
    var pg = new THREE.BoxGeometry(0.05, track.cz[pq] - 0.01, TRACK_HALF * 1.2); pg.translate(0, (track.cz[pq] - 0.01) / 2, 0);
    var pmh = mesh3(pg, pillarM, true); pmh.position.set(track.cx[pq], 0, -track.cy[pq]); pmh.rotation.y = track.ch[pq]; scene.add(pmh);
  }
  // líneas blancas de borde
  var white = new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: 0.6 });
  [1, -1].forEach(function (sd) { scene.add(mesh3(trackRibbon(track, sd * (TRACK_HALF - 0.012), sd * (TRACK_HALF - 0.018), 2, 0.0039, null, 1), white, false, true)); });
  // pianos rojo y blanco, gastados, en las curvas
  var kerbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, map: T.wear });
  var red = [0.86, 0.12, 0.13], wht = [0.95, 0.95, 0.93];
  var curve = function (i) { return Math.abs(track.ck[i]) > 1e-6; };
  [1, -1].forEach(function (sd) {
    var keep = function (i) { return curve(i); };
    var g1 = trackRibbon(track, sd * (TRACK_HALF - 0.004), sd * (TRACK_HALF + 0.034), 4, 0.0042, keep, 0.08, function (i) { return ((i / 4) | 0) % 2 ? red : wht; });
    scene.add(mesh3(g1, kerbMat, false, true));
  });
  // ranuras: carril de color, raíles metálicos brillantes y ranura negra
  var railMat = new THREE.MeshStandardMaterial({ color: '#e7c9a8', metalness: 1, roughness: 0.22 });
  var slotMat = new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.9 });
  track.lanes.forEach(function (L, li) {
    if (li >= track.nMain) return;
    scene.add(mesh3(laneRibbon(track, L, 0.0445, 0.0458, 0.0041), new THREE.MeshStandardMaterial({ color: LANE_COLORS[li], roughness: 0.6 }), false, true));
    scene.add(mesh3(laneRibbon(track, L, 0.0075, -0.0075, 0.0042), railMat, false, true));
    scene.add(mesh3(laneRibbon(track, L, 0.0028, -0.0028, 0.0044), slotMat, false, false));
  });
  // meta a cuadros y marcas de salida de cada carril
  var chk = mesh3(trackRibbon(track, TRACK_HALF - 0.004, -TRACK_HALF + 0.004, 4, 0.0045, function (i) { return i < 4; }, 0.04), new THREE.MeshStandardMaterial({ map: T.checker, roughness: 0.6 }), false, true);
  scene.add(chk);
  track.offs.forEach(function (off, li) {
    var gl = trackRibbon(track, off + 0.03, off + 0.012, 2, 0.0045, function (i) { return i >= track.n - 26 && i < track.n - 8; });
    scene.add(mesh3(gl, new THREE.MeshStandardMaterial({ color: LANE_COLORS[li], roughness: 0.5 }), false, true));
    var gl2 = trackRibbon(track, off - 0.012, off - 0.03, 2, 0.0045, function (i) { return i >= track.n - 26 && i < track.n - 8; });
    scene.add(mesh3(gl2, new THREE.MeshStandardMaterial({ color: LANE_COLORS[li], roughness: 0.5 }), false, true));
  });
  // pórtico de salida
  var gant = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: '#3a3f47', metalness: 0.6, roughness: 0.4 });
  [1, -1].forEach(function (sd) { var e = edgePoint(track, 6, sd * (TRACK_HALF + 0.07)), pole = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.3, 0.012), gm); pole.position.set(e[0], 0.15, -e[1]); pole.castShadow = true; gant.add(pole); });
  var ea = edgePoint(track, 6, TRACK_HALF + 0.07), eb = edgePoint(track, 6, -TRACK_HALF - 0.07), beamL = Math.hypot(ea[0] - eb[0], ea[1] - eb[1]);
  var beam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, beamL), new THREE.MeshStandardMaterial({ color: '#d32f2f', roughness: 0.5 }));
  beam.position.set((ea[0] + eb[0]) / 2, 0.3, -(ea[1] + eb[1]) / 2); beam.rotation.y = track.ch[6]; beam.castShadow = true; gant.add(beam);
  var lightsM = [];
  for (var lq = 0; lq < 5; lq++) { var lm = new THREE.MeshStandardMaterial({ color: '#330000', emissive: '#ff0000', emissiveIntensity: 0 }), lb = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), lm); var f = (lq - 2) * 0.03; lb.position.set(beam.position.x + Math.sin(track.ch[6]) * f, 0.28, beam.position.z + Math.cos(track.ch[6]) * f); gant.add(lb); lightsM.push(lm); }
  scene.add(gant);
  var env = buildEnvironment(scene, track, T, rnd, bb, m);
  // farolas encendidas de noche
  if (tod === 'night') env.lamps.slice(0, 6).forEach(function (l) { var pl = new THREE.PointLight('#ffe6b0', 0.6, 1.6, 2); pl.position.set(l.position.x, 0.27, l.position.z); scene.add(pl); });
  // cámara: teleobjetivo, alta e inclinada (aspecto de maqueta)
  var camera = new THREE.PerspectiveCamera(24, W / H, 0.03, 60);
  var longX = (bb[2] - bb[0]) > (bb[3] - bb[1]);
  // la recta larga del tablero en vertical de la pantalla del móvil
  var az = longX ? Math.PI * 0.5 + 0.35 : 0.35;
  // en carrera la cámara mira en el sentido de la recta de salida (los coches suben por la pantalla), algo en diagonal
  var h0 = track.ch[0], azRace = Math.atan2(-Math.cos(h0), Math.sin(h0)) + 0.45;
  // posprocesado: tilt-shift + tono ACES + viñeta + calidez
  var rtType = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
  var rt = new THREE.WebGLRenderTarget(Math.round(W * pr), Math.round(H * pr), { type: rtType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
  var post = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: rt.texture }, res: { value: new THREE.Vector2(W * pr, H * pr) }, focus: { value: 0.45 }, band: { value: 0.12 }, amount: { value: 7.0 * pr }, exposure: { value: tod === 'night' ? 1.35 : 1.3 }, warm: { value: tod === 'dusk' ? 0.1 : tod === 'night' ? -0.06 : 0.05 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform vec2 res; uniform float focus; uniform float band; uniform float amount; uniform float exposure; uniform float warm; varying vec2 vUv;',
      'vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }',
      'void main(){',
      '  float d = abs(vUv.y - focus); float r = smoothstep(band, band + 0.32, d) * amount;',
      '  vec3 col = texture2D(tDiffuse, vUv).rgb; float tot = 1.0;',
      '  if (r > 0.3) { for (int i = 0; i < 20; i++) { float fi = float(i); float a = fi * 2.39996; float rr = sqrt((fi + 0.5) / 20.0); vec2 o = vec2(cos(a), sin(a)) * rr * r / res; col += texture2D(tDiffuse, vUv + o).rgb; tot += 1.0; } }',
      '  col /= tot; col = aces(col * exposure);',
      '  col = pow(col, vec3(1.0/2.2));\n  float lum = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(lum), col, 1.15);',
      '  col.r += warm * 0.6 * (1.0 - col.r); col.b -= warm * 0.5 * col.b;',
      '  vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.55;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'].join('\n'),
    depthTest: false, depthWrite: false
  });
  var postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
  G3 = { renderer: renderer, scene: scene, camera: camera, rt: rt, post: post, postScene: postScene, postCam: postCam, cars: {}, ghost: null, lights: lightsM,
    az: az, azRace: azRace, center: new THREE.Vector3(cx, 0, -cy), span: span, W: W, H: H, tgt: null, tod: tod, canvas: canvas, sun: sun, envRT: envRT, pm: pm };
  return G3;
}
function dispose3D() {
  if (!G3) return;
  try {
    G3.scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (mt) { mt.dispose(); }); });
    G3.rt.dispose(); G3.envRT.dispose(); G3.pm.dispose(); G3.renderer.dispose();
  } catch (e) { }
  if (G3.canvas) G3.canvas.style.display = 'none';
  G3 = null;
}
function car3D(r) {
  var key = r === 'ghost' ? 'ghost' : r.ent != null ? 'e' + r.ent : 'p';
  var o = G3.cars[key];
  if (!o) {
    o = carModel(r === 'ghost' ? CARS[R.ghost.car] : r.car);
    if (r === 'ghost') o.traverse(function (q) { if (q.material) { q.material = Array.isArray(q.material) ? q.material.map(function (mm) { mm = mm.clone(); mm.transparent = true; mm.opacity = 0.35; return mm; }) : q.material.clone(); if (!Array.isArray(q.material)) { q.material.transparent = true; q.material.opacity = 0.35; } q.castShadow = false; } });
    G3.scene.add(o); G3.cars[key] = o;
  }
  return o;
}
// cámara: sigue al coche con la orientación fija de la maqueta; TV más lejos y con retardo; Pan ve todo el tablero
function camera3D(dt, followPose) {
  var c = G3.camera, mode = S.cam, el, dist, tgt;
  if (mode === 'pano') { el = 1.0; dist = G3.span / (2 * Math.tan(c.fov * Math.PI / 360)) * 1.05; tgt = G3.center.clone(); }
  else {
    var fr = followPose.r, la = fr && fr.v ? fr.v * 0.3 : 0;
    tgt = V3(followPose.x + Math.cos(followPose.yaw) * la, followPose.y + Math.sin(followPose.yaw) * la, followPose.z || 0);
    el = mode === 'tv' ? 0.8 : 0.92; dist = mode === 'tv' ? 3.3 : 2.1;
  }
  if (!G3.tgt) G3.tgt = tgt.clone();
  var k = mode === 'pano' ? 1 : Math.min(1, dt * (mode === 'tv' ? 2.2 : 4));
  G3.tgt.lerp(tgt, k);
  var A = mode === 'pano' ? G3.az : G3.azRace;
  var off = new THREE.Vector3(Math.sin(A) * Math.cos(el), Math.sin(el), Math.cos(A) * Math.cos(el)).multiplyScalar(dist);
  c.position.copy(G3.tgt).add(off); c.lookAt(G3.tgt);
  G3.scene.fog.near = dist * 1.15; G3.scene.fog.far = dist * 4 + G3.span;
  // el foco del tilt-shift sigue la altura en pantalla del coche
  if (mode === 'pano') G3.post.uniforms.amount.value = 0;
  else { var p = tgt.clone().project(c); G3.post.uniforms.focus.value = Math.max(0.2, Math.min(0.8, p.y * 0.5 + 0.5)); G3.post.uniforms.amount.value = S.tilt === false ? 0 : 7.0 * G3.renderer.getPixelRatio(); }
}
function drawScene3D(dt, poses, followPose) {
  var seen = {};
  poses.cars.forEach(function (ps) {
    var o = car3D(ps.r); seen[ps.r.ent != null ? 'e' + ps.r.ent : 'p'] = 1;
    o.visible = true;
    o.position.set(ps.x, (ps.z || 0) + 0.0045 + (ps.lift ? 0.02 : 0), -ps.y);
    o.rotation.set(0, ps.yaw, 0);
    if (ps.off && !ps.lift) o.rotation.z = 0.25; // volcado de lado tras salirse
    // el coche se inclina un poco hacia fuera al derrapar
    if (!ps.off && ps.r && ps.r.slide) o.rotation.x = -ps.r.slide * ps.r.slideDir * 0.12;
    o.userData.head.emissiveIntensity = R.night ? 3 : R.dusk ? 2 : 1.2;
    // las ruedas giran con la velocidad
    var ud = o.userData, sp = ps.r && ps.r.v ? ps.r.v : 0;
    if (ud.wheels && dt) ud.wheels.forEach(function (w) { w.rotation.z -= sp * dt / ud.wr; });
  });
  if (poses.ghost) { var gp = poses.ghost, go = car3D('ghost'); go.visible = true; go.position.set(gp.x, (gp.z || 0) + 0.0045, -gp.y); go.rotation.set(0, gp.yaw, 0); seen.ghost = 1; }
  for (var k in G3.cars) if (!seen[k]) G3.cars[k].visible = false;
  // semáforo de salida
  var on = R.phase === 'lights' ? Math.min(5, Math.floor(R.lightT / 0.7)) : 0;
  G3.lights.forEach(function (m, i) { m.emissiveIntensity = i < on ? 3 : 0; });
  camera3D(dt, followPose);
  adaptQuality(dt);
  var r = G3.renderer;
  r.setRenderTarget(G3.rt); r.render(G3.scene, G3.camera);
  r.setRenderTarget(null); r.render(G3.postScene, G3.postCam);
}
// proyección de un punto del mundo a píxeles del lienzo 2D superpuesto
function project3D(x, y, z) {
  var v = V3(x, y, z).project(G3.camera);
  return [(v.x * 0.5 + 0.5) * G3.W, (-v.y * 0.5 + 0.5) * G3.H, v.z];
}
// marcadores sobre los coches: punto del color del carril y «TÚ» sobre el jugador
function drawMarkers3D(g, poses) {
  poses.cars.forEach(function (ps) {
    var r = ps.r, p = project3D(ps.x, ps.y, (ps.z || 0) + 0.075);
    if (p[2] > 1) return;
    if (r.isPlayer) {
      g.fillStyle = '#2ecc71'; g.beginPath(); g.arc(p[0], p[1] - 10, 11, 0, 7); g.fill();
      g.beginPath(); g.moveTo(p[0] - 5, p[1] - 2); g.lineTo(p[0] + 5, p[1] - 2); g.lineTo(p[0], p[1] + 5); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1] - 10, 11, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.font = '900 9px "Saira Condensed",system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TÚ', p[0], p[1] - 10);
    } else {
      g.fillStyle = r.color || '#fff'; g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    }
  });
}
// línea ideal (ayuda) sobre el carril, proyectada
function drawIdeal3D(g, r, prof) {
  var L = R.track.lanes[r.lane], n = L.n;
  for (var k = 4; k < 160; k += 4) {
    var i = (r.idx + k) % n, j = (r.idx + k + 4) % n, a = project3D(L.x[i], L.y[i], L.z[i] + 0.005), b = project3D(L.x[j], L.y[j], L.z[j] + 0.005);
    var v = prof ? prof[i] : 1, red = prof && r.v > v * 1.02;
    g.strokeStyle = red ? 'rgba(230,40,40,0.8)' : 'rgba(40,200,90,0.7)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  }
}

// calidad adaptable: si el móvil no llega a ~35 fps, baja la resolución interna (y después las sombras suaves)
function adaptQuality(dt) {
  if (!dt || R.paused) return;
  G3.fn = (G3.fn || 0) + 1; G3.ft = (G3.ft || 0) + dt;
  if (G3.fn < 90) return;
  var avg = G3.ft / G3.fn; G3.fn = 0; G3.ft = 0;
  if (avg < 0.029) return;
  var r = G3.renderer, pr = r.getPixelRatio();
  if (pr > 1.01) {
    pr = Math.max(1, pr - 0.5); r.setPixelRatio(pr); r.setSize(G3.W, G3.H, false);
    G3.rt.setSize(Math.round(G3.W * pr), Math.round(G3.H * pr)); G3.post.uniforms.res.value.set(G3.W * pr, G3.H * pr);
  } else if (r.shadowMap.type !== THREE.PCFShadowMap) { r.shadowMap.type = THREE.PCFShadowMap; G3.sun.shadow.mapSize.set(1024, 1024); if (G3.sun.shadow.map) { G3.sun.shadow.map.dispose(); G3.sun.shadow.map = null; } }
}
