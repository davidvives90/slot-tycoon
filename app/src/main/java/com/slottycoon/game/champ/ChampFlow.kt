package com.slottycoon.game.champ

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.slottycoon.game.engine.*
import com.slottycoon.game.ui.*
import kotlinx.coroutines.launch

// ---------- Patrocinador ----------
@Composable
fun SponsorRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    val rpc = rememberRpc { call("sponsor") }
    fun sign(i: Int) { scope.launch { engine.call("sponsorSign", i); engine.go("champ") } }
    GameScreenScaffold(tr("Patrocinio"), rememberMoney(), snackbar, { scope.launch { engine.champAction("home") } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(d.jStr("champ"), style = MaterialTheme.typography.headlineSmall)
                    Text(tr("Varias marcas quieren tu coche para este campeonato. Cobras la firma ahora y la prima si cumples el objetivo al final."), fontSize = 13.sp, color = Pit.Fog)
                }
            }
            items(d.jArr("offers").withIndex().toList(), key = { it.index }) { (i, o) ->
                val col = parseHex(o.jStr("color"))
                PitCard(Modifier.fillMaxWidth(), accent = col.copy(alpha = 0.7f), accentWidth = 2.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(44.dp).clip(RoundedCornerShape(10.dp)).background(col), contentAlignment = Alignment.Center) {
                                Text(o.jStr("name").split(" ").mapNotNull { it.firstOrNull()?.toString() }.take(2).joinToString(""), fontWeight = FontWeight.Black, color = Color.White)
                            }
                            Text(o.jStr("name"), style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(start = 12.dp))
                        }
                        Text("🎯 " + o.jStr("goal"), style = MaterialTheme.typography.bodyLarge)
                        KeyValue(tr("Firma (ahora)"), "+" + formatMoney(o.jDbl("retainer")), Pit.Gold)
                        KeyValue(tr("Prima si cumples"), formatMoney(o.jDbl("bonus")), Pit.Gold)
                        Button(onClick = { sign(i) }, Modifier.fillMaxWidth()) { Text(tr("Firmar")) }
                    }
                }
            }
            item { TextButton(onClick = { sign(-1) }, modifier = Modifier.fillMaxWidth()) { Text(tr("Correr sin patrocinador")) } }
        }
    }
}

// ---------- Clasificación y elección de carril ----------
@Composable
fun QualiRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    val rpc = rememberRpc { call("quali") }
    GameScreenScaffold(tr("Clasificación"), rememberMoney(), snackbar, { scope.launch { engine.champAction("home") } }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        if (!d.jBool("ok")) return@GameScreenScaffold
        val mine = d.jBool("mine")
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item { Text(d.jStr("track"), style = MaterialTheme.typography.headlineSmall) }
            item {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(vertical = 6.dp)) {
                        d.jArr("rows").forEach { r ->
                            Row(
                                Modifier.fillMaxWidth().background(if (r.jBool("me")) Pit.Red.copy(alpha = 0.16f) else Color.Transparent).padding(horizontal = 12.dp, vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text("${r.jInt("pos")}", style = MaterialTheme.typography.titleMedium, color = if (r.jInt("pos") <= 3) Pit.Gold else Pit.Fog, modifier = Modifier.width(26.dp))
                                Text(r.jStr("name") + if (r.jBool("pole")) "  POLE" else "", Modifier.weight(1f), fontWeight = if (r.jBool("me")) FontWeight.Bold else FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(r.jStr("time").ifEmpty { tr("sin tiempo") }, fontSize = 13.sp, color = Pit.Fog, modifier = Modifier.padding(horizontal = 8.dp))
                                if (r.jStr("color").isNotEmpty()) Box(Modifier.size(10.dp).clip(CircleShape).background(parseHex(r.jStr("color"))))
                                Text(" " + r.jStr("slot"), fontSize = 13.sp, modifier = Modifier.widthIn(min = 64.dp))
                            }
                        }
                    }
                }
            }
            if (mine) {
                item { SectionTitle(tr("Te toca elegir carril")) }
                item { Text(tr("El interior es más corto pero tiene curvas más cerradas. Mira tu tiempo estimado en cada uno."), fontSize = 13.sp, color = Pit.Fog) }
                items(d.jArr("lanes"), key = { it.jInt("id") }) { l ->
                    val c = parseHex(l.jStr("color"))
                    PitCard(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).clickable { scope.launch { engine.call("qualiPick", l.jInt("id")); rpc.reload() } }, accent = c.copy(alpha = 0.8f), accentWidth = 2.dp) {
                        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(16.dp).clip(CircleShape).background(c))
                            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                                Text("Carril " + l.jStr("name"), style = MaterialTheme.typography.titleMedium)
                                Text(tr("Cuerda ${l.jDbl(")len")} m" + if (l.jDbl("rmin") > 0) tr(", curva más cerrada R ${l.jDbl(")rmin")} m" else "", fontSize = 12.sp, color = Pit.Fog)
                            }
                            Text("≈ " + l.jStr("est"), style = MaterialTheme.typography.titleSmall, color = Pit.Gold)
                        }
                    }
                }
            } else {
                item { RaceButton(tr("Continuar"), { scope.launch { engine.call("qualiDone"); engine.go("champ") } }, Modifier.fillMaxWidth()) }
            }
        }
    }
}

// ---------- Final del campeonato ----------
@Composable
fun FinalRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    val rpc = rememberRpc { call("final") }
    fun leave(to: String) { scope.launch { engine.call("finalDone"); engine.go(to) } }
    androidx.activity.compose.BackHandler { leave("home") }
    GameScreenScaffold(tr("Final del campeonato"), rememberMoney(), snackbar, { leave("home") }) { mod ->
        val d = rpc.data ?: return@GameScreenScaffold
        if (!d.jBool("ok")) return@GameScreenScaffold
        val pos = d.jInt("pos")
        val pop = remember { Animatable(0.5f) }
        LaunchedEffect(pos) { pop.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessLow)) }
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(if (pos == 1) tr("🏆 CAMPEÓN") else "${pos}º", fontFamily = Display, fontWeight = FontWeight.Black, fontSize = if (pos == 1) 52.sp else 84.sp,
                        color = when (pos) { 1 -> Pit.Gold; 2 -> Color(0xFF8A99AD); 3 -> Color(0xFFB8692E); else -> Pit.Chalk }, modifier = Modifier.scale(pop.value))
                    Text(d.jStr("champ"), style = MaterialTheme.typography.titleMedium, color = Pit.Fog)
                }
            }
            item { Podium(d.jArr("podium"), engine) }
            item {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.5f)) {
                    Row(Modifier.padding(14.dp)) { KeyValue(tr("Premio final"), "+" + formatMoney(d.jDbl("bonus")), Pit.Gold) }
                }
            }
            val cn = d.jArr("notes").map { it.jText }
            if (cn.isNotEmpty()) item {
                PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.6f), accentWidth = 2.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) { cn.forEach { Text(it, fontSize = 13.sp) } }
                }
            }
            val un = d.jArr("unlocked").map { it.jText }
            if (un.isNotEmpty()) item {
                PitCard(Modifier.fillMaxWidth(), accent = Color(0xFF12A150), accentWidth = 2.dp) {
                    Text(tr("🔓 Desbloqueado: ") + un.joinToString(", "), Modifier.padding(14.dp), fontWeight = FontWeight.SemiBold)
                }
            }
            val back = d.jArr("rentalBack").map { it.jText }
            if (back.isNotEmpty()) item { Text(tr("🔑 Has devuelto el coche de alquiler: ") + back.joinToString(", "), fontSize = 13.sp, color = Pit.Fog) }
            if (d.jBool("needPodium")) item { Text(tr("Necesitas acabar en el podio para desbloquear el siguiente campeonato."), fontSize = 13.sp, color = Color(0xFFB26A00)) }
            item { SectionTitle(tr("Clasificación final")) }
            item {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(vertical = 6.dp)) {
                        d.jArr("standings").forEach { r ->
                            Row(
                                Modifier.fillMaxWidth().background(if (r.jBool("me")) Pit.Red.copy(alpha = 0.16f) else Color.Transparent).padding(horizontal = 12.dp, vertical = 7.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text("${r.jInt("pos")}", style = MaterialTheme.typography.titleMedium, color = if (r.jInt("pos") <= 3) Pit.Gold else Pit.Fog, modifier = Modifier.width(26.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(r.jStr("name"), fontWeight = if (r.jBool("me")) FontWeight.Bold else FontWeight.SemiBold, fontSize = 14.sp)
                                    Text(r.jStr("car"), fontSize = 11.sp, color = Pit.Fog, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                                Text("${r.jInt("pts")}", style = MaterialTheme.typography.titleMedium)
                            }
                        }
                    }
                }
            }
            if (d.jBool("quick")) {
                item { RaceButton(tr("Otra carrera rápida"), { leave("quick") }, Modifier.fillMaxWidth()) }
                item { OutlinedButton(onClick = { leave("home") }, Modifier.fillMaxWidth()) { Text(tr("Volver al garaje")) } }
            } else {
                item { RaceButton(tr("Volver al garaje"), { leave("home") }, Modifier.fillMaxWidth()) }
            }
            item { Spacer(Modifier.height(16.dp)) }
        }
    }
}

@Composable
private fun Podium(rows: List<kotlinx.serialization.json.JsonElement>, engine: GameEngine) {
    // 2º - 1º - 3º, con escalones de distinta altura
    val order = listOf(1, 0, 2).filter { it < rows.size }
    Row(Modifier.fillMaxWidth().height(210.dp), verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        order.forEach { i ->
            val r = rows[i]
            val h = when (i) { 0 -> 110.dp; 1 -> 80.dp; else -> 60.dp }
            val col = when (i) { 0 -> Pit.Gold; 1 -> Color(0xFF8A99AD); else -> Color(0xFFB8692E) }
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                CarIcon(r.jInt("carId"), engine::carIcon, width = 96.dp, height = 56.dp)
                Text(r.jStr("name"), fontSize = 12.sp, fontWeight = if (r.jBool("me")) FontWeight.Bold else FontWeight.Normal, maxLines = 1, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center)
                Box(
                    Modifier.fillMaxWidth().height(h).clip(RoundedCornerShape(topStart = 10.dp, topEnd = 10.dp)).background(col.copy(alpha = 0.22f)).border(1.dp, col, RoundedCornerShape(topStart = 10.dp, topEnd = 10.dp)),
                    contentAlignment = Alignment.Center,
                ) { Text("${i + 1}", fontFamily = Display, fontWeight = FontWeight.Black, fontSize = 34.sp, color = col) }
            }
        }
    }
}
