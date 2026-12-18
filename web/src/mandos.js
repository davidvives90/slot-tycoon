// ===== v6.10: mandos de slot =====
// Como en el slot de verdad: los mandos de resistencia (25, 45, 60 y 90 ohmios) cambian cuándo entra la potencia
// (menos ohmios = entra antes y más brusca; más ohmios = más control con poco gatillo) y frenan distinto.
// Los electrónicos permiten regular la sensibilidad y el freno; el de competición añade choke (limita la potencia
// máxima para afinar) y antipatinaje (la potencia sube más despacio al salir de las curvas).
var MANDOS = [
  { id: 'caja', name: 'Mando de caja', type: 'Resistencia de 60 Ω', price: 0, exp: 1, brake: 0.85, adj: [],
    desc: 'El que viene con el circuito. Respuesta lineal (o la que elijas en «Respuesta del gatillo») y freno flojo.' },
  { id: 'r25', name: 'Resistencia 25 Ω', type: 'Agresivo', price: 3200, exp: 0.6, brake: 1.1, adj: [],
    desc: 'La potencia entra muy pronto y el freno muerde. Para coches con motor fuerte y pilotos con dedo fino.' },
  { id: 'r45', name: 'Resistencia 45 Ω', type: 'Intermedio', price: 2600, exp: 0.82, brake: 1, adj: [],
    desc: 'Un poco más vivo que el de caja y con mejor freno. Buen mando para casi todo.' },
  { id: 'r90', name: 'Resistencia 90 Ω', type: 'Suave', price: 2600, exp: 1.45, brake: 0.8, adj: [],
    desc: 'Mucho recorrido con poca potencia: ideal para curvas lentas, lluvia y coches nerviosos. Frena poco.' },
  { id: 'e1', name: 'Electrónico 2 ruedas', type: 'Regulable', price: 12000, exp: 1, brake: 1, adj: ['sens', 'brake'],
    desc: 'Regulas la sensibilidad (cuándo entra la potencia) y la fuerza del freno para cada coche y circuito.' },
  { id: 'e2', name: 'Electrónico de competición', type: 'Regulable completo', price: 32000, exp: 1, brake: 1, adj: ['sens', 'brake', 'choke', 'anti'],
    desc: 'Sensibilidad, freno, choke (potencia máxima) y antipatinaje (la potencia sube más suave a la salida de las curvas).' }
];
function mandoById(id) { return MANDOS.filter(function (m) { return m.id === id; })[0] || MANDOS[0]; }
function mandoOn() { var m = mandoById(S.mando || 'caja'); return S.mandos && S.mandos[m.id] || m.id === 'caja' ? m : MANDOS[0]; }
function mandoSet() { var d = { sens: 1, brake: 1, choke: 1, anti: 0 }; var s = S.mandoSet || {}; for (var k in d) if (s[k] == null) s[k] = d[k]; S.mandoSet = s; return s; }
// potencia que da el mando para una posición del gatillo ya calibrada (0..1)
function mandoCurve(x) {
  var m = mandoOn(), s = mandoSet();
  if (m.id === 'caja') return S.trig === 'prog' ? Math.pow(x, 1.7) : S.trig === 'agr' ? Math.pow(x, 0.6) : x;
  var e = m.adj.indexOf('sens') >= 0 ? s.sens : m.exp, choke = m.adj.indexOf('choke') >= 0 ? s.choke : 1;
  return Math.pow(x, e) * choke;
}
function mandoBrake() { var m = mandoOn(), s = mandoSet(); return m.adj.indexOf('brake') >= 0 ? s.brake : m.brake; }
// antipatinaje: cuánto puede subir la potencia por segundo (sin límite = 99)
function mandoRise() { var m = mandoOn(), s = mandoSet(); return m.adj.indexOf('anti') >= 0 && s.anti > 0 ? 9 - s.anti * 6.5 : 99; }

// ---------- datos para la pantalla nativa ----------
function nativeMandos() {
  var cur = mandoOn(), s = mandoSet();
  return { money: S.money, on: cur.id, set: s,
    list: MANDOS.map(function (m) { return { id: m.id, name: m.name, type: m.type, desc: m.desc, price: m.price, owned: m.id === 'caja' || !!(S.mandos && S.mandos[m.id]), on: m.id === cur.id, adj: m.adj }; }) };
}
function nativeMandoAction(a, id, k, v) {
  var m = mandoById(id); S.mandos = S.mandos || {};
  if (a === 'buy') { if (S.mandos[m.id]) return 'Ya lo tienes'; if (S.money < m.price) return 'No te llega el dinero'; S.money -= m.price; S.mandos[m.id] = 1; S.mando = m.id; save(); sfx('buy'); return '¡' + m.name + ' comprado!'; }
  if (a === 'use') { if (m.id !== 'caja' && !S.mandos[m.id]) return 'No lo tienes'; S.mando = m.id; save(); return 'Ahora corres con: ' + m.name; }
  if (a === 'set') { var s = mandoSet(); s[k] = +v; save(); return ''; }
  return '';
}
