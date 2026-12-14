// ===== Puente con la app nativa (Kotlin). Si no hay app nativa (navegador), no hace nada. =====
var NATIVE = typeof SlotNative !== 'undefined' ? SlotNative : null;
(function () {
  if (!NATIVE) return;
  document.documentElement.classList.add('native');
  // vibración con el motor háptico del móvil
  vibrate = function (ms) { if (S && S.vibe) try { NATIVE.vibrate(Math.round(ms)); } catch (e) { } };
  // copia espejo de la partida en el almacenamiento de la app (sobrevive a borrar los datos del WebView)
  var _save = save;
  save = function () { _save(); try { NATIVE.saveState(JSON.stringify(S)); } catch (e) { } };
  // si el WebView perdió la partida pero la app tiene copia, se restaura
  try {
    if (!localStorage.getItem(SAVE_KEY)) {
      var m = NATIVE.loadMirror();
      if (m && m.length > 2) localStorage.setItem(SAVE_KEY, m); // boot() la cargará
    }
  } catch (e) { }
})();
// la app nativa llama a esto al importar una copia de seguridad
window.nativeImportSave = function (json) {
  try { JSON.parse(json); localStorage.setItem(SAVE_KEY, json); location.reload(); return true; } catch (e) { return false; }
};
window.nativeSaveSummary = function () {
  return JSON.stringify({ money: S.money, season: S.season || 1, cars: Object.keys(S.owned).length, titles: Object.keys(S.results).filter(function (k) { return S.results[k] === 1; }).length, earned: S.earned || 0 });
};
function nativePhoto(dataUrl, name) {
  if (!NATIVE) return false;
  try { return NATIVE.savePhoto(dataUrl, name || 'SlotTycoon'); } catch (e) { return false; }
}
