package com.slottycoon.game.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.slottycoon.game.SlotTycoonApp
import com.slottycoon.game.engine.GameEngine
import com.slottycoon.game.engine.jArr
import com.slottycoon.game.engine.jBool
import com.slottycoon.game.engine.jList
import com.slottycoon.game.engine.jStr
import kotlinx.serialization.json.JsonElement

@Composable
fun rememberEngine(): GameEngine = (LocalContext.current.applicationContext as SlotTycoonApp).engine

/** Datos de una pantalla pedidos al motor; reload() los vuelve a pedir. */
class Rpc {
    var data by mutableStateOf<JsonElement?>(null)
    var tick by mutableIntStateOf(0)
    fun reload() { tick++ }
}

@Composable
fun rememberRpc(vararg keys: Any?, load: suspend GameEngine.() -> JsonElement?): Rpc {
    val engine = rememberEngine()
    val rpc = remember { Rpc() }
    LaunchedEffect(rpc.tick, *keys) { rpc.data = engine.load(); engine.refresh() }
    return rpc
}

@Composable
fun rememberMoney(): Double {
    val st by rememberEngine().state.collectAsStateWithLifecycle()
    return st.money
}

/** Fila de opciones excluyentes. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun <T> ChoiceChips(options: List<Pair<T, String>>, selected: T, modifier: Modifier = Modifier, onSelect: (T) -> Unit) {
    FlowRow(modifier, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEach { (v, label) ->
            FilterChip(selected = v == selected, onClick = { onSelect(v) }, label = { Text(label) })
        }
    }
}

@Composable
fun SettingCard(title: String, desc: String = "", modifier: Modifier = Modifier, trailing: (@Composable () -> Unit)? = null, content: (@Composable ColumnScope.() -> Unit)? = null) {
    PitCard(modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(title, style = MaterialTheme.typography.titleSmall)
                    if (desc.isNotEmpty()) Text(desc, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                trailing?.invoke()
            }
            content?.invoke(this)
        }
    }
}

@Composable
fun ToggleCard(title: String, desc: String, checked: Boolean, onChange: (Boolean) -> Unit) =
    SettingCard(title, desc, trailing = { Switch(checked = checked, onCheckedChange = onChange) })

/** Selector de circuito: grupos, favoritos y récord. */
@Composable
fun TrackPickerDialog(filter: String = "", current: String = "", onPick: (String) -> Unit, onDismiss: () -> Unit) {
    val rpc = rememberRpc(filter) { call("tracks", filter) }
    var query by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        confirmButton = { TextButton(onClick = onDismiss) { Text(tr("Cerrar")) } },
        title = { Text(tr("Elige circuito")) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(query, { query = it }, singleLine = true, placeholder = { Text(tr("Buscar")) }, modifier = Modifier.fillMaxWidth())
                LazyColumn(Modifier.heightIn(max = 460.dp)) {
                    rpc.data.jList().let { groups ->
                        groups.forEach { g ->
                            val tracks = g.jArr("tracks").filter { query.isBlank() || it.jStr("name").contains(query, ignoreCase = true) }
                            if (tracks.isNotEmpty()) {
                                item(key = "g" + g.jStr("title")) { Text(g.jStr("title"), style = MaterialTheme.typography.labelLarge, color = Pit.Gold, modifier = Modifier.padding(top = 10.dp, bottom = 4.dp)) }
                                items(tracks, key = { g.jStr("title") + it.jStr("id") }) { t ->
                                    Row(
                                        Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp))
                                            .background(if (t.jStr("id") == current) Pit.Red.copy(alpha = 0.18f) else Color.Transparent)
                                            .clickable { onPick(t.jStr("id")) }.padding(horizontal = 8.dp, vertical = 8.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Column(Modifier.weight(1f)) {
                                            Text((if (t.jBool("fav")) "★ " else "") + t.jStr("name"), fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            Text(t.jStr("info"), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        }
                                        if (t.jStr("record").isNotEmpty()) Text(t.jStr("record"), fontSize = 12.sp, color = Pit.Gold)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
    )
}

/** Fila etiqueta-valor. */
@Composable
fun KeyValue(label: String, value: String, color: Color = MaterialTheme.colorScheme.onSurface) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f), fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, fontWeight = FontWeight.SemiBold, color = color)
    }
}
