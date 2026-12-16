package com.slottycoon.game.ui

import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Iconos propios del juego (trazo de 2 px sobre 24×24), en lugar de emoji:
 * se ven igual en todos los móviles y siguen el color del tema.
 */
object SlotIcons {
    private val cache = HashMap<String, ImageVector>()
    private val paths = mapOf(
        "flag" to listOf("M5 21V4", "M5 4h13l-2.5 4 2.5 4H5", "M9 4v8", "M13 4v8", "M5 8h13"),
        "car" to listOf("M2 15l2.2-5.2A2 2 0 0 1 6 8.5h12a2 2 0 0 1 1.8 1.3L22 15v3H2z", "M7 18a2 2 0 1 0 0.01 0", "M17 18a2 2 0 1 0 0.01 0", "M6 12h12"),
        "wrench" to listOf("M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"),
        "trophy" to listOf("M8 21h8", "M12 17v4", "M7 4h10v5a5 5 0 0 1-10 0z", "M7 6H4a3 3 0 0 0 3 5", "M17 6h3a3 3 0 0 1-3 5"),
        "globe" to listOf("M12 2a10 10 0 1 0 0.01 0", "M2 12h20", "M12 2a15 15 0 0 1 0 20", "M12 2a15 15 0 0 0 0 20"),
        "helmet" to listOf("M3 16a9 9 0 0 1 18-3v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M11 12h10", "M3 16h8"),
        "calendar" to listOf("M4 5h16v16H4z", "M4 10h16", "M8 3v4", "M16 3v4", "M8 14h3v3H8z"),
        "camera" to listOf("M3 8h4l2-3h6l2 3h4v11H3z", "M12 10a3.5 3.5 0 1 0 0.01 0"),
        "gear" to listOf("M12 9a3 3 0 1 0 0.01 0", "M12 2v3", "M12 19v3", "M2 12h3", "M19 12h3", "M4.9 4.9l2.1 2.1", "M17 17l2.1 2.1", "M4.9 19.1l2.1-2.1", "M17 7l2.1-2.1"),
        "track" to listOf("M7 5h10a5 5 0 0 1 0 10H7a5 5 0 0 1 0-10z", "M7 8.5h10a1.5 1.5 0 0 1 0 3H7a1.5 1.5 0 0 1 0-3z", "M12 15v4", "M9 19h6"),
        "stopwatch" to listOf("M12 6a8 8 0 1 0 0.01 0", "M12 10v4l2.5 2", "M10 2h4", "M18.5 5.5l1.5-1.5"),
        "store" to listOf("M3 9l2-5h14l2 5", "M4 9v11h16V9", "M9 20v-6h6v6", "M3 9h18"),
        "team" to listOf("M9 5a3 3 0 1 0 0.01 0", "M3 20a6 6 0 0 1 12 0", "M16 5a3 3 0 0 1 0 6", "M21 20a6 6 0 0 0-4-5.6"),
        "cap" to listOf("M2 9l10-5 10 5-10 5z", "M6 11v5c3 2 9 2 12 0v-5", "M22 9v6"),
        "bolt" to listOf("M13 2L4 14h7l-1 8 9-12h-7z"),
        "medal" to listOf("M12 10a6 6 0 1 0 0.01 0", "M8 10L5 2h4l3 6 3-6h4l-3 8", "M12 13v4"),
        "search" to listOf("M11 4a7 7 0 1 0 0.01 0", "M21 21l-5-5"),
        "build" to listOf("M3 21l3-1 12-12-2-2L4 18z", "M14 6l2 2", "M15 3l6 6"),
        "next" to listOf("M5 12h14", "M13 6l6 6-6 6"),
        "online" to listOf("M2 9a15 15 0 0 1 20 0", "M5 12.5a10 10 0 0 1 14 0", "M8.5 16a5 5 0 0 1 7 0", "M12 19.5h0.01"),
    )

    fun get(name: String): ImageVector = cache.getOrPut(name) {
        val b = ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f)
        (paths[name] ?: paths.getValue("flag")).forEach { d ->
            b.addPath(
                pathData = PathParser().parsePathString(d).toNodes(),
                fill = null,
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round,
            )
        }
        b.build()
    }
}

@Composable
fun SlotIcon(name: String, tint: Color, modifier: Modifier = Modifier, size: Dp = 24.dp) {
    Icon(SlotIcons.get(name), contentDescription = null, tint = tint, modifier = modifier.size(size))
}
