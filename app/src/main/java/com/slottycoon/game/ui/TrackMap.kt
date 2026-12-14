package com.slottycoon.game.ui

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp

/** Silueta del circuito a partir de puntos normalizados (0..1) que manda el motor. */
@Composable
fun TrackMap(points: List<List<Double>>, modifier: Modifier = Modifier) {
    Canvas(modifier) {
        if (points.size < 3) return@Canvas
        val pad = 8.dp.toPx(); val side = minOf(size.width, size.height) - 2 * pad
        val ox = (size.width - side) / 2; val oy = (size.height - side) / 2
        fun at(p: List<Double>) = Offset(ox + p[0].toFloat() * side, oy + p[1].toFloat() * side)
        val path = Path().apply { moveTo(at(points[0]).x, at(points[0]).y); points.drop(1).forEach { val o = at(it); lineTo(o.x, o.y) }; close() }
        drawPath(path, Color(0xFF2B4A6E), style = Stroke(9.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        drawPath(path, Color(0xFFDDE6EF), style = Stroke(2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        drawCircle(Pit.Red, 4.5.dp.toPx(), at(points[0]))
    }
}

fun parseHex(hex: String, fallback: Color = Color.Gray): Color = runCatching {
    val h = hex.removePrefix("#")
    val full = if (h.length == 3) h.map { "$it$it" }.joinToString("") else h
    Color(("FF" + full.take(6)).toLong(16))
}.getOrDefault(fallback)
