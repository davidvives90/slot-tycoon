// ===== RESISTENCIA (v6.1): «24 horas» reducidas con reloj, día/noche, lluvia variable, neumáticos y relevos =====
// La carrera dura c.timed segundos reales que representan 24 h (empieza a las 15:00). El sol se pone, llega la noche,
// amanece; la lluvia viene y se va; hay que elegir neumático en boxes y ceder el coche al compañero (relevo).

function endurHour(t, T) { return (15 + 24 * t / T) % 24; }
// noche (0..1) y atardecer/amanecer (0..1) según la hora
function endurLight(h) {
  var ramp = function (a, b, x) { return Math.max(0, Math.min(1, (x - a) / (b - a))); };
  var night = h >= 19 ? ramp(20.3, 21.8, h) : h < 8 ? 1 - ramp(5.2, 6.6, h) : 0;
  var dusk = h >= 18 && h < 22 ? Math.min(ramp(18.2, 19.6, h), 1 - ramp(21.2, 22, h)) : h >= 5 && h < 8.5 ? Math.min(ramp(5, 6.2, h), 1 - ramp(7.4, 8.5, h)) : 0;
  return { night: night, dusk: dusk };
}
function initEndur(c) {
  var T = R.timed, rnd = Math.random, wins = [], nW = 1 + (rnd() < 0.6 ? 1 : 0);
  for (var i = 0; i < nW; i++) { var a = T * (0.18 + rnd() * 0.62), len = T * (0.1 + rnd() * 0.12); wins.push([a, a + len]); }
  var mate = S.team && S.team.driver ? { name: S.team.driver.name, skill: S.team.driver.skill } : { name: 'Piloto reserva', skill: 0.93 };
  R.endur = { T: T, wins: wins, wet: 0, stint: 0, stintMax: T * 0.36, over: 0, warned: false, tick: 0, mate: mate, relays: 0, lastRain: false };
  R.night = false; R.dusk = false; R.rain = false;
  R.racers.forEach(function (r) { r.grip0 = r.st.grip; r.tyreF0 = r.tyreF; r.tyreType = 'S'; r.profGrip = r.st.grip; });
}
// agarre según neumático y lluvia: el de seco pierde un 22 % con agua; el de lluvia va algo peor en seco y se gasta mucho
function tyreGrip(type, wet, lluv) {
  if (type === 'W') return 0.94 + 0.03 * wet;
  return 1 - 0.22 * wet * (1 - 0.13 * (lluv || 0));
}
function wantTyre() { return R.endur.wet > 0.45 ? 'W' : 'S'; }
function endurTick(dt) {
  var E = R.endur; if (!E || R.phase !== 'race') return;
  var t = R.t, p = R.player;
  // tiempo y luz
  var L = endurLight(endurHour(t, E.T)), wasN = R.night;
  R.night = L.night > 0.5; R.dusk = !R.night && L.dusk > 0.4;
  if (R.night && !wasN) flash('🌙 Cae la noche · enciende los faros');
  if (!R.night && wasN) flash('🌅 Amanece');
  // lluvia
  var target = E.wins.some(function (w) { return t >= w[0] && t <= w[1]; }) ? 1 : 0;
  E.wet += Math.max(-dt / 20, Math.min(dt / 14, target - E.wet));
  R.rain = E.wet > 0.3;
  if (R.rain && !E.lastRain) { flash('🌧 Empieza a llover · neumáticos de lluvia en boxes', true); vibrate(60); }
  if (!R.rain && E.lastRain) flash('☀ Para de llover · la pista se va secando');
  E.lastRain = R.rain;
  if (R.is3d) setTOD3D(L.night, L.dusk, E.wet);
  // agarre, perfiles de la IA y estrategia de neumáticos (dos veces por segundo)
  E.tick += dt;
  if (E.tick >= 0.5) {
    E.tick = 0;
    var lluv = pilot().sk.lluv || 0;
    R.racers.forEach(function (r) {
      var drv = r.isPlayer && !r.aiDrive;
      r.st.grip = r.grip0 * tyreGrip(r.tyreType, E.wet, drv ? lluv : 0);
      r.tyreF = r.tyreF0 * (r.tyreType === 'W' && E.wet < 0.25 ? 2.4 : 1);
      if ((!r.isPlayer || r.aiDrive) && Math.abs(r.st.grip - r.profGrip) / r.st.grip > 0.015) {
        r.profile = aiProfile(R.track.lanes[r.lane], r.st, r.skill); r.profGrip = r.st.grip; applyTrait(r, {});
      }
      if (!r.isPlayer && !r.finished) {
        var w = wantTyre();
        if (w !== r.tyreType) r.wrongT = (r.wrongT || 0) + 0.5; else r.wrongT = 0;
        if (r.wrongT > 10 && !r.pitPlan) { r.tyreWant = w; r.pitPlan = true; }
        if (r.pitPlan && !r.tyreWant) r.tyreWant = w;
      }
    });
  }
  // relevos: tiempo al volante y relevo terminado
  if (p.swapDone) {
    p.swapDone = false; E.relays++;
    if (!p.aiDrive) {
      p.aiDrive = true; p.skill0 = p.skill; p.skill = E.mate.skill; p.profile = aiProfile(R.track.lanes[p.lane], p.st, p.skill); p.profGrip = p.st.grip;
      p.wantPit = false; input.thr = 0; updateTrigger();
      flash('🔁 Relevo: conduce ' + E.mate.name, false, 'y');
    } else {
      p.aiDrive = false; p.skill = p.skill0; p.profile = null; R.ff = 1; E.stint = 0; E.warned = false; E.over = 0;
      flash('🔁 ¡Vuelves al volante! Acelera', false, 'g'); sfx('go'); vibrate(60);
    }
  }
  if (!p.aiDrive && !p.pitting && !p.finished) {
    E.stint += dt;
    if (!E.warned && E.stint > E.stintMax * 0.85) { E.warned = true; flash('⏱ Tu turno se acaba: entra en boxes y haz el relevo', true); }
    if (E.stint > E.stintMax) {
      E.over += dt;
      if (E.over > 20) { E.over = 0; p.pen = (p.pen || 0) + 5; flash('⚠ Turno máximo superado: +5 s', true); sfx('cut'); }
    }
  }
}
// marcador: hora de carrera en lugar de vueltas
function endurClock() {
  var E = R.endur, h = endurHour(R.t, E.T), hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  return R.flagOut ? '🏁' : (R.night ? '🌙' : '🕒') + ('0' + hh).slice(-2) + ':' + ('0' + mm).slice(-2);
}
function endurInfo() {
  var E = R.endur, p = R.player, s = Math.max(0, E.stintMax - E.stint);
  if (p.aiDrive) return '🔁 ' + E.mate.name + ' al volante';
  return 'Turno ' + Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2) + ' · ' + (p.tyreType === 'W' ? '🌧 lluvia' : '☀ seco');
}
// panel de boxes: neumático y relevo
function endurPanel() {
  var el = $('pitPanel'), p = R && R.player; if (!el) return;
  var show = !!(R && R.endur && pitAvailable() && !p.aiDrive && !p.finished && (p.wantPit || p.pitting));
  el.style.display = show ? 'flex' : 'none'; if (!show) return;
  var tw = p.tyreWant || p.tyreType;
  el.querySelector('[data-ty="S"]').className = tw === 'S' ? 'on' : '';
  el.querySelector('[data-ty="W"]').className = tw === 'W' ? 'on' : '';
  el.querySelector('[data-sw]').className = p.swapWant ? 'on' : '';
  el.querySelector('[data-sw]').textContent = '🔁 Relevo: ' + R.endur.mate.name;
}
function bindEndurPanel() {
  var el = $('pitPanel'); if (!el || el._b) return; el._b = true;
  el.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('button'); if (!b || !R || !R.endur) return; e.preventDefault(); e.stopPropagation();
    var p = R.player;
    if (b.dataset.ty) { p.tyreWant = b.dataset.ty === p.tyreType && !p.tyreWant ? null : b.dataset.ty; if (p.tyreWant === p.tyreType) p.tyreWant = null; }
    if (b.dataset.sw != null) p.swapWant = !p.swapWant;
    sfx('click'); endurPanel();
  });
}
// botón BOXES mientras conduce el compañero: volver al volante
function endurBack() {
  var p = R.player; if (!p.aiDrive) return false;
  p.swapWant = true; p.pitPlan = true; flash('🔁 ' + R.endur.mate.name + ' entrará en boxes para el relevo', false, 'y'); return true;
}

// ---------- luz cambiante en 3D ----------
var TOD_SET = {
  day: { sky: '#f3dcb8', hs: '#ffe1b5', hg: '#4c5a2a', hi: 0.95, sc: '#ffe2b0', si: 2.5, el: 0.75, env: 0.55, exp: 1.3, warm: 0.05 },
  dusk: { sky: '#f0c48e', hs: '#ffd2a0', hg: '#4c5a2a', hi: 0.75, sc: '#ffad5c', si: 2.6, el: 0.42, env: 0.5, exp: 1.3, warm: 0.1 },
  night: { sky: '#121a2a', hs: '#3a4d78', hg: '#0b1220', hi: 0.35, sc: '#8fa7ff', si: 0.35, el: 0.9, env: 0.22, exp: 1.35, warm: -0.06 }
};
var _c1 = null, _c2 = null;
function setTOD3D(nk, dk, wet) {
  if (!G3 || !G3.hemi) return;
  if (!_c1) { _c1 = new THREE.Color(); _c2 = new THREE.Color(); }
  var D = TOD_SET.day, K = TOD_SET.dusk, N = TOD_SET.night;
  var mixN = function (key) { var a = D[key] + (K[key] - D[key]) * dk; return a + (N[key] - a) * nk; };
  var mixC = function (key, out) { _c1.set(D[key]).lerp(_c2.set(K[key]), dk); out.copy(_c1).lerp(_c2.set(N[key]), nk); return out; };
  mixC('sky', G3.scene.background); G3.scene.fog.color.copy(G3.scene.background);
  mixC('hs', G3.hemi.color); mixC('hg', G3.hemi.groundColor); G3.hemi.intensity = mixN('hi') * (1 - 0.2 * wet);
  mixC('sc', G3.sun.color); G3.sun.intensity = mixN('si') * (1 - 0.45 * wet);
  var el = mixN('el'); G3.sun.position.set(G3.center.x - G3.span * 0.9, G3.span * el, G3.center.z - G3.span * 0.25);
  // el mapa de sombras es fijo: se recalcula solo cuando el sol se ha movido de verdad
  if (Math.abs(el - (G3.shEl == null ? -1 : G3.shEl)) > 0.03) { G3.shEl = el; var fb = G3.sun.userData.fit; if (fb) fitShadow(G3.sun, fb[0], fb[1], fb[2], fb[3]); G3.renderer.shadowMap.needsUpdate = true; }
  G3.scene.environmentIntensity = mixN('env');
  G3.post.uniforms.exposure.value = mixN('exp'); G3.post.uniforms.warm.value = mixN('warm');
  if (G3.lampPL) G3.lampPL.forEach(function (l) { l.intensity = 0.6 * nk; });
  if (G3.asph) { G3.asph.roughness = 0.86 - 0.5 * wet; G3.asph.metalness = 0.15 * wet; }
  if (G3.tufts) G3.tufts.visible = nk < 0.5 && G3.tuftsOn;
}
