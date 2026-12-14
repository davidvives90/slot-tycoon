package com.slottycoon.game.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val Colors = darkColorScheme(
    primary = Color(0xFFE10600),
    onPrimary = Color.White,
    secondary = Color(0xFFFFD54A),
    onSecondary = Color(0xFF1A1A1A),
    background = Color(0xFF0D0F13),
    surface = Color(0xFF161A21),
    surfaceContainerLow = Color(0xFF161A21),
    surfaceContainer = Color(0xFF1C2129),
    surfaceContainerHigh = Color(0xFF222832),
    onSurface = Color(0xFFF2F4F6),
    onSurfaceVariant = Color(0xFF9AA3AF),
)

@Composable
fun SlotTycoonTheme(content: @Composable () -> Unit) = MaterialTheme(colorScheme = Colors, content = content)
