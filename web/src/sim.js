// ===== SIMULACIÓN: construcción de circuitos, física slot, IA =====
var SIM_DS = 0.01;
var STRAIGHT = 1.32, CORNER = 0.86; // contraste recta/curva
var OFF_TIME = 2.4; // tiempo hasta que el comisario devuelve el coche
var SPEED = 0.66; // escala global de velocidad (vueltas 6-20 s) // paso de muestreo de la línea central (m)
var TRACK_HALF_STD = 0.236, TRACK_HALF = 0.236; // TRACK_HALF se ajusta a la pista que se dibuja
var DIG_HALF = 0.115, DIG_OFFS = [0.052, -0.052]; // pista digital: 2 carriles más juntos // medio ancho del asfalto

function solveSegs(segs) {
  var out = segs.filter(function (s) { return !(s[0] === 'T' && s[1] === 0); }).map(function (s) { return s.slice(); });
  var h = 0, x = 0, y = 0, vars = [];
  out.forEach(function (s) {
    if (s[0] === 'S') {
      if (s[1] === null) vars.push({ seg: s, dx: Math.cos(h), dy: Math.sin(h) });
      else { x += s[1] * Math.cos(h); y += s[1] * Math.sin(h); }
    } else {
      var a = s[1] * Math.PI / 180, R = s[2], sg = a > 0 ? 1 : -1;
      // centro de giro a la izquierda (sg=1) o derecha
      var cx = x - Math.sin(h) * R * sg, cy = y + Math.cos(h) * R * sg;
      var h2 = h + a;
      x = cx + Math.sin(h2) * R * sg; y = cy - Math.cos(h2) * R * sg;
      h = h2;
    }
  });
  if (vars.length === 1) {
    vars[0].seg[1] = -(x * vars[0].dx + y * vars[0].dy);
  } else if (vars.length === 2) {
    var d = vars[0].dx * vars[1].dy - vars[0].dy * vars[1].dx;
    var a1 = (-x * vars[1].dy + y * vars[1].dx) / d;
    var b1 = (-vars[0].dx * y + vars[0].dy * x) / d;
    vars[0].seg[1] = a1; vars[1].seg[1] = b1;
  }
  out.forEach(function (sg) { if (sg[0] === 'S' && (sg[1] < 0.02 || sg[1] > 30)) throw new Error('Tramo inválido ' + sg[1]); });
  return { segs: out, endHeading: h };
}

var MERGES = false; // v6.20: sin estrechamientos donde los carriles se cruzan unos sobre otros
var CROSSINGS = false; // v5.0: sin cruces de carril (resultaban confusos)
var BRIDGE_H = 0.1;    // altura del puente (m), con rampas largas y suaves
var Z_SPLIT = 0.035;   // por encima de esta altura se dibuja en la capa superior
function smooth01(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }

function buildTrack(def) {
  var solved = solveSegs(def.segs);
  var cx = [], cy = [], ch = [], ck = [], cz = [], gm = [], tg = [], bank = [], mw = [], feat = [];
  var x = 0, y = 0, h = 0, humps = [], changers = [], cnum = [], curveNo = 0, linkAt = null;
  var dig = !!def.digital, HALF = dig ? DIG_HALF : TRACK_HALF_STD, OFFS = dig ? DIG_OFFS : LANE_OFFS;
  if (def.stage) { HALF = 0.05; OFFS = [0, 0, 0, 0]; } // v6.20: tramo de rally: un solo carril, una sola guía, camino estrecho
  solved.segs.forEach(function (s) {
    var len, k, o;
    if (s[0] === 'S') { len = s[1]; k = 0; o = s[2] || {}; } else { len = Math.abs(s[1]) * Math.PI / 180 * s[2]; k = (s[1] > 0 ? 1 : -1) / s[2]; o = s[3] || {}; }
    var n = Math.max(1, Math.round(len / SIM_DS)), st = len / n;
    var i0 = cx.length; if (s[0] === 'T') curveNo++;
    if (def.dirt) o = Object.assign({ dirt: true }, o);
    for (var i = 0; i < n; i++) {
      var u = (i + 0.5) / n;
      cx.push(x); cy.push(y); ch.push(h); ck.push(k); cnum.push(s[0] === 'T' ? curveNo : 0);
      var z = 0, g = 1, w = 1, f = '';
      if (o.bridge && o.wide) { z = BRIDGE_H * (u < 0.2 ? smooth01(smooth01(u / 0.2)) : u > 0.8 ? smooth01(smooth01((1 - u) / 0.2)) : 1); f = 'bridge'; }
      else if (o.bridge) { z = BRIDGE_H * (u < 0.42 ? smooth01(smooth01(u / 0.42)) : u > 0.58 ? smooth01(smooth01((1 - u) / 0.42)) : 1); f = 'bridge'; }
      if (o.hump) { z = 0.04 * Math.pow(Math.sin(Math.PI * u), 2); f = 'hump'; }
      if (o.under) z = -2.5; // v6.15: tramo oculto bajo el tablero (vuelta de la recta de dragster)
      if (o.slip) { g = 0.6; f = 'slip'; }
      if (o.skid) { g = 0.74; f = 'skid'; }
      if (o.bank) { g = 1.2; f = 'bank'; }
      if (o.mud) { g = 0.74; f = 'mud'; }
      if (o.merge && MERGES) { w = u < 0.38 ? 1 - smooth01(u / 0.38) : u > 0.62 ? smooth01((u - 0.62) / 0.38) : 0; f = 'merge'; }
      // v6.10: las curvas cerradas agarran más (R1 ×1,9; R2 ×1,3; R3 y R4 igual): antes el límite en una horquilla
      // estaba en el 20-29 % de la punta y un 35-40 % de gatillo era imposible de trazar
      if (k) g *= tightGrip(Math.abs(k));
      if (o.dirt) g *= 0.8; // v6.14: tierra
      cz.push(z); gm.push(g); tg.push(k ? tightGrip(Math.abs(k)) : 1); bank.push(o.bank ? 1 : 0); mw.push(w); feat.push(f);
      if (k === 0) { x += st * Math.cos(h); y += st * Math.sin(h); }
      else {
        var h2 = h + st * k;
        x += (Math.sin(h2) - Math.sin(h)) / k; y += -(Math.cos(h2) - Math.cos(h)) / k; h = h2;
      }
    }
    if (o.link && linkAt == null) linkAt = i0; // v6.14: el enlace del tramo empieza aquí (meta)
    if (o.hump) humps.push({ i: i0 + (n >> 1), len: len, vj: 1.55 * Math.sqrt(len) });
    if (o.changer && dig) { changers.push([i0 + Math.round(n * 0.18), i0 + Math.round(n * 0.82)]); for (var fq = i0; fq < i0 + n; fq++) feat[fq] = 'changer'; }
  });
  var N = cx.length;
  // zonas de embudo (side swipe): un solo coche a la vez
  var merges = [], inM = false;
  for (var q = 0; q < N; q++) {
    if (mw[q] < 0.3 && !inM) { merges.push([q, q]); inM = true; }
    else if (mw[q] < 0.3) merges[merges.length - 1][1] = q;
    else inM = false;
  }
  function makePath(offAt, off0) {
    var L = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), h: new Float32Array(N), k: new Float32Array(N), s: new Float64Array(N + 1), lat: new Float32Array(N), off: off0 };
    var i;
    for (i = 0; i < N; i++) {
      var off = offAt(i), nx = -Math.sin(ch[i]), ny = Math.cos(ch[i]);
      L.lat[i] = off;
      L.x[i] = cx[i] + nx * off; L.y[i] = cy[i] + ny * off;
      // peralte: el lado exterior de la curva va más alto
      var side = ck[i] > 0 ? -1 : 1;
      L.z[i] = cz[i] + bank[i] * Math.max(0, side * off + HALF) * 0.18;
    }
    var acc = 0;
    for (i = 0; i < N; i++) {
      var j = (i + 1) % N, jm = (i - 1 + N) % N;
      var d = Math.hypot(L.x[j] - L.x[i], L.y[j] - L.y[i]);
      L.h[i] = Math.atan2(L.y[j] - L.y[jm], L.x[j] - L.x[jm]);
      L.s[i] = acc; acc += d;
    }
    for (i = 0; i < N; i++) {
      var a = (i + 1) % N, b = (i - 1 + N) % N;
      var dh = L.h[a] - L.h[b]; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
      var dd = Math.hypot(L.x[a] - L.x[b], L.y[a] - L.y[b]) || 1e-6;
      L.k[i] = Math.abs(dh) < 1e-7 ? 0 : dh / dd;
    }
    // suavizado ligero de la curvatura (quita ruido numérico)
    var k2 = new Float32Array(N);
    for (i = 0; i < N; i++) k2[i] = (L.k[(i - 2 + N) % N] + 2 * L.k[(i - 1 + N) % N] + 3 * L.k[i] + 2 * L.k[(i + 1) % N] + L.k[(i + 2) % N]) / 9;
    for (i = 0; i < N; i++) L.k[i] = Math.abs(ck[i]) < 1e-9 && mw[i] === 1 && Math.abs(L.lat[(i + 1) % N] - L.lat[(i - 1 + N) % N]) < 1e-6 ? 0 : k2[i];
    L.s[N] = acc; L.len = acc; L.n = N; L.gm = gm; L.tg = tg;
    return L;
  }
  // cruces: en pistas de 4 carriles, dos veces por vuelta cada carril pasa al lado contrario (0↔3, 1↔2),
  // así exteriores e interiores recorren lo mismo
  var cross = CROSSINGS && !dig && OFFS.length === 4 && !merges.length ? findCrossings(ck, cz, feat, N) : null, inCross = new Uint8Array(N);
  if (cross) for (var qi = 0; qi < N; qi++) { var da = Math.min(Math.abs(qi - cross[0]), N - Math.abs(qi - cross[0])), db = Math.min(Math.abs(qi - cross[1]), N - Math.abs(qi - cross[1])); if (da < cross[2] + 6 || db < cross[2] + 6) inCross[qi] = 1; }
  var lanes = OFFS.map(function (off0, li) {
    var mir = OFFS[OFFS.length - 1 - li];
    return makePath(function (i) { var w = cross ? (function () { var a = cross[0], b = cross[1], hw = cross[2]; var dA = ((i - a) % N + N) % N, lenAB = ((b - a) % N + N) % N; if (dA < lenAB) { var up = dA < hw ? smooth01((dA + hw) / (2 * hw)) : 1, dB = lenAB - dA; var dn = dB < hw ? smooth01((dB + hw) / (2 * hw)) : 1; return Math.min(up, dn); } var dBa = ((a - i) % N + N) % N, dAfterB = ((i - b) % N + N) % N; var t1 = dBa < hw ? 1 - smooth01((dBa + hw) / (2 * hw)) : 0, t2 = dAfterB < hw ? 1 - smooth01((dAfterB + hw) / (2 * hw)) : 0; return Math.max(t1, t2); })() : 0;
      return (off0 + (mir - off0) * w) * mw[i]; }, off0);
  });
  if (cross) lanes.forEach(function (L) { for (var qk = 0; qk < N; qk++) if (inCross[qk]) L.k[qk] = 0; }); // el cruce no carga lateralmente: la guía lo lleva
  var paths = OFFS.map(function (o, li) { return { main: li }; });
  // cambios de carril (digital): un trayecto que cruza de un carril al otro por cada cambiador y sentido
  changers.forEach(function (c, ci) {
    [[0, 1], [1, 0]].forEach(function (ab) {
      var oa = OFFS[ab[0]], ob = OFFS[ab[1]];
      lanes.push(makePath(function (i) { return i < c[0] ? oa : i > c[1] ? ob : oa + (ob - oa) * smooth01((i - c[0]) / (c[1] - c[0])); }, oa));
      paths.push({ from: ab[0], to: ab[1], c: ci });
    });
  });
  var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  for (var i = 0; i < N; i++) { minx = Math.min(minx, cx[i]); maxx = Math.max(maxx, cx[i]); miny = Math.min(miny, cy[i]); maxy = Math.max(maxy, cy[i]); }
  humps.forEach(function (hp) { lanes.forEach(function (L) { if (!L.humpCap) L.humpCap = new Float32Array(N); for (var q2 = hp.i - 3; q2 <= hp.i + 3; q2++) L.humpCap[(q2 + N) % N] = hp.vj; }); });
  var hasUpper = cz.some(function (v) { return v > Z_SPLIT; });
  // v6.14: tramos de rally (meta antes de cerrar el recorrido) y rectas de dragster (meta al final de la recta)
  var finIdx = def.stage ? (linkAt != null ? linkAt : Math.round(N * (def.fin || 0.9))) : def.drag ? Math.max(10, Math.round(def.dist / SIM_DS) - 2) : 0;
  return { stage: !!def.stage, drag: !!def.drag, dirt: !!def.dirt, finIdx: finIdx, cnum: cnum, def: def, digital: dig, half: HALF, offs: OFFS, nMain: OFFS.length, changers: changers, cross: cross, inCross: inCross, paths: paths, pit: [22, 22 + Math.round(0.42 / SIM_DS)], name: def.name, cx: cx, cy: cy, ch: ch, ck: ck, cz: cz, gm: gm, tg: tg, bank: bank, mw: mw, feat: feat, merges: merges, humps: humps, hasUpper: hasUpper,
    n: N, len: N * SIM_DS, lanes: lanes, bbox: [minx, miny, maxx, maxy], closeErr: Math.hypot(x - cx[0], y - cy[0]), endH: h };
}

// Posición en un carril a partir de la distancia s (con índice de pista cacheado)
function laneSample(L, s, hint) {
  s = ((s % L.len) + L.len) % L.len;
  var i = hint || 0;
  if (i >= L.n || L.s[i] > s) i = 0;
  while (i < L.n - 1 && L.s[i + 1] <= s) i++;
  var f = (s - L.s[i]) / (L.s[i + 1] - L.s[i]);
  var j = (i + 1) % L.n;
  var dh = L.h[j] - L.h[i]; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
  return { i: i, x: L.x[i] + (L.x[j] - L.x[i]) * f, y: L.y[i] + (L.y[j] - L.y[i]) * f, z: L.z[i] + (L.z[j] - L.z[i]) * f, h: L.h[i] + dh * f, k: L.k[i] };
}

// Estadísticas físicas de un coche con sus mejoras
function carStats(car, up, setup, wear, opt) {
  up = up || {}; setup = setup || {}; wear = wear || {}; opt = opt || {};
  var u = function (k) { return up[k] || 0; };
  var C = CLASSES[car.cls], pm = powerMul(car, up);
  // v6.19: limitador del campeonato (CV/t): por mucho que mejores el motor, no pasa del límite
  if (opt.pwCap) { var pwE = car.cv * pm.v * pm.v * pm.a / car.kg * 1000; if (pwE > opt.pwCap) { var fc = Math.pow(opt.pwCap / pwE, 1 / 3); pm = { v: pm.v * fc, a: pm.a * fc, b: pm.b }; } }
  var pw = car.cv / car.kg * 1000;
  var lp = Math.log(pw / 70);
  var wf = Math.pow(1000 / car.kg, 0.12);
  var sm = setup.mag || 0, sg = setup.gear || 0, ty = setup.tyre || 'M';
  var tyG = tyreDegF(ty, 0);
  var tw = wear.tyre || 0, bw = wear.braid || 0, dw = wear.dmg || 0, nm = !!opt.noMag;
  // agarre = mecánico (neumáticos/chasis) + magnético (imán)
  var base = CORNER * SPEED * SPEED * C.grip * Math.pow(1000 / car.kg, 0.07) * tyG * (1 - 0.14 * tw) * (1 - 0.07 * dw);
  var f = C.spd || 1; // ritmo de la clase: escala velocidades (f), ritmos (f) y aceleraciones laterales (f²)
  base *= f * f;
  var mech = base * 0.55 * (1 + 0.055 * u('tyr') + 0.022 * u('cha')) * (nm ? 1 + 0.03 * u('tyr') : 1);
  var magn = base * 0.45 * (1 + 0.12 * u('mag')) * (1 + 0.09 * sm);
  // v6.17: cuanto más potente, más difícil: menos agarre relativo, se cruza antes y aguanta menos cruzado
  var hpw = Math.max(0, lp - 1.3), hpG = 1 / (1 + 0.08 * hpw);
  mech *= hpG; magn *= hpG;
  // v6.15: alerones (−2 bajo … +2 alto). Delantero: entra mejor en curva pero la cola se va antes.
  // Trasero: más apoyo atrás, derrapa menos y aguanta más cruzado. Los dos restan punta.
  var wF = setup.wf || 0, wR = setup.wr || 0, wingG = 1 + 0.022 * wF + 0.016 * wR;
  mech *= wingG; magn *= wingG;
  return {
    vmax: f * (C.pw || 1) * SPEED * STRAIGHT * (1.55 + 0.52 * lp) * pm.v * (1 - 0.009 * (wF + wR)) * (nm ? 1.02 : (1 - 0.015 * sm)) * (1 + 0.03 * sg) * (1 - 0.05 * dw),
    kAcc: f * (C.pw || 1) * 1.25 * (1.0 + 0.42 * lp) * wf * (1 + 0.075 * u('tra') + 0.02 * u('tyr') + 0.035 * u('cha')) * pm.a * (1 - 0.06 * sg) * (1 - 0.15 * bw) * (1 - 0.08 * dw) * (nm ? 0.93 : 1),
    kBrake: f * 1.45 * C.brake * wf * (1 + 0.06 * u('cha')) * pm.b * (nm ? 0.82 : (1 + 0.03 * sm)),
    grip: nm ? mech : mech + magn,
    noMag: nm,
    driftGain: (nm ? 2.5 : 3.5) * (C.nerv || 1) * (1 + 0.07 * wF - 0.09 * wR) * (1 + 0.25 * hpw),               // cuánto se cruza por cada 1 % de exceso
    slideMax: ((nm ? 1.15 : 0.9) + 0.08 * u('gui')) / Math.sqrt(C.nerv || 1) * (1 + 0.04 * wR - 0.02 * wF) / (1 + 0.12 * hpw),  // ángulo máximo (rad) antes de salirse
    recover: 1 + 0.12 * u('gui'),
    tightK: Math.max(0.1, Math.min(1, 1.6 - 0.55 * lp)),
    // v6.18: en vez de saltar la guía, los potentes se frenan menos al derrapar: la cola sigue abriéndose y acaban fuera por exceso de ángulo
    scrubK: 1 / (1 + 0.9 * hpw), driftCap: 1.7 * (1 + 0.35 * hpw),
    braid: bw,
    tyreBase: tw,
    pace: f
  };
}

// Barras de 0..100 para la UI
function statBars(st) {
  var b = {
    // las barras comparan el coche quitando el ritmo de su clase, como antes de la 4.5
    vel: Math.max(6, Math.min(100, (st.vmax / SPEED / (st.pace || 1) - 1.15) / 2.3 * 100)),
    acc: Math.max(6, Math.min(100, (st.kAcc / (st.pace || 1) - 0.8) / 2.6 * 100)),
    agr: Math.max(6, Math.min(100, (st.grip / SPEED / SPEED / Math.pow(st.pace || 1, 2) - 2.8) / 6.4 * 100))
  };
  for (var k in b) b[k] = Math.sqrt(b[k] / 100) * 100;
  return b;
}

function upgradeTotal(up) { var t = 0; for (var k in up) if (typeof up[k] === 'number') t += up[k]; return t; }
// lo que aporta el motor: uno real montado (up.motor) o el de serie preparado por niveles (up.mot)
function powerMul(car, up) {
  up = up || {};
  var m = up.motor && motorById(up.motor);
  if (m) return motorMul(car.cls, m);
  var L = up.mot || 0; return { v: 1 + 0.045 * L, a: 1 + 0.03 * L, b: 1 };
}
// caballos equivalentes: la punta pesa al cuadrado y el empuje una vez (P ~ F·v)
function cvEff(car, up) { var m = powerMul(car, up); return Math.round(car.cv * m.v * m.v * m.a); }
// el chasis ligero quita peso de verdad
function kgEff(car, up) { return Math.round(car.kg * (1 - 0.025 * ((up && up.cha) || 0))); }
function motorOf(car, up) { up = up || {}; return (up.motor && motorById(up.motor)) || motorStock(car.cls); }

// Reparto de mejoras para un rival (fracción del potencial)
function rivalUpgrades(car, frac) {
  var pts = Math.round(car.pot * frac), up = {};
  var order = ['mag', 'mot', 'tra', 'tyr', 'cha', 'gui'];
  UPGRADES.forEach(function (g) { up[g.id] = 0; });
  var i = 0;
  while (pts > 0) { var k = order[i % 6]; if (up[k] < UPG_MAX) { up[k]++; pts--; } i++; if (i > 200) break; }
  return up;
}

// v6.17: la ayuda de las curvas cerradas es para coches lentos; a los potentes casi no les llega
function gmFor(g, t, st) { var kk = st && st.tightK != null ? st.tightK : 1; return t === 1 ? g : g / t * (1 + (t - 1) * kk); }
function tightGrip(k) { return 1 + 0.9 * Math.max(0, Math.min(1, (k - 1.6) / (1 / 0.3 - 1.6))); }

// Perfil de velocidad de la IA para un carril
function aiProfile(L, st, skill) {
  var n = L.n, p = new Float32Array(n);
  var lim = st.grip * skill * skill;
  for (var i = 0; i < n; i++) {
    var k = Math.abs(L.k[i]);
    p[i] = k > 1e-6 ? Math.min(st.vmax, Math.sqrt(lim * (L.gm ? gmFor(L.gm[i], L.tg ? L.tg[i] : 1, st) : 1) / k)) : st.vmax;
    if (L.humpCap && L.humpCap[i]) p[i] = Math.min(p[i], L.humpCap[i] * (0.95 + skill * 0.12));
  }
  // pasada hacia atrás: frenada con freno motor (dv/ds = -kBrake)
  for (var pass = 0; pass < 2; pass++) {
    for (var j = n - 1; j >= 0; j--) {
      var nx = (j + 1) % n;
      var ds = L.s[j + 1] - L.s[j];
      var v = p[nx] + st.kBrake * 0.92 * ds;
      if (v < p[j]) p[j] = v;
    }
  }
  return p;
}

function makeRacer(opts) {
  return {
    name: opts.name, car: opts.car, up: opts.up, st: paceQ(carStats(opts.car, opts.up, opts.setup, opts.wear, { noMag: opts.noMag, pwCap: opts.pwCap }), opts.q), slideW: 0,
    fuelOn: !!opts.tank, tank: opts.tank || 0, fuel: opts.fuel != null ? opts.fuel : (opts.tank || 0), stops: 0, pitting: false, pitPlan: false, raceLaps: opts.raceLaps || 0, mistakeMul: opts.mistakeMul || 1, cut: 0, lane: opts.lane, isPlayer: !!opts.isPlayer,
    skill: opts.skill || 1, profile: null, s: 0, idx: 0, v: 0, throttle: 0, slide: 0, slideDir: 1,
    lap: 0, lapStart: 0, lastLap: 0, bestLap: 0, finished: false, finishTime: 0,
    off: null, offs: 0, mistake: 0, mistakeT: 0, totalProg: 0,
    // en carrera: desgaste de neumático extra (sube con el derrape) y daños por golpes (0..1)
    wearAdd: 0, dmg: 0, hits: 0, repairable: !!opts.repairable,
    tyreF: (TYRE_C[(opts.setup && opts.setup.tyre) || 'M'] || TYRE_C.M).w, compound: (opts.setup && opts.setup.tyre) || 'M', tyreLaps: 0, tyreM: 1, tyreUse: 0, tyreLife: 1, groove: !!(opts.setup && opts.setup.groove)
  };
}

// Agarre en este momento: neumático gastado en carrera y daños lo bajan
// v6.10: el desgaste pesa más (hasta −22 %) y la pista mojada depende del neumático montado (wxGrip, weather.js)
function racerGrip(r) { return r.st.grip * (typeof R !== 'undefined' && R && R.track && R.track.dirt ? (tyreFamily(r.car.cls) === 'rally' ? 1.06 : 0.86) : 1) * (r.tyreM || 1) * (r.compound !== 'I' && r.compound !== 'W' && grooveOn(r) ? 0.97 : 1) * (1 - 0.22 * Math.min(1, r.wearAdd)) * (1 - 0.12 * r.dmg) * (typeof R !== 'undefined' && R && R.oil ? eventGrip(r) : 1) * (r.wxTyres && typeof R !== 'undefined' && R && R.wx ? wxGrip(r) : 1); }
// v6.5: compuestos de neumático. g = agarre con el neumático nuevo; d = pérdida por vuelta; desde la vuelta c cae k más por vuelta.
// Con estos números el blando gana en carreras cortas (≤6 vueltas), el medio en las medias (7-14) y el duro en las largas (15+).
var TYRE_C = {
  // v6.10: degradación un 40 % mayor para que se note según avanza la carrera
  // v6.13: «life» = vueltas hasta quedar al ~10 % de vida (blando 5, medio 8, duro 12)
  B: { g: 1.03, life: 5, w: 1.7, n: 'Blando' },
  M: { g: 1.0, life: 8, w: 1, n: 'Medio' },
  D: { g: 0.981, life: 12, w: 0.55, n: 'Duro' },
  Q: { g: 1.06, life: 2.2, w: 2.5, n: 'Clasificación' }
};
// vida útil (1 nuevo … 0 destrozado) tras «laps» vueltas de uso. Con surcos dura un 10 % más.
function tyreLife(c, laps, groove) { var t = TYRE_C[c] || TYRE_C.M; return Math.max(0, 1 - 0.9 * laps / (t.life * (groove ? 1.1 : 1))); }
// agarre relativo según la vida: baja poco a poco y cae en picado por debajo del 15 %
function tyreGripOfLife(lf) { return Math.max(0.66, 1 - 0.15 * (1 - lf) - (lf < 0.15 ? (0.15 - lf) * 1.1 : 0)); }
function tyreDegF(c, laps) { var t = TYRE_C[c] || TYRE_C.M; return t.g * tyreGripOfLife(tyreLife(c, laps)); }
// v6.13: familia de neumáticos de cada coche y regla del campeonato
function tyreFamily(cls) { return cls === 'RAL' || cls === 'RAID' ? 'rally' : 'circuito'; }
// los rallies siempre llevan surcos; el campeonato puede exigir surcos (clásicos) o slicks (fórmulas y prototipos)
function grooveOn(r) {
  if (r.car && tyreFamily(r.car.cls) === 'rally') return true;
  var rule = typeof R !== 'undefined' && R && R.tyreRule;
  return rule === 'surcos' ? true : rule === 'slick' ? false : !!r.groove;
}
function champTyreRule(c) {
  if (!c || (typeof champDisc === 'function' && champDisc(c) !== 'circuito')) return '';
  if (c.tyreRule !== undefined) return c.tyreRule;
  var k = c.cls || (c.model != null && CARS[c.model] ? CARS[c.model].cls : '');
  if (k === 'F' || k === 'PRO') return 'slick';
  if (k === 'CLA') return 'surcos';
  var h = 0; String(c.id || c.name || '').split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) % 997; });
  return (k === 'TUR' || k === 'CAM' || k === 'KART') && h % 3 === 0 ? 'surcos' : '';
}
function tyreRuleText(rule) { return rule === 'surcos' ? 'Reglamento: neumáticos con surcos obligatorios' : rule === 'slick' ? 'Reglamento: solo slicks (sin surcos)' : ''; }
function highPerf(cls) { return cls === 'GT' || cls === 'PRO' || cls === 'F'; }
// la IA elige compuesto según la distancia (con algo de variedad)
function aiTyre(mode, laps, cls, rnd) {
  var x = (rnd || Math.random)();
  if (mode === 'quali') return highPerf(cls) ? 'Q' : 'B';
  // v6.13: según la vida de cada compuesto (blando 5 vueltas, medio 8, duro 12)
  if (!laps || laps > 40) return x < 0.7 ? 'D' : 'M';
  if (laps <= 5) return x < 0.8 ? 'B' : 'M';
  if (laps <= 8) return x < 0.75 ? 'M' : x < 0.85 ? 'B' : 'D';
  if (laps <= 12) return x < 0.7 ? 'D' : 'M';
  return 'D';
}
// Un golpe: suma daños (0..1). Devuelve el daño añadido.
function addDamage(r, amt) { var d = Math.min(1 - r.dmg, Math.max(0, amt)); r.dmg += d; if (d > 0.02) r.hits++; return d; }

// Un paso de física
function stepRacer(r, track, dt, t, rnd) {
  var L = track.lanes[r.lane];
  if (r.off) {
    var o = r.off; o.t += dt;
    var sp = Math.max(0, o.v - 5 * o.t);
    o.x += Math.cos(o.dir) * sp * dt; o.y += Math.sin(o.dir) * sp * dt;
    o.rot += o.spin * dt; o.spin *= Math.pow(0.2, dt);
    o.z = Math.max(0, 0.06 * Math.sin(Math.min(Math.PI, o.t * 5)) * Math.max(0, 1 - o.t)) + (o.baseZ || 0) * Math.max(0, 1 - o.t * 2.5);
    if (o.t > (r.offTime || OFF_TIME)) { r.off = null; r.v = 0; r.slide = 0; r.slideW = 0; }
    return null;
  }
  var st = r.st;
  var thr = r.throttle;
  if ((!r.isPlayer || r.aiDrive) && r.profile) {
    var pi = r.idx, n = L.n;
    var tgt = Math.min(r.profile[pi], r.profile[(pi + 6) % n]) * Math.sqrt(racerGrip(r) / st.grip); // con neumático gastado o daños, va más despacio
    // la IA apura en las curvas: cuanto más rápido el coche y más nivel, más entra cruzada; si se pasa, se sale
    if (r.risk == null) r.risk = Math.max(0.02, Math.min(0.17, 0.03 + (r.skill - 0.88) * 1.1 + Math.max(0, st.vmax / SPEED - 2.2) * 0.035));
    var kAhead = Math.abs(L.k[(pi + 30) % n]);
    if (kAhead > 0.6 && !r.inCorner) { r.inCorner = true; r.push = 1 + r.risk * (0.35 + rnd() * 1.0); }
    else if (kAhead < 0.3 && Math.abs(L.k[pi]) < 0.3) { r.inCorner = false; r.push = 1; }
    tgt *= (r.push > 1 ? r.push : 1) * (1 - r.risk * 0.3); // apura en curva, algo más conservador en el resto: mismo ritmo medio
    // si la cola se va demasiado, decide una vez: casi siempre levanta el pie; a veces insiste y se sale
    var big = Math.abs(r.slide) > st.slideMax * (track.dirt ? 0.45 : 0.22), thrOver = false;
    if (big && r.rescue == null) { r.rescue = rnd() < 0.8 + r.skill * 0.16; if (!r.rescue) r.slideW += (r.slide > 0 ? 1 : -1) * 2.6; }
    if (!big && Math.abs(r.slide) < st.slideMax * 0.1) r.rescue = null;
    if (big && r.rescue) { tgt *= 0.8; r.push = 1; }
    else if (big && r.rescue === false) { tgt *= 1.4; thrOver = true; }
    // errores ocasionales de la IA
    if (r.mistakeT > 0) { r.mistakeT -= dt; tgt *= r.mistake; }
    else if (rnd() < dt * (1 - r.skill) * 0.9 * (r.mistakeMul || 1) * (r.pressure ? 1.8 : 1) && Math.abs(L.k[(pi + 40) % n]) > 0.1) { r.mistake = 1.04 + rnd() * 0.09; r.mistakeT = 0.6; }
    // estrategia de boxes
    if ((r.fuelOn || r.repairable || r.pitPlan) && !r.finished) {
      var left = r.raceLaps - r.lap - r.s / L.len;
      if (!r.pitPlan && r.fuelOn && r.fuel < left * 1.02 && r.fuel < 1.4 && left > 0.3) r.pitPlan = true;
      if (!r.pitPlan && r.repairable && (r.dmg > 0.3 || r.wearAdd > 0.45 || (r.tyreLife != null && r.tyreLife < 0.15)) && left > 2.5) r.pitPlan = true;
      if (r.pitPlan) {
        var pc = track.pit[0] + 6, d = ((pc - pi + n) % n) * SIM_DS;
        if (pi >= track.pit[0] && pi <= track.pit[1]) tgt = 0;
        else tgt = Math.min(tgt, Math.max(0.12, st.kBrake * 0.8 * d));
        if (r.pitting && (!r.fuelOn || r.fuel >= Math.min(r.tank, left * 1.05 + 0.3)) && r.dmg < 0.02 && r.wearAdd < 0.06 && !(r.repairable && (r.tyreUse || 0) > 0.05) && !(r.tyreWant && r.tyreWant !== r.tyreType) && !r.swapWant) { r.pitPlan = false; r.tyreWant = null; }
      }
    }
    if (r.followCap != null) tgt = Math.min(tgt, r.followCap);
    if (r.holdAt != null) { var dh2 = ((r.holdAt - pi + n) % n) * SIM_DS; tgt = Math.min(tgt, Math.max(0, st.kBrake * 0.75 * (dh2 - 0.05))); }
    if (thrOver) thr = 1; // se ha empeñado en no levantar: gas a fondo con la cola fuera
    else if (r.v > tgt + 0.015) thr = 0;
    else if (r.v < tgt - 0.08) thr = 1;
    else thr = tgt / st.vmax;
    if (r.pitting && r.pitPlan) thr = 0;
    if (track.drag && r.launch && r.v < st.vmax * 0.42) thr = Math.min(thr, r.launch); // dragster: la IA dosifica la salida para no patinar
    if (r.react && typeof R !== 'undefined' && R && R.t < r.react) thr = 0; // salida pro: la IA tarda en reaccionar al verde
    r.throttle = thr;
  }
  // combustible: sin gasolina el coche se arrastra
  if (r.fuelOn && !r.finished && r.fuel <= 0) { thr = Math.min(thr, 0.3); r.empty = true; } else r.empty = false;
  // trencillas gastadas: cortes de corriente
  if (st.braid > 0.35) {
    if (r.cut > 0) { r.cut -= dt; thr = 0; }
    else if (rnd() < dt * (st.braid - 0.3) * 4) { r.cut = 0.06 + rnd() * 0.1; r.cutEv = true; }
  }
  var dmgP = 1 - 0.09 * r.dmg; // motor y transmisión tocados
  // v6.15: con poco agarre las ruedas no transmiten: acelera menos y no llega a la misma punta
  var trc = Math.max(0.3, Math.min(1, racerGrip(r) / st.grip));
  var target = thr * st.vmax * dmgP * (0.84 + 0.16 * trc) * (track.dirt ? 0.88 : 1); // en tierra, algo menos de punta
  var massF = r.fuelOn ? 1 + Math.max(0, r.fuel) * 0.018 : 1; // el depósito lleno pesa
  if (r.airT > 0) { r.airT -= dt; thr = 0; target = r.v; } // en el aire: las ruedas no empujan
  var a = r.airT > 0 ? -0.05 : target > r.v ? st.kAcc * dmgP / massF * (target - r.v) * Math.pow(trc, 1.6) : st.kBrake * (r.brakeMul || 1) / Math.sqrt(massF) * (target - r.v) - 0.15; // v6.10: freno del mando
  // pendientes del puente: cuesta arriba frena, cuesta abajo empuja
  var i1 = (r.idx + 1) % L.n; a -= 2.4 * (L.z[i1] - L.z[r.idx]) / SIM_DS;
  if (target > r.v && r.v < 0.25) a = Math.max(a, st.kAcc * 0.6 * thr); // arranque
  if (track.drag && a > 0) a *= dragLaunch(r, thr); // v6.14: patina si aprietas a fondo parado
  r.v = Math.max(0, r.v + a * dt);
  var ds = r.v * dt;
  r.s += ds;
  if (r.fuelOn && !r.finished) r.fuel = Math.max(0, r.fuel - ds / L.len * (0.5 + 0.65 * thr) * (r.fuelF || 1));
  var lapped = false;
  if (r.s >= L.len) { r.s -= L.len; r.idx = 0; lapped = true; }
  var smp = laneSample(L, r.s, r.idx); r.idx = smp.i;
  // fuerza lateral vs agarre
  if (track.feat[smp.i] === 'mud') r.v *= 1 - 0.45 * dt; // el barro frena
  var lat = r.v * r.v * Math.abs(smp.k);
  var ratio = r.airT > 0 ? 0 : lat / (racerGrip(r) * gmFor(track.gm[smp.i], track.tg ? track.tg[smp.i] : 1, r.st));
  // badén / salto: si llegas rápido, el coche vuela y al caer puede cruzarse
  if (track.humps.length && !r.airT) for (var hj = 0; hj < track.humps.length; hj++) {
    var hp = track.humps[hj];
    if (smp.i >= hp.i && smp.i < hp.i + 3) {
      var vj = hp.vj;
      if (r.v > vj) { r.airT = Math.min(0.3, (r.v - vj) * 0.4); r.airMax = r.airT; r.landKick = (r.v - vj) * (rnd() < 0.5 ? -1 : 1) * (2 + rnd() * 4); }
    }
  }
  if (r.airT !== undefined && r.airT <= 0 && r.landKick) { r.slideDir = rnd() < 0.5 ? 1 : -1; r.slideW += r.landKick; r.landKick = 0; r.airT = 0; }
  var ev = null;
  // DERRAPE: ángulo de la cola (r.slide, con signo respecto a slideDir) como muelle-amortiguador.
  // Con exceso de velocidad tira hacia un ángulo objetivo; sin exceso vuelve suave, con un leve contravolante.
  // pequeño margen: hasta un 5,5 % por encima del límite el coche aún no abre la cola (v6.8: antes 4 %)
  // v6.8.3: zona de trazada limpia. Entre el límite y un 12 % de exceso de carga (≈6 % de velocidad) el coche no abre la cola: solo
  // arrastra (pierde algo de velocidad y gasta goma). Por encima, el ángulo crece de forma progresiva (cuadrática
  // al principio): un poco de exceso = un derrape leve; solo yendo muy fuerte se cruza de verdad y se sale.
  var over = ratio - 1, ex = ratio - (track.dirt ? 1.0 : 1.12), kd = smp.k > 0 ? 1 : smp.k < 0 ? -1 : r.slideDir;
  if (over > 0 && ex <= 0) { r.v *= 1 - over * 0.9 * dt; r.wearAdd += ds / L.len * 0.012 * r.tyreF * over * 6; }
  if (ex > 0 && Math.abs(r.slide) < 0.02 && Math.abs(r.slideW) < 0.3) r.slideDir = kd;
  var kS, kD, tA;
  if (ex > 0) { tA = (kd === r.slideDir ? 1 : -1) * Math.min(track.dirt ? 2.6 : (st.driftCap || 1.7), st.driftGain * 0.85 * (track.dirt ? 1.5 : 1) * ex * ex / (ex + 0.1)); kS = 15; kD = 6.2; }
  else { tA = 0; kS = 15 * st.recover * (1 + Math.max(0, -ex) * 0.5); kD = 2 * 0.72 * Math.sqrt(kS); }
  r.slideW += (kS * (tA - r.slide) - kD * r.slideW) * dt;
  r.slide += r.slideW * dt;
  var abs = Math.abs(r.slide);
  // neumático: se gasta al rodar y mucho más cuanto más derrapas (y si va tocado, roza)
  r.wearAdd += ds / L.len * 0.012 * r.tyreF * (0.8 + 11 * Math.min(0.45, abs) + 0.6 * r.dmg); // v6.10: a más derrape, más desgaste
  // v6.13: vida del neumático por distancia recorrida (los derrapes la gastan un poco más)
  r.tyreUse = (r.tyreUse || 0) + ds / L.len * (r.tyreDegK == null ? 1 : r.tyreDegK) * (1 + Math.min(0.3, abs));
  r.tyreLife = tyreLife(r.compound, r.tyreUse, grooveOn(r)); r.tyreM = tyreGripOfLife(r.tyreLife);
  if (abs > 0.015) r.v *= 1 - Math.min(0.5, (0.08 + abs * 0.75 + Math.max(0, ex) * 0.45) * (st.scrubK || 1) * dt);
  var ev = null;
  if (abs > st.slideMax * (r.tapAid ? 1.15 : 1) * (track.dirt ? 2.3 : 1)) { // en tierra se aguanta mucho más cruzado // con el pulsador, un 15 % más de margen antes de salirse
    // demasiado cruzado: ¡fuera! Cuanto más rápido, más se rompe
    r.offs++; if (typeof R !== 'undefined' && R && R.track && R.track.cnum) (r.offLog || (r.offLog = [])).push(curveAt(R.track, r.idx));
    addDamage(r, 0.035 + 0.07 * Math.min(1, r.v / st.vmax));
    var sd = r.slide > 0 ? r.slideDir : -r.slideDir;
    var yaw0 = smp.h + r.slide * r.slideDir;
    r.off = { t: 0, x: smp.x, y: smp.y, dir: smp.h - sd * 0.25, v: r.v * 0.95, rot: yaw0, spin: sd * (5 + r.v * 5), z: 0, baseZ: smp.z || 0 };
    r.v = 0; r.slide = 0; r.slideW = 0; r.pitting = false;
    ev = 'off';
  } else if (abs > 0.03) ev = 'slide';
  if (ex <= 0 && abs < 0.004 && Math.abs(r.slideW) < 0.03) { r.slide = 0; r.slideW = 0; }
  // boxes: parado dentro del box se reposta y, en carreras largas, se repara y se cambian neumáticos
  var inBox = !r.finished && r.idx >= track.pit[0] && r.idx <= track.pit[1] && r.v < 0.04;
  var needFuel = r.fuelOn && r.fuel < r.tank, needFix = r.repairable && (r.dmg > 0.01 || r.wearAdd > 0.05 || (r.tyreUse || 0) > 0.05);
  var needTyre = !!(r.tyreWant && r.tyreWant !== r.tyreType), needSwap = !!r.swapWant;
  if (inBox && (needFuel || needFix || needTyre || needSwap)) {
    if (!r.pitting) { r.pitting = true; r.stops++; ev = 'pit'; }
    var pf = r.pitF || 1; // mecánicos: boxes más rápidos
    if (r.fuelOn) r.fuel = Math.min(r.tank, r.fuel + 2.2 * pf * dt);
    if (r.repairable) { r.dmg = Math.max(0, r.dmg - 0.22 * pf * dt); r.wearAdd = Math.max(0, r.wearAdd - 0.35 * pf * dt); if ((r.tyreUse || 0) > 0.05) { r.tyreFixT = (r.tyreFixT || 0) + dt * pf; if (r.tyreFixT > 1.4) { r.tyreUse = 0; r.tyreFixT = 0; } } }
    if (needTyre) { r.tyreT = (r.tyreT || 0) + dt * pf; if (r.tyreT > 1.4) { if (r.wxTyres) wxSwapTyre(r, r.tyreWant); r.tyreType = r.tyreWant; r.tyreWant = null; r.tyreT = 0; r.wearAdd = 0; r.tyreLaps = 0; r.tyreUse = 0; r.tyreM = 1; } }
    if (needSwap) { r.swapT = (r.swapT || 0) + dt; if (r.swapT > 2.2) { r.swapWant = false; r.swapT = 0; r.swapDone = true; } }
  } else if (r.v > 0.1) r.pitting = false;
  if (lapped) ev = ev || 'lap';
  r._lapped = lapped;
  return ev;
}

// Saca un coche del carril (choque en un embudo)
function knockOff(r, track) {
  if (r.off) return;
  var L = track.lanes[r.lane], smp = laneSample(L, r.s, r.idx), sd = r.slideDir || 1;
  r.offs++;
  addDamage(r, 0.06 + 0.06 * Math.min(1, r.v / r.st.vmax));
  r.off = { t: 0, x: smp.x, y: smp.y, dir: smp.h - sd * 0.6, v: Math.max(0.3, r.v * 0.8), rot: smp.h, spin: sd * (7 + r.v * 4), z: 0, baseZ: smp.z || 0 };
  r.v = 0; r.slide = 0; r.slideW = 0; r.pitting = false;
}

// Progreso total normalizado (vueltas + fracción)
function racerProgress(r, track) { return r.lap + r.s / track.lanes[r.lane].len; }

// Simulación rápida de vueltas (clasificación de la IA, elección de carril)
// v6.19: la IA de un campeonato puede ir «más fina» (q > 1): más punta, aceleración, frenada y paso por curva
function paceQ(st, q) { if (!q || q === 1) return st; st.vmax *= q; st.kAcc *= q; st.kBrake *= q; st.grip *= q * q; return st; }
function simLapTime(car, up, track, lane, skill, laps, rnd, setup, noMag, extra) {
  extra = extra || {};
  var r = makeRacer({ car: car, up: up, lane: lane, skill: skill, setup: setup, noMag: noMag, q: extra.q, pwCap: extra.pwCap });
  r.profile = aiProfile(track.lanes[lane], r.st, skill);
  var dt = 1 / 120, t = 0, last = 0, best = 0, n = 0;
  while (n < (laps || 2) && t < 120) { stepRacer(r, track, dt, t, rnd); t += dt; if (extra.fin && r.idx >= extra.fin) return t; if (r._lapped) { var lt = t - last; last = t; n++; if (!best || lt < best) best = lt; } }
  return best || 99;
}

if (typeof module !== 'undefined') module.exports = { buildTrack: buildTrack };

// Speed trap: al final de la recta más larga de cada carril, donde el coche va más rápido
function trapIdx(L) {
  if (L.trapI != null) return L.trapI;
  var n = L.n, best = 0, bestStart = 0, run = 0, start = 0;
  for (var j = 0; j < n * 2; j++) {
    var i = j % n;
    if (Math.abs(L.k[i]) < 0.03) { if (run === 0) start = j; run++; if (run > best && run <= n) { best = run; bestStart = start; } }
    else run = 0;
  }
  L.trapI = (bestStart + Math.floor(best * 0.85)) % n;
  return L.trapI;
}
// km/h que se muestran: velocidad a escala 1:32 corregida por clase para que las cifras se parezcan a las reales
function kmhOf(v, cls) { return Math.round(v * 3.6 * 32 * ((cls && CLASSES[cls] && CLASSES[cls].kmh) || 1)); }

// Dónde poner los dos cruces de carril: en rectas, y repartiendo el giro total a partes iguales
function findCrossings(ck, cz, feat, N) {
  var hw = Math.round(0.2 / SIM_DS); // medio cruce: 20 cm a cada lado del centro (como una pieza de cruce)
  var cands = [], run = 0;
  for (var j = 0; j < N * 2; j++) {
    var i = j % N, ok = Math.abs(ck[i]) < 1e-9 && cz[i] < 0.003 && !feat[i];
    run = ok ? run + 1 : 0;
    if (run >= 2 * hw + 6 && j >= N) cands.push((i - hw - 3 + N) % N);
  }
  // giro acumulado
  var phi = new Float64Array(N + 1); for (var q = 0; q < N; q++) phi[q + 1] = phi[q] + ck[q] * SIM_DS;
  var total = phi[N], best = null, bestE = 1e9;
  var avoidStart = function (c) { return c < hw + 70 || c > N - hw - 60; }; // lejos de boxes, meta y parrilla // ni en la meta ni en la parrilla
  cands = cands.filter(function (c, k) { return !avoidStart(c) && c % 3 === 0; });
  for (var a = 0; a < cands.length; a++) for (var b = 0; b < cands.length; b++) {
    var A = cands[a], B = cands[b]; if (A >= B || B - A < 3 * hw) continue;
    if (N - (B - A) < 3 * hw) continue;
    var e = Math.abs((phi[B] - phi[A]) - total / 2);
    if (e < bestE) { bestE = e; best = [A, B, hw]; }
  }
  return best && bestE < 1.2 ? best : null;
}
