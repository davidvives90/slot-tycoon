package com.slottycoon.game.bridge

import android.webkit.JavascriptInterface
import com.slottycoon.game.data.PhotoSaver
import com.slottycoon.game.data.SaveRepository

/**
 * Lo que el motor web puede pedir a la app (objeto `SlotNative` en JavaScript).
 * Los métodos llegan en un hilo del WebView, no en el principal: nada de UI aquí directamente.
 */
class NativeBridge(
    private val saves: SaveRepository,
    private val haptics: Haptics,
    private val photos: PhotoSaver,
    private val versionName: String,
    private val onOpenBackup: () -> Unit,
    private val onNeedPhotoPermission: () -> Boolean,
    private val engine: com.slottycoon.game.engine.GameEngine,
    private val runOnMain: (Runnable) -> Unit,
    private val onShareFile: (java.io.File, String) -> Unit = { _, _ -> },
    private val cacheDir: java.io.File? = null,
    private val onShareText: (String) -> Unit = {},
) {
    @JavascriptInterface
    fun vibrate(ms: Int) = haptics.pulse(ms)

    @JavascriptInterface
    fun saveState(json: String) = saves.onGameSaved(json)

    @JavascriptInterface
    fun loadMirror(): String = saves.mirror().orEmpty()

    /** Devuelve false si no se pudo guardar (o si hace falta permiso en Android 9 o anterior). */
    @JavascriptInterface
    fun savePhoto(dataUrl: String, title: String): Boolean {
        if (photos.needsLegacyPermission() && !onNeedPhotoPermission()) return false
        return photos.save(dataUrl, title)
    }

    /** v6.10: vídeo del final de carrera (data URL webm) → archivo en caché → menú de compartir de Android. */
    @JavascriptInterface
    fun shareVideo(dataUrl: String, title: String): Boolean = runCatching {
        val dir = java.io.File(cacheDir ?: return false, "clips").apply { mkdirs() }
        dir.listFiles()?.forEach { it.delete() }
        val ext = if (dataUrl.startsWith("data:video/mp4")) "mp4" else "webm"
        val f = java.io.File(dir, "slot_racing_" + System.currentTimeMillis() + "." + ext)
        f.writeBytes(android.util.Base64.decode(dataUrl.substringAfter("base64,"), android.util.Base64.DEFAULT))
        runOnMain(Runnable { onShareFile(f, title) })
        true
    }.getOrDefault(false)

    /** v6.12: idioma elegido en el juego (es / en). */
    @JavascriptInterface
    fun setLang(l: String) { runOnMain(Runnable { com.slottycoon.game.ui.I18n.lang = if (l == "en") "en" else "es" }) }

    /** v6.10: compartir un texto (retos entre amigos). */
    @JavascriptInterface
    fun shareText(text: String) { runOnMain(Runnable { onShareText(text) }) }

    @JavascriptInterface
    fun openBackup() = onOpenBackup()

    @JavascriptInterface
    fun appVersion(): String = versionName

    /** Pantallas que ya están hechas en Compose. */
    @JavascriptInterface
    fun hasNativeScreen(name: String): Boolean = com.slottycoon.game.engine.NativeScreen.of(name) != null

    @JavascriptInterface
    fun openScreen(name: String) {
        val screen = com.slottycoon.game.engine.NativeScreen.of(name) ?: return
        runOnMain(Runnable { engine.open(screen) })
    }

    @JavascriptInterface
    fun setCatalog(json: String) = engine.onCatalog(json)

    /** Mensajes del juego mientras hay una pantalla nativa encima. */
    @JavascriptInterface
    fun toast(text: String) = engine.onToast(text)

    @JavascriptInterface
    fun message(text: String) = engine.onMessage(text)

    /** Empieza una sesión en pista: se quita la capa nativa. */
    @JavascriptInterface
    fun toWeb() { runOnMain(Runnable { engine.toWeb() }) }

    companion object {
        const val JS_NAME = "SlotNative"
    }
}
