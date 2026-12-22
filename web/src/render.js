// ===== RENDER: vista superior en perspectiva diagonal =====
function makeCamera(track, W, H, pitchDeg) {
  var bb = track.bbox, cxm = (bb[0] + bb[2]) / 2, cym = (bb[1] + bb[3]) / 2;
  var ext = Math.max(bb[2] - bb[0], bb[3] - bb[1]) + 0.8;
  var pitch = (pitchDeg || 54) * Math.PI / 180, cp = Math.cos(pitch), sp = Math.sin(pitch);
  var D = ext * 1.35;
  function raw(yaw, x, y, z) {
    var dx = x - cxm, dy = y - cym, c = Math.cos(yaw), s = Math.sin(yaw);
    var xr = dx * c - dy * s, yr = dx * s + dy * c;
    var zc = yr * cp - z * sp + D, yc = yr * sp + z * cp;
    return [xr / zc, -yc / zc, zc];
  }
  var cands = [];
  for (var dg = 0; dg < 360; dg += 5) { var m90 = dg % 90; if (m90 >= 25 && m90 <= 65) cands.push(dg); }
  var best = null;
  cands.forEach(function (deg) {
    var yaw = deg * Math.PI / 180, mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    for (var i = 0; i < track.n; i += 8) {
      for (var o = -1; o <= 1; o += 2) {
        var nx = -Math.sin(track.ch[i]) * 0.42 * o, ny = Math.cos(track.ch[i]) * 0.42 * o;
        var p = raw(yaw, track.cx[i] + nx, track.cy[i] + ny, 0);
        mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]);
      }
    }
    var sc = Math.min(W / (mxx - mnx), H / (mxy - mny));
    // preferimos la recta de meta abajo (más cerca de la cámara)
    var st = raw(yaw, track.cx[0], track.cy[0], 0);
    var score = sc * (1 + 0.04 * (st[1] - (mny + mxy) / 2) / (mxy - mny));
    if (!best || score > best.score) best = { score: score, sc: sc, yaw: yaw, mnx: mnx, mxx: mxx, mny: mny, mxy: mxy };
  });
  var yaw = best.yaw, sc = best.sc * 0.95;
  var ox = W / 2 - (best.mnx + best.mxx) / 2 * sc, oy = H / 2 - (best.mny + best.mxy) / 2 * sc;
  return {
    yaw: yaw, scale: sc,
    p: function (x, y, z) { var r = raw(yaw, x, y, z || 0); return [ox + r[0] * sc, oy + r[1] * sc, r[2]]; },
    px: function (x, y, z) { var r = raw(yaw, x, y, z || 0); return sc / r[2]; } // píxeles por metro aprox.
  };
}

function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}

function edgePoint(track, i, off) {
  i = ((i % track.n) + track.n) % track.n;
  return [track.cx[i] - Math.sin(track.ch[i]) * off, track.cy[i] + Math.cos(track.ch[i]) * off];
}
// altura de un punto de la pista (puentes + peralte del lado exterior)
function zAt(track, i, off) {
  i = ((i % track.n) + track.n) % track.n;
  var side = track.ck[i] > 0 ? -1 : 1;
  return track.cz[i] + track.bank[i] * Math.max(0, side * off + TRACK_HALF) * 0.18;
}
var RPASS = null; // null: todo · 'ground': nivel del suelo · 'upper': tramos elevados (puentes)
function inPass(track, i) {
  i = ((i % track.n) + track.n) % track.n;
  if (track.cz[i] < -0.5) return false; // v6.22: lo que va bajo el tablero no se dibuja
  if (!RPASS) return true;
  var up = track.cz[i] > Z_SPLIT;
  return RPASS === 'upper' ? up : !up;
}
function ringPath(g, cam, track, o1, o2, i0, i1, z, fixedZ) {
  // cinta entre desplazamientos o1 y o2 desde i0 hasta i1
  var p, i, e, st = false, under = function (q) { return track.cz[((q % track.n) + track.n) % track.n] < -0.5; };
  g.beginPath();
  for (i = i0; i <= i1; i++) { if (under(i)) continue; e = edgePoint(track, i, o1); p = cam.p(e[0], e[1], fixedZ != null ? fixedZ : (z || 0) + zAt(track, i, o1)); if (!st) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); st = true; }
  for (i = i1; i >= i0; i--) { if (under(i)) continue; e = edgePoint(track, i, o2); p = cam.p(e[0], e[1], fixedZ != null ? fixedZ : (z || 0) + zAt(track, i, o2)); g.lineTo(p[0], p[1]); }
  g.closePath();
}

var VIEW = { x: 0, y: 0 };
function baseT(g, dpr) { g.setTransform(dpr, 0, 0, dpr, -VIEW.x * dpr, -VIEW.y * dpr); }
// cinta rellena por tramos (válida aunque el trazado se cruce, p. ej. el ocho)
function ribbon(g, cam, track, o1, o2, step, test, fixedZ) {
  for (var i = 0; i < track.n; i += step) {
    var mid = Math.min(track.n - 1, i + (step >> 1));
    if (!inPass(track, mid) || (test && !test(mid))) continue;
    ringPath(g, cam, track, o1, o2, i, Math.min(i + step + 1, track.n), 0, fixedZ); g.fill();
  }
  if (inPass(track, track.n - 1) && (!test || test(track.n - 1))) { ringPath(g, cam, track, o1, o2, track.n - 1, track.n + 1, 0, fixedZ); g.fill(); }
}
// línea a un desplazamiento fijo, dibujada por tramos para respetar la capa
function strokeOff(g, cam, track, off, step) {
  var CH = 24;
  for (var c = 0; c < track.n; c += CH) {
    if (!inPass(track, Math.min(track.n - 1, c + (CH >> 1)))) continue;
    g.beginPath(); var st = false;
    for (var i = c; i <= Math.min(c + CH, track.n); i += step) { if (track.cz[i % track.n] < -0.5) continue; var e = edgePoint(track, i, off), p = cam.p(e[0], e[1], zAt(track, i, off)), was = st; st = true; if (!was) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }
    g.stroke();
  }
}
// raíl de un carril siguiendo su geometría real (incluye embudos)
function strokeLane(g, cam, track, L) {
  var CH = 24;
  for (var c = 0; c < track.n; c += CH) {
    if (!inPass(track, Math.min(track.n - 1, c + (CH >> 1)))) continue;
    g.beginPath(); var st = false;
    for (var i = c; i <= Math.min(c + CH, track.n); i += 2) { var j = i % track.n; if (L.z[j] < -0.5) continue; var p = cam.p(L.x[j], L.y[j], L.z[j]), was = st; st = true; if (!was) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }
    g.stroke();
  }
}
// línea paralela al carril (sigue también los cruces)
function strokeLaneSide(g, cam, track, L, d) {
  var CH = 24;
  for (var c = 0; c < track.n; c += CH) {
    if (!inPass(track, Math.min(track.n - 1, c + (CH >> 1)))) continue;
    g.beginPath();
    for (var i = c; i <= Math.min(c + CH, track.n); i += 2) { var j = i % track.n, nx = -Math.sin(L.h[j]), ny = Math.cos(L.h[j]), p = cam.p(L.x[j] + nx * d, L.y[j] + ny * d, L.z[j]); if (i === c) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }
    g.stroke();
  }
}
function strokeLaneRange(g, cam, track, L, i0, i1) {
  g.beginPath();
  for (var i = i0; i <= i1; i += 2) { var j = ((i % track.n) + track.n) % track.n, p = cam.p(L.x[j], L.y[j], L.z[j]); if (i === i0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }
  g.stroke();
}
function polyline(g, cam, track, off, z, step, keep) {
  if (!keep) g.beginPath();
  for (var i = 0; i <= track.n; i += step) {
    var e = edgePoint(track, i % track.n, off), p = cam.p(e[0], e[1], z);
    if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]);
  }
  g.closePath();
}
function signAt(g, cam, track, i, off, text, bg, fg, avg) {
  var e = edgePoint(track, i, off), b0 = cam.p(e[0], e[1], track.cz[i]), b1 = cam.p(e[0], e[1], track.cz[i] + 0.06), fs = Math.max(9, avg * 0.045);
  g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(b0[0], b0[1]); g.lineTo(b1[0], b1[1]); g.stroke();
  g.font = '900 ' + fs + 'px "Saira Condensed",system-ui,sans-serif'; var w = Math.max(fs * 2.2, g.measureText(text).width + fs * 0.8);
  g.fillStyle = bg; rrect(g, b1[0] - w / 2, b1[1] - fs * 0.75, w, fs * 1.35, 3); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1; g.stroke();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, b1[0], b1[1] - fs * 0.06);
}

// ---------- utilidades de escenario ----------
function distToTrack(track, x, y) {
  var m = 1e9;
  for (var i = 0; i < track.n; i += 6) { if (track.cz[i] < -0.5) continue; var d = Math.hypot(track.cx[i] - x, track.cy[i] - y); if (d < m) m = d; }
  return m;
}
function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
function polyPath(g, pts) { g.beginPath(); pts.forEach(function (p, k) { if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); }

// Piezas especiales: nieve, chicane deslizante, embudo (side swipe), salto
function drawFeatures(g, cam, track, avg, rnd) {
  var i, n = track.n, done = {};
  for (i = 0; i < n; i += 3) {
    var f = track.feat[i]; if (!f || !inPass(track, i)) continue;
    var i1 = Math.min(i + 4, n);
    if (f === 'slip') { g.fillStyle = 'rgba(225,240,255,0.5)'; ringPath(g, cam, track, TRACK_HALF - 0.01, -TRACK_HALF + 0.01, i, i1, 0); g.fill(); }
    if (f === 'skid') { g.fillStyle = ((i / 6) | 0) % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)'; ringPath(g, cam, track, TRACK_HALF - 0.01, -TRACK_HALF + 0.01, i, i1, 0); g.fill(); }
    if (f === 'merge' && track.mw[i] < 0.995) {
      g.fillStyle = ((i / 6) | 0) % 2 ? 'rgba(255,213,74,0.55)' : 'rgba(20,20,20,0.55)';
      ringPath(g, cam, track, TRACK_HALF - 0.01, TRACK_HALF - 0.05, i, i1, 0); g.fill();
      ringPath(g, cam, track, -TRACK_HALF + 0.05, -TRACK_HALF + 0.01, i, i1, 0); g.fill();
    }
    if (f === 'mud') { g.fillStyle = ((i / 6) | 0) % 2 ? 'rgba(110,72,38,0.62)' : 'rgba(92,60,30,0.66)'; ringPath(g, cam, track, TRACK_HALF - 0.005, -TRACK_HALF + 0.005, i, i1, 0); g.fill(); }
    if (f === 'hump') { g.fillStyle = ((i / 6) | 0) % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.18)'; ringPath(g, cam, track, TRACK_HALF - 0.01, -TRACK_HALF + 0.01, i, i1, 0); g.fill(); }
  }
  // copos de nieve
  for (var q = 0; q < 1200; q++) {
    var ii = (rnd() * n) | 0; if (track.feat[ii] !== 'slip' || !inPass(track, ii)) continue;
    var of = (rnd() * 2 - 1) * TRACK_HALF, e = edgePoint(track, ii, of), p = cam.p(e[0], e[1], zAt(track, ii, of));
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(p[0], p[1], 1.6, 1.6);
  }
  // charcos de barro
  for (var q2 = 0; q2 < 700; q2++) {
    var i2 = (rnd() * n) | 0; if (track.feat[i2] !== 'mud' || !inPass(track, i2)) continue;
    var o2 = (rnd() * 2 - 1) * TRACK_HALF, e2 = edgePoint(track, i2, o2), p2 = cam.p(e2[0], e2[1], 0), r2 = cam.px(e2[0], e2[1], 0) * (0.006 + rnd() * 0.02);
    g.fillStyle = rnd() < 0.5 ? 'rgba(60,38,18,0.55)' : 'rgba(150,105,60,0.45)'; g.beginPath(); g.ellipse(p2[0], p2[1], r2 * 1.6, r2, 0, 0, Math.PI * 2); g.fill();
  }
  // carteles
  var last = '';
  for (i = 0; i < n; i++) {
    var f2 = track.feat[i];
    if (f2 && f2 !== last && inPass(track, i)) {
      var side = -(TRACK_HALF + 0.12);
      if (f2 === 'slip') signAt(g, cam, track, i, side, '❄ NIEVE', '#e3f2fd', '#0d47a1', avg);
      if (f2 === 'skid') signAt(g, cam, track, i, side, 'DESLIZANTE', '#fff3e0', '#e65100', avg);
      if (f2 === 'merge') signAt(g, cam, track, i, side, '⚠ EMBUDO', '#ffd54a', '#111', avg);
      if (f2 === 'mud') signAt(g, cam, track, i, side, 'BARRO', '#8d6e63', '#fff', avg);
      if (f2 === 'hump') signAt(g, cam, track, i, side, 'SALTO', '#ff7043', '#fff', avg);
      if (f2 === 'bank') signAt(g, cam, track, i, side, 'PERALTE', '#90caf9', '#0d1b2a', avg);
      if (f2 === 'changer') signAt(g, cam, track, i, side, '⇄ CAMBIO', '#00e5ff', '#002b36', avg);
    }
    last = f2;
  }
}

function drawTrackSurface(g, cam, track, avg, rnd, opts, up) {
  // sombra de la pista
  if (!up) {
    g.save(); g.translate(2, 3); g.fillStyle = 'rgba(0,0,0,0.12)';
    ribbon(g, cam, track, TRACK_HALF + 0.04, -TRACK_HALF - 0.04, 10); g.restore();
    // sombra del puente sobre el suelo
    var sv = RPASS; RPASS = null; g.save(); g.translate(10, 14); g.fillStyle = 'rgba(0,0,0,0.25)';
    ribbon(g, cam, track, TRACK_HALF + 0.035, -TRACK_HALF - 0.035, 6, function (i) { return track.cz[i] > 0.02; }, 0); g.restore(); RPASS = sv;
  } else {
    // puente: pilares de hormigón y tablero con canto, más suave y limpio
    var dk = 0.03; // grosor del tablero
    for (var pq = 0; pq < track.n; pq += 30) {
      if (track.cz[pq] < BRIDGE_H * 0.6) continue;
      var pw = TRACK_HALF * 0.55, eA = edgePoint(track, pq, pw), eB = edgePoint(track, pq, -pw), zt = track.cz[pq] - dk;
      var a0 = cam.p(eA[0], eA[1], 0), a1 = cam.p(eA[0], eA[1], zt), b0 = cam.p(eB[0], eB[1], 0), b1 = cam.p(eB[0], eB[1], zt);
      var gp = g.createLinearGradient(a0[0], a0[1], b0[0], b0[1]); gp.addColorStop(0, '#d9dde2'); gp.addColorStop(1, '#9ea6b0');
      g.fillStyle = gp; polyPath(g, [a0, b0, b1, a1]); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.12)'; polyPath(g, [[b0[0], b0[1]], [b1[0], b1[1]], [b1[0] + 3, b1[1] + 2], [b0[0] + 3, b0[1] + 2]]); g.fill();
    }
    [-1, 1].forEach(function (sd) {
      var off = sd * (TRACK_HALF + 0.035);
      for (var wq = 0; wq < track.n; wq += 3) {
        if (!inPass(track, wq) || track.cz[wq] < 0.012) continue;
        var w1 = Math.min(wq + 3, track.n - 1), e0 = edgePoint(track, wq, off), e1 = edgePoint(track, w1, off);
        var t0 = cam.p(e0[0], e0[1], track.cz[wq]), t1 = cam.p(e1[0], e1[1], track.cz[w1]), u0 = cam.p(e0[0], e0[1], Math.max(0, track.cz[wq] - dk)), u1 = cam.p(e1[0], e1[1], Math.max(0, track.cz[w1] - dk));
        g.fillStyle = sd > 0 ? '#b7bec7' : '#c9cfd6'; polyPath(g, [t0, t1, u1, u0]); g.fill();
        // pretil: una banda clara con su sombra
        var r0 = cam.p(e0[0], e0[1], track.cz[wq] + 0.012), r1 = cam.p(e1[0], e1[1], track.cz[w1] + 0.012);
        g.fillStyle = '#eef1f4'; polyPath(g, [t0, t1, r1, r0]); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(t0[0], t0[1]); g.lineTo(t1[0], t1[1]); g.stroke();
      }
    });
  }
  // muro bajo el lado alto de las curvas peraltadas
  for (var bq = 0; bq < track.n; bq += 4) {
    if (!track.bank[bq] || !inPass(track, bq)) continue;
    var sdb = track.ck[bq] > 0 ? -1 : 1, oe = sdb * (TRACK_HALF + 0.035), b1q = Math.min(bq + 5, track.n);
    var ea = edgePoint(track, bq, oe), eb = edgePoint(track, b1q, oe);
    g.fillStyle = '#6b717a'; polyPath(g, [cam.p(ea[0], ea[1], zAt(track, bq, oe)), cam.p(eb[0], eb[1], zAt(track, b1q, oe)), cam.p(eb[0], eb[1], 0), cam.p(ea[0], ea[1], 0)]); g.fill();
  }
  // oclusión: el césped se oscurece junto a la pista
  if (!up) { g.fillStyle = 'rgba(8,30,10,0.16)'; ribbon(g, cam, track, TRACK_HALF + 0.13, -TRACK_HALF - 0.13, 10); g.fillStyle = 'rgba(8,30,10,0.12)'; ribbon(g, cam, track, TRACK_HALF + 0.075, -TRACK_HALF - 0.075, 10); }
  // canto de la pieza (grosor del plástico) y borde gris
  if (!up) { g.save(); g.translate(0, Math.max(1.5, avg * 0.012)); g.fillStyle = '#4b5058'; ribbon(g, cam, track, TRACK_HALF + 0.035, -TRACK_HALF - 0.035, 10); g.restore(); }
  g.fillStyle = track.dirt ? '#7a5a38' : '#8d939c';
  ribbon(g, cam, track, TRACK_HALF + 0.035, -TRACK_HALF - 0.035, 10);
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = Math.max(0.8, avg * 0.004);
  strokeOff(g, cam, track, TRACK_HALF + 0.033, 3); strokeOff(g, cam, track, -TRACK_HALF - 0.033, 3);
  // pianos
  var seg = 4;
  for (var k = 0; k < track.n; k += seg) {
    if (track.dirt || Math.abs(track.ck[k]) < 1e-6 || !inPass(track, k)) continue;
    var ou = track.ck[k] > 0 ? -1 : 1, red = ((k / seg) | 0) % 2;
    g.fillStyle = red ? '#e3262c' : '#f4f4f4';
    ringPath(g, cam, track, ou * (TRACK_HALF - 0.005), ou * (TRACK_HALF + 0.035), k, Math.min(k + seg, track.n), 0); g.fill();
    g.fillStyle = red ? '#f4f4f4' : '#e3262c';
    ringPath(g, cam, track, -ou * (TRACK_HALF - 0.005), -ou * (TRACK_HALF + 0.022), k, Math.min(k + seg, track.n), 0); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.18)'; ringPath(g, cam, track, ou * (TRACK_HALF + 0.026), ou * (TRACK_HALF + 0.035), k, Math.min(k + seg, track.n), 0); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; ringPath(g, cam, track, ou * (TRACK_HALF - 0.005), ou * (TRACK_HALF + 0.002), k, Math.min(k + seg, track.n), 0); g.fill();
  }
  // asfalto con textura
  g.fillStyle = track.dirt ? '#a87a48' : '#3a3d44';
  ribbon(g, cam, track, TRACK_HALF - 0.004, -TRACK_HALF + 0.004, 10);
  for (var n2 = 0; n2 < 4000; n2++) {
    var ii3 = (rnd() * track.n) | 0, of3 = (rnd() * 2 - 1) * (TRACK_HALF - 0.01); if (!inPass(track, ii3)) continue; var ep3 = edgePoint(track, ii3, of3), pp3 = cam.p(ep3[0], ep3[1], zAt(track, ii3, of3));
    g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.07)'; g.fillRect(pp3[0], pp3[1], 1.2, 1.2);
  }
  // goma de los neumáticos a ambos lados de cada ranura y un leve brillo del plástico
  track.lanes.forEach(function (L, li) {
    if (li >= track.nMain) return;
    g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = Math.max(2, avg * 0.05); strokeLane(g, cam, track, L);
  });
  (function () { var b0 = cam.p(track.bbox[0], track.bbox[1], 0), b1 = cam.p(track.bbox[2], track.bbox[3], 0), sh = g.createLinearGradient(b0[0], b0[1], b1[0], b1[1]);
    sh.addColorStop(0, 'rgba(255,255,255,0.07)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,0.04)');
    g.fillStyle = sh; ribbon(g, cam, track, TRACK_HALF - 0.004, -TRACK_HALF + 0.004, 10); })();
  if (opts && opts.rain) { // pista mojada: más oscura, con reflejos y charcos
    g.fillStyle = 'rgba(10,20,40,0.22)'; ribbon(g, cam, track, TRACK_HALF - 0.004, -TRACK_HALF + 0.004, 10);
    for (var pd = 0; pd < 60 + track.n / 40; pd++) {
      var pi2 = (rnd() * track.n) | 0, po2 = (rnd() * 2 - 1) * (TRACK_HALF - 0.03); if (!inPass(track, pi2)) continue;
      var pe2 = edgePoint(track, pi2, po2), pp2 = cam.p(pe2[0], pe2[1], zAt(track, pi2, po2)), pr2 = cam.px(pe2[0], pe2[1], 0) * (0.01 + rnd() * 0.03);
      var pg2 = g.createRadialGradient(pp2[0] - pr2 * 0.3, pp2[1] - pr2 * 0.3, 0, pp2[0], pp2[1], pr2 * 1.6); pg2.addColorStop(0, 'rgba(190,215,255,0.35)'); pg2.addColorStop(1, 'rgba(190,215,255,0)');
      g.fillStyle = pg2; g.beginPath(); g.ellipse(pp2[0], pp2[1], pr2 * 1.6, pr2, 0, 0, 7); g.fill();
    }
  }
  // líneas blancas de borde
  g.strokeStyle = track.dirt ? 'rgba(70,45,22,0.55)' : 'rgba(245,245,245,0.85)'; g.lineWidth = Math.max(1, avg * 0.006);
  strokeOff(g, cam, track, TRACK_HALF - 0.014, 2); strokeOff(g, cam, track, -TRACK_HALF + 0.014, 2);
  drawFeatures(g, cam, track, avg, rnd);
  // juntas entre piezas
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1;
  for (var j = 0; j < track.n; j += 35) {
    if (!inPass(track, j)) continue;
    var e1 = edgePoint(track, j, TRACK_HALF + 0.035), e2 = edgePoint(track, j, -TRACK_HALF - 0.035);
    var p1 = cam.p(e1[0], e1[1], zAt(track, j, TRACK_HALF + 0.035)), p2 = cam.p(e2[0], e2[1], zAt(track, j, -TRACK_HALF - 0.035));
    g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke();
    // pestañas de enganche en los dos bordes
    [1, -1].forEach(function (sd) {
      g.fillStyle = '#6c727b'; ringPath(g, cam, track, sd * (TRACK_HALF + 0.034), sd * (TRACK_HALF + 0.018), j - 2, j + 2, 0); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)'; ringPath(g, cam, track, sd * (TRACK_HALF + 0.034), sd * (TRACK_HALF + 0.03), j - 2, j + 2, 0); g.fill();
    });
  }
  // carriles: línea de color + raíles metálicos + ranura
  g.lineJoin = 'round';
  // ranuras de los cambios de carril (en X)
  track.lanes.forEach(function (L, li) {
    if (li < track.nMain) return;
    var c = track.changers[track.paths[li].c];
    g.strokeStyle = '#6f757e'; g.lineWidth = Math.max(2, avg * 0.02); strokeLaneRange(g, cam, track, L, c[0] - 2, c[1] + 2);
    g.strokeStyle = '#c9cdd3'; g.lineWidth = Math.max(1.4, avg * 0.015); strokeLaneRange(g, cam, track, L, c[0] - 2, c[1] + 2);
    g.strokeStyle = '#08080a'; g.lineWidth = Math.max(0.8, avg * 0.007); strokeLaneRange(g, cam, track, L, c[0] - 2, c[1] + 2);
  });
  track.lanes.forEach(function (L, li) {
    if (li >= track.nMain) return;
    g.strokeStyle = LANE_COLORS[li]; g.globalAlpha = 0.4; g.lineWidth = Math.max(1, avg * 0.004);
    if (!track.merges.length && !track.digital) strokeLaneSide(g, cam, track, L, 0.045);
    g.globalAlpha = 1;
    // raíles de cobre a los lados de la ranura
    g.strokeStyle = '#4a2f1c'; g.lineWidth = Math.max(2, avg * 0.026); strokeLane(g, cam, track, L);
    g.strokeStyle = track.dirt ? '#8b8f94' : '#e3a575'; g.lineWidth = Math.max(1.6, avg * 0.02); strokeLane(g, cam, track, L);
    g.strokeStyle = track.dirt ? '#5c6066' : '#a8653a'; g.lineWidth = Math.max(1.1, avg * 0.012); strokeLane(g, cam, track, L);
    g.strokeStyle = '#08080a'; g.lineWidth = Math.max(0.9, avg * 0.008); strokeLane(g, cam, track, L);
    g.strokeStyle = 'rgba(70,74,80,0.9)'; g.lineWidth = Math.max(0.4, avg * 0.0025); strokeLane(g, cam, track, L);
  });
  if (up) return;
  // meta a cuadros + parrilla
  var cells = 10;
  for (var cI = 0; cI < cells; cI++) for (var r = 0; r < 2; r++) {
    var oA = TRACK_HALF - (2 * TRACK_HALF) * cI / cells, oB = TRACK_HALF - (2 * TRACK_HALF) * (cI + 1) / cells;
    g.fillStyle = (cI + r) % 2 ? '#111' : '#fafafa'; ringPath(g, cam, track, oA, oB, r * 2, r * 2 + 2, 0); g.fill();
  }
  track.offs.forEach(function (off, li) {
    g.fillStyle = LANE_COLORS[li]; ringPath(g, cam, track, off + 0.03, off + 0.012, track.n - 26, track.n - 8, 0); g.fill();
    ringPath(g, cam, track, off - 0.012, off - 0.03, track.n - 26, track.n - 8, 0); g.fill();
  });
  if (track.digital) for (var gr = 0; gr < 4; gr++) track.offs.forEach(function (off, li) {
    // casillas de la parrilla escalonada
    var bi2 = track.n - 14 - Math.round((0.14 + gr * 0.32 + li * 0.12) / SIM_DS);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2; ringPath(g, cam, track, off + 0.045, off - 0.045, bi2, bi2 + 3, 0); g.stroke();
  });
  // zona de boxes (repostaje)
  if (opts.pit) {
    var p0i = track.pit[0], p1i = track.pit[1];
    g.fillStyle = 'rgba(255,213,74,0.22)'; ringPath(g, cam, track, TRACK_HALF - 0.01, -TRACK_HALF + 0.01, p0i, p1i, 0); g.fill();
    for (var hz = p0i; hz < p1i; hz += 4) { g.fillStyle = 'rgba(255,213,74,0.55)'; ringPath(g, cam, track, TRACK_HALF - 0.01, TRACK_HALF - 0.035, hz, hz + 2, 0); g.fill(); ringPath(g, cam, track, -TRACK_HALF + 0.035, -TRACK_HALF + 0.01, hz, hz + 2, 0); g.fill(); }
    [p0i, p1i].forEach(function (ii) { g.fillStyle = '#ffd54a'; ringPath(g, cam, track, TRACK_HALF, -TRACK_HALF, ii, ii + 1, 0); g.fill(); });
    var pe = edgePoint(track, (p0i + p1i) >> 1, -(TRACK_HALF + 0.1)), pp0 = cam.p(pe[0], pe[1], 0.02), fsz = Math.max(10, avg * 0.06);
    g.fillStyle = '#111'; rrect(g, pp0[0] - fsz * 1.5, pp0[1] - fsz * 0.8, fsz * 3, fsz * 1.5, 4); g.fill(); g.strokeStyle = '#ffd54a'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#ffd54a'; g.font = '900 ' + fsz + 'px "Saira Condensed",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIT', pp0[0], pp0[1]);
  }
  // líneas de sector (S2 y S3)
  [1, 2].forEach(function (q) {
    var si = Math.round(track.n * q / 3);
    for (var d = 0; d < 8; d++) {
      var oA = TRACK_HALF + 0.035 - (2 * TRACK_HALF + 0.07) * d / 8, oB = TRACK_HALF + 0.035 - (2 * TRACK_HALF + 0.07) * (d + 0.55) / 8;
      g.fillStyle = 'rgba(255,213,74,0.9)'; ringPath(g, cam, track, oA, oB, si, si + 1, 0); g.fill();
    }
    var e = edgePoint(track, si, -(TRACK_HALF + 0.09)), b0 = cam.p(e[0], e[1], 0), b1 = cam.p(e[0], e[1], 0.06);
    g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(b0[0], b0[1]); g.lineTo(b1[0], b1[1]); g.stroke();
    var fs = Math.max(9, avg * 0.05);
    g.fillStyle = '#ffd54a'; rrect(g, b1[0] - fs * 1.1, b1[1] - fs * 0.75, fs * 2.2, fs * 1.3, 3); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#111'; g.font = '900 ' + fs + 'px "Saira Condensed",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('S' + (q + 1), b1[0], b1[1] - fs * 0.08);
  });
}

// Dibuja el escenario estático (maqueta + pista) en un canvas fuera de pantalla
function renderTrackLayer(track, cam, W, H, dpr, opts) {
  opts = opts || {};
  var cv = document.createElement('canvas');
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  var g = cv.getContext('2d');
  g.scale(dpr, dpr);
  var rnd = seeded(track.n * 7 + 13);
  var avg = cam.px(track.cx[0], track.cy[0], 0);
  var upper = opts.pass === 'upper';
  RPASS = track.hasUpper ? (upper ? 'upper' : 'ground') : null;
  if (upper) { drawTrackSurface(g, cam, track, avg, rnd, opts, true); RPASS = null; return cv; }
  // fondo: sala clara con suelo de baldosas
  var bg = g.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H / 2, Math.max(W, H) * 0.8);
  bg.addColorStop(0, '#EEF2F6'); bg.addColorStop(1, '#AEB9C6');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  var bb = track.bbox, m = 0.62;
  // suelo del garaje: baldosas en perspectiva
  g.strokeStyle = 'rgba(12,24,40,0.07)'; g.lineWidth = 1;
  var fz = -0.12, ext = 3.5;
  for (var fx = Math.floor(bb[0] - m - ext); fx <= bb[2] + m + ext; fx += 0.6) { var q1 = cam.p(fx, bb[1] - m - ext, fz), q2 = cam.p(fx, bb[3] + m + ext, fz); g.beginPath(); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.stroke(); }
  for (var fy = Math.floor(bb[1] - m - ext); fy <= bb[3] + m + ext; fy += 0.6) { var q3 = cam.p(bb[0] - m - ext, fy, fz), q4 = cam.p(bb[2] + m + ext, fy, fz); g.beginPath(); g.moveTo(q3[0], q3[1]); g.lineTo(q4[0], q4[1]); g.stroke(); }
  // sombra del tablero sobre el suelo
  var shd = [[bb[0] - m, bb[1] - m], [bb[2] + m, bb[1] - m], [bb[2] + m, bb[3] + m], [bb[0] - m, bb[3] + m]].map(function (c) { var q = cam.p(c[0] + 0.12, c[1] - 0.1, fz); return q; });
  g.fillStyle = 'rgba(0,0,0,0.35)'; polyPath(g, shd); g.fill();
  // tablero con grosor
  var corners = [[bb[0] - m, bb[1] - m], [bb[2] + m, bb[1] - m], [bb[2] + m, bb[3] + m], [bb[0] - m, bb[3] + m]];
  var top = corners.map(function (c) { return cam.p(c[0], c[1], 0); });
  var bot = corners.map(function (c) { return cam.p(c[0], c[1], -0.12); });
  for (var f = 0; f < 4; f++) {
    var a = f, b = (f + 1) % 4, quad = [top[a], top[b], bot[b], bot[a]];
    var area = 0; for (var q = 0; q < 4; q++) { var q2 = (q + 1) % 4; area += quad[q][0] * quad[q2][1] - quad[q2][0] * quad[q][1]; }
    if (area > 0) continue;
    var wg = g.createLinearGradient(quad[0][0], quad[0][1], quad[3][0], quad[3][1]);
    wg.addColorStop(0, f % 2 ? '#7a5332' : '#6a4529'); wg.addColorStop(1, '#3a2414');
    g.fillStyle = wg; polyPath(g, quad); g.fill();
    g.save(); polyPath(g, quad); g.clip(); g.strokeStyle = 'rgba(40,22,8,0.35)'; g.lineWidth = 1;
    for (var vg = 0; vg < 7; vg++) { var tq = (vg + 0.5) / 7; g.beginPath(); g.moveTo(quad[0][0] + (quad[3][0] - quad[0][0]) * tq, quad[0][1] + (quad[3][1] - quad[0][1]) * tq); g.bezierCurveTo(quad[0][0] + (quad[1][0] - quad[0][0]) * 0.3, quad[0][1] + (quad[3][1] - quad[0][1]) * (tq + 0.08), quad[0][0] + (quad[1][0] - quad[0][0]) * 0.7, quad[1][1] + (quad[2][1] - quad[1][1]) * (tq - 0.08), quad[1][0] + (quad[2][0] - quad[1][0]) * tq, quad[1][1] + (quad[2][1] - quad[1][1]) * tq); g.stroke(); }
    g.restore();
  }
  // césped con textura de briznas (tesela procedural) y franjas de corte
  polyPath(g, top); g.fillStyle = '#4a8634'; g.fill();
  g.save(); polyPath(g, top); g.fillStyle = g.createPattern(grassTile(), 'repeat'); g.globalAlpha = 0.95; g.fill(); g.restore();
  g.save(); polyPath(g, top); g.clip();
  for (var sx = bb[0] - m; sx < bb[2] + m; sx += 0.5) {
    var st = [cam.p(sx, bb[1] - m, 0), cam.p(sx + 0.25, bb[1] - m, 0), cam.p(sx + 0.25, bb[3] + m, 0), cam.p(sx, bb[3] + m, 0)];
    g.fillStyle = 'rgba(255,255,160,0.06)'; polyPath(g, st); g.fill();
  }
  // manchas de color: césped más vivo y desigual
  var area = (bb[2] - bb[0] + 2 * m) * (bb[3] - bb[1] + 2 * m);
  for (var bl = 0; bl < Math.min(160, 18 + area * 1.2); bl++) {
    var bx = bb[0] - m + rnd() * (bb[2] - bb[0] + 2 * m), by = bb[1] - m + rnd() * (bb[3] - bb[1] + 2 * m), bp = cam.p(bx, by, 0), br = cam.px(bx, by, 0) * (0.25 + rnd() * 0.6);
    var gg = g.createRadialGradient(bp[0], bp[1], 0, bp[0], bp[1], br), dark = rnd() < 0.55;
    gg.addColorStop(0, dark ? 'rgba(20,70,20,0.22)' : 'rgba(180,220,90,0.14)'); gg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gg; g.beginPath(); g.ellipse(bp[0], bp[1], br, br * 0.62, 0, 0, 7); g.fill();
  }

  // macizos de flores
  for (var fb = 0; fb < Math.min(14, 2 + area * 0.12); fb++) {
    var fx = bb[0] - m + 0.2 + rnd() * (bb[2] - bb[0] + 2 * m - 0.4), fy = bb[1] - m + 0.2 + rnd() * (bb[3] - bb[1] + 2 * m - 0.4);
    if (distToTrack(track, fx, fy) < TRACK_HALF + 0.35) continue;
    var col = ['#e53935', '#fdd835', '#ab47bc', '#ff7043', '#f5f5f5'][(rnd() * 5) | 0];
    for (var fl = 0; fl < 26; fl++) { var a3 = rnd() * 6.28, rr3 = Math.sqrt(rnd()) * 0.09, fp = cam.p(fx + Math.cos(a3) * rr3, fy + Math.sin(a3) * rr3 * 0.7, 0); g.fillStyle = fl % 3 ? col : '#2e6b2a'; g.fillRect(fp[0], fp[1], 2, 2); }
  }
  g.restore();
  g.lineWidth = 2; g.strokeStyle = '#9c7048'; polyPath(g, top); g.stroke();
  // arcén de tierra a lo largo de toda la pista, más ancho por fuera de las curvas
  (function () {
    var dirt = g.createPattern(dirtTile(), 'repeat');
    [1, -1].forEach(function (sd) {
      for (var i = 0; i < track.n; i += 2) {
        if (track.cz[i] > 0.005 || track.cz[i] < -0.5 || track.bank[i]) continue;
        var outer = (track.ck[i] > 0 ? -1 : 1) === sd && Math.abs(track.ck[i]) > 0.8;
        var w = 0.05 + 0.025 * Math.sin(i * 0.05 + sd) + (outer ? 0.07 + Math.min(0.06, Math.abs(track.ck[i]) * 0.02) : 0);
        g.fillStyle = dirt; ringPath(g, cam, track, sd * (TRACK_HALF + 0.03), sd * (TRACK_HALF + 0.035 + w), i, Math.min(i + 3, track.n), 0); g.fill();
      }
    });
    // borde del arcén: tierra más oscura que se funde con el césped
    g.fillStyle = 'rgba(60,40,15,0.08)'; ribbon(g, cam, track, TRACK_HALF + 0.15, -TRACK_HALF - 0.15, 6, function (i) { return track.cz[i] < 0.005; });
  })();
  drawTrackSurface(g, cam, track, avg, rnd, opts, false);
  // guardarraíl metálico continuo por fuera del arcén, con postes y sombra
  drawGuardrails(g, cam, track, avg, rnd);
  // grada junto a la recta más larga (lado exterior)
  var bestI = 0, bestLen = 0, run = 0;
  for (var si = 0; si < track.n; si++) { if (Math.abs(track.ck[si]) < 1e-6 && track.cz[si] < 0.003 && !track.feat[si]) { run++; if (run > bestLen) { bestLen = run; bestI = si; } } else run = 0; }
  var s0 = bestI - bestLen + Math.round(bestLen * 0.2), s1 = bestI - Math.round(bestLen * 0.2);
  var stand = [];
  for (var row = 0; row < 4; row++) {
    var off1 = -(TRACK_HALF + 0.12 + row * 0.06), zz = 0.02 + row * 0.03;
    var okRow = true;
    [s0, s1].forEach(function (ii) { var e = edgePoint(track, ii, off1 - 0.06); if (distToTrack(track, e[0], e[1]) < 0.3) okRow = false; });
    if (!okRow) break;
    stand.push([off1, zz]);
  }
  stand.forEach(function (rw, ri) {
    var off1 = rw[0], zz = rw[1];
    var pA = [], pB = [];
    for (var ii = s0; ii <= s1; ii += 4) { var e = edgePoint(track, ii, off1); pA.push(cam.p(e[0], e[1], zz)); var e2b = edgePoint(track, ii, off1 - 0.06); pB.push(cam.p(e2b[0], e2b[1], zz)); }
    // frente del escalón
    var fr = []; for (var ii2 = s0; ii2 <= s1; ii2 += 4) { var e3 = edgePoint(track, ii2, off1); fr.push(cam.p(e3[0], e3[1], zz - 0.03)); }
    g.fillStyle = '#5b6470'; polyPath(g, pA.concat(fr.slice().reverse())); g.fill();
    g.fillStyle = '#7d8794'; polyPath(g, pA.concat(pB.slice().reverse())); g.fill();
    // asientos y público (cuerpo + cabeza)
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1; g.beginPath(); pB.forEach(function (q, k) { if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke();
    var hr = Math.max(1.1, avg * 0.0075);
    for (var pi = 0; pi < pA.length; pi++) {
      for (var h2 = 0; h2 < 3; h2++) {
        if (rnd() < 0.12) continue;
        var x = pA[pi][0] + (pB[pi][0] - pA[pi][0]) * (0.3 + rnd() * 0.4) + (rnd() - 0.5) * 4, y = pA[pi][1] + (pB[pi][1] - pA[pi][1]) * 0.5 - 2;
        g.fillStyle = ['#e53935', '#fdd835', '#1e88e5', '#fafafa', '#43a047', '#ff7043', '#8e24aa', '#263238'][(rnd() * 8) | 0];
        rrect(g, x - hr, y - hr * 0.3, hr * 2, hr * 2.2, hr * 0.6); g.fill();
        g.fillStyle = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'][(rnd() * 5) | 0];
        g.beginPath(); g.arc(x, y - hr * 0.9, hr * 0.85, 0, 7); g.fill();
        if (rnd() < 0.08) { g.fillStyle = ['#e10600', '#ffd54a', '#1e57b8'][(rnd() * 3) | 0]; g.fillRect(x + hr, y - hr * 4, hr * 2.4, hr * 1.6); g.fillStyle = '#333'; g.fillRect(x + hr * 0.8, y - hr * 4, hr * 0.4, hr * 4); }
      }
    }
  });
  // techo voladizo sobre la última fila
  if (stand.length) {
    var last = stand[stand.length - 1], offR = last[0] - 0.07, zR = last[1] + 0.09, roofF = [], roofB = [];
    for (var iR = s0; iR <= s1; iR += 4) { var eF = edgePoint(track, iR, last[0] + 0.03), eB = edgePoint(track, iR, offR); roofF.push(cam.p(eF[0], eF[1], zR)); roofB.push(cam.p(eB[0], eB[1], zR + 0.01)); }
    for (iR = 0; iR < roofB.length; iR += Math.max(2, (roofB.length / 6) | 0)) { var eP = edgePoint(track, s0 + iR * 4, offR), pb0 = cam.p(eP[0], eP[1], 0), pb1 = roofB[iR]; g.strokeStyle = '#4a5260'; g.lineWidth = Math.max(1.5, avg * 0.01); g.beginPath(); g.moveTo(pb0[0], pb0[1]); g.lineTo(pb1[0], pb1[1]); g.stroke(); }
    var rgR = g.createLinearGradient(roofF[0][0], roofF[0][1], roofB[0][0], roofB[0][1]); rgR.addColorStop(0, 'rgba(235,240,245,0.92)'); rgR.addColorStop(1, 'rgba(150,160,175,0.95)');
    g.fillStyle = rgR; polyPath(g, roofF.concat(roofB.slice().reverse())); g.fill();
    g.strokeStyle = '#e10600'; g.lineWidth = Math.max(1.2, avg * 0.008); g.beginPath(); roofF.forEach(function (q, k) { if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1;
    for (iR = 0; iR < roofF.length; iR += 2) { g.beginPath(); g.moveTo(roofF[iR][0], roofF[iR][1]); g.lineTo(roofB[iR][0], roofB[iR][1]); g.stroke(); }
  }
  // árboles
  var trees = [];
  var nTrees = Math.max(34, Math.min(170, Math.round(area * 1.6)));
  for (var tt = 0; tt < nTrees * 12 && trees.length < nTrees; tt++) {
    var tx = bb[0] - m + 0.1 + rnd() * (bb[2] - bb[0] + 2 * m - 0.2), ty = bb[1] - m + 0.1 + rnd() * (bb[3] - bb[1] + 2 * m - 0.2);
    if (distToTrack(track, tx, ty) < TRACK_HALF + 0.42) continue;
    var kind = rnd() < 0.3 ? 1 : rnd() < 0.25 ? 2 : 0;
    trees.push([tx, ty, kind === 2 ? 0.04 + rnd() * 0.03 : 0.07 + rnd() * 0.06, kind, rnd()]);
    // a veces en grupo
    if (kind === 0 && rnd() < 0.35) for (var gq = 0; gq < 2; gq++) { var gx = tx + (rnd() - 0.5) * 0.3, gy = ty + (rnd() - 0.5) * 0.3; if (distToTrack(track, gx, gy) > TRACK_HALF + 0.42) trees.push([gx, gy, 0.06 + rnd() * 0.05, rnd() < 0.5 ? 0 : 1, rnd()]); }
  }
  trees.sort(function (A, B) { return cam.p(B[0], B[1], 0)[2] - cam.p(A[0], A[1], 0)[2]; });
  trees.forEach(function (tr) {
    var base = cam.p(tr[0], tr[1], 0), topp = cam.p(tr[0], tr[1], tr[2] * 1.3), rr = cam.px(tr[0], tr[1], 0) * tr[2];
    if (tr[3] === 1) { // conífera: capas triangulares
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(base[0] + rr * 0.6, base[1] + rr * 0.25, rr * 0.8, rr * 0.45, 0, 0, 7); g.fill();
      var tip = cam.p(tr[0], tr[1], tr[2] * 2.6);
      for (var ly = 0; ly < 3; ly++) {
        var yb = base[1] + (tip[1] - base[1]) * (0.12 + ly * 0.25), w2 = rr * (1 - ly * 0.24), yt = base[1] + (tip[1] - base[1]) * (0.55 + ly * 0.22);
        g.fillStyle = ['#1f5a2a', '#25703a', '#2f8446'][ly]; g.beginPath(); g.moveTo(base[0] - w2, yb); g.lineTo(base[0] + w2, yb); g.lineTo(base[0], ly === 2 ? tip[1] : yt); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(base[0] - w2, yb); g.lineTo(base[0], ly === 2 ? tip[1] : yt); g.lineTo(base[0] - w2 * 0.3, yb); g.closePath(); g.fill();
      }
      return;
    }
    if (tr[3] === 2) { // arbusto
      for (var bu = 0; bu < 3; bu++) { var bpx = base[0] + (bu - 1) * rr * 0.7, bpy = base[1] - rr * 0.4 - (bu === 1 ? rr * 0.3 : 0); var bg2 = g.createRadialGradient(bpx - rr * 0.3, bpy - rr * 0.3, 1, bpx, bpy, rr); bg2.addColorStop(0, '#8bc34a'); bg2.addColorStop(1, '#2e6b2a'); g.fillStyle = bg2; g.beginPath(); g.arc(bpx, bpy, rr, 0, 7); g.fill(); }
      return;
    }
    drawLeafyTree(g, base, topp, rr, tr[4], rnd);
  });
  // edificio de boxes al otro lado de la recta de la grada (caja 3D con ventanas)
  (function () {
    var p0 = s0, p1 = s1; if (p1 - p0 < 40) return;
    var o1 = TRACK_HALF + 0.16, o2 = TRACK_HALF + 0.36, hgt = 0.085, ok = true;
    [p0, (p0 + p1) >> 1, p1].forEach(function (ii) { var e = edgePoint(track, ii, o2 + 0.04); if (distToTrack(track, e[0], e[1]) < o2 - 0.02) ok = false; });
    if (!ok) return;
    function P(ii, off, z) { var e = edgePoint(track, ii, off); return cam.p(e[0], e[1], z); }
    var idx = []; for (var ii = p0; ii <= p1; ii += 4) idx.push(ii);
    function line(off, z) { return idx.map(function (q) { return P(q, off, z); }); }
    var A = line(o1, 0), B = line(o2, 0), At = line(o1, hgt), Bt = line(o2, hgt), n = A.length;
    // asfalto del pit lane
    g.fillStyle = '#4a4e56'; polyPath(g, line(TRACK_HALF + 0.07, 0).concat(A.slice().reverse())); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; for (var k = 0; k < n - 1; k += 2) { var m1 = P(idx[k], (TRACK_HALF + 0.07 + o1) / 2, 0), m2 = P(idx[k + 1], (TRACK_HALF + 0.07 + o1) / 2, 0); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(m1[0], m1[1]); g.lineTo(m2[0], m2[1]); g.stroke(); }
    // sombra
    g.fillStyle = 'rgba(0,0,0,0.28)'; polyPath(g, B.concat(Bt.slice().reverse()).map(function (q) { return [q[0] + 9, q[1] + 6]; })); g.fill();
    function wall(F, T, col, win) {
      for (var k = 0; k < F.length - 1; k++) {
        var q = [F[k], F[k + 1], T[k + 1], T[k]];
        g.fillStyle = col; polyPath(g, q); g.fill();
        if (win) { // ventanas del piso superior
          var lerp = function (u, v) { return [q[0][0] + (q[1][0] - q[0][0]) * u + (q[3][0] - q[0][0]) * v, q[0][1] + (q[1][1] - q[0][1]) * u + (q[3][1] - q[0][1]) * v]; };
          g.fillStyle = 'rgba(120,180,230,0.85)'; polyPath(g, [lerp(0.12, 0.62), lerp(0.88, 0.62), lerp(0.88, 0.9), lerp(0.12, 0.9)]); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.35)'; polyPath(g, [lerp(0.15, 0.8), lerp(0.5, 0.8), lerp(0.45, 0.88), lerp(0.15, 0.88)]); g.fill();
        }
      }
    }
    wall(B, Bt, '#aeb5be', true);
    wall([A[0], B[0]], [At[0], Bt[0]], '#9aa1aa', false); wall([A[n - 1], B[n - 1]], [At[n - 1], Bt[n - 1]], '#9aa1aa', false);
    wall(A, At, '#dfe3e8', true);
    // portones de los garajes con colores de equipo
    var teams = ['#c8102e', '#1e57b8', '#f5c400', '#2e7d32', '#ff7a00', '#5a2a82', '#00a19b', '#111'];
    for (k = 0; k < n - 1; k++) {
      var d1 = P(idx[k], o1, 0), d2 = P(idx[k + 1], o1, 0), d3 = P(idx[k + 1], o1, hgt * 0.5), d4 = P(idx[k], o1, hgt * 0.5);
      var sh = function (q1, q2, f) { return [q1[0] + (q2[0] - q1[0]) * f, q1[1] + (q2[1] - q1[1]) * f]; };
      var g1 = sh(d1, d2, 0.12), g2 = sh(d1, d2, 0.88), g3 = sh(d4, d3, 0.88), g4 = sh(d4, d3, 0.12);
      g.fillStyle = '#20252d'; polyPath(g, [g1, g2, g3, g4]); g.fill();
      g.fillStyle = teams[k % teams.length]; polyPath(g, [g4, g3, sh(g3, g2, 0.18), sh(g4, g1, 0.18)]); g.fill();
    }
    // tejado con equipos de climatización
    var rg = g.createLinearGradient(At[0][0], At[0][1], Bt[0][0], Bt[0][1]); rg.addColorStop(0, '#f2f4f6'); rg.addColorStop(1, '#a9b0b8');
    g.fillStyle = rg; polyPath(g, At.concat(Bt.slice().reverse())); g.fill();
    for (k = 1; k < n - 1; k += 3) {
      var c0 = P(idx[k], (o1 + o2) / 2 + 0.03, hgt), c1 = P(idx[k], (o1 + o2) / 2 + 0.03, hgt + 0.014), cw = Math.max(2, avg * 0.02);
      g.fillStyle = '#7b828c'; g.fillRect(c1[0] - cw, c1[1] - cw * 0.6, cw * 2, cw * 1.2); g.fillStyle = '#5b626b'; g.fillRect(c1[0] - cw, c1[1] + cw * 0.6, cw * 2, Math.max(1, c0[1] - c1[1]));
      g.strokeStyle = '#3c424a'; g.lineWidth = 1; g.beginPath(); g.arc(c1[0], c1[1], cw * 0.45, 0, 7); g.stroke();
    }
    g.strokeStyle = '#e10600'; g.lineWidth = Math.max(1.5, avg * 0.012); g.beginPath(); At.forEach(function (q, k2) { if (k2) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke();
    var mid = At[n >> 1], mid2 = Bt[n >> 1];
    g.fillStyle = '#111'; g.font = '900 ' + Math.max(8, avg * 0.05) + 'px "Saira Condensed",system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PIT', (mid[0] + mid2[0]) / 2, (mid[1] + mid2[1]) / 2);
    // muro de boxes
    g.strokeStyle = '#f2f2f2'; g.lineWidth = Math.max(1, avg * 0.008); g.beginPath();
    for (ii = p0; ii <= p1; ii += 4) { var w = P(ii, TRACK_HALF + 0.07, 0.015); if (ii === p0) g.moveTo(w[0], w[1]); else g.lineTo(w[0], w[1]); }
    g.stroke();
  })();
  // vallas de protección, farolas y puestos de comisarios
  (function () {
    var run = 0;
    for (var i = 0; i < track.n; i++) {
      var straight = Math.abs(track.ck[i]) < 1e-6 && track.cz[i] < 0.003;
      run = straight ? run + 1 : 0;
      if (straight && run % 90 === 45) { // farola
        var sdl = ((i / 90) | 0) % 2 ? 1 : -1, ol = sdl * (TRACK_HALF + 0.36), el2 = edgePoint(track, i, ol);
        if (distToTrack(track, el2[0], el2[1]) > TRACK_HALF + 0.3) {
          var f0 = cam.p(el2[0], el2[1], 0), f1 = cam.p(el2[0], el2[1], 0.24), eh = edgePoint(track, i, sdl * (TRACK_HALF + 0.26)), f2 = cam.p(eh[0], eh[1], 0.25);
          g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = Math.max(1.5, avg * 0.01); g.beginPath(); g.moveTo(f0[0], f0[1]); g.lineTo(f0[0] + (f1[1] - f0[1]) * -0.5, f0[1] + 4); g.stroke();
          g.strokeStyle = '#6b737e'; g.lineWidth = Math.max(1.3, avg * 0.009); g.beginPath(); g.moveTo(f0[0], f0[1]); g.lineTo(f1[0], f1[1]); g.lineTo(f2[0], f2[1]); g.stroke();
          g.fillStyle = '#fff6c8'; g.beginPath(); g.ellipse(f2[0], f2[1] + 1, Math.max(2, avg * 0.016), Math.max(1.2, avg * 0.008), 0, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 0.8; g.stroke();
        }
      }
      if (Math.abs(track.ck[i]) > 2 && i % 140 === 70) { // puesto de comisarios
        var om = (track.ck[i] > 0 ? 1 : -1) * (TRACK_HALF + 0.17), em = edgePoint(track, i, om);
        if (distToTrack(track, em[0], em[1]) > TRACK_HALF + 0.12) {
          var mp = cam.p(em[0], em[1], 0), mt = cam.p(em[0], em[1], 0.035), sz = Math.max(3, avg * 0.028);
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(mp[0] - sz + 3, mp[1] - sz * 0.3 + 2, sz * 2, sz * 0.8);
          g.fillStyle = '#ff7a00'; g.fillRect(mt[0] - sz, mt[1], sz * 2, mp[1] - mt[1] + 1); g.fillStyle = '#f2f2f2'; g.fillRect(mt[0] - sz * 1.15, mt[1] - sz * 0.5, sz * 2.3, sz * 0.6);
          g.fillStyle = '#1e88e5'; g.fillRect(mt[0] + sz * 0.6, mt[1] - sz * 1.8, sz * 0.9, sz * 0.6); g.fillStyle = '#333'; g.fillRect(mt[0] + sz * 0.55, mt[1] - sz * 1.8, sz * 0.12, sz * 1.4);
        }
      }
    }
  })();
  drawSpectators(g, cam, track, avg, rnd, s0, s1);
  // vallas publicitarias en las rectas (marcas inventadas)
  var ADS = [['SLOTMAX', '#e10600', '#fff'], ['TURBO·GT', '#111', '#ffd54a'], ['PISTA 32', '#1e57b8', '#fff'], ['GRIP+', '#ffd54a', '#111'], ['VOLTIA', '#00a19b', '#fff'], ['CHISPA', '#ff7a00', '#111'], ['RACE OIL', '#2e7d32', '#fff']];
  var runA = 0, adk = 0;
  for (var ai = 0; ai < track.n; ai++) {
    if (Math.abs(track.ck[ai]) < 1e-6 && track.cz[ai] < 0.003 && !track.feat[ai]) runA++; else runA = 0;
    if (runA > 0 && runA % 70 === 0 && (ai < s0 || ai > s1)) {
      var sd = adk % 2 ? 1 : -1, oA = sd * (TRACK_HALF + 0.11), e5 = edgePoint(track, ai - 30, oA), e6 = edgePoint(track, ai, oA);
      if (distToTrack(track, e5[0], e5[1]) < TRACK_HALF + 0.06 || distToTrack(track, e6[0], e6[1]) < TRACK_HALF + 0.06) continue;
      var ad = ADS[(adk++ + track.n) % ADS.length], q1 = cam.p(e5[0], e5[1], 0), q2 = cam.p(e6[0], e6[1], 0), q3 = cam.p(e6[0], e6[1], 0.035), q4 = cam.p(e5[0], e5[1], 0.035);
      g.fillStyle = 'rgba(0,0,0,0.25)'; polyPath(g, [[q1[0] + 3, q1[1] + 2], [q2[0] + 3, q2[1] + 2], [q2[0] + 5, q2[1] + 5], [q1[0] + 5, q1[1] + 5]]); g.fill();
      g.fillStyle = ad[1]; polyPath(g, [q1, q2, q3, q4]); g.fill();
      g.save(); g.translate((q1[0] + q3[0]) / 2, (q1[1] + q3[1]) / 2); g.rotate(Math.atan2(q2[1] - q1[1], q2[0] - q1[0]));
      var wq = Math.hypot(q2[0] - q1[0], q2[1] - q1[1]); g.fillStyle = ad[2]; g.font = '900 ' + Math.max(6, Math.min(Math.abs(q4[1] - q1[1]) * 0.7, wq / 6)) + 'px "Saira Condensed",system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ad[0], 0, 0); g.restore();
    }
  }
  // pilas de neumáticos en curvas cerradas
  for (var kk = 0; kk < track.n; kk += 26) {
    if (Math.abs(track.ck[kk]) < 2.2) continue;
    var ou2 = track.ck[kk] > 0 ? -1 : 1, e4 = edgePoint(track, kk, ou2 * (TRACK_HALF + 0.27));
    if (distToTrack(track, e4[0], e4[1]) < TRACK_HALF + 0.15) continue;
    for (var z = 0; z < 3; z++) {
      var p4 = cam.p(e4[0], e4[1], z * 0.012), rr2 = avg * 0.026;
      g.fillStyle = '#151515'; g.beginPath(); g.ellipse(p4[0], p4[1], rr2, rr2 * 0.62, 0, 0, 7); g.fill();
      g.strokeStyle = z === 2 ? '#f2f2f2' : '#d32f2f'; g.lineWidth = 1.2; g.stroke();
    }
  }
  // luz de sol: cálida arriba a la izquierda, fresca abajo a la derecha
  var sun = g.createLinearGradient(0, 0, W, H); sun.addColorStop(0, 'rgba(255,236,190,0.10)'); sun.addColorStop(0.5, 'rgba(255,255,255,0)'); sun.addColorStop(1, 'rgba(30,50,90,0.12)');
  g.fillStyle = sun; g.fillRect(0, 0, W, H);
  RPASS = null;
  return cv;
}
// pórtico de salida con semáforo (se dibuja por encima de los coches)
function drawGantry(g, cam, track, lights) {
  var i = 6, h = 0.2, o = TRACK_HALF + 0.06;
  if (track.cz[i] > 0.003) return;
  var L = edgePoint(track, i, o), Rr = edgePoint(track, i, -o);
  var l0 = cam.p(L[0], L[1], 0), l1 = cam.p(L[0], L[1], h), r0 = cam.p(Rr[0], Rr[1], 0), r1 = cam.p(Rr[0], Rr[1], h), ppm = cam.px(L[0], L[1], 0);
  g.strokeStyle = '#3a3f47'; g.lineWidth = Math.max(2, ppm * 0.018); g.lineCap = 'round';
  g.beginPath(); g.moveTo(l0[0], l0[1]); g.lineTo(l1[0], l1[1]); g.moveTo(r0[0], r0[1]); g.lineTo(r1[0], r1[1]); g.stroke();
  var t1 = cam.p(L[0], L[1], h + 0.03), t2 = cam.p(Rr[0], Rr[1], h + 0.03);
  g.fillStyle = '#1b1e23'; polyPath(g, [l1, r1, t2, t1]); g.fill();
  g.strokeStyle = '#e10600'; g.lineWidth = Math.max(1, ppm * 0.006); g.beginPath(); g.moveTo(t1[0], t1[1]); g.lineTo(t2[0], t2[1]); g.stroke();
  for (var k = 0; k < 5; k++) {
    var f = 0.3 + k * 0.1, x = l1[0] + (r1[0] - l1[0]) * f, y = l1[1] + (r1[1] - l1[1]) * f + (t1[1] - l1[1]) * 0.5, rr = Math.max(1.5, ppm * 0.009);
    var on = lights > k;
    g.fillStyle = on ? '#ff2a1a' : '#3a1210'; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    if (on) { g.fillStyle = 'rgba(255,60,30,0.35)'; g.beginPath(); g.arc(x, y, rr * 2.4, 0, 7); g.fill(); }
  }
}

// ---- coches (sprites dibujados con volumen) ----
var CAR_VIS = 1.45; // exageración visual del tamaño del coche

function carArch(car) { return ARCH[LIVERY[car.id][0]]; }

function carPose(r, track) {
  var L = track.lanes[r.lane];
  if (r.off) {
    var o = r.off;
    if (o.t < 1.6) return { x: o.x, y: o.y, yaw: o.rot, z: o.z, off: true };
    var sz = laneSample(L, r.s, r.idx).z || 0;
    // el comisario levanta el coche y lo devuelve al carril
    var sm = laneSample(L, r.s, r.idx), pv = carArch(r.car).L * CAR_VIS * 0.36;
    var tx = sm.x - Math.cos(sm.h) * pv, ty = sm.y - Math.sin(sm.h) * pv;
    var f = Math.min(1, (o.t - 1.6) / (OFF_TIME - 1.75)); f = f * f * (3 - 2 * f);
    var dy = sm.h - o.rot; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    return { x: o.x + (tx - o.x) * f, y: o.y + (ty - o.y) * f, yaw: o.rot + dy * f, z: 0.09 * Math.sin(Math.PI * f) + sz * f, off: true, lift: true };
  }
  var smp = laneSample(L, r.s, r.idx);
  var ang = r.slide * r.slideDir * 0.7; // v6.8.1: el ángulo que se ve es un 30 % menor que el físico (se cruzaba demasiado a la vista)
  var yaw = smp.h + ang;
  var piv = carArch(r.car).L * CAR_VIS * 0.36; // distancia guía-centro
  // el coche pivota sobre la guía delantera: la cola barre hacia fuera
  var air = r.airT > 0 && r.airMax ? Math.sin(Math.PI * (1 - r.airT / r.airMax)) * 0.05 : 0;
  return { x: smp.x - Math.cos(yaw) * piv, y: smp.y - Math.sin(yaw) * piv, yaw: yaw, z: (smp.z || 0) + air, off: false, gx: smp.x, gy: smp.y };
}

function spriteAt(g, cam, spr, cv, x, y, z, yaw, dpr, alpha) {
  var k = CAR_VIS / spr.ppm, d = 0.05;
  var fx = Math.cos(yaw), fy = Math.sin(yaw), rx = Math.sin(yaw), ry = -Math.cos(yaw);
  var p0 = cam.p(x, y, z), pF = cam.p(x + fx * d, y + fy * d, z), pR = cam.p(x + rx * d, y + ry * d, z);
  g.setTransform(dpr * (pF[0] - p0[0]) / d * k, dpr * (pF[1] - p0[1]) / d * k, dpr * (pR[0] - p0[0]) / d * k, dpr * (pR[1] - p0[1]) / d * k, dpr * (p0[0] - VIEW.x), dpr * (p0[1] - VIEW.y));
  if (alpha != null) g.globalAlpha = alpha;
  g.drawImage(cv, -spr.w / 2, -spr.h / 2);
  g.globalAlpha = 1;
}

function drawCar(g, cam, r, pose, num, dpr, ghost) {
  var a = carArch(r.car);
  var ppm = Math.max(200, Math.round(cam.px(pose.x, pose.y, 0) * dpr * 1.25 / 50) * 50);
  var spr = carSprite(r.car, ppm, r.custom);
  if (ghost) { spriteAt(g, cam, spr, spr.cv, pose.x, pose.y, a.h * CAR_VIS, pose.yaw, dpr, 0.38); baseT(g, dpr); return; }
  var h = a.h * CAR_VIS * 1.3, z = pose.z; // un poco más alto: más volumen en pantalla
  spriteAt(g, cam, spr, spr.sil, pose.x + SHADOW.x + z * 0.4, pose.y + SHADOW.y + z * 0.5, pose.groundZ != null ? pose.groundZ : 0, pose.yaw, dpr, Math.max(0.12, SHADOW.a - z * 2));
  // estela de velocidad: cuanto más rápido, más se nota
  if (r.st && r.v > 0) {
    var sf = r.v / r.st.vmax;
    if (sf > 0.4) for (var tk = 3; tk >= 1; tk--) {
      var bk = r.v * 0.028 * tk;
      spriteAt(g, cam, spr, spr.cv, pose.x - Math.cos(pose.yaw) * bk, pose.y - Math.sin(pose.yaw) * bk, z + h, pose.yaw, dpr, 0.22 * (sf - 0.4) / 0.6 / tk);
    }
  }
  // sombra de contacto pegada al coche (ancla el coche al suelo)
  spriteAt(g, cam, spr, spr.sil, pose.x, pose.y, pose.groundZ != null ? pose.groundZ : 0, pose.yaw, dpr, Math.max(0.08, 0.42 - z * 3));
  // ruedas, laterales en degradado (más oscuros abajo) y techo con modelado
  if (spr.wheels) spriteAt(g, cam, spr, spr.wheels, pose.x, pose.y, z + h * 0.12, pose.yaw, dpr);
  var sides = spr.sides || [spr.side, spr.side, spr.side];
  for (var li = 0; li < 7; li++) { var fz = 0.08 + li * 0.13; spriteAt(g, cam, spr, sides[li < 2 ? 0 : li < 5 ? 1 : 2], pose.x, pose.y, z + h * fz, pose.yaw, dpr); }
  spriteAt(g, cam, spr, spr.cv, pose.x, pose.y, z + h, pose.yaw, dpr);
  if (spr.shade) spriteAt(g, cam, spr, spr.shade, pose.x, pose.y, z + h, pose.yaw, dpr, 0.75);
  // reflejo del barniz según hacia dónde mira el coche respecto a la luz (arriba a la izquierda)
  if (spr.gloss) { var lk = Math.cos(pose.yaw - 2.3); spriteAt(g, cam, spr, spr.gloss, pose.x, pose.y, z + h, pose.yaw, dpr, 0.08 + 0.26 * Math.max(0, lk)); }
  baseT(g, dpr);
  // luces de freno al levantar el dedo
  if (r.v != null && !pose.off) {
    var braking = r._pv != null && r.v < r._pv - 0.004 && r.v > 0.3; r._pv = r.v;
    r._bk = (r._bk || 0) * 0.8 + (braking ? 0.2 : 0);
    if (r._bk > 0.15 && !a.open) {
      var bl = a.L * CAR_VIS * 0.5, cs = Math.cos(pose.yaw), sn = Math.sin(pose.yaw), ppx = cam.px(pose.x, pose.y, 0);
      g.globalCompositeOperation = 'lighter';
      [-1, 1].forEach(function (sd) {
        var bx = pose.x - cs * bl - sn * sd * a.W * CAR_VIS * 0.32, by = pose.y - sn * bl + cs * sd * a.W * CAR_VIS * 0.32, bp = cam.p(bx, by, z + h * 0.7), rr = ppx * 0.03;
        var gr = g.createRadialGradient(bp[0], bp[1], 0, bp[0], bp[1], rr); gr.addColorStop(0, 'rgba(255,40,30,' + (0.9 * r._bk) + ')'); gr.addColorStop(1, 'rgba(255,0,0,0)');
        g.fillStyle = gr; g.fillRect(bp[0] - rr, bp[1] - rr, rr * 2, rr * 2);
      });
      g.globalCompositeOperation = 'source-over';
    }
  }
  if (num != null) {
    var tp = cam.p(pose.x, pose.y, z + h + 0.02);
    var rad = r.isPlayer ? 9 : 5, yy = tp[1] - (r.isPlayer ? 26 : 18);
    if (r.isPlayer) { g.fillStyle = '#ffd54a'; g.beginPath(); g.moveTo(tp[0] - 5, yy + 7); g.lineTo(tp[0] + 5, yy + 7); g.lineTo(tp[0], yy + 13); g.fill(); }
    g.fillStyle = r.color || LANE_COLORS[r.lane]; g.beginPath(); g.arc(tp[0], yy, rad, 0, Math.PI * 2); g.fill();
    g.strokeStyle = r.isPlayer ? '#ffd54a' : '#000'; g.lineWidth = r.isPlayer ? 2 : 1; g.stroke();
    if (r.isPlayer) { g.fillStyle = '#000'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(myTag(), tp[0], yy + 0.5); }
  }
}

// Marcas de neumático persistentes
function SkidLayer(W, H, dpr) { this.cv = document.createElement('canvas'); this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); this.g = this.cv.getContext('2d'); this.g.scale(dpr, dpr); }
SkidLayer.prototype.mark = function (cam, r, pose) {
  if (pose.z > 0.01) return;
  var a = carArch(r.car), L = a.L * CAR_VIS, Wd = a.W * CAR_VIS;
  var c = Math.cos(pose.yaw), s = Math.sin(pose.yaw), g = this.g;
  g.fillStyle = 'rgba(15,15,15,' + Math.min(0.22, 0.05 + Math.abs(r.slide) * 0.25) + ')';
  [-1, 1].forEach(function (sd) {
    var x = pose.x - c * L * 0.3 + s * sd * Wd * 0.4, y = pose.y - s * L * 0.3 - c * sd * Wd * 0.4;
    var p = cam.p(x, y, 0), rr = Math.max(1, cam.px(x, y, 0) * 0.008);
    g.beginPath(); g.arc(p[0], p[1], rr, 0, 7); g.fill();
  });
};

// Humo de derrape
function Smoke() { this.p = []; }
Smoke.prototype.add = function (x, y, n) { for (var i = 0; i < n; i++) this.p.push({ x: x + (Math.random() - 0.5) * 0.02, y: y + (Math.random() - 0.5) * 0.02, t: 0, r: 0.01 + Math.random() * 0.01 }); if (this.p.length > 160) this.p.splice(0, this.p.length - 160); };
Smoke.prototype.draw = function (g, cam, dt) {
  for (var i = this.p.length - 1; i >= 0; i--) {
    var q = this.p[i]; q.t += dt; q.r += dt * 0.05;
    if (q.t > 0.8) { this.p.splice(i, 1); continue; }
    var p = cam.p(q.x, q.y, 0.01 + q.t * 0.03), rr = cam.px(q.x, q.y, 0) * q.r;
    g.fillStyle = 'rgba(220,220,225,' + (0.35 * (1 - q.t / 0.8)) + ')';
    g.beginPath(); g.arc(p[0], p[1], rr, 0, Math.PI * 2); g.fill();
  }
};

function makeVignette(W, H, dpr) {
  var cv = document.createElement('canvas'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  var g = cv.getContext('2d'); g.scale(dpr, dpr);
  var vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.max(W, H) * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H); return cv;
}
// Minimapa: trazado + posiciones
function makeMiniMap(track, S) {
  var bb = track.bbox, sc = (S - 12) / Math.max(bb[2] - bb[0], bb[3] - bb[1]);
  var cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
  var f = function (x, y) { return [S / 2 + (x - cx) * sc, S / 2 - (y - cy) * sc]; };
  return { f: f, S: S };
}
function drawMiniMap(g, mm, track, racers) {
  var S = mm.S;
  g.clearRect(0, 0, S, S);
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 7); g.fill();
  if (!mm.path) { mm.path = new Path2D(); var pen = false; for (var i = 0; i <= track.n; i += 8) { var ij = i % track.n; if (track.cz[ij] < -0.5 || (track.stage && i > track.finIdx)) { pen = false; continue; } var p = mm.f(track.cx[ij], track.cy[ij]), wasPen = pen; pen = true; if (wasPen) mm.path.lineTo(p[0], p[1]); else mm.path.moveTo(p[0], p[1]); } }
  g.strokeStyle = '#d7dbe0'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.stroke(mm.path);
  racers.forEach(function (r) {
    var L = track.lanes[r.lane], sm = r.off ? { x: r.off.x, y: r.off.y } : laneSample(L, r.s, r.idx), p = mm.f(sm.x, sm.y);
    g.fillStyle = r.color || LANE_COLORS[r.lane]; g.beginPath(); g.arc(p[0], p[1], r.isPlayer ? 4.5 : 3.2, 0, 7); g.fill();
    g.strokeStyle = r.isPlayer ? '#fff' : '#000'; g.lineWidth = 1.2; g.stroke();
  });
}

// Comisario de pista (figura animada)
function drawMarshal(g, cam, r, pose, track) {
  var o = r.off; if (!o || o.t < 0.8) return;
  var L = track.lanes[r.lane], sm = laneSample(L, r.s, r.idx);
  var nx = o.x - sm.x, ny = o.y - sm.y, nl = Math.hypot(nx, ny) || 1;
  if (nl < 0.05) { nx = -Math.sin(sm.h); ny = Math.cos(sm.h); nl = 1; }
  var sx = sm.x + nx / nl * (TRACK_HALF + 0.45), sy = sm.y + ny / nl * (TRACK_HALF + 0.45);
  var x, y, walk = 0, arms = 0;
  if (o.t < 1.6) { var f = (o.t - 0.8) / 0.8; x = sx + (pose.x + nx / nl * 0.06 - sx) * f; y = sy + (pose.y + ny / nl * 0.06 - sy) * f; walk = o.t * 14; }
  else { x = pose.x + nx / nl * 0.05; y = pose.y + ny / nl * 0.05; arms = 1; }
  var sc = cam.px(x, y, 0) * 0.02, base = cam.p(x, y, 0), hip = cam.p(x, y, 0.045), sh = cam.p(x, y, 0.075), hd = cam.p(x, y, 0.095);
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(base[0] + sc * 0.6, base[1] + sc * 0.3, sc * 1.4, sc * 0.6, 0, 0, 7); g.fill();
  g.strokeStyle = '#263238'; g.lineWidth = Math.max(2, sc * 0.55); g.lineCap = 'round';
  var sw = Math.sin(walk) * sc * 0.6;
  g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(base[0] - sw, base[1]); g.moveTo(hip[0], hip[1]); g.lineTo(base[0] + sw, base[1]); g.stroke();
  g.strokeStyle = '#ff6d00'; g.lineWidth = Math.max(3, sc * 1.0);
  g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(sh[0], sh[1]); g.stroke();
  g.lineWidth = Math.max(1.5, sc * 0.4);
  var tp = cam.p(pose.x, pose.y, pose.z + 0.03);
  g.beginPath();
  if (arms) { g.moveTo(sh[0], sh[1]); g.lineTo(tp[0] - sc * 0.5, tp[1]); g.moveTo(sh[0], sh[1]); g.lineTo(tp[0] + sc * 0.5, tp[1]); }
  else { g.moveTo(sh[0], sh[1]); g.lineTo(sh[0] - sc * 0.8 + sw * 0.5, sh[1] + sc * 1.3); g.moveTo(sh[0], sh[1]); g.lineTo(sh[0] + sc * 0.8 - sw * 0.5, sh[1] + sc * 1.3); }
  g.stroke();
  g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(hd[0], hd[1], Math.max(2.5, sc * 0.75), 0, 7); g.fill();
  g.fillStyle = '#ffd54a'; g.beginPath(); g.arc(hd[0], hd[1] - sc * 0.25, Math.max(2.5, sc * 0.75), Math.PI, 0); g.fill();
  g.lineCap = 'butt';
}

// Chispas al salirse
function Sparks() { this.p = []; }
Sparks.prototype.add = function (x, y, n) {
  for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = 0.4 + Math.random() * 0.9; this.p.push({ x: x, y: y, z: 0.01, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0.4 + Math.random() * 0.6, t: 0 }); }
};
Sparks.prototype.draw = function (g, cam, dt) {
  for (var i = this.p.length - 1; i >= 0; i--) {
    var q = this.p[i], ox = q.x, oy = q.y, oz = q.z;
    q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 3 * dt;
    if (q.z < 0) { q.z = 0; q.vz *= -0.4; q.vx *= 0.6; q.vy *= 0.6; }
    if (q.t > 0.6) { this.p.splice(i, 1); continue; }
    var a = cam.p(ox, oy, oz), b = cam.p(q.x, q.y, q.z);
    g.strokeStyle = q.t < 0.2 ? '#fff6c0' : q.t < 0.4 ? '#ffb300' : 'rgba(255,90,0,0.7)';
    g.lineWidth = 1.6; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + (b[0] - a[0]) * 2, b[1] + (b[1] - a[1]) * 2); g.stroke();
  }
};

// ===== Atmósfera: noche, lluvia, línea ideal =====
function Spray() { this.p = []; }
Spray.prototype.add = function (x, y, yaw, v, n) {
  for (var i = 0; i < n; i++) { var a = yaw + Math.PI + (Math.random() - 0.5) * 0.9, sp = 0.15 + v * 0.12 * Math.random(); this.p.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, z: 0.005 }); }
  if (this.p.length > 260) this.p.splice(0, this.p.length - 260);
};
Spray.prototype.draw = function (g, cam, dt, col) {
  g.fillStyle = col || 'rgba(200,225,255,0.55)';
  for (var i = this.p.length - 1; i >= 0; i--) {
    var q = this.p[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.t > 0.45) { this.p.splice(i, 1); continue; }
    var p = cam.p(q.x, q.y, 0.01 + Math.sin(q.t / 0.45 * Math.PI) * 0.03), rr = Math.max(0.8, cam.px(q.x, q.y, 0) * 0.004);
    g.globalAlpha = 1 - q.t / 0.45; g.fillRect(p[0] - rr / 2, p[1] - rr / 2, rr, rr);
  }
  g.globalAlpha = 1;
};
// focos alrededor del circuito (posiciones en el mundo)
function floodlights(track) {
  if (track._flood) return track._flood;
  var L = [], step = Math.max(8, Math.round(track.n / 6));
  for (var i = 0; i < track.n; i += step) { var side = (i / step) % 2 ? 1 : -1, e = edgePoint(track, i, side * (TRACK_HALF + 0.55)); L.push(e); }
  return (track._flood = L);
}
var NIGHT = { cv: null };
function drawNight(g, cam, track, poses, W, H, dpr) {
  if (!NIGHT.cv || NIGHT.cv.width !== Math.round(W * dpr) || NIGHT.cv.height !== Math.round(H * dpr)) { NIGHT.cv = document.createElement('canvas'); NIGHT.cv.width = Math.round(W * dpr); NIGHT.cv.height = Math.round(H * dpr); NIGHT.g = NIGHT.cv.getContext('2d'); }
  var m = NIGHT.g; m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over';
  m.clearRect(0, 0, NIGHT.cv.width, NIGHT.cv.height); m.fillStyle = 'rgba(3,6,20,0.86)'; m.fillRect(0, 0, NIGHT.cv.width, NIGHT.cv.height);
  m.setTransform(dpr, 0, 0, dpr, -VIEW.x * dpr, -VIEW.y * dpr);
  m.globalCompositeOperation = 'destination-out';
  floodlights(track).forEach(function (e) {
    var p = cam.p(e[0], e[1], 0), r = cam.px(e[0], e[1], 0) * 0.6;
    var gr = m.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = gr; m.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
  });
  poses.forEach(function (ps) {
    if (ps.off && !ps.lift) return;
    var ppm = cam.px(ps.x, ps.y, 0), c = Math.cos(ps.yaw), s = Math.sin(ps.yaw);
    var a = cam.p(ps.x + c * 0.04, ps.y + s * 0.04, 0), b1 = cam.p(ps.x + c * 0.42 - s * 0.13, ps.y + s * 0.42 + c * 0.13, 0), b2 = cam.p(ps.x + c * 0.42 + s * 0.13, ps.y + s * 0.42 - c * 0.13, 0);
    var tip = cam.p(ps.x + c * 0.36, ps.y + s * 0.36, 0);
    var gr = m.createRadialGradient(a[0], a[1], 0, a[0], a[1], ppm * 0.44); gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = gr; m.beginPath(); m.moveTo(a[0], a[1]); m.lineTo(b1[0], b1[1]); m.lineTo(tip[0], tip[1]); m.lineTo(b2[0], b2[1]); m.closePath(); m.fill();
    var cg = m.createRadialGradient(a[0], a[1], 0, a[0], a[1], ppm * 0.09); cg.addColorStop(0, 'rgba(0,0,0,0.8)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = cg; m.fillRect(a[0] - ppm * 0.1, a[1] - ppm * 0.1, ppm * 0.2, ppm * 0.2);
  });
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(NIGHT.cv, 0, 0);
  // brillos aditivos: faros y pilotos
  g.setTransform(dpr, 0, 0, dpr, -VIEW.x * dpr, -VIEW.y * dpr); g.globalCompositeOperation = 'lighter';
  poses.forEach(function (ps) {
    if (ps.off && !ps.lift) return;
    var ppm = cam.px(ps.x, ps.y, 0), c = Math.cos(ps.yaw), s = Math.sin(ps.yaw), hl = carArch(ps.r.car).L * CAR_VIS * 0.5, wd = 0.018;
    [[hl, 1], [-hl, -1]].forEach(function (q) {
      for (var k = -1; k <= 1; k += 2) {
        var p = cam.p(ps.x + c * q[0] - s * wd * k, ps.y + s * q[0] + c * wd * k, (ps.z || 0) + 0.02), r = ppm * (q[1] > 0 ? 0.035 : 0.025);
        var gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, q[1] > 0 ? 'rgba(255,250,220,0.9)' : 'rgba(255,40,30,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
      }
    });
  });
  g.globalCompositeOperation = 'source-over';
}
function drawRain(g, W, H, dpr, t, wet) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = 'rgba(30,45,70,0.18)'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(200,220,255,0.32)'; g.lineWidth = 1; g.beginPath();
  var n = Math.round(W * H / 2600);
  for (var i = 0; i < n; i++) {
    var sx = (i * 9301 + 49297) % 233280 / 233280, sy = (i * 4071 + 12345) % 104729 / 104729, sp = 0.9 + (i % 7) * 0.08;
    var x = (sx * (W + 80) + t * 60 * sp) % (W + 80) - 40, y = (sy * H + t * 900 * sp) % (H + 40) - 20;
    g.moveTo(x, y); g.lineTo(x - 4, y + 16);
  }
  g.stroke();
}
// línea ideal: puntos por delante del coche, verde = puedes acelerar, ámbar = mantén, rojo = frena
function drawIdealLine(g, cam, track, r, prof) {
  var L = track.lanes[r.lane], n = L.n, i0 = r.idx || 0, v = r.v;
  for (var k = 4; k < 150; k += 3) {
    var i = (i0 + k) % n, d = ((L.s[i] - r.s) % L.len + L.len) % L.len;
    var need = prof[i] + r.st.kBrake * 0.92 * d;
    var col = v > need ? '255,60,50' : v > need * 0.9 ? '255,200,60' : '80,230,120';
    var p = cam.p(L.x[i], L.y[i], (L.z[i] || 0) + 0.004), rr = cam.px(L.x[i], L.y[i], 0) * 0.016;
    g.fillStyle = 'rgba(' + col + ',' + (0.85 - k / 200) + ')';
    g.beginPath(); g.arc(p[0], p[1], rr, 0, Math.PI * 2); g.fill();
  }
}

// ===== Realismo (v4.4): efecto maqueta, gradación de color =====
var TS = { cv: null };
// desenfoque de tilt-shift: arriba y abajo borrosos, franja central nítida (como una foto de maqueta)
function tiltShift(g, w, h) {
  var sw = Math.max(2, Math.round(w / 2)), sh = Math.max(2, Math.round(h / 2));
  if (!TS.cv || TS.cv.width !== sw || TS.cv.height !== sh) { TS.cv = document.createElement('canvas'); TS.cv.width = sw; TS.cv.height = sh; TS.g = TS.cv.getContext('2d'); }
  var t = TS.g;
  t.globalCompositeOperation = 'copy'; t.filter = 'blur(2.2px)'; t.drawImage(g.canvas, 0, 0, sw, sh); t.filter = 'none';
  t.globalCompositeOperation = 'destination-in';
  var m = t.createLinearGradient(0, 0, 0, sh);
  m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.26, 'rgba(0,0,0,0)'); m.addColorStop(0.68, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,0.9)');
  t.fillStyle = m; t.fillRect(0, 0, sw, sh);
  t.globalCompositeOperation = 'source-over';
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(TS.cv, 0, 0, w, h);
}
// gradación según la hora: mañana clara y limpia, atardecer dorado de sol bajo, noche azul
var SHADOW = { x: 0.012, y: 0.016, a: 0.38 };
function setTimeOfDay(tod) {
  SHADOW = tod === 'dusk' ? { x: 0.085, y: 0.034, a: 0.3 } : tod === 'night' ? { x: 0.006, y: 0.008, a: 0.3 } : { x: 0.012, y: 0.016, a: 0.4 };
}
function colorGrade(g, w, h, tod) {
  if (tod === true) tod = 'night'; else if (!tod) tod = 'day';
  g.setTransform(1, 0, 0, 1, 0, 0);
  var gr;
  if (tod === 'night') {
    g.globalCompositeOperation = 'soft-light';
    gr = g.createLinearGradient(0, 0, w * 0.6, h); gr.addColorStop(0, 'rgba(90,130,255,0.35)'); gr.addColorStop(1, 'rgba(20,30,90,0.4)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  } else if (tod === 'dusk') {
    // sol bajo por la izquierda: todo se tiñe de ámbar, las sombras tiran a malva y baja la luz
    g.globalCompositeOperation = 'multiply';
    gr = g.createLinearGradient(0, 0, w, h * 0.7); gr.addColorStop(0, 'rgb(255,232,196)'); gr.addColorStop(0.55, 'rgb(250,196,158)'); gr.addColorStop(1, 'rgb(186,150,196)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'soft-light';
    gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,160,60,0.8)'); gr.addColorStop(0.6, 'rgba(255,110,80,0.45)'); gr.addColorStop(1, 'rgba(120,70,170,0.5)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // resplandor del sol entrando por la ventana
    g.globalCompositeOperation = 'lighter';
    var sg = g.createRadialGradient(-w * 0.05, h * 0.12, 0, -w * 0.05, h * 0.12, Math.max(w, h) * 0.75);
    sg.addColorStop(0, 'rgba(255,180,80,0.42)'); sg.addColorStop(0.45, 'rgba(255,130,60,0.14)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sg; g.fillRect(0, 0, w, h);
  } else {
    // mañana: luz blanca, limpia y abundante
    g.globalCompositeOperation = 'soft-light';
    gr = g.createLinearGradient(0, 0, w * 0.6, h); gr.addColorStop(0, 'rgba(255,232,190,0.55)'); gr.addColorStop(1, 'rgba(160,195,235,0.25)'); // sol de mañana algo cálido
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'screen';
    g.fillStyle = 'rgba(255,252,240,0.07)'; g.fillRect(0, 0, w, h);
  }
  g.globalCompositeOperation = 'source-over';
}

// ===== Realismo de maqueta (v4.7) =====
var GRASS_TILE = null, DIRT_TILE = null;
function grassTile() {
  if (GRASS_TILE) return GRASS_TILE;
  var S = 192, c = document.createElement('canvas'); c.width = c.height = S; var g = c.getContext('2d'), r = seeded(4242);
  g.fillStyle = '#4b8836'; g.fillRect(0, 0, S, S);
  // manchas suaves de tono
  for (var b = 0; b < 26; b++) { var x = r() * S, y = r() * S, rad = 12 + r() * 30, gg = g.createRadialGradient(x, y, 0, x, y, rad), dk = r() < 0.5; gg.addColorStop(0, dk ? 'rgba(30,80,25,0.35)' : 'rgba(140,190,80,0.28)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; for (var ox = -S; ox <= S; ox += S) for (var oy = -S; oy <= S; oy += S) g.fillRect(x - rad + ox, y - rad + oy, rad * 2, rad * 2); }
  // briznas
  var cols = ['#2d6a22', '#3a7d2c', '#4f9238', '#67a94a', '#86c160', '#9ccf72'];
  for (var i = 0; i < 2600; i++) {
    var x0 = r() * S, y0 = r() * S, l = 1.6 + r() * 3.2, a = -Math.PI / 2 + (r() - 0.5) * 1.1;
    g.strokeStyle = cols[(r() * cols.length) | 0]; g.globalAlpha = 0.55 + r() * 0.45; g.lineWidth = 0.7 + r() * 0.6;
    for (var ox2 = -S; ox2 <= S; ox2 += S) for (var oy2 = -S; oy2 <= S; oy2 += S) {
      if (x0 + ox2 < -6 || x0 + ox2 > S + 6 || y0 + oy2 < -6 || y0 + oy2 > S + 6) continue;
      g.beginPath(); g.moveTo(x0 + ox2, y0 + oy2); g.lineTo(x0 + ox2 + Math.cos(a) * l, y0 + oy2 + Math.sin(a) * l); g.stroke();
    }
  }
  // florecillas y tréboles sueltos
  g.globalAlpha = 1;
  for (var f = 0; f < 40; f++) { g.fillStyle = r() < 0.6 ? 'rgba(255,255,230,0.8)' : 'rgba(255,220,80,0.8)'; g.fillRect(r() * S, r() * S, 1.2, 1.2); }
  return (GRASS_TILE = c);
}
function dirtTile() {
  if (DIRT_TILE) return DIRT_TILE;
  var S = 128, c = document.createElement('canvas'); c.width = c.height = S; var g = c.getContext('2d'), r = seeded(777);
  g.fillStyle = '#b89a6a'; g.fillRect(0, 0, S, S);
  for (var b = 0; b < 18; b++) { var x = r() * S, y = r() * S, rad = 8 + r() * 22, gg = g.createRadialGradient(x, y, 0, x, y, rad); gg.addColorStop(0, r() < 0.5 ? 'rgba(120,90,50,0.35)' : 'rgba(225,205,160,0.35)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  for (var i = 0; i < 1400; i++) { var v = r(); g.fillStyle = v < 0.4 ? 'rgba(90,65,35,0.55)' : v < 0.75 ? 'rgba(235,220,185,0.6)' : 'rgba(150,130,105,0.7)'; var sz = 0.6 + r() * 1.6; g.fillRect(r() * S, r() * S, sz, sz); }
  return (DIRT_TILE = c);
}
// árbol frondoso: varias copas superpuestas con luz arriba a la izquierda, sombra al suelo y tronco
function drawLeafyTree(g, base, topp, rr, seedV, rnd) {
  var autumn = seedV > 0.84, pal = autumn ? (seedV > 0.92 ? ['#ffcf6e', '#f08a24', '#a8460f'] : ['#ff8a65', '#d8432c', '#7e1f12']) : (seedV > 0.4 ? ['#a5d46a', '#4f9a35', '#1f5a1c'] : ['#93c95a', '#3f8a2e', '#184a17']);
  // sombra proyectada
  var sg = g.createRadialGradient(base[0] + rr * 0.7, base[1] + rr * 0.25, rr * 0.2, base[0] + rr * 0.7, base[1] + rr * 0.25, rr * 1.4);
  sg.addColorStop(0, 'rgba(20,30,10,0.38)'); sg.addColorStop(1, 'rgba(20,30,10,0)');
  g.fillStyle = sg; g.beginPath(); g.ellipse(base[0] + rr * 0.7, base[1] + rr * 0.25, rr * 1.4, rr * 0.75, 0, 0, 7); g.fill();
  g.strokeStyle = '#5a3d22'; g.lineWidth = Math.max(1.5, rr * 0.16); g.beginPath(); g.moveTo(base[0], base[1]); g.lineTo(topp[0], topp[1] + rr * 0.3); g.stroke();
  var blobs = [[0, 0, 1], [-0.45, 0.15, 0.68], [0.45, 0.12, 0.7], [-0.15, -0.38, 0.66], [0.25, -0.3, 0.6], [0.05, 0.35, 0.62]];
  // capa oscura de fondo y luego copas con degradado
  blobs.forEach(function (b) { g.fillStyle = pal[2]; g.beginPath(); g.arc(topp[0] + b[0] * rr, topp[1] + b[1] * rr + rr * 0.06, b[2] * rr * 0.98, 0, 7); g.fill(); });
  blobs.forEach(function (b) {
    var cx = topp[0] + b[0] * rr, cy = topp[1] + b[1] * rr, R = b[2] * rr * 0.92;
    var lg = g.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.05, cx, cy, R);
    lg.addColorStop(0, pal[0]); lg.addColorStop(0.55, pal[1]); lg.addColorStop(1, pal[2]);
    g.fillStyle = lg; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  });
  // hojas sueltas con brillo
  for (var k = 0; k < 18; k++) { var a = rnd() * 6.28, d = Math.sqrt(rnd()) * rr * 0.9; g.fillStyle = rnd() < 0.55 ? 'rgba(255,255,220,0.22)' : 'rgba(0,0,0,0.18)'; g.beginPath(); g.arc(topp[0] + Math.cos(a) * d - rr * 0.1, topp[1] + Math.sin(a) * d * 0.9 - rr * 0.1, Math.max(0.8, rr * 0.08), 0, 7); g.fill(); }
}
// guardarraíl de acero por fuera del arcén
function drawGuardrails(g, cam, track, avg, rnd) {
  var off0 = TRACK_HALF + 0.21, zr0 = 0.012, zr1 = 0.028;
  [1, -1].forEach(function (sd) {
    var off = sd * off0;
    for (var i = 0; i < track.n; i += 3) {
      if (track.cz[i] > 0.005 || track.cz[i] < -0.5 || track.bank[i]) continue;
      var i2 = Math.min(i + 3, track.n - 1), a = edgePoint(track, i, off), b = edgePoint(track, i2, off);
      if (distToTrack(track, a[0], a[1]) < off0 - 0.02 || distToTrack(track, b[0], b[1]) < off0 - 0.02) continue;
      var a0 = cam.p(a[0], a[1], 0), b0 = cam.p(b[0], b[1], 0), a1 = cam.p(a[0], a[1], zr0), b1 = cam.p(b[0], b[1], zr0), a2 = cam.p(a[0], a[1], zr1), b2 = cam.p(b[0], b[1], zr1);
      // sombra en el césped
      g.fillStyle = 'rgba(0,0,0,0.16)'; polyPath(g, [a0, b0, [b0[0] + 4, b0[1] + 3], [a0[0] + 4, a0[1] + 3]]); g.fill();
      // postes
      if (i % 9 === 0) { g.strokeStyle = '#4c535c'; g.lineWidth = Math.max(1, avg * 0.007); g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a2[0], a2[1]); g.stroke(); }
      // bionda: banda con brillo arriba y canto oscuro abajo
      g.fillStyle = '#aeb6bf'; polyPath(g, [a1, b1, b2, a2]); g.fill();
      g.strokeStyle = '#eef2f5'; g.lineWidth = Math.max(0.8, avg * 0.005); g.beginPath(); g.moveTo(a2[0], a2[1]); g.lineTo(b2[0], b2[1]); g.stroke();
      g.strokeStyle = 'rgba(60,66,74,0.6)'; g.lineWidth = Math.max(0.6, avg * 0.003); g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); g.stroke();
    }
  });
}
// público de pie junto al guardarraíl en las rectas (fuera de la grada)
function drawSpectators(g, cam, track, avg, rnd, s0, s1) {
  var run = 0, groups = 0, max = Math.min(14, 3 + track.n / 250);
  var shirts = ['#e53935', '#1e88e5', '#fdd835', '#fafafa', '#43a047', '#ff7043', '#8e24aa', '#263238', '#00acc1'];
  var skins = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
  for (var i = 0; i < track.n && groups < max; i++) {
    var straight = Math.abs(track.ck[i]) < 1e-6 && track.cz[i] < 0.003;
    run = straight ? run + 1 : 0;
    if (run !== 60 || (i > s0 - 20 && i < s1 + 20)) continue;
    var sd = rnd() < 0.5 ? 1 : -1, off = sd * (TRACK_HALF + 0.27);
    var e = edgePoint(track, i, off); if (distToTrack(track, e[0], e[1]) < TRACK_HALF + 0.22) continue;
    groups++;
    var n = 3 + ((rnd() * 6) | 0), hr = Math.max(1.3, avg * 0.008);
    var people = [];
    for (var k = 0; k < n; k++) { var ii = i - 25 + ((rnd() * 50) | 0), oo = off + sd * rnd() * 0.06, ep = edgePoint(track, Math.max(0, Math.min(track.n - 1, ii)), oo); people.push(ep); }
    people.sort(function (A, B) { return cam.p(A[0], A[1], 0)[1] - cam.p(B[0], B[1], 0)[1]; });
    people.forEach(function (ep) {
      var f = cam.p(ep[0], ep[1], 0), h = cam.p(ep[0], ep[1], 0.03);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(f[0] + hr * 1.2, f[1] + hr * 0.4, hr * 1.4, hr * 0.6, 0, 0, 7); g.fill();
      g.strokeStyle = '#2f3540'; g.lineWidth = hr * 0.8; g.beginPath(); g.moveTo(f[0] - hr * 0.35, f[1]); g.lineTo(f[0] - hr * 0.2, (f[1] + h[1]) / 2); g.moveTo(f[0] + hr * 0.35, f[1]); g.lineTo(f[0] + hr * 0.2, (f[1] + h[1]) / 2); g.stroke();
      g.fillStyle = shirts[(rnd() * shirts.length) | 0]; rrect(g, h[0] - hr * 0.8, h[1], hr * 1.6, (f[1] - h[1]) * 0.55, hr * 0.4); g.fill();
      g.fillStyle = skins[(rnd() * skins.length) | 0]; g.beginPath(); g.arc(h[0], h[1] - hr * 0.55, hr * 0.62, 0, 7); g.fill();
      if (rnd() < 0.3) { g.fillStyle = ['#d32f2f', '#1565c0', '#fbc02d', '#111'][(rnd() * 4) | 0]; g.fillRect(h[0] - hr * 0.65, h[1] - hr * 1.15, hr * 1.3, hr * 0.38); }
    });
  }
}
