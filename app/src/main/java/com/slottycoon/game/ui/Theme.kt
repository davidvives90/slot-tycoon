package com.slottycoon.game.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.slottycoon.game.R

/** Paleta «noche de boxes», sacada del logo. */
object Pit {
    val Navy = Color(0xFF0C1828)
    val Panel = Color(0xFF152840)
    val PanelHigh = Color(0xFF183052)
    val Chrome = Color(0xFF2B4A6E)
    val Red = Color(0xFFE3141B)
    val RedDark = Color(0xFFB70D13)
    val Gold = Color(0xFFFFC629)
    val Braid = Color(0xFF3FB6FF)
    val Chalk = Color(0xFFEEF3F8)
    val Fog = Color(0xFF93A8C0)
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

private val Colors = darkColorScheme(
    primary = Pit.Red,
    onPrimary = Color.White,
    secondary = Pit.Gold,
    onSecondary = Color(0xFF1A1A1A),
    tertiary = Pit.Braid,
    background = Pit.Navy,
    onBackground = Pit.Chalk,
    surface = Pit.Panel,
    surfaceContainerLowest = Color(0xFF0A1626),
    surfaceContainerLow = Pit.Panel,
    surfaceContainer = Pit.Panel,
    surfaceContainerHigh = Pit.PanelHigh,
    surfaceContainerHighest = Color(0xFF1C3354),
    onSurface = Pit.Chalk,
    onSurfaceVariant = Pit.Fog,
    outline = Pit.Chrome,
    outlineVariant = Color(0xFF23415F),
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
