package com.slottycoon.game.dealer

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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.background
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
import com.slottycoon.game.ui.classColor
import com.slottycoon.game.ui.formatMoney

@Composable
fun DealerRoute(vm: DealerViewModel = viewModel()) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    LaunchedEffect(Unit) { vm.applyPreset() }
    LaunchedEffect(Unit) { vm.messages.collect { snackbar.showSnackbar(it) } }
    DealerScreen(state, vm, vm::icon, snackbar, vm::onPowerCat)
}

@Composable
fun DealerScreen(state: DealerUiState, actions: DealerActions, icon: suspend (Int, Int, Int) -> ImageBitmap?, snackbar: SnackbarHostState, onPowerCat: (Int) -> Unit = {}) {
    GameScreenScaffold(tr("Concesionario"), state.money, snackbar, actions::onBack) { mod ->
        LazyColumn(mod.fillMaxSize(), contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item(key = "tabs") {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(state.tabs, key = { it.label }) { tab ->
                        FilterChip(selected = tab == state.filters.tab, onClick = { actions.onTab(tab) }, label = { Text(tab.label) })
                    }
                }
            }
            item(key = "search") {
                OutlinedTextField(
                    value = state.filters.query, onValueChange = actions::onQuery, singleLine = true,
                    leadingIcon = { Icon(Icons.Filled.Search, null) }, placeholder = { Text(tr("Buscar por nombre, año…")) },
                    shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth(),
                )
            }
            item(key = "sort") {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(DealerSort.entries, key = { it.name }) { s -> FilterChip(selected = s == state.filters.sort, onClick = { actions.onSort(s) }, label = { Text(s.label) }) }
                    item { FilterChip(selected = state.filters.affordOnly, onClick = actions::onToggleAfford, label = { Text(tr("💶 Me lo puedo permitir")) }) }
                }
            }
            item(key = "pc") {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(listOf(1, 2, 3), key = { "pc$it" }) { pc ->
                        FilterChip(selected = state.filters.pc == pc, onClick = { onPowerCat(pc) }, label = { Text(listOf("", tr("Cat. 1 (menos potentes)"), "Cat. 2", tr("Cat. 3 (más potentes)"))[pc]) })
                    }
                }
            }
            item(key = "count") {
                Text(
                    if (state.items.isEmpty() && state.filters.tab == DealerTab.Favs) tr("Marca coches con ★ para tenerlos aquí.") else "${state.items.size} coches",
                    style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            items(state.items, key = { it.car.id }) { item -> DealerCard(item, state.filters.tab is DealerTab.Cls, actions, icon) }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
    state.pendingBuy?.let { car ->
        AlertDialog(
            onDismissRequest = actions::onCancelBuy,
            title = { Text(tr("¿Comprar ${car.name}?")) },
            text = { Text(tr("Cuesta ${formatMoney(car.price)}. Pasará a ser tu coche activo.")) },
            confirmButton = { Button(onClick = actions::onConfirmBuy) { Text(tr("Comprar")) } },
            dismissButton = { TextButton(onClick = actions::onCancelBuy) { Text(tr("Cancelar")) } },
        )
    }
}

@Composable
private fun DealerCard(item: DealerItem, hideClass: Boolean, actions: DealerActions, icon: suspend (Int, Int, Int) -> ImageBitmap?) {
    val car = item.car
    PitCard(Modifier.fillMaxWidth(), accent = classColor(car.cls).copy(alpha = 0.55f)) {
        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            CarIcon(car.id, icon)
            Column(Modifier.weight(1f).padding(horizontal = 10.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(car.name, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
                    Text("  ${car.year}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    if (!hideClass) ClassBadge(item.className, car.cls)
                    if (car.pc > 0) Text("Cat. ${car.pc}", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = Color.White, modifier = Modifier.clip(RoundedCornerShape(4.dp)).background(listOf(Color(0xFF12A150), Color(0xFF12A150), Color(0xFFD99A00), Color(0xFFE3141B))[car.pc]).padding(horizontal = 5.dp, vertical = 1.dp))
                    Text("${car.cv} CV · ${car.kg} kg · ${car.cvPerTon} CV/t", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Text("Potencial ${car.pot}", fontSize = 11.sp, color = Gold)
                car.mono?.let { Text("Monomarca: $it", fontSize = 10.sp, color = Color(0xFF1E6FB8)) }
                StatBars(car.bars, Modifier.padding(top = 2.dp))
            }
            Column(horizontalAlignment = Alignment.End) {
                IconButton(onClick = { actions.onFav(car.id) }) {
                    Icon(Icons.Filled.Star, contentDescription = tr("Favorito"), tint = if (item.fav) Gold else Color(0xFFB0BAC6))
                }
                if (item.owned) {
                    Text(tr("En garaje"), fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color(0xFF12A150))
                } else {
                    Text(formatMoney(car.price), style = MaterialTheme.typography.titleMedium, color = Gold)
                    Spacer(Modifier.height(4.dp))
                    Button(onClick = { actions.onBuy(car) }, enabled = item.affordable, contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp), modifier = Modifier.width(96.dp).height(34.dp)) {
                        Text(tr("Comprar"), fontSize = 12.sp)
                    }
                }
            }
        }
    }
}
