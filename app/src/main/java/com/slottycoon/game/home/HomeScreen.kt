package com.slottycoon.game.home

import androidx.compose.ui.text.style.TextAlign

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.slottycoon.game.R
import com.slottycoon.game.engine.*
import com.slottycoon.game.ui.*
import kotlinx.coroutines.launch

/** Menú principal: el garaje de casa. */
@Composable
fun HomeRoute() {
    val engine = rememberEngine()
    val scope = rememberCoroutineScope()
    val rpc = rememberRpc { call("home") }
    val d = rpc.data ?: return
    var askTutorial by remember { mutableStateOf(false) }
    var askSeason by remember { mutableStateOf(false) }
    var notice by remember(d.jStr("notice"), d.jStr("planMsg")) { mutableStateOf(d.jStr("notice").ifEmpty { d.jStr("planMsg") }) }
    LaunchedEffect(d.jBool("tutorialAsked")) {
        if (!d.jBool("tutorialAsked")) { askTutorial = true; engine.call("homeAction", "tutorialAsked") }
    }
    fun go(s: String) { scope.launch { engine.go(s) } }

    Column(
        Modifier.fillMaxSize()
            .background(Brush.radialGradient(listOf(Color.White, Color(0xFFE8EEF6), Pit.Navy), center = androidx.compose.ui.geometry.Offset(540f, -120f), radius = 1600f))
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // cabecera: logo, nombre y dinero
        Row(verticalAlignment = Alignment.CenterVertically) {
            Image(painterResource(R.drawable.logo_slot_racing), contentDescription = null, modifier = Modifier.size(52.dp).clip(RoundedCornerShape(14.dp)))
            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                Text("SLOT RACING", fontFamily = Display, fontWeight = FontWeight.Black, fontSize = 30.sp, color = Pit.Ink)
                Text(tr("Temporada ${d.jInt(")season")}", fontSize = 13.sp, color = Pit.Fog)
            }
            Surface(shape = RoundedCornerShape(50), color = Color(0xFFFFF7E0), border = androidx.compose.foundation.BorderStroke(1.dp, Pit.Gold.copy(alpha = 0.45f))) {
                Text(formatMoney(d.jDbl("money")), color = Pit.Gold, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(horizontal = 12.dp, vertical = 3.dp))
            }
        }

        // siguiente paso: una sola cosa clara que hacer ahora
        d.jGet("next")?.let { nx ->
            PitCard(Modifier.fillMaxWidth(), accent = Pit.Red, accentWidth = 2.dp) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(Pit.Red.copy(alpha = 0.1f)), contentAlignment = Alignment.Center) {
                            SlotIcon(nx.jStr("icon").ifEmpty { "flag" }, Pit.Red)
                        }
                        Column(Modifier.weight(1f).padding(start = 12.dp)) {
                            Text(tr("Siguiente paso"), fontSize = 12.sp, color = Pit.Fog)
                            Text(nx.jStr("title"), style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        }
                    }
                    Text(nx.jStr("sub"), fontSize = 13.sp, color = Pit.Ink.copy(alpha = 0.75f))
                    RaceButton(nx.jStr("btn"), {
                        val act = nx.jStr("act")
                        if (act.isNotEmpty()) scope.launch { engine.call("homeAction", act) } else go(nx.jStr("go").ifEmpty { "champs" })
                    }, Modifier.fillMaxWidth())
                }
            }
        }

        // calendario de la temporada: división y puntos
        d.jGet("plan")?.let { pl ->
            val goal = pl.jInt("goal")
            PitCard(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).clickable { go("champs") }) {
                Column(Modifier.padding(horizontal = 14.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        SlotIcon("calendar", Pit.Gold, size = 20.dp)
                        Text(tr("Calendario ${pl.jInt(")ntr(")} · División ${pl.jStr(")div")}", Modifier.weight(1f).padding(start = 8.dp), fontWeight = FontWeight.SemiBold)
                        Text(if (goal > 0) "${pl.jInt("ptstr(")}/$goal pts") else "${pl.jInt("ptstr(")} pts"), color = Pit.Gold, fontWeight = FontWeight.Bold)
                    }
                    if (goal > 0) LinearProgressIndicator(progress = { (pl.jInt("pts").toFloat() / goal).coerceIn(0f, 1f) }, Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)), color = Pit.Gold, trackColor = Color(0xFFE6EBF1))
                    Text(pl.jArr("events").joinToString("  ·  ") { e -> (if (e.jBool("done")) "✓ " else "") + e.jStr("name") }, fontSize = 12.sp, color = Pit.Fog, maxLines = 2, overflow = TextOverflow.Ellipsis)
                }
            }
        }

        // los cuatro accesos principales
        val car = d.jGet("car")
        val cur0 = d.jGet("current")
        // v6.10: opciones que se abren al ir corriendo
        val un = d.jGet("unlock")
        fun lk(k: String) = un?.jBool(k) ?: true
        val big = listOf(
            Tile("flag", tr("Correr"), if (cur0 != null) "${cur0.jStr("nametr(")} · ${cur0.jInt(")race")}/${cur0.jInt("total")}" else tr("Campeonatos")) { go(if (cur0 != null) "champ" else "champs") },
            Tile("car", tr("Garaje"), car?.jStr("name") ?: tr("Sin coche")) { go(if (car == null) "dealer" else "garage") },
            Tile("helmet", tr("Piloto"), if (d.jInt("pilotPts") > 0) "${d.jInt("pilotPtstr(")} punto(s) por repartir") else tr("Nivel ${d.jInt(")pilotLvl")}") { go("pilot") },
            Tile("globe", tr("Online"), if (!lk("online")) tr("🔒 Tras 3 carreras") else if (d.jBool("online")) tr("Evento semanal y rankings") else tr("Crea tu cuenta")) { if (lk("online")) go("online") },
        )
        big.chunked(2).forEach { row ->
            Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(10.dp)) { row.forEach { t -> BigTile(t, Modifier.weight(1f)) } }
        }

        // coche activo (compacto)
        if (car != null) PitCard(Modifier.fillMaxWidth()) {
            Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                CarIcon(car.jInt("id"), engine::carIcon, width = 110.dp, height = 62.dp)
                Column(Modifier.weight(1f).padding(start = 10.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(car.jStr("name"), style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    ClassBadge(car.jStr("clsName"), car.jStr("cls"))
                    Text("${car.jInt("cvtr(")} CV, ${car.jInt(")kg")} kg", fontSize = 12.sp, color = Pit.Fog)
                }
                OutlinedButton(onClick = { go("shop") }) { Text(tr("Taller")) }
            }
        }

        Text(tr("Más"), style = MaterialTheme.typography.titleSmall, color = Pit.Fog, modifier = Modifier.padding(top = 4.dp))
        val tiles = listOfNotNull(
            Tile("stopwatch", tr("Entrenar"), "") { go("practice") },
            if (lk("quick")) Tile("bolt", tr("Carrera rápida"), "") { go("quick") } else null,
            Tile("store", tr("Concesionario"), "") { go("dealer") },
            Tile("wrench", tr("Taller"), "") { go("shop") },
            if (lk("daily")) Tile("calendar", tr("Reto del día"), if (d.jBool("dailyDone")) tr("Hecho ✓") else "") { go("daily") } else null,
            if (lk("team")) Tile("team", tr("Equipo"), "") { go("team") } else null,
            if (lk("ach")) Tile("medal", tr("Logros"), "") { go("ach") } else null,
            if (lk("gallery")) Tile("camera", tr("Fotos"), "") { go("gallery") } else null,
            if (lk("builder")) Tile("build", tr("Crear circuito"), "") { scope.launch { engine.openWeb("builder") } } else null,
            Tile("cap", "Tutorial", if (d.jBool("tutorialDone")) "" else "+500 €") { scope.launch { engine.call("homeAction", "tutorial") } },
            Tile("gear", tr("Ajustes"), "") { go("settings") },
        )
        if (d.jStr("unlockNext").isNotEmpty()) Text(d.jStr("unlockNext"), fontSize = 12.sp, color = Pit.Fog)
        tiles.chunked(3).forEach { row ->
            Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                row.forEach { t -> TileCard(t, Modifier.weight(1f)) }
                repeat(3 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }

        if (d.jBool("canNewSeason")) {
            Button(onClick = { askSeason = true }, Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = Pit.Gold, contentColor = Pit.Navy)) {
                Text(tr("Empezar temporada ${d.jInt(")season") + 1}", fontWeight = FontWeight.Bold)
            }
        }
        Text(
            tr("Títulos ${d.jInt(")titles")} de ${d.jInt("totalChamps")}   ·   ${d.jInt("racestr(")} carreras   ·   ${formatMoney(d.jDbl(")earnedtr("))} ganados"),
            fontSize = 12.sp, color = Pit.Fog, modifier = Modifier.fillMaxWidth().padding(bottom = 18.dp),
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
        )
    }

    if (notice.isNotEmpty() && !askTutorial) AlertDialog(
        onDismissRequest = { notice = "" },
        title = { Text(tr("Novedades")) },
        text = { Text(notice) },
        confirmButton = { Button(onClick = { notice = "" }) { Text(tr("Entendido")) } },
    )
    if (askTutorial) AlertDialog(
        onDismissRequest = { askTutorial = false },
        title = { Text(tr("¡Bienvenido a Slot Racing!")) },
        text = { Text(tr("¿Quieres hacer el tutorial? Aprenderás a dominar el gatillo y te llevas 500 €.")) },
        confirmButton = { Button(onClick = { askTutorial = false; scope.launch { engine.call("homeAction", "tutorial") } }) { Text(tr("Hacer tutorial")) } },
        dismissButton = { TextButton(onClick = { askTutorial = false }) { Text(tr("Ahora no")) } },
    )
    if (askSeason) AlertDialog(
        onDismissRequest = { askSeason = false },
        title = { Text(tr("Temporada ${d.jInt(")season") + 1}") },
        text = { Text(tr("Los campeonatos vuelven a bloquearse y empiezas de nuevo la escalera, pero los rivales serán más rápidos y llevarán más mejoras. Los premios suben un 25 %. Conservas coches, dinero y equipo.")) },
        confirmButton = { Button(onClick = { askSeason = false; scope.launch { engine.call("homeAction", "season"); rpc.reload() } }) { Text(tr("Empezar")) } },
        dismissButton = { TextButton(onClick = { askSeason = false }) { Text(tr("Cancelar")) } },
    )
}

private class Tile(val icon: String, val label: String, val badge: String, val onClick: () -> Unit)

@Composable
private fun BigTile(t: Tile, modifier: Modifier) {
    // la altura crece con el texto: el subtítulo nunca se corta (aunque el móvil use letra grande)
    PitCard(modifier.fillMaxHeight().heightIn(min = 96.dp).clip(RoundedCornerShape(16.dp)).clickable(onClick = t.onClick)) {
        Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            SlotIcon(t.icon, Pit.Red, size = 28.dp)
            Text(t.label, style = MaterialTheme.typography.titleMedium, maxLines = 1)
            if (t.badge.isNotEmpty()) Text(t.badge, fontSize = 12.sp, lineHeight = 15.sp, color = Pit.Fog, maxLines = 3, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
private fun TileCard(t: Tile, modifier: Modifier) {
    PitCard(modifier.fillMaxHeight().heightIn(min = 80.dp).clip(RoundedCornerShape(14.dp)).clickable(onClick = t.onClick)) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 10.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(3.dp, Alignment.CenterVertically)) {
            SlotIcon(t.icon, Pit.Ink, size = 22.dp)
            Text(t.label, fontSize = 12.sp, lineHeight = 14.sp, fontWeight = FontWeight.SemiBold, maxLines = 2, textAlign = TextAlign.Center)
            if (t.badge.isNotEmpty()) Text(t.badge, fontSize = 11.sp, lineHeight = 13.sp, color = Pit.Gold, fontWeight = FontWeight.Bold, maxLines = 2, textAlign = TextAlign.Center)
        }
    }
}
