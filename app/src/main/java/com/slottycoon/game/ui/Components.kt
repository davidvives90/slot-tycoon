package com.slottycoon.game.ui

import androidx.compose.foundation.layout.heightIn

import androidx.compose.foundation.Image
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.GenericShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.translate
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

val Gold = Pit.Gold
private val moneyFormat: NumberFormat = NumberFormat.getIntegerInstance(Locale("es", "ES"))
fun formatMoney(v: Number): String = moneyFormat.format(v.toLong()) + " €"

/** Color de cada clase, igual que en el juego. */
fun classColor(cls: String): Color = when (cls) {
    "KART" -> Color(0xFFFF7A00); "CLA" -> Color(0xFFC9A227); "TUR" -> Color(0xFF1E88E5); "CAM" -> Color(0xFF8D6E63)
    "RAL" -> Color(0xFF43A047); "RAID" -> Color(0xFFD4A05A); "GT" -> Color(0xFFE53935); "PRO" -> Color(0xFF8E24AA)
    "F" -> Color(0xFFE10600); else -> Color(0xFF2A3039)
}

/** Forma de paralelogramo: el motivo de la placa de dorsal y de los botones principales. */
val SlantShape: Shape = GenericShape { size, _ ->
    moveTo(size.height * 0.26f, 0f); lineTo(size.width, 0f); lineTo(size.width - size.height * 0.26f, size.height); lineTo(0f, size.height); close()
}

/** Título de pantalla sobre una placa de dorsal roja con raya dorada. */
@Composable
fun TitlePlate(text: String, modifier: Modifier = Modifier) {
    Box(
        modifier.drawBehind {
            val s = size.height * 0.26f
            val plate = Path().apply { moveTo(s, 0f); lineTo(size.width, 0f); lineTo(size.width - s, size.height); lineTo(0f, size.height); close() }
            translate(top = 3.dp.toPx()) { drawPath(plate, Color(0xFF66070B)) }
            drawPath(plate, Brush.verticalGradient(listOf(Color(0xFFF0302A), Pit.RedDark)))
            val y = size.height + 4.dp.toPx(); val h = 3.dp.toPx()
            val stripe = Path().apply { moveTo(s * 0.6f + 8.dp.toPx(), y); lineTo(size.width + 2.dp.toPx(), y); lineTo(size.width + 2.dp.toPx() - h, y + h); lineTo(s * 0.6f + 8.dp.toPx() - h, y + h); close() }
            drawPath(stripe, Pit.Gold)
        }.padding(start = 14.dp, end = 18.dp, top = 2.dp, bottom = 3.dp),
    ) {
        Text(text, style = MaterialTheme.typography.titleLarge, color = Color.White, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
    }
}

/** Botón principal inclinado, como la placa del título. */
@Composable
fun RaceButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true) {
    Button(
        onClick = onClick, enabled = enabled, modifier = modifier.heightIn(min = 52.dp), shape = SlantShape,
        colors = ButtonDefaults.buttonColors(containerColor = Pit.Red, disabledContainerColor = Pit.Chrome),
    ) { Text(text, style = MaterialTheme.typography.titleLarge) }
}

/** Panel base: azul con brillo de cromo arriba y borde. */
@Composable
fun PitCard(modifier: Modifier = Modifier, accent: Color = Color(0xFFD3DDE8), accentWidth: Dp = 1.dp, content: @Composable () -> Unit) {
    Box(
        modifier.clip(RoundedCornerShape(16.dp))
            .background(Brush.verticalGradient(listOf(Pit.PanelHigh, Color(0xFFF2F5F9))))
            .border(accentWidth, accent, RoundedCornerShape(16.dp))
            .drawBehind { drawLine(Color(0x0F0C1828), androidx.compose.ui.geometry.Offset(16.dp.toPx(), 1f), androidx.compose.ui.geometry.Offset(size.width - 16.dp.toPx(), 1f), 1.dp.toPx()) },
    ) { content() }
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
        containerColor = Color.Transparent,
        snackbarHost = { SnackbarHost(snackbar) },
        modifier = Modifier.background(Brush.radialGradient(listOf(Color.White, Color(0xFFE8EEF6), Pit.Navy), center = androidx.compose.ui.geometry.Offset(540f, -120f), radius = 1500f)),
        topBar = {
            TopAppBar(
                title = { TitlePlate(title) },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = tr("Volver")) }
                },
                actions = {
                    Surface(shape = RoundedCornerShape(50), color = Color(0xFFFFF7E0), border = BorderStroke(1.dp, Pit.Gold.copy(alpha = 0.45f)), modifier = Modifier.padding(end = 12.dp)) {
                        Text(formatMoney(money), color = Pit.Gold, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(horizontal = 12.dp, vertical = 3.dp))
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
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
    val labels = listOf(tr("Velocidad"), tr("Aceleración"), tr("Agarre"))
    Column(modifier, verticalArrangement = Arrangement.spacedBy(3.dp)) {
        labels.forEachIndexed { i, label ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(label, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.width(76.dp))
                Box(Modifier.weight(1f).height(6.dp).clip(RoundedCornerShape(3.dp)).background(Color(0x1A0C1828))) {
                    Box(Modifier.fillMaxHeight().fillMaxWidth((bars.getOrNull(i) ?: 0) / 100f).clip(RoundedCornerShape(3.dp))
                        .background(Brush.horizontalGradient(listOf(Pit.Red, Color(0xFFFF7A1A), Gold))))
                }
            }
        }
    }
}

@Composable
fun WearBar(label: String, wear: Double, modifier: Modifier = Modifier) {
    val c = when { wear > 0.6 -> Color(0xFFFF3D00); wear > 0.35 -> Color(0xFFD99A00); else -> Color(0xFF12A150) }
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Text(label, fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.width(72.dp))
        Box(Modifier.weight(1f).height(5.dp).clip(RoundedCornerShape(3.dp)).background(Color(0x1A0C1828))) {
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

/** Encabezado de sección con la marca roja inclinada. */
@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier) {
    Row(modifier.padding(top = 14.dp, bottom = 2.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(width = 16.dp, height = 7.dp).drawBehind {
            val s = size.height * 0.6f
            drawPath(Path().apply { moveTo(s, 0f); lineTo(size.width, 0f); lineTo(size.width - s, size.height); lineTo(0f, size.height); close() }, Pit.Red)
        })
        Text(text, style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(start = 8.dp))
    }
}
