// Convierte circuitos reales en tramos de pista Scalextric (rectas + curvas) y los valida.
// Fuentes: GeoJSON de github.com/bacinger/f1-circuits (MIT) + bocetos propios (tools/real_shapes.js).
var fs = require('fs');
eval(fs.readFileSync(__dirname + '/../src/data.js', 'utf8') + fs.readFileSync(__dirname + '/../src/sim.js', 'utf8'));
var SK = require(__dirname + '/real_shapes.js');
var GEO = process.env.GEO || '/tmp/ext/f1-circuits/circuits/';
var RMIN = 0.32, RMAX = 3.2, F = 0.5, SEP = 0.33, MPK = 5.5; // metros de pista por km real

var LIST = [
  ['monza', 'it-1922', 'Monza', 'Italia'], ['spa', 'be-1925', 'Spa-Francorchamps', 'Bélgica'], ['silverstone', 'gb-1948', 'Silverstone', 'Reino Unido'],
  ['monaco', 'mc-1929', 'Mónaco', 'Mónaco'], ['suzuka', 'jp-1962', 'Suzuka', 'Japón'], ['interlagos', 'br-1940', 'Interlagos', 'Brasil'],
  ['barcelona', 'es-1991', 'Barcelona-Catalunya', 'España'], ['madring', 'es-2026', 'Madring', 'España'], ['hungaroring', 'hu-1986', 'Hungaroring', 'Hungría'],
  ['redbullring', 'at-1969', 'Red Bull Ring', 'Austria'], ['zandvoort', 'nl-1948', 'Zandvoort', 'Países Bajos'], ['imola', 'it-1953', 'Imola', 'Italia'],
  ['mugello', 'it-1914', 'Mugello', 'Italia'], ['nurburgring', 'de-1927', 'Nürburgring GP', 'Alemania'], ['hockenheim', 'de-1932', 'Hockenheim', 'Alemania'],
  ['paulricard', 'fr-1969', 'Paul Ricard', 'Francia'], ['magnycours', 'fr-1960', 'Magny-Cours', 'Francia'], ['portimao', 'pt-2008', 'Portimão', 'Portugal'],
  ['estoril', 'pt-1972', 'Estoril', 'Portugal'], ['montreal', 'ca-1978', 'Gilles Villeneuve', 'Canadá'], ['cota', 'us-2012', 'Circuito de las Américas', 'EE. UU.'],
  ['watkinsglen', 'us-1956', 'Watkins Glen', 'EE. UU.'], ['indianapolis', 'us-1909', 'Indianápolis', 'EE. UU.'], ['miami', 'us-2022', 'Miami', 'EE. UU.'],
  ['lasvegas', 'us-2023', 'Las Vegas', 'EE. UU.'], ['mexico', 'mx-1962', 'Hermanos Rodríguez', 'México'], ['buenosaires', 'ar-1952', 'Oscar y Juan Gálvez', 'Argentina'],
  ['jacarepagua', 'br-1977', 'Jacarepaguá', 'Brasil'], ['albertpark', 'au-1953', 'Albert Park', 'Australia'], ['shanghai', 'cn-2004', 'Shanghái', 'China'],
  ['sepang', 'my-1999', 'Sepang', 'Malasia'], ['singapore', 'sg-2008', 'Marina Bay', 'Singapur'], ['bahrain', 'bh-2002', 'Sakhir', 'Baréin'],
  ['yasmarina', 'ae-2009', 'Yas Marina', 'Emiratos Árabes'], ['jeddah', 'sa-2021', 'Yeda', 'Arabia Saudí'], ['losail', 'qa-2004', 'Losail', 'Catar'],
  ['baku', 'az-2016', 'Bakú', 'Azerbaiyán'], ['istanbul', 'tr-2005', 'Istanbul Park', 'Turquía'], ['sochi', 'ru-2014', 'Sochi', 'Rusia'],
  ['kyalami', 'za-1961', 'Kyalami', 'Sudáfrica'],
  ['lemans', 13.6], ['bathurst', 6.2], ['jarama', 3.85], ['jerez', 4.43], ['valencia', 4.0], ['aragon', 5.08], ['brandshatch', 3.9],
  ['lagunaseca', 3.6], ['macau', 6.1], ['longbeach', 3.17]
];

function loadGeo(code) {
  var d = JSON.parse(fs.readFileSync(GEO + code + '.geojson', 'utf8')), g = d.features[0].geometry, c = g.coordinates;
  if (g.type === 'MultiLineString') c = c[0];
  if (c.length > 2 && c[0][0] === c[c.length - 1][0] && c[0][1] === c[c.length - 1][1]) c = c.slice(0, -1);
  var lat0 = c[0][1], k = Math.cos(lat0 * Math.PI / 180);
  return c.map(function (p) { return [(p[0] - c[0][0]) * 111320 * k, -(p[1] - lat0) * 110540]; }); // y hacia abajo, en metros
}
function perim(P) { var s = 0; for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
// Douglas-Peucker sobre polígono cerrado (conserva el punto 0 = línea de meta)
function dp(P, tol) {
  var Q = P.concat([P[0]]), keep = Q.map(function () { return false; }); keep[0] = keep[Q.length - 1] = true;
  var far = 0, fd = 0; Q.forEach(function (p, i) { var d = Math.hypot(p[0] - Q[0][0], p[1] - Q[0][1]); if (d > fd) { fd = d; far = i; } }); keep[far] = true;
  function rec(a, b) {
    var ax = Q[a][0], ay = Q[a][1], bx = Q[b][0], by = Q[b][1], L = Math.hypot(bx - ax, by - ay) || 1e-9, md = 0, mi = -1;
    for (var i = a + 1; i < b; i++) { var d = Math.abs((bx - ax) * (ay - Q[i][1]) - (ax - Q[i][0]) * (by - ay)) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = true; rec(a, mi); rec(mi, b); }
  }
  rec(0, far); rec(far, Q.length - 1);
  return Q.filter(function (p, i) { return keep[i] && i < Q.length - 1; });
}
function segInt(a, b, c, d) {
  var r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return null;
  var t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t > 0 && t < 1 && u > 0 && u < 1 ? [t, u] : null;
}
// cruces (Suzuka): se parte la arista más larga y su tramo central pasa a ser un puente
function addBridges(P, sc) {
  var n = P.length;
  for (var i = 0; i < n; i++) for (var j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    if (P[i][2] === 'bridge' || P[j][2] === 'bridge') continue;
    var x = segInt(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n]); if (!x) continue;
    var Li = Math.hypot(P[(i + 1) % n][0] - P[i][0], P[(i + 1) % n][1] - P[i][1]), Lj = Math.hypot(P[(j + 1) % n][0] - P[j][0], P[(j + 1) % n][1] - P[j][1]);
    var useJ = Math.min(x[1], 1 - x[1]) * Lj > Math.min(x[0], 1 - x[0]) * Li, e = useJ ? j : i, t = useJ ? x[1] : x[0], A = P[e], B = P[(e + 1) % n], L = useJ ? Lj : Li;
    var half = Math.min(0.9 / sc / L, t - 0.03, 0.97 - t), t0 = t - half, t1 = t + half;
    var p0 = [A[0] + (B[0] - A[0]) * t0, A[1] + (B[1] - A[1]) * t0, 'bridge'], p1 = [A[0] + (B[0] - A[0]) * t1, A[1] + (B[1] - A[1]) * t1];
    return P.slice(0, e + 1).concat([p0, p1]).concat(P.slice(e + 1));
  }
  return P;
}
function segsFor(pts, sc) {
  var P = pts.map(function (p) { return { x: p[0] * sc, y: -p[1] * sc, f: p[2] }; }), n = P.length, i;
  var V = [];
  for (i = 0; i < n; i++) {
    var a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    var h1 = Math.atan2(b.y - a.y, b.x - a.x), h2 = Math.atan2(c.y - b.y, c.x - b.x);
    var th = h2 - h1; while (th > Math.PI) th -= 2 * Math.PI; while (th < -Math.PI) th += 2 * Math.PI;
    var e1 = Math.hypot(b.x - a.x, b.y - a.y), e2 = Math.hypot(c.x - b.x, c.y - b.y);
    var t = Math.tan(Math.abs(th) / 2), R = t < 1e-6 ? RMAX : Math.min(RMAX, F * Math.min(e1, e2) / t);
    V.push({ th: th, R: R, e2: e2, f: b.f });
  }
  function tn(v) { return Math.abs(v.th) < 1e-4 ? 0 : v.R * Math.tan(Math.abs(v.th) / 2); }
  V.forEach(function (v) { if (Math.abs(v.th) > 0.02) v.R = Math.max(RMIN, v.R); });
  for (var pass = 0; pass < 30; pass++) {
    var ch = false;
    for (i = 0; i < n; i++) {
      var A = V[i], B = V[(i + 1) % n], over = tn(A) + tn(B) - (A.e2 - 0.08);
      if (over > 1e-6) {
        var ord = tn(A) >= tn(B) ? [A, B] : [B, A];
        for (var q = 0; q < 2 && over > 1e-6; q++) {
          var big = ord[q], tb = Math.tan(Math.abs(big.th) / 2); if (Math.abs(big.th) < 1e-4) continue;
          var nr = Math.max(RMIN, big.R - over / Math.max(tb, 1e-6));
          if (nr < big.R - 1e-6) { over -= (big.R - nr) * tb; big.R = nr; ch = true; }
        }
      }
    }
    if (!ch) break;
  }
  var segs = [], bad = null;
  for (i = 0; i < n; i++) {
    var v = V[i], w = V[(i + 1) % n], L = v.e2 - tn(v) - tn(w);
    if (L < 0.06) bad = bad || ('recta corta en ' + i + ' (' + L.toFixed(2) + ')');
    var o = v.f === 'bridge' ? { bridge: true } : null, k = Math.ceil(L / 8), j;
    for (j = 0; j < k; j++) segs.push(o ? ['S', L / k, o] : ['S', L / k]);
    if (Math.abs(w.th) > 1e-4) { var d = w.th * 180 / Math.PI; segs.push(w.f === 'bank' ? ['T', d, w.R, { bank: true }] : ['T', d, w.R]); }
  }
  return { segs: segs, bad: bad };
}
// fusiona curvas que no caben a esta escala (como haría un circuito de slot)
function fitPoly(P0, sc) {
  var P = P0.map(function (p) { return p.slice(); });
  for (var guard = 0; guard < 400 && P.length > 6; guard++) {
    var n = P.length, worst = -1, wv = 0;
    var Q = P.map(function (p) { return { x: p[0] * sc, y: p[1] * sc }; }), th = [], e = [];
    for (var i = 0; i < n; i++) {
      var a = Q[(i - 1 + n) % n], b = Q[i], c = Q[(i + 1) % n];
      var t = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x); while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI;
      th.push(Math.abs(t)); e.push(Math.hypot(c.x - b.x, c.y - b.y));
    }
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n, need = (th[i] > 0.02 ? RMIN * Math.tan(th[i] / 2) : 0) + (th[j] > 0.02 ? RMIN * Math.tan(th[j] / 2) : 0) + 0.1;
      var ov = need - e[i]; if (ov > wv) { wv = ov; worst = i; }
    }
    if (worst < 0) break;
    var i1 = worst, i2 = (worst + 1) % n, A = P[(i1 - 1 + n) % n], B = P[i1], C = P[i2], D = P[(i2 + 1) % n], np;
    var r = [B[0] - A[0], B[1] - A[1]], s2 = [C[0] - D[0], C[1] - D[1]], den = r[0] * s2[1] - r[1] * s2[0];
    if (Math.abs(den) > 1e-9) {
      var t2 = ((D[0] - A[0]) * s2[1] - (D[1] - A[1]) * s2[0]) / den; np = [A[0] + r[0] * t2, A[1] + r[1] * t2];
      var lim = 1.5 * Math.hypot(C[0] - B[0], C[1] - B[1]) + 1;
      if (t2 < 0.5 || Math.hypot(np[0] - B[0], np[1] - B[1]) > lim || Math.hypot(np[0] - C[0], np[1] - C[1]) > lim) np = null;
    }
    if (!np) np = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];
    if (i2 === 0) { P[0] = np; P.splice(i1, 1); } else { P[i1] = np; P.splice(i2, 1); }
  }
  return P;
}
// separa las zonas que quedan demasiado juntas (paredes de un circuito urbano, rectas paralelas)
function repel(P0, sc) {
  var P = P0.map(function (p) { return p.slice(); }), n = P.length, need = (SEP + 0.14) / sc, gapA = 2.6 / sc;
  for (var it = 0; it < 80; it++) {
    var cum = [0]; for (var i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]));
    var tot = cum[n], moved = false;
    for (i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      var j2 = (j + 1) % n; if (j === i || j2 === i) continue;
      var a = P[j], b = P[j2], vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1e-9;
      var t = Math.max(0, Math.min(1, ((P[i][0] - a[0]) * vx + (P[i][1] - a[1]) * vy) / L2));
      var qx = a[0] + vx * t, qy = a[1] + vy * t, dx = P[i][0] - qx, dy = P[i][1] - qy, d = Math.hypot(dx, dy);
      var sp = Math.abs(cum[i] - (cum[j] + t * Math.sqrt(L2))); sp = Math.min(sp, tot - sp);
      if (sp < gapA || d >= need) continue;
      if (segInt(P[(i - 1 + n) % n], P[i], a, b) || segInt(P[i], P[(i + 1) % n], a, b)) continue; // cruce real (puente)
      var k = (need - d) * 0.5 / (d || 1e-6);
      P[i][0] += dx * k; P[i][1] += dy * k; a[0] -= dx * k * (1 - t); a[1] -= dy * k * (1 - t); b[0] -= dx * k * t; b[1] -= dy * k * t; moved = true;
    }
    if (!moved) break;
  }
  return P;
}
function round(segs) { return segs.map(function (s) { var r = s.slice(); r[1] = Math.round(r[1] * 1e4) / 1e4; if (r[0] === 'T') r[2] = Math.round(r[2] * 1e4) / 1e4; return r; }); }
function closeWithVars(segs) {
  var h = 0, st = [];
  segs.forEach(function (s, i) { if (s[0] === 'S' && !s[2] && i > 0) st.push({ i: i, h: h, L: s[1] }); if (s[0] === 'T') h += s[1] * Math.PI / 180; });
  st.sort(function (a, b) { return b.L - a.L; });
  var a = st[0];
  for (var k = 1; k < st.length; k++) if (Math.abs(Math.sin(st[k].h - a.h)) > 0.35) { var out = segs.map(function (s) { return s.slice(); }); out[a.i][1] = null; out[st[k].i][1] = null; return out; }
  return segs;
}
// cambios de carril digitales en las rectas largas (entre 2 y 8, repartidos)
function addChangers(segs) {
  var c = [];
  segs.forEach(function (s, i) { if (s[0] === 'S' && !s[2] && s[1] !== null && s[1] >= 0.9) c.push(i); });
  c.sort(function (a, b) { return segs[b][1] - segs[a][1]; });
  var pick = [];
  c.forEach(function (i) { if (pick.length < 8 && pick.every(function (j) { return Math.abs(j - i) > 3; })) pick.push(i); });
  var out = segs.map(function (s) { return s.slice(); });
  pick.forEach(function (i) { out[i] = ['S', out[i][1], { changer: true }]; });
  return out;
}
function minSep(tr) {
  var n = tr.n, cx = tr.cx, cy = tr.cy, md = 9, gap = Math.round(2.2 / SIM_DS), z = tr.lanes[0].z;
  for (var i = 0; i < n; i += 4) for (var j = i + gap; j < n; j += 4) {
    if (n - (j - i) < gap || z[i] > 0.02 || z[j] > 0.02) continue;
    var d = Math.hypot(cx[i] - cx[j], cy[i] - cy[j]); if (d < md) md = d;
  }
  return md;
}
var out = [], report = [];
LIST.filter(function (e) { return !process.env.ONLY || process.env.ONLY.split(',').indexOf(e[0]) >= 0; }).forEach(function (e) {
  var id = e[0], name, country, P, realKm;
  if (typeof e[1] === 'string') { name = e[2]; country = e[3]; P = loadGeo(e[1]); realKm = perim(P) / 1000; P = dp(P, Math.max(8, perim(P) * 0.0022)); }
  else { var sk = SK[id]; name = sk[0]; country = sk[1]; realKm = e[1]; var U = sk[2], f = realKm * 1000 / perim(U); P = U.map(function (p) { return p.length > 2 ? [p[0] * f, p[1] * f, p[2]] : [p[0] * f, p[1] * f]; }); }
  var sc = MPK / 1000, ok = false, tr, md, segs, err, it;
  for (it = 0; it < 80 && !ok; it++, sc *= 1.04) {
    var Pf = fitPoly(repel(P, sc), sc);
    if (perim(Pf) < 0.85 * perim(P) || Pf.length < Math.min(10, P.length)) { err = "colapso"; if (process.env.DBG === id) console.log(it, err, perim(Pf) / perim(P), Pf.length); continue; }
    var Pb = addBridges(Pf, sc), res = segsFor(Pb, sc); if (res.bad) { err = res.bad; if (process.env.DBG === id) console.log(it, err); continue; }
    segs = addChangers(closeWithVars(round(res.segs)));
    try { tr = buildTrack({ id: 'r_' + id, segs: segs, digital: true }); } catch (x) { err = x.message; continue; }
    md = minSep(tr); if (md < SEP) { err = 'solape ' + md.toFixed(2); if (process.env.DBG === id) console.log(it, err); continue; }
    ok = true;
  }
  if (!ok) { report.push('FALLO ' + id + ': ' + err); return; }
  report.push(id + ' ' + P.length + 'v x' + (sc / 1.04 / (MPK / 1000)).toFixed(2) + ' ' + tr.lanes[1].len.toFixed(1) + 'm');
  out.push({ id: 'r_' + id, name: name, country: country, km: Math.round(realKm * 100) / 100, real: true, digital: true, segs: segs });
});
console.log(report.join(' | '));
console.log(out.length + ' circuitos');
if (process.argv[2]) {
  var js = '// ' + out.length + ' circuitos reales a escala Scalextric. Generado por tools/realgen.js\n// Trazados de F1: datos GeoJSON de github.com/bacinger/f1-circuits (licencia MIT, (c) Tomislav Bacinger).\n' +
    'var REAL_TRACKS = ' + JSON.stringify(out).replace(/\},\{/g, '},\n  {').replace(/"(\w+)":/g, '$1:').replace(/"/g, "'") + ';\nREAL_TRACKS.forEach(function (t) { TRACKS.push(t); });\n';
  fs.writeFileSync(process.argv[2], js);
}
