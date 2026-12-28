package oath.ring

import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Typeface
import android.net.Uri
import android.view.Gravity
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.webkit.WebViewCompat

/** What is said when there is no page to say it: the web view is missing or too old, or the game keeps falling. */
internal class Notice(private val activity: MainActivity) {
    private var box: ScrollView? = null
    private var said = {}
    val up get() = box != null
    fun hide() { box?.let { activity.root.removeView(it) }; box = null }
    /** The screen is another one, or lies the other way: the same words, measured again. */
    fun again() { if (up) said() }

    fun old() = show(R.string.old_title, R.string.old_text, R.string.old_update to ::update, R.string.again to activity::begin)
    fun fallen() = show(R.string.fallen_title, R.string.fallen_text, R.string.again to activity::begin)

    private fun dp(n: Int) = (n * activity.resources.displayMetrics.density).toInt()
    private fun show(title: Int, text: Int, vararg buttons: Pair<Int, () -> Unit>) {
        said = { show(title, text, *buttons) }; hide(); val paper = activity.getColor(R.color.paper)
        val list = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(dp(28), dp(36), dp(28), dp(36)) }
        fun put(v: TextView, size: Float, space: Int) { v.setTextColor(paper); v.textSize = size; v.gravity = Gravity.CENTER; list.addView(v, LinearLayout.LayoutParams(minOf(dp(420), activity.resources.displayMetrics.widthPixels - dp(56)), WRAP_CONTENT).apply { topMargin = dp(space) }) }
        put(TextView(activity).apply { setText(title); setTypeface(typeface, Typeface.BOLD) }, 26f, 0); put(TextView(activity).apply { setText(text) }, 17f, 14)
        buttons.forEachIndexed { i, (name, act) -> put(Button(activity).apply { setText(name); isAllCaps = false; minHeight = dp(52); backgroundTintList = ColorStateList.valueOf(activity.getColor(if (i == 0) R.color.red else R.color.dim)); setOnClickListener { act() } }, 18f, if (i == 0) 28 else 10) }
        box = ScrollView(activity).apply { isFillViewport = true; setBackgroundColor(activity.getColor(R.color.ink)); addView(list, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT)) }.also { activity.root.addView(it, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT)) }
    }

    /** The page in the shop of whatever shows web pages on this phone: on some it is Chrome itself. */
    private fun update() {
        val pack = try { WebViewCompat.getCurrentWebViewPackage(activity)?.packageName } catch (_: Throwable) { null } ?: "com.google.android.webview"
        for (u in listOf("market://details?id=$pack", "https://play.google.com/store/apps/details?id=$pack")) try { activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))); return } catch (_: ActivityNotFoundException) { /* no shop: try with the browser */ }
        Toast.makeText(activity, R.string.nobody, Toast.LENGTH_LONG).show()
    }
}
