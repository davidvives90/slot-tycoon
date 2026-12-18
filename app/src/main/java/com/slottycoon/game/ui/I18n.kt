package com.slottycoon.game.ui

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONObject
import java.util.Locale

/**
 * v6.12: idiomas. Los textos de la app están en español; en inglés se traducen al mostrarlos con [tr],
 * usando el mismo diccionario que el motor del juego (assets/lang_en.json): frase exacta y, si no, frases
 * conocidas dentro del texto (para los que llevan números o nombres metidos).
 */
object I18n {
    var lang by mutableStateOf(if (Locale.getDefault().language in setOf("es", "ca", "gl", "eu")) "es" else "en")
    private var map: Map<String, String> = emptyMap()
    private var frag: Regex? = null
    private var words: Regex? = null
    private val memo = HashMap<String, String>()

    fun load(context: Context) {
        runCatching {
            val o = JSONObject(context.assets.open("lang_en.json").bufferedReader().use { it.readText() })
            val m = HashMap<String, String>(o.length() * 2)
            o.keys().forEach { k -> m[k] = o.getString(k) }
            map = m
            val fr = m.keys.filter { it.length >= 6 && Regex("\\S\\s+\\S|[.,:;!?)]").containsMatchIn(it) && Regex("[A-Za-zÁÉÍÓÚáéíóúñ]{2}").containsMatchIn(it) }.sortedByDescending { it.length }
            frag = if (fr.isEmpty()) null else Regex(fr.joinToString("|") { Regex.escape(it) })
            val ws = m.keys.filter { Regex("^[a-záéíóúñ]{5,}$").matches(it) || Regex("^[A-ZÁÉÍÓÚ][a-záéíóúñ]{3,}$").matches(it) || Regex("^[A-ZÁÉÍÓÚÑ]{4,}\\.?$").matches(it) }.sortedByDescending { it.length }
            words = if (ws.isEmpty()) null else Regex("(^|[^A-Za-zÁÉÍÓÚáéíóúñÑ])(" + ws.joinToString("|") { Regex.escape(it) } + ")(?=$|[^A-Za-zÁÉÍÓÚáéíóúñÑ])")
        }
    }

    fun translate(s: String): String {
        if (lang != "en" || s.isEmpty()) return s
        map[s]?.let { return it }
        val t = s.trim(); if (t != s) map[t]?.let { return s.replace(t, it) }
        memo[s]?.let { return it }
        var out = frag?.replace(s) { m -> map[m.value] ?: m.value } ?: s
        out = words?.replace(out) { m -> m.groupValues[1] + (map[m.groupValues[2]] ?: m.groupValues[2]) } ?: out
        out = out.replace(Regex("(\\d) de (\\d)"), "$1 of $2").replace(Regex("(\\d)º")) { m -> val n = m.groupValues[1]; n + when (n) { "1" -> "st"; "2" -> "nd"; "3" -> "rd"; else -> "th" } }
        if (memo.size > 4000) memo.clear()
        memo[s] = out
        return out
    }
}

/** Traduce un texto de la interfaz al idioma elegido (en español lo devuelve tal cual). */
fun tr(s: String): String = I18n.translate(s)
