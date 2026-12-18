// ===== v6.12: idiomas (español / inglés) =====
// El juego está escrito en español. En inglés se traduce al mostrar: los datos que salen hacia las pantallas
// nativas (nativeCall), los avisos y el texto de las pantallas web (un observador traduce los nodos de texto).
// Diccionario: frase exacta → traducción; para textos construidos a trozos se sustituyen frases conocidas dentro.
var LANG_EN = /*LANG_EN*/{};
var I18N = { re: null, words: null, memo: {}, n: 0 };
function curLang() {
  if (typeof S !== 'undefined' && S && S.lang) return S.lang;
  var nl = (navigator.language || 'es').toLowerCase();
  return nl.indexOf('es') === 0 || nl.indexOf('ca') === 0 || nl.indexOf('gl') === 0 || nl.indexOf('eu') === 0 ? 'es' : 'en';
}
function i18nPrep() {
  if (I18N.re) return;
  var esc = function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  // frases (8+ letras o con espacio) de más larga a más corta
  var frags = Object.keys(LANG_EN).filter(function (k) { return k.length >= 6 && /\S\s+\S|[.,:;!?)]/.test(k) && /[A-Za-zÁÉÍÓÚáéíóúñ]{2}/.test(k); }).sort(function (a, b) { return b.length - a.length; });
  I18N.re = frags.length ? new RegExp(frags.map(esc).join('|'), 'g') : null;
  // palabras sueltas en minúscula (vueltas, carrera…) solo como palabra completa
  var ws = Object.keys(LANG_EN).filter(function (k) { return /^[a-záéíóúñ]{5,}$/.test(k) || /^[A-ZÁÉÍÓÚ][a-záéíóúñ]{3,}$/.test(k) || /^[A-ZÁÉÍÓÚÑ]{4,}\.?$/.test(k); }).sort(function (a, b) { return b.length - a.length; });
  I18N.words = ws.length ? new RegExp('(^|[^A-Za-zÁÉÍÓÚáéíóúñÑ])(' + ws.map(esc).join('|') + ')(?=$|[^A-Za-zÁÉÍÓÚáéíóúñÑ])', 'g') : null;
}
function T(s) {
  if (typeof s !== 'string' || !s || curLang() !== 'en') return s;
  var ex = LANG_EN[s]; if (ex != null) return ex;
  var tr = s.trim(); if (tr !== s && LANG_EN[tr] != null) return s.replace(tr, LANG_EN[tr]);
  if (!/[a-záéíóúñ]{2}/i.test(s)) return s;
  var m = I18N.memo[s]; if (m != null) return m;
  i18nPrep();
  var out = I18N.re ? s.replace(I18N.re, function (f) { return LANG_EN[f]; }) : s;
  if (I18N.words) out = out.replace(I18N.words, function (all, pre, w) { return pre + LANG_EN[w]; });
  out = out.replace(/(\d) de (\d)/g, '$1 of $2').replace(/(\d)º/g, function (a, n) { return n + (n === '1' ? 'st' : n === '2' ? 'nd' : n === '3' ? 'rd' : 'th'); });
  if (I18N.n++ > 6000) { I18N.memo = {}; I18N.n = 0; }
  I18N.memo[s] = out; return out;
}
// traduce en profundidad los textos de un objeto que va a una pantalla nativa (no toca las claves)
var I18N_SKIP = { id: 1, tid: 1, key: 1, code: 1, cls: 1, clsId: 1, trackId: 1, pid: 1, lapId: 1, tyre: 1, trig: 1, cam: 1, gfxQ: 1, fpsMode: 1, replayMode: 1, ctl: 1, sndStyle: 1, lang: 1, back: 1, color: 1, c1: 1, c2: 1, icon: 1, map: 1, helmet: 1, su: 1, set: 1, adj: 1, on: 1, champ: 1, kind: 1, f: 1, part: 1, k: 1 };
function trDeep(o, depth) {
  if (curLang() !== 'en' || depth > 7) return o;
  if (typeof o === 'string') return T(o);
  if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) o[i] = trDeep(o[i], depth + 1); return o; }
  if (o && typeof o === 'object') { for (var k in o) if (!I18N_SKIP[k] && Object.prototype.hasOwnProperty.call(o, k)) o[k] = trDeep(o[k], depth + 1); }
  return o;
}
// pantallas web y marcador: traduce los nodos de texto según se escriben
var I18N_OBS = null;
function i18nDom(root) {
  if (curLang() !== 'en') return;
  var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null), n;
  while ((n = w.nextNode())) { var v = n.nodeValue; if (v && /[a-záéíóúñ]{2}/i.test(v)) { var t = T(v); if (t !== v) n.nodeValue = t; } }
  if (root && root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll('[placeholder],[title]'), function (e) { ['placeholder', 'title'].forEach(function (a) { var v = e.getAttribute(a); if (v) { var t = T(v); if (t !== v) e.setAttribute(a, t); } }); });
}
function i18nStart() {
  if (I18N_OBS || curLang() !== 'en' || !window.MutationObserver) return;
  I18N_OBS = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      if (m.type === 'characterData') { var v = m.target.nodeValue, t = T(v); if (t !== v) m.target.nodeValue = t; }
      else for (var j = 0; j < m.addedNodes.length; j++) { var a = m.addedNodes[j]; if (a.nodeType === 3) { var v2 = a.nodeValue, t2 = T(v2); if (t2 !== v2) a.nodeValue = t2; } else if (a.nodeType === 1) i18nDom(a); }
    }
  });
  I18N_OBS.observe(document.body, { childList: true, characterData: true, subtree: true });
  i18nDom(document.body);
}
function i18nStop() { if (I18N_OBS) { I18N_OBS.disconnect(); I18N_OBS = null; } }
