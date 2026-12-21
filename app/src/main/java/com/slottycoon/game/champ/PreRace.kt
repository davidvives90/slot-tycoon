package com.slottycoon.game.champ

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.slottycoon.game.engine.jArr
import com.slottycoon.game.engine.jBool
import com.slottycoon.game.engine.jDbl
import com.slottycoon.game.engine.jGet
import com.slottycoon.game.engine.jInt
import com.slottycoon.game.engine.jStr
import com.slottycoon.game.ui.ChoiceChips
import com.slottycoon.game.ui.tr
import com.slottycoon.game.ui.rememberEngine
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonElement
import kotlin.math.roundToInt

/**
 * v6.16: ventana rápida antes de clasificar o de ir a la parrilla.
 * Previsión del tiempo por bloques de vueltas, neumático (seco/mojado) y, solo con repostaje, combustible.
 * Así no hace falta entrar en la puesta a punto en cada carrera.
 */
@Composable
fun PreRaceDialog(kind: String, onDismiss: () -> Unit, onGo: () -> Unit) {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    var tick by remember { mutableIntStateOf(0) }
    var d by remember { mutableStateOf<JsonElement?>(null) }
    LaunchedEffect(tick) { d = engine.call("preRace", kind) }
    fun set(k: String, v: Any) { scope.launch { engine.call("preRaceSet", k, v); tick++ } }
    val quali = kind == "quali"
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (quali) tr("Antes de clasificar") else tr("Antes de salir")) },
        text = {
            val x = d
            if (x == null) Text(tr("Cargando…")) else Column(Modifier.heightIn(max = 520.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                // v6.21: explicación la primera vez que aparece cada novedad
                if (x.jStr("tip").isNotEmpty()) Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(Color(0xFFFFF4CC)).padding(10.dp)) {
                    Text(tr(x.jStr("tip")), fontSize = 13.sp, color = Color(0xFF5A4300))
                }
                Text(x.jStr("track") + if (x.jInt("laps") > 0) " · ${x.jInt("laps")} " + tr("vueltas") else "", fontWeight = FontWeight.Bold)
                // previsión por bloques de vueltas
                Text(tr("Previsión"), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    x.jArr("blocks").forEach { b ->
                        val rain = b.jBool("rain")
                        Box(Modifier.weight(1f).clip(RoundedCornerShape(8.dp)).background(if (rain) Color(0xFF3F6FA8) else Color(0xFFFFE9A8)).padding(vertical = 6.dp), contentAlignment = Alignment.Center) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(if (rain) "🌧" else "☀️", fontSize = 18.sp)
                                Text(b.jStr("label"), fontSize = 10.sp, color = if (rain) Color.White else Color(0xFF5A4300), maxLines = 1)
                            }
                        }
                    }
                }
                Text(tr(x.jStr("forecast")), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (x.jStr("warn").isNotEmpty()) Text(tr(x.jStr("warn")), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFFC62828))
                // v6.21: cómo vienen los rivales
                x.jGet("rivals")?.let { rv ->
                    if (rv.jStr("summary").isNotEmpty()) {
                        Text(tr("Rivales"), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        Text(tr(rv.jStr("summary")), fontSize = 12.sp)
                        rv.jArr("list").forEach { r ->
                            val g = r.jDbl("gap")
                            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                                Text(r.jStr("name"), fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(0.4f), maxLines = 1)
                                Text(r.jStr("car"), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.weight(0.4f), maxLines = 1)
                                Text((if (g > 0) "+" else "") + g + " %", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = if (g < 0) Color(0xFFC62828) else if (g < 1.5) Color(0xFFB26A00) else Color(0xFF2E7D32))
                            }
                        }
                    }
                }
                // neumáticos
                val tyre = x.jStr("tyre")
                val wet = tyre == "I" || tyre == "W"
                Text(if (x.jBool("rally")) tr("☀ Seco · neumático de rally (siempre con surcos)") else tr("☀ Seco"), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                ChoiceChips(listOf("B" to tr("🔴 Blando"), "M" to tr("🟡 Medio"), "D" to tr("⚪ Duro")), if (wet) "" else tyre) { set("tyre", it) }
                if (!wet && x.jBool("grooveChoice")) ChoiceChips(listOf("slick" to tr("Slick"), "surcos" to tr("Con surcos")), if (x.jBool("groove")) "surcos" else "slick") { set("groove", it == "surcos") }
                if (x.jStr("rule").isNotEmpty()) Text("📋 " + tr(x.jStr("rule")), fontSize = 12.sp)
                val life = x.jGet("life")
                if (!wet && life != null && tyre.isNotEmpty()) Text(tr("Dura unas ${life.jInt(tyre)} vueltas hasta quedar al 10 %."), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(tr("🌧 Mojado"), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                ChoiceChips(listOf("I" to tr("🟢 Intermedio"), "W" to tr("🔵 Lluvia")), if (wet) tyre else "") { set("tyre", it) }
                if (x.jBool("twoComp")) Text(tr("📋 Carrera de dos compuestos: tienes que usar dos neumáticos de seco distintos (si no, +20 s)."), fontSize = 12.sp)
                if (x.jBool("qtyre")) Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(tr("Neumático de clasificación"), fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        Text(tr("+6 % de agarre en la vuelta rápida; se destroza en 2-3 vueltas."), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Switch(x.jBool("qOn"), { set("qtyre", it) })
                }
                // combustible: solo en carreras con repostaje
                if (x.jInt("tank") > 0 && x.jDbl("fuel") > 0) {
                    var f by remember(tick) { mutableFloatStateOf(x.jDbl("fuel").toFloat().coerceIn(0.4f, 1f)) }
                    Text(tr("⛽ Combustible de salida: ${(f * 100).roundToInt()} %"), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    Text(tr("Depósito lleno para ${x.jInt("tank")} vueltas. Menos carga: más ligero, pero paras antes."), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Slider(f, { f = it }, valueRange = 0.4f..1f, steps = 11, onValueChangeFinished = { set("fuel", (f * 20).roundToInt() / 20.0) })
                }
            }
        },
        confirmButton = { Button(onClick = onGo, enabled = d != null) { Text(if (quali) tr("Clasificar") else tr("¡A la parrilla!")) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text(tr("Cancelar")) } },
    )
}
