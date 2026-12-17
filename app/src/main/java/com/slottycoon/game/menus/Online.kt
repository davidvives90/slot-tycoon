package com.slottycoon.game.menus

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.slottycoon.game.engine.*
import com.slottycoon.game.ui.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Online: cuenta y guardado en la nube, rankings mundiales con sombras y carreras en directo. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OnlineRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val rpc = rememberRpc { call("online") }
    val snackbar = remember { SnackbarHostState() }
    val clip = LocalClipboardManager.current
    var restoreDlg by remember { mutableStateOf(false) }
    var trackDlg by remember { mutableStateOf(false) }
    var joinDlg by remember { mutableStateOf(false) }
    var track by remember { mutableStateOf("") }
    var trackName by remember { mutableStateOf("") }
    var lane by remember { mutableIntStateOf(-1) }
    var laps by remember { mutableIntStateOf(5) }
    var spec by remember { mutableStateOf(false) }
    var open by remember { mutableStateOf<Long?>(null) }
    var showMine by remember { mutableStateOf(false) }
    var renameDlg by remember { mutableStateOf(false) }
    var myName by remember { mutableStateOf("") }
    fun act(a: String, vararg args: Any?) = scope.launch {
        val msg = engine.call("onlineAction", a, *args).jText
        rpc.reload()
        if (msg.isNotEmpty()) snackbar.showSnackbar(msg)
    }
    // las peticiones a internet son asíncronas: mientras hay algo en marcha (o una sala abierta), se refresca solo
    val d0 = rpc.data
    LaunchedEffect(d0) {
        if (d0 != null && (d0.jBool("busy") || d0.jGet("room") != null)) { delay(if (d0.jBool("busy")) 400 else 1000); rpc.reload() }
    }
    GameScreenScaffold("Online", rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        if (track.isEmpty()) d.jArr("tracks").firstOrNull()?.let { track = it.jStr("id"); trackName = it.jStr("name") }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            // ---- cuenta y nube ----
            item {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.6f), accentWidth = 2.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        // v6.9: nombre de piloto obligatorio (antes aparecías como «Tú» en los rankings)
                        if (d.jBool("needName")) {
                            Text("Tu nombre de piloto", style = MaterialTheme.typography.titleMedium)
                            Text("Es el que verán los demás en los rankings, el evento semanal y las carreras.", fontSize = 13.sp, color = Pit.Fog)
                            OutlinedTextField(value = myName, onValueChange = { myName = it.take(20) }, singleLine = true, label = { Text("Nombre (3 a 20 letras)") }, modifier = Modifier.fillMaxWidth())
                            if (d.jBool("on")) Button(onClick = { act("setName", myName.trim()) }, enabled = myName.trim().length >= 3 && !d.jBool("busy")) { Text("Guardar nombre") }
                        }
                        if (!d.jBool("on")) {
                            Text("Juega online", style = MaterialTheme.typography.titleMedium)
                            Text("Crea tu cuenta para guardar la partida en la nube, aparecer en los rankings mundiales, compartir tus sombras y correr en directo. Se usa tu nombre de piloto.", fontSize = 13.sp, color = Pit.Fog)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = { act("register", if (d.jBool("needName")) myName.trim() else null) }, enabled = !d.jBool("busy") && (!d.jBool("needName") || myName.trim().length >= 3)) { Text("Crear cuenta") }
                                OutlinedButton(onClick = { restoreDlg = true }) { Text("Tengo un código") }
                            }
                        } else {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                HelmetDot(d.jArr("helmet").map { it.jText }, 30.dp)
                                Text(d.jStr("name"), style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f).padding(start = 10.dp))
                                if (d.jBool("canRename")) TextButton(onClick = { renameDlg = true }) { Text("Cambiar nombre") }
                            }
                            Text(if (d.jStr("saved").isNotEmpty()) "Última copia en la nube: ${d.jStr("saved")}" else "Aún no has guardado en la nube", fontSize = 13.sp, color = Pit.Fog)
                            Text("La partida se sube sola después de cada carrera (como mucho cada 2 minutos).", fontSize = 12.sp, color = Pit.Fog)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = { act("upload") }, enabled = !d.jBool("busy")) { Text("☁ Guardar ahora") }
                                OutlinedButton(onClick = { clip.setText(AnnotatedString(d.jStr("code"))); scope.launch { snackbar.showSnackbar("Código copiado. Guárdalo en un lugar seguro.") } }) { Text("Copiar código") }
                            }
                            Text("Con el código de recuperación puedes seguir tu partida en otro móvil. No lo compartas.", fontSize = 12.sp, color = Pit.Fog)
                            TextButton(onClick = { restoreDlg = true }) { Text("Recuperar partida con un código") }
                        }
                        if (d.jStr("msg").isNotEmpty() || d.jBool("busy")) Row(verticalAlignment = Alignment.CenterVertically) {
                            if (d.jBool("busy")) CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp)
                            Text(d.jStr("msg"), fontSize = 13.sp, modifier = Modifier.padding(start = 8.dp))
                        }
                    }
                }
            }
            // ---- evento semanal ----
            val ev = d.jGet("ev")
            if (ev != null) {
                item { SectionTitle("Evento semanal") }
                item {
                    PitCard(Modifier.fillMaxWidth(), accent = Pit.Red, accentWidth = 2.dp) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("🏁 " + ev.jStr("title"), style = MaterialTheme.typography.titleMedium)
                            Text("${ev.jStr("car")} de serie (${ev.jStr("cls")}) · carril ${ev.jStr("lane")} · ${ev.jStr("cond")}", fontSize = 13.sp)
                            Text("Todos con el mismo coche y sin mejoras: solo cuentan tus reglajes y tu pilotaje. Gana la vuelta más rápida. Quedan ${ev.jStr("left")}.", fontSize = 12.sp, color = Pit.Fog)
                            Text("Premios al acabar la semana: " + ev.jStr("prizes"), fontSize = 12.sp, color = Pit.Fog)
                            if (ev.jStr("best").isNotEmpty()) Text("Tu mejor vuelta: " + ev.jStr("best"), fontWeight = FontWeight.Bold)
                            if (ev.jStr("warn").isNotEmpty()) Text("⚠ " + ev.jStr("warn"), fontSize = 13.sp, color = Pit.Red)
                            if (ev.jStr("last").isNotEmpty()) Text("🏆 " + ev.jStr("last"), fontSize = 13.sp, color = Pit.Gold, fontWeight = FontWeight.SemiBold)
                            if (!d.jBool("on")) Text("Crea tu cuenta para entrar en la clasificación y llevarte el premio.", fontSize = 12.sp, color = Pit.Red)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = { act("evRun") }) { Text("▶ Correr") }
                                OutlinedButton(onClick = { act("evSetup") }) { Text("⚙ Reglajes") }
                                OutlinedButton(onClick = { act("evRank") }) { Text("↻") }
                            }
                            val top = ev.jArr("top")
                            if (top.isEmpty()) Text("Aún no hay tiempos esta semana. ¡Sé el primero!", fontSize = 12.sp, color = Pit.Fog)
                            top.forEach { t ->
                                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                                    Text("${t.jInt("pos")}", fontWeight = FontWeight.Black, color = if (t.jInt("pos") <= 3) Pit.Gold else Pit.Fog, modifier = Modifier.width(28.dp))
                                    Text(t.jStr("name"), Modifier.weight(1f), fontWeight = if (t.jBool("me")) FontWeight.Bold else FontWeight.Normal, color = if (t.jBool("me")) Pit.Red else Color.Unspecified, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text(t.jStr("time"), fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
            // ---- rankings ----
            item { SectionTitle("Rankings mundiales") }
            item {
                SettingCard("Circuito y carril", "Mejor vuelta de cada jugador, con su coche, reglajes y mejoras.") {
                    OutlinedButton(onClick = { trackDlg = true }, Modifier.fillMaxWidth()) { Text(trackName.ifEmpty { "Elegir circuito" }, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                    val lanes = listOf("-1" to "Todos") + d.jArr("lanes").mapIndexed { i, l -> i.toString() to l.jText }
                    ChoiceChips(lanes, lane.toString()) { lane = it.toInt() }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { act("ranking", track, lane, null) }, enabled = d.jBool("on") || true) { Text("Ver ranking") }
                        if (d.jBool("on")) OutlinedButton(onClick = { showMine = true; act("mine") }) { Text("Mis puestos") }
                    }
                }
            }
            val rows = d.jArr("rank")
            if (rows.isNotEmpty()) {
                item { Text(d.jStr("rankTrackName") + if (d.jInt("rankLane") >= 0) " · carril " + d.jArr("lanes").getOrNull(d.jInt("rankLane"))?.jText.orEmpty() else "", fontWeight = FontWeight.SemiBold) }
                items(rows, key = { "rk" + it.jStr("lapId") }) { r ->
                    val id = r.jDbl("lapId").toLong()
                    PitCard(Modifier.fillMaxWidth().clickable { open = if (open == id) null else id }, accent = if (r.jBool("me")) Pit.Red else if (r.jInt("pos") <= 3) Pit.Gold else Color(0xFFD3DDE8)) {
                        Column(Modifier.padding(horizontal = 12.dp, vertical = 9.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text("${r.jInt("pos")}", fontWeight = FontWeight.Black, fontSize = 16.sp, color = if (r.jInt("pos") <= 3) Pit.Gold else Pit.Fog, modifier = Modifier.width(30.dp))
                                HelmetDot(r.jArr("helmet").map { it.jText }, 22.dp)
                                Spacer(Modifier.width(8.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(r.jStr("name") + " · nivel ${r.jInt("lvl")}", fontWeight = FontWeight.SemiBold, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text("${r.jStr("car")} · ${r.jStr("cls")} · ${r.jStr("lane")}", fontSize = 11.sp, color = Pit.Fog, maxLines = 2, overflow = TextOverflow.Ellipsis)
                                }
                                Text(r.jStr("time"), fontWeight = FontWeight.Black, fontSize = 15.sp)
                            }
                            if (open == id) {
                                Text("Reglajes: " + r.jStr("setup"), fontSize = 12.sp)
                                Text("Mejoras: " + r.jStr("up"), fontSize = 12.sp)
                                if (r.jBool("ghost")) Button(onClick = { act("ghost", id, d.jStr("rankTrack"), r.jInt("laneId")) }) { Text("👻 Correr contra su sombra") }
                                else Text("Esta vuelta no tiene sombra (se hizo fuera de entrenamiento).", fontSize = 12.sp, color = Pit.Fog)
                                if (!r.jBool("me") && d.jBool("on")) TextButton(onClick = { act("report", "player", r.jStr("pid")) }) { Text("⚑ Denunciar nombre inapropiado", fontSize = 12.sp, color = Pit.Fog) }
                            }
                        }
                    }
                }
            } else item { Text("Elige un circuito y pulsa «Ver ranking». Tus vueltas se suben solas al mejorar tu marca con cada coche y carril; las de entrenamiento llevan su sombra.", fontSize = 12.sp, color = Pit.Fog) }
            val mine = d.jArr("mine")
            if (showMine && mine.isNotEmpty()) {
                item { SectionTitle("Mis puestos") }
                item {
                    PitCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(vertical = 6.dp)) {
                            mine.forEach { m ->
                                Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Column(Modifier.weight(1f)) {
                                        Text(m.jStr("track"), fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                                        Text(m.jStr("lane") + " · " + m.jStr("car") + " · " + m.jStr("time"), fontSize = 11.sp, color = Pit.Fog)
                                    }
                                    Text("${m.jInt("pos")}º de ${m.jInt("total")}", fontWeight = FontWeight.Bold, color = if (m.jInt("pos") == 1) Pit.Gold else Pit.Ink)
                                }
                            }
                        }
                    }
                }
            }
            // ---- carreras en directo ----
            item { SectionTitle("Carrera en directo") }
            val room = d.jGet("room")
            if (room == null) item {
                SettingCard("Sala privada (2 a 4 jugadores)", if (spec) "Monomarca: todos con un ${d.jStr("activeCar").ifEmpty { "coche" }} de serie, sin mejoras. Solo cuentan los reglajes de cada uno y el pilotaje." else "Cada uno corre con su coche activo (${d.jStr("activeCar").ifEmpty { "ninguno" }}). Crea una sala en el circuito elegido arriba y pasa el código.") {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Monomarca (mismo coche para todos)", Modifier.weight(1f), fontSize = 14.sp)
                        Switch(checked = spec, onCheckedChange = { spec = it })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Vueltas: $laps", Modifier.weight(1f))
                        OutlinedButton(onClick = { if (laps > 2) laps-- }) { Text("−") }
                        Spacer(Modifier.width(6.dp))
                        OutlinedButton(onClick = { if (laps < 20) laps++ }) { Text("+") }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { act("roomCreate", track.replace(Regex("_nm$"), ""), laps, spec) }) { Text("Crear sala") }
                        OutlinedButton(onClick = { joinDlg = true }) { Text("Unirme con código") }
                    }
                }
            } else item {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Red, accentWidth = 2.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Sala " + room.jStr("code"), fontFamily = Display, fontWeight = FontWeight.Black, fontSize = 30.sp)
                        if (room.jStr("track").isNotEmpty()) Text(room.jStr("track") + " · ${room.jInt("laps")} vueltas", fontSize = 13.sp)
                        if (room.jStr("spec").isNotEmpty()) Text("Monomarca: " + room.jStr("spec") + " de serie para todos", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        room.jArr("players").forEach { p -> Text("🏎️ " + p.jStr("name") + " · " + p.jStr("car") + if (p.jStr("lane").isNotEmpty()) " · " + p.jStr("lane") else "", fontSize = 13.sp) }
                        Text(if (room.jBool("host")) "Cuando estéis todos, pulsa Empezar: todos salís a la vez con semáforo." else "Esperando a que quien creó la sala dé la salida…", fontSize = 12.sp, color = Pit.Fog)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (room.jBool("host")) Button(onClick = { act("roomStart") }) { Text("Empezar") }
                            OutlinedButton(onClick = { act("roomSetup") }) { Text("⚙ Reglajes") }
                            OutlinedButton(onClick = { act("roomLeave") }) { Text("Salir") }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
    if (renameDlg) {
        var nm by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { renameDlg = false },
            title = { Text("Cambiar nombre") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Solo se puede cambiar una vez cada 30 días. Entre 3 y 20 letras, sin palabras malsonantes.", fontSize = 13.sp, color = Pit.Fog)
                    OutlinedTextField(nm, { nm = it.take(20) }, singleLine = true, label = { Text("Nuevo nombre") })
                }
            },
            confirmButton = { Button(onClick = { renameDlg = false; act("rename", nm.trim()) }, enabled = nm.trim().length >= 3) { Text("Cambiar") } },
            dismissButton = { TextButton(onClick = { renameDlg = false }) { Text("Cancelar") } },
        )
    }
    if (restoreDlg) {
        var code by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { restoreDlg = false },
            title = { Text("Recuperar partida") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Pega tu código de recuperación (empieza por SR1-). La partida de este móvil se sustituirá por la de la nube.", fontSize = 13.sp)
                    OutlinedTextField(code, { code = it.trim() }, singleLine = true, label = { Text("Código") })
                }
            },
            confirmButton = { Button(onClick = { restoreDlg = false; act("restore", code) }, enabled = code.startsWith("SR1-")) { Text("Recuperar") } },
            dismissButton = { TextButton(onClick = { restoreDlg = false }) { Text("Cancelar") } },
        )
    }
    if (joinDlg) {
        var code by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { joinDlg = false },
            title = { Text("Unirme a una sala") },
            text = { OutlinedTextField(code, { code = it.uppercase().filter { c -> c.isLetter() }.take(4) }, singleLine = true, label = { Text("Código de 4 letras") }) },
            confirmButton = { Button(onClick = { joinDlg = false; act("roomJoin", code) }, enabled = code.length == 4) { Text("Entrar") } },
            dismissButton = { TextButton(onClick = { joinDlg = false }) { Text("Cancelar") } },
        )
    }
    if (trackDlg) {
        val list = rpc.data?.jArr("tracks").orEmpty()
        AlertDialog(
            onDismissRequest = { trackDlg = false },
            title = { Text("Circuito") },
            text = {
                LazyColumn(Modifier.heightIn(max = 420.dp)) {
                    items(list, key = { it.jStr("id") }) { t ->
                        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).clickable { track = t.jStr("id"); trackName = t.jStr("name"); trackDlg = false }.padding(vertical = 9.dp, horizontal = 6.dp)) {
                            Text(t.jStr("name"), Modifier.weight(1f), fontSize = 14.sp)
                            if (t.jStr("mine").isNotEmpty()) Text(t.jStr("mine"), fontSize = 12.sp, color = Pit.Gold)
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { trackDlg = false }) { Text("Cerrar") } },
        )
    }
}

/** El casco del piloto como avatar: dos colores en un círculo. */
@Composable
private fun HelmetDot(cols: List<String>, size: androidx.compose.ui.unit.Dp) {
    fun col(h: String?) = runCatching { Color(android.graphics.Color.parseColor(h ?: "#9AA8B8")) }.getOrDefault(Color(0xFF9AA8B8))
    Box(Modifier.size(size).clip(androidx.compose.foundation.shape.CircleShape).background(col(cols.getOrNull(0))), contentAlignment = Alignment.Center) {
        Box(Modifier.fillMaxWidth().height(size / 4).background(col(cols.getOrNull(1))))
    }
}
