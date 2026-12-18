package com.slottycoon.game.garage

import com.slottycoon.game.ui.tr

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.slottycoon.game.ui.CarIcon
import com.slottycoon.game.ui.ClassBadge
import com.slottycoon.game.ui.GameScreenScaffold
import com.slottycoon.game.ui.Gold
import com.slottycoon.game.ui.PitCard
import com.slottycoon.game.ui.StatBars
import com.slottycoon.game.ui.WearBar
import com.slottycoon.game.ui.classColor
import com.slottycoon.game.ui.formatMoney

@Composable
fun GarageRoute(vm: GarageViewModel = viewModel()) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    LaunchedEffect(Unit) { vm.messages.collect { snackbar.showSnackbar(it) } }
    GarageScreen(state, vm, vm::icon, snackbar)
}

@Composable
fun GarageScreen(state: GarageUiState, actions: GarageActions, icon: suspend (Int, Int, Int) -> ImageBitmap?, snackbar: SnackbarHostState) {
    GameScreenScaffold(tr("Garaje"), state.money, snackbar, actions::onBack) { mod ->
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (state.items.isEmpty()) item(key = "empty") {
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(tr("El garaje está vacío."), fontWeight = FontWeight.Bold)
                        Button(onClick = actions::onGoDealer) { Text(tr("Ir al concesionario")) }
                    }
                }
            }
            items(state.items, key = { it.car.id }) { GarageCard(it, actions, icon) }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
    state.pendingSell?.let { it ->
        AlertDialog(
            onDismissRequest = actions::onCancelSell,
            title = { Text(tr("¿Vender ${it.car.name}?")) },
            text = { Text(tr("Te dan ${formatMoney(it.owned.value)} (la mitad de su precio más parte de lo invertido en mejoras).")) },
            confirmButton = { Button(onClick = actions::onConfirmSell) { Text(tr("Vender")) } },
            dismissButton = { TextButton(onClick = actions::onCancelSell) { Text(tr("Cancelar")) } },
        )
    }
}

@Composable
private fun GarageCard(item: GarageItem, actions: GarageActions, icon: suspend (Int, Int, Int) -> ImageBitmap?) {
    val car = item.car
    PitCard(Modifier.fillMaxWidth(), accent = if (item.active) MaterialTheme.colorScheme.primary else classColor(car.cls).copy(alpha = 0.55f), accentWidth = if (item.active) 2.dp else 1.dp) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                CarIcon(car.id, icon)
                Column(Modifier.weight(1f).padding(start = 10.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(car.name, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                        ClassBadge(item.className, car.cls)
                        val cvNow = if (item.owned.cv > 0) item.owned.cv else car.cv
                        Text("$cvNow CV · ${if (item.owned.kg > 0) item.owned.kg else car.kg} kg", fontSize = 11.sp, color = if (cvNow > car.cv) Color(0xFF1B9E55) else MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    if (item.owned.motor.isNotEmpty()) Text("Motor " + item.owned.motor, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(tr("Mejoras ${item.owned.used} / ${car.pot} · Vale ${formatMoney(item.owned.value)}"), fontSize = 11.sp, color = Gold)
                    if (item.inChamp) Text(tr("🏆 En un campeonato"), fontSize = 11.sp, color = Color(0xFF1E6FB8))
                    if (item.owned.rented) Text(tr("🔑 Alquilado: se devuelve al acabar el campeonato"), fontSize = 11.sp, color = Color(0xFFB26A00))
                }
            }
            StatBars(item.owned.bars)
            WearBar(tr("Neumáticos"), item.owned.tyre)
            WearBar(tr("Trencillas"), item.owned.braid)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                val pad = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                if (item.active) {
                    Text(tr("✓ Coche activo"), color = Color(0xFF12A150), fontWeight = FontWeight.Bold, fontSize = 12.sp, modifier = Modifier.weight(1f).padding(top = 8.dp))
                } else {
                    Button(onClick = { actions.onUse(car.id) }, contentPadding = pad, modifier = Modifier.weight(1f)) { Text(tr("Usar"), fontSize = 12.sp) }
                }
                OutlinedButton(onClick = { actions.onWorkshop(car.id) }, contentPadding = pad, modifier = Modifier.weight(1f)) { Text(tr("Taller"), fontSize = 12.sp) }
                OutlinedButton(onClick = { actions.onPaint(car.id) }, contentPadding = pad, modifier = Modifier.weight(1.2f)) { Text(tr("Vitrina"), fontSize = 12.sp) }
                OutlinedButton(
                    onClick = { actions.onSell(item) }, contentPadding = pad, modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Color(0xFFD93025)),
                ) { Text(tr("Vender"), fontSize = 12.sp) }
            }
        }
    }
}
