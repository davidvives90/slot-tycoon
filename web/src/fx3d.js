// ===== v6.4: sensaciones en 3D =====
// chispas de la trencilla, humo y marcas de goma al derrapar, daños en la carrocería,
// temblor de cámara en los golpes, charcos con lluvia, podio final y vitrina del garaje

// ---------- partículas (un solo Points por sistema: una llamada de dibujo) ----------
var _fxM = new THREE.Matrix4(), _fxQ = new THREE.Quaternion(), _fxP = new THREE.Vector3(), _fxS = new THREE.Vector3(), _fxUp = new THREE.Vector3(0, 1, 0);
function fxMat(additive) {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 500 } },
    vertexShader: 'attribute float aSize; attribute float aAlpha; attribute vec3 aCol; varying float vA; varying vec3 vC; uniform float uScale;' +
      'void main(){ vA = aAlpha; vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aAlpha > 0.0 ? max(1.5, aSize * uScale / -mv.z) : 0.0; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; varying vec3 vC; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); if (d > 0.5) discard;' +
      (additive ? ' float a = vA * smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC * a, a); }'
        : ' float e = 1.0 - d * 2.0; float a = vA * e * e; gl_FragColor = vec4(vC, a); }'),
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
  });
}
function fxSys(n, additive) {
  var g = new THREE.BufferGeometry(), o = { n: n, next: 0, add: additive };
  o.pos = new Float32Array(n * 3); o.col = new Float32Array(n * 3); o.size = new Float32Array(n); o.alpha = new Float32Array(n);
  o.vel = new Float32Array(n * 3); o.life = new Float32Array(n); o.max = new Float32Array(n); o.s0 = new Float32Array(n); o.s1 = new Float32Array(n); o.a0 = new Float32Array(n); o.c0 = new Float32Array(n * 3);
  [['position', o.pos, 3], ['aCol', o.col, 3], ['aSize', o.size, 1], ['aAlpha', o.alpha, 1]].forEach(function (a) { g.setAttribute(a[0], new THREE.BufferAttribute(a[1], a[2]).setUsage(THREE.DynamicDrawUsage)); });
  o.geo = g; o.pts = new THREE.Points(g, fxMat(additive)); o.pts.frustumCulled = false; o.pts.renderOrder = additive ? 7 : 6;
  return o;
}
function fxEmit(o, x, y, z, vx, vy, vz, life, s0, s1, a0, r, g, b) {
  var i = o.next; o.next = (i + 1) % o.n;
  o.pos[i * 3] = x; o.pos[i * 3 + 1] = y; o.pos[i * 3 + 2] = z; o.vel[i * 3] = vx; o.vel[i * 3 + 1] = vy; o.vel[i * 3 + 2] = vz;
  o.life[i] = o.max[i] = life; o.s0[i] = s0; o.s1[i] = s1; o.a0[i] = a0; o.c0[i * 3] = r; o.c0[i * 3 + 1] = g; o.c0[i * 3 + 2] = b;
  o.live = true;
}
function fxStep(o, dt, grav, drag) {
  if (!o.live) return;
  var any = false;
  for (var i = 0; i < o.n; i++) {
    if (o.life[i] <= 0) { if (o.alpha[i]) { o.alpha[i] = 0; any = true; } continue; }
    any = true; o.life[i] -= dt;
    var t = 1 - Math.max(0, o.life[i]) / o.max[i], k = 1 - Math.min(1, drag * dt);
    o.vel[i * 3] *= k; o.vel[i * 3 + 2] *= k; o.vel[i * 3 + 1] = o.vel[i * 3 + 1] * k - grav * dt;
    o.pos[i * 3] += o.vel[i * 3] * dt; o.pos[i * 3 + 1] += o.vel[i * 3 + 1] * dt; o.pos[i * 3 + 2] += o.vel[i * 3 + 2] * dt;
    o.size[i] = o.s0[i] + (o.s1[i] - o.s0[i]) * t;
    if (o.add) { // chispas: blanco amarillento que se enfría a naranja
      var hot = 1 - t; o.alpha[i] = o.a0[i] * hot;
      o.col[i * 3] = o.c0[i * 3]; o.col[i * 3 + 1] = o.c0[i * 3 + 1] * (0.35 + 0.65 * hot); o.col[i * 3 + 2] = o.c0[i * 3 + 2] * hot * hot;
    } else { // humo: aparece rápido y se desvanece despacio
      o.alpha[i] = o.a0[i] * Math.min(1, t * 6) * (1 - t);
      o.col[i * 3] = o.c0[i * 3]; o.col[i * 3 + 1] = o.c0[i * 3 + 1]; o.col[i * 3 + 2] = o.c0[i * 3 + 2];
    }
  }
  if (any) { var at = o.geo.attributes; at.position.needsUpdate = at.aCol.needsUpdate = at.aSize.needsUpdate = at.aAlpha.needsUpdate = true; }
  else o.live = false;
}

// ---------- marcas de goma: una malla instanciada en anillo ----------
function fxSkidInit(n) {
  var geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  var m = new THREE.MeshBasicMaterial({ color: '#070707', transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  var im = new THREE.InstancedMesh(geo, m, n); im.count = 0; im.frustumCulled = false; im.renderOrder = 3;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { im: im, n: n, next: 0, dirty: false };
}
function fxSkid(K, x1, z1, x2, z2, y, w) {
  var dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  if (len < 0.0015 || len > 0.08) return;
  _fxP.set((x1 + x2) / 2, y, (z1 + z2) / 2); _fxQ.setFromAxisAngle(_fxUp, Math.atan2(-dz, dx)); _fxS.set(len + 0.001, 1, w);
  K.im.setMatrixAt(K.next, _fxM.compose(_fxP, _fxQ, _fxS));
  K.next = (K.next + 1) % K.n; if (K.im.count < K.n) K.im.count++;
  K.dirty = true;
}

// ---------- montaje por sesión ----------
function fxInit(scene) {
  var Q = gfxQ(), k = Q.id === 'low' ? 0.5 : Q.id === 'med' ? 0.75 : 1;
  var F = { sparks: fxSys(Math.round(320 * k), true), smoke: fxSys(Math.round(380 * k), false), skid: fxSkidInit(Math.round(1600 * k)), k: k, shake: 0, lum: G3 && G3.tod === 'night' ? 0.32 : G3 && G3.tod === 'dusk' ? 0.7 : 1 };
  scene.add(F.sparks.pts); scene.add(F.smoke.pts); scene.add(F.skid.im);
  return F;
}
// chispas sueltas (golpes, salidas de pista): en mundo 3D
function fxBurst(x, y, z, n) {
  var F = G3 && G3.fx; if (!F) return;
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.283, sp = 0.15 + Math.random() * 0.55;
    fxEmit(F.sparks, x, y + 0.01, z, Math.cos(a) * sp, 0.15 + Math.random() * 0.45, Math.sin(a) * sp, 0.18 + Math.random() * 0.3, 0.007, 0.002, 1, 3.2, 1.7, 0.6);
  }
  for (var j = 0; j < n / 3; j++) fxEmit(F.smoke, x + (Math.random() - 0.5) * 0.03, y + 0.01, z + (Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.05, 0.04, (Math.random() - 0.5) * 0.05, 1 + Math.random() * 0.6, 0.03, 0.12, 0.3, 0.55, 0.52, 0.5);
}
function fxShake(a) { if (G3) G3.shakeA = Math.min(1.2, (G3.shakeA || 0) + a); }

// daños: arañazos y abolladuras en la pintura, el barniz se apaga
function fxPrepCar(o) {
  var ud = o.userData;
  [ud.paint, ud.paint2].forEach(function (m) {
    if (!m || m.userData.dmgU) return;
    var U = { value: 0 }; m.userData.dmgU = U;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uDmg = U;
      sh.fragmentShader = 'uniform float uDmg;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\n' +
        '{ vec2 g = vMapUv * vec2(70.0, 26.0); vec2 c = floor(g), f = fract(g);\n' +
        '  float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);\n' +
        '  float ln = smoothstep(0.07, 0.0, abs(f.y - 0.5 - (f.x - 0.5) * (h - 0.5) * 1.6));\n' +
        '  float scr = step(1.0 - uDmg * 0.45, h) * ln;\n' +
        '  vec2 c2 = floor(vMapUv * vec2(11.0, 5.0)); float h2 = fract(sin(dot(c2, vec2(39.3468, 11.135))) * 24634.6345);\n' +
        '  float dent = step(1.0 - uDmg * 0.55, h2) * smoothstep(0.55, 0.1, length(fract(vMapUv * vec2(11.0, 5.0)) - 0.5));\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.63, 0.66), scr * 0.85);\n' +
        '  diffuseColor.rgb *= 1.0 - dent * 0.32 - uDmg * 0.12; }\n#endif\n');
    };
    m.customProgramCacheKey = function () { return 'dmg1'; };
    m.userData.cc0 = m.clearcoat; m.userData.r0 = m.roughness;
  });
}
function fxDamage(o, dmg) {
  var ud = o.userData;
  [ud.paint, ud.paint2].forEach(function (m) {
    if (!m || !m.userData.dmgU) return;
    m.userData.dmgU.value = dmg;
    if (m.userData.cc0 != null) { m.clearcoat = Math.max(0.25, m.userData.cc0 * (1 - dmg * 0.7)); m.roughness = Math.min(0.8, m.userData.r0 + dmg * 0.35); }
  });
}

// efectos de un coche en este fotograma
function fxCar(o, ps, dt) {
  var F = G3.fx, r = ps.r; if (!F || !dt || !r || !r.st) return;
  var ud = o.userData, L = ud.L || 0.2, W = ud.W || 0.08, c = Math.cos(ps.yaw), s = Math.sin(ps.yaw);
  var px = o.position.x, py = o.position.y, pz = o.position.z, v = r.v || 0, sl = Math.abs(r.slide || 0), sf = sl / (r.st.slideMax || 0.9), k = F.k;
  var X = function (lx, lz) { return px + lx * c + lz * s; }, Z = function (lx, lz) { return pz - lx * s + lz * c; };
  var rl = -L * 0.32, rw = W * 0.4, a1x = X(rl, rw), a1z = Z(rl, rw), a2x = X(rl, -rw), a2z = Z(rl, -rw);
  var f = ud.fx || (ud.fx = {}), off = !!r.off, lift = !!ps.lift;
  var slip = !off && !lift && v > 0.35 && sl > 0.075;
  if (slip && f.ok) { var gy = py - 0.0006, tw = W * 0.14; fxSkid(F.skid, f.a1x, f.a1z, a1x, a1z, gy, tw); fxSkid(F.skid, f.a2x, f.a2z, a2x, a2z, gy, tw); }
  f.a1x = a1x; f.a1z = a1z; f.a2x = a2x; f.a2z = a2z; f.ok = !off && !lift;
  var bx = -c * v * 0.06, bz = s * v * 0.06; // el humo se queda atrás
  // humo de neumáticos al derrapar
  if (slip && sf > 0.12) {
    var nS = sf * dt * 90 * k; for (var i = 0; i < nS; i++) { if (i + 1 > nS && Math.random() > nS - i) break; var w2 = Math.random() < 0.5;
      fxEmit(F.smoke, (w2 ? a1x : a2x) + (Math.random() - 0.5) * 0.006, py, (w2 ? a1z : a2z) + (Math.random() - 0.5) * 0.006, bx + (Math.random() - 0.5) * 0.04, 0.025 + Math.random() * 0.025, bz + (Math.random() - 0.5) * 0.04,
        0.8 + Math.random() * 0.6, 0.02, 0.09 + sf * 0.05, Math.min(0.4, 0.16 + sf * 0.3), 0.88 * F.lum, 0.88 * F.lum, 0.9 * F.lum); }
  }
  // v6.21: polvo de tierra detrás del coche en los tramos de rally (más si derrapa)
  if (R.track && R.track.dirt && !lift && !off && v > 0.3 && Math.random() < dt * (v * 10 + sf * 40) * k)
    fxEmit(F.smoke, X(-L * 0.5, (Math.random() - 0.5) * W), py, Z(-L * 0.5, (Math.random() - 0.5) * W), bx * 1.5 + (Math.random() - 0.5) * 0.04, 0.03 + Math.random() * 0.03, bz * 1.5 + (Math.random() - 0.5) * 0.04, 1.2 + Math.random() * 0.8, 0.025, 0.12 + sf * 0.06, 0.3, 0.62 * F.lum, 0.5 * F.lum, 0.36 * F.lum);
  // agua levantada con lluvia
  if (R.rain && v > 0.7 && !lift && !off && Math.random() < dt * v * 9 * k)
    fxEmit(F.smoke, X(-L * 0.5, (Math.random() - 0.5) * W), py, Z(-L * 0.5, (Math.random() - 0.5) * W), bx * 2, 0.04, bz * 2, 0.4, 0.018, 0.06, 0.09, 0.86 * F.lum, 0.9 * F.lum, 0.95 * F.lum);
  // tierra al salirse
  if (off && Math.random() < dt * 30 * k) fxEmit(F.smoke, px + (Math.random() - 0.5) * 0.03, py, pz + (Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.05, 0.05, (Math.random() - 0.5) * 0.05, 1.1, 0.02, 0.1, 0.3, 0.5 * F.lum, 0.42 * F.lum, 0.32 * F.lum);
  // motor tocado: humo oscuro por detrás
  var dmg = r.dmg || 0;
  if (dmg > 0.4 && Math.random() < dt * (dmg - 0.35) * 28 * k) fxEmit(F.smoke, X(-L * 0.48, 0), py + 0.012, Z(-L * 0.48, 0), bx, 0.05, bz, 1.3, 0.02, 0.1, 0.35, 0.22, 0.22, 0.24);
  // chispas de la trencilla bajo la guía (más con el corte de corriente o al apurar)
  if (!off && !lift && v > 0.5) {
    var rate = v * (1.2 + (r.cut > 0 ? 10 : 0) + sf * 4) * k, gx = X(L * 0.42, 0), gz = Z(L * 0.42, 0);
    var nK = rate * dt; while (nK > 0) { if (nK < 1 && Math.random() > nK) break; nK--;
      fxEmit(F.sparks, gx, py - 0.003, gz, -c * v * 0.35 + (Math.random() - 0.5) * 0.25, 0.08 + Math.random() * 0.3, s * v * 0.35 + (Math.random() - 0.5) * 0.25, 0.1 + Math.random() * 0.18, 0.006, 0.002, 1, 3.4, 1.9, 0.7); }
  }
  // daños visibles y carrocería floja si está muy tocado
  if (ud.dmgShown !== Math.round(dmg * 20)) { ud.dmgShown = Math.round(dmg * 20); fxDamage(o, dmg); }
  if (dmg > 0.5 && !off) o.rotation.z += Math.sin((R.t || 0) * 28 + (r.lane || 0)) * 0.012 * (dmg - 0.5);
}
function fxFrame(dt) {
  var F = G3.fx; if (!F) return;
  var sc = G3.rt.height / (2 * Math.tan(G3.camera.fov * Math.PI / 360));
  F.sparks.pts.material.uniforms.uScale.value = sc; F.smoke.pts.material.uniforms.uScale.value = sc;
  fxStep(F.sparks, dt, 2.2, 1.5); fxStep(F.smoke, dt, -0.01, 1.2);
  if (F.skid.dirty) { F.skid.im.instanceMatrix.needsUpdate = true; F.skid.dirty = false; }
}

// ---------- charcos con lluvia: reflejan el cielo y los focos ----------
function fxPuddles(scene, track) {
  var geos = [], rr = seeded(77), n = Math.max(6, Math.round(track.n / 70));
  for (var k = 0; k < n; k++) {
    var i = Math.floor(rr() * track.n), lat = (rr() - 0.5) * track.half * 1.5, h = track.ch[i];
    if (track.cz[i] < -0.5) continue;
    var x = track.cx[i] - Math.sin(h) * lat, y = track.cy[i] + Math.cos(h) * lat, rad = 0.025 + rr() * 0.05;
    var pts = [], m = 18; for (var q = 0; q < m; q++) { var a = q / m * 6.283, rq = rad * (0.75 + 0.45 * Math.sin(a * 2 + k) * 0.5 + rr() * 0.25); pts.push(new THREE.Vector2(Math.cos(a) * rq * 1.6, Math.sin(a) * rq)); }
    var g = new THREE.ShapeGeometry(new THREE.Shape(pts)); g.rotateX(-Math.PI / 2); g.rotateY(h); g.translate(x, (track.cz[i] || 0) + 0.00386, -y);
    geos.push(g);
  }
  var mat = new THREE.MeshStandardMaterial({ color: '#0b0e13', roughness: 0.04, metalness: 0.9, envMapIntensity: 1.6, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  var mesh = new THREE.Mesh(mergeGeometriesUV(geos), mat); mesh.receiveShadow = true; mesh.renderOrder = 2; scene.add(mesh);
  return mesh;
}

// ---------- render con el mismo acabado de maqueta (tilt-shift + tono) ----------
function renderPost3D(scene, camera) {
  var r = G3.renderer;
  r.setRenderTarget(G3.rt); r.render(scene, camera);
  if (G3.post.uniforms.amount.value > 0.01) {
    G3.quad.material = G3.blurH; r.setRenderTarget(G3.rtA); r.render(G3.postScene, G3.postCam);
    G3.quad.material = G3.blurV; r.setRenderTarget(G3.rtB); r.render(G3.postScene, G3.postCam);
  }
  G3.quad.material = G3.post; r.setRenderTarget(null); r.render(G3.postScene, G3.postCam);
}

// ---------- piloto en miniatura (para el podio) ----------
function pilotFigure(helmet, suit, pose) {
  var g = new THREE.Group(), u = 0.0042; // altura total ≈ 0,075 m (escala 1:32 aprox. en la maqueta)
  var suitM = new THREE.MeshStandardMaterial({ color: suit, roughness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.7 });
  var hm = new THREE.MeshPhysicalMaterial({ color: helmet[0], roughness: 0.2, clearcoat: 1 }), hm2 = new THREE.MeshPhysicalMaterial({ color: helmet[1] || '#fff', roughness: 0.2, clearcoat: 1 });
  var visor = new THREE.MeshPhysicalMaterial({ color: '#10141c', roughness: 0.05, metalness: 0.6, clearcoat: 1 });
  function cap(r, h, m, x, y, z, rz, rx) { var ms = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 4, 10), m); ms.position.set(x, y, z); ms.rotation.z = rz || 0; ms.rotation.x = rx || 0; ms.castShadow = true; g.add(ms); return ms; }
  cap(u * 0.9, u * 4.2, dark, 0, u * 3, u * 1.1); cap(u * 0.9, u * 4.2, dark, 0, u * 3, -u * 1.1);           // piernas
  cap(u * 2.1, u * 3.6, suitM, 0, u * 9, 0);                                                          // cuerpo
  var up = pose === 'win';
  cap(u * 0.7, u * 3.6, suitM, 0, up ? u * 13.2 : u * 8.6, u * 2.9, up ? 0 : 0, up ? -0.35 : 0.12);   // brazos
  cap(u * 0.7, u * 3.6, suitM, 0, up ? u * 13.2 : u * 8.6, -u * 2.9, 0, up ? 0.35 : -0.12);
  var head = new THREE.Mesh(new THREE.SphereGeometry(u * 2.3, 20, 14), hm); head.position.set(0, u * 14.2, 0); head.castShadow = true; g.add(head);
  var band = new THREE.Mesh(new THREE.TorusGeometry(u * 2.28, u * 0.42, 8, 24), hm2); band.position.copy(head.position); band.rotation.x = Math.PI / 2; g.add(band);
  var vs = new THREE.Mesh(new THREE.SphereGeometry(u * 2.32, 16, 10, -0.9, 1.8, 1.05, 0.75), visor); vs.position.copy(head.position); g.add(vs);
  if (up) { // trofeo en alto
    var gold = new THREE.MeshStandardMaterial({ color: '#e8b923', metalness: 1, roughness: 0.22 });
    var prof = [[0, 0], [u * 1.2, 0], [u * 0.5, u * 0.6], [u * 0.45, u * 1.8], [u * 1.6, u * 3.4], [u * 1.7, u * 4.4], [u * 1.5, u * 4.4], [u * 0.2, u * 2.4]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), gold); cup.position.set(0, u * 16.5, u * 2.9); cup.castShadow = true; g.add(cup);
  }
  return g;
}
function podiumNumTex(n) {
  var c = mkCanvas(256, 160), g = c.getContext('2d');
  g.fillStyle = '#f4f6f9'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = n === 1 ? '#c9a227' : n === 2 ? '#8e99a6' : '#b0723f'; g.fillRect(0, 0, 256, 14);
  g.fillStyle = '#0C1828'; g.font = 'italic 900 120px "Saira Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 128, 92);
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function podiumBannerTex(title, sub) {
  var c = mkCanvas(1024, 256), g = c.getContext('2d');
  var gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#0C1828'); gr.addColorStop(1, '#1d3a5c'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#E3141B'; g.fillRect(0, 220, 1024, 36); g.fillStyle = '#FFC629'; g.fillRect(0, 210, 1024, 10);
  g.fillStyle = '#fff'; g.font = 'italic 900 110px "Saira Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, 512, 92);
  g.font = '700 44px "Barlow",sans-serif'; g.fillStyle = '#c9d6e6'; g.fillText(sub, 512, 168);
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------- podio al terminar la carrera ----------
function podium3D(pos, done) {
  if (!G3 || !R) { done(); return; }
  var sc = new THREE.Scene(), T = tex3D();
  sc.background = G3.scene.background; sc.environment = G3.scene.environment; sc.environmentIntensity = 0.6;
  sc.fog = new THREE.Fog(G3.scene.fog ? G3.scene.fog.color : new THREE.Color('#cfd8e2'), 3, 9);
  sc.add(new THREE.HemisphereLight('#fff1dc', '#5a6a40', 1.0));
  var sun = new THREE.DirectionalLight('#ffe8c4', 2.4); sun.position.set(-0.7, 1.3, 0.9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  var sc2 = sun.shadow.camera; sc2.left = -0.6; sc2.right = 0.6; sc2.top = 0.6; sc2.bottom = -0.6; sc2.near = 0.3; sc2.far = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.01;
  sc.add(sun); sc.add(sun.target);
  // césped de la maqueta y una alfombra roja hasta el podio
  var gm = new THREE.MeshStandardMaterial({ map: T.felt, normalMap: T.feltN, roughness: 0.95, color: '#a8c08a' }); gm.map = T.felt;
  var ground = new THREE.Mesh(new THREE.CircleGeometry(9, 64), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
  var carpet = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.45), new THREE.MeshStandardMaterial({ color: '#9e1b1f', roughness: 0.9 })); carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.0015, 0.08); carpet.receiveShadow = true; sc.add(carpet);
  // escalones
  var H = [0.065, 0.048, 0.036], X = [0, -0.215, 0.215], side = new THREE.MeshStandardMaterial({ color: '#eef1f5', roughness: 0.45 }), top = new THREE.MeshStandardMaterial({ color: '#dfe3e9', roughness: 0.6 });
  [0, 1, 2].forEach(function (k) {
    var b = new THREE.Mesh(new THREE.BoxGeometry(0.205, H[k], 0.17), [side, side, top, side, new THREE.MeshStandardMaterial({ map: podiumNumTex(k + 1), roughness: 0.45 }), side]);
    b.position.set(X[k], H[k] / 2 + 0.0015, 0); b.castShadow = b.receiveShadow = true; sc.add(b);
  });
  // pancarta del fondo
  var ban = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.215), new THREE.MeshStandardMaterial({ map: podiumBannerTex('PODIO', R.track.name || ''), roughness: 0.6 }));
  ban.position.set(0, 0.2, -0.22); sc.add(ban);
  [-0.43, 0.43].forEach(function (x) { var pl = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.32, 8), new THREE.MeshStandardMaterial({ color: '#5b626b', metalness: 0.7, roughness: 0.4 })); pl.position.set(x, 0.16, -0.225); pl.castShadow = true; sc.add(pl); });
  // los tres primeros coches, y el piloto con su casco si has subido al podio
  var moved = [];
  pos.slice(0, 3).forEach(function (r, k) {
    var o = G3.cars[r.ent != null ? 'e' + r.ent : 'p']; if (!o) return;
    moved.push(o); sc.add(o); o.visible = true;
    o.position.set(X[k] + (r.isPlayer ? 0.025 : 0), H[k] + 0.0015, 0.01); o.rotation.set(0, -Math.PI / 2 + (k === 1 ? 0.35 : k === 2 ? -0.35 : 0), 0);
    if (o.userData.sun) o.userData.sun.visible = false;
    if (o.userData.head) o.userData.head.emissiveIntensity = 1.6;
    if (r.isPlayer && S.pilot) {
      var lv = LIVERY[r.car.id], suit = (r.custom && r.custom.c1) || lv[2];
      var fig = pilotFigure(S.pilot.helmet || ['#E3141B', '#fff'], suit, k === 0 ? 'win' : 'stand');
      fig.position.set(X[k] - 0.07, H[k] + 0.0015, 0.05); fig.rotation.y = 0.25; sc.add(fig);
    }
  });
  // confeti
  var conf = fxSys(260, false), cols = [[0.89, 0.08, 0.11], [1, 0.78, 0.16], [0.25, 0.71, 1], [1, 1, 1], [0.2, 0.8, 0.4]];
  sc.add(conf.pts);
  var cam = new THREE.PerspectiveCamera(38, G3.camera.aspect, 0.05, 30);
  var P = { sc: sc, cam: cam, t: 0, conf: conf, cols: cols, moved: moved, done: done, dur: 8 };
  G3.podium = P; R.phase = 'podium';
  G3.renderer.shadowMap.needsUpdate = true;
  // la interfaz de carrera se esconde; queda el rótulo del podio
  $('race').classList.add('podium');
  try { var g2 = cv.getContext('2d'); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, cv.width, cv.height); } catch (e) { }
  var bar = $('podBar');
  if (bar) {
    bar.innerHTML = '<div class="pt">' + pos.slice(0, 3).map(function (r, k) { return '<span class="' + (r.isPlayer ? 'me' : '') + '"><b>' + (k + 1) + 'º</b> ' + esc(r.isPlayer ? 'Tú' : r.name) + '</span>'; }).join('') + '</div>' +
      '<button class="btn" id="podGo">Ver resultados ›</button>';
    bar.style.display = 'flex';
    bar.querySelector('#podGo').onclick = podiumEnd;
  }
  var me = pos.indexOf(R.player);
  if (me >= 0 && me < 3) { sfx('record'); vibrate([60, 80, 60]); }
}
function podiumStep(dt) {
  var P = G3 && G3.podium; if (!P) return;
  P.t += dt;
  // confeti que cae dando vueltas
  if (P.t < 5.5) { var nC = dt * 70; while (nC > 0) { if (nC < 1 && Math.random() > nC) break; nC--; var cl = P.cols[Math.floor(Math.random() * P.cols.length)];
    fxEmit(P.conf, (Math.random() - 0.5) * 0.7, 0.4 + Math.random() * 0.1, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.04, -0.03, (Math.random() - 0.5) * 0.04, 3.2, 0.005, 0.004, 1, cl[0], cl[1], cl[2]); } }
  fxStep(P.conf, dt, 0.06, 0.8);
  // cámara: arranca cerca del ganador y se abre girando despacio
  var u = Math.min(1, P.t / 6), e = u * u * (3 - 2 * u), A = -0.45 + e * 0.8, el = 0.3 + e * 0.1;
  P.cam.aspect = G3.camera.aspect; P.cam.updateProjectionMatrix();
  // distancia para que quepa el ancho pedido: de cerca del ganador a los tres escalones
  var half = 0.15 + e * 0.22, tv = Math.tan(P.cam.fov * Math.PI / 360), dist = Math.max(half / (tv * Math.min(1, P.cam.aspect)), half / tv * 0.9);
  var fx0 = (1 - e) * 0.0;
  P.cam.position.set(fx0 + Math.sin(A) * Math.cos(el) * dist, 0.05 + Math.sin(el) * dist, Math.cos(A) * Math.cos(el) * dist);
  P.cam.lookAt(fx0, 0.075 - e * 0.015, 0);
  P.conf.pts.material.uniforms.uScale.value = G3.rt.height / (2 * Math.tan(P.cam.fov * Math.PI / 360));
  G3.post.uniforms.focus.value = 0.52; G3.post.uniforms.amount.value = S.tilt === false || !gfxQ().tilt ? 0 : 1.6 * G3.renderer.getPixelRatio();
  renderPost3D(P.sc, P.cam);
  if (P.t > P.dur + 4) podiumEnd();
}
function podiumEnd() {
  var P = G3 && G3.podium; if (!P) return;
  G3.podium = null;
  P.moved.forEach(function (o) { G3.scene.add(o); });
  P.sc.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); // los coches ya han vuelto a la escena de carrera
  $('race').classList.remove('podium'); var bar = $('podBar'); if (bar) bar.style.display = 'none';
  P.done();
}

// ---------- vitrina del garaje: el coche en 3D girando, con su decoración y sus mejoras ----------
function showroom3D(id, done) {
  var o = S.owned[id], car = CARS[id];
  var cu = o.custom ? JSON.parse(JSON.stringify(o.custom)) : { num: LIVERY[id][5], c1: null, c2: null };
  var box = document.createElement('div'); box.id = 'showroom';
  var upTxt = UPGRADES.map(function (u) { var l = (o.up && o.up[u.id]) || 0; return '<span class="' + (l ? 'on' : '') + '">' + u.name + ' <b>' + l + '/' + UPG_MAX + '</b></span>'; }).join('');
  box.innerHTML = '<div class="srTop"><button class="back" id="srBack">‹</button><div class="srT"><b>' + esc(car.name) + '</b><small>' + esc(CLASSES[car.cls].name) + ' · ' + cvEff(car, o.up || {}) + ' CV</small></div></div>' +
    '<canvas id="srCv"></canvas><div class="srHint">Desliza para girar el coche</div>' +
    '<div class="srPanel"><div class="srUp">' + upTxt + '</div><div class="srNote" id="srNote"></div>' +
    '<div class="cu-row"><span>Dorsal</span><button class="btn small ghost" id="srNm">−</button><b id="srNv"></b><button class="btn small ghost" id="srNp">+</button></div>' +
    '<div class="cu-lbl">Color principal</div><div class="sw" id="srS1"></div><div class="cu-lbl">Color secundario</div><div class="sw" id="srS2"></div>' +
    '<div class="row"><button class="btn ghost" id="srReset">Original</button><button class="btn" id="srOk">Guardar</button></div></div>';
  document.body.appendChild(box);
  var cvs = box.querySelector('#srCv'), W = window.innerWidth, Hh = Math.round(window.innerHeight * 0.46);
  cvs.style.width = W + 'px'; cvs.style.height = Hh + 'px';
  var rd;
  try { rd = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true }); } catch (e) { box.remove(); customize2D(id, done); return; }
  rd.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); rd.setSize(W, Hh, false);
  rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = 1.25; rd.outputColorSpace = THREE.SRGBColorSpace;
  rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap;
  var sc = new THREE.Scene();
  // estudio: cúpula clara, plataforma giratoria con aro de luz
  var pm = new THREE.PMREMGenerator(rd), es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y * 0.5 + 0.5; vec3 c = mix(vec3(0.35,0.38,0.42), vec3(1.0,0.98,0.95), smoothstep(0.3,0.8,h)); c += vec3(2.5) * smoothstep(0.92, 0.99, vP.y); c += vec3(1.6,1.5,1.4) * pow(max(0.0, dot(vP, normalize(vec3(1.0,0.4,0.3)))), 40.0); gl_FragColor = vec4(c,1.0); }' })));
  var envRT = pm.fromScene(es, 0.03); sc.environment = envRT.texture;
  sc.add(new THREE.HemisphereLight('#ffffff', '#8a95a3', 0.8));
  var key = new THREE.DirectionalLight('#fff4e6', 2.2); key.position.set(0.4, 1.2, 0.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  var ks = key.shadow.camera; ks.left = ks.bottom = -0.3; ks.right = ks.top = 0.3; ks.near = 0.2; ks.far = 3; key.shadow.radius = 4; key.shadow.bias = -0.0004;
  sc.add(key);
  var plat = new THREE.Group(); sc.add(plat);
  var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.205, 0.012, 64), new THREE.MeshPhysicalMaterial({ color: '#20242b', roughness: 0.25, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1 }));
  disc.position.y = -0.006; disc.receiveShadow = true; plat.add(disc);
  var ring = new THREE.Mesh(new THREE.TorusGeometry(0.203, 0.0025, 8, 96), new THREE.MeshBasicMaterial({ color: '#7fd0ff' })); ring.rotation.x = Math.PI / 2; ring.position.y = -0.0005; plat.add(ring);
  var floor = new THREE.Mesh(new THREE.CircleGeometry(2, 48), new THREE.ShadowMaterial({ opacity: 0.12 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.012; floor.receiveShadow = true; sc.add(floor);
  var cam = new THREE.PerspectiveCamera(28, W / Hh, 0.02, 10);
  var model = null;
  function build() {
    if (model) { plat.remove(model); }
    model = carModel(car, { custom: (cu.c1 || cu.c2 || cu.num !== LIVERY[id][5]) ? cu : null, helmet: S.pilot ? S.pilot.helmet : null, up: o.up || {} });
    model.traverse(function (q) { if (q.isMesh && q !== model.userData.shd) q.castShadow = true; });
    plat.add(model);
    var L = model.userData.L || 0.2; cam.position.set(0, L * 1.35, L * 3.3); cam.lookAt(0, L * 0.02, 0);
  }
  build();
  // notas de las mejoras que se ven o se oyen
  var notes = [], up = o.up || {};
  if ((up.mot || 0) >= 2) notes.push('🔥 Escape deportivo' + (up.mot >= 4 ? ' de competición' : '')); if ((up.tyr || 0) >= 3) notes.push('🟡 Llantas doradas');
  if ((up.cha || 0) >= 1) notes.push('⬇ Rebajado ' + up.cha + ' mm'); if ((up.mot || 0) || (up.tra || 0)) notes.push('🔊 Suena más bravo en pista');
  box.querySelector('#srNote').textContent = notes.length ? notes.join(' · ') : 'Mejora motor, neumáticos o chasis en el taller y se notará en el coche.';
  // giro automático y con el dedo
  var ang = 0.6, vel = 0.35, drag = null;
  cvs.addEventListener('pointerdown', function (e) { drag = e.clientX; vel = 0; cvs.setPointerCapture(e.pointerId); });
  cvs.addEventListener('pointermove', function (e) { if (drag == null) return; var d = (e.clientX - drag) * 0.012; ang += d; vel = d * 30; drag = e.clientX; });
  cvs.addEventListener('pointerup', function () { drag = null; if (Math.abs(vel) < 0.1) vel = 0.35; });
  var alive = true, last = 0;
  function tick(ts) {
    if (!alive) return;
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts;
    if (drag == null) { ang += vel * dt; vel += (0.35 * Math.sign(vel || 1) - vel) * Math.min(1, dt * 1.5); }
    plat.rotation.y = ang; rd.render(sc, cam); requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  function sw(idd, k2) {
    var el2 = box.querySelector(idd);
    el2.innerHTML = PALETTE.map(function (c) { return '<i data-c="' + c + '" style="background:' + c + '"' + (cu[k2] === c ? ' class="on"' : '') + '></i>'; }).join('');
    el2.querySelectorAll('i').forEach(function (i) { i.onclick = function () { cu[k2] = i.getAttribute('data-c'); refresh(true); }; });
  }
  function refresh(rebuild) { box.querySelector('#srNv').textContent = cu.num; sw('#srS1', 'c1'); sw('#srS2', 'c2'); if (rebuild) build(); }
  function close() {
    alive = false;
    try { sc.traverse(function (q) { if (q.geometry) q.geometry.dispose(); }); envRT.dispose(); pm.dispose(); rd.dispose(); rd.forceContextLoss(); } catch (e) { }
    box.remove(); done();
  }
  box.querySelector('#srNm').onclick = function () { cu.num = (cu.num + 99) % 100; refresh(true); };
  box.querySelector('#srNp').onclick = function () { cu.num = (cu.num + 1) % 100; refresh(true); };
  box.querySelector('#srBack').onclick = close;
  box.querySelector('#srReset').onclick = function () { o.custom = null; save(); close(); };
  box.querySelector('#srOk').onclick = function () { o.custom = cu; save(); sfx('buy'); close(); };
  refresh(false);
}
