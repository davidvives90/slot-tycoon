package com.slottycoon.game.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.NumberFormat
import java.util.Locale

val Gold = Color(0xFFFFD54A)
private val moneyFormat: NumberFormat = NumberFormat.getIntegerInstance(Locale("es", "ES"))
fun formatMoney(v: Number): String = moneyFormat.format(v.toLong()) + " €"

/** Color de cada clase, igual que en el juego. */
fun classColor(cls: String): Color = when (cls) {
    "KART" -> Color(0xFFFF7A00); "CLA" -> Color(0xFFC9A227); "TUR" -> Color(0xFF1E88E5); "CAM" -> Color(0xFF8D6E63)
    "RAL" -> Color(0xFF43A047); "RAID" -> Color(0xFFD4A05A); "GT" -> Color(0xFFE53935); "PRO" -> Color(0xFF8E24AA)
    "F" -> Color(0xFFE10600); else -> Color(0xFF2A3039)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GameScreenScaffold(
    title: String,
    money: Double,
    snackbar: SnackbarHostState,
    onBack: () -> Unit,
    content: @Composable (Modifier) -> Unit,
) {
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            TopAppBar(
                title = { Text(title.uppercase(), fontWeight = FontWeight.Black, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic) },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Volver") } },
                actions = {
                    Surface(shape = RoundedCornerShape(50), color = MaterialTheme.colorScheme.surfaceContainerHigh, modifier = Modifier.padding(end = 12.dp)) {
                        Text(formatMoney(money), color = Gold, fontWeight = FontWeight.Black, modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp))
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding -> content(Modifier.padding(padding)) }
}

/** Dibujo del coche: lo pinta el motor del juego (con tu decoración si es tuyo). */
@Composable
fun CarIcon(carId: Int, load: suspend (Int, Int, Int) -> ImageBitmap?, modifier: Modifier = Modifier, width: Dp = 88.dp, height: Dp = 52.dp) {
    val bmp by produceState<ImageBitmap?>(null, carId) { value = load(carId, 240, 140) }
    Box(modifier.size(width, height), contentAlignment = Alignment.Center) {
        bmp?.let { Image(it, contentDescription = null, modifier = Modifier.fillMaxSize()) }
    }
}

@Composable
fun StatBars(bars: List<Int>, modifier: Modifier = Modifier) {
    val labels = listOf("Velocidad", "Aceleración", "Agarre")
    Column(modifier, verticalArrangement = Arrangement.spacedBy(3.dp)) {
        labels.forEachIndexed { i, label ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(label, fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.width(72.dp))
                Box(Modifier.weight(1f).height(5.dp).clip(RoundedCornerShape(3.dp)).background(Color(0x22FFFFFF))) {
                    Box(Modifier.fillMaxHeight().fillMaxWidth((bars.getOrNull(i) ?: 0) / 100f).clip(RoundedCornerShape(3.dp))
                        .background(Brush.horizontalGradient(listOf(Color(0xFFFF3D00), Gold))))
                }
            }
        }
    }
}

@Composable
fun WearBar(label: String, wear: Double, modifier: Modifier = Modifier) {
    val c = when { wear > 0.6 -> Color(0xFFFF3D00); wear > 0.35 -> Color(0xFFFFC400); else -> Color(0xFF00E676) }
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Text(label, fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.width(72.dp))
        Box(Modifier.weight(1f).height(5.dp).clip(RoundedCornerShape(3.dp)).background(Color(0x22FFFFFF))) {
            Box(Modifier.fillMaxHeight().fillMaxWidth(wear.toFloat().coerceIn(0f, 1f)).background(c))
        }
        Text(" ${(wear * 100).toInt()} %", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
fun ClassBadge(name: String, cls: String) {
    Text(
        name, fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = Color.White,
        modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(classColor(cls).copy(alpha = 0.85f)).padding(horizontal = 6.dp, vertical = 1.dp),
    )
}
