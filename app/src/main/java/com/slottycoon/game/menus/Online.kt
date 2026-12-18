package com.slottycoon.game.menus

import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.text.style.TextAlign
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
    var pub by remember { mutableStateOf(true) }
    var chCode by remember { mutableStateOf("") }
    var fTrack by remember { mutableStateOf("") }
    var fCls by remember { mutableStateOf("") }
    var fPow by remember { mutableStateOf("") }
    var fLane by remember { mutableStateOf("") }
    var open by remember { mutableStateOf<Long?>(null) }
    var showMine by remember { mutableStateOf(false) }
    var renameDlg by remember { mutableStateOf(false) }
    var myName by remember { mutableStateOf("") }
    var tab by rememberSaveable { mutableIntStateOf(0) }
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
    GameScreenScaffold(tr("Online"), rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        if (track.isEmpty()) d.jArr("tracks").firstOrNull()?.let { track = it.jStr("id"); trackName = it.jStr("name") }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            // v6.13: pestañas para no mezclarlo todo (antes era una sola lista muy larga)
            item {
                androidx.compose.material3.TabRow(selectedTabIndex = tab, containerColor = Color.Transparent) {
                    listOf(tr("Jugar"), tr("Evento"), tr("Récords"), tr("Cuenta")).forEachIndexed { i, t ->
                        androidx.compose.material3.Tab(selected = tab == i, onClick = { tab = i; if (i == 2 && !d.jBool("allLoaded")) act("allLaps") }, text = { Text(t, fontSize = 13.sp, maxLines = 1) })
                    }
                }
            }
            if (tab != 3 && d.jStr("msg").isNotEmpty()) item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (d.jBool("busy")) CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp)
                    Text(d.jStr("msg"), fontSize = 13.sp, modifier = Modifier.padding(start = 8.dp))
                }
            }
            // ---- cuenta y nube ----
            if (tab == 3 || d.jBool("needName")) item {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.6f), accentWidth = 2.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        // v6.9: nombre de piloto obligatorio (antes aparecías como «Tú» en los rankings)
                        if (d.jBool("needName")) {
                            Text(tr("Tu nombre de piloto"), style = MaterialTheme.typography.titleMedium)
                            Text(tr("Es el que verán los demás en los rankings, el evento semanal y las carreras."), fontSize = 13.sp, color = Pit.Fog)
                            OutlinedTextField(value = myName, onValueChange = { myName = it.take(20) }, singleLine = true, label = { Text(tr("Nombre (3 a 20 letras)")) }, modifier = Modifier.fillMaxWidth())
                            if (d.jBool("on")) Button(onClick = { act("setName", myName.trim()) }, enabled = myName.trim().length >= 3 && !d.jBool("busy")) { Text(tr("Guardar nombre")) }
                        }
                        if (!d.jBool("on")) {
                            Text(tr("Juega online"), style = MaterialTheme.typography.titleMedium)
                            Text(tr("Crea tu cuenta para guardar la partida en la nube, aparecer en los rankings mundiales, compartir tus sombras y correr en directo. Se usa tu nombre de piloto."), fontSize = 13.sp, color = Pit.Fog)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = { act("register", if (d.jBool("needName")) myName.trim() else null) }, enabled = !d.jBool("busy") && (!d.jBool("needName") || myName.trim().length >= 3)) { Text(tr("Crear cuenta")) }
                                OutlinedButton(onClick = { restoreDlg = true }) { Text(tr("Tengo un código")) }
                            }
                        } else {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                HelmetDot(d.jArr("helmet").map { it.jText }, 30.dp)
                                Text(d.jStr("name"), style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f).padding(start = 10.dp))
                                if (d.jBool("canRename")) TextButton(onClick = { renameDlg = true }) { Text(tr("Cambiar nombre")) }
                            }
                            Text(if (d.jStr("saved").isNotEmpty()) tr("Última copia en la nube: ${d.jStr("saved")}") else tr("Aún no has guardado en la nube"), fontSize = 13.sp, color = Pit.Fog)
                            Text(tr("☁ Guardado automático: la partida se sube sola al acabar cada carrera y al salir del juego. No tienes que hacer nada."), fontSize = 12.sp, color = Pit.Fog)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(onClick = { clip.setText(AnnotatedString(d.jStr("code"))); scope.launch { snackbar.showSnackbar(tr("Código copiado. Guárdalo en un lugar seguro.")) } }) { Text(tr("Copiar código")) }
                            }
                            Text(tr("Con el código de recuperación puedes seguir tu partida en otro móvil. No lo compartas."), fontSize = 12.sp, color = Pit.Fog)
                            TextButton(onClick = { restoreDlg = true }) { Text(tr("Recuperar partida con un código")) }
                        }
                        if (d.jStr("msg").isNotEmpty() || d.jBool("busy")) Row(verticalAlignment = Alignment.CenterVertically) {
                            if (d.jBool("busy")) CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp)
                            Text(d.jStr("msg"), fontSize = 13.sp, modifier = Modifier.padding(start = 8.dp))
                        }
                    }
                }
            }
            // ---- carreras en directo ----
            if (tab == 0) item { SectionTitle(tr("Carrera en directo")) }
            val room = d.jGet("room")
            if (tab == 0 && room == null) item {
                SettingCard(tr("Sala privada (2 a 4 jugadores)"), if (spec) tr("Monomarca: todos con un ${d.jStr("activeCar").ifEmpty { "coche" }} de serie, sin mejoras. Solo cuentan los reglajes de cada uno y el pilotaje.") else tr("Cada uno corre con su coche activo (${d.jStr("activeCar").ifEmpty { "ninguno" }}). Elige circuito, crea la sala y pasa el código.")) {
                    OutlinedButton(onClick = { trackDlg = true }, Modifier.fillMaxWidth()) { Text("Circuito: " + trackName.ifEmpty { "elegir" }, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(tr("Pública (cualquiera puede entrar desde «Salas abiertas»)"), Modifier.weight(1f), fontSize = 14.sp)
                        Switch(checked = pub, onCheckedChange = { pub = it })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(tr("Monomarca (mismo coche para todos)"), Modifier.weight(1f), fontSize = 14.sp)
                        Switch(checked = spec, onCheckedChange = { spec = it })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Vueltas: $laps", Modifier.weight(1f))
                        OutlinedButton(onClick = { if (laps > 2) laps-- }) { Text("−") }
                        Spacer(Modifier.width(6.dp))
                        OutlinedButton(onClick = { if (laps < 20) laps++ }) { Text("+") }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { act("roomCreate", track.replace(Regex("_nm$"), ""), laps, listOfNotNull(if (spec) "spec" else null, if (pub) "pub" else null).joinToString(",")) }) { Text(tr("Crear sala")) }
                        OutlinedButton(onClick = { joinDlg = true }) { Text(tr("Unirme con código")) }
                    }
                }
            } else if (tab == 0) item {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Red, accentWidth = 2.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Sala " + room.jStr("code"), fontFamily = Display, fontWeight = FontWeight.Black, fontSize = 30.sp)
                        if (room.jStr("track").isNotEmpty()) Text(room.jStr("track") + tr(" · ${room.jInt("laps")} vueltas"), fontSize = 13.sp)
                        if (room.jStr("spec").isNotEmpty()) Text("Monomarca: " + room.jStr("spec") + tr(" de serie para todos"), fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        room.jArr("players").forEach { p -> Text("🏎️ " + p.jStr("name") + " · " + p.jStr("car") + if (p.jStr("lane").isNotEmpty()) " · " + p.jStr("lane") else "", fontSize = 13.sp) }
                        Text(if (room.jBool("host")) tr("Cuando estéis todos, pulsa Empezar: todos salís a la vez con semáforo.") else tr("Esperando a que quien creó la sala dé la salida…"), fontSize = 12.sp, color = Pit.Fog)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (room.jBool("host")) Button(onClick = { act("roomStart") }) { Text(tr("Empezar")) }
                            OutlinedButton(onClick = { act("roomSetup") }) { Text(tr("⚙ Reglajes")) }
                            OutlinedButton(onClick = { act("roomLeave") }) { Text(tr("Salir")) }
                        }
                    }
                }
            }
            // ---- rankings ----
            // v6.10: salas públicas abiertas y retos entre amigos
            if (tab == 0) item { SectionTitle(tr("Salas abiertas y retos")) }
            if (tab == 0) item {
                SettingCard(tr("Salas abiertas"), tr("Salas públicas esperando jugadores. Entra con tu coche activo (o el de la sala si es monomarca).")) {
                    val rooms = d.jArr("rooms")
                    if (rooms.isEmpty()) Text(tr("Pulsa «Buscar» para ver las salas abiertas."), fontSize = 12.sp, color = Pit.Fog)
                    rooms.forEach { r ->
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().padding(vertical = 3.dp)) {
                            Column(Modifier.weight(1f)) {
                                Text(r.jStr("host") + " · " + r.jStr("track"), fontWeight = FontWeight.SemiBold, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(tr("${r.jInt("laps")} vueltas · ${r.jInt("players")}/4 jugadores") + (if (r.jStr("spec").isNotEmpty()) tr(" · monomarca ") + r.jStr("spec") else ""), fontSize = 11.sp, color = Pit.Fog, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                            Button(onClick = { act("roomJoin", r.jStr("code")) }) { Text(tr("Entrar")) }
                        }
                    }
                    OutlinedButton(onClick = { act("rooms") }) { Text(tr("↻ Buscar salas")) }
                }
            }
            if (tab == 0) item {
                SettingCard(tr("Aceptar un reto"), tr("Si un amigo te ha mandado un código de reto (empieza por SR), escríbelo aquí para correr contra la sombra de su vuelta.")) {
                    OutlinedTextField(value = chCode, onValueChange = { chCode = it.take(14) }, singleLine = true, label = { Text(tr("Código del reto")) }, modifier = Modifier.fillMaxWidth())
                    Button(onClick = { act("accept", chCode.trim()) }, enabled = chCode.trim().length >= 3) { Text(tr("Aceptar reto")) }
                }
            }
            // ---- evento semanal ----
            val ev = d.jGet("ev")
            if (tab == 1 && ev == null) item { Text(tr("El evento semanal aparece aquí cuando hay conexión. Si no sale, vuelve a entrar en Online."), fontSize = 13.sp, color = Pit.Fog) }
            if (tab == 1 && ev != null) {
                item { SectionTitle(tr("Evento semanal")) }
                item {
                    PitCard(Modifier.fillMaxWidth(), accent = Pit.Red, accentWidth = 2.dp) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("🏁 " + ev.jStr("title"), style = MaterialTheme.typography.titleMedium)
                            Text(tr("${ev.jStr("car")} de serie (${ev.jStr("cls")}) · carril ${ev.jStr("lane")} · ${ev.jStr("cond")}"), fontSize = 13.sp)
                            Text(tr("Todos con el mismo coche y sin mejoras: solo cuentan tus reglajes y tu pilotaje. Gana la vuelta más rápida. Quedan ${ev.jStr("left")}."), fontSize = 12.sp, color = Pit.Fog)
                            Text(tr("Premios al acabar la semana: ") + ev.jStr("prizes"), fontSize = 12.sp, color = Pit.Fog)
                            if (ev.jStr("best").isNotEmpty()) Text(tr("Tu mejor vuelta: ") + ev.jStr("best"), fontWeight = FontWeight.Bold)
                            if (ev.jStr("warn").isNotEmpty()) Text("⚠ " + ev.jStr("warn"), fontSize = 13.sp, color = Pit.Red)
                            if (ev.jStr("last").isNotEmpty()) Text("🏆 " + ev.jStr("last"), fontSize = 13.sp, color = Pit.Gold, fontWeight = FontWeight.SemiBold)
                            if (!d.jBool("on")) Text(tr("Crea tu cuenta para entrar en la clasificación y llevarte el premio."), fontSize = 12.sp, color = Pit.Red)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = { act("evRun") }) { Text(tr("▶ Correr")) }
                                OutlinedButton(onClick = { act("evSetup") }) { Text(tr("⚙ Reglajes")) }
                                OutlinedButton(onClick = { act("evRank") }) { Text("↻") }
                            }
                            val top = ev.jArr("top")
                            if (top.isEmpty()) Text(tr("Aún no hay tiempos esta semana. ¡Sé el primero!"), fontSize = 12.sp, color = Pit.Fog)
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
            // v6.10: todos los tiempos registrados en una tabla; cada cabecera filtra (por defecto, sin filtros)
            if (tab == 2) item { SectionTitle(tr("Rankings mundiales")) }
            val all = d.jArr("all")
            if (tab == 2) item {
                val tracksF = all.map { it.jStr("trackId") to it.jStr("track") }.distinct().sortedBy { it.second }
                val clsF = all.map { it.jStr("clsId") to it.jStr("cls") }.distinct().sortedBy { it.second }
                val powF = listOf("p1" to tr("Hasta 150 CV"), "p2" to "151 a 300 CV", "p3" to "301 a 500 CV", "p4" to tr("Más de 500 CV"))
                val laneF = d.jArr("lanes").mapIndexed { i, l -> i.toString() to l.jText }
                Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    HeadFilter(tr("Circuito"), tracksF, fTrack) { fTrack = it }
                    HeadFilter(tr("Clase"), clsF, fCls) { fCls = it }
                    HeadFilter(tr("Potencia"), powF, fPow) { fPow = it }
                    HeadFilter(tr("Carril"), laneF, fLane) { fLane = it }
                    if (fTrack + fCls + fPow + fLane != "") TextButton(onClick = { fTrack = ""; fCls = ""; fPow = ""; fLane = "" }) { Text(tr("Quitar filtros")) }
                }
            }
            val shown = all.filter { r ->
                val cv = r.jInt("cv")
                (fTrack == "" || r.jStr("trackId") == fTrack) && (fCls == "" || r.jStr("clsId") == fCls) && (fLane == "" || r.jInt("laneId").toString() == fLane) &&
                    (fPow == "" || (fPow == "p1" && cv <= 150) || (fPow == "p2" && cv in 151..300) || (fPow == "p3" && cv in 301..500) || (fPow == "p4" && cv > 500))
            }.sortedWith(compareBy({ it.jStr("track") }, { it.jInt("laneId") }, { it.jDbl("t") }))
            val posOf = HashMap<Long, Int>().also { m -> val c = HashMap<String, Int>(); shown.forEach { r -> val g = r.jStr("trackId") + "|" + r.jInt("laneId"); c[g] = (c[g] ?: 0) + 1; m[r.jDbl("lapId").toLong()] = c[g]!! } }
            if (tab == 2) item {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(start = 8.dp, end = 4.dp, top = 8.dp, bottom = 8.dp)) {
                        Row(Modifier.fillMaxWidth().padding(start = 4.dp, end = 10.dp, bottom = 4.dp)) {
                            listOf("#" to 0.45f, "PILOTO · COCHE" to 2.3f, "CIRCUITO · CARRIL" to 2.1f, "CV" to 0.7f, "TIEMPO" to 1.15f).forEachIndexed { k, (h, w) ->
                                Text(h, Modifier.weight(w), fontSize = 10.sp, color = Pit.Fog, fontWeight = FontWeight.Bold, maxLines = 1, textAlign = if (k >= 3) TextAlign.End else TextAlign.Start)
                            }
                        }
                        if (!d.jBool("allLoaded")) Text(tr("Cargando tiempos…"), fontSize = 12.sp, color = Pit.Fog, modifier = Modifier.padding(8.dp))
                        else if (shown.isEmpty()) Text(tr("No hay tiempos con estos filtros."), fontSize = 12.sp, color = Pit.Fog, modifier = Modifier.padding(8.dp))
                        shown.take(400).forEachIndexed { i, r ->
                            val id = r.jDbl("lapId").toLong(); val pos = posOf[id] ?: 0
                            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(4.dp))
                                .background(if (r.jBool("me")) Pit.Red.copy(alpha = 0.10f) else if (i % 2 == 1) Color(0xFFF1F5F9) else Color.Transparent)
                                .clickable { open = if (open == id) null else id }.padding(start = 4.dp, end = 10.dp, top = 6.dp, bottom = 6.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text("$pos", Modifier.weight(0.45f), fontWeight = FontWeight.Black, fontSize = 14.sp, color = if (pos <= 3) Pit.Gold else Pit.Fog)
                                    Column(Modifier.weight(2.3f)) {
                                        Text(r.jStr("name"), fontSize = 12.sp, fontWeight = if (r.jBool("me")) FontWeight.Black else FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text(r.jStr("car"), fontSize = 10.sp, color = Pit.Fog, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    }
                                    Column(Modifier.weight(2.1f)) {
                                        Text(r.jStr("track"), fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text(r.jStr("lane") + " · " + r.jStr("cls"), fontSize = 10.sp, color = Pit.Fog, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    }
                                    Text("${r.jInt("cv")}", Modifier.weight(0.7f), fontSize = 11.sp, color = Pit.Fog, textAlign = TextAlign.End)
                                    Text(r.jStr("time"), Modifier.weight(1.15f), fontSize = 12.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.End, maxLines = 1)
                                }
                                if (open == id) {
                                    Text("Reglajes: " + r.jStr("setup"), fontSize = 11.sp)
                                    Text("Mejoras: " + r.jStr("up"), fontSize = 11.sp)
                                    if (r.jBool("ghost")) Button(onClick = { act("ghost", id, r.jStr("trackId"), r.jInt("laneId")) }) { Text(tr("👻 Correr contra su sombra")) }
                                    if (r.jBool("me") && r.jBool("ghost")) OutlinedButton(onClick = { act("challenge", id) }) { Text(tr("📨 Retar a un amigo con esta vuelta")) }
                                    if (!r.jBool("me") && d.jBool("on")) TextButton(onClick = { act("report", "player", r.jStr("pid")) }) { Text(tr("⚑ Denunciar nombre inapropiado"), fontSize = 12.sp, color = Pit.Fog) }
                                }
                            }
                        }
                        Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = { act("allLaps") }) { Text(tr("↻ Actualizar")) }
                            if (d.jBool("on")) OutlinedButton(onClick = { showMine = true; act("mine") }) { Text(tr("Mis puestos")) }
                        }
                        Text(tr("${shown.size} tiempos. El puesto se cuenta por circuito y carril. Toca una fila para ver reglajes y su sombra."), fontSize = 10.sp, color = Pit.Fog, modifier = Modifier.padding(top = 4.dp))
                    }
                }
            }
            val mine = d.jArr("mine")
            if (tab == 2 && showMine && mine.isNotEmpty()) {
                item { SectionTitle(tr("Mis puestos")) }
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
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
    if (renameDlg) {
        var nm by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { renameDlg = false },
            title = { Text(tr("Cambiar nombre")) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(tr("Solo se puede cambiar una vez cada 30 días. Entre 3 y 20 letras, sin palabras malsonantes."), fontSize = 13.sp, color = Pit.Fog)
                    OutlinedTextField(nm, { nm = it.take(20) }, singleLine = true, label = { Text(tr("Nuevo nombre")) })
                }
            },
            confirmButton = { Button(onClick = { renameDlg = false; act("rename", nm.trim()) }, enabled = nm.trim().length >= 3) { Text(tr("Cambiar")) } },
            dismissButton = { TextButton(onClick = { renameDlg = false }) { Text(tr("Cancelar")) } },
        )
    }
    if (restoreDlg) {
        var code by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { restoreDlg = false },
            title = { Text(tr("Recuperar partida")) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(tr("Pega tu código de recuperación (empieza por SR1-). La partida de este móvil se sustituirá por la de la nube."), fontSize = 13.sp)
                    OutlinedTextField(code, { code = it.trim() }, singleLine = true, label = { Text(tr("Código")) })
                }
            },
            confirmButton = { Button(onClick = { restoreDlg = false; act("restore", code) }, enabled = code.startsWith("SR1-")) { Text(tr("Recuperar")) } },
            dismissButton = { TextButton(onClick = { restoreDlg = false }) { Text(tr("Cancelar")) } },
        )
    }
    if (joinDlg) {
        var code by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { joinDlg = false },
            title = { Text(tr("Unirme a una sala")) },
            text = { OutlinedTextField(code, { code = it.uppercase().filter { c -> c.isLetter() }.take(4) }, singleLine = true, label = { Text(tr("Código de 4 letras")) }) },
            confirmButton = { Button(onClick = { joinDlg = false; act("roomJoin", code) }, enabled = code.length == 4) { Text(tr("Entrar")) } },
            dismissButton = { TextButton(onClick = { joinDlg = false }) { Text(tr("Cancelar")) } },
        )
    }
    if (trackDlg) {
        val list = rpc.data?.jArr("tracks").orEmpty()
        AlertDialog(
            onDismissRequest = { trackDlg = false },
            title = { Text(tr("Circuito")) },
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
            confirmButton = { TextButton(onClick = { trackDlg = false }) { Text(tr("Cerrar")) } },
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

/** v6.10: cabecera con filtro desplegable. "" = todos. */
@Composable
private fun HeadFilter(label: String, opts: List<Pair<String, String>>, sel: String, onSel: (String) -> Unit) {
    var exp by remember { mutableStateOf(false) }
    Box {
        FilterChip(selected = sel != "", onClick = { exp = true },
            label = { Text(label + ": " + (opts.firstOrNull { it.first == sel }?.second ?: tr("Todos")) + " ▾", maxLines = 1, fontSize = 12.sp) })
        DropdownMenu(expanded = exp, onDismissRequest = { exp = false }) {
            DropdownMenuItem(text = { Text(tr("Todos")) }, onClick = { onSel(""); exp = false })
            opts.forEach { (k, v) -> DropdownMenuItem(text = { Text(v) }, onClick = { onSel(k); exp = false }) }
        }
    }
}
