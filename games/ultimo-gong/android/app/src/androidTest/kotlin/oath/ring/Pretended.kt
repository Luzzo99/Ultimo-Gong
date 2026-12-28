package oath.ring

import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.PowerManager
import android.os.SystemClock
import androidx.test.platform.app.InstrumentationRegistry
import kotlin.math.roundToInt

/** What an emulator can be made to be: smaller or larger, with a notch, hot, short of power. back() leaves it as it was. Only for a new phone: an old one does not know half of these names, and must not find them in the test itself. */
@SuppressLint("NewApi")
internal class Pretended(private val shell: (String) -> String) {
    private val power = InstrumentationRegistry.getInstrumentation().targetContext.getSystemService(PowerManager::class.java)
    private val size = now("size")
    private val density = now("density")
    private var notch = ""
    private var worn = emptyList<String>() // the notches that were on before
    private fun now(what: String) = Regex("Override $what: (\\S+)").find(shell("wm $what"))?.groupValues?.get(1) ?: "reset"

    /** A screen of w by h pixels of a page, drawn with few points. */
    fun screen(w: Int, h: Int, dpi: Int) { shell("wm size ${w * dpi / 160}x${h * dpi / 160}"); shell("wm density $dpi") }
    fun screen() { shell("wm size $size"); shell("wm density $density") }
    /** The same screen, with everything on it larger or smaller. */
    fun dense(dpi: Int) { shell("wm density $dpi") }

    /** The notch that the system keeps for whoever makes apps: the tall one, or the first that there is. False: this system has none. */
    fun notch(): Boolean {
        val all = shell("cmd overlay list android").lines().map { it.trim() }.filter { ".cutout.emulation." in it && it.startsWith("[") }; worn = all.filter { it.startsWith("[x]") }.map { it.drop(4) }
        notch = listOf("tall", "hole", "corner", "double").firstNotNullOfOrNull { k -> all.map { it.drop(4) }.firstOrNull { it.endsWith(".$k") } } ?: return false; shell("cmd overlay enable-exclusive --category $notch"); return true
    }
    private fun cut(a: MainActivity) = a.window.decorView.rootWindowInsets?.displayCutout
    /** What the phone keeps free for it, in pixels of the page: above, right, below, left. null: there is no notch on this screen. */
    fun kept(a: MainActivity): List<Int>? = cut(a)?.let { c -> listOf(c.safeInsetTop, c.safeInsetRight, c.safeInsetBottom, c.safeInsetLeft).map { (it / a.resources.displayMetrics.density).roundToInt() } }?.takeIf { it.sum() > 0 }
    /** Where it is, in pixels of the page: [left, top, right, bottom] of each piece. */
    fun where(a: MainActivity): String = cut(a)?.boundingRects.orEmpty().map { r -> listOf(r.left, r.top, r.right, r.bottom).map { (it / a.resources.displayMetrics.density).roundToInt() } }.toString()
    /** The pictures of the system leave it out: here it is put back. */
    fun drawn(a: MainActivity, b: Bitmap): Bitmap = b.copy(Bitmap.Config.ARGB_8888, true).also { c -> val g = Canvas(c); val ink = Paint().apply { color = Color.BLACK }; for (r in cut(a)?.boundingRects.orEmpty()) g.drawRect(r, ink) }

    /** From 0 to 6, as Android counts. */
    var hot: Int get() = power.currentThermalStatus; set(k) { shell("cmd thermalservice override-status $k") }
    val saves get() = power.isPowerSaveMode
    /** Nobody saves with the cable in. False: this system does not want to. */
    fun save(): Boolean { shell("dumpsys battery unplug"); repeat(20) { shell("cmd power set-mode 1"); SystemClock.sleep(500); if (saves) return true }; return false }
    fun rest() { shell("cmd thermalservice reset"); shell("cmd power set-mode 0"); shell("dumpsys battery reset") }

    fun back() { rest(); if (notch.isNotEmpty()) { shell("cmd overlay disable $notch"); for (w in worn - notch) shell("cmd overlay enable $w") }; screen() }
}
