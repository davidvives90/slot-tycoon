package com.slottycoon.game.home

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
    var notice by remember(d.jStr("notice")) { mutableStateOf(d.jStr("notice")) }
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
                Text("Temporada ${d.jInt("season")}", fontSize = 13.sp, color = Pit.Fog)
            }
            Surface(shape = RoundedCornerShape(50), color = Color(0xFFFFF7E0), border = androidx.compose.foundation.BorderStroke(1.dp, Pit.Gold.copy(alpha = 0.45f))) {
                Text(formatMoney(d.jDbl("money")), color = Pit.Gold, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(horizontal = 12.dp, vertical = 3.dp))
            }
        }

        // coche activo
        val car = d.jGet("car")
        PitCard(Modifier.fillMaxWidth()) {
            if (car == null) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Todavía no tienes coche", style = MaterialTheme.typography.titleMedium)
                    RaceButton("Ir al concesionario", { go("dealer") }, Modifier.fillMaxWidth())
                }
            } else {
                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        CarIcon(car.jInt("id"), engine::carIcon, width = 150.dp, height = 84.dp)
                        Column(Modifier.weight(1f).padding(start = 10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(car.jStr("name"), style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            ClassBadge(car.jStr("clsName"), car.jStr("cls"))
                            Text("${car.jInt("cv")} CV, ${car.jInt("kg")} kg", fontSize = 12.sp, color = Pit.Fog)
                        }
                    }
                    StatBars(car.jInts("bars"))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { go("garage") }, Modifier.weight(1f)) { Text("Garaje") }
                        OutlinedButton(onClick = { go("shop") }, Modifier.weight(1f)) { Text("Taller") }
                    }
                }
            }
        }

        // campeonato en curso
        d.jGet("current")?.let { cur ->
            PitCard(Modifier.fillMaxWidth(), accent = Pit.Red, accentWidth = 2.dp) {
                Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("En curso", fontSize = 12.sp, color = Pit.Fog)
                        Text(cur.jStr("name"), style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text("Carrera ${cur.jInt("race")} de ${cur.jInt("total")}", fontSize = 13.sp, color = Pit.Gold)
                    }
                    Button(onClick = { go("champ") }, colors = ButtonDefaults.buttonColors(containerColor = Pit.Red)) { Text("Continuar") }
                }
            }
        }

        RaceButton("Campeonatos", { go("champs") }, Modifier.fillMaxWidth())

        val tiles = listOf(
            Tile("🏎️", "Entrenar", "") { go("practice") },
            Tile("⚡", "Carrera rápida", "") { go("quick") },
            Tile("🏪", "Concesionario", "") { go("dealer") },
            Tile("📅", "Reto del día", if (d.jBool("dailyDone")) "Hecho ✓" else "") { go("daily") },
            Tile("🧑‍🚀", "Piloto", if (d.jInt("pilotPts") > 0) "${d.jInt("pilotPts")} punto(s) por repartir" else "Nivel ${d.jInt("pilotLvl")}") { go("pilot") },
            Tile("🌍", "Online", if (d.jBool("online")) "Rankings y salas" else "Crea tu cuenta") { go("online") },
            Tile("🤝", "Equipo", "") { go("team") },
            Tile("🏆", "Logros", "") { go("ach") },
            Tile("📸", "Fotos", "") { go("gallery") },
            Tile("🛠️", "Crear circuito", "") { scope.launch { engine.openWeb("builder") } },
            Tile("🎓", "Tutorial", if (d.jBool("tutorialDone")) "" else "+500 €") { scope.launch { engine.call("homeAction", "tutorial") } },
            Tile("⚙️", "Ajustes", "") { go("settings") },
        )
        tiles.chunked(2).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                row.forEach { t -> TileCard(t, Modifier.weight(1f)) }
                if (row.size == 1) Spacer(Modifier.weight(1f))
            }
        }

        if (d.jBool("canNewSeason")) {
            Button(onClick = { askSeason = true }, Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = Pit.Gold, contentColor = Pit.Navy)) {
                Text("Empezar temporada ${d.jInt("season") + 1}", fontWeight = FontWeight.Bold)
            }
        }
        Text(
            "Títulos ${d.jInt("titles")} de ${d.jInt("totalChamps")}   ·   ${d.jInt("races")} carreras   ·   ${formatMoney(d.jDbl("earned"))} ganados",
            fontSize = 12.sp, color = Pit.Fog, modifier = Modifier.fillMaxWidth().padding(bottom = 18.dp),
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
        )
    }

    if (notice.isNotEmpty() && !askTutorial) AlertDialog(
        onDismissRequest = { notice = "" },
        title = { Text("Novedades") },
        text = { Text(notice) },
        confirmButton = { Button(onClick = { notice = "" }) { Text("Entendido") } },
    )
    if (askTutorial) AlertDialog(
        onDismissRequest = { askTutorial = false },
        title = { Text("¡Bienvenido a Slot Racing!") },
        text = { Text("¿Quieres hacer el tutorial? Aprenderás a dominar el gatillo y te llevas 500 €.") },
        confirmButton = { Button(onClick = { askTutorial = false; scope.launch { engine.call("homeAction", "tutorial") } }) { Text("Hacer tutorial") } },
        dismissButton = { TextButton(onClick = { askTutorial = false }) { Text("Ahora no") } },
    )
    if (askSeason) AlertDialog(
        onDismissRequest = { askSeason = false },
        title = { Text("Temporada ${d.jInt("season") + 1}") },
        text = { Text("Los campeonatos vuelven a bloquearse y empiezas de nuevo la escalera, pero los rivales serán más rápidos y llevarán más mejoras. Los premios suben un 25 %. Conservas coches, dinero y equipo.") },
        confirmButton = { Button(onClick = { askSeason = false; scope.launch { engine.call("homeAction", "season"); rpc.reload() } }) { Text("Empezar") } },
        dismissButton = { TextButton(onClick = { askSeason = false }) { Text("Cancelar") } },
    )
}

private class Tile(val icon: String, val label: String, val badge: String, val onClick: () -> Unit)

@Composable
private fun TileCard(t: Tile, modifier: Modifier) {
    PitCard(modifier.height(76.dp).clip(RoundedCornerShape(16.dp)).clickable(onClick = t.onClick)) {
        Row(Modifier.fillMaxSize().padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(t.icon, fontSize = 24.sp)
            Column(Modifier.padding(start = 10.dp)) {
                Text(t.label, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (t.badge.isNotEmpty()) Text(t.badge, fontSize = 12.sp, color = Pit.Gold)
            }
        }
    }
}
