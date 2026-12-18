package com.slottycoon.game.result

import com.slottycoon.game.ui.tr

import android.app.Application
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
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
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import com.slottycoon.game.SlotTycoonApp
import com.slottycoon.game.engine.ResultRow
import com.slottycoon.game.engine.ResultView
import com.slottycoon.game.ui.Display
import com.slottycoon.game.ui.GameScreenScaffold
import com.slottycoon.game.ui.Pit
import com.slottycoon.game.ui.PitCard
import com.slottycoon.game.ui.RaceButton
import com.slottycoon.game.ui.SectionTitle
import com.slottycoon.game.ui.WearBar
import com.slottycoon.game.ui.formatMoney
import com.slottycoon.game.ui.parseHex
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.util.Locale

class ResultViewModel(app: Application) : AndroidViewModel(app) {
    private val engine = (app as SlotTycoonApp).engine
    private val _view = MutableStateFlow<ResultView?>(null)
    val view: StateFlow<ResultView?> = _view.asStateFlow()
    fun reload() { viewModelScope.launch { _view.value = engine.result() } }
    fun next() { viewModelScope.launch { engine.champAction("next") } }
    fun share() { viewModelScope.launch { engine.call("shareClip") } }
}

@Composable
fun ResultRoute(vm: ResultViewModel = viewModel()) {
    val v by vm.view.collectAsStateWithLifecycle()
    LaunchedEffect(Unit) { vm.reload() }
    ResultScreen(v, vm::next, vm::share)
}

private fun posColor(p: Int) = when (p) { 1 -> Pit.Gold; 2 -> Color(0xFF8A99AD); 3 -> Color(0xFFB8692E); else -> Pit.Chalk }
private fun secColor(c: String) = when (c) { "p" -> Color(0xFF8E3FD6); "g" -> Color(0xFF12A150); "y" -> Color(0xFFC79A00); else -> Color(0xFF7A8BA0) }
private fun t3(v: Double) = String.format(Locale.ROOT, "%.3f", v)

@Composable
fun ResultScreen(v: ResultView?, onNext: () -> Unit, onShare: () -> Unit = {}) {
    val snackbar = remember { SnackbarHostState() }
    GameScreenScaffold(tr("Resultado"), v?.money ?: 0.0, snackbar, onNext) { mod ->
        if (v == null || !v.ok) return@GameScreenScaffold
        val pop = remember { Animatable(0.6f) }
        LaunchedEffect(v.pos) { pop.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessLow)) }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item(key = "hero") {
                Column(Modifier.fillMaxWidth().padding(vertical = 6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("${v.pos}º", fontFamily = Display, fontWeight = FontWeight.Black, fontSize = 84.sp, color = posColor(v.pos), modifier = Modifier.scale(pop.value))
                    Text(v.track, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (v.format.isNotEmpty()) Text(v.format, style = MaterialTheme.typography.titleSmall, color = Pit.Gold)
                    // v6.10: vídeo de la repetición del final
                    if (v.clip) OutlinedButton(onClick = onShare, modifier = Modifier.padding(top = 8.dp)) { Text(tr("🎬 Compartir vídeo del final")) }
                }
            }
            // v6.9: sin podio animado: la clasificación completa va primero, como en una hoja oficial de F1
            item(key = "rt") { SectionTitle(if (v.timed) tr("Clasificación") else tr("Clasificación · ${v.laps} vueltas")) }
            item(key = "cls") { ClassTable(v.rows) }
            item(key = "pace") { PaceTable(v.rows) }
            item(key = "secs") { SectorTable(v.rows) }
            if (!v.online) item(key = "prize") {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.5f)) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Line(tr("Premio") + if (v.replay) tr(" (campeonato ya ganado: 45 %)") else "", "+" + formatMoney(v.prize), Pit.Gold, big = true)
                        v.mate?.let { Line(tr("🤝 ${it.name} acabó ${it.pos}º"), "+" + formatMoney(it.prize), Pit.Gold) }
                        v.extras.forEach { x -> Line(x.label, (if (x.amount >= 0) "+" else "−") + formatMoney(kotlin.math.abs(x.amount)), if (x.amount >= 0) Pit.Gold else Color(0xFFD84336)) }
                        if (v.wages > 0) Line(tr("Sueldos del equipo"), "−" + formatMoney(v.wages), Color(0xFFD84336))
                        v.sponsor?.let { Line("${it.name}: ${it.goal}", if (it.ok) "+" + formatMoney(it.pay) else tr("No cumplido"), if (it.ok) Color(0xFF12A150) else Color(0xFFB26A00)) }
                    }
                }
            }
            v.report?.let { rep ->
                item(key = "report") { RaceReportCard(rep) }
                item(key = "tel") { TelemetryCard(rep) }
            }
            if (v.notes.isNotEmpty()) item(key = "notes") {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.5f)) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) { v.notes.forEach { Text(it, fontSize = 13.sp) } }
                }
            }
            if (!v.online) item(key = "wear") {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(tr("Desgaste de tu coche"), style = MaterialTheme.typography.titleSmall)
                        WearBar(tr("Neumáticos"), v.tyre); WearBar(tr("Trencillas"), v.braid)
                        if (v.dmg > 0.005) WearBar(tr("Daños"), v.dmg)
                        if (v.hits > 0) Text("${v.hits} golpe" + (if (v.hits > 1) "s" else "") + tr(" en esta carrera. Repara el chasis en el taller."), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
            item(key = "next") { RaceButton(if (v.online) tr("Volver a la sala") else if (v.isFinal) tr("Ver clasificación final") else tr("Continuar"), onNext, Modifier.fillMaxWidth()) }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
}

@Composable
private fun Line(label: String, value: String, color: Color, big: Boolean = false) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(label, modifier = Modifier.weight(1f), fontSize = if (big) 16.sp else 13.sp)
        Text(value, color = color, style = if (big) MaterialTheme.typography.headlineSmall else MaterialTheme.typography.titleMedium)
    }
}

// ===== v6.9: hoja de clasificación tipo F1 =====
private val Ink = Color(0xFF0C1828)
private val Mute = Color(0xFF6B7C90)

@Composable
private fun TableCard(title: String, header: List<Pair<String, Float>>, content: @Composable () -> Unit) {
    PitCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(start = 8.dp, end = 4.dp, top = 10.dp, bottom = 10.dp)) {
            if (title.isNotEmpty()) Text(title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(start = 2.dp, bottom = 6.dp))
            Row(Modifier.fillMaxWidth().padding(start = 4.dp, end = 10.dp, bottom = 4.dp)) {
                header.forEachIndexed { k, (h, w) ->
                    Text(h, Modifier.weight(w), fontSize = 10.sp, color = Mute, fontWeight = FontWeight.Bold, letterSpacing = 0.5.sp,
                        textAlign = if (k <= 1) TextAlign.Start else TextAlign.End, maxLines = 1)
                }
            }
            content()
        }
    }
}

@Composable
private fun TRow(me: Boolean, even: Boolean, content: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit) {
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(4.dp))
        .background(if (me) Pit.Red.copy(alpha = 0.10f) else if (even) Color(0xFFF1F5F9) else Color.Transparent)
        .padding(start = 4.dp, end = 10.dp, top = 6.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically, content = content)
}

@Composable
private fun androidx.compose.foundation.layout.RowScope.Cell(t: String, w: Float, bold: Boolean = false, color: Color = Ink, start: Boolean = false, size: Int = 12) =
    Text(t, Modifier.weight(w), fontSize = size.sp, fontWeight = if (bold) FontWeight.Bold else FontWeight.Medium, color = color,
        textAlign = if (start) TextAlign.Start else TextAlign.End, maxLines = 1, overflow = TextOverflow.Clip)

@Composable
private fun androidx.compose.foundation.layout.RowScope.NameCell(r: ResultRow, w: Float, sub: Boolean) {
    Row(Modifier.weight(w), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.width(3.dp).height(if (sub) 26.dp else 16.dp).background(parseHex(r.color)))
        Column(Modifier.padding(start = 6.dp)) {
            Text(r.name, fontSize = 12.sp, fontWeight = if (r.me) FontWeight.Black else FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis, color = Ink)
            if (sub) {
                val extra = buildList {
                    add(r.car)
                    if (r.offs > 0) add("${r.offs} " + if (r.offs > 1) tr("salidas") else tr("salida"))
                    if (r.stops > 0) add("${r.stops} " + if (r.stops > 1) tr("paradas") else tr("parada"))
                    if (r.pen > 0) add(tr("+${r.pen.toInt()} s sanción"))
                }
                Text(extra.joinToString(" · "), fontSize = 10.sp, color = Mute, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

@Composable
private fun ClassTable(rows: List<ResultRow>) {
    TableCard("", listOf("POS" to 0.55f, "PILOTO" to 2.6f, "TIEMPO" to 1.5f, "INT." to 1.25f, "LÍDER" to 1.25f, "PTS" to 0.85f)) {
        rows.forEachIndexed { i, r ->
            TRow(r.me, i % 2 == 1) {
                Text("${r.pos}", Modifier.weight(0.55f), fontFamily = Display, fontWeight = FontWeight.Black, fontSize = 18.sp, color = posColor(r.pos))
                NameCell(r, 2.6f, true)
                Cell(r.tTotal.ifEmpty { if (r.total < 0) tr("Abandono") else t3(r.total) }, 1.5f, bold = i == 0)
                Cell(r.tInt.ifEmpty { if (i == 0) "" else "--" }, 1.25f, color = Mute, size = 11)
                Cell(r.tLead.ifEmpty { if (i == 0) tr("Líder") else "--" }, 1.25f, color = if (i == 0) Pit.Gold else Mute, size = 11)
                Cell("${r.pts}", 0.85f, bold = true, color = Pit.Gold)
            }
        }
    }
}

@Composable
private fun PaceTable(rows: List<ResultRow>) {
    TableCard(tr("Ritmo de carrera"), listOf("" to 0.0001f, "PILOTO" to 2.6f, "V. RÁPIDA" to 1.45f, "V. MEDIA" to 1.35f, "MEDIA" to 1.15f, "PUNTA" to 1.25f)) {
        rows.forEachIndexed { i, r ->
            TRow(r.me, i % 2 == 1) {
                Spacer(Modifier.weight(0.0001f))
                NameCell(r, 2.6f, false)
                Cell(r.tBest.ifEmpty { if (r.best > 0) t3(r.best) else "--" }, 1.45f, bold = r.fastest, color = if (r.fastest) Color(0xFF8E3FD6) else Ink)
                Cell(r.tAvg.ifEmpty { "--" }, 1.35f)
                Cell(if (r.kmh > 0) "${r.kmh}" else "--", 1.15f, color = Mute)
                Cell(if (r.top > 0) "${r.top}" else "--", 1.25f, color = Mute)
            }
        }
        Text(tr("Media y punta en km/h a escala real. V. media: tiempo total entre vueltas."), fontSize = 10.sp, color = Mute, modifier = Modifier.padding(top = 6.dp))
    }
}

@Composable
private fun SectorTable(rows: List<ResultRow>) {
    val n = rows.maxOfOrNull { it.sectors.size } ?: 0
    if (n == 0) return
    TableCard(tr("Mejores sectores"), listOf("" to 0.0001f, "PILOTO" to 2.6f) + (1..n).map { "S$it" to 1.3f }) {
        rows.forEachIndexed { i, r ->
            TRow(r.me, i % 2 == 1) {
                Spacer(Modifier.weight(0.0001f))
                NameCell(r, 2.6f, false)
                for (k in 0 until n) {
                    val s = r.tSec.getOrNull(k) ?: r.sectors.getOrNull(k)?.let { if (it > 0) String.format(Locale.ROOT, "%.2f", it) else "--" } ?: "--"
                    val c = r.secColors.getOrNull(k) ?: ""
                    Box(Modifier.weight(1.3f), contentAlignment = Alignment.CenterEnd) {
                        Text(s, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = if (c == "p") Color.White else Ink,
                            modifier = Modifier.clip(RoundedCornerShape(3.dp)).background(if (c == "p") secColor(c) else Color.Transparent).padding(horizontal = 4.dp, vertical = 1.dp))
                    }
                }
            }
        }
        Text(tr("En morado, el mejor tiempo de la carrera en cada sector."), fontSize = 10.sp, color = Mute, modifier = Modifier.padding(top = 6.dp))
    }
}

