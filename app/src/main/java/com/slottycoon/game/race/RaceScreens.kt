package com.slottycoon.game.race

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.slottycoon.game.engine.*
import com.slottycoon.game.ui.*
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.math.roundToInt

/** Hora del día: cambia la luz de toda la pista. */
val TOD = listOf("day" to tr("🌤 Mañana"), "dusk" to tr("🌇 Tarde"), "night" to tr("🌙 Noche"))

/** Circuito con su dibujo y un botón para cambiarlo. */
@Composable
private fun TrackCard(track: JsonElement?, record: String, onChange: () -> Unit) {
    PitCard(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).clickable(onClick = onChange)) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(tr("Circuito"), fontSize = 12.sp, color = Pit.Fog)
                Text(track.jStr("name"), style = MaterialTheme.typography.titleLarge, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(track.jStr("info"), fontSize = 12.sp, color = Pit.Fog, maxLines = 2, overflow = TextOverflow.Ellipsis)
                if (record.isNotEmpty()) Text(tr("Récord $record"), fontSize = 13.sp, color = Pit.Gold)
                Text(tr("Cambiar ▾"), fontSize = 13.sp, color = Pit.Braid)
            }
            TrackMap(track.jPoints("map"), Modifier.size(104.dp))
        }
    }
}

@Composable
private fun LaneChips(lanes: List<JsonElement>, selected: Int, onPick: (Int) -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        lanes.forEach { l ->
            val on = l.jInt("id") == selected
            val c = parseHex(l.jStr("color"))
            Box(
                Modifier.weight(1f).heightIn(min = 44.dp).clip(RoundedCornerShape(12.dp))
                    .background(if (on) c.copy(alpha = 0.35f) else Pit.Panel)
                    .border(if (on) 2.dp else 1.dp, if (on) c else Color(0xFFD3DDE8), RoundedCornerShape(12.dp))
                    .clickable { onPick(l.jInt("id")) },
                contentAlignment = Alignment.Center,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(10.dp).clip(CircleShape).background(c))
                    Text(" " + l.jStr("name"), fontWeight = if (on) FontWeight.Bold else FontWeight.Normal, fontSize = 14.sp)
                }
            }
        }
    }
}

private fun copyAndShare(ctx: Context, code: String) {
    (ctx.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager)?.setPrimaryClip(ClipData.newPlainText(tr("Fantasma Slot Racing"), code))
    val send = Intent(Intent.ACTION_SEND).apply { type = "text/plain"; putExtra(Intent.EXTRA_TEXT, code) }
    runCatching { ctx.startActivity(Intent.createChooser(send, tr("Compartir fantasma")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
}

// ---------- Entrenamiento ----------
@Composable
fun PracticeRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val ctx = LocalContext.current
    val snackbar = remember { SnackbarHostState() }
    var req by remember { mutableStateOf(buildJsonObject { }) }
    val rpc = rememberRpc(req) { call("practice", req) }
    var picking by remember { mutableStateOf(false) }
    var importing by remember { mutableStateOf(false) }
    GameScreenScaffold(tr("Entrenar"), rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        val car = d.jGet("car")
        if (car == null) {
            Column(mod.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(tr("Necesitas un coche para entrenar."), style = MaterialTheme.typography.titleMedium)
                RaceButton(tr("Ir al concesionario"), { scope.launch { engine.go("dealer") } }, Modifier.fillMaxWidth())
            }
            return@GameScreenScaffold
        }
        val tid = d.jStr("tid"); val lane = d.jInt("lane"); val nm = d.jBool("nm"); val rain = d.jBool("rain"); val tod = d.jStr("tod").ifEmpty { "day" }
        val digital = d.jGet("track").jBool("digital")
        fun update(t: String = tid, l: Int = lane, n: Boolean = nm, r: Boolean = rain, ni: String = tod) {
            req = buildJsonObject { put("tid", t); put("lane", l); put("nm", n); put("rain", r); put("tod", ni) }
        }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            // v6.14: disciplina (circuito, tramo de rally o dragster)
            item {
                ChoiceChips(listOf("circuito" to tr("🏁 Circuito"), "rally" to tr("🏔 Rally"), "drag" to tr("🚦 Dragster")), d.jStr("disc").ifEmpty { "circuito" }) { req = buildJsonObject { put("disc", it); put("rain", rain); put("tod", tod) } }
            }
            if (d.jStr("discHelp").isNotEmpty()) item { Text(d.jStr("discHelp"), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            item { TrackCard(d.jGet("track"), d.jStr("record")) { picking = true } }
            item {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CarIcon(car.jInt("id"), engine::carIcon)
                            Text(car.jStr("name"), style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(start = 10.dp).weight(1f))
                            OutlinedButton(onClick = { scope.launch { engine.go("setup", "{\"back\":\"practice\",\"tid\":\"$tid\"}") } }, contentPadding = PaddingValues(horizontal = 12.dp)) { Text(tr("⚙ Reglajes")) }
                        }
                        StatBars(car.jInts("bars"))
                    }
                }
            }
            item {
                SettingCard(tr("Récords por carril"), if (d.jInt("trap") > 0) tr("Speed trap del circuito: ${d.jInt("trap")} km/h") else tr("Al final de la recta más larga hay un speed trap que mide tu punta.")) {
                    d.jArr("laneRecs").forEach { r ->
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp)) {
                            Box(Modifier.size(10.dp).clip(CircleShape).background(parseHex(r.jStr("color"))))
                            Text(" " + r.jStr("name"), Modifier.width(90.dp), fontSize = 13.sp)
                            if (r.jStr("t").isEmpty()) Text(tr("Sin vuelta"), fontSize = 13.sp, color = Pit.Fog)
                            else {
                                Text(r.jStr("t"), fontWeight = FontWeight.Bold, fontSize = 14.sp, modifier = Modifier.width(64.dp))
                                Text(tr("media ${r.jInt("avg")} · punta ${r.jInt("top")} km/h"), fontSize = 12.sp, color = Pit.Fog, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                        }
                    }
                }
            }
            item { SectionTitle(tr("Carril")) }
            item { LaneChips(d.jArr("lanes"), lane) { update(l = it) } }
            item {
                SettingCard(tr("Condiciones")) {
                    if (!digital) Row(verticalAlignment = Alignment.CenterVertically) { Text(tr("Sin imán"), Modifier.weight(1f)); Switch(nm, { update(n = it) }) }
                    Row(verticalAlignment = Alignment.CenterVertically) { Text(tr("🌧 Lluvia"), Modifier.weight(1f)); Switch(rain, { update(r = it) }) }
                    ChoiceChips(TOD, tod) { update(ni = it) }
                }
            }
            item {
                val gh = d.jGet("ghost")
                SettingCard(tr("Fantasma"), if (gh == null) tr("Corre una vuelta y la mejor se queda como fantasma contra el que competir.") else "${gh.jStr("t")} con ${gh.jStr("car")}" + if (gh.jBool("imported")) " (importado)" else "") {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (gh != null) {
                            OutlinedButton(onClick = {
                                scope.launch {
                                    val code = engine.call("practiceAction", "share", buildJsonObject { put("tid", tid); put("lane", lane); put("nm", nm) }).jText
                                    if (code.isNotEmpty()) { copyAndShare(ctx, code); snackbar.showSnackbar(tr("Código copiado")) }
                                }
                            }, Modifier.weight(1f)) { Text(tr("Compartir")) }
                            TextButton(onClick = { scope.launch { engine.call("practiceAction", "delGhost", buildJsonObject { put("tid", tid); put("lane", lane) }); rpc.reload() } }) { Text(tr("Borrar"), color = Color(0xFFD93025)) }
                        }
                        OutlinedButton(onClick = { importing = true }, Modifier.weight(1f)) { Text(tr("Importar")) }
                    }
                }
            }
            item {
                RaceButton(tr("¡A pista!"), {
                    scope.launch { engine.call("practiceAction", "start", buildJsonObject { put("tid", tid); put("lane", lane); put("nm", nm); put("rain", rain); put("tod", tod) }) }
                }, Modifier.fillMaxWidth())
            }
            item { Spacer(Modifier.height(16.dp)) }
        }
        if (picking) TrackPickerDialog(current = tid, onPick = { picking = false; update(t = it, l = if (lane > 1) 1 else lane) }, onDismiss = { picking = false })
    }
    if (importing) {
        var code by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { importing = false },
            title = { Text(tr("Importar fantasma")) },
            text = { OutlinedTextField(code, { code = it }, label = { Text(tr("Código SLOT1:…")) }, minLines = 3, modifier = Modifier.fillMaxWidth()) },
            confirmButton = {
                Button(onClick = {
                    importing = false
                    scope.launch {
                        val r = engine.call("practiceAction", "import", buildJsonObject { put("code", code.trim()) })
                        if (r == null || r.jStr("tid").isEmpty()) snackbar.showSnackbar(tr("Código no válido"))
                        else {
                            req = buildJsonObject { put("tid", r.jStr("tid")); put("lane", r.jInt("lane")); put("nm", r.jBool("nm")) }
                            snackbar.showSnackbar(tr("Fantasma importado: ${r.jStr("t")}"))
                        }
                    }
                }) { Text(tr("Importar")) }
            },
            dismissButton = { TextButton(onClick = { importing = false }) { Text(tr("Cancelar")) } },
        )
    }
}

// ---------- Carrera rápida ----------
@Composable
fun QuickRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    val rpc = rememberRpc { call("quick") }
    var car by remember { mutableIntStateOf(-1) }
    var tid by remember { mutableStateOf("judia") }
    var laps by remember { mutableIntStateOf(5) }
    var diff by remember { mutableStateOf("normal") }
    var rain by remember { mutableStateOf(false) }
    var tod by remember { mutableStateOf("day") }
    var nm by remember { mutableStateOf(false) }
    var picking by remember { mutableStateOf(false) }
    var carPicking by remember { mutableStateOf(false) }
    val d = rpc.data
    LaunchedEffect(d) {
        val last = d.jGet("last")
        if (d != null) {
            if (last != null) { car = last.jInt("car"); tid = last.jStr("tid"); laps = last.jInt("laps"); diff = last.jStr("diff"); rain = last.jBool("rain"); tod = last.jStr("tod").ifEmpty { "day" }; nm = last.jBool("nm") }
            else car = d.jInt("active").takeIf { it >= 0 } ?: d.jArr("cars").firstOrNull()?.jInt("id") ?: -1
        }
    }
    val track = rememberRpc(tid) { call("trackMap", tid) }.data
    GameScreenScaffold(tr("Carrera rápida"), rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        if (d == null) return@GameScreenScaffold
        val cars = d.jArr("cars")
        if (cars.isEmpty()) {
            Column(mod.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(tr("Necesitas un coche."), style = MaterialTheme.typography.titleMedium)
                RaceButton(tr("Ir al concesionario"), { scope.launch { engine.go("dealer") } }, Modifier.fillMaxWidth())
            }
            return@GameScreenScaffold
        }
        val sel = cars.firstOrNull { it.jInt("id") == car } ?: cars.first()
        val digital = track.jBool("digital")
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item { Text(tr("Una carrera suelta contra rivales con tu mismo tipo de coche. Sin premio ni desgaste del campeonato: solo por diversión."), fontSize = 13.sp, color = Pit.Fog) }
            item {
                PitCard(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).clickable { carPicking = true }) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CarIcon(sel.jInt("id"), engine::carIcon)
                            Column(Modifier.weight(1f).padding(start = 10.dp)) {
                                Text(sel.jStr("name"), style = MaterialTheme.typography.titleSmall)
                                Text("Clase ${sel.jStr("clsName")}", fontSize = 12.sp, color = Pit.Fog)
                            }
                            if (cars.size > 1) Text(tr("Cambiar ▾"), fontSize = 13.sp, color = Pit.Braid)
                        }
                        StatBars(sel.jInts("bars"))
                    }
                }
            }
            item { TrackCard(track, "") { picking = true } }
            item {
                SettingCard("Vueltas: $laps") {
                    Slider(laps.toFloat(), { laps = it.roundToInt() }, valueRange = 1f..15f, steps = 13)
                }
            }
            item {
                SettingCard(tr("Rivales")) {
                    ChoiceChips(d.jArr("diffs").map { it.jStr("id") to it.jStr("label") }, diff) { diff = it }
                }
            }
            item {
                SettingCard(tr("Condiciones")) {
                    if (!digital) Row(verticalAlignment = Alignment.CenterVertically) { Text(tr("Sin imán"), Modifier.weight(1f)); Switch(nm, { nm = it }) }
                    Row(verticalAlignment = Alignment.CenterVertically) { Text(tr("🌧 Lluvia"), Modifier.weight(1f)); Switch(rain, { rain = it }) }
                    ChoiceChips(TOD, tod) { tod = it }
                }
            }
            item {
                RaceButton(tr("¡A la parrilla!"), {
                    scope.launch {
                        engine.call("quickStart", buildJsonObject {
                            put("car", sel.jInt("id")); put("tid", tid); put("laps", laps); put("diff", diff)
                            put("rain", rain); put("tod", tod); put("nm", nm && !digital)
                        })
                    }
                }, Modifier.fillMaxWidth())
            }
            item { Spacer(Modifier.height(16.dp)) }
        }
    }
    if (picking) TrackPickerDialog(current = tid, onPick = { tid = it; picking = false }, onDismiss = { picking = false })
    if (carPicking) AlertDialog(
        onDismissRequest = { carPicking = false },
        confirmButton = { TextButton(onClick = { carPicking = false }) { Text(tr("Cerrar")) } },
        title = { Text(tr("Elige coche")) },
        text = {
            LazyColumn(Modifier.heightIn(max = 460.dp)) {
                d.jArr("cars").forEach { c ->
                    item(key = c.jInt("id")) {
                        Row(
                            Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).clickable { car = c.jInt("id"); carPicking = false }.padding(6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            CarIcon(c.jInt("id"), engine::carIcon, width = 64.dp, height = 38.dp)
                            Column(Modifier.padding(start = 10.dp)) {
                                Text(c.jStr("name"), fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text("Clase ${c.jStr("clsName")}", fontSize = 12.sp, color = Pit.Fog)
                            }
                        }
                    }
                }
            }
        },
    )
}

// ---------- Puesta a punto ----------
@Composable
fun SetupRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    var tid by remember { mutableStateOf("") }
    val rpc = rememberRpc(tid) { call("setup", tid) }
    var picking by remember { mutableStateOf(false) }
    val back: () -> Unit = { scope.launch { engine.go("setupBack") } }
    androidx.activity.compose.BackHandler(onBack = back)
    GameScreenScaffold(tr("Puesta a punto"), rememberMoney(), snackbar, back) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        if (!d.jBool("ok")) return@GameScreenScaffold
        val cur = d.jStr("tid")
        val su = d.jGet("su")
        fun set(k: String, v: Any) { scope.launch { engine.call("setupSet", cur, k, v); rpc.reload() } }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                SettingCard("Circuito: " + d.jStr("track") + if (d.jBool("saved")) " ✓" else "", tr("Los reglajes se guardan para este coche en este circuito."), trailing = {
                    OutlinedButton(onClick = { picking = true }) { Text(tr("Cambiar")) }
                })
            }
            item {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CarIcon(d.jGet("car").jInt("id"), engine::carIcon)
                            Text(d.jGet("car").jStr("name"), style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(start = 10.dp))
                        }
                        StatBars(d.jInts("bars"))
                    }
                }
            }
            val est = d.jGet("est")
            if (est != null) item {
                SettingCard(est.jStr("type"), est.jStr("typeDesc") + tr("\nVuelta estimada con este reglaje: ") + est.jStr("lap"))
            }
            fun estOf(k: String) = est?.jStr(k)?.takeIf { it.isNotEmpty() }?.let { "\n👉 $it" } ?: ""
            item { StepCard(tr("Altura del imán"), tr("Más bajo: más agarre y frenada, pero frena el coche en recta. Sin efecto en campeonatos sin imán.") + estOf("mag"), tr("Alto"), tr("Bajo"), su.jInt("mag")) { set("mag", it) } }
            item { StepCard(tr("Relación piñón / corona"), tr("Corta: sale disparado de las curvas. Larga: más punta en las rectas.") + estOf("gear"), tr("Corta"), tr("Larga"), su.jInt("gear")) { set("gear", it) } }
            // v6.15: alerones (GT, prototipos, fórmulas, rally y dragster)
            if (d.jStr("wings") == "ok") {
                item { StepCard(tr("Alerón delantero"), tr("Alto: entra mejor en curva, pero la cola se va antes. Bajo: más punta."), tr("Bajo"), tr("Alto"), su.jInt("wf")) { set("wf", it) } }
                item { StepCard(tr("Alerón trasero"), tr("Alto: más apoyo atrás, derrapa menos y aguanta más cruzado. Bajo: más velocidad punta."), tr("Bajo"), tr("Alto"), su.jInt("wr")) { set("wr", it) } }
            } else if (d.jStr("wingsLock").isNotEmpty()) item { Text("🔒 " + tr(d.jStr("wingsLock")), fontSize = 12.sp, color = Pit.Fog) }
            item {
                // v6.13: seco (slick o con surcos) y mojado separados; toda la explicación detrás de «?»
                val fc = d.jStr("forecast")
                val rally = d.jStr("tyreFam") == "rally"
                val rule = d.jStr("tyreRule")
                var help by remember { mutableStateOf(false) }
                val tyre = su.jStr("tyre")
                val wet = tyre == "I" || tyre == "W"
                val lf = d.jGet("tyreLife")
                SettingCard(tr("Neumático de salida"), listOfNotNull(fc.takeIf { it.isNotEmpty() }?.let { tr("Previsión: $it") }, rule.takeIf { it.isNotEmpty() }?.let { "📋 " + tr(it) }).joinToString("\n"),
                    trailing = { OutlinedButton(onClick = { help = true }, contentPadding = PaddingValues(0.dp), modifier = Modifier.size(36.dp)) { Text("?", fontWeight = FontWeight.Black) } }) {
                    Text(if (rally) tr("☀ Seco · neumático de rally (siempre con surcos)") else tr("☀ Seco"), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    ChoiceChips(listOf("B" to tr("🔴 Blando"), "M" to tr("🟡 Medio"), "D" to tr("⚪ Duro")), if (wet) "" else tyre) { set("tyre", it) }
                    if (!wet && !rally && rule.isEmpty()) ChoiceChips(listOf("slick" to tr("Slick"), "surcos" to tr("Con surcos")), if (d.jBool("groove")) "surcos" else "slick") { set("groove", it == "surcos") }
                    if (!wet && lf != null && tyre.isNotEmpty()) Text(tr("Dura unas ${lf.jInt(tyre)} vueltas hasta quedar al 10 %."), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(tr("🌧 Mojado"), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    ChoiceChips(listOf("I" to tr("🟢 Intermedio"), "W" to tr("🔵 Lluvia")), if (wet) tyre else "") { set("tyre", it) }
                }
                if (help) AlertDialog(
                    onDismissRequest = { help = false },
                    title = { Text(tr("Neumáticos")) },
                    text = {
                        Column(Modifier.heightIn(max = 460.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(tr("☀ SECO"), fontWeight = FontWeight.Black)
                            Text(tr("Blando: +3 % de agarre, pero en 5 vueltas queda al 10 %. Medio: dura unas 8 vueltas. Duro: −2 % de agarre y aguanta unas 12."), fontSize = 13.sp)
                            Text(tr("Slick: liso, el que más agarra en seco. Con surcos: siempre un poco menos de agarre (−3 %), pero dura un 10 % más y va algo mejor si cae agua."), fontSize = 13.sp)
                            Text(tr("Algunos campeonatos obligan: los clásicos y algunos turismos exigen surcos; fórmulas y prototipos, solo slicks. Si hay regla, se aplica sola."), fontSize = 13.sp)
                            Text(tr("🌧 MOJADO"), fontWeight = FontWeight.Black)
                            Text(tr("Intermedio: pista húmeda o secándose; un 5 % peor en seco. Lluvia: mucha agua, barro o nieve; en seco es lento y se destroza. Con lluvia, un slick pierde hasta un 30 %."), fontSize = 13.sp)
                            Text(tr("🏁 POR COCHE"), fontWeight = FontWeight.Black)
                            Text(tr("Cada categoría lleva su neumático: los coches de rally y raid usan neumático de rally, siempre con surcos. Los de circuito eligen slick o surcos."), fontSize = 13.sp)
                            Text(tr("Desgaste: el % del marcador es la vida que le queda. Por debajo del 15 % el agarre cae en picado. Derrapar lo gasta antes."), fontSize = 13.sp)
                        }
                    },
                    confirmButton = { TextButton(onClick = { help = false }) { Text(tr("Entendido")) } },
                )
            }
            if (d.jBool("hp")) item {
                ToggleCard(tr("Neumático de clasificación"), tr("Solo en la clasificación: +6 % de agarre en la vuelta rápida, pero se destroza en 2-3 vueltas. En carrera se usa el compuesto elegido arriba."), su.jBool("qtyre")) { set("qtyre", it) }
            }
            item {
                var f by remember(su) { mutableFloatStateOf(su.jDbl("fuel").toFloat().coerceIn(0.4f, 1f)) }
                SettingCard(tr("Combustible de salida: ${(f * 100).roundToInt()} %"), tr("Solo en carreras con repostaje. Menos carga: coche más ligero, pero paras antes en boxes.")) {
                    Slider(f, { f = it }, valueRange = 0.4f..1f, steps = 11, onValueChangeFinished = { set("fuel", (f * 20).roundToInt() / 20.0) })
                }
            }
            item {
                SettingCard(tr("Con imán y sin imán"), tr("Agarre con imán ${d.jDbl("gMag")} g, sin imán ${d.jDbl("gNoMag")} g (${d.jInt("less")} % menos). Sin imán el coche derrapa antes, pero se deja cruzar más."))
            }
            item { Spacer(Modifier.height(16.dp)) }
        }
        if (picking) TrackPickerDialog(current = cur, onPick = { tid = it; picking = false }, onDismiss = { picking = false })
    }
}

@Composable
private fun StepCard(title: String, desc: String, lo: String, hi: String, value: Int, onSet: (Int) -> Unit) {
    SettingCard(title, desc) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(lo, fontSize = 12.sp, color = Pit.Fog)
            (-2..2).forEach { v ->
                val on = v == value
                Box(
                    Modifier.weight(1f).heightIn(min = 36.dp).clip(RoundedCornerShape(8.dp))
                        .background(if (on) Pit.Red else Pit.Panel).border(1.dp, if (on) Pit.Red else Color(0xFFD3DDE8), RoundedCornerShape(8.dp))
                        .clickable { onSet(v) },
                    contentAlignment = Alignment.Center,
                ) { Text(if (v > 0) "+$v" else "$v", fontWeight = FontWeight.Bold) }
            }
            Text(hi, fontSize = 12.sp, color = Pit.Fog)
        }
    }
}
