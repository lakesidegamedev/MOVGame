package com.lakesidegames.electioneer.ui

import android.content.Context
import android.graphics.Path as AndroidPath
import android.graphics.Region
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.asComposePath
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.lakesidegames.electioneer.engine.Projection
import org.json.JSONObject
import kotlin.math.abs

private const val US_MAP_WIDTH = 1000f
private const val US_MAP_HEIGHT = 650f

private data class ParsedStateShape(
    val abbr: String,
    val path: Path,
    val region: Region,
)

private fun readNextNumber(data: String, start: Int): Pair<Float, Int>? {
    var i = start
    while (i < data.length && (data[i] == ' ' || data[i] == ',' || data[i] == '\n' || data[i] == '\r' || data[i] == '\t')) {
        i++
    }
    if (i >= data.length) return null
    val numStart = i
    if (data[i] == '-' || data[i] == '+') i++
    while (i < data.length && (data[i].isDigit() || data[i] == '.')) i++
    if (i == numStart) return null
    val value = data.substring(numStart, i).toFloatOrNull() ?: return null
    return value to i
}

/** Parse SVG path strings containing M, L, C, and z commands into an Android Path. */
internal fun parseSvgPath(data: String): AndroidPath {
    val path = AndroidPath()
    var i = 0
    var cmd = ' '
    while (i < data.length) {
        val ch = data[i]
        if (ch == ' ' || ch == ',' || ch == '\n' || ch == '\r' || ch == '\t') {
            i++
            continue
        }
        if (ch.isLetter()) {
            cmd = ch
            i++
            if (cmd == 'z' || cmd == 'Z') {
                path.close()
                continue
            }
        }
        when (cmd) {
            'M', 'L' -> {
                val (x, nextX) = readNextNumber(data, i) ?: break
                val (y, nextY) = readNextNumber(data, nextX) ?: break
                if (cmd == 'M') {
                    path.moveTo(x, y)
                    cmd = 'L'
                } else {
                    path.lineTo(x, y)
                }
                i = nextY
            }
            'C' -> {
                val (x1, n1) = readNextNumber(data, i) ?: break
                val (y1, n2) = readNextNumber(data, n1) ?: break
                val (x2, n3) = readNextNumber(data, n2) ?: break
                val (y2, n4) = readNextNumber(data, n3) ?: break
                val (x, n5) = readNextNumber(data, n4) ?: break
                val (y, n6) = readNextNumber(data, n5) ?: break
                path.cubicTo(x1, y1, x2, y2, x, y)
                i = n6
            }
            else -> i++
        }
    }
    return path
}

private var cachedShapes: List<ParsedStateShape>? = null

private fun loadStateShapes(context: Context): List<ParsedStateShape> {
    cachedShapes?.let { return it }
    val raw = runCatching { context.assets.open("statePaths.json").bufferedReader().use { it.readText() } }.getOrNull()
        ?: return emptyList()
    val json = runCatching { JSONObject(raw) }.getOrNull() ?: return emptyList()
    val bounds = Region(0, 0, US_MAP_WIDTH.toInt() + 1, US_MAP_HEIGHT.toInt() + 1)
    val keys = json.keys().asSequence().toList().sorted()
    val built = keys.mapNotNull { abbr ->
        val d = json.optString(abbr, "").takeIf { it.isNotEmpty() } ?: return@mapNotNull null
        val androidPath = parseSvgPath(d)
        val region = Region().apply { setPath(androidPath, bounds) }
        ParsedStateShape(abbr = abbr, path = androidPath.asComposePath(), region = region)
    }
    cachedShapes = built
    return built
}

private fun geoFillColor(demShare: Double?): Color {
    if (demShare == null) return Mov.Surface4
    val margin = ((demShare - 0.5) * 2.0).coerceIn(-1.0, 1.0)
    val strength = (abs(margin) / 0.18).coerceIn(0.0, 1.0).toFloat()
    val neutral = Color(0xFFE2E8F0)
    return if (margin >= 0.0) lerp(neutral, Mov.Dem, strength) else lerp(neutral, Mov.Gop, strength)
}

/** Real geographic US electoral map rendered natively in Compose from shared state outlines. */
@Composable
fun GeoUsMap(
    projection: Projection?,
    abbrToStateId: Map<String, String>,
    selectedAbbr: String?,
    onSelect: (stateId: String, abbr: String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    val shapes = remember(context) { loadStateShapes(context) }
    val byStateId = projection?.contests?.associateBy { it.stateId } ?: emptyMap()

    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .aspectRatio(US_MAP_WIDTH / US_MAP_HEIGHT)
            .semantics { contentDescription = "United States geographic electoral map. Tap any state to inspect or target it." }
            .pointerInput(shapes, abbrToStateId) {
                detectTapGestures { offset ->
                    val factor = minOf(size.width / US_MAP_WIDTH, size.height / US_MAP_HEIGHT)
                    val offsetX = (size.width - US_MAP_WIDTH * factor) / 2f
                    val offsetY = (size.height - US_MAP_HEIGHT * factor) / 2f
                    val x = ((offset.x - offsetX) / factor).toInt()
                    val y = ((offset.y - offsetY) / factor).toInt()
                    val hit = shapes.firstOrNull { it.abbr in abbrToStateId && it.region.contains(x, y) } ?: return@detectTapGestures
                    val stateId = abbrToStateId[hit.abbr] ?: return@detectTapGestures
                    onSelect(stateId, hit.abbr)
                }
            }
    ) {
        val factor = minOf(size.width / US_MAP_WIDTH, size.height / US_MAP_HEIGHT)
        val offsetX = (size.width - US_MAP_WIDTH * factor) / 2f
        val offsetY = (size.height - US_MAP_HEIGHT * factor) / 2f
        val baseStroke = 0.8.dp.toPx() / factor
        val bgStroke = 1.6.dp.toPx() / factor
        val selStroke = 2.6.dp.toPx() / factor
        translate(left = offsetX, top = offsetY) {
            scale(scaleX = factor, scaleY = factor, pivot = androidx.compose.ui.geometry.Offset.Zero) {
                for (shape in shapes) {
                    val stateId = abbrToStateId[shape.abbr]
                    if (stateId == null) {
                        drawPath(shape.path, color = Mov.Surface4.copy(alpha = 0.45f))
                        drawPath(shape.path, color = Mov.Surface0, style = Stroke(width = baseStroke, join = StrokeJoin.Round))
                        continue
                    }
                    val contest = byStateId[stateId]
                    val fill = geoFillColor(contest?.demShare)
                    drawPath(shape.path, color = fill)
                    if (shape.abbr != selectedAbbr) {
                        val isClose = contest != null && abs((contest.demShare - 0.5) * 200.0) <= 3.0
                        drawPath(
                            shape.path,
                            color = if (isClose) Mov.Warning.copy(alpha = 0.9f) else Mov.Surface0,
                            style = Stroke(width = if (isClose) bgStroke else baseStroke, join = StrokeJoin.Round),
                        )
                    }
                }
                val selected = selectedAbbr?.let { sel -> shapes.firstOrNull { it.abbr == sel && it.abbr in abbrToStateId } }
                if (selected != null) {
                    drawPath(selected.path, color = Color.White, style = Stroke(width = selStroke, join = StrokeJoin.Round))
                }
            }
        }
    }
}
