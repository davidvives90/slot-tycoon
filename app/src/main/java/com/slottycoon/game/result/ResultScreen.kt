package com.slottycoon.game.result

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
}

@Composable
fun ResultRoute(vm: ResultViewModel = viewModel()) {
    val v by vm.view.collectAsStateWithLifecycle()
    LaunchedEffect(Unit) { vm.reload() }
    ResultScreen(v, vm::next)
}

private fun posColor(p: Int) = when (p) { 1 -> Pit.Gold; 2 -> Color(0xFF8A99AD); 3 -> Color(0xFFB8692E); else -> Pit.Chalk }
private fun secColor(c: String) = when (c) { "p" -> Color(0xFF8E3FD6); "g" -> Color(0xFF12A150); "y" -> Color(0xFFC79A00); else -> Color(0xFF7A8BA0) }
private fun t3(v: Double) = String.format(Locale.ROOT, "%.3f", v)

@Composable
fun ResultScreen(v: ResultView?, onNext: () -> Unit) {
    val snackbar = remember { SnackbarHostState() }
    GameScreenScaffold("Resultado", v?.money ?: 0.0, snackbar, onNext) { mod ->
        if (v == null || !v.ok) return@GameScreenScaffold
        val pop = remember { Animatable(0.6f) }
        LaunchedEffect(v.pos) { pop.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessLow)) }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item(key = "hero") {
                Column(Modifier.fillMaxWidth().padding(vertical = 6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("${v.pos}º", fontFamily = Display, fontWeight = FontWeight.Black, fontSize = 84.sp, color = posColor(v.pos), modifier = Modifier.scale(pop.value))
                    Text(v.track, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (v.format.isNotEmpty()) Text(v.format, style = MaterialTheme.typography.titleSmall, color = Pit.Gold)
                }
            }
            item(key = "prize") {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.5f)) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Line("Premio" + if (v.replay) " (campeonato ya ganado: 60 %)" else "", "+" + formatMoney(v.prize), Pit.Gold, big = true)
                        v.mate?.let { Line("🤝 ${it.name} acabó ${it.pos}º", "+" + formatMoney(it.prize), Pit.Gold) }
                        v.extras.forEach { x -> Line(x.label, (if (x.amount >= 0) "+" else "−") + formatMoney(kotlin.math.abs(x.amount)), if (x.amount >= 0) Pit.Gold else Color(0xFFD84336)) }
                        if (v.wages > 0) Line("Sueldos del equipo", "−" + formatMoney(v.wages), Color(0xFFD84336))
                        v.sponsor?.let { Line("${it.name}: ${it.goal}", if (it.ok) "+" + formatMoney(it.pay) else "No cumplido", if (it.ok) Color(0xFF12A150) else Color(0xFFB26A00)) }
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
            item(key = "rt") { SectionTitle(if (v.timed) "Clasificación" else "Clasificación, ${v.laps} vueltas") }
            items(v.rows, key = { "r" + it.pos }) { RowCard(it) }
            item(key = "legend") {
                Text("Morado: lo mejor de la carrera. Verde: mejor personal. Los sectores son los mejores parciales de cada piloto.", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            item(key = "wear") {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Desgaste de tu coche", style = MaterialTheme.typography.titleSmall)
                        WearBar("Neumáticos", v.tyre); WearBar("Trencillas", v.braid)
                        if (v.dmg > 0.005) WearBar("Daños", v.dmg)
                        if (v.hits > 0) Text("${v.hits} golpe" + (if (v.hits > 1) "s" else "") + " en esta carrera. Repara el chasis en el taller.", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
            item(key = "next") { RaceButton(if (v.isFinal) "Ver clasificación final" else "Continuar", onNext, Modifier.fillMaxWidth()) }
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

@Composable
private fun RowCard(r: ResultRow) {
    PitCard(Modifier.fillMaxWidth(), accent = if (r.me) Pit.Red else Color(0xFFD3DDE8), accentWidth = if (r.me) 2.dp else 1.dp) {
        Row(Modifier.padding(horizontal = 12.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("${r.pos}", style = MaterialTheme.typography.headlineSmall, color = posColor(r.pos), modifier = Modifier.width(30.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(9.dp).clip(CircleShape).background(parseHex(r.color)))
                    Text("  " + r.name, fontWeight = if (r.me) FontWeight.Bold else FontWeight.SemiBold, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                val extra = buildList {
                    add(r.car)
                    if (r.top > 0) add("punta ${r.top} km/h")
                    if (r.offs > 0) add("${r.offs} " + if (r.offs > 1) "salidas" else "salida")
                    if (r.stops > 0) add("${r.stops} " + if (r.stops > 1) "paradas" else "parada")
                    if (r.pen > 0) add("+${r.pen.toInt()} s de sanción")
                }
                Text(extra.joinToString(", "), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    r.sectors.forEachIndexed { k, s ->
                        val c = secColor(r.secColors.getOrNull(k) ?: "")
                        Text(if (s > 0) String.format(Locale.ROOT, "%.2f", s) else "--", fontSize = 10.sp, color = Color(0xFF0C1828), fontWeight = FontWeight.Bold,
                            modifier = Modifier.clip(RoundedCornerShape(3.dp)).background(c).padding(horizontal = 4.dp))
                    }
                }
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(if (r.total < 0) "Abandono" else t3(r.total), style = MaterialTheme.typography.titleMedium)
                if (r.gap >= 0) Text("+" + t3(r.gap), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text("VR " + (if (r.best > 0) t3(r.best) else "--"), fontSize = 11.sp, color = if (r.fastest) Color(0xFF8E3FD6) else MaterialTheme.colorScheme.onSurfaceVariant)
                Text("+${r.pts} pts", fontSize = 12.sp, color = Pit.Gold, textAlign = TextAlign.End)
            }
        }
    }
}
