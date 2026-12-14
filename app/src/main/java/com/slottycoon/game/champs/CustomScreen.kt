package com.slottycoon.game.champs

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.slottycoon.game.engine.*
import com.slottycoon.game.ui.*
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

/** Creador de campeonatos a tu gusto. */
@Composable
fun CustomRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    val rpc = rememberRpc { call("custom") }
    var catOpen by remember { mutableStateOf(false) }
    fun set(k: String, v: Any) { scope.launch { engine.call("customSet", k, v); rpc.reload() } }
    GameScreenScaffold("Crear campeonato", rememberMoney(), snackbar, { scope.launch { engine.go("champs") } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        val cf = d.jGet("cf")
        val v = d.jGet("value")
        val picked = cf.jArr("tracks").size
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                var name by remember { mutableStateOf(cf.jStr("name")) }
                OutlinedTextField(name, { name = it.take(32); scope.launch { engine.call("customSet", "name", name) } }, label = { Text("Nombre") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            }
            item {
                SettingCard("Coches", d.jStr("catName"), trailing = { TextButton(onClick = { catOpen = true }) { Text("Cambiar") } })
            }
            item {
                SettingCard("Tipo de pista") {
                    ChoiceChips(listOf(false to "Analógica, 4 carriles", true to "Digital, 2 carriles"), cf.jBool("digital")) { set("digital", it) }
                }
            }
            item {
                SettingCard("Rivales") { ChoiceChips(d.jArr("diffs").map { it.jStr("id") to it.jStr("label") }, cf.jStr("diff")) { set("diff", it) } }
            }
            item {
                var laps by remember(cf) { mutableFloatStateOf(cf.jInt("laps").toFloat()) }
                SettingCard("Vueltas por carrera: ${laps.roundToInt()}") {
                    Slider(laps, { laps = it }, valueRange = 3f..20f, steps = 16, onValueChangeFinished = { set("laps", laps.roundToInt()) })
                }
            }
            item {
                SettingCard("Meteo") {
                    ChoiceChips(listOf("dry" to "☀️ Seco", "mix" to "Aleatorio", "rain" to "🌧 Lluvia"), cf.jStr("weather")) { set("weather", it) }
                    ChoiceChips(listOf("day" to "🌤 Mañana", "dusk" to "🌇 Tarde", "mix" to "Aleatorio", "night" to "🌙 Noche"), cf.jStr("light")) { set("light", it) }
                }
            }
            item {
                SettingCard("Reglas") {
                    if (!cf.jBool("digital")) Row(verticalAlignment = Alignment.CenterVertically) { Text("Sin imán", Modifier.weight(1f)); Switch(cf.jBool("noMag"), { set("noMag", it) }) }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Repostajes obligatorios")
                            if (cf.jBool("fuel")) Text("Depósito para ${d.jInt("tank")} vueltas", fontSize = 12.sp, color = Pit.Fog)
                        }
                        Switch(cf.jBool("fuel"), { set("fuel", it) })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Amistoso")
                            Text("Sin inscripción ni premios", fontSize = 12.sp, color = Pit.Fog)
                        }
                        Switch(cf.jBool("friendly"), { set("friendly", it) })
                    }
                }
            }
            item {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.5f)) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        if (cf.jBool("friendly")) Text("Amistoso: sin inscripción ni premios.", color = Pit.Fog)
                        else {
                            KeyValue("Inscripción", formatMoney(v.jDbl("fee")))
                            KeyValue("Premio por carrera (1º a 4º)", d.jArr("prizes").joinToString(" / ") { formatMoney(it.jNum) }, Pit.Gold)
                            KeyValue("Premio final (podio)", d.jArr("bonuses").joinToString(" / ") { formatMoney(it.jNum) }, Pit.Gold)
                        }
                    }
                }
            }
            item { SectionTitle("Circuitos ($picked de 8, en orden)") }
            item { Text("Toca para añadir o quitar. Cada circuito se amplía o se reduce para que la vuelta dure lo que pide la clase: unos 14 s con clásicos y unos 19 s con fórmulas.", fontSize = 12.sp, color = Pit.Fog) }
            items(d.jArr("tracks"), key = { it.jStr("id") }) { t ->
                val order = t.jInt("order")
                val ok = t.jBool("ok")
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp))
                        .background(if (order > 0) Pit.Red.copy(alpha = 0.18f) else Pit.Panel)
                        .clickable(enabled = ok || order > 0) { scope.launch { engine.call("customTrack", t.jStr("id")); rpc.reload() } }
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(Modifier.size(26.dp).clip(CircleShape).background(if (order > 0) Pit.Red else Color(0xFF23415F)), contentAlignment = Alignment.Center) {
                        Text(if (order > 0) "$order" else "", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                    Text((if (t.jBool("real")) "🌍 " else "") + t.jStr("name"), Modifier.weight(1f).padding(start = 10.dp), color = if (ok) Color.White else Pit.Fog, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(t.jStr("info"), fontSize = 12.sp, color = Pit.Fog)
                }
            }
            item {
                RaceButton("Crear campeonato", {
                    scope.launch {
                        val err = engine.call("customCreate").jText
                        if (err.isNotEmpty()) snackbar.showSnackbar(err) else engine.go("champs")
                    }
                }, Modifier.fillMaxWidth(), enabled = picked >= 2)
            }
            item { Spacer(Modifier.height(16.dp)) }
        }
        if (catOpen) AlertDialog(
            onDismissRequest = { catOpen = false },
            confirmButton = { TextButton(onClick = { catOpen = false }) { Text("Cerrar") } },
            title = { Text("¿Con qué coches?") },
            text = {
                LazyColumn(Modifier.heightIn(max = 460.dp)) {
                    d.jArr("cats").forEach { c ->
                        item(key = c.jStr("id")) {
                            Text(c.jStr("name"), fontWeight = FontWeight.Bold, color = Pit.Gold,
                                modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).clickable { catOpen = false; set("cat", c.jStr("id")) }.padding(vertical = 10.dp, horizontal = 6.dp))
                        }
                        items(c.jArr("models"), key = { it.jStr("id") }) { m ->
                            Text("Solo " + m.jStr("name"), fontSize = 14.sp,
                                modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).clickable { catOpen = false; set("cat", m.jStr("id")) }.padding(vertical = 7.dp, horizontal = 18.dp))
                        }
                    }
                }
            },
        )
    }
}
