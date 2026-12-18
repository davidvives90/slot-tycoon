package com.slottycoon.game.shop

import com.slottycoon.game.ui.tr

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
import androidx.compose.material3.TextButton
import androidx.compose.ui.text.font.FontWeight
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
    GameScreenScaffold(tr("Taller"), state?.money ?: 0.0, snackbar, actions::onBack) { mod ->
        if (state == null) {
            // v6.9: antes se quedaba en blanco si no llegaban los datos
            Column(mod.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(tr("Cargando el taller…"), style = MaterialTheme.typography.titleSmall)
                OutlinedButton(onClick = actions::onBack) { Text(tr("Volver")) }
            }
            return@GameScreenScaffold
        }
        if (state.carId < 0) {
            Column(mod.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(state.error.ifEmpty { tr("Necesitas un coche para entrar al taller.") }, style = MaterialTheme.typography.titleSmall)
                Button(onClick = actions::onGarage) { Text(tr("Ir al garaje")) }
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
                                Text(tr("Punta ${state.vmaxKmh} km/h a escala 1:32"), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                state.motor?.let { m -> Text("Motor ${m.brand} ${m.name}", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                            }
                        }
                        SpecRow(state)
                        Text(tr("Potencial usado ${state.used} de ${state.pot}"), fontSize = 13.sp, color = Pit.Gold)
                        Box(Modifier.fillMaxWidth().height(7.dp).clip(RoundedCornerShape(4.dp)).background(Color(0x1A0C1828))) {
                            Box(Modifier.fillMaxHeight().fillMaxWidth(if (state.pot > 0) state.used / state.pot.toFloat() else 0f).background(Pit.Gold))
                        }
                        StatBars(state.bars)
                        OutlinedButton(onClick = actions::onSetup, modifier = Modifier.fillMaxWidth()) { Text(tr("Puesta a punto por circuito")) }
                    }
                }
            }
            state.dev?.let { d ->
                item(key = "dev") {
                    PitCard(Modifier.fillMaxWidth(), accent = Pit.Gold.copy(alpha = 0.6f), accentWidth = 2.dp) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(tr("Desarrollo de ${d.team}"), style = MaterialTheme.typography.titleSmall)
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(tr("Nivel ${d.lvl} de ${d.max}"), fontWeight = FontWeight.Bold, fontSize = 15.sp, modifier = Modifier.weight(1f))
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    repeat(d.max) { i -> Box(Modifier.size(width = 22.dp, height = 8.dp).clip(RoundedCornerShape(2.dp)).background(if (i < d.lvl) Pit.Gold else Color(0x220C1828))) }
                                }
                            }
                            if (d.next > 0) {
                                Box(Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)).background(Color(0x1A0C1828))) {
                                    Box(Modifier.fillMaxHeight().fillMaxWidth((d.pts / d.next.toFloat()).coerceIn(0f, 1f)).background(Color(0xFF12A150)))
                                }
                                Text(tr("${d.pts} de ${d.next} puntos para el nivel ${d.lvl + 1}"), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            } else Text(tr("Coche al máximo de desarrollo"), fontSize = 12.sp, color = Color(0xFF12A150))
                            Text(d.how, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
            if (state.locked.isNotEmpty() && state.dev == null) item(key = "locked") {
                PitCard(Modifier.fillMaxWidth()) { Text(state.locked, fontSize = 13.sp, modifier = Modifier.padding(14.dp)) }
            }
            item(key = "mt") { SectionTitle(tr("Mantenimiento")) }
            items(state.maint, key = { "m" + it.part }) { MaintCard(it, state.money, actions) }
            item(key = "mot") { SectionTitle(tr("Motor")) }
            item(key = "motxt") {
                Text(
                    tr("Cada coche admite su motor de serie y cuatro motores reales de slot: uno suave, uno equilibrado y dos de tope, uno de punta (más rpm) y otro de par (más empuje y freno motor). Los que compras se quedan en tu caja y los cambias gratis."),
                    fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(horizontal = 4.dp),
                )
            }
            if (state.legacyMot > 0) item(key = "legacy") {
                Text(tr("Ahora llevas el motor de serie preparado a nivel ${state.legacyMot}."), fontSize = 12.sp, color = Pit.Gold, modifier = Modifier.padding(horizontal = 4.dp))
            }
            if (state.locked.isEmpty()) items(state.motors, key = { "mo" + it.id }) { MotorCard(it, state.money, actions) }
            item(key = "up") { SectionTitle(tr("Mejoras")) }
            if (state.locked.isNotEmpty()) item(key = "lockup") { Text(state.locked, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(horizontal = 4.dp)) }
            items(state.upgrades, key = { "u" + it.id }) { UpgradeCard(it, state.money, capped, actions, state.locked.isNotEmpty()) }
            item(key = "hint") {
                Text(
                    tr("Cada coche admite un número distinto de mejoras en total: es su potencial. Si lo tienes lleno, pulsa «Quitar» en una mejora (recuperas la mitad) y monta otra."),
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
                WearBar(if (m.part == "dmg") tr("Daños") else tr("Desgaste"), m.wear)
                Text(m.desc, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Spacer(Modifier.width(10.dp))
            if (m.wear < 0.02) Text(if (m.part == "dmg") tr("Sin daños") else tr("Nuevos"), color = Color(0xFF12A150), fontSize = 13.sp)
            else Column(horizontalAlignment = Alignment.End) {
                Text(formatMoney(m.cost), style = MaterialTheme.typography.titleMedium, color = Pit.Gold)
                Button(onClick = { actions.onMaint(m.part) }, enabled = money >= m.cost, contentPadding = PaddingValues(horizontal = 14.dp, vertical = 2.dp)) { Text(if (m.part == "dmg") tr("Reparar") else tr("Cambiar")) }
            }
        }
    }
}

@Composable
private fun UpgradeCard(u: UpgradeItem, money: Double, capped: Boolean, actions: ShopActions, locked: Boolean = false) {
    PitCard(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                Text(u.name, style = MaterialTheme.typography.titleSmall)
                Text(u.desc, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (u.now.isNotEmpty()) Text("Ahora: " + u.now, fontSize = 12.sp, color = Pit.Gold)
                if (u.gain.isNotEmpty() && !capped) Text(tr("Siguiente nivel: ") + u.gain, fontSize = 12.sp, color = Color(0xFF1B9E55))
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    repeat(u.max) { i -> Box(Modifier.size(width = 18.dp, height = 6.dp).clip(RoundedCornerShape(2.dp)).background(if (i < u.level) Pit.Gold else Color(0x220C1828))) }
                }
            }
            Spacer(Modifier.width(10.dp))
            when {
                locked -> Text("Nivel ${u.level}", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
                u.level >= u.max -> Column(horizontalAlignment = Alignment.End) {
                    Text(tr("Al máximo"), color = Color(0xFF12A150), fontSize = 13.sp)
                    TextButton(onClick = { actions.onDowngrade(u.id) }, contentPadding = PaddingValues(horizontal = 8.dp, vertical = 0.dp)) { Text(tr("Quitar"), fontSize = 12.sp) }
                }
                capped -> Column(horizontalAlignment = Alignment.End) {
                    Text(tr("Sin potencial"), color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
                    if (u.level > 0) TextButton(onClick = { actions.onDowngrade(u.id) }, contentPadding = PaddingValues(horizontal = 8.dp, vertical = 0.dp)) { Text(tr("Quitar"), fontSize = 12.sp) }
                }
                else -> Column(horizontalAlignment = Alignment.End) {
                    Text(formatMoney(u.cost), style = MaterialTheme.typography.titleMedium, color = Pit.Gold)
                    Button(onClick = { actions.onUpgrade(u.id) }, enabled = money >= u.cost, contentPadding = PaddingValues(horizontal = 14.dp, vertical = 2.dp)) { Text(tr("Mejorar")) }
                }
            }
        }
    }
}

/** Ficha del coche: caballos y kilos de serie frente a los actuales. */
@Composable
private fun SpecRow(state: ShopState) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
        Spec(tr("Potencia"), "${state.cv} CV", if (state.cv != state.cvBase) tr("de serie ${state.cvBase}") else tr("de serie"), state.cv > state.cvBase, Modifier.weight(1f))
        Spec(tr("Peso"), "${state.kg} kg", if (state.kg != state.kgBase) tr("de serie ${state.kgBase}") else tr("de serie"), state.kg < state.kgBase, Modifier.weight(1f))
        Spec(tr("Aceleración"), (if (state.accPct > 0) "+" else "") + "${state.accPct} %", tr("sobre serie"), state.accPct > 0, Modifier.weight(1f))
        Spec(tr("Agarre"), (if (state.gripPct > 0) "+" else "") + "${state.gripPct} %", tr("sobre serie"), state.gripPct > 0, Modifier.weight(1f))
    }
}

@Composable
private fun Spec(label: String, value: String, sub: String, better: Boolean, modifier: Modifier) {
    Column(modifier.clip(RoundedCornerShape(10.dp)).background(Color(0x0F0C1828)).padding(horizontal = 6.dp, vertical = 6.dp)) {
        Text(label, fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = MaterialTheme.typography.titleSmall, color = if (better) Color(0xFF12A150) else MaterialTheme.colorScheme.onSurface)
        Text(sub, fontSize = 9.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun MotorCard(m: com.slottycoon.game.engine.MotorItem, money: Double, actions: ShopActions) {
    PitCard(Modifier.fillMaxWidth(), accent = if (m.current) Pit.Gold else Color(0xFFD3DDE8), accentWidth = if (m.current) 2.dp else 1.dp) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(m.brand, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(m.name + if (m.stock) tr(" (de serie)") else "", style = MaterialTheme.typography.titleSmall)
                }
                Text("${m.cv} CV", style = MaterialTheme.typography.titleMedium, color = Pit.Gold)
            }
            MotorBar("rpm", "%,d".format(m.rpm).replace(',', '.'), m.rpm / 32000f, Pit.Braid)
            MotorBar("par", "${m.tq} g·cm", m.tq / 350f, Pit.Red)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                Text("Potencial ", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                repeat(5) { i -> Box(Modifier.size(width = 14.dp, height = 5.dp).clip(RoundedCornerShape(2.dp)).background(if (i < m.tier) Pit.Gold else Color(0x220C1828))) }
                Text("  " + m.can, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            if (m.gain.isNotEmpty()) Text(m.gain, fontSize = 12.sp, color = if (m.gain.startsWith("−")) Color(0xFFD84336) else Color(0xFF1B9E55))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Spacer(Modifier.weight(1f))
                when {
                    m.current -> Text(tr("Montado"), color = Color(0xFF12A150), fontSize = 13.sp)
                    !m.fits -> Text(tr("No cabe en el potencial"), color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
                    m.owned -> OutlinedButton(onClick = { actions.onMotor(m.id) }) { Text(tr("Montar")) }
                    else -> Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(formatMoney(m.price), style = MaterialTheme.typography.titleMedium, color = Pit.Gold, modifier = Modifier.padding(end = 10.dp))
                        Button(onClick = { actions.onMotor(m.id) }, enabled = money >= m.price) { Text(tr("Comprar y montar")) }
                    }
                }
            }
        }
    }
}

@Composable
private fun MotorBar(label: String, value: String, frac: Float, color: Color) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(label, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.width(30.dp))
        Box(Modifier.weight(1f).height(6.dp).clip(RoundedCornerShape(3.dp)).background(Color(0x1A0C1828))) {
            Box(Modifier.fillMaxHeight().fillMaxWidth(frac.coerceIn(0.04f, 1f)).background(color))
        }
        Text(value, fontSize = 11.sp, modifier = Modifier.padding(start = 8.dp).width(76.dp))
    }
}
