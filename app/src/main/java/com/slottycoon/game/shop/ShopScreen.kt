package com.slottycoon.game.shop

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.slottycoon.game.engine.MaintItem
import com.slottycoon.game.engine.ShopState
import com.slottycoon.game.engine.UpgradeItem
import com.slottycoon.game.ui.CarIcon
import com.slottycoon.game.ui.GameScreenScaffold
import com.slottycoon.game.ui.Pit
import com.slottycoon.game.ui.PitCard
import com.slottycoon.game.ui.SectionTitle
import com.slottycoon.game.ui.StatBars
import com.slottycoon.game.ui.WearBar
import com.slottycoon.game.ui.formatMoney

@Composable
fun ShopRoute(vm: ShopViewModel = viewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    LaunchedEffect(Unit) { vm.reload() }
    LaunchedEffect(Unit) { vm.messages.collect { snackbar.showSnackbar(it) } }
    ShopScreen(state, vm, vm::icon, snackbar)
}

@Composable
fun ShopScreen(state: ShopState?, actions: ShopActions, icon: suspend (Int, Int, Int) -> ImageBitmap?, snackbar: SnackbarHostState) {
    GameScreenScaffold("Taller", state?.money ?: 0.0, snackbar, actions::onBack) { mod ->
        if (state == null) return@GameScreenScaffold
        if (state.carId < 0) {
            Column(mod.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Necesitas un coche para entrar al taller.", style = MaterialTheme.typography.titleSmall)
                Button(onClick = actions::onGarage) { Text("Ir al garaje") }
            }
            return@GameScreenScaffold
        }
        val capped = state.used >= state.pot
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item(key = "car") {
                PitCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CarIcon(state.carId, icon, width = 104.dp, height = 62.dp)
                            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                                Text(state.name, style = MaterialTheme.typography.titleMedium)
                                Text("Punta ${state.vmaxKmh} km/h a escala 1:32", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                        Text("Potencial usado ${state.used} de ${state.pot}", fontSize = 13.sp, color = Pit.Gold)
                        Box(Modifier.fillMaxWidth().height(7.dp).clip(RoundedCornerShape(4.dp)).background(Color(0x1FFFFFFF))) {
                            Box(Modifier.fillMaxHeight().fillMaxWidth(if (state.pot > 0) state.used / state.pot.toFloat() else 0f).background(Pit.Gold))
                        }
                        StatBars(state.bars)
                        OutlinedButton(onClick = actions::onSetup, modifier = Modifier.fillMaxWidth()) { Text("Puesta a punto por circuito") }
                    }
                }
            }
            item(key = "mt") { SectionTitle("Mantenimiento") }
            items(state.maint, key = { "m" + it.part }) { MaintCard(it, state.money, actions) }
            item(key = "up") { SectionTitle("Mejoras") }
            items(state.upgrades, key = { "u" + it.id }) { UpgradeCard(it, state.money, capped, actions) }
            item(key = "hint") {
                Text(
                    "Cada coche admite un número distinto de mejoras en total: es su potencial.",
                    fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(4.dp),
                )
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
}

@Composable
private fun MaintCard(m: MaintItem, money: Double, actions: ShopActions) {
    PitCard(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(m.name, style = MaterialTheme.typography.titleSmall)
                WearBar("Desgaste", m.wear)
                Text(m.desc, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Spacer(Modifier.width(10.dp))
            if (m.wear < 0.02) Text("Nuevos", color = Color(0xFF00E676), fontSize = 13.sp)
            else Column(horizontalAlignment = Alignment.End) {
                Text(formatMoney(m.cost), style = MaterialTheme.typography.titleMedium, color = Pit.Gold)
                Button(onClick = { actions.onMaint(m.part) }, enabled = money >= m.cost, contentPadding = PaddingValues(horizontal = 14.dp, vertical = 2.dp)) { Text("Cambiar") }
            }
        }
    }
}

@Composable
private fun UpgradeCard(u: UpgradeItem, money: Double, capped: Boolean, actions: ShopActions) {
    PitCard(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                Text(u.name, style = MaterialTheme.typography.titleSmall)
                Text(u.desc, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    repeat(u.max) { i -> Box(Modifier.size(width = 18.dp, height = 6.dp).clip(RoundedCornerShape(2.dp)).background(if (i < u.level) Pit.Gold else Color(0x2AFFFFFF))) }
                }
            }
            Spacer(Modifier.width(10.dp))
            when {
                u.level >= u.max -> Text("Al máximo", color = Color(0xFF00E676), fontSize = 13.sp)
                capped -> Text("Sin potencial", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
                else -> Column(horizontalAlignment = Alignment.End) {
                    Text(formatMoney(u.cost), style = MaterialTheme.typography.titleMedium, color = Pit.Gold)
                    Button(onClick = { actions.onUpgrade(u.id) }, enabled = money >= u.cost, contentPadding = PaddingValues(horizontal = 14.dp, vertical = 2.dp)) { Text("Mejorar") }
                }
            }
        }
    }
}
