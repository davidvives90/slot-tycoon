package com.slottycoon.game.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.slottycoon.game.R

/** Paleta «día de carreras»: paddock claro, rojo de carreras y oro del logo (oscurecido para leerse sobre blanco). */
object Pit {
    val Navy = Color(0xFFEDF1F6)      // fondo de pantalla
    val Panel = Color(0xFFFFFFFF)     // tarjetas
    val PanelHigh = Color(0xFFF7F9FC)
    val Chrome = Color(0xFFC3CFDD)    // bordes y desactivado
    val Red = Color(0xFFE3141B)
    val RedDark = Color(0xFFB70D13)
    val Gold = Color(0xFFBE8400)
    val Braid = Color(0xFF0B78C6)
    val Chalk = Color(0xFF12223A)     // texto principal
    val Fog = Color(0xFF5D6F86)       // texto secundario
    val Ink = Color(0xFF0C1828)       // azul del logo
}

val Display = FontFamily(
    Font(R.font.saira_condensed_extrabold, FontWeight.ExtraBold),
    Font(R.font.saira_condensed_black, FontWeight.Black),
)
val Body = FontFamily(
    Font(R.font.barlow_medium, FontWeight.Medium),
    Font(R.font.barlow_medium, FontWeight.Normal),
    Font(R.font.barlow_semibold, FontWeight.SemiBold),
    Font(R.font.barlow_bold, FontWeight.Bold),
)

private val Colors = lightColorScheme(
    primary = Pit.Red,
    onPrimary = Color.White,
    secondary = Pit.Gold,
    onSecondary = Color.White,
    tertiary = Pit.Braid,
    background = Pit.Navy,
    onBackground = Pit.Chalk,
    surface = Pit.Panel,
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Pit.Panel,
    surfaceContainer = Pit.Panel,
    surfaceContainerHigh = Pit.PanelHigh,
    surfaceContainerHighest = Color(0xFFE6ECF3),
    onSurface = Pit.Chalk,
    onSurfaceVariant = Pit.Fog,
    outline = Pit.Chrome,
    outlineVariant = Color(0xFFD3DDE8),
    secondaryContainer = Color(0xFFFFE7B3),
    onSecondaryContainer = Pit.Chalk,
    primaryContainer = Color(0xFFFFDAD8),
    onPrimaryContainer = Pit.RedDark,
)

private val Base = Typography()
private val Type = Typography(
    headlineSmall = TextStyle(fontFamily = Display, fontWeight = FontWeight.Black, fontSize = 26.sp, lineHeight = 30.sp),
    titleLarge = TextStyle(fontFamily = Display, fontWeight = FontWeight.Black, fontSize = 22.sp, lineHeight = 26.sp),
    titleMedium = TextStyle(fontFamily = Display, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, lineHeight = 22.sp),
    titleSmall = TextStyle(fontFamily = Body, fontWeight = FontWeight.Bold, fontSize = 16.sp, lineHeight = 20.sp),
    bodyLarge = Base.bodyLarge.copy(fontFamily = Body),
    bodyMedium = Base.bodyMedium.copy(fontFamily = Body),
    bodySmall = Base.bodySmall.copy(fontFamily = Body),
    labelLarge = TextStyle(fontFamily = Display, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, letterSpacing = 0.3.sp),
    labelMedium = Base.labelMedium.copy(fontFamily = Body, fontWeight = FontWeight.SemiBold),
    labelSmall = Base.labelSmall.copy(fontFamily = Body, fontWeight = FontWeight.SemiBold),
)

@Composable
fun SlotTycoonTheme(content: @Composable () -> Unit) = MaterialTheme(colorScheme = Colors, typography = Type, content = content)
