package oath.ring

import kotlin.math.abs
import org.json.JSONObject

/** The small rules that need no phone: each is a question with one answer, and has its test. */
internal object Rules {
    /** The oldest Chromium that knows everything the pages of the game use (:has() in the style sheet). */
    const val CHROMIUM = 105
    fun chromium(agent: String): Int = Regex("Chrome/(\\d{1,5})\\.").find(agent)?.groupValues?.get(1)?.toInt() ?: 0

    /** Our name of a thing in the shop. On Google it is the product id as it is. */
    fun sku(s: String): Boolean = SKU.matches(s)
    private val SKU = Regex("[a-z0-9_]{1,40}")
    fun uuid(s: String): Boolean = UUID.matches(s)
    private val UUID = Regex("[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}")
    /** The public half of an account and the number of a video. */
    fun proof(s: String): Boolean = PROOF.matches(s)
    private val PROOF = Regex("[A-Za-z0-9_-]{24}\\.[A-Za-z0-9_-]{24}")

    /** The receipt as the server wants it, or null if it would be too long for it. */
    fun receipt(token: String, sku: String): String? = JSONObject().put("google", JSONObject().put("token", token).put("sku", sku)).toString().takeIf { it.length <= 20_000 }

    /** An address that may be opened outside the game: https, a real host, nobody's name in it. */
    fun url(s: String): Boolean = s.length <= 2000 && URL.matches(s)
    private val URL = Regex("https://[A-Za-z0-9][A-Za-z0-9.-]*[A-Za-z0-9](:\\d{1,5})?([/?#][\\x21\\x23-\\x3b\\x3d\\x3f-\\x5b\\x5d\\x5f\\x61-\\x7e]*)?")

    /** Google keeps an ad for an hour. After 55 minutes it is thrown away and asked again. */
    fun fresh(loadedAt: Long, now: Long): Boolean = now - loadedAt in 0 until 55 * 60_000L

    /** How hot the phone says it is, in the four steps of the page: 0 cool, 1 warm, 2 hot, 3 very hot. Android goes on to 6, where it turns itself off. */
    fun heat(status: Int): Int = status.coerceIn(0, 3)

    /** The name of an event or of one of its values, as Analytics takes it. */
    fun word(s: String, max: Int = 40): Boolean = s.length in 1..max && WORD.matches(s) && RESERVED.none { s.startsWith(it) }
    private val WORD = Regex("[a-z][a-z0-9_]*")
    private val RESERVED = listOf("firebase_", "google_", "ga_")

    /** What goes with an event: at most 25 values, short words and numbers. Whatever is not one of these is left out. */
    fun values(p: JSONObject): Map<String, Any> {
        val out = LinkedHashMap<String, Any>()
        for (k in p.keys()) { if (out.size == 25) break; if (!word(k)) continue; when (val v = p.opt(k)) { is String -> out[k] = v.take(100); is Boolean -> out[k] = if (v) 1L else 0L; is Number -> { val d = v.toDouble(); if (d.isFinite()) out[k] = if (d % 1.0 == 0.0 && d in -9e15..9e15) d.toLong() else d } } }
        return out
    }
}

/** How often the page has died lately. Three times in a minute and it is not started again by itself. */
internal class Falls(private val most: Int = 3, private val within: Long = 60_000) {
    private val at = ArrayDeque<Long>()
    fun again(now: Long): Boolean { at.addLast(now); while (at.first() < now - within) at.removeFirst(); return at.size < most }
    fun forget() = at.clear()
    companion object {
        /** What the next page hears of it (docs/PONTE.md, `fell`), or null: only of a page that has gone in front of somebody. front: for how long the app had been in front, null if it was not. Of a page that was stopped in the background the app may hear only when it is in front again: in its first three seconds it says nothing. */
        fun word(crash: Boolean, front: Long?): String? = if (front == null || front < 3000) null else if (crash) "crash" else "memory"
    }
}

/** Says a thing only when it has changed, and not too often: what changes in between waits, and only the last of it goes out. */
internal class Calm<T>(private val every: Long = 1000) {
    private var known: T? = null
    private var at: Long? = null
    /** 0: say it now. More: too early, ask again after so many ms. -1: it is known already. */
    fun ask(x: T, now: Long): Long { val wait = at?.let { it + every - now } ?: 0; return if (x == known) -1 else if (wait > 0) wait else { known = x; at = now; 0 } }
    /** It has been found some other way. */
    fun knows(x: T) { known = x }
}

/** Whether the page is as wide as its view. One look says nothing: the page, the view and the density do not change in the same moment. Right is right twice in a row, wrong is wrong twice in a row with the same numbers. */
internal class Fit(private val most: Int = 8) {
    enum class Step { AGAIN, PUSH, RIGHT, ENOUGH }
    /** The width that the page had not let go of, in dp. 0: it has never had to be pushed. */
    var kept = 0; private set
    var pushes = 0; private set
    private var right = false
    private var wrong: Triple<Int, Int, Float>? = null

    /** page: how many dp wide it says it is, 0 if it cannot say it yet. px, density: its view, in the same moment. */
    fun look(page: Int, px: Int, density: Float): Step {
        val now = Triple(page, px, density); val was = right; val same = now == wrong; right = false; wrong = null; if (page <= 0 || px <= 0) return Step.AGAIN
        if (abs(page - px / density) <= SLACK / minOf(1f, density)) { right = true; return if (was) Step.RIGHT else Step.AGAIN }
        if (!same) { wrong = now; return Step.AGAIN }; if (kept == 0) kept = page; if (pushes == most) return Step.ENOUGH; pushes++; return Step.PUSH
    }
    /** The two count in whole numbers, each in its own way: a dp and a half, or a pixel and a half where a pixel is more than a dp. */
    private companion object { const val SLACK = 1.5f }
}
