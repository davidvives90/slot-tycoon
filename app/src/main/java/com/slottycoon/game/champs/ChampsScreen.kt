package com.slottycoon.game.champs

import androidx.compose.runtime.setValue
import com.slottycoon.game.ui.ChoiceChips
import com.slottycoon.game.ui.tr

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.ExperimentalLayoutApi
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
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.text.font.FontWeight
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.slottycoon.game.engine.ChampInfo
import com.slottycoon.game.ui.GameScreenScaffold
import com.slottycoon.game.ui.Pit
import com.slottycoon.game.ui.PitCard
import com.slottycoon.game.ui.RaceButton
import com.slottycoon.game.ui.SectionTitle
import com.slottycoon.game.ui.classColor
import com.slottycoon.game.ui.formatMoney

@Composable
fun ChampsRoute(vm: ChampsViewModel = viewModel()) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    LaunchedEffect(Unit) { vm.reload() }
    ChampsScreen(ui, vm)
}

@Composable
fun ChampsScreen(ui: ChampsUiState, actions: ChampsActions) {
    val snackbar = remember { SnackbarHostState() }
    val data = ui.data
    var disc by androidx.compose.runtime.saveable.rememberSaveable { androidx.compose.runtime.mutableStateOf("") }
    GameScreenScaffold(tr("Campeonatos"), data?.money ?: 0.0, snackbar, actions::onBack) { mod ->
        if (data == null) return@GameScreenScaffold
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            data.current?.let { cur ->
                item(key = "cur") {
                    PitCard(Modifier.fillMaxWidth(), accent = Pit.Red, accentWidth = 2.dp) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text(tr("En curso: ${cur.name}"), style = MaterialTheme.typography.titleMedium)
                            Text(tr("Carrera ${minOf(cur.race + 1, cur.total)} de ${cur.total}"), color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
                            RaceButton(tr("Continuar campeonato"), actions::onContinue, Modifier.fillMaxWidth())
                        }
                    }
                }
            }
            item(key = "find") {
                OutlinedButton(onClick = actions::onFind, modifier = Modifier.fillMaxWidth()) { Text(tr("🔍 Buscar campeonatos (oficiales y de la comunidad)")) }
            }
            if (data.season > 1) item(key = "season") { Text(tr("Temporada ${data.season}: premios más altos y rivales más rápidos."), color = Pit.Gold, fontSize = 13.sp) }
            // v6.14: circuito, rally de tramos o dragster
            item(key = "disc") {
                ChoiceChips(listOf("" to tr("🏁 Circuito"), "rally" to tr("🏔 Rally"), "drag" to tr("🚦 Dragster")), disc) { disc = it }
            }
            if (disc == "rally") item(key = "dh") { Text(tr("Tramos de tierra de salida a meta, crono contra crono: los rivales corren a la vez pero no se ven. Cada 10 s, un parcial con tu puesto."), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            if (disc == "drag") item(key = "dh") { Text(tr("Aceleración en recta con árbol de luces: cuenta tu reacción al verde y dosificar el gatillo para no patinar."), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            data.sections.filter { it.disc == disc }.forEach { sec ->
                val open = sec.plan || sec.title in ui.expanded
                item(key = "h_" + sec.title) {
                    Row(Modifier.fillMaxWidth().clickable { actions.onToggleSection(sec.title) }, verticalAlignment = Alignment.CenterVertically) {
                        SectionTitle(sec.title, Modifier.weight(1f))
                        val done = sec.champs.count { it.result in 1..3 }
                        if (!sec.custom) Text("$done/${sec.champs.size}", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp, modifier = Modifier.padding(top = 14.dp))
                        Text(if (open) "  ▾" else "  ▸", color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(top = 14.dp))
                    }
                }
                if (sec.sub.isNotEmpty()) item(key = "s_" + sec.title) {
                    Text(sec.sub, fontSize = 12.sp, color = if (sec.plan) Pit.Gold else MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = if (sec.plan) FontWeight.SemiBold else FontWeight.Normal)
                }
                if (open) {
                    if (sec.custom) item(key = "create") {
                        OutlinedButton(onClick = actions::onCreate, modifier = Modifier.fillMaxWidth()) { Text(tr("Crear campeonato a medida")) }
                    }
                    if (sec.custom && sec.champs.isEmpty()) item(key = "none") {
                        Text(tr("Todavía no has creado ninguno."), color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
                    }
                    items(sec.champs, key = { (if (sec.plan) "p_" else "c_") + it.id }) { ChampCard(it, actions) }
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
    when (val c = ui.confirm) {
        is ChampConfirm.Enter -> AlertDialog(
            onDismissRequest = actions::onDismiss,
            title = { Text(c.champ.name) },
            text = {
                Text(
                    (if (c.replacing != null) tr("Abandonarás «${c.replacing}». ") else "") +
                        (if (c.champ.fee > 0) tr("La inscripción cuesta ${formatMoney(c.champ.fee)}.") else tr("Inscripción gratuita.")),
                )
            },
            confirmButton = { Button(onClick = actions::onConfirm) { Text(tr("Inscribirme")) } },
            dismissButton = { TextButton(onClick = actions::onDismiss) { Text(tr("Cancelar")) } },
        )
        is ChampConfirm.Delete -> AlertDialog(
            onDismissRequest = actions::onDismiss,
            title = { Text(tr("¿Borrar «${c.champ.name}»?")) },
            text = { Text(tr("Se borra el campeonato que creaste. No afecta a tu dinero ni a tus coches.")) },
            confirmButton = { Button(onClick = actions::onConfirm) { Text(tr("Borrar")) } },
            dismissButton = { TextButton(onClick = actions::onDismiss) { Text(tr("Cancelar")) } },
        )
        null -> Unit
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ChampCard(c: ChampInfo, actions: ChampsActions) {
    val medal = when (c.result) { 1 -> "🥇"; 2 -> "🥈"; 3 -> "🥉"; 0 -> ""; else -> "${c.result}º" }
    PitCard(Modifier.fillMaxWidth().alpha(if (c.unlocked) 1f else 0.55f), accent = if (c.unlocked) classColor(c.cls).copy(alpha = 0.6f) else Color(0xFFD3DDE8)) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(c.name, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                if (medal.isNotEmpty()) Text(medal, fontSize = 20.sp)
            }
            if (c.badges.isNotEmpty()) FlowRow(horizontalArrangement = Arrangement.spacedBy(5.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                c.badges.forEach { b ->
                    Text(b, fontSize = 11.sp, color = Color(0xFF111111), modifier = Modifier.clip(RoundedCornerShape(5.dp)).background(if (b == "Monomarca") Pit.Gold else Pit.Braid).padding(horizontal = 6.dp, vertical = 1.dp))
                }
            }
            Text(
                c.req + ", " + c.races + (if (c.races == 1) " carrera" else " carreras") + ", " + (if (c.minutes > 0) "${c.minutes} min" else "${c.laps} vueltas"),
                fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            if (!c.friendly) Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                Money(tr("Inscripción"), c.fee); Money(tr("Ganar carrera"), c.prize); Money(tr("Campeón"), c.bonus)
            } else Text(tr("Amistoso: sin premios"), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Dificultad ", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                repeat(10) { i -> Box(Modifier.padding(end = 2.dp).size(width = 8.dp, height = 6.dp).clip(RoundedCornerShape(1.dp)).background(if (i < c.diff) Color(0xFFFF7A1A) else Color(0x1A0C1828))) }
            }
            if (!c.unlocked) Text("🔒 ${c.lock}", fontSize = 13.sp, color = Color(0xFFB26A00))
            else if (c.eligible == 0) Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(tr("No tienes ningún coche válido. Cómpralo o alquila un ${c.rentCar} solo para este campeonato."), fontSize = 12.sp, color = Color(0xFFB26A00))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { actions.onDealer(c) }, modifier = Modifier.weight(1f)) { Text(tr("Comprar desde ${formatMoney(c.buyFrom)}"), maxLines = 1) }
                    Button(onClick = { actions.onRent(c) }, modifier = Modifier.weight(1f)) { Text("Alquilar ${formatMoney(c.rentFee)}", maxLines = 1) }
                }
            }
            else Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Spacer(Modifier.weight(1f))
                if (c.custom) TextButton(onClick = { actions.onDelete(c) }) { Text(tr("Borrar"), color = Color(0xFFD93025)) }
                Button(onClick = { actions.onEnter(c) }, enabled = c.eligible > 0, modifier = Modifier.width(132.dp)) { Text(if (c.custom) tr("Correr") else tr("Inscribirme")) }
            }
        }
    }
}

@Composable
private fun Money(label: String, v: Double) {
    Column {
        Text(formatMoney(v), color = Pit.Gold, style = MaterialTheme.typography.titleMedium)
        Text(label, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}
