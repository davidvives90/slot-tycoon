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
    GameScreenScaffold(tr("Ajustes"), rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                SettingCard("Idioma", "Language") {
                    ChoiceChips(listOf("es" to tr("Español"), "en" to "English"), d.jStr("lang").ifEmpty { I18n.lang }) { set("lang", it) }
                }
            }
            // v6.10: mandos de slot (resistencia y electrónicos regulables)
            item { MandosCard(snackbar) }
            item {
                SettingCard(tr("Respuesta del gatillo"), tr("Solo con el mando de caja. Progresiva da más control a poca tensión; agresiva entrega potencia antes.")) {
                    ChoiceChips(listOf("lin" to tr("Lineal"), "prog" to tr("Progresiva"), "agr" to tr("Agresiva")), d.jStr("trig")) { set("trig", it) }
                }
            }
            item {
                SettingCard(tr("Estilo de sonido"), tr("Slot: el zumbido del motor eléctrico, las trencillas y el ambiente de club, como en una pista de verdad. TV: motor de coche de carreras. Mezcla: los dos.")) {
                    ChoiceChips(listOf("slot" to tr("Slot real"), "mix" to tr("Mezcla"), "tv" to "TV"), d.jStr("sndStyle").ifEmpty { "mix" }) { set("sndStyle", it) }
                }
            }
            item {
                SettingCard(tr("Cámara"), tr("También se cambia en carrera con el botón 🎥.")) {
                    ChoiceChips(listOf("follow" to tr("Seguimiento"), "tv" to tr("TV a pie de pista"), "pano" to tr("Panorámica")), d.jStr("cam")) { set("cam", it) }
                }
            }
            item {
                SettingCard(tr("Ayudas"), tr("Aviso: te dice cuándo frenar. Línea ideal: además la pinta en la pista. Total: además frena por ti.")) {
                    ChoiceChips(listOf(0 to tr("Ninguna"), 1 to tr("Aviso"), 2 to tr("Línea ideal"), 3 to "Total"), d.jInt("assist")) { set("assist", it) }
                }
            }
            item {
                SettingCard(tr("Repetición del final"), tr("Siempre se puede saltar desde la propia repetición.")) {
                    ChoiceChips(listOf("always" to tr("Siempre"), "close" to tr("Solo finales ajustados"), "never" to tr("Nunca")), d.jStr("replayMode")) { set("replayMode", it) }
                }
            }
            item {
                var lo by remember(d) { mutableFloatStateOf(d.jDbl("trigMin").toFloat()) }
                var hi by remember(d) { mutableFloatStateOf(d.jDbl("trigMax").toFloat()) }
                SettingCard(tr("Calibrar gatillo"), tr("Recorrido muerto al principio y punto de máxima potencia. Útil con dedos grandes o tablet.")) {
                    Text(tr("Empieza a acelerar al ${(lo * 100).roundToInt()} %"), fontSize = 13.sp)
                    Slider(lo, { lo = it }, valueRange = 0f..0.3f, steps = 29, onValueChangeFinished = { set("trigMin", lo.toDouble()) })
                    Text(tr("Potencia máxima al ${(hi * 100).roundToInt()} %"), fontSize = 13.sp)
                    Slider(hi, { hi = it }, valueRange = 0.6f..1f, steps = 39, onValueChangeFinished = { set("trigMax", hi.toDouble()) })
                }
            }
            if (d.jBool("has3d") && d.jBool("gfx3d")) item {
                SettingCard(tr("Calidad gráfica"), tr("Bajo: menos resolución, texturas a la mitad, sin hierba alta, flores ni piedras y menos árboles. Medio: un término medio. Alto: todo el detalle.")) {
                    ChoiceChips(listOf("low" to tr("Bajo"), "med" to tr("Medio"), "high" to tr("Alto")), d.jStr("gfxQ")) { set("gfxQ", it) }
                }
            }
            item {
                SettingCard(tr("Fluidez"), tr("Automático (recomendado): si tu móvil no aguanta 120 imágenes por segundo estables, fija 60 para que el movimiento sea uniforme. 60 fijos: siempre 60, más suave y gasta menos batería. Máximo: todas las que pueda.")) {
                    ChoiceChips(listOf("auto" to tr("Automático"), "60" to tr("60 fijos"), "max" to tr("Máximo")), d.jStr("fpsMode")) { set("fpsMode", it) }
                }
            }
            item { ToggleCard(tr("Contador de FPS"), tr("Muestra los fotogramas por segundo en una esquina durante la carrera."), d.jBool("fps")) { set("fps", it) } }
            if (d.jBool("has3d")) item { ToggleCard(tr("Gráficos 3D"), tr("Maqueta en 3D con luz y sombras reales. Si el móvil va justo, quítalo para volver al dibujo plano."), d.jBool("gfx3d")) { set("gfx3d", it) } }
            item { ToggleCard(tr("Efecto maqueta"), tr("Desenfoca arriba y abajo como una foto de maqueta. Quítalo si el móvil va justo."), d.jBool("tilt")) { set("tilt", it) } }
            item {
                SettingCard(tr("Mandos en carrera"), tr("Vertical: gatillo en la esquina inferior (derecha, o izquierda en modo zurdo) ocupando un cuarto de pantalla, y BOXES en la otra mano. Horizontal: la barra clásica a lo ancho.")) {
                    ChoiceChips(listOf("vert" to tr("Vertical"), "horiz" to tr("Horizontal")), d.jStr("ctl")) { set("ctl", it) }
                }
            }
            item { ToggleCard(tr("Marcador completo siempre"), tr("Apagado (recomendado): en carrera solo ves posición, vuelta y gatillo; los sectores y la lista de rivales salen al tocar la pista y al pasar por meta."), d.jBool("hudFull")) { set("hudFull", it) } }
            item { ToggleCard(tr("Botón pulsador (ayuda)"), tr("El gatillo pasa a ser un botón: pulsado = gas a fondo, suelta para frenar antes de las curvas. Ayuda leve: el coche aguanta algo más cruzado antes de salirse. Cobras un 5 % menos de premios y XP, y tus vueltas no cuentan para los rankings mundiales ni el evento semanal."), d.jBool("trigTap")) { set("trigTap", it) } }
            item { ToggleCard(tr("Salida pro"), tr("El semáforo acaba en verde. Si aprietas el gatillo con la luz roja, salida en falso: +3 s en carrera. Al salir verás tu tiempo de reacción."), d.jBool("proStart")) { set("proStart", it) } }
            item { ToggleCard(tr("Modo zurdo"), tr("Gatillo en la esquina izquierda y BOXES a la derecha."), d.jBool("lefty")) { set("lefty", it) } }
            item { ToggleCard(tr("Sonido"), "", d.jBool("sound")) { set("sound", it) } }
            item { ToggleCard(tr("Vibración"), "", d.jBool("vibe")) { set("vibe", it) } }
            item {
                SettingCard("Tutorial", tr("Vuelve a hacerlo cuando quieras."), trailing = {
                    OutlinedButton(onClick = { scope.launch { engine.call("homeAction", "tutorial") } }) { Text(tr("Empezar")) }
                })
            }
            item {
                SettingCard(tr("Copia de seguridad"), tr("Exporta o importa tu partida a un archivo."), trailing = {
                    OutlinedButton(onClick = { scope.launch { engine.call("backup") } }) { Text(tr("Abrir")) }
                })
            }
            item {
                SettingCard(tr("Borrar partida"), tr("Empieza de cero. No se puede deshacer."), trailing = {
                    TextButton(onClick = { confirmReset = true }) { Text(tr("Borrar"), color = Color(0xFFD93025)) }
                })
            }
            item { Spacer(Modifier.height(20.dp)) }
        }
    }
    if (confirmReset) AlertDialog(
        onDismissRequest = { confirmReset = false },
        title = { Text(tr("¿Borrar la partida?")) },
        text = { Text(tr("Se perderán coches, dinero, campeonatos y récords.")) },
        confirmButton = { Button(onClick = { confirmReset = false; scope.launch { engine.call("setSetting", "reset", true); engine.back() } }, colors = ButtonDefaults.buttonColors(containerColor = Pit.Red)) { Text(tr("Borrar todo")) } },
        dismissButton = { TextButton(onClick = { confirmReset = false }) { Text(tr("Cancelar")) } },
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
    GameScreenScaffold(tr("Equipo"), rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Text(
                    tr("Un compañero corre contigo en los campeonatos: suma puntos para la clasificación de equipos y se lleva parte del premio. Los sueldos se pagan en cada carrera."),
                    fontSize = 13.sp, color = Pit.Fog,
                )
            }
            item { SectionTitle(tr("Piloto")) }
            items(d.jArr("pool").withIndex().toList(), key = { "pl" + it.index }) { (_, p) ->
                val hired = p.jBool("hired")
                PitCard(Modifier.fillMaxWidth(), accent = if (hired) Pit.Gold else Color(0xFFD3DDE8), accentWidth = if (hired) 2.dp else 1.dp) {
                    Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(p.jStr("name"), style = MaterialTheme.typography.titleSmall)
                            Text("★".repeat(p.jInt("stars")) + "☆".repeat(6 - p.jInt("stars")), color = Pit.Gold, fontSize = 13.sp)
                            Text(tr("Sueldo ${formatMoney(p.jDbl(")wagetr("))} por carrera") + if (hired) "" else tr(", fichaje ${formatMoney(p.jDbl(")fee"))}", fontSize = 12.sp, color = Pit.Fog)
                        }
                        if (hired) TextButton(onClick = { act("fire") }) { Text(tr("Despedir"), color = Color(0xFFD93025)) }
                        else Button(onClick = { act("hire", p.jStr("name")) }, enabled = d.jDbl("money") >= p.jDbl("fee")) { Text(tr("Fichar")) }
                    }
                }
            }
            item { SectionTitle(tr("Mecánico")) }
            item {
                SettingCard(tr("Desgaste y velocidad en boxes"), tr("El sueldo se paga en cada carrera.")) {
                    d.jArr("mech").forEach { m -> StaffRow(m) { act("staff", "mech", m.jInt("level")) } }
                }
            }
            item { SectionTitle(tr("Ingeniero")) }
            item {
                SettingCard(tr("Descuentos y reglajes"), tr("El sueldo se paga en cada carrera.")) {
                    d.jArr("eng").forEach { m -> StaffRow(m) { act("staff", "eng", m.jInt("level")) } }
                }
            }
            item { SectionTitle(tr("Instalaciones")) }
            items(d.jArr("fac"), key = { "f_" + it.jStr("id") }) { f ->
                val lv = f.jInt("level"); val mx = f.jInt("max")
                PitCard(Modifier.fillMaxWidth(), accent = if (lv > 0) Pit.Gold else Color(0xFFD3DDE8), accentWidth = if (lv > 0) 2.dp else 1.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(f.jStr("name"), style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                            if (mx > 1) Text(tr("Nivel $lv/$mx"), color = Pit.Gold, fontSize = 13.sp, fontWeight = FontWeight.Bold) else if (lv > 0) Text(tr("Instalado ✓"), color = Pit.Gold, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        }
                        Text(f.jStr("desc"), fontSize = 12.sp, color = Pit.Fog)
                        if (lv < mx) Button(onClick = { act("fac", f.jStr("id")) }, enabled = d.jDbl("money") >= f.jDbl("cost")) { Text((if (lv == 0) tr("Construir") else tr("Mejorar")) + " · " + formatMoney(f.jDbl("cost"))) }
                    }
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
    GameScreenScaffold(tr("Logros"), rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val list = rpc.data.jList()
        val got = list.count { it.jBool("got") }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item { Text(tr("$got de ${list.size} conseguidos"), style = MaterialTheme.typography.titleMedium, color = Pit.Gold) }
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
    GameScreenScaffold(tr("Fotos"), rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val list = rpc.data.jList()
        if (list.isEmpty()) {
            Box(mod.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
                Text(tr("Aún no hay fotos. Durante una carrera o en la repetición, toca 📸 para guardar el momento."), color = Pit.Fog, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
            }
            return@GameScreenScaffold
        }
        LazyVerticalGrid(GridCells.Fixed(2), mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            itemsIndexed(list, key = { i, p -> "$i" + p.jStr("t") }) { i, p ->
                Column(Modifier.clip(RoundedCornerShape(12.dp)).clickable { open = i }) {
                    DataImage(p.jStr("d"), Modifier.fillMaxWidth().aspectRatio(16f / 10f))
                    Text(p.jStr("n").ifEmpty { tr("Foto") }, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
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
            title = { Text(p.jStr("n").ifEmpty { tr("Foto") }) },
            text = { DataImage(p.jStr("d"), Modifier.fillMaxWidth().aspectRatio(16f / 10f)) },
            confirmButton = {
                Button(onClick = { scope.launch { val ok = engine.call("galleryExport", i).jText == "true"; snackbar.showSnackbar(if (ok) tr("Guardada en la galería del móvil") else tr("No se pudo guardar")) } }) { Text(tr("Guardar en el móvil")) }
            },
            dismissButton = {
                TextButton(onClick = { open = null; scope.launch { engine.call("galleryDel", i); rpc.reload() } }) { Text(tr("Borrar"), color = Color(0xFFD93025)) }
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
    GameScreenScaffold(tr("Reto del día"), rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        Column(mod.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            PitCard(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(d.jStr("date"), fontSize = 12.sp, color = Pit.Fog)
                        Text(d.jGet("track").jStr("name"), style = MaterialTheme.typography.headlineSmall)
                        Text((if (d.jBool("rain")) tr("🌧 Lluvia") else tr("☀️ Seco")) + "   " + (if (d.jBool("night")) tr("🌙 Noche") else if (d.jBool("dusk")) tr("🌇 Atardecer") else tr("🌤 Mañana")), fontSize = 13.sp, color = Pit.Fog)
                    }
                    TrackMap(d.jGet("track").jPoints("map"), Modifier.size(110.dp))
                }
            }
            d.jGet("car")?.let { car ->
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(tr("Coche impuesto"), fontSize = 12.sp, color = Pit.Fog)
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
                    KeyValue(tr("Tiempo objetivo"), d.jStr("target"), Pit.Gold)
                    KeyValue(tr("Tu mejor vuelta hoy"), d.jStr("best").ifEmpty { tr("Sin intentos") })
                    KeyValue(tr("Recompensa"), if (d.jBool("done")) tr("Conseguida ✓") else formatMoney(d.jDbl("reward")), Pit.Gold)
                }
            }
            Text(tr("Mismo reto para todos los jugadores hoy. Intentos ilimitados: el premio se cobra la primera vez que bajas del objetivo."), fontSize = 13.sp, color = Pit.Fog)
            Spacer(Modifier.weight(1f))
            RaceButton(if (d.jBool("done")) tr("Mejorar mi tiempo") else tr("¡A pista!"), { scope.launch { engine.call("dailyStart") } }, Modifier.fillMaxWidth())
        }
    }
}

// ---------- Piloto: perfil, habilidades, contratos de equipo y némesis ----------
private val HELMET_COLORS = listOf("#E3141B", "#FFFFFF", "#111111", "#1E57B8", "#FFC629", "#12A150", "#8E3FD6", "#FF7A00", "#00ACC1", "#F06292")

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PilotRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val rpc = rememberRpc { call("pilot") }
    val snackbar = remember { SnackbarHostState() }
    var editName by remember { mutableStateOf(false) }
    var confirmLeave by remember { mutableStateOf(false) }
    fun act(a: String, x: Any? = null, y: Any? = null) = scope.launch {
        val msg = engine.call("pilotAction", a, x, y).jText
        rpc.reload()
        if (msg.isNotEmpty() && msg != "Hecho") snackbar.showSnackbar(msg)
    }
    GameScreenScaffold(tr("Piloto"), rememberMoney(), snackbar, { scope.launch { engine.back() } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        val helmet = d.jArr("helmet").map { it.jText }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            // perfil
            item {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.6f), accentWidth = 2.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(54.dp).clip(RoundedCornerShape(50)).background(parseHex(helmet.getOrElse(0) { "#E3141B" })), contentAlignment = Alignment.Center) {
                                Box(Modifier.fillMaxWidth().height(12.dp).background(parseHex(helmet.getOrElse(1) { "#FFFFFF" })))
                                Text("${d.jInt("num")}", fontWeight = FontWeight.Black, fontSize = 18.sp, color = Color.Black)
                            }
                            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                                Text(d.jStr("name"), style = MaterialTheme.typography.titleLarge)
                                Text(tr("Nivel ${d.jInt(")lvltr(")} · Reputación ${d.jInt(")rep")}/100", fontSize = 13.sp, color = Pit.Fog)
                            }
                            TextButton(onClick = { editName = true }) { Text(tr("Editar")) }
                        }
                        Text(tr("Experiencia ${d.jInt(")xp")} / ${d.jInt("xpNext")}", fontSize = 12.sp, color = Pit.Fog)
                        LinearProgressIndicator(progress = { (d.jDbl("xp") / d.jDbl("xpNext").coerceAtLeast(1.0)).toFloat() }, Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)), color = Pit.Gold)
                        Text(tr("Reputación: abre contratos con equipos mejores"), fontSize = 12.sp, color = Pit.Fog)
                        LinearProgressIndicator(progress = { (d.jDbl("rep") / 100.0).toFloat() }, Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)), color = Pit.Red)
                        val f = d.jGet("extra").jGet("ficha")
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf("Carreras" to "races", "Victorias" to "wins", "Podios" to "podiums", "Títulos" to "titles", "Poles" to "poles", "V. rápidas" to "fl", "24 horas" to "endWins", "Relevos" to "relays").forEach { (l, k) ->
                                Column { Text("${f.jInt(k)}", fontWeight = FontWeight.Black, fontSize = 18.sp); Text(l, fontSize = 11.sp, color = Pit.Fog) }
                            }
                        }
                        if (f.jStr("classes").isNotEmpty()) Text(tr("Campeón en: ") + f.jStr("classes"), fontSize = 12.sp, color = Pit.Fog)
                    }
                }
            }
            // casco
            item {
                SettingCard(tr("Casco"), tr("Color principal y franja. Se ve en tu piloto en 3D.")) {
                    Text(tr("Principal"), fontSize = 12.sp, color = Pit.Fog)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        HELMET_COLORS.forEach { c -> ColorDot(c, helmet.getOrNull(0) == c) { act("helmet", c, helmet.getOrNull(1)) } }
                    }
                    Text(tr("Franja"), fontSize = 12.sp, color = Pit.Fog)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        HELMET_COLORS.forEach { c -> ColorDot(c, helmet.getOrNull(1) == c) { act("helmet", helmet.getOrNull(0), c) } }
                    }
                }
            }
            // habilidades
            item {
                SectionTitle(tr("Habilidades") + if (d.jInt("pts") > 0) " · ${d.jInt("ptstr(")} punto(s) por repartir") else "")
            }
            items(d.jArr("skills"), key = { "sk" + it.jStr("id") }) { s ->
                PitCard(Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(s.jStr("name"), style = MaterialTheme.typography.titleSmall)
                            Text("●".repeat(s.jInt("lvl")) + "○".repeat(s.jInt("max") - s.jInt("lvl")), color = Pit.Gold, fontSize = 16.sp)
                            Text(s.jStr("desc"), fontSize = 12.sp, color = Pit.Fog)
                        }
                        Button(onClick = { act("skill", s.jStr("id")) }, enabled = d.jInt("pts") > 0 && s.jInt("lvl") < s.jInt("max")) { Text("+1") }
                    }
                }
            }
            item { Text(tr("Ganas experiencia en cada carrera (más si ganas, haces la vuelta rápida o no te sales), al acabar campeonatos y con vueltas limpias en entrenamiento."), fontSize = 12.sp, color = Pit.Fog) }
            // contrato actual
            item { SectionTitle(tr("Contrato de equipo")) }
            val k = d.jGet("contract")
            if (k != null) item {
                PitCard(Modifier.fillMaxWidth(), accent = parseHex(k.jStr("c1")), accentWidth = 3.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(k.jStr("team") + " · " + k.jStr("cls"), style = MaterialTheme.typography.titleMedium)
                        Text(tr("Coche: ${k.jStr(")cartr(")} (mejoras a cargo del equipo)"), fontSize = 13.sp)
                        Text(tr("Sueldo ${formatMoney(k.jDbl(")salarytr("))} por carrera con su coche · Inscripciones pagadas"), fontSize = 13.sp)
                        Text((if (k.jBool("done")) "✅ " else "🎯 ") + k.jStr("goal") + tr(" · prima ${formatMoney(k.jDbl(")bonus"))}", fontSize = 13.sp, color = if (k.jBool("done")) Color(0xFF12A150) else Pit.Ink)
                        Text("${k.jInt("racestr(")} carreras · ${formatMoney(k.jDbl(")earnedtr("))} ganados con el equipo. El contrato acaba con la temporada."), fontSize = 12.sp, color = Pit.Fog)
                        TextButton(onClick = { confirmLeave = true }, enabled = !k.jBool("inUse")) { Text(tr("Dejar el equipo"), color = Color(0xFFD93025)) }
                    }
                }
            } else item { Text(tr("Eres piloto independiente: corres con tus propios coches. Firma con un equipo para que te dé coche, sueldo e inscripciones a cambio de un objetivo."), fontSize = 13.sp, color = Pit.Fog) }
            // ofertas
            item { SectionTitle(tr("Equipos")) }
            items(d.jArr("offers"), key = { "of" + it.jStr("id") }) { o ->
                val open = o.jBool("open"); val signed = o.jBool("signed")
                PitCard(Modifier.fillMaxWidth(), accent = if (signed) Pit.Gold else Color(0xFFD3DDE8), accentWidth = if (signed) 2.dp else 1.dp) {
                    Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(width = 10.dp, height = 44.dp).clip(RoundedCornerShape(4.dp)).background(parseHex(o.jStr("c1"))))
                        Column(Modifier.weight(1f).padding(start = 10.dp)) {
                            Text(o.jStr("name") + " · " + o.jStr("clsName"), style = MaterialTheme.typography.titleSmall)
                            if (open) {
                                Text("${o.jStr("carNametr(")} · ${formatMoney(o.jDbl(")salary"))}/carrera", fontSize = 12.sp)
                                Text(o.jStr("goal") + " (+${formatMoney(o.jDbl("bonus"))})", fontSize = 12.sp, color = Pit.Fog)
                            } else Text(tr("🔒 Necesitas ${o.jInt(")needReptr(")} de reputación"), fontSize = 12.sp, color = Pit.Fog)
                        }
                        if (signed) Text(tr("Firmado"), color = Pit.Gold, fontWeight = FontWeight.Bold)
                        else if (open) Button(onClick = { act("sign", o.jStr("id")) }, enabled = d.jGet("contract") == null) { Text(tr("Firmar")) }
                    }
                }
            }
            // némesis
            item { SectionTitle(tr("Némesis por categoría")) }
            item { Text(tr("En cada categoría hay un rival fijo que siempre corre tus campeonatos y es algo más rápido que el resto. Ganarle da experiencia extra."), fontSize = 12.sp, color = Pit.Fog) }
            item {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(vertical = 6.dp)) {
                        d.jArr("nemeses").forEach { n ->
                            Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)) {
                                    Text(n.jStr("name"), fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                                    Text(n.jStr("cls") + " · " + n.jStr("style"), fontSize = 11.sp, color = Pit.Fog)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text("Carreras " + n.jStr("races"), fontSize = 12.sp)
                                    Text("Campeonatos " + n.jStr("champs"), fontSize = 11.sp, color = Pit.Fog)
                                }
                            }
                        }
                    }
                }
            }
            // hitos
            val ex = d.jGet("extra")
            val hitos = ex.jArr("hitos")
            item { SectionTitle(tr("Hitos · ${hitos.count { it.jBool(")done") }}/${hitos.size}") }
            items(hitos, key = { "h" + it.jStr("name") }) { h ->
                PitCard(Modifier.fillMaxWidth(), accent = if (h.jBool("done")) Color(0xFF12A150) else Color(0xFFD3DDE8)) {
                    Column(Modifier.padding(horizontal = 12.dp, vertical = 9.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text((if (h.jBool("done")) "🏅 " else "") + h.jStr("name"), fontWeight = FontWeight.SemiBold, fontSize = 14.sp, modifier = Modifier.weight(1f))
                            Text(h.jStr("reward"), fontSize = 12.sp, color = Pit.Gold)
                        }
                        Text(h.jStr("desc") + " · ${h.jInt("cur")}/${h.jInt("goal")}", fontSize = 12.sp, color = Pit.Fog)
                        if (!h.jBool("done")) LinearProgressIndicator(progress = { (h.jDbl("cur") / h.jDbl("goal").coerceAtLeast(1.0)).toFloat() }, Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(3.dp)), color = Pit.Gold)
                    }
                }
            }
            // palmarés
            val pal = ex.jArr("palmares")
            item { SectionTitle(tr("Palmarés")) }
            if (pal.isEmpty()) item { Text(tr("Aún sin podios en campeonatos. ¡A por el primero!"), fontSize = 13.sp, color = Pit.Fog) }
            else item {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(vertical = 6.dp)) {
                        pal.forEach { x ->
                            Column(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp)) {
                                Text(x.jStr("text"), fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                                Text(x.jStr("sub"), fontSize = 11.sp, color = Pit.Fog)
                            }
                        }
                    }
                }
            }
            // récords
            val recs = ex.jArr("records")
            item { SectionTitle(tr("Récords por circuito")) }
            if (recs.isEmpty()) item { Text(tr("Marca tu primera vuelta para tener un récord."), fontSize = 13.sp, color = Pit.Fog) }
            else item {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(vertical = 6.dp)) {
                        recs.forEach { x ->
                            Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)) {
                                    Text(x.jStr("track"), fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                                    Text(listOf(x.jStr("car"), x.jStr("lane")).filter { it.isNotEmpty() }.joinToString(" · "), fontSize = 11.sp, color = Pit.Fog)
                                }
                                Text(x.jStr("time"), fontWeight = FontWeight.Black, fontSize = 15.sp)
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(20.dp)) }
        }
    }
    if (editName) {
        val d0 = rpc.data
        var name by remember { mutableStateOf(d0?.jStr("name") ?: "") }
        var num by remember { mutableStateOf((d0?.jInt("num") ?: 7).toString()) }
        AlertDialog(
            onDismissRequest = { editName = false },
            title = { Text(tr("Tu piloto")) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(name, { name = it.take(18) }, singleLine = true, label = { Text(tr("Nombre")) })
                    OutlinedTextField(num, { num = it.filter { c -> c.isDigit() }.take(2) }, singleLine = true, label = { Text(tr("Dorsal (1–99)")) })
                }
            },
            confirmButton = { Button(onClick = { editName = false; act("name", name); act("num", num) }) { Text(tr("Guardar")) } },
            dismissButton = { TextButton(onClick = { editName = false }) { Text(tr("Cancelar")) } },
        )
    }
    if (confirmLeave) AlertDialog(
        onDismissRequest = { confirmLeave = false },
        title = { Text(tr("¿Dejar el equipo?")) },
        text = { Text(tr("Devuelves el coche del equipo y pierdes 5 de reputación.")) },
        confirmButton = { Button(onClick = { confirmLeave = false; act("leave") }) { Text(tr("Dejar")) } },
        dismissButton = { TextButton(onClick = { confirmLeave = false }) { Text(tr("Cancelar")) } },
    )
}

@Composable
private fun ColorDot(hex: String, on: Boolean, onPick: () -> Unit) {
    Box(
        Modifier.size(34.dp).clip(RoundedCornerShape(50)).background(if (on) Pit.Ink else Color(0xFFD3DDE8)).clickable(onClick = onPick).padding(3.dp),
        contentAlignment = Alignment.Center,
    ) { Box(Modifier.fillMaxSize().clip(RoundedCornerShape(50)).background(parseHex(hex))) }
}

/** v6.10: elegir, comprar y regular el mando. */
@Composable
private fun MandosCard(snackbar: SnackbarHostState) {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val rpc = rememberRpc { call("mandos") }
    val d = rpc.data ?: return
    fun act(a: String, id: String, k: String = "", v: Double = 0.0) {
        scope.launch { val m = engine.call("mandoAction", a, id, k, v)?.toString().orEmpty().trim('tr("'); rpc.reload(); if (m.isNotEmpty() && m != ")null") snackbar.showSnackbar(m) }
    }
    val set = d.jGet("set")
    SettingCard(tr("Mando"), tr("Cambia cómo entra la potencia y cómo frena el coche. Menos ohmios: la potencia entra antes. Más ohmios: más control con poco gatillo. Los electrónicos se regulan.")) {
        d.jArr("list").forEach { m ->
            val on = m.jBool("on"); val owned = m.jBool("owned")
            PitCard(Modifier.fillMaxWidth(), accent = if (on) Pit.Red else Color(0xFFD3DDE8), accentWidth = if (on) 2.dp else 1.dp) {
                Column(Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(m.jStr("name"), fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text(m.jStr("type"), fontSize = 11.sp, color = Pit.Fog)
                        }
                        when {
                            on -> Text(tr("En uso"), color = Color(0xFF12A150), fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            owned -> OutlinedButton(onClick = { act("use", m.jStr("id")) }) { Text(tr("Usar")) }
                            else -> Button(onClick = { act("buy", m.jStr("id")) }) { Text(formatMoney(m.jDbl("price"))) }
                        }
                    }
                    Text(m.jStr("desc"), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (on && set != null) {
                        val adj = m.jArr("adj").map { it.jText }
                        if ("sens" in adj) MandoSlider(tr("Sensibilidad"), tr("Suave"), tr("Agresivo"), set.jDbl("sens").toFloat(), 0.5f..1.8f, invert = true) { act("set", m.jStr("id"), "sens", it.toDouble()) }
                        if ("brake" in adj) MandoSlider(tr("Freno"), tr("Flojo"), tr("Fuerte"), set.jDbl("brake").toFloat(), 0.6f..1.2f) { act("set", m.jStr("id"), "brake", it.toDouble()) }
                        if ("choke" in adj) MandoSlider(tr("Choke (potencia máxima)"), "70 %", "100 %", set.jDbl("choke").toFloat(), 0.7f..1f) { act("set", m.jStr("id"), "choke", it.toDouble()) }
                        if ("anti" in adj) MandoSlider(tr("Antipatinaje"), tr("Nada"), tr("Máximo"), set.jDbl("anti").toFloat(), 0f..1f) { act("set", m.jStr("id"), "anti", it.toDouble()) }
                    }
                }
            }
        }
    }
}

@Composable
private fun MandoSlider(label: String, lo: String, hi: String, value: Float, range: ClosedFloatingPointRange<Float>, invert: Boolean = false, onDone: (Float) -> Unit) {
    // con «invert», a la derecha del todo está el valor más bajo (exponente bajo = potencia antes = más agresivo)
    var v by remember(value) { mutableFloatStateOf(if (invert) range.start + range.endInclusive - value else value) }
    Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(lo, fontSize = 10.sp, color = Pit.Fog)
        Slider(v, { v = it }, Modifier.weight(1f).padding(horizontal = 6.dp), valueRange = range, onValueChangeFinished = { onDone(if (invert) range.start + range.endInclusive - v else v) })
        Text(hi, fontSize = 10.sp, color = Pit.Fog)
    }
}
