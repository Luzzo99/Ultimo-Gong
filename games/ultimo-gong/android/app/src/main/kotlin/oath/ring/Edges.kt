package oath.ring

import android.graphics.Rect
import android.view.View
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsCompat.Type
import androidx.core.view.WindowInsetsControllerCompat
import kotlin.math.roundToInt
import org.json.JSONObject

/** The edges of the screen: the bars out of the way, the notch and the corners told to the page, in its own pixels. */
internal class Edges(private val activity: MainActivity, private val told: (JSONObject) -> Unit) {
    private var at = Insets.NONE
    private val root get() = activity.root
    var keyboard = false; private set
    val bottom get() = at.bottom // in pixels of the screen

    init {
        WindowCompat.setDecorFitsSystemWindows(activity.window, false)
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, w -> look(v, w); WindowInsetsCompat.CONSUMED }
        root.addOnLayoutChangeListener { v, l, t, r, b, ol, ot, or, ob -> if (r - l != or - ol || b - t != ob - ot) spare(v) }
    }

    /** One pixel of the page is one dp: its width is the width of the device, and nobody can zoom it. */
    fun insets(): JSONObject = JSONObject().put("t", px(at.top)).put("r", px(at.right)).put("b", px(at.bottom)).put("l", px(at.left))
    private fun px(n: Int) = (n / activity.resources.displayMetrics.density).roundToInt()

    /** The page is made shorter by the keyboard, so that what is being written stays in sight. */
    private fun look(v: View, w: WindowInsetsCompat) {
        val i = w.getInsets(Type.systemBars() or Type.displayCutout()); val k = w.getInsets(Type.ime()).bottom; val now = if (k > 0) Insets.of(i.left, i.top, i.right, 0) else i
        if (v.paddingBottom != k) v.setPadding(0, 0, 0, k)
        if (now == at && keyboard == k > 0) return; at = now; keyboard = k > 0; if (!keyboard) hide(); told(insets().put("keyboard", keyboard))
    }

    /** Full screen. The bars come back over the game with a swipe from the edge, and go away by themselves. */
    fun hide() { val c = WindowCompat.getInsetsController(activity.window, root); c.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE; c.hide(Type.systemBars()) }

    /** Thumbs go right up to the sides, where the phone would read a «back»: in the lower part of the screen the first swipe is of the game. */
    private fun spare(v: View) { val side = (32 * v.resources.displayMetrics.density).toInt(); val top = v.height * 2 / 5; ViewCompat.setSystemGestureExclusionRects(v, listOf(Rect(0, top, side, v.height), Rect(v.width - side, top, v.width, v.height))) }

    /** With another density the same pixels are other dp: everything is said once more, also if no edge has moved. */
    fun again() { spare(root); told(insets().put("keyboard", keyboard)) }
}
