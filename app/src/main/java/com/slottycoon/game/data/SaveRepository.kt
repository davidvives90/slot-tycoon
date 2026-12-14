package com.slottycoon.game.data

import android.content.Context
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.io.File

/** Resumen de una partida, leído del JSON que guarda el motor del juego. */
data class SaveSummary(val money: Long, val season: Int, val cars: Int, val titles: Int)

/** Resultado de validar un archivo de copia de seguridad. */
sealed interface SaveParseResult {
    data class Valid(val json: String, val summary: SaveSummary) : SaveParseResult
    data object Invalid : SaveParseResult
}

/**
 * Copia espejo de la partida en el almacenamiento interno de la app.
 * El motor web la manda en cada guardado; se escribe como mucho una vez por segundo
 * y de forma atómica (archivo temporal + renombrado) para no corromperla nunca.
 */
class SaveRepository(context: Context) {
    private val file = File(context.filesDir, "save.json")
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val pending = MutableStateFlow<String?>(null)
    private val _latest = MutableStateFlow(readFile())
    val latest: StateFlow<String?> = _latest.asStateFlow()

    init {
        @OptIn(FlowPreview::class)
        scope.launch {
            pending.filterNotNull().debounce(WRITE_DEBOUNCE_MS).collect { writeAtomic(it) }
        }
    }

    /** Llamado desde el hilo del puente JavaScript: barato, no bloquea. */
    fun onGameSaved(json: String) {
        _latest.value = json
        pending.value = json
    }

    fun mirror(): String? = _latest.value

    /** Escribe ya (al importar, o antes de exportar) sin esperar al rebote. */
    suspend fun writeNow(json: String) = withContext(Dispatchers.IO) {
        _latest.value = json
        writeAtomic(json)
    }

    private fun readFile(): String? = runCatching { file.takeIf { it.exists() }?.readText() }.getOrNull()

    private fun writeAtomic(json: String) {
        runCatching {
            val tmp = File(file.parentFile, "save.json.tmp")
            tmp.writeText(json)
            if (!tmp.renameTo(file)) { file.writeText(json); tmp.delete() }
        }
    }

    companion object {
        private const val WRITE_DEBOUNCE_MS = 1_000L
        private val json = Json { ignoreUnknownKeys = true }

        fun parse(text: String): SaveParseResult {
            val obj = runCatching { json.parseToJsonElement(text).jsonObject }.getOrNull() ?: return SaveParseResult.Invalid
            if ("owned" !in obj || "money" !in obj) return SaveParseResult.Invalid
            return SaveParseResult.Valid(text, summarize(obj))
        }

        fun summarize(obj: JsonObject): SaveSummary {
            val money = obj["money"]?.jsonPrimitive?.doubleOrNull?.toLong() ?: 0L
            val season = obj["season"]?.jsonPrimitive?.intOrNull ?: 1
            val cars = (obj["owned"] as? JsonObject)?.size ?: 0
            val titles = (obj["results"] as? JsonObject)?.values?.count { it.jsonPrimitive.contentOrNull == "1" } ?: 0
            return SaveSummary(money, season, cars, titles)
        }
    }
}
