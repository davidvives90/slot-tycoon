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

    @JavascriptInterface
    fun openBackup() = onOpenBackup()

    @JavascriptInterface
    fun appVersion(): String = versionName

    companion object {
        const val JS_NAME = "SlotNative"
    }
}
