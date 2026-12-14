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
var CAR_GEO = {};
function carModel(car) {
  var lv = LIVERY[car.id], a = ARCH[lv[0]], c1 = lv[2], c2 = lv[3] || '#ffffff', c3 = lv[4] || '#111111';
  var L = a.L * CAR3D, W = a.W * CAR3D, H = a.h * CAR3D * 1.25, grp = new THREE.Group();
  var paint = new THREE.MeshPhysicalMaterial({ color: c1, metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4 });
  var trim = new THREE.MeshStandardMaterial({ color: c2, metalness: 0.2, roughness: 0.4 });
  var black = new THREE.MeshStandardMaterial({ color: '#16181b', roughness: 0.6 });
  var glass = new THREE.MeshPhysicalMaterial({ color: '#1a2633', metalness: 0.5, roughness: 0.06, clearcoat: 1, envMapIntensity: 1.6 });
  var key = lv[0];
  var G = CAR_GEO[key];
  if (!G) {
    G = CAR_GEO[key] = {};
    // carrocería por secciones (loft): anchura del contorno cenital y perfil de alturas de un GT,
    // con sección redondeada (superelipse): morro bajo, aletas marcadas, zaga alta
    var pr = a.prof, clr = H * 0.1;
    var halfW = function (u) { // u: -0.5 cola .. 0.5 morro
      for (var q = 0; q < pr.length - 1; q++) if (u >= pr[q][0] && u <= pr[q + 1][0]) { var f = (u - pr[q][0]) / (pr[q + 1][0] - pr[q][0]); return (pr[q][1] + (pr[q + 1][1] - pr[q][1]) * f) * W / 2; }
      return pr[u < 0 ? 0 : pr.length - 1][1] * W / 2;
    };
    var hProf = a.open ? function (u) { return H * (0.3 + 0.12 * Math.exp(-Math.pow((u - 0.02) / 0.18, 2))); }
      : function (u) { var nose = Math.max(0, (u - 0.18) / 0.32); return H * (0.6 - 0.26 * nose * nose + 0.04 * Math.exp(-Math.pow((u + 0.3) / 0.12, 2))); };
    var NL = 26, NS = 18, pos = [], ind = [];
    for (var li = 0; li <= NL; li++) {
      var u = -0.5 + li / NL, x = u * L, hw = Math.max(0.0015, halfW(u)), hh = hProf(u);
      var endF = Math.pow(Math.min(1, (0.5 - Math.abs(u)) / 0.035 + 0.25), 0.5); // cantos de morro y cola redondeados
      for (var si = 0; si < NS; si++) {
        var t = si / NS * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
        var ex = 2 / 4.2, py = Math.sign(c) * Math.pow(Math.abs(c), ex) * hw * endF, pz = Math.sign(sn) * Math.pow(Math.abs(sn), ex);
        var zz = pz > 0 ? clr + hh * 0.5 + pz * hh * 0.5 * endF : clr + hh * 0.5 + pz * hh * 0.5;
        pos.push(x, zz, py);
      }
    }
    for (li = 0; li < NL; li++) for (var s2 = 0; s2 < NS; s2++) { var a0 = li * NS + s2, a1 = li * NS + (s2 + 1) % NS, b0 = a0 + NS, b1 = a1 + NS; ind.push(a0, a1, b0, a1, b1, b0); }
    // tapas
    var cF = pos.length / 3; pos.push(-0.5 * L, clr + hProf(-0.5) * 0.5, 0); var cB = pos.length / 3; pos.push(0.5 * L, clr + hProf(0.5) * 0.5, 0);
    for (s2 = 0; s2 < NS; s2++) { ind.push(cF, (s2 + 1) % NS, s2); ind.push(cB, NL * NS + s2, NL * NS + (s2 + 1) % NS); }
    G.body = new THREE.BufferGeometry(); G.body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.body.setIndex(ind); G.body.computeVertexNormals();
    G.bodyTop = clr + hProf(0);
    // habitáculo en gota: cristal oscuro, más estrecho, con el techo del color del coche
    if (a.cab && a.cab.t !== 'open') {
      var x0 = a.cab.x0, x1 = a.cab.x1, cwf = (a.cab.w || 0.75), ch = H * (a.cab.t === 'canopy' ? 0.36 : 0.42);
      var cp = [], ci = [], CL = 14, CS = 14;
      for (var lj = 0; lj <= CL; lj++) {
        var v = lj / CL, uu = x0 + (x1 - x0) * v, prof2 = Math.sin(Math.PI * Math.pow(v, 0.8)), base = clr + hProf(uu) - H * 0.02;
        var cw2 = halfW(uu) * cwf * (0.82 + 0.18 * prof2), chh = ch * Math.pow(prof2, 0.6);
        for (var sj = 0; sj <= CS; sj++) { var tt = sj / CS * Math.PI, cc = Math.cos(tt), ss = Math.sin(tt); cp.push(uu * L, base + Math.pow(ss, 0.7) * chh, Math.sign(cc) * Math.pow(Math.abs(cc), 0.7) * cw2); }
      }
      for (lj = 0; lj < CL; lj++) for (var sk = 0; sk < CS; sk++) { var q0 = lj * (CS + 1) + sk, q1 = q0 + 1, q2 = q0 + CS + 1, q3 = q2 + 1; ci.push(q0, q2, q1, q1, q2, q3); }
      G.cab = new THREE.BufferGeometry(); G.cab.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); G.cab.setIndex(ci); G.cab.computeVertexNormals();
      var rx0 = x0 + (x1 - x0) * 0.28, rx1 = x0 + (x1 - x0) * 0.72, rTop = clr + hProf((rx0 + rx1) / 2) - H * 0.02 + ch * 0.97;
      G.roof = new THREE.BoxGeometry((rx1 - rx0) * L, H * 0.04, halfW((rx0 + rx1) / 2) * cwf * 1.5); G.roof.translate((rx0 + rx1) / 2 * L, rTop, 0);
    } else {
      G.helmet = new THREE.SphereGeometry(W * 0.16, 12, 10); G.helmet.translate((a.cab && a.cab.x || 0) * L, G.bodyTop + W * 0.08, 0);
    }
    // franja de decoración sobre el capó y el techo
    G.stripe = null;
    // alerón trasero (estilo GT3) con derivas
    if (a.wing || ['gtf', 'gtm', 'wedge', 'p911gt', 'proto', 'p917', 'lmp', 'lmh', 'lmhnw', 'dtm', 'tcr', 'wrc', 'groupb'].indexOf(key) >= 0) {
      var wx = (a.wing && a.wing.x != null ? a.wing.x : -0.44) * L, wz = clr + hProf(-0.44) + H * 0.32;
      G.wing = new THREE.BoxGeometry(L * 0.09, H * 0.05, W * 0.96); G.wing.translate(wx, wz, 0);
      G.plates = new THREE.BoxGeometry(L * 0.12, H * 0.34, W * 0.02);
      var p1 = G.plates.clone(); p1.translate(wx, wz - H * 0.1, W * 0.47); var p2 = G.plates.clone(); p2.translate(wx, wz - H * 0.1, -W * 0.47);
      G.plates = mergeGeos([p1, p2]);
      var st1 = new THREE.BoxGeometry(L * 0.025, H * 0.38, W * 0.02); st1.translate(wx + L * 0.01, wz - H * 0.18, W * 0.2);
      var st2 = st1.clone(); st2.translate(0, 0, -W * 0.4); G.stands = mergeGeos([st1, st2]);
    }
    // ruedas con llanta
    var wr = H * 0.3, ww = W * 0.17, wy = a.open ? W * 0.58 : W * 0.42;
    var tyre = new THREE.CylinderGeometry(wr, wr, ww, 18); tyre.rotateX(Math.PI / 2);
    var rim = new THREE.CylinderGeometry(wr * 0.62, wr * 0.62, ww * 1.04, 12); rim.rotateX(Math.PI / 2);
    var ts = [], rs = [];
    [[a.wf, 1], [a.wf, -1], [a.wr, 1], [a.wr, -1]].forEach(function (q) { var t = tyre.clone(); t.translate(q[0] * L, wr, q[1] * wy); ts.push(t); var r = rim.clone(); r.translate(q[0] * L, wr, q[1] * (wy + ww * 0.03)); rs.push(r); });
    G.tyres = mergeGeos(ts); G.rims = mergeGeos(rs);
    // faros y pilotos
    var hl = new THREE.BoxGeometry(L * 0.025, H * 0.09, W * 0.16);
    var h1 = hl.clone(); h1.translate(L * 0.46, clr + hProf(0.46) * 0.55, W * 0.3); var h2 = hl.clone(); h2.translate(L * 0.46, clr + hProf(0.46) * 0.55, -W * 0.3); G.head = mergeGeos([h1, h2]);
    var t1 = hl.clone(); t1.translate(-L * 0.49, clr + hProf(-0.49) * 0.6, W * 0.32); var t2 = hl.clone(); t2.translate(-L * 0.49, clr + hProf(-0.49) * 0.6, -W * 0.32); G.tail = mergeGeos([t1, t2]);
    G.splitter = new THREE.BoxGeometry(L * 0.06, H * 0.03, W * 0.9); G.splitter.translate(L * 0.47, clr * 0.8, 0);
  }
  function add(geo, mat, cast) { if (!geo) return; var m = new THREE.Mesh(geo, mat); m.castShadow = cast !== false; m.receiveShadow = true; grp.add(m); return m; }
  add(G.body, paint);
  add(G.cab, glass); add(G.roof, paint);
  add(G.helmet, new THREE.MeshStandardMaterial({ color: c2, roughness: 0.3, metalness: 0.2 }));
  add(G.stripe, trim, false);
  add(G.wing, black); add(G.plates, paint); add(G.stands, black);
  add(G.tyres, black); add(G.rims, new THREE.MeshStandardMaterial({ color: '#c9ced4', metalness: 0.9, roughness: 0.25 }), false);
  add(G.splitter, black, false);
  var headMat = new THREE.MeshStandardMaterial({ color: '#fff7dd', emissive: '#fff1c4', emissiveIntensity: 1.6 });
  var tailMat = new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff1a10', emissiveIntensity: 1.2 });
  add(G.head, headMat, false); add(G.tail, tailMat, false);
  grp.userData = { L: L, head: headMat, tail: tailMat, paint: paint };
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
    if (r === 'ghost') o.traverse(function (q) { if (q.material) { q.material = q.material.clone(); q.material.transparent = true; q.material.opacity = 0.35; q.castShadow = false; } });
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
