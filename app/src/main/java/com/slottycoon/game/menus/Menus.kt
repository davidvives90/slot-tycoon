package com.slottycoon.game.menus

import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.slottycoon.game.engine.*
import com.slottycoon.game.ui.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.roundToInt

// ---------- Ajustes ----------
@Composable
fun SettingsRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val rpc = rememberRpc { call("settings") }
    val snackbar = remember { SnackbarHostState() }
    var confirmReset by remember { mutableStateOf(false) }
    fun set(k: String, v: Any) { scope.launch { engine.call("setSetting", k, v); rpc.reload() } }
    GameScreenScaffold("Ajustes", rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                SettingCard("Respuesta del gatillo", "Progresiva da más control a poca tensión; agresiva entrega potencia antes.") {
                    ChoiceChips(listOf("lin" to "Lineal", "prog" to "Progresiva", "agr" to "Agresiva"), d.jStr("trig")) { set("trig", it) }
                }
            }
            item {
                SettingCard("Cámara", "También se cambia en carrera con el botón 🎥.") {
                    ChoiceChips(listOf("follow" to "Seguimiento", "tv" to "TV a pie de pista", "pano" to "Panorámica"), d.jStr("cam")) { set("cam", it) }
                }
            }
            item {
                SettingCard("Ayudas", "Aviso: te dice cuándo frenar. Línea ideal: además la pinta en la pista. Total: además frena por ti.") {
                    ChoiceChips(listOf(0 to "Ninguna", 1 to "Aviso", 2 to "Línea ideal", 3 to "Total"), d.jInt("assist")) { set("assist", it) }
                }
            }
            item {
                SettingCard("Repetición del final", "Siempre se puede saltar desde la propia repetición.") {
                    ChoiceChips(listOf("always" to "Siempre", "close" to "Solo finales ajustados", "never" to "Nunca"), d.jStr("replayMode")) { set("replayMode", it) }
                }
            }
            item {
                var lo by remember(d) { mutableFloatStateOf(d.jDbl("trigMin").toFloat()) }
                var hi by remember(d) { mutableFloatStateOf(d.jDbl("trigMax").toFloat()) }
                SettingCard("Calibrar gatillo", "Recorrido muerto al principio y punto de máxima potencia. Útil con dedos grandes o tablet.") {
                    Text("Empieza a acelerar al ${(lo * 100).roundToInt()} %", fontSize = 13.sp)
                    Slider(lo, { lo = it }, valueRange = 0f..0.3f, steps = 29, onValueChangeFinished = { set("trigMin", lo.toDouble()) })
                    Text("Potencia máxima al ${(hi * 100).roundToInt()} %", fontSize = 13.sp)
                    Slider(hi, { hi = it }, valueRange = 0.6f..1f, steps = 39, onValueChangeFinished = { set("trigMax", hi.toDouble()) })
                }
            }
            if (d.jBool("has3d") && d.jBool("gfx3d")) item {
                SettingCard("Calidad gráfica", "Bajo: menos resolución, texturas a la mitad, sin hierba alta, flores ni piedras y menos árboles. Medio: un término medio. Alto: todo el detalle.") {
                    ChoiceChips(listOf("low" to "Bajo", "med" to "Medio", "high" to "Alto"), d.jStr("gfxQ")) { set("gfxQ", it) }
                }
            }
            item { ToggleCard("Contador de FPS", "Muestra los fotogramas por segundo en una esquina durante la carrera.", d.jBool("fps")) { set("fps", it) } }
            if (d.jBool("has3d")) item { ToggleCard("Gráficos 3D", "Maqueta en 3D con luz y sombras reales. Si el móvil va justo, quítalo para volver al dibujo plano.", d.jBool("gfx3d")) { set("gfx3d", it) } }
            item { ToggleCard("Efecto maqueta", "Desenfoca arriba y abajo como una foto de maqueta. Quítalo si el móvil va justo.", d.jBool("tilt")) { set("tilt", it) } }
            item {
                SettingCard("Mandos en carrera", "Vertical: gatillo en la esquina inferior (derecha, o izquierda en modo zurdo) ocupando un cuarto de pantalla, y BOXES en la otra mano. Horizontal: la barra clásica a lo ancho.") {
                    ChoiceChips(listOf("vert" to "Vertical", "horiz" to "Horizontal"), d.jStr("ctl")) { set("ctl", it) }
                }
            }
            item { ToggleCard("Modo zurdo", "Gatillo en la esquina izquierda y BOXES a la derecha.", d.jBool("lefty")) { set("lefty", it) } }
            item { ToggleCard("Sonido", "", d.jBool("sound")) { set("sound", it) } }
            item { ToggleCard("Vibración", "", d.jBool("vibe")) { set("vibe", it) } }
            item {
                SettingCard("Tutorial", "Vuelve a hacerlo cuando quieras.", trailing = {
                    OutlinedButton(onClick = { scope.launch { engine.call("homeAction", "tutorial") } }) { Text("Empezar") }
                })
            }
            item {
                SettingCard("Copia de seguridad", "Exporta o importa tu partida a un archivo.", trailing = {
                    OutlinedButton(onClick = { scope.launch { engine.call("backup") } }) { Text("Abrir") }
                })
            }
            item {
                SettingCard("Borrar partida", "Empieza de cero. No se puede deshacer.", trailing = {
                    TextButton(onClick = { confirmReset = true }) { Text("Borrar", color = Color(0xFFD93025)) }
                })
            }
            item { Spacer(Modifier.height(20.dp)) }
        }
    }
    if (confirmReset) AlertDialog(
        onDismissRequest = { confirmReset = false },
        title = { Text("¿Borrar la partida?") },
        text = { Text("Se perderán coches, dinero, campeonatos y récords.") },
        confirmButton = { Button(onClick = { confirmReset = false; scope.launch { engine.call("setSetting", "reset", true); engine.back() } }, colors = ButtonDefaults.buttonColors(containerColor = Pit.Red)) { Text("Borrar todo") } },
        dismissButton = { TextButton(onClick = { confirmReset = false }) { Text("Cancelar") } },
    )
}

// ---------- Equipo ----------
@Composable
fun TeamRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val rpc = rememberRpc { call("team") }
    val snackbar = remember { SnackbarHostState() }
    fun act(a: String, x: Any? = null, y: Any? = null) = scope.launch {
        val msg = engine.call("teamAction", a, x, y).jText
        rpc.reload()
        if (msg.isNotEmpty() && msg != "Hecho") snackbar.showSnackbar(msg)
    }
    GameScreenScaffold("Equipo", rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Text(
                    "Un compañero corre contigo en los campeonatos: suma puntos para la clasificación de equipos y se lleva parte del premio. Los sueldos se pagan en cada carrera.",
                    fontSize = 13.sp, color = Pit.Fog,
                )
            }
            item { SectionTitle("Piloto") }
            items(d.jArr("pool"), key = { it.jStr("name") }) { p ->
                val hired = p.jBool("hired")
                PitCard(Modifier.fillMaxWidth(), accent = if (hired) Pit.Gold else Color(0xFFD3DDE8), accentWidth = if (hired) 2.dp else 1.dp) {
                    Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(p.jStr("name"), style = MaterialTheme.typography.titleSmall)
                            Text("★".repeat(p.jInt("stars")) + "☆".repeat(6 - p.jInt("stars")), color = Pit.Gold, fontSize = 13.sp)
                            Text("Sueldo ${formatMoney(p.jDbl("wage"))} por carrera" + if (hired) "" else ", fichaje ${formatMoney(p.jDbl("fee"))}", fontSize = 12.sp, color = Pit.Fog)
                        }
                        if (hired) TextButton(onClick = { act("fire") }) { Text("Despedir", color = Color(0xFFD93025)) }
                        else Button(onClick = { act("hire", p.jStr("name")) }, enabled = d.jDbl("money") >= p.jDbl("fee")) { Text("Fichar") }
                    }
                }
            }
            item { SectionTitle("Mecánico") }
            item {
                SettingCard("Desgaste de neumáticos y trencillas", "El sueldo se paga en cada carrera.") {
                    d.jArr("mech").forEach { m -> StaffRow(m) { act("staff", "mech", m.jInt("level")) } }
                }
            }
            item { SectionTitle("Ingeniero") }
            item {
                SettingCard("Descuento en mejoras y recambios", "El sueldo se paga en cada carrera.") {
                    d.jArr("eng").forEach { m -> StaffRow(m) { act("staff", "eng", m.jInt("level")) } }
                }
            }
            item { Spacer(Modifier.height(20.dp)) }
        }
    }
}

@Composable
private fun StaffRow(m: kotlinx.serialization.json.JsonElement, onPick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).clickable(onClick = onPick).padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        RadioButton(selected = m.jBool("on"), onClick = onPick)
        Text(m.jStr("label"), Modifier.weight(1f), fontSize = 14.sp)
        if (m.jDbl("wage") > 0) Text(formatMoney(m.jDbl("wage")), fontSize = 13.sp, color = Pit.Fog)
    }
}

// ---------- Logros ----------
@Composable
fun AchRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val rpc = rememberRpc { call("ach") }
    val snackbar = remember { SnackbarHostState() }
    GameScreenScaffold("Logros", rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val list = rpc.data.jList()
        val got = list.count { it.jBool("got") }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item { Text("$got de ${list.size} conseguidos", style = MaterialTheme.typography.titleMedium, color = Pit.Gold) }
            items(list, key = { it.jStr("id") }) { a ->
                val ok = a.jBool("got")
                PitCard(Modifier.fillMaxWidth(), accent = if (ok) Pit.Gold.copy(alpha = 0.6f) else Color(0xFFD3DDE8)) {
                    Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(if (ok) "🏆" else "🔒", fontSize = 26.sp)
                        Column(Modifier.weight(1f).padding(start = 12.dp)) {
                            Text(a.jStr("name"), style = MaterialTheme.typography.titleSmall, color = if (ok) Pit.Chalk else Pit.Fog)
                            Text(a.jStr("desc"), fontSize = 13.sp, color = Pit.Fog)
                        }
                        Text("+" + formatMoney(a.jDbl("reward")), fontSize = 13.sp, color = if (ok) Pit.Gold else Pit.Fog)
                    }
                }
            }
        }
    }
}

// ---------- Fotos ----------
@Composable
fun GalleryRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val rpc = rememberRpc { call("gallery") }
    val snackbar = remember { SnackbarHostState() }
    var open by remember { mutableStateOf<Int?>(null) }
    GameScreenScaffold("Fotos", rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val list = rpc.data.jList()
        if (list.isEmpty()) {
            Box(mod.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
                Text("Aún no hay fotos. Durante una carrera o en la repetición, toca 📸 para guardar el momento.", color = Pit.Fog, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
            }
            return@GameScreenScaffold
        }
        LazyVerticalGrid(GridCells.Fixed(2), mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            itemsIndexed(list, key = { i, p -> "$i" + p.jStr("t") }) { i, p ->
                Column(Modifier.clip(RoundedCornerShape(12.dp)).clickable { open = i }) {
                    DataImage(p.jStr("d"), Modifier.fillMaxWidth().aspectRatio(16f / 10f))
                    Text(p.jStr("n").ifEmpty { "Foto" }, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
                    Text(p.jStr("t"), fontSize = 11.sp, color = Pit.Fog)
                }
            }
        }
    }
    open?.let { i ->
        val p = rpc.data.jList().getOrNull(i)
        if (p == null) { open = null; return@let }
        AlertDialog(
            onDismissRequest = { open = null },
            title = { Text(p.jStr("n").ifEmpty { "Foto" }) },
            text = { DataImage(p.jStr("d"), Modifier.fillMaxWidth().aspectRatio(16f / 10f)) },
            confirmButton = {
                Button(onClick = { scope.launch { val ok = engine.call("galleryExport", i).jText == "true"; snackbar.showSnackbar(if (ok) "Guardada en la galería del móvil" else "No se pudo guardar") } }) { Text("Guardar en el móvil") }
            },
            dismissButton = {
                TextButton(onClick = { open = null; scope.launch { engine.call("galleryDel", i); rpc.reload() } }) { Text("Borrar", color = Color(0xFFD93025)) }
            },
        )
    }
}

@Composable
private fun DataImage(dataUrl: String, modifier: Modifier) {
    var bmp by remember(dataUrl) { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(dataUrl) {
        bmp = withContext(Dispatchers.Default) {
            runCatching { val b = Base64.decode(dataUrl.substringAfter("base64,"), Base64.DEFAULT); BitmapFactory.decodeByteArray(b, 0, b.size)?.asImageBitmap() }.getOrNull()
        }
    }
    Box(modifier.clip(RoundedCornerShape(10.dp)).background(Pit.Panel)) {
        bmp?.let { Image(it, contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize()) }
    }
}

// ---------- Reto del día ----------
@Composable
fun DailyRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val rpc = rememberRpc { call("daily") }
    val snackbar = remember { SnackbarHostState() }
    GameScreenScaffold("Reto del día", rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        Column(mod.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            PitCard(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(d.jStr("date"), fontSize = 12.sp, color = Pit.Fog)
                        Text(d.jGet("track").jStr("name"), style = MaterialTheme.typography.headlineSmall)
                        Text((if (d.jBool("rain")) "🌧 Lluvia" else "☀️ Seco") + "   " + (if (d.jBool("night")) "🌙 Noche" else if (d.jBool("dusk")) "🌇 Atardecer" else "🌤 Mañana"), fontSize = 13.sp, color = Pit.Fog)
                    }
                    TrackMap(d.jGet("track").jPoints("map"), Modifier.size(110.dp))
                }
            }
            d.jGet("car")?.let { car ->
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Coche impuesto", fontSize = 12.sp, color = Pit.Fog)
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CarIcon(car.jInt("id"), engine::carIcon)
                            Text(car.jStr("name"), style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(start = 10.dp))
                        }
                        StatBars(car.jInts("bars"))
                    }
                }
            }
            PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.5f)) {
                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    KeyValue("Tiempo objetivo", d.jStr("target"), Pit.Gold)
                    KeyValue("Tu mejor vuelta hoy", d.jStr("best").ifEmpty { "Sin intentos" })
                    KeyValue("Recompensa", if (d.jBool("done")) "Conseguida ✓" else formatMoney(d.jDbl("reward")), Pit.Gold)
                }
            }
            Text("Mismo reto para todos los jugadores hoy. Intentos ilimitados: el premio se cobra la primera vez que bajas del objetivo.", fontSize = 13.sp, color = Pit.Fog)
            Spacer(Modifier.weight(1f))
            RaceButton(if (d.jBool("done")) "Mejorar mi tiempo" else "¡A pista!", { scope.launch { engine.call("dailyStart") } }, Modifier.fillMaxWidth())
        }
    }
}
