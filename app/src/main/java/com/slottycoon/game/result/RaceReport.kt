package com.slottycoon.game.result

import com.slottycoon.game.ui.tr

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.slottycoon.game.engine.jArr
import com.slottycoon.game.engine.jBool
import com.slottycoon.game.engine.jGet
import com.slottycoon.game.engine.jInt
import com.slottycoon.game.engine.jInts
import com.slottycoon.game.engine.jStr
import com.slottycoon.game.ui.Pit
import com.slottycoon.game.ui.PitCard
import kotlinx.serialization.json.JsonElement

private val Good = Color(0xFF12A150)
private val Bad = Color(0xFFD84336)
private val You = Color(0xFFE3141B)
private val Ref = Color(0xFF2F6FDE)

/** Análisis de la carrera en datos: cada línea con su diferencia en verde (ganas) o rojo (pierdes). */
@Composable
fun RaceReportCard(rep: JsonElement) {
    val rows = rep.jArr("rows")
    if (rows.isEmpty()) return
    PitCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(tr("Análisis de tu carrera"), style = MaterialTheme.typography.titleSmall)
            Row(Modifier.fillMaxWidth().padding(top = 6.dp, bottom = 2.dp)) {
                Text("", Modifier.weight(1.3f)); Text(tr("Tú"), Modifier.weight(0.9f), fontSize = 11.sp, color = Pit.Fog)
                Text(tr("Referencia"), Modifier.weight(1.4f), fontSize = 11.sp, color = Pit.Fog); Text(tr("Dif."), Modifier.width(74.dp), fontSize = 11.sp, color = Pit.Fog, textAlign = TextAlign.End)
            }
            rows.forEach { r ->
                val good = r.jBool("good")
                Row(Modifier.fillMaxWidth().padding(vertical = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(r.jStr("k"), Modifier.weight(1.3f), fontSize = 13.sp, fontWeight = FontWeight.SemiBold, maxLines = 2)
                    Text(r.jStr("you"), Modifier.weight(0.9f), fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    Text(r.jStr("ref"), Modifier.weight(1.4f), fontSize = 12.sp, color = Pit.Fog, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Box(Modifier.width(74.dp), contentAlignment = Alignment.CenterEnd) {
                        Text(r.jStr("d"), Modifier.clip(RoundedCornerShape(6.dp)).background((if (good) Good else Bad).copy(alpha = 0.14f)).padding(horizontal = 7.dp, vertical = 3.dp),
                            color = if (good) Good else Bad, fontWeight = FontWeight.Black, fontSize = 13.sp, maxLines = 1)
                    }
                }
            }
        }
    }
}

/** Telemetría: tu vuelta rápida contra la de un rival (velocidad, gas y cada curva). */
@Composable
fun TelemetryCard(rep: JsonElement) {
    val tel = rep.jGet("tel") ?: return
    val refs = tel.jArr("refs")
    var sel by remember { mutableIntStateOf(0) }
    val ref = refs.getOrNull(sel)
    val youV = tel.jInts("v"); val youT = tel.jInts("t")
    val refV = ref?.jInts("v") ?: emptyList(); val refT = ref?.jInts("t") ?: emptyList()
    val curves = tel.jArr("curves")
    PitCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(tr("Telemetría de la vuelta rápida"), style = MaterialTheme.typography.titleSmall)
            if (refs.isNotEmpty()) Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                refs.forEachIndexed { i, r -> FilterChip(selected = i == sel, onClick = { sel = i }, label = { Text(r.jStr("name") + " · " + r.jStr("lap"), fontSize = 12.sp) }) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
                Legend(You, tr("Tú · ") + tel.jStr("lap")); if (ref != null) Legend(Ref, ref.jStr("name") + " · " + ref.jStr("lap"))
            }
            Text(tr("Velocidad (km/h)"), fontSize = 11.sp, color = Pit.Fog)
            Chart(youV, refV, curves, Modifier.fillMaxWidth().height(150.dp), fill = false, labels = true)
            Text(tr("Gas (%) · abajo = soltar gatillo (frenar)"), fontSize = 11.sp, color = Pit.Fog)
            Chart(youT, refT, curves, Modifier.fillMaxWidth().height(70.dp), fill = true, labels = false, fixedMax = 100)
            // tabla por curva
            val rc = ref?.jArr("curves") ?: emptyList()
            if (rc.isNotEmpty()) {
                Row(Modifier.fillMaxWidth().padding(top = 4.dp)) {
                    Text(tr("Curva"), Modifier.width(44.dp), fontSize = 11.sp, color = Pit.Fog)
                    Text(tr("Vel. mínima"), Modifier.weight(1.2f), fontSize = 11.sp, color = Pit.Fog)
                    Text(tr("Gas en la curva"), Modifier.weight(1f), fontSize = 11.sp, color = Pit.Fog)
                    Text(tr("Suelta antes"), Modifier.weight(1f), fontSize = 11.sp, color = Pit.Fog)
                }
                rc.forEach { c ->
                    val dMin = c.jInt("youMin") - c.jInt("refMin")
                    val dThr = c.jInt("youThr") - c.jInt("refThr")
                    val dBr = c.jInt("youBrake") - c.jInt("refBrake")
                    Row(Modifier.fillMaxWidth().padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("C" + c.jInt("n"), Modifier.width(44.dp), fontWeight = FontWeight.Black, fontSize = 14.sp)
                        Cell("${c.jInt("youMin")} / ${c.jInt("refMin")}", dMin, " km/h", Modifier.weight(1.2f))
                        Cell("${c.jInt("youThr")} / ${c.jInt("refThr")} %", dThr, " %", Modifier.weight(1f))
                        // soltar más tarde (menos cm) es mejor: el signo va al revés
                        Cell("${c.jInt("youBrake")} / ${c.jInt("refBrake")} cm", -dBr, " cm", Modifier.weight(1f), shown = dBr)
                    }
                }
                Text(tr("Primero tu dato, luego el del rival. Verde: ahí eres mejor; rojo: ahí pierdes."), fontSize = 11.sp, color = Pit.Fog)
            }
        }
    }
}

@Composable
private fun Legend(c: Color, t: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(width = 14.dp, height = 4.dp).background(c, RoundedCornerShape(2.dp)))
        Text(t, fontSize = 12.sp, modifier = Modifier.padding(start = 6.dp), fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun Cell(text: String, delta: Int, unit: String, modifier: Modifier, shown: Int = delta) {
    Column(modifier) {
        Text(text, fontSize = 12.sp, maxLines = 1)
        if (delta != 0) Text((if (shown > 0) "+" else "") + shown + unit, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = if (delta > 0) Good else Bad)
        else Text("igual", fontSize = 11.sp, color = Pit.Fog)
    }
}

@Composable
private fun Chart(you: List<Int>, ref: List<Int>, curves: List<JsonElement>, modifier: Modifier, fill: Boolean, labels: Boolean, fixedMax: Int = 0) {
    val n = you.size.coerceAtLeast(2)
    val all = you + ref
    val hi = if (fixedMax > 0) fixedMax.toFloat() else ((all.maxOrNull() ?: 1) * 1.05f)
    val lo = if (fixedMax > 0) 0f else ((all.minOrNull() ?: 0) * 0.9f)
    val curveBg = Color(0xFFEEF2F7)
    val txt = Pit.Fog
    Canvas(modifier.clip(RoundedCornerShape(8.dp)).background(Color(0xFFFAFBFD))) {
        val w = size.width; val h = size.height
        fun x(i: Int) = i / (n - 1f) * w
        fun y(v: Int) = h - (v - lo) / (hi - lo).coerceAtLeast(1f) * h
        // bandas de las curvas
        curves.forEach { c ->
            val x0 = x(c.jInt("b0")); val x1 = x(c.jInt("b1") + 1)
            drawRect(curveBg, Offset(x0, 0f), Size((x1 - x0).coerceAtLeast(2f), h))
        }
        fun line(v: List<Int>, col: Color, width: Float) {
            if (v.size < 2) return
            val p = Path(); v.forEachIndexed { i, s -> if (i == 0) p.moveTo(x(i), y(s)) else p.lineTo(x(i), y(s)) }
            if (fill) {
                val a = Path().apply { addPath(p); lineTo(x(v.size - 1), h); lineTo(0f, h); close() }
                drawPath(a, col.copy(alpha = 0.12f))
            }
            drawPath(p, col, style = Stroke(width = width))
        }
        line(ref, Ref, 2.2f)
        line(you, You, 2.6f)
        if (labels) curves.forEach { c ->
            val x0 = x(c.jInt("b0"))
            drawContext.canvas.nativeCanvas.drawText("C" + c.jInt("n"), x0 + 3f, 26f, android.graphics.Paint().apply { color = android.graphics.Color.rgb(93, 111, 134); textSize = 24f; isAntiAlias = true; isFakeBoldText = true })
        }
    }
}
