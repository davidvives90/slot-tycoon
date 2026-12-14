package com.slottycoon.game.engine

import android.graphics.BitmapFactory
import android.util.Base64
import android.util.LruCache
import android.webkit.WebView
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import org.json.JSONObject
import kotlin.coroutines.resume

/**
 * Habla con el motor del juego que corre en el WebView. El motor es la fuente de verdad
 * del estado de la partida; las pantallas nativas leen de aquí y piden acciones.
 */
class GameEngine {
    private val json = Json { ignoreUnknownKeys = true; isLenient = true }
    private var webView: WebView? = null
    private val icons = LruCache<String, ImageBitmap>(60)

    private val _catalog = MutableStateFlow(Catalog())
    val catalog: StateFlow<Catalog> = _catalog.asStateFlow()

    private val _state = MutableStateFlow(GameState())
    val state: StateFlow<GameState> = _state.asStateFlow()

    private val _screen = MutableStateFlow<NativeScreen?>(null)
    val screen: StateFlow<NativeScreen?> = _screen.asStateFlow()

    fun attach(view: WebView) { webView = view }
    fun detach() { webView = null }

    /** Lo llama el motor (hilo del puente) al arrancar. */
    fun onCatalog(text: String) {
        runCatching { json.decodeFromString(Catalog.serializer(), text) }.onSuccess { _catalog.value = it }
    }

    private var shopReturn: NativeScreen? = null
    /** Clase con la que abrir el concesionario (desde un campeonato sin coche válido). */
    var dealerPreset: String? = null

    fun open(screen: NativeScreen) {
        val prev = _screen.value
        // desde la puesta a punto no se cambia el regreso del taller: si no, taller y reglajes se devolvían el uno al otro sin fin
        if (screen == NativeScreen.SHOP && prev != null && prev != NativeScreen.SHOP && prev != NativeScreen.SETUP) shopReturn = prev
        if (prev != screen) icons.evictAll()
        _screen.value = screen
    }

    /** Atrás desde una pantalla nativa: el taller vuelve a donde estabas; el resto, al menú principal. */
    fun close() {
        val cur = _screen.value ?: return
        if (cur == NativeScreen.HOME) return
        val target = if (cur == NativeScreen.SHOP) shopReturn?.key ?: "home" else "home"
        webView?.evaluateJavascript("nativeGo(" + JSONObject.quote(target) + ")", null)
    }

    suspend fun refresh() {
        val raw = eval("nativeState()") ?: return
        runCatching { json.decodeFromString(GameState.serializer(), raw) }.onSuccess { _state.value = it }
    }

    suspend fun action(name: String, carId: Int): ActionResult? {
        val raw = eval("nativeAction(" + JSONObject.quote(name) + "," + carId + ")") ?: return null
        val result = runCatching { json.decodeFromString(ActionResult.serializer(), raw) }.getOrNull() ?: return null
        _state.value = result.state
        if (name == "sell" || name == "buy") icons.evictAll()
        return result
    }

    suspend fun shop(): ShopState? = eval("nativeShop()")?.let { raw -> runCatching { json.decodeFromString(ShopState.serializer(), raw) }.getOrNull() }

    suspend fun shopAction(action: String, key: String): ShopResult? {
        val raw = eval("nativeShopAction(" + JSONObject.quote(action) + "," + JSONObject.quote(key) + ")") ?: return null
        val r = runCatching { json.decodeFromString(ShopResult.serializer(), raw) }.getOrNull() ?: return null
        _state.value = _state.value.copy(money = r.shop.money)
        return r
    }

    suspend fun champ(): ChampView? = eval("nativeChamp()")?.let { raw -> runCatching { json.decodeFromString(ChampView.serializer(), raw) }.getOrNull() }
    suspend fun result(): ResultView? = eval("nativeResult()")?.let { raw -> runCatching { json.decodeFromString(ResultView.serializer(), raw) }.getOrNull() }

    suspend fun champs(): ChampsState? = eval("nativeChamps()")?.let { raw -> runCatching { json.decodeFromString(ChampsState.serializer(), raw) }.getOrNull() }

    /** Inscribirse, continuar, crear… El motor decide a qué pantalla se va (nativa o la pista). */
    suspend fun champAction(action: String, id: String = ""): Boolean {
        return eval("nativeChampAction(" + JSONObject.quote(action) + "," + JSONObject.quote(id) + ")") == "true"
    }

    /** Acción de campeonato que devuelve un texto (eventos entre carreras). */
    suspend fun champEvent(action: String): String = eval("nativeChampAction(" + JSONObject.quote(action) + ",'')")
        ?.let { runCatching { json.decodeFromString<String>(it) }.getOrNull() }.orEmpty()

    /** Llamada genérica a la API del motor para pantallas nativas (NATIVE_API en native.js). */
    suspend fun call(fn: String, vararg args: Any?): JsonElement? {
        val a = args.joinToString("") { "," + jsArg(it) }
        val raw = eval("nativeCall(" + JSONObject.quote(fn) + a + ")") ?: return null
        return runCatching { json.parseToJsonElement(raw) }.getOrNull()
    }

    /** Navega a otra pantalla del juego (nativa si existe). */
    suspend fun go(screen: String, opts: String = "null") {
        val native = NativeScreen.of(screen) != null || screen == "setupBack"
        if (!native) _screen.value = null
        eval("nativeGo(" + JSONObject.quote(screen) + "," + opts + ")")
    }

    /** Atrás desde una pantalla nativa: al menú principal. */
    suspend fun back() { eval("nativeBack()") }

    /** El juego pasa a la pista: se quita la capa nativa. */
    fun toWeb() { _screen.value = null }

    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 8)
    val messages: SharedFlow<String> = _messages.asSharedFlow()
    private val _toasts = MutableSharedFlow<String>(extraBufferCapacity = 8)
    val toasts: SharedFlow<String> = _toasts.asSharedFlow()
    fun onMessage(text: String) { _messages.tryEmit(text) }
    fun onToast(text: String) { _toasts.tryEmit(text) }

    private fun jsArg(v: Any?): String = when (v) {
        null -> "null"
        is String -> JSONObject.quote(v)
        is Number, is Boolean -> v.toString()
        is JsonElement -> v.toString()
        else -> JSONObject.quote(v.toString())
    }

    /** Cierra la pantalla nativa y abre una del juego web (taller, personalizar, ocasión…). */
    suspend fun openWeb(screen: String, opts: String = "{}") {
        _screen.value = null
        eval("nativeOpenWeb(" + JSONObject.quote(screen) + "," + opts + ")")
    }

    suspend fun carIcon(carId: Int, width: Int, height: Int): ImageBitmap? {
        val key = "$carId:$width:$height"
        icons.get(key)?.let { return it }
        val raw = eval("nativeCarIcon($carId,$width,$height)") ?: return null
        val dataUrl = runCatching { json.decodeFromString<String>(raw) }.getOrNull() ?: return null
        val bmp = withContext(Dispatchers.Default) {
            runCatching {
                val bytes = Base64.decode(dataUrl.substringAfter("base64,"), Base64.DEFAULT)
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()
            }.getOrNull()
        } ?: return null
        icons.put(key, bmp)
        return bmp
    }

    /** Ejecuta JavaScript en el motor y devuelve el resultado como JSON (null si falla). */
    private suspend fun eval(script: String): String? = withContext(Dispatchers.Main) {
        val view = webView ?: return@withContext null
        suspendCancellableCoroutine { cont ->
            view.evaluateJavascript("(function(){try{return $script;}catch(e){return null;}})()") { result ->
                cont.resume(result?.takeIf { it != "null" && it.isNotEmpty() })
            }
        }
    }
}
