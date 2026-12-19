package com.slottycoon.game.champ

import com.slottycoon.game.ui.tr

import android.app.Application
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import com.slottycoon.game.SlotTycoonApp
import com.slottycoon.game.engine.ChampView
import com.slottycoon.game.engine.NativeScreen
import com.slottycoon.game.engine.StandingRow
import com.slottycoon.game.ui.CarIcon
import com.slottycoon.game.ui.GameScreenScaffold
import com.slottycoon.game.ui.Pit
import com.slottycoon.game.ui.PitCard
import com.slottycoon.game.ui.RaceButton
import com.slottycoon.game.ui.SectionTitle
import com.slottycoon.game.ui.StatBars
import com.slottycoon.game.ui.TrackMap
import com.slottycoon.game.ui.WearBar
import com.slottycoon.game.ui.formatMoney
import com.slottycoon.game.ui.parseHex
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class ChampViewModel(app: Application) : AndroidViewModel(app) {
    private val engine = (app as SlotTycoonApp).engine
    private val _view = MutableStateFlow<ChampView?>(null)
    val view: StateFlow<ChampView?> = _view.asStateFlow()
    fun reload() { viewModelScope.launch { _view.value = engine.champ() } }
    fun act(action: String) { viewModelScope.launch { engine.champAction(action) } }
    private val _msg = MutableStateFlow<String?>(null)
    val msg: StateFlow<String?> = _msg.asStateFlow()
    fun event(action: String) { viewModelScope.launch { _msg.value = engine.champEvent(action); _view.value = engine.champ() } }
    fun msgShown() { _msg.value = null }
    // el taller del campeonato muestra el coche inscrito, no el activo del garaje
    fun shop() { viewModelScope.launch { engine.call("shopFor", "champ"); engine.open(NativeScreen.SHOP) } }
    suspend fun icon(id: Int, w: Int, h: Int): ImageBitmap? = engine.carIcon(id, w, h)
}

@Composable
fun ChampRoute(vm: ChampViewModel = viewModel()) {
    val v by vm.view.collectAsStateWithLifecycle()
    val msg by vm.msg.collectAsStateWithLifecycle()
    LaunchedEffect(Unit) { vm.reload() }
    ChampScreen(v, vm::act, vm::shop, vm::icon, vm::event, msg, vm::msgShown)
}

@Composable
fun ChampScreen(
    v: ChampView?, act: (String) -> Unit, onShop: () -> Unit, icon: suspend (Int, Int, Int) -> ImageBitmap?,
    onEvent: (String) -> Unit = {}, msg: String? = null, onMsgShown: () -> Unit = {},
) {
    val snackbar = remember { SnackbarHostState() }
    LaunchedEffect(msg) { if (!msg.isNullOrEmpty()) { snackbar.showSnackbar(msg); onMsgShown() } }
    var confirmQuit by remember { mutableStateOf(false) }
    var preRace by remember { mutableStateOf<String?>(null) } // v6.16: ventana rápida de neumáticos y tiempo
    preRace?.let { k -> PreRaceDialog(k, onDismiss = { preRace = null }, onGo = { preRace = null; act(k) }) }
    GameScreenScaffold(v?.name ?: tr("Campeonato"), v?.money ?: 0.0, snackbar, { act("home") }) { mod ->
        if (v == null || !v.active) return@GameScreenScaffold
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item(key = "track") {
                PitCard(Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(tr("Carrera ${v.race} de ${v.total}"), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(v.track.name, style = MaterialTheme.typography.headlineSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            if (v.track.country.isNotEmpty()) Text(tr("${v.track.country}, ${v.track.km} km reales"), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(
                                (v.forecast.ifEmpty { if (v.rain) tr("🌧 Lluvia") else tr("☀️ Seco") }) + (if (v.twoComp) tr("\n🛞 Dos compuestos de seco obligatorios (parada en boxes)") else "") + "\n" + (if (v.night) tr("🌙 Noche") else if (v.dusk) tr("🌇 Atardecer") else tr("🌤 Mañana")),
                                fontSize = 13.sp, color = if (v.rain || v.night || v.dusk) Pit.Braid else MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Text(
                                (if (v.minutes > 0) tr("Resistencia de ${v.minutes} min") else "${v.laps} vueltas") + tr(", cuerda ${v.track.length} m") +
                                    (if (v.track.record.isNotEmpty()) tr(", récord ${v.track.record}") else ""),
                                fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        TrackMap(v.track.map, Modifier.size(110.dp))
                    }
                }
            }
            items(v.notes.size, key = { "n$it" }) { i -> Text(v.notes[i], fontSize = 13.sp, color = Pit.Gold) }
            v.banter?.let { b ->
                item(key = "banter") {
                    PitCard(Modifier.fillMaxWidth(), accent = Color(0xFFB9C7D8)) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(b.who, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(b.line, style = MaterialTheme.typography.bodyLarge, fontStyle = FontStyle.Italic)
                        }
                    }
                }
            }
            v.format?.let { f ->
                item(key = "fmt") {
                    PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold, accentWidth = 2.dp) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(f.label, style = MaterialTheme.typography.titleMedium, color = Pit.Gold)
                            Text(f.desc, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
            v.event?.let { e ->
                item(key = "event") {
                    PitCard(Modifier.fillMaxWidth(), accent = Pit.Braid, accentWidth = 2.dp) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(e.title, style = MaterialTheme.typography.titleMedium, color = Pit.Braid)
                            Text(e.text, style = MaterialTheme.typography.bodyMedium)
                            Button(onClick = { onEvent("eventA") }, modifier = Modifier.fillMaxWidth()) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(e.a, fontWeight = FontWeight.Bold)
                                    if (e.ad.isNotEmpty()) Text(e.ad, fontSize = 11.sp)
                                }
                            }
                            OutlinedButton(onClick = { onEvent("eventB") }, modifier = Modifier.fillMaxWidth()) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(e.b, fontWeight = FontWeight.Bold)
                                    if (e.bd.isNotEmpty()) Text(e.bd, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }
                    }
                }
            }
            if (v.nemesis != null || v.mods.isNotEmpty()) item(key = "nem") {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.padding(horizontal = 4.dp)) {
                    v.nemesis?.let { n ->
                        val d = n.diff
                        Text(
                            tr("⚔️ Rival directo: ${n.name}, ") + when { d > 0 -> tr("te saca $d pts"); d < 0 -> tr("a ${-d} pts de ti"); else -> tr("empatados a puntos") } + tr(". Ganarle da un 15 % extra."),
                            fontSize = 13.sp, color = Color(0xFFD84336),
                        )
                    }
                    if (v.mods.isNotEmpty()) Text(tr("Para esta carrera: ") + v.mods.joinToString(", "), fontSize = 13.sp, color = Pit.Braid)
                }
            }
            v.sponsor?.let { sp ->
                item(key = "sponsor") {
                    PitCard(Modifier.fillMaxWidth()) {
                        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(42.dp).clip(RoundedCornerShape(10.dp)).background(parseHex(sp.color)), contentAlignment = Alignment.Center) {
                                Text(sp.name.split(" ").mapNotNull { it.firstOrNull()?.toString() }.take(2).joinToString(""), fontWeight = FontWeight.Black, color = Color.White)
                            }
                            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                                Text(sp.name, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text("🎯 ${sp.goal}", style = MaterialTheme.typography.titleSmall)
                                Text("Prima ${formatMoney(sp.bonus)}", fontSize = 13.sp, color = Pit.Gold)
                            }
                        }
                    }
                }
            }
            v.car?.let { car ->
                item(key = "car") {
                    PitCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                CarIcon(car.id, icon)
                                Text(car.name, style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(start = 10.dp))
                            }
                            StatBars(car.bars)
                            WearBar(tr("Neumáticos"), car.tyre)
                            WearBar(tr("Trencillas"), car.braid)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(onClick = { act("setup") }, modifier = Modifier.weight(1f)) { Text(tr("Puesta a punto")) }
                                OutlinedButton(onClick = onShop, modifier = Modifier.weight(1f)) { Text(tr("Taller")) }
                            }
                        }
                    }
                }
            }
            v.quali?.let { q ->
                item(key = "quali") {
                    PitCard(Modifier.fillMaxWidth(), accent = if (q.done) Pit.Red else Color(0xFFD3DDE8), accentWidth = if (q.done) 2.dp else 1.dp) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            if (!q.done) {
                                Text(tr("Clasificación"), style = MaterialTheme.typography.titleMedium)
                                Text(q.text, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(onClick = { preRace = "quali" }, modifier = Modifier.weight(1f)) { Text(tr("Clasificar")) }
                                    OutlinedButton(onClick = { act("skip") }, modifier = Modifier.weight(1f)) { Text(tr("Saltar y salir último")) }
                                }
                            } else {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text("${q.pos}º", style = MaterialTheme.typography.headlineSmall, color = Pit.Gold)
                                    Spacer(Modifier.width(10.dp))
                                    if (q.laneColor.isNotEmpty()) Box(Modifier.size(12.dp).clip(CircleShape).background(parseHex(q.laneColor)))
                                    Text("  ${q.text}", style = MaterialTheme.typography.titleSmall)
                                }
                                RaceButton(if (v.event != null) tr("Decide antes el evento") else tr("¡A la parrilla!"), { preRace = "race" }, Modifier.fillMaxWidth(), enabled = v.event == null)
                            }
                        }
                    }
                }
            }
            item(key = "st") { SectionTitle(if (v.quick) tr("Parrilla") else tr("Clasificación general")) }
            item(key = "table") { Standings(v.standings) }
            if (v.upcoming.size > 1) {
                item(key = "upt") { SectionTitle(tr("Calendario")) }
                item(key = "up") {
                    PitCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(vertical = 6.dp)) {
                            v.upcoming.forEachIndexed { i, u ->
                                Row(
                                    Modifier.fillMaxWidth().background(if (u.now) Pit.Red.copy(alpha = 0.16f) else Color.Transparent).padding(horizontal = 12.dp, vertical = 6.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text("${i + 1}", color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.width(24.dp))
                                    Text(u.track, modifier = Modifier.weight(1f), fontSize = 14.sp, color = if (u.done) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    if (u.format.isNotEmpty()) Text(u.format, fontSize = 12.sp, color = Pit.Gold)
                                    if (u.done) Text("  ✓", fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }
                    }
                }
            }
            if (v.news.isNotEmpty()) {
                item(key = "newst") { SectionTitle(tr("Noticias del paddock")) }
                items(v.news.size, key = { "nw$it" }) { i -> Text("• ${v.news[i]}", fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(horizontal = 4.dp)) }
            }
            if (v.team.isNotEmpty()) item(key = "team") { Text(v.team, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            if (v.log.isNotEmpty()) {
                item(key = "lt") { SectionTitle(tr("Resultados")) }
                items(v.log.size, key = { "l$it" }) { i ->
                    val l = v.log[i]
                    Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp)) {
                        Text("${i + 1}. ${l.track}", modifier = Modifier.weight(1f), fontSize = 14.sp)
                        Text(when (l.pos) { 1 -> "🥇"; 2 -> "🥈"; 3 -> "🥉"; else -> "${l.pos}º" }, fontSize = 14.sp)
                    }
                }
            }
            item(key = "quit") {
                TextButton(onClick = { confirmQuit = true }, modifier = Modifier.fillMaxWidth()) {
                    Text(if (v.quick) tr("Cancelar carrera") else tr("Abandonar campeonato"), color = Color(0xFFD93025))
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
    if (confirmQuit) AlertDialog(
        onDismissRequest = { confirmQuit = false },
        title = { Text(if (v?.quick == true) tr("¿Cancelar la carrera?") else tr("¿Abandonar el campeonato?")) },
        text = { Text(if (v?.quick == true) tr("Vuelves al menú.") else tr("Perderás la inscripción y los puntos conseguidos.")) },
        confirmButton = { Button(onClick = { confirmQuit = false; act("quit") }) { Text(if (v?.quick == true) tr("Cancelar carrera") else tr("Abandonar")) } },
        dismissButton = { TextButton(onClick = { confirmQuit = false }) { Text(tr("Seguir")) } },
    )
}

@Composable
private fun Standings(rows: List<StandingRow>) {
    PitCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(vertical = 6.dp)) {
            rows.forEach { r ->
                Row(
                    Modifier.fillMaxWidth().background(if (r.me) Pit.Red.copy(alpha = 0.16f) else Color.Transparent).padding(horizontal = 12.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("${r.pos}", style = MaterialTheme.typography.titleMedium, color = if (r.pos <= 3) Pit.Gold else MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.width(26.dp))
                    Column(Modifier.weight(1f)) {
                        Text(r.name + if (r.mate) " 🤝" else "", fontWeight = if (r.me) FontWeight.Bold else FontWeight.SemiBold, fontSize = 14.sp)
                        Text(listOf(r.car, r.trait).filter { it.isNotEmpty() }.joinToString(", "), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    if (r.duels.isNotEmpty()) Text(r.duels, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(horizontal = 8.dp))
                    Text("${r.pts}", style = MaterialTheme.typography.titleMedium, modifier = Modifier.width(36.dp), textAlign = androidx.compose.ui.text.style.TextAlign.End)
                }
            }
        }
    }
}
