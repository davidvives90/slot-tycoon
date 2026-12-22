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

// ---------- calidad gráfica (Ajustes): bajo / medio / alto ----------
function gfxQ() {
  var q = S.gfxQ || 'high';
  if (q === 'low') return { id: q, pr: 1, msaa: 0, smap: 1024, soft: false, tex: 0.5, carTex: 512, trees: 0.45, bushes: 0.35, tufts: 0, flowers: 0, rocks: 0, tyres: 0.5, tilt: false };
  if (q === 'med') return { id: q, pr: 1.25, msaa: 2, smap: 1024, soft: true, tex: 1, carTex: 1024, trees: 0.7, bushes: 0.6, tufts: 0.35, flowers: 0.5, rocks: 0.5, tyres: 1, tilt: true };
  return { id: 'high', pr: 1.5, msaa: 2, smap: 1024, soft: true, tex: 1, carTex: 1024, trees: 1, bushes: 1, tufts: 1, flowers: 1, rocks: 1, tyres: 1, tilt: true };
}
// ---------- texturas procedurales con relieve (color + mapa de normales) ----------
function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texOf(c, srgb, rep) {
  var k = tex3D.k || 1;
  if (k < 1 && c.width >= 256) { var d = mkCanvas(Math.round(c.width * k), Math.round(c.height * k)); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); c = d; }
  var t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
function canvasTex(w, h, draw, repeat) { var c = mkCanvas(w, h); draw(c.getContext('2d'), w, h); var t = texOf(c, true, !!repeat); t.anisotropy = 4; return t; }
// mapa de normales a partir de un lienzo de alturas (gris), con bordes que se repiten sin costuras
function normalTex(hc, k) {
  var w = hc.width, h = hc.height, s = hc.getContext('2d').getImageData(0, 0, w, h).data, o = mkCanvas(w, h), og = o.getContext('2d'), id = og.createImageData(w, h), d = id.data;
  for (var y = 0; y < h; y++) {
    var yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, yc = y * w;
    for (var x = 0; x < w; x++) {
      var xl = (x + w - 1) % w, xr = (x + 1) % w;
      var dx = (s[(yc + xr) * 4] - s[(yc + xl) * 4]) / 255 * k, dy = (s[(yd + x) * 4] - s[(yu + x) * 4]) / 255 * k;
      var l = Math.sqrt(dx * dx + dy * dy + 1), i = (yc + x) * 4;
      d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }
  og.putImageData(id, 0, 0); return texOf(o, false);
}
// dibuja algo cerca del borde también en el lado opuesto (textura repetible)
function wrapAt(w, h, x, y, r, f) { for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) { var X = x + ox * w, Y = y + oy * h; if (X > -r && X < w + r && Y > -r && Y < h + r) f(X, Y); } }
function blotches(g, w, h, r, n, cols, rmin, rmax) {
  for (var i = 0; i < n; i++) { var x = r() * w, y = r() * h, rr = rmin + r() * (rmax - rmin), c = cols[(r() * cols.length) | 0];
    wrapAt(w, h, x, y, rr, function (X, Y) { var gg = g.createRadialGradient(X, Y, 0, X, Y, rr); gg.addColorStop(0, c); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(X - rr, Y - rr, rr * 2, rr * 2); }); }
}
// variación a gran escala en coordenadas del mundo (rompe la repetición de las texturas)
function macroPatch(mat, tex, scale, amt) {
  mat.onBeforeCompile = function (sh) {
    sh.uniforms.macroMap = { value: tex }; sh.uniforms.macroScale = { value: scale }; sh.uniforms.macroAmt = { value: amt };
    sh.vertexShader = 'varying vec2 vMacroUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMacroUv = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = 'uniform sampler2D macroMap; uniform float macroScale; uniform float macroAmt; varying vec2 vMacroUv;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= mix(vec3(1.0), texture2D(macroMap, vMacroUv * macroScale).rgb * 2.0, macroAmt);');
  };
  mat.customProgramCacheKey = function () { return 'macro' + amt; };
  return mat;
}
var SPONSOR_COLS = [['#e10600', '#ffffff'], ['#1e57b8', '#ffd400'], ['#111111', '#f5b800'], ['#0a8a43', '#ffffff'], ['#ffffff', '#d71920'], ['#f57c00', '#111111'], ['#5e2ca5', '#ffffff'], ['#00a0c6', '#ffffff']];

function tex3D() {
  var Q = gfxQ(); if (tex3D.v && tex3D.q === Q.id) return tex3D.v;
  if (tex3D.v) { for (var kk in tex3D.v) if (tex3D.v[kk] && tex3D.v[kk].dispose) tex3D.v[kk].dispose(); }
  tex3D.q = Q.id; tex3D.k = Q.tex;
  var T = {}, r, i, g, hgt, c, hc;
  // --- asfalto de pista: árido fino, manchas, juntas entre tramos y costura central (dos pistas de 2 carriles)
  c = mkCanvas(1024, 1024); hc = mkCanvas(1024, 1024); g = c.getContext('2d'); hgt = hc.getContext('2d'); r = seeded(11);
  g.fillStyle = '#3b3d42'; g.fillRect(0, 0, 1024, 1024); hgt.fillStyle = '#808080'; hgt.fillRect(0, 0, 1024, 1024);
  blotches(g, 1024, 1024, r, 70, ['rgba(0,0,0,0.10)', 'rgba(255,255,255,0.05)', 'rgba(80,70,60,0.08)', 'rgba(20,22,26,0.12)'], 40, 160);
  var stoneCols = ['#26272a', '#2e3034', '#45474c', '#55585e', '#6b6e74', '#8a8d93', '#5e5650', '#1c1d1f', '#77736c'];
  for (i = 0; i < 70000; i++) {
    var sx = r() * 1024, sy = r() * 1024, ss = 0.8 + r() * r() * 2.6, ci = (r() * stoneCols.length) | 0;
    g.fillStyle = stoneCols[ci]; g.fillRect(sx, sy, ss, ss * (0.7 + r() * 0.6));
    var hv = ci === 0 || ci === 7 ? 70 : 120 + ((r() * 90) | 0); hgt.fillStyle = 'rgb(' + hv + ',' + hv + ',' + hv + ')'; hgt.fillRect(sx, sy, ss, ss);
  }
  // manchas de aceite y parches
  blotches(g, 1024, 1024, r, 7, ['rgba(5,5,8,0.22)'], 14, 40);
  // junta transversal entre tramos con lengüetas de encaje
  g.fillStyle = '#141416'; g.fillRect(0, 0, 3, 1024); hgt.fillStyle = '#202020'; hgt.fillRect(0, 0, 3, 1024);
  for (i = 0; i < 8; i++) { var ty0 = 40 + i * 128; g.fillRect(0, ty0, 9, 2); g.fillRect(0, ty0 + 22, 9, 2); g.fillRect(7, ty0, 2, 24); hgt.fillRect(0, ty0, 9, 2); hgt.fillRect(0, ty0 + 22, 9, 2); hgt.fillRect(7, ty0, 2, 24); }
  g.fillStyle = 'rgba(15,15,17,0.9)'; g.fillRect(0, 511, 1024, 2); hgt.fillRect(0, 511, 1024, 2);
  // tornillos de unión junto a la junta
  [[18, 300], [18, 724]].forEach(function (p) { g.fillStyle = '#8d9096'; g.beginPath(); g.arc(p[0], p[1], 3.2, 0, 7); g.fill(); hgt.fillStyle = '#d0d0d0'; hgt.beginPath(); hgt.arc(p[0], p[1], 3.2, 0, 7); hgt.fill(); });
  T.asphalt = texOf(c, true); T.asphaltN = normalTex(hc, 2.2);
  // --- variación grande del asfalto (zonas más gastadas / más oscuras)
  c = mkCanvas(256, 256); g = c.getContext('2d'); r = seeded(77); g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, 256, 256);
  blotches(g, 256, 256, r, 40, ['rgba(160,158,152,0.5)', 'rgba(95,96,100,0.5)', 'rgba(140,132,120,0.4)'], 20, 70);
  T.macroAsph = texOf(c, false);
  // --- goma de los neumáticos en la trazada de cada carril (solo transparencia)
  c = mkCanvas(256, 256); g = c.getContext('2d'); r = seeded(19); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  [0.2, 0.8].forEach(function (v) {
    for (var k = 0; k < 900; k++) { var y = 256 * (1 - v) + (r() + r() + r() - 1.5) * 26, x = r() * 256, l = 20 + r() * 110, a = 0.05 + r() * 0.22; g.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')'; g.lineWidth = 0.6 + r() * 2.2; wrapAt(256, 256, x, y, l, function (X, Y) { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + l, Y + (r() - 0.5) * 2); g.stroke(); }); }
  });
  T.rubber = texOf(c, false);
  // --- césped: miles de briznas en varias capas (las de abajo oscuras, las puntas claras), tréboles y alguna flor
  c = mkCanvas(1024, 1024); hc = mkCanvas(1024, 1024); g = c.getContext('2d'); hgt = hc.getContext('2d'); r = seeded(31);
  g.fillStyle = '#4c6526'; g.fillRect(0, 0, 1024, 1024); hgt.fillStyle = '#303030'; hgt.fillRect(0, 0, 1024, 1024);
  blotches(g, 1024, 1024, r, 60, ['rgba(40,55,15,0.35)', 'rgba(120,140,60,0.25)', 'rgba(90,75,40,0.18)'], 30, 120);
  var layers = [
    { n: 26000, cols: ['#3a501c', '#435b20', '#334a18'], len: [4, 9], lw: 1.3, h: 70 },
    { n: 30000, cols: ['#55722a', '#5f7d2e', '#4d6a25', '#6a8633'], len: [5, 11], lw: 1.1, h: 130 },
    { n: 26000, cols: ['#7a963d', '#86a246', '#6f8c37', '#93ad52'], len: [4, 10], lw: 0.9, h: 190 },
    { n: 9000, cols: ['#a7bd62', '#b3c470', '#c2c47a', '#9fb85a'], len: [3, 7], lw: 0.8, h: 240 }];
  layers.forEach(function (L) {
    L.cols.forEach(function (col) {
      g.strokeStyle = col; hgt.strokeStyle = 'rgb(' + L.h + ',' + L.h + ',' + L.h + ')'; g.lineWidth = hgt.lineWidth = L.lw; g.lineCap = hgt.lineCap = 'round';
      g.beginPath(); hgt.beginPath();
      for (var k = 0; k < L.n / L.cols.length; k++) {
        var x = r() * 1024, y = r() * 1024, a = -Math.PI / 2 + (r() - 0.5) * 2.2, l = L.len[0] + r() * (L.len[1] - L.len[0]);
        var bx = Math.cos(a) * l, by = Math.sin(a) * l, cx2 = bx * 0.5 + (r() - 0.5) * 3, cy2 = by * 0.5;
        wrapAt(1024, 1024, x, y, l + 2, function (X, Y) { g.moveTo(X, Y); g.quadraticCurveTo(X + cx2, Y + cy2, X + bx, Y + by); hgt.moveTo(X, Y); hgt.quadraticCurveTo(X + cx2, Y + cy2, X + bx, Y + by); });
      }
      g.stroke(); hgt.stroke();
    });
  });
  // tréboles y florecillas
  for (i = 0; i < 260; i++) { var fx = r() * 1024, fy = r() * 1024, fc = r() < 0.6 ? '#5f8a30' : r() < 0.5 ? '#f4f1e6' : '#f2d33a'; g.fillStyle = fc; wrapAt(1024, 1024, fx, fy, 4, function (X, Y) { for (var q = 0; q < 3; q++) { g.beginPath(); g.arc(X + Math.cos(q * 2.1) * 1.6, Y + Math.sin(q * 2.1) * 1.6, 1.4, 0, 7); g.fill(); } }); }
  T.felt = texOf(c, true); T.feltN = normalTex(hc, 3.2);
  // --- variación grande del césped: zonas más secas, más frescas y sombreadas
  c = mkCanvas(512, 512); g = c.getContext('2d'); r = seeded(53); g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, 512, 512);
  blotches(g, 512, 512, r, 50, ['rgba(165,150,95,0.45)', 'rgba(95,120,70,0.45)', 'rgba(110,118,90,0.35)', 'rgba(150,160,110,0.4)'], 30, 120);
  T.macroGrass = texOf(c, false);
  // --- grava de la escapatoria: piedrecitas redondeadas con luz y sombra
  c = mkCanvas(512, 512); hc = mkCanvas(512, 512); g = c.getContext('2d'); hgt = hc.getContext('2d'); r = seeded(7);
  g.fillStyle = '#a99472'; g.fillRect(0, 0, 512, 512); hgt.fillStyle = '#404040'; hgt.fillRect(0, 0, 512, 512);
  var peb = ['#d9cba8', '#bfae88', '#9d8a68', '#c9bfae', '#8a8076', '#e6dcc4', '#b39c74', '#7c6f5c'];
  for (i = 0; i < 5200; i++) {
    var px = r() * 512, py = r() * 512, pr2 = 1.2 + r() * r() * 4.5, pa = r() * 3.14, pc = peb[(r() * peb.length) | 0], el = 0.6 + r() * 0.4;
    wrapAt(512, 512, px, py, pr2 + 1, function (X, Y) {
      g.fillStyle = 'rgba(40,30,20,0.35)'; g.beginPath(); g.ellipse(X + 0.8, Y + 0.9, pr2, pr2 * el, pa, 0, 7); g.fill();
      g.fillStyle = pc; g.beginPath(); g.ellipse(X, Y, pr2, pr2 * el, pa, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(X - pr2 * 0.3, Y - pr2 * 0.3, pr2 * 0.4, pr2 * 0.3 * el, pa, 0, 7); g.fill();
      var hg = hgt.createRadialGradient(X, Y, 0, X, Y, pr2); hg.addColorStop(0, '#e0e0e0'); hg.addColorStop(1, '#505050'); hgt.fillStyle = hg; hgt.beginPath(); hgt.ellipse(X, Y, pr2, pr2 * el, pa, 0, 7); hgt.fill();
    });
  }
  T.dirt = T.gravel = texOf(c, true); T.gravelN = normalTex(hc, 3);
  // borde irregular de la grava hacia el césped (transparencia; v=1 es el lado exterior)
  c = mkCanvas(256, 64); g = c.getContext('2d'); r = seeded(3);
  var gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#000'); gr.addColorStop(0.3, '#555'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
  for (i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? '#000' : '#fff'; g.beginPath(); g.arc(r() * 256, 8 + r() * 18, 1 + r() * 3, 0, 7); g.fill(); }
  T.gravelA = texOf(c, false); T.gravelA.wrapT = THREE.ClampToEdgeWrapping;
  // --- pianos: bloque rojo y bloque blanco, estrías, pintura saltada, goma en el lado de pista y polvo fuera
  c = mkCanvas(512, 128); hc = mkCanvas(512, 128); g = c.getContext('2d'); hgt = hc.getContext('2d'); r = seeded(23);
  g.fillStyle = '#c42420'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#eceae3'; g.fillRect(256, 0, 256, 128);
  for (i = 0; i < 16; i++) { var gx2 = i * 32; var hgr = hgt.createLinearGradient(gx2, 0, gx2 + 32, 0); hgr.addColorStop(0, '#303030'); hgr.addColorStop(0.75, '#e8e8e8'); hgr.addColorStop(1, '#303030'); hgt.fillStyle = hgr; hgt.fillRect(gx2, 0, 32, 128); g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(gx2 + 24, 0, 8, 128); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(gx2 + 12, 0, 8, 128); }
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(254, 0, 4, 128); g.fillRect(0, 0, 2, 128);
  for (i = 0; i < 520; i++) { var kx = r() * 512, ky = r() * 128, kr = 0.6 + r() * r() * 4; g.fillStyle = r() < 0.7 ? 'rgba(150,145,135,0.9)' : 'rgba(95,90,85,0.8)'; g.beginPath(); g.ellipse(kx, ky, kr * 1.4, kr, r() * 3, 0, 7); g.fill(); }
  for (i = 0; i < 260; i++) { var ry = 128 - r() * r() * 70; g.strokeStyle = 'rgba(15,15,15,' + (0.15 + r() * 0.4).toFixed(2) + ')'; g.lineWidth = 1 + r() * 3; var rx = r() * 512, rl = 20 + r() * 120; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + rl, ry + (r() - 0.5) * 6); g.stroke(); }
  var dgk = g.createLinearGradient(0, 0, 0, 40); dgk.addColorStop(0, 'rgba(120,95,60,0.45)'); dgk.addColorStop(1, 'rgba(120,95,60,0)'); g.fillStyle = dgk; g.fillRect(0, 0, 512, 40);
  T.kerb = texOf(c, true); T.kerbN = normalTex(hc, 4); T.wear = T.kerb;
  // --- hojas: manchas de hojitas en grises (el color lo pone cada árbol) con relieve
  c = mkCanvas(256, 256); hc = mkCanvas(256, 256); g = c.getContext('2d'); hgt = hc.getContext('2d'); r = seeded(17);
  g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, 256, 256); hgt.fillStyle = '#202020'; hgt.fillRect(0, 0, 256, 256);
  for (i = 0; i < 5200; i++) { var lx = r() * 256, ly = r() * 256, ls = 1.5 + r() * 3.5, la = r() * 6.3, lv = 120 + ((r() * 135) | 0), lh = 80 + ((r() * 175) | 0);
    wrapAt(256, 256, lx, ly, ls * 2, function (X, Y) { g.fillStyle = 'rgb(' + lv + ',' + lv + ',' + lv + ')'; g.beginPath(); g.ellipse(X, Y, ls, ls * 0.5, la, 0, 7); g.fill(); hgt.fillStyle = 'rgb(' + lh + ',' + lh + ',' + lh + ')'; hgt.beginPath(); hgt.ellipse(X, Y, ls, ls * 0.5, la, 0, 7); hgt.fill(); }); }
  T.leaf = texOf(c, true); T.leafN = normalTex(hc, 2.5);
  // --- corteza
  T.bark = canvasTex(64, 256, function (g2, w, h) { g2.fillStyle = '#5a4130'; g2.fillRect(0, 0, w, h); var rb = seeded(9); for (var q = 0; q < 160; q++) { g2.fillStyle = rb() < 0.5 ? 'rgba(25,15,8,0.5)' : 'rgba(150,120,90,0.3)'; g2.fillRect(rb() * w, rb() * h, 1 + rb() * 2.5, 8 + rb() * 40); } }, true);
  // --- mata de hierba (tarjeta con transparencia)
  c = mkCanvas(128, 128); g = c.getContext('2d'); r = seeded(41);
  for (i = 0; i < 70; i++) { var bx0 = 64 + (r() - 0.5) * 50, bl = 50 + r() * 70, ba = (r() - 0.5) * 0.9, tipx = bx0 + Math.sin(ba) * bl, tipy = 128 - Math.cos(ba) * bl, sh = 70 + r() * 80;
    g.fillStyle = 'rgb(' + ((sh * 0.72 + 10) | 0) + ',' + ((sh * 0.95 + 45) | 0) + ',' + ((sh * 0.35) | 0) + ')'; g.beginPath(); g.moveTo(bx0 - 2.2, 128); g.quadraticCurveTo((bx0 + tipx) / 2 - 1, (128 + tipy) / 2, tipx, tipy); g.quadraticCurveTo((bx0 + tipx) / 2 + 1, (128 + tipy) / 2, bx0 + 2.2, 128); g.fill(); }
  T.tuft = texOf(c, true, false);
  // --- madera del canto del tablero
  T.wood = canvasTex(512, 128, function (g2, w, h) {
    var gw = g2.createLinearGradient(0, 0, 0, h); gw.addColorStop(0, '#8e6038'); gw.addColorStop(1, '#5d3b1f'); g2.fillStyle = gw; g2.fillRect(0, 0, w, h);
    var rw = seeded(3); for (var q = 0; q < 40; q++) { g2.strokeStyle = 'rgba(40,22,8,' + (0.15 + rw() * 0.3).toFixed(2) + ')'; g2.lineWidth = 0.6 + rw() * 1.6; g2.beginPath(); var y = rw() * h; g2.moveTo(0, y); g2.bezierCurveTo(w * 0.3, y + (rw() - 0.5) * 14, w * 0.6, y + (rw() - 0.5) * 14, w, y + (rw() - 0.5) * 6); g2.stroke(); }
    for (q = 0; q < 3; q++) { var kx2 = rw() * w, ky2 = rw() * h; g2.strokeStyle = 'rgba(50,28,10,0.5)'; for (var e = 1; e < 6; e++) { g2.beginPath(); g2.ellipse(kx2, ky2, e * 4, e * 1.6, 0, 0, 7); g2.stroke(); } }
  }, true);
  // v6.14: tierra de los tramos de rally: arena, piedras, roderas compactadas y charcos secos
  c = mkCanvas(1024, 1024); hc = mkCanvas(1024, 1024); g = c.getContext('2d'); hgt = hc.getContext('2d'); r = seeded(31);
  g.fillStyle = '#8a6a48'; g.fillRect(0, 0, 1024, 1024); hgt.fillStyle = '#808080'; hgt.fillRect(0, 0, 1024, 1024);
  blotches(g, 1024, 1024, r, 90, ['rgba(60,40,20,0.16)', 'rgba(200,170,120,0.12)', 'rgba(110,80,50,0.18)'], 30, 140);
  [[382, 70], [642, 70]].forEach(function (rd) { var gr = g.createLinearGradient(0, rd[0] - rd[1] / 2, 0, rd[0] + rd[1] / 2); gr.addColorStop(0, 'rgba(70,48,28,0)'); gr.addColorStop(0.5, 'rgba(70,48,28,0.45)'); gr.addColorStop(1, 'rgba(70,48,28,0)'); g.fillStyle = gr; g.fillRect(0, rd[0] - rd[1] / 2, 1024, rd[1]); hgt.fillStyle = 'rgba(40,40,40,0.5)'; hgt.fillRect(0, rd[0] - rd[1] / 4, 1024, rd[1] / 2); });
  var dirtCols = ['#5e4630', '#9c8060', '#b39a78', '#6f5a44', '#c8b496', '#4a3a2a'];
  for (i = 0; i < 26000; i++) { var dx = r() * 1024, dy = r() * 1024, dsz = 1 + r() * r() * 4.5, dc = (r() * dirtCols.length) | 0; g.fillStyle = dirtCols[dc]; g.fillRect(dx, dy, dsz, dsz * (0.6 + r() * 0.8)); var dh = 110 + ((r() * 120) | 0); hgt.fillStyle = 'rgb(' + dh + ',' + dh + ',' + dh + ')'; hgt.fillRect(dx, dy, dsz, dsz); }
  T.dirt = texOf(c, true); T.dirtN = normalTex(hc, 3);
  T.checker = canvasTex(64, 16, function (g2) { for (var q = 0; q < 16; q++) for (var j = 0; j < 4; j++) { g2.fillStyle = (q + j) % 2 ? '#111' : '#f4f4f4'; g2.fillRect(q * 4, j * 4, 4, 4); } });
  T.checker.magFilter = THREE.NearestFilter;
  // --- vallas publicitarias (marcas inventadas)
  c = mkCanvas(1024, 512); g = c.getContext('2d');
  DECAL_BRANDS.slice(0, 8).forEach(function (nm, k) {
    var x = (k % 2) * 512, y = ((k / 2) | 0) * 128, col = SPONSOR_COLS[k];
    g.fillStyle = col[0]; g.fillRect(x, y, 512, 128); g.fillStyle = col[1]; g.fillRect(x, y + 110, 512, 8);
    g.font = 'italic 900 78px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, x + 256, y + 58);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y, 512, 3);
  });
  T.boards = texOf(c, true, false);
  return (tex3D.v = T);
}

// ---------- geometría a partir del trazado ----------
// cinta entre dos desplazamientos laterales del eje central
function trackRibbon(track, offA, offB, step, lift, keep, uvLen, colorFn) {
  var pos = [], uv = [], col = [], idx = [], n = track.n, vi = 0;
  for (var i = 0; i < n; i += step) {
    var j = Math.min(i + step, n), jj = j % n;
    if (keep && !(keep(i) && keep(jj))) continue;
    if (track.cz[i] < -0.5 || track.cz[jj] < -0.5) continue; // v6.15: bajo tierra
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
  var pos = [], uv = [], idx = [], n = track.n, vi = 0, gap = false;
  for (var i = 0; i <= n; i += 2) {
    var j = i % n, nx = -Math.sin(L.h[j]), ny = Math.cos(L.h[j]), z = L.z[j] + lift;
    if (L.z[j] < -0.5) { gap = true; continue; } // v6.15: bajo tierra, corta la cinta
    pos.push(L.x[j] + nx * dA, z, -(L.y[j] + ny * dA), L.x[j] + nx * dB, z, -(L.y[j] + ny * dB));
    var u = i * SIM_DS / (uvLen || 1); uv.push(u, 0, u, 1);
    if (i > 0 && !gap) { idx.push(vi - 2, vi, vi - 1, vi - 1, vi, vi + 1); }
    gap = false;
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
    if (track.cz[i] < -0.5 || track.cz[j] < -0.5) continue;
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
var DECAL_BRANDS = ['VELOX', 'NITRA', 'KOPPA', 'ZENTRO', 'AURIS', 'TORQ', 'MAREA', 'FLUX', 'OLIVA', 'CIRRO', 'BRAVA', 'SOLAR'];

function liveryTexture(car, key, a, P, B, cust) {
  var lv = LIVERY[car.id], pat = lv[1], c1 = lv[2], c2 = lv[3] || '#ffffff', c3 = lv[4] || '#111111', num = lv[5];
  if (cust) { if (cust.c1) c1 = cust.c1; if (cust.c2) c2 = cust.c2; if (cust.num != null) num = cust.num; }
  var cu = (car === (S.owned && S.owned[S.active] && CARS[S.owned[S.active].id]) && S.owned[S.active].custom) || null;
  var L = P.L, perim = B.perim, TW, TH;
  var TM = gfxQ().carTex;
  if (perim > L) { TH = TM; TW = Math.round(TM * L / perim); } else { TW = TM; TH = Math.round(TM * perim / L); }
  TW = Math.max(128, TW); TH = Math.max(128, TH);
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
  var rnd = seeded(car.id * 31 + 7), sp = function () { return DECAL_BRANDS[Math.floor(rnd() * DECAL_BRANDS.length)]; };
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

function carModel(car, opts) {
  opts = opts || {};
  var lv = LIVERY[car.id], key = lv[0], a = ARCH[key], cust = opts.custom && (opts.custom.c1 || opts.custom.c2 || opts.custom.num != null) ? opts.custom : null;
  if (a.open && key !== 'roadster') return openWheelModel(car, cust ? [lv[0], lv[1], cust.c1 || lv[2], cust.c2 || lv[3], lv[4], lv[5]] : lv, a, key, opts.helmet, opts.up);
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
  var tk = car.id + '_' + gfxQ().id + (cust ? '_' + cust.c1 + cust.c2 + cust.num : ''), tex = CAR_TEX[tk] || (CAR_TEX[tk] = liveryTexture(car, key, a, P, B, cust));
  var c1 = (cust && cust.c1) || lv[2], c2 = (cust && cust.c2) || lv[3] || '#ffffff', c3 = lv[4] || '#111111';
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
  var helmet = add(new THREE.SphereGeometry(hr, 14, 10), new THREE.MeshPhysicalMaterial({ color: opts.helmet ? opts.helmet[0] : c2, roughness: 0.25, clearcoat: 1 }), false, hx, hy, hz);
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
  grp.userData = { L: L, head: headMat, tail: tailMat, paint: paint, wheels: wheels, wr: P.wr, H: Hr, W: W, shd: shd };
  return finishCar(grp, shd, opts.up);
}

// ---------- monoplazas y karts ----------
function openWheelModel(car, lv, a, key, helmetCols, upg) {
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
  add(new THREE.SphereGeometry(hr, 16, 12), new THREE.MeshPhysicalMaterial({ color: helmetCols ? helmetCols[0] : c2, roughness: 0.25, clearcoat: 1 }), true, hx, hy, 0);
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
    var wr = L * (kart ? 0.085 : a.drag ? (q[2] ? 0.1 : 0.028) : q[2] ? 0.074 : 0.066), ww = W * (kart ? 0.17 : a.drag ? (q[2] ? 0.36 : 0.09) : q[2] ? 0.25 : 0.19), wz = q[1] * (a.drag && !q[2] ? W * 0.16 : W / 2 - ww / 2);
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
    var rc = a.wing.d * L * 1.2, rsp = a.wing.w * W, ry = Hr * (a.drag ? 3.4 : key === 'f70' ? 1.12 : 0.98);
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
  grp.userData = { L: L, head: headMat, tail: tailMat, paint: paint, paint2: paint2, wheels: wheels, wr: L * 0.07, H: Hr, W: W, shd: shd };
  return finishCar(grp, shd, upg);
}
// remate común: piezas fusionadas por material, sin proyectar sombras dinámicas (las pone la sombra de contacto y la del sol)
function finishCar(grp, shd, up) {
  up = up || {};
  var ud = grp.userData, L = ud.L, W = ud.W;
  // mejoras que se ven: escape deportivo (motor), llantas doradas (neumáticos), rebajado (chasis)
  if ((up.mot || 0) >= 2) {
    var chrome = new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 1, roughness: 0.18 }), er = W * (up.mot >= 4 ? 0.05 : 0.038);
    [1, -1].forEach(function (sd) {
      var ex = new THREE.Mesh(new THREE.CylinderGeometry(er, er * 0.9, L * 0.06, 14, 1, true), chrome); ex.rotation.z = Math.PI / 2; ex.position.set(-L * 0.5, (ud.wr || L * 0.07) * 0.8, sd * W * 0.24); grp.add(ex);
      if (up.mot >= 4) { var hot = new THREE.Mesh(new THREE.CircleGeometry(er * 0.82, 14), new THREE.MeshBasicMaterial({ color: '#5fb8ff' })); hot.rotation.y = -Math.PI / 2; hot.position.set(-L * 0.5 - L * 0.031, ex.position.y, ex.position.z); grp.add(hot); }
    });
  }
  if ((up.tyr || 0) >= 3 && ud.wheels) ud.wheels.forEach(function (w) { var rf = w.children[1]; if (rf && rf.material) { rf.material = rf.material.clone(); rf.material.color.set('#ffd25a'); rf.material.metalness = 0.85; } });
  if (up.cha) grp.children.forEach(function (o) { if (o !== shd && (!ud.wheels || ud.wheels.indexOf(o) < 0)) o.position.y -= L * 0.0016 * up.cha; });
  grp.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
  var wl = grp.userData.wheels || [];
  mergeStatic(grp, function (m) { return m === shd || wl.indexOf(m) >= 0 || m.material.transparent; });
  return grp;
}

// fusiona geometrías (posición, normal y uv; con o sin índice) en una sola: menos llamadas de dibujo
function mergeGeometriesUV(list) {
  var pos = [], nor = [], uv = [], idx = [], off = 0;
  list.forEach(function (g) {
    var p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, c = p.count;
    for (var i = 0; i < c; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); if (n) nor.push(n.getX(i), n.getY(i), n.getZ(i)); else nor.push(0, 1, 0); if (t) uv.push(t.getX(i), t.getY(i)); else uv.push(0, 0); }
    if (g.index) { var ix = g.index.array; for (var k = 0; k < ix.length; k++) idx.push(ix[k] + off); } else for (var k2 = 0; k2 < c; k2++) idx.push(k2 + off);
    off += c;
  });
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); return geo;
}
// junta en una malla por material todas las piezas fijas de un grupo (los hijos que no son grupos ni multimaterial)
function mergeStatic(grp, keep) {
  var byMat = {}, rm = [];
  grp.updateMatrix();
  grp.children.forEach(function (m) {
    if (!m.isMesh || Array.isArray(m.material) || (keep && keep(m))) return;
    m.updateMatrix(); var g = m.geometry.clone().applyMatrix4(m.matrix), k = m.material.uuid;
    (byMat[k] || (byMat[k] = { mat: m.material, geos: [], cast: false, rec: false, ro: m.renderOrder })).geos.push(g);
    byMat[k].cast = byMat[k].cast || m.castShadow; byMat[k].rec = byMat[k].rec || m.receiveShadow; rm.push(m);
  });
  rm.forEach(function (m) { grp.remove(m); });
  for (var k in byMat) { var b = byMat[k], mm = new THREE.Mesh(b.geos.length > 1 ? mergeGeometriesUV(b.geos) : b.geos[0], b.mat); mm.castShadow = b.cast; mm.receiveShadow = b.rec; mm.renderOrder = b.ro; grp.add(mm); }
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
// copa de árbol / arbusto: esfera irregular con ruido en varias escalas y oclusión (más oscura abajo y dentro)
function foliageGeo(rnd, detail, lump) {
  var geo = new THREE.IcosahedronGeometry(1, detail), p = geo.attributes.position, col = [];
  var ph = [rnd() * 10, rnd() * 10, rnd() * 10, rnd() * 10, rnd() * 10, rnd() * 10];
  for (var i = 0; i < p.count; i++) {
    var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    var n1 = Math.sin(x * 3.1 + ph[0]) * Math.cos(y * 2.7 + ph[1]) * Math.sin(z * 3.3 + ph[2]);
    var n2 = Math.sin(x * 7.3 + ph[3]) * Math.sin(y * 6.9 + ph[4]) * Math.cos(z * 7.7 + ph[5]);
    var n3 = Math.sin(x * 15 + y * 13 + ph[0]) * Math.cos(z * 14 - x * 9 + ph[2]);
    var f = 1 + n1 * 0.2 * lump + n2 * 0.1 * lump + n3 * 0.045;
    p.setXYZ(i, x * f, y * f * 0.92, z * f);
    var ao = 0.42 + 0.58 * Math.max(0, Math.min(1, (y + 0.7) / 1.5)); ao *= 0.82 + (f - 1) * 1.2;
    col.push(ao, ao, ao);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals(); return geo;
}
function leafyGeo(rnd, detail) { return foliageGeo(rnd, detail || 2, 1); }
function buildEnvironment(scene, track, T, rnd, bb, m) {
  var keepFlat = function (i) { return track.cz[i] < 0.005 && track.cz[i] > -0.5 && !track.bank[i]; };
  // rejilla de distancias a la pista (para repartir miles de objetos sin recalcular)
  var gx0 = bb[0] - m, gy0 = bb[1] - m, GS = 0.04, GW = Math.ceil((bb[2] - bb[0] + 2 * m) / GS) + 1, GH = Math.ceil((bb[3] - bb[1] + 2 * m) / GS) + 1, grid = new Float32Array(GW * GH);
  for (var gy = 0; gy < GH; gy++) for (var gx = 0; gx < GW; gx++) grid[gy * GW + gx] = distToTrack(track, gx0 + gx * GS, gy0 + gy * GS);
  var dist = function (x, y) { var ix = Math.max(0, Math.min(GW - 1, Math.round((x - gx0) / GS))), iy = Math.max(0, Math.min(GH - 1, Math.round((y - gy0) / GS))); return grid[iy * GW + ix]; };
  var clear = function (x, y, d) { return dist(x, y) > TRACK_HALF + d; };
  var inBoard = function (x, y) { return x > bb[0] - m + 0.08 && x < bb[2] + m - 0.08 && y > bb[1] - m + 0.08 && y < bb[3] + m - 0.08; };
  var rndIn = function (marg) { return [bb[0] - m + marg + rnd() * (bb[2] - bb[0] + 2 * m - 2 * marg), bb[1] - m + marg + rnd() * (bb[3] - bb[1] + 2 * m - 2 * marg)]; };
  var dummy = new THREE.Object3D(), cc = new THREE.Color();
  var area = (bb[2] - bb[0] + 2 * m) * (bb[3] - bb[1] + 2 * m);
  // guardarraíl doble de acero con postes
  var steel = new THREE.MeshStandardMaterial({ color: '#d4d9df', metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide });
  var posts = [];
  [1, -1].forEach(function (sd) {
    var off = sd * (TRACK_HALF + 0.21);
    var keep = function (i) { if (!keepFlat(i)) return false; var e = edgePoint(track, i, off); return distToTrack(track, e[0], e[1]) > TRACK_HALF + 0.19; };
    scene.add(mesh3(wallRibbon(track, off, 0.02, 0.031, 3, keep), steel, true));
    scene.add(mesh3(wallRibbon(track, off, 0.008, 0.017, 3, keep), steel, true));
    for (var i = 0; i < track.n; i += 10) if (keep(i)) { var e = edgePoint(track, i, off + sd * 0.004); posts.push([e[0], e[1], track.ch[i]]); }
  });
  var postGeo = new THREE.BoxGeometry(0.005, 0.034, 0.008); postGeo.translate(0, 0.017, 0);
  var pm = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: '#5b626b', roughness: 0.5, metalness: 0.6 }), posts.length);
  posts.forEach(function (p, k) { dummy.position.set(p[0], 0, -p[1]); dummy.rotation.set(0, p[2], 0); dummy.scale.setScalar(1); dummy.updateMatrix(); pm.setMatrixAt(k, dummy.matrix); });
  pm.castShadow = false; scene.add(pm);
  // barreras de neumáticos apilados en el exterior de las curvas (una fila pintada de blanco y rojo)
  var tyreSpots = [];
  for (var it = 0; it < track.n; it += gfxQ().tyres < 1 ? 4 : 2) {
    if (Math.abs(track.ck[it]) < 1e-6 || !keepFlat(it)) continue;
    var osd = track.ck[it] > 0 ? -1 : 1, et = edgePoint(track, it, osd * (TRACK_HALF + 0.178));
    if (dist(et[0], et[1]) < TRACK_HALF + 0.16 || !inBoard(et[0], et[1])) continue;
    tyreSpots.push([et[0], et[1], (it / 6) | 0]); var et2 = edgePoint(track, it + 1, osd * (TRACK_HALF + 0.198)); tyreSpots.push([et2[0], et2[1], (it / 6) | 0]);
  }
  if (tyreSpots.length) {
    var tg = new THREE.TorusGeometry(0.0075, 0.0042, 3, 9); tg.rotateX(Math.PI / 2);
    var tyM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
    var tyI = new THREE.InstancedMesh(tg, tyM, tyreSpots.length * 3), kq = 0;
    tyreSpots.forEach(function (s) { for (var lv = 0; lv < 3; lv++) { dummy.position.set(s[0] + (rnd() - 0.5) * 0.001, 0.0042 + lv * 0.0078, -s[1]); dummy.rotation.set(0, rnd() * 6, 0); dummy.updateMatrix(); tyI.setMatrixAt(kq, dummy.matrix); tyI.setColorAt(kq, cc.set(lv === 2 ? (s[2] % 2 ? '#d8d8d2' : '#c62828') : '#151517')); kq++; } });
    tyI.castShadow = false; tyI.receiveShadow = true; scene.add(tyI);
  }
  // vallas publicitarias en las rectas
  var boards = [], runB = 0;
  for (var ib = 0; ib < track.n; ib++) {
    var stb = Math.abs(track.ck[ib]) < 1e-6 && track.cz[ib] < 0.003 && track.cz[ib] > -0.5; runB = stb ? runB + 1 : 0;
    if (runB > 0 && runB % 40 === 20) { var sdb = ((ib / 37) | 0) % 2 ? 1 : -1, eb = edgePoint(track, ib, sdb * (TRACK_HALF + 0.235)); if (dist(eb[0], eb[1]) > TRACK_HALF + 0.2 && inBoard(eb[0], eb[1])) boards.push([eb[0], eb[1], track.ch[ib], sdb, boards.length % 8]); }
  }
  if (boards.length) {
    var bpos = [], buv = [], bidx = [], bv = 0, BL = 0.13, BH = 0.026, BZ = 0.008;
    boards.forEach(function (b) {
      var dx = Math.cos(b[2]) * BL / 2, dy = Math.sin(b[2]) * BL / 2, u0 = (b[4] % 2) * 0.5, v0 = 1 - (((b[4] / 2) | 0) + 1) * 0.25;
      var P = [[b[0] - dx, b[1] - dy], [b[0] + dx, b[1] + dy]];
      bpos.push(P[0][0], BZ, -P[0][1], P[1][0], BZ, -P[1][1], P[0][0], BZ + BH, -P[0][1], P[1][0], BZ + BH, -P[1][1]);
      if (b[3] < 0) buv.push(u0 + 0.5, v0, u0, v0, u0 + 0.5, v0 + 0.25, u0, v0 + 0.25); else buv.push(u0, v0, u0 + 0.5, v0, u0, v0 + 0.25, u0 + 0.5, v0 + 0.25);
      bidx.push(bv, bv + 1, bv + 2, bv + 1, bv + 3, bv + 2); bv += 4;
    });
    var bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3)); bgeo.setAttribute('uv', new THREE.Float32BufferAttribute(buv, 2)); bgeo.setIndex(bidx); bgeo.computeVertexNormals();
    var bm2 = mesh3(bgeo, new THREE.MeshStandardMaterial({ map: T.boards, roughness: 0.5, side: THREE.DoubleSide }), true, true); scene.add(bm2);
    var legG = new THREE.BoxGeometry(0.003, BZ + BH, 0.003); legG.translate(0, (BZ + BH) / 2, 0);
    var legs = new THREE.InstancedMesh(legG, new THREE.MeshStandardMaterial({ color: '#44484f', metalness: 0.6, roughness: 0.4 }), boards.length * 2);
    boards.forEach(function (b, k) { [-1, 1].forEach(function (s, j) { dummy.position.set(b[0] + s * Math.cos(b[2]) * BL * 0.45, 0, -(b[1] + s * Math.sin(b[2]) * BL * 0.45)); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); legs.setMatrixAt(k * 2 + j, dummy.matrix); }); });
    legs.castShadow = false; scene.add(legs);
  }
  // farolas de circuito en las rectas
  var lamps = [], run = 0;
  for (var i2 = 0; i2 < track.n; i2++) {
    var straight = Math.abs(track.ck[i2]) < 1e-6 && track.cz[i2] < 0.003 && track.cz[i2] > -0.5; run = straight ? run + 1 : 0;
    if (run % 110 === 55) { var sd2 = ((i2 / 110) | 0) % 2 ? 1 : -1, e2 = edgePoint(track, i2, sd2 * (TRACK_HALF + 0.3)); if (clear(e2[0], e2[1], 0.25) && inBoard(e2[0], e2[1])) lamps.push([e2[0], e2[1], track.ch[i2], sd2]); }
  }
  var poleGeo = new THREE.CylinderGeometry(0.004, 0.006, 0.3, 8); poleGeo.translate(0, 0.15, 0);
  var baseGeo = new THREE.CylinderGeometry(0.01, 0.012, 0.012, 10); baseGeo.translate(0, 0.006, 0);
  var armGeo = new THREE.BoxGeometry(0.004, 0.004, 0.07); armGeo.translate(0, 0.3, 0.035);
  var headGeo = new THREE.BoxGeometry(0.022, 0.008, 0.03); headGeo.translate(0, 0.296, 0.07);
  var poleM = new THREE.MeshStandardMaterial({ color: '#4a5058', metalness: 0.7, roughness: 0.4 });
  var lampHeadM = new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff3c8', emissiveIntensity: 0.6 });
  var lampsOut = [], lampBaseM = new THREE.MeshStandardMaterial({ color: '#9a9a94', roughness: 0.9 });
  lamps.forEach(function (l) {
    var gq = new THREE.Group(); gq.add(mesh3(poleGeo, poleM, true)); gq.add(mesh3(baseGeo, lampBaseM, true)); gq.add(mesh3(armGeo, poleM, true)); var hm = mesh3(headGeo, lampHeadM, true); gq.add(hm);
    gq.position.set(l[0], 0, -l[1]); gq.rotation.y = l[2] + (l[3] > 0 ? Math.PI : 0); lampsOut.push(gq);
  });
  // todas las farolas fusionadas: una malla por material (poste, base, cabeza) en lugar de 4 por farola
  var lampBy = {};
  lampsOut.forEach(function (gq) { gq.updateMatrixWorld(true); gq.children.forEach(function (m) { var k = m.material.uuid; (lampBy[k] || (lampBy[k] = { mat: m.material, g: [] })).g.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); }); });
  for (var lk in lampBy) scene.add(mesh3(mergeGeometriesUV(lampBy[lk].g), lampBy[lk].mat, true));
  // árboles: frondosos, de otoño, cipreses y pinos piñoneros
  var EQ = gfxQ(), trees = [], nT = Math.max(8, Math.round(Math.max(18, Math.min(80, Math.round(area * 1.6))) * EQ.trees));
  for (var t = 0; t < nT * 30 && trees.length < nT; t++) {
    var tp = rndIn(0.1); if (!clear(tp[0], tp[1], 0.3 + rnd() * 0.12)) continue;
    if (trees.some(function (q) { return Math.hypot(q[0] - tp[0], q[1] - tp[1]) < 0.075; })) continue;
    var rr = rnd(), kind = rr < 0.5 ? 'oak' : rr < 0.68 ? 'cypress' : rr < 0.84 ? 'pine' : 'autumn';
    trees.push([tp[0], tp[1], 0.07 + rnd() * 0.06, kind, rnd()]);
  }
  var trunkGeo = new THREE.CylinderGeometry(0.55, 1, 1, 8); trunkGeo.translate(0, 0.5, 0);
  var trunkList = [], blobList = [];
  var greens = ['#6e8f2c', '#7c9a34', '#5d7f28', '#86a03c'], autumn = ['#c8452a', '#e08a2c', '#d4652a', '#b8382a'];
  trees.forEach(function (tr) {
    var x = tr[0], y = tr[1], R0 = tr[2], kind = tr[3], col;
    if (kind === 'cypress') {
      var hC = R0 * 3.2; trunkList.push([x, y, 0.004, hC * 0.25, 0, 0]);
      col = rnd() < 0.5 ? '#3f5a26' : '#47632a';
      for (var q = 0; q < 4; q++) blobList.push([x + (rnd() - 0.5) * 0.004, hC * (0.32 + q * 0.17), y + (rnd() - 0.5) * 0.004, R0 * (0.42 - q * 0.06), R0 * (0.62 - q * 0.05), col]);
    } else if (kind === 'pine') {
      var hP = R0 * 2.6, lean = (rnd() - 0.5) * 0.25; trunkList.push([x, y, 0.006, hP, lean, rnd() * 6]);
      col = rnd() < 0.5 ? '#4d6a27' : '#56732c';
      var topX = x + Math.sin(lean) * hP * 0.5;
      for (var q2 = 0; q2 < 6; q2++) { var a = q2 / 6 * 6.28 + rnd(), d = q2 ? R0 * 0.75 : 0; blobList.push([topX + Math.cos(a) * d, hP + (rnd() - 0.3) * R0 * 0.15, y + Math.sin(a) * d, R0 * 0.75, R0 * 0.28, col]); }
    } else {
      var h = R0 * 1.5; trunkList.push([x, y, 0.0065, h, (rnd() - 0.5) * 0.12, 0]);
      // ramas visibles bajo la copa
      for (var bq = 0; bq < 3; bq++) { var ba = bq * 2.1 + rnd(); trunkList.push([x + Math.cos(ba) * R0 * 0.18, y + Math.sin(ba) * R0 * 0.18, 0.0028, R0 * 0.7, 0.75, ba, h * 0.72]); }
      var pal = kind === 'autumn' ? autumn : greens;
      [[0, 0, 0, 1], [0.55, -0.18, 0.2, 0.68], [-0.5, -0.12, -0.25, 0.7], [0.12, 0.42, -0.1, 0.64], [-0.22, -0.24, 0.5, 0.6], [0.28, 0.12, -0.5, 0.6], [-0.35, 0.3, 0.3, 0.55]].forEach(function (q) {
        blobList.push([x + q[0] * R0, h + R0 * 0.55 + q[1] * R0, y + q[2] * R0, R0 * q[3], R0 * q[3] * 0.9, pal[(rnd() * pal.length) | 0]]);
      });
    }
  });
  var trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ map: T.bark, color: '#bfa58c', roughness: 0.95 }), trunkList.length);
  trunkList.forEach(function (q, k) { dummy.position.set(q[0], q[6] || 0, -q[1]); dummy.rotation.set(0, q[5], q[4]); dummy.scale.set(q[2], q[3], q[2]); dummy.updateMatrix(); trunks.setMatrixAt(k, dummy.matrix); });
  trunks.castShadow = true; trunks.receiveShadow = true; scene.add(trunks);
  var leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: T.leaf, normalMap: T.leafN, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.92 });
  T.leaf.repeat.set(3, 3); T.leafN.repeat.set(3, 3);
  var blobGeos = [foliageGeo(rnd, 2, 1), foliageGeo(rnd, 2, 1.2), foliageGeo(rnd, 2, 0.9)];
  blobGeos.forEach(function (bg, gi) {
    var list = blobList.filter(function (q, k) { return k % 3 === gi; }); if (!list.length) return;
    var im = new THREE.InstancedMesh(bg, leafMat, list.length);
    list.forEach(function (q, k) { dummy.position.set(q[0], q[1], -q[2]); dummy.rotation.set(rnd() * 0.4, rnd() * 6.28, rnd() * 0.4); dummy.scale.set(q[3], q[4], q[3]); dummy.updateMatrix(); im.setMatrixAt(k, dummy.matrix); im.setColorAt(k, cc.set(q[5]).offsetHSL((rnd() - 0.5) * 0.02, 0, (rnd() - 0.5) * 0.05)); });
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
  });
  // arbustos en grupos (algunos con flores) y setos bajos
  var bushes = [];
  for (var b2 = 0; b2 < nT * 6 && bushes.length < nT * 2.2 * EQ.bushes / EQ.trees; b2++) {
    var bp = rndIn(0.06); if (!clear(bp[0], bp[1], 0.27)) continue;
    var nb = 1 + ((rnd() * 4) | 0), flower = rnd() < 0.25 ? ['#e2508a', '#f4f0e8', '#f2c230', '#9b5fd0'][(rnd() * 4) | 0] : null;
    for (var bq2 = 0; bq2 < nb; bq2++) bushes.push([bp[0] + (rnd() - 0.5) * 0.05, bp[1] + (rnd() - 0.5) * 0.05, 0.014 + rnd() * 0.018, flower]);
  }
  var bushGeo = foliageGeo(rnd, 1, 1.1);
  var bm = new THREE.InstancedMesh(bushGeo, leafMat, bushes.length), flowersL = [];
  bushes.forEach(function (b, k) {
    dummy.position.set(b[0], b[2] * 0.65, -b[1]); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.set(b[2], b[2] * 0.8, b[2]); dummy.updateMatrix(); bm.setMatrixAt(k, dummy.matrix);
    bm.setColorAt(k, cc.set(['#4f6e24', '#5c7a28', '#456620', '#6b8a30'][(rnd() * 4) | 0]));
    if (b[3] && EQ.flowers) for (var f = 0; f < 14; f++) { var fa = rnd() * 6.28, fe = rnd() * 1.2; flowersL.push([b[0] + Math.cos(fa) * Math.cos(fe) * b[2] * 0.95, b[2] * 0.65 + Math.sin(fe) * b[2] * 0.78, b[1] + Math.sin(fa) * Math.cos(fe) * b[2] * 0.95, b[3]]); }
  });
  bm.castShadow = true; bm.receiveShadow = true; scene.add(bm);
  // flores silvestres sueltas por el césped
  for (var fl = 0; fl < area * 30 * EQ.flowers; fl++) { var fp = rndIn(0.05); if (!clear(fp[0], fp[1], 0.2)) continue; var fcol = ['#f4f1e6', '#f2d33a', '#d65a8e', '#8e6ad0'][(rnd() * 4) | 0]; for (var fk = 0; fk < 6; fk++) flowersL.push([fp[0] + (rnd() - 0.5) * 0.03, 0.002 + rnd() * 0.003, fp[1] + (rnd() - 0.5) * 0.03, fcol]); }
  if (flowersL.length) {
    var flI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0018, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), flowersL.length);
    flowersL.forEach(function (q, k) { dummy.position.set(q[0], q[1], -q[2]); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.8 + rnd() * 0.6); dummy.updateMatrix(); flI.setMatrixAt(k, dummy.matrix); flI.setColorAt(k, cc.set(q[3])); });
    scene.add(flI);
  }
  // matas de hierba alta (tarjetas cruzadas) repartidas por el césped
  var tuftN = Math.round(Math.min(14000, area * 1400) * EQ.tufts), tufts = [];
  for (var tq = 0; tq < tuftN * 2 && tufts.length < tuftN; tq++) { var tp2 = rndIn(0.03); if (dist(tp2[0], tp2[1]) < TRACK_HALF + 0.16) continue; tufts.push(tp2); }
  if (tufts.length) {
    var tpos = [], tuv = [], tnor = [], tid = [], tv = 0;
    for (var cq = 0; cq < 3; cq++) { var ang = cq * Math.PI / 3, dx2 = Math.cos(ang) * 0.5, dz2 = Math.sin(ang) * 0.5; tpos.push(-dx2, 0, -dz2, dx2, 0, dz2, -dx2, 1, -dz2, dx2, 1, dz2); tuv.push(0, 0, 1, 0, 0, 1, 1, 1); for (var nq = 0; nq < 4; nq++) tnor.push(0, 1, 0); tid.push(tv, tv + 1, tv + 2, tv + 1, tv + 3, tv + 2); tv += 4; }
    var tgeo = new THREE.BufferGeometry(); tgeo.setAttribute('position', new THREE.Float32BufferAttribute(tpos, 3)); tgeo.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2)); tgeo.setAttribute('normal', new THREE.Float32BufferAttribute(tnor, 3)); tgeo.setIndex(tid);
    var tuftI = new THREE.InstancedMesh(tgeo, new THREE.MeshStandardMaterial({ map: T.tuft, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }), tufts.length);
    tufts.forEach(function (p, k) { var s = 0.005 + rnd() * rnd() * 0.012; dummy.position.set(p[0], 0, -p[1]); dummy.rotation.set(0, rnd() * 6.28, 0); dummy.scale.set(s * 1.5, s, s * 1.5); dummy.updateMatrix(); tuftI.setMatrixAt(k, dummy.matrix); var tl = 0.85 + rnd() * 0.25; tuftI.setColorAt(k, cc.setRGB(tl * (0.85 + rnd() * 0.3), tl * 0.92, tl * (0.6 + rnd() * 0.2))); });
    tuftI.receiveShadow = true; scene.add(tuftI); var tuftsOut = tuftI;
  }
  // piedras
  var rocks = [];
  for (var rq = 0; rq < area * 8 * EQ.rocks; rq++) { var rp = rndIn(0.05); if (clear(rp[0], rp[1], 0.26)) rocks.push(rp); }
  if (rocks.length) {
    var rgeo = new THREE.DodecahedronGeometry(1, 1), rpa = rgeo.attributes.position; for (var ri = 0; ri < rpa.count; ri++) { var rf = 1 + Math.sin(rpa.getX(ri) * 5 + rpa.getZ(ri) * 3) * 0.12; rpa.setXYZ(ri, rpa.getX(ri) * rf, rpa.getY(ri) * rf * 0.6, rpa.getZ(ri) * rf); } rgeo.computeVertexNormals();
    var rI = new THREE.InstancedMesh(rgeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, map: T.gravel }), rocks.length);
    rocks.forEach(function (p, k) { var s = 0.004 + rnd() * rnd() * 0.012; dummy.position.set(p[0], s * 0.2, -p[1]); dummy.rotation.set(rnd(), rnd() * 6, rnd() * 0.3); dummy.scale.setScalar(s); dummy.updateMatrix(); rI.setMatrixAt(k, dummy.matrix); rI.setColorAt(k, cc.setRGB(0.75 + rnd() * 0.2, 0.75 + rnd() * 0.18, 0.72 + rnd() * 0.15)); });
    rI.castShadow = false; rI.receiveShadow = true; scene.add(rI);
  }
  // público de pie junto a las rectas
  var people = [], run2 = 0, groupsN = 0;
  for (var i3 = 0; i3 < track.n && groupsN < 10; i3++) {
    var st2 = Math.abs(track.ck[i3]) < 1e-6 && track.cz[i3] < 0.003 && track.cz[i3] > -0.5; run2 = st2 ? run2 + 1 : 0;
    if (run2 !== 70) continue;
    var sd3 = rnd() < 0.5 ? 1 : -1, off3 = sd3 * (TRACK_HALF + 0.27), e3 = edgePoint(track, i3, off3);
    if (!clear(e3[0], e3[1], 0.22) || !inBoard(e3[0], e3[1])) continue;
    groupsN++;
    var nP = 3 + ((rnd() * 5) | 0);
    for (var pq = 0; pq < nP; pq++) { var ep = edgePoint(track, Math.max(0, i3 - 30 + ((rnd() * 60) | 0)), off3 + sd3 * rnd() * 0.05); people.push([ep[0], ep[1]]); }
  }
  var bodyGeo = new THREE.CapsuleGeometry(0.0042, 0.008, 3, 8); bodyGeo.scale(1, 1, 0.7); bodyGeo.translate(0, 0.0175, 0);
  var legGeo = mergeGeos([new THREE.CapsuleGeometry(0.0017, 0.009, 2, 6).translate(0, 0.0065, 0.0022), new THREE.CapsuleGeometry(0.0017, 0.009, 2, 6).translate(0, 0.0065, -0.0022)]);
  var armGeo2 = mergeGeos([new THREE.CapsuleGeometry(0.0013, 0.008, 2, 6).translate(0, 0.0165, 0.0055), new THREE.CapsuleGeometry(0.0013, 0.008, 2, 6).translate(0, 0.0165, -0.0055)]);
  var headGeo2 = new THREE.SphereGeometry(0.0034, 10, 8); headGeo2.translate(0, 0.0285, 0);
  var bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.75 }), people.length);
  var legsI = new THREE.InstancedMesh(legGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), people.length);
  var armsI = new THREE.InstancedMesh(armGeo2, new THREE.MeshStandardMaterial({ roughness: 0.7 }), people.length);
  var heads = new THREE.InstancedMesh(headGeo2, new THREE.MeshStandardMaterial({ roughness: 0.6 }), people.length);
  var shirts = ['#e53935', '#1e88e5', '#fdd835', '#fafafa', '#43a047', '#ff7043', '#8e24aa', '#263238', '#00acc1'], skins = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'], pants = ['#2b3a55', '#3b3b3b', '#5a4632', '#1f2a3a', '#7a7a70'];
  people.forEach(function (p, k) {
    dummy.position.set(p[0], 0, -p[1]); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.setScalar(1.6); dummy.updateMatrix();
    bodies.setMatrixAt(k, dummy.matrix); heads.setMatrixAt(k, dummy.matrix); legsI.setMatrixAt(k, dummy.matrix); armsI.setMatrixAt(k, dummy.matrix);
    var sh = shirts[(rnd() * shirts.length) | 0], sk = skins[(rnd() * skins.length) | 0];
    bodies.setColorAt(k, cc.set(sh)); armsI.setColorAt(k, cc.set(rnd() < 0.5 ? sh : sk)); heads.setColorAt(k, cc.set(sk)); legsI.setColorAt(k, cc.set(pants[(rnd() * pants.length) | 0]));
  });
  if (people.length) { legsI.castShadow = armsI.castShadow = false; scene.add(legsI); scene.add(armsI); }
  if (people.length) { bodies.castShadow = heads.castShadow = true; scene.add(bodies); scene.add(heads); }
  return { lamps: lampsOut, tufts: typeof tuftsOut !== 'undefined' ? tuftsOut : null };
}

// ---------- montaje de la escena ----------
function setup3D(track, W, H, dpr, opts) {
  dispose3D();
  var T = tex3D(), rnd = seeded(track.n * 7 + 13);
  var canvas = document.getElementById('gl3d');
  if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'gl3d'; var cvEl = document.getElementById('cv'); cvEl.parentNode.insertBefore(canvas, cvEl); }
  canvas.style.cssText = 'position:absolute;left:0;display:block;width:' + W + 'px;height:' + H + 'px;top:' + document.getElementById('cv').style.top;
  var Q = gfxQ(), pr = Math.min(dpr, Q.pr);
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: Q.msaa > 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); }
  catch (e) { webglOK.v = false; return null; }
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = Q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; // sombras fijas: se calculan una vez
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
  var smap = Math.min(Q.smap, renderer.capabilities.maxTextureSize); sun.shadow.mapSize.set(smap, smap);
  fitShadow(sun, bb[0] - m, bb[1] - m, bb[2] + m, bb[3] + m);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);
  // tablero de maqueta con canto de madera y césped con relieve
  var bw = bb[2] - bb[0] + 2 * m, bh = bb[3] - bb[1] + 2 * m;
  T.felt.repeat.set(bw / 0.36, bh / 0.36); T.feltN.repeat.copy(T.felt.repeat);
  var grassMat = macroPatch(new THREE.MeshStandardMaterial({ map: T.felt, normalMap: T.feltN, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.97, color: tod === 'night' ? '#cfd8c8' : '#ffffff' }), T.macroGrass, 0.42, 0.85);
  var woodM = new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.7 });
  var board = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.12, bh), [woodM, woodM, grassMat, new THREE.MeshStandardMaterial({ color: '#3a2a18' }), woodM, woodM]);
  board.position.set(cx, -0.06, -cy); board.receiveShadow = true; scene.add(board);
  // moldura de madera barnizada alrededor del tablero
  var trimW = new THREE.MeshPhysicalMaterial({ map: T.wood, roughness: 0.35, clearcoat: 0.6, color: '#c08a5a' });
  [[bw + 0.04, 0.02, cx, -cy + bh / 2 + 0.01], [bw + 0.04, 0.02, cx, -cy - bh / 2 - 0.01]].forEach(function (q) { var tm = new THREE.Mesh(new THREE.BoxGeometry(q[0], 0.03, q[1]), trimW); tm.position.set(q[2], 0.002, q[3]); tm.castShadow = tm.receiveShadow = true; scene.add(tm); });
  [[bh, cx - bw / 2 - 0.01], [bh, cx + bw / 2 + 0.01]].forEach(function (q) { var tm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, q[0]), trimW); tm.position.set(q[1], 0.002, -cy); tm.castShadow = tm.receiveShadow = true; scene.add(tm); });
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: tod === 'night' ? '#141a24' : '#d8c3a0', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(cx, -0.5, -cy); floor.receiveShadow = true; scene.add(floor);
  // escapatorias de grava con borde irregular hacia el césped
  var gravelMat = new THREE.MeshStandardMaterial({ map: T.gravel, normalMap: T.gravelN, normalScale: new THREE.Vector2(1.2, 1.2), alphaMap: T.gravelA, transparent: true, depthWrite: false, roughness: 1 });
  T.gravel.repeat.set(1, 0.9); T.gravelN.repeat.set(1, 0.9);
  var flat = function (i) { return track.cz[i] < 0.004 && !track.bank[i]; };
  [1, -1].forEach(function (sd) {
    var gm2 = mesh3(trackRibbon(track, sd * (TRACK_HALF + (track.dirt ? 0.005 : 0.03)), sd * (TRACK_HALF + (track.dirt ? 0.05 : 0.15)), 3, 0.0008, flat, 0.12), gravelMat, false, true); gm2.renderOrder = 1; scene.add(gm2);
  });
  // pista: canto de plástico, bordes grises, asfalto con árido y juntas entre tramos
  var plastic = new THREE.MeshStandardMaterial({ color: '#8f959e', roughness: 0.55 });
  // v6.10: en las curvas peraltadas la base de plástico de ancho completo quedaba por encima del asfalto inclinado
  // (se veía la curva gris clara). Ahí solo se ponen los dos bordes; el asfalto cubre el centro.
  var noBank = function (i) { return !track.bank[i]; }, isBank = function (i) { var n = track.n; return !!(track.bank[i] || track.bank[(i + 2) % n] || track.bank[(i - 2 + n) % n]); };
  var dirt = !!track.dirt;
  if (!dirt) scene.add(mesh3(trackRibbon(track, TRACK_HALF + 0.035, -TRACK_HALF - 0.035, 2, 0.003, noBank, 1), plastic, true, true));
  if (!dirt) [1, -1].forEach(function (sd) { scene.add(mesh3(trackRibbon(track, sd * (TRACK_HALF + 0.035), sd * (TRACK_HALF - 0.006), 2, 0.003, isBank, 1), plastic, true, true)); });
  if (!dirt) [1, -1].forEach(function (sd) { var wgeo = wallRibbon(track, sd * (TRACK_HALF + 0.035), -0.004, 0.003, 2); var wm = mesh3(wgeo, new THREE.MeshStandardMaterial({ color: '#5b6068', roughness: 0.6, side: THREE.DoubleSide }), true); scene.add(wm); });
  var asphalt = dirt ? new THREE.MeshStandardMaterial({ map: T.dirt, normalMap: T.dirtN, normalScale: new THREE.Vector2(1.1, 1.1), roughness: opts.rain ? 0.45 : 1, color: opts.rain ? '#8a7a6a' : '#ffffff' }) : macroPatch(new THREE.MeshStandardMaterial({ map: T.asphalt, normalMap: T.asphaltN, normalScale: new THREE.Vector2(0.6, 0.6), roughness: opts.rain ? 0.3 : 0.86, metalness: opts.rain ? 0.15 : 0, color: opts.rain ? '#9aa0aa' : '#ffffff' }), T.macroAsph, 0.6, 0.7);
  scene.add(mesh3(trackRibbon(track, dirt ? TRACK_HALF + 0.012 : TRACK_HALF - 0.004, dirt ? -TRACK_HALF - 0.012 : -TRACK_HALF + 0.004, 2, 0.0035, null, 0.5), asphalt, false, true));
  if (dirt) scene.add(mesh3(trackRibbon(track, TRACK_HALF + 0.008, -TRACK_HALF - 0.008, 2, 0.0037, function (i) { return track.feat[i] === 'mud'; }, 0.5), new THREE.MeshStandardMaterial({ color: '#4a3524', roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.85 }), false, true)); // v6.21: barro
  // bridges: pilares
  var pillarM = new THREE.MeshStandardMaterial({ color: '#c9ced5', roughness: 0.7 });
  for (var pq = 0; pq < track.n; pq += 30) {
    if (track.cz[pq] < BRIDGE_H * 0.6) continue;
    var pg = new THREE.BoxGeometry(0.05, track.cz[pq] - 0.01, TRACK_HALF * 1.2); pg.translate(0, (track.cz[pq] - 0.01) / 2, 0);
    var pmh = mesh3(pg, pillarM, true); pmh.position.set(track.cx[pq], 0, -track.cy[pq]); pmh.rotation.y = track.ch[pq]; scene.add(pmh);
  }
  // líneas blancas de borde (pintura algo gastada)
  var white = new THREE.MeshStandardMaterial({ color: '#efeee8', roughness: 0.6 });
  if (!dirt) [1, -1].forEach(function (sd) { scene.add(mesh3(trackRibbon(track, sd * (TRACK_HALF - 0.012), sd * (TRACK_HALF - 0.018), 2, 0.0039, null, 1), white, false, true)); });
  // pianos en las curvas: estrías, pintura saltada, goma y polvo
  var kerbMat = new THREE.MeshStandardMaterial({ map: T.kerb, normalMap: T.kerbN, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.62 });
  var curve = function (i) { return !dirt && Math.abs(track.ck[i]) > 1e-6; };
  [1, -1].forEach(function (sd) {
    var g1 = trackRibbon(track, sd * (TRACK_HALF - 0.004), sd * (TRACK_HALF + 0.034), 2, 0.0043, curve, 0.09);
    scene.add(mesh3(g1, kerbMat, false, true));
    // canto del piano
    scene.add(mesh3(wallRibbon(track, sd * (TRACK_HALF + 0.034), 0.0028, 0.0043, 2, curve), new THREE.MeshStandardMaterial({ color: '#8c2320', roughness: 0.7 }), false, true));
  });
  // goma en la trazada de cada carril
  var rubberMat = new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.75, alphaMap: T.rubber, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  // ranuras: línea del color del carril, raíles de acero gris y ranura negra
  var railMat = new THREE.MeshStandardMaterial({ color: '#b4b9c0', metalness: 1, roughness: 0.28 });
  var slotMat = new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.9 });
  // carriles: goma, raíles y ranuras de todos los carriles fusionados en una malla por material (menos llamadas de dibujo)
  var rubG = [], railG = [], slotG = [];
  track.lanes.forEach(function (L, li) {
    if (li >= track.nMain) return;
    if (dirt) { if (li !== 1) return; railG.push(laneRibbon(track, L, 0.0064, 0.0028, 0.0042), laneRibbon(track, L, -0.0028, -0.0064, 0.0042)); slotG.push(laneRibbon(track, L, 0.0028, -0.0028, 0.0043)); return; } // tramo: un solo carril, sin goma ni color
    rubG.push(laneRibbon(track, L, 0.042, -0.042, 0.0037, 0.4));
    scene.add(mesh3(laneRibbon(track, L, 0.0445, 0.0458, 0.0041), new THREE.MeshStandardMaterial({ color: LANE_COLORS[li], roughness: 0.6 }), false, true));
    railG.push(laneRibbon(track, L, 0.0064, 0.0028, 0.0042), laneRibbon(track, L, -0.0028, -0.0064, 0.0042));
    slotG.push(laneRibbon(track, L, 0.0028, -0.0028, 0.0043));
  });
  if (rubG.length) { var rb = mesh3(mergeGeometriesUV(rubG), rubberMat, false, true); rb.renderOrder = 2; scene.add(rb); }
  if (railG.length) scene.add(mesh3(mergeGeometriesUV(railG), railMat, false, true));
  if (slotG.length) scene.add(mesh3(mergeGeometriesUV(slotG), slotMat, false, false));
  // zona de boxes: franjas amarillas en la pista, líneas de entrada/salida y cartel PIT
  if (opts.pit) {
    var pitC = mkCanvas(256, 256), pg2 = pitC.getContext('2d');
    pg2.strokeStyle = 'rgba(255,196,0,0.85)'; pg2.lineWidth = 22; for (var ps = -256; ps < 512; ps += 64) { pg2.beginPath(); pg2.moveTo(ps, 0); pg2.lineTo(ps + 256, 256); pg2.stroke(); }
    var pitT = new THREE.CanvasTexture(pitC); pitT.wrapS = pitT.wrapT = THREE.RepeatWrapping; pitT.colorSpace = THREE.SRGBColorSpace;
    var inPit = function (i) { return i >= track.pit[0] && i <= track.pit[1]; };
    var pz = mesh3(trackRibbon(track, TRACK_HALF - 0.02, -TRACK_HALF + 0.02, 1, 0.00365, inPit, 0.12), new THREE.MeshStandardMaterial({ map: pitT, transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }), false, true); pz.renderOrder = 3; scene.add(pz);
    [track.pit[0], track.pit[1]].forEach(function (pe) { scene.add(mesh3(trackRibbon(track, TRACK_HALF - 0.01, -TRACK_HALF + 0.01, 1, 0.0039, function (i) { return i >= pe && i <= pe + 1; }, 1), new THREE.MeshStandardMaterial({ color: '#ffc400', roughness: 0.6 }), false, true)); });
    var signC = mkCanvas(256, 128), sgx = signC.getContext('2d'); sgx.fillStyle = '#ffc400'; sgx.fillRect(0, 0, 256, 128); sgx.fillStyle = '#111'; sgx.font = '900 92px sans-serif'; sgx.textAlign = 'center'; sgx.textBaseline = 'middle'; sgx.fillText('PIT', 128, 68);
    var signT = new THREE.CanvasTexture(signC); signT.colorSpace = THREE.SRGBColorSpace;
    var sMat = new THREE.MeshStandardMaterial({ map: signT, roughness: 0.5 }), poleM2 = new THREE.MeshStandardMaterial({ color: '#4a5058', metalness: 0.6, roughness: 0.4 });
    [1, -1].forEach(function (sd) {
      var pidx = track.pit[0], ep = edgePoint(track, pidx, sd * (TRACK_HALF + 0.07)), sg = new THREE.Group();
      var board = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.04, 0.08), [poleM2, poleM2, poleM2, poleM2, sMat, sMat]); board.position.y = 0.075; board.rotation.y = Math.PI / 2; board.castShadow = true; sg.add(board);
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.06, 6), poleM2); pole.position.y = 0.03; pole.castShadow = false; sg.add(pole);
      sg.position.set(ep[0], track.cz[pidx] || 0, -ep[1]); sg.rotation.y = track.ch[pidx]; scene.add(sg);
    });
  }
  // meta a cuadros y marcas de salida de cada carril
  var chk = mesh3(trackRibbon(track, TRACK_HALF - 0.004, -TRACK_HALF + 0.004, 4, 0.0045, function (i) { return i < 4; }, 0.04), new THREE.MeshStandardMaterial({ map: T.checker, roughness: 0.6 }), false, true);
  scene.add(chk);
  if (track.finIdx) { var fi = track.finIdx; scene.add(mesh3(trackRibbon(track, TRACK_HALF - 0.004, -TRACK_HALF + 0.004, 4, 0.0046, function (i) { return i >= fi && i < fi + 4; }, 0.04), new THREE.MeshStandardMaterial({ map: T.checker, roughness: 0.6 }), false, true)); } // v6.14: meta
  if (!track.dirt) track.offs.forEach(function (off, li) { // v6.20: en el tramo no hay parrilla de 4 carriles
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
  if (tod === 'night' && env.tufts) env.tufts.visible = false; // de noche las matas solo serían manchas oscuras
  // farolas encendidas de noche
  var lampPL = [];
  if (tod === 'night' || opts.dyn) env.lamps.slice(0, 6).forEach(function (l) { var pl = new THREE.PointLight('#ffe6b0', tod === 'night' ? 0.6 : 0, 1.6, 2); pl.position.set(l.position.x, 0.27, l.position.z); scene.add(pl); lampPL.push(pl); });
  // cámara: teleobjetivo, alta e inclinada (aspecto de maqueta)
  var camera = new THREE.PerspectiveCamera(24, W / H, 0.03, 60);
  var longX = (bb[2] - bb[0]) > (bb[3] - bb[1]);
  // la recta larga del tablero en vertical de la pantalla del móvil
  var az = longX ? Math.PI * 0.5 + 0.35 : 0.35;
  // en carrera la cámara mira en el sentido de la recta de salida (los coches suben por la pantalla), algo en diagonal
  var h0 = track.ch[0], azRace = Math.atan2(-Math.cos(h0), Math.sin(h0)) + 0.45;
  // posprocesado: tilt-shift + tono ACES + viñeta + calidez
  var rtType = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
  var rt = new THREE.WebGLRenderTarget(Math.round(W * pr), Math.round(H * pr), { type: rtType, samples: renderer.capabilities.isWebGL2 ? Q.msaa : 0 });
  // desenfoque tilt-shift barato: dos pasadas gaussianas de 9 muestras a media resolución, luego se mezcla con la imagen nítida
  var hw = Math.max(2, Math.round(W * pr / 2)), hh = Math.max(2, Math.round(H * pr / 2));
  var rtA = new THREE.WebGLRenderTarget(hw, hh, { type: rtType }), rtB = new THREE.WebGLRenderTarget(hw, hh, { type: rtType });
  var blurFrag = 'uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * 0.2270; c += (texture2D(tDiffuse, vUv + dir * 1.3846).rgb + texture2D(tDiffuse, vUv - dir * 1.3846).rgb) * 0.3162; c += (texture2D(tDiffuse, vUv + dir * 3.2308).rgb + texture2D(tDiffuse, vUv - dir * 3.2308).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }';
  var vtx = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  var blurH = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: rt.texture }, dir: { value: new THREE.Vector2(1 / hw, 0) } }, vertexShader: vtx, fragmentShader: blurFrag, depthTest: false, depthWrite: false });
  var blurV = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: rtA.texture }, dir: { value: new THREE.Vector2(0, 1 / hh) } }, vertexShader: vtx, fragmentShader: blurFrag, depthTest: false, depthWrite: false });
  var post = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: rt.texture }, tBlur: { value: rtB.texture }, res: { value: new THREE.Vector2(W * pr, H * pr) }, focus: { value: 0.45 }, band: { value: 0.3 }, amount: { value: 2.2 * pr }, exposure: { value: tod === 'night' ? 1.35 : 1.3 }, warm: { value: tod === 'dusk' ? 0.1 : tod === 'night' ? -0.06 : 0.05 } },
    vertexShader: vtx,
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform sampler2D tBlur; uniform vec2 res; uniform float focus; uniform float band; uniform float amount; uniform float exposure; uniform float warm; varying vec2 vUv;',
      'vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }',
      'void main(){',
      '  float d = abs(vUv.y - focus); float m = smoothstep(band, band + 0.45, d) * clamp(amount / 2.0, 0.0, 1.0);',
      '  vec3 col = texture2D(tDiffuse, vUv).rgb;',
      '  if (m > 0.01) col = mix(col, texture2D(tBlur, vUv).rgb, m);',
      '  col = aces(col * exposure);',
      '  col = pow(col, vec3(1.0/2.2));\n  float lum = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(lum), col, 1.15);',
      '  col.r += warm * 0.6 * (1.0 - col.r); col.b -= warm * 0.5 * col.b;',
      '  vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.55;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'].join('\n'),
    depthTest: false, depthWrite: false
  });
  var postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  postScene.add(quad);
  G3 = { renderer: renderer, scene: scene, camera: camera, rt: rt, rtA: rtA, rtB: rtB, blurH: blurH, blurV: blurV, quad: quad, post: post, postScene: postScene, postCam: postCam, cars: {}, ghost: null, lights: lightsM,
    tufts: env.tufts, tuftsOn: !!(env.tufts && env.tufts.visible), hemi: hemi, asph: asphalt, lampPL: lampPL, az: az, azRace: azRace, center: new THREE.Vector3(cx, 0, -cy), span: span, W: W, H: H, tgt: null, tod: tod, canvas: canvas, sun: sun, envRT: envRT, pm: pm };
  // v6.4: chispas, humo y marcas de goma; charcos si llueve
  try { G3.fx = fxInit(scene); if (opts.rain) G3.puddles = fxPuddles(scene, track); } catch (e) { console.warn('fx', e); }
  return G3;
}
function dispose3D() {
  if (!G3) return;
  try {
    G3.scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (mt) { mt.dispose(); }); });
    G3.rt.dispose(); G3.rtA.dispose(); G3.rtB.dispose(); G3.envRT.dispose(); G3.pm.dispose(); G3.renderer.dispose();
  } catch (e) { }
  if (G3.canvas) G3.canvas.style.display = 'none';
  G3 = null;
}
function car3D(r) {
  var key = r === 'ghost' ? 'ghost' : r.ent != null ? 'e' + r.ent : 'p';
  var o = G3.cars[key];
  if (!o) {
    o = r === 'ghost' ? carModel(CARS[R.ghost.car]) : carModel(r.car, { custom: r.custom, helmet: r.isPlayer && S.pilot ? S.pilot.helmet : null, up: r.up });
    if (r !== 'ghost') fxPrepCar(o);
    if (r === 'ghost') o.traverse(function (q) { if (q.material) { q.material = Array.isArray(q.material) ? q.material.map(function (mm) { mm = mm.clone(); mm.transparent = true; mm.opacity = 0.35; return mm; }) : q.material.clone(); if (!Array.isArray(q.material)) { q.material.transparent = true; q.material.opacity = 0.35; } q.castShadow = false; } });
    G3.scene.add(o); G3.cars[key] = o;
  }
  return o;
}
// crea todos los coches y compila los shaders antes de la salida: así aparecen ya en la parrilla
function preload3D(racers, ghost) {
  if (!G3) return;
  racers.forEach(function (r) { var o = car3D(r); o.visible = false; sunShadow(o, true); });
  if (ghost) car3D('ghost').visible = false;
  // precompila todos los materiales (escena, desenfoque y composición) para que no haya tirones al aparecer algo
  try {
    var r = G3.renderer; r.compile(G3.scene, G3.camera);
    [G3.blurH, G3.blurV, G3.post].forEach(function (m) { G3.quad.material = m; r.compile(G3.postScene, G3.postCam); });
  } catch (e) { }
}
// cámara: sigue al coche con la orientación fija de la maqueta; TV más lejos y con retardo; Pan ve todo el tablero
var _cT = new THREE.Vector3(), _cL = new THREE.Vector3(), _cO = new THREE.Vector3(), _cP = new THREE.Vector3(), _pV = new THREE.Vector3();
function camera3D(dt, followPose) {
  var c = G3.camera, mode = S.cam, el, dist, tgt = _cT;
  if (mode === 'pano') { el = 1.0; dist = G3.span / (2 * Math.tan(c.fov * Math.PI / 360)) * 1.05; tgt.copy(G3.center); }
  else {
    el = mode === 'tv' ? 0.82 : 0.95; dist = mode === 'tv' ? 3.9 : 2.75;
    var A0 = G3.azRace, fr = followPose.r, vf = fr && fr.v ? Math.min(1, fr.v / Math.max(0.5, fr.st ? fr.st.vmax * 0.75 : 1)) : 0;
    // mirada adelantada: hacia arriba de la pantalla cabe mucha pista, hacia los lados poca (pantalla vertical)
    var dx = Math.cos(followPose.yaw), dz = -Math.sin(followPose.yaw), upx = -Math.sin(A0), upz = -Math.cos(A0), rx = Math.cos(A0), rz = -Math.sin(A0);
    var cu = dx * upx + dz * upz, cr = dx * rx + dz * rz, sc = dist / 3.9 * vf;
    var laW = _cL.set(upx * cu * 0.62 * sc + rx * cr * 0.2 * sc, 0, upz * cu * 0.62 * sc + rz * cr * 0.2 * sc);
    if (!G3.la) G3.la = laW.clone();
    G3.la.lerp(laW, Math.min(1, (dt || 0.016) * 1.6));
    tgt.set(followPose.x, followPose.z || 0, -followPose.y).add(G3.la);
  }
  if (!G3.tgt) G3.tgt = tgt.clone();
  // el coche se sigue casi pegado (sin el retraso que antes lo dejaba por delante del centro); lo suave es la mirada adelantada
  var k = mode === 'pano' ? 1 : Math.min(1, dt * 12);
  G3.tgt.lerp(tgt, k);
  var A = mode === 'pano' ? G3.az : G3.azRace;
  var off = _cO.set(Math.sin(A) * Math.cos(el), Math.sin(el), Math.cos(A) * Math.cos(el)).multiplyScalar(dist);
  c.position.copy(G3.tgt).add(off); c.lookAt(G3.tgt);
  if (G3.shakeA > 0.01 && mode !== 'pano') { var sa = G3.shakeA * dist * 0.012; c.position.x += (Math.random() - 0.5) * sa; c.position.y += (Math.random() - 0.5) * sa; c.position.z += (Math.random() - 0.5) * sa; G3.shakeA *= Math.max(0, 1 - (dt || 0.016) * 5); }
  G3.scene.fog.near = dist * 1.15; G3.scene.fog.far = dist * 4 + G3.span;
  // el foco del tilt-shift sigue la altura en pantalla del coche
  if (mode === 'pano') G3.post.uniforms.amount.value = 0;
  else { var p = _cP.copy(tgt).project(c); G3.post.uniforms.focus.value = Math.max(0.2, Math.min(0.8, p.y * 0.5 + 0.5)); G3.post.uniforms.amount.value = S.tilt === false || !gfxQ().tilt ? 0 : 2.2 * G3.renderer.getPixelRatio(); }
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
    sunShadow(o, ps.lift);
    if (G3.fx) fxCar(o, ps, dt);
    if (ud.wheels && dt) ud.wheels.forEach(function (w) { w.rotation.z -= sp * dt / ud.wr; });
  });
  if (poses.ghost) { var gp = poses.ghost, go = car3D('ghost'); go.visible = true; go.position.set(gp.x, (gp.z || 0) + 0.0045, -gp.y); go.rotation.set(0, gp.yaw, 0); seen.ghost = 1; }
  for (var k in G3.cars) if (!seen[k]) { G3.cars[k].visible = false; if (G3.cars[k].userData.sun) G3.cars[k].userData.sun.visible = false; }
  // semáforo de salida
  var on = R.phase === 'lights' ? Math.min(5, Math.floor(R.lightT / 0.7)) : 0;
  G3.lights.forEach(function (m, i) { m.emissiveIntensity = i < on ? 3 : 0; });
  if (G3.fx) fxFrame(dt);
  // las chispas de golpes y salidas (las del 2D) salen en 3D
  if (R.sparks && !R.sparks._3d) { R.sparks._3d = true; R.sparks.add = function (x, y, n) { var L0 = R.track, z = 0; fxBurst(x, (z || 0) + 0.006, -y, n); }; }
  camera3D(dt, followPose);
  adaptQuality(dt);
  renderPost3D(G3.scene, G3.camera);
}
// proyección de un punto del mundo a píxeles del lienzo 2D superpuesto
function project3D(x, y, z) {
  var v = _pV.set(x, z, -y).project(G3.camera);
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
      g.fillStyle = '#fff'; g.font = '900 9px "Saira Condensed",system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(myTag(), p[0], p[1] - 10);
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
    G3.rt.setSize(Math.round(G3.W * pr), Math.round(G3.H * pr)); G3.post.uniforms.res.value.set(G3.W * pr, G3.H * pr); resizeBlur(Math.round(G3.W * pr / 2), Math.round(G3.H * pr / 2));
  } else if (G3.tufts && G3.tufts.visible) { G3.tufts.visible = false;
  } else if (r.shadowMap.type !== THREE.PCFShadowMap) { r.shadowMap.type = THREE.PCFShadowMap; G3.sun.shadow.mapSize.set(1024, 1024); if (G3.sun.shadow.map) { G3.sun.shadow.map.dispose(); G3.sun.shadow.map = null; } r.shadowMap.needsUpdate = true; }
}

function resizeBlur(w, h) { if (!G3 || !G3.rtA) return; G3.rtA.setSize(w, h); G3.rtB.setSize(w, h); G3.blurH.uniforms.dir.value.set(1 / w, 0); G3.blurV.uniforms.dir.value.set(0, 1 / h); }
// sombra del sol de un coche: mancha suave alargada hacia el lado contrario al sol (el mapa de sombras es fijo)
var _sunD = new THREE.Vector3();
function sunShadow(o, lifted) {
  var ud = o.userData;
  if (!ud.sun) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactShadowTex(), transparent: true, depthWrite: false, opacity: 0.5, color: '#000000' }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 1; G3.scene.add(m); ud.sun = m;
  }
  var s = ud.sun, sun = G3.sun;
  _sunD.copy(sun.target.position).sub(sun.position); var hz = Math.hypot(_sunD.x, _sunD.z) || 1, tanE = Math.max(0.25, -_sunD.y / hz);
  var len = (ud.H || 0.04) / tanE, dx = _sunD.x / hz, dz = _sunD.z / hz;
  s.visible = o.visible && !lifted && sun.intensity > 0.5;
  s.position.set(o.position.x + dx * len * 0.5, o.position.y - 0.0041, o.position.z + dz * len * 0.5);
  s.rotation.z = Math.atan2(-dz, dx); s.scale.set(len + (ud.L || 0.2) * 0.55, (ud.W || 0.08) * 0.9, 1);
  s.material.opacity = 0.5 * Math.min(1, sun.intensity / 2.5);
}

// encuadra la cámara de sombras justo sobre el tablero visto desde el sol (sin desperdiciar resolución)
var _fsM = new THREE.Matrix4(), _fsV = new THREE.Vector3();
function fitShadow(sun, x0, y0, x1, y1) {
  var sc = sun.shadow.camera; sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  sc.position.copy(sun.position); sc.lookAt(sun.target.position); sc.updateMatrixWorld(); _fsM.copy(sc.matrixWorld).invert();
  var l = 1e9, r = -1e9, b = 1e9, t = -1e9, n = 1e9, f = -1e9;
  for (var i = 0; i < 8; i++) {
    _fsV.set(i & 1 ? x1 : x0, i & 4 ? 0.45 : -0.05, -(i & 2 ? y1 : y0)).applyMatrix4(_fsM);
    l = Math.min(l, _fsV.x); r = Math.max(r, _fsV.x); b = Math.min(b, _fsV.y); t = Math.max(t, _fsV.y); n = Math.min(n, -_fsV.z); f = Math.max(f, -_fsV.z);
  }
  sc.left = l; sc.right = r; sc.bottom = b; sc.top = t; sc.near = Math.max(0.01, n - 0.1); sc.far = f + 0.1; sc.updateProjectionMatrix();
  sun.userData.fit = [x0, y0, x1, y1];
}
