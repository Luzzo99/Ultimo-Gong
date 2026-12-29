package oath.ring

import android.app.Activity
import android.app.ActivityManager
import android.app.Application
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Debug
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.Process
import android.os.SystemClock
import android.util.Log
import android.view.InputDevice
import android.view.MotionEvent
import android.view.WindowManager
import android.webkit.WebView
import androidx.webkit.WebViewCompat
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.OutputStream
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener

/**
 * The app of the copy to try, and only of that: the game as it is, which besides can play by itself when Firebase Test Lab asks for a «Game loop» (docs/TELEFONI-VERI.md). MainActivity knows nothing of it: from here one listens to the lives of
 * the activities. A test plays with a career of its own: the one of whoever has the game here is put aside before anybody reads it, and comes back when the test is over, or when the app is next opened if it was cut short.
 */
class LoopApp : Application(), Application.ActivityLifecycleCallbacks {
    private val own by lazy { Aside(File(noBackupFilesDir, "loop-own"), listOf(career, File(filesDir, "${SaveStore.NAME}.new"), keys, File(noBackupFilesDir, "store.json"))) }
    /** The memory of the web view, where the page keeps the career too. It can change place only before the first web view of the process. */
    private val page by lazy { Aside(File(noBackupFilesDir, "loop-page"), listOf(File(dataDir, "app_webview"))) }
    private val career get() = File(filesDir, SaveStore.NAME)
    private val keys get() = File(noBackupFilesDir, "keep.json")
    private var alive = 0      // activities that are there
    private var first = true   // nobody has opened the game yet in this process
    private var used = false   // the web view of this process has in its hands the memory of whoever plays here
    private var ours = false   // or that of the tests: it has one of them for as long as the process lives, so nobody plays where a test has been
    private val loops = ArrayList<Loop>()
    private var last: Loop? = null // the one whose screen has just gone: its thread may still have something to write

    override fun onCreate() { super.onCreate(); own.back(); page.back(); registerActivityLifecycleCallbacks(this) }

    /** Called from within super.onCreate() of the activity: it has not read anything yet. */
    override fun onActivityCreated(activity: Activity, state: Bundle?) {
        alive++; if (activity !is MainActivity) return; val cold = first; first = false; val i = activity.intent
        if (i?.action != ACTION || i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) { if (ours) activity.finish() else used = true; return } // touched among the recent apps, a test that is over is the game and not another test. ours: the icon was touched while a test goes on, or its screen is still closing. What is there to read is of the test, and would be saved over the career of whoever plays: for that moment the game does not open
        val why = if (loops.any { it.plays }) "un'altra prova è ancora in corso" else if (used) "il gioco era già aperto: va chiuso, anche dalle app recenti, prima di cominciare una prova" else if (!ready()) "non è stato possibile mettere da parte la carriera di chi gioca su questo telefono, e senza non si comincia" else null
        loops += Loop(this, activity, cold, why).also { it.begin() }
    }
    /** The things of a test in the place of those of whoever plays here. False: they are all where they were. «{}»: what Google keeps for this phone is not asked for, and does not end up in a test. */
    private fun ready(): Boolean {
        ours = true; val had = keys.isFile; val done = try { (page.on || page.take()) && own.take() && career.replaceWith(asset("loop.json")) && (!had || keys.replaceWith("{}")) } catch (e: Exception) { Log.w(TAG, "loop: $e"); false }
        if (!done) own.back(); return done
    }
    internal fun asset(name: String) = assets.open(name).use { it.readBytes().decodeToString() }

    override fun onActivityStarted(activity: Activity) { if (loops.any { it.plays }) loops.find { it.screen === activity }?.wired() }
    override fun onActivityDestroyed(activity: Activity) {
        alive--; val l = loops.find { it.screen === activity }
        if (l != null) { l.gone = true; loops -= l; last = l; if (loops.none { it.plays }) own.back() } // nothing that a test saves goes on the disk, see wired(): nothing can come later and lie over what has just come back. If the next test is already here, take() has done it
        if (l != null || ours) rest(20)
    }
    /** When nothing is on the screen any more the process goes too: the next test, or whoever opens the game, begins from nothing, and finds the memory of the page in its place. */
    private fun rest(times: Int): Unit = later(500) { if (alive == 0) { if (times > 0 && (last?.busy == true || coming())) rest(times - 1) else Process.killProcess(Process.myPid()) } }
    /** The phone has already decided to show something of ours, and this process has not heard of it yet: the next test of a row. It would go with the process, and nobody would start it again. */
    private fun coming() = try { getSystemService(ActivityManager::class.java).appTasks.any { (it.taskInfo?.numActivities ?: 0) > 0 } } catch (e: RuntimeException) { Log.w(TAG, "loop: $e"); false }

    override fun onActivityResumed(activity: Activity) = Unit
    override fun onActivityPaused(activity: Activity) = Unit
    override fun onActivityStopped(activity: Activity) = Unit
    override fun onActivitySaveInstanceState(activity: Activity, state: Bundle) = Unit

    private companion object { const val ACTION = "com.google.intent.action.TEST_LOOP" }
}

/**
 * One test, from the start of the app to its end. It goes on in a thread of its own, which asks the page and waits; whatever goes wrong, it says what was missing and closes the activity: that is how Test Lab knows that it is over.
 * What Test Lab gives: scenario, from 1, and the address of a file. Ours, for the emulator of ci/loop.sh: seconds, how long is fought; patience, within how many seconds it must be over.
 */
internal class Loop(private val app: LoopApp, val screen: MainActivity, private val cold: Boolean, private val why: String?) {
    val plays get() = why == null && !over // why: it does not even begin
    @Volatile private var over = false    // it has said everything: its screen is about to close, and the next one may already be coming
    @Volatile var gone = false // the activity is no longer there
    private val thread = Thread(::run, "loop")
    val busy get() = thread.isAlive
    private val n = screen.intent.getIntExtra("scenario", 1)
    private val scene = Scene.of(n)
    private val patience = screen.intent.getIntExtra("patience", 0)
    private val limit = if (patience > 0) patience else scene?.limit ?: 60
    private val calm = if (patience > 0) 120L else 20L // seconds that an answer may take
    private val seconds = screen.intent.getIntExtra("seconds", 0).takeIf { it > 0 } ?: scene?.seconds ?: 0
    private val began = SystemClock.elapsedRealtime()
    private val from = if (cold) Process.getStartElapsedRealtime() else began // the second test of a row may find the app still there: it counts from itself
    private val file: Uri? = screen.intent.data
    private val j = JSONObject().put("v", 1).put("n", n)
    private val missing = JSONArray()
    private var falls = 0
    private var view: WebView? = null // the page that has the instructions
    private var hidden = false        // the last time that it answered it was not on the screen: nothing moves there
    private var asks = ""             // and this is what it was asking: as long as it asks, nothing goes on
    private var cuts = 0              // how many times the phone had taken the graphics away from the pages that have fallen

    private class Missing(what: String) : Exception(what)

    fun begin() { screen.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); thread.start(); later((limit + 30) * 1000L) { if (!gone) { Log.w(TAG, "loop: stuck, closed from outside"); screen.finishAndRemoveTask() } } }

    /** The activity has said who answers what. Nothing of a test goes into Google's safe, and no purchase of whoever plays here ends up in the career of a test. Nor does anything go on the disk: a save still in line there while the screen closes would be written after the career of whoever plays here has come back, and over it. */
    fun wired() { for (k in listOf("app.save", "app.keep")) screen.router.on(k) { _, r -> r.ok() }; screen.router.on("store.owed") { _, r -> r.ok(JSONObject().put("items", JSONArray())) } }

    private fun run() {
        Log.i(TAG, "loop: scenario $n, $seconds s of fight, over within $limit s, writes in ${file ?: "the log only"}")
        try {
            phone(); if (why != null) throw Missing(why); val s = scene ?: throw Missing("la prova numero $n non esiste: ce ne sono ${Scene.entries.size}")
            open(JSONObject().put("cold", cold).also { j.put("start", it) }); j.put("before", state()); menu(); fight(s)
        } catch (e: Missing) { missing.put(e.message) } catch (e: Throwable) { Log.e(TAG, "loop", e); missing.put("un errore della prova stessa ($e)") }
        if (view != null) try { figures(); j.put("after", state()) } catch (e: Throwable) { Log.w(TAG, "loop: the last figures: $e") }
        j.put("over", true).put("missing", missing); val text = write(); for (l in text.lines()) for (p in l.chunked(1000).ifEmpty { listOf("") }) Log.i(TAG, "loop | $p")
        if (view != null) js("window.oathLoop?.end();0"); if (plays) on { it.page.close() }; SystemClock.sleep(1000) // time to write what the page had asked to save
        over = true; soon { if (!gone) screen.finishAndRemoveTask() }
    }

    // ---- the way ----------------------------------------------------------------------------------------------
    /** From nothing to the first page of the game. at: where the times are written; null: the page had fallen, and starts again. */
    private fun open(at: JSONObject?) {
        fun time(k: String) { val s = tenths(SystemClock.elapsedRealtime() - from); Log.i(TAG, "loop: $k after $s s"); if (at != null && !at.has(k)) { at.put(k, s); write() } }
        do {
            var lost = false; until("la pagina del gioco non ha risposto", 50) { if (on { it.noticed } == true) throw Missing("il gioco ha mostrato un avviso al posto della sua pagina: ${if (falls > 0) "la pagina è caduta più volte" else "la pagina web di sistema di questo telefono non c'è o è troppo vecchia"}"); on { it.router.open } == true }; time("hello")
            until("il titolo non è arrivato", 100) { js(READY).also(::ended) == true }; time("title")
            view = on { it.page.view }; js(app.asset("loop.js")); if (js("typeof oathLoop") == "undefined" && on { it.page.view === view } == true) throw Missing("la pagina non ha preso le istruzioni della prova")
            js("gong.enter();0"); until("il menu non è arrivato", 100) { val o = look(); lost = o == null && lost(); lost || o?.optString("mode") == "menu" }
        } while (lost); time("menu")
    }

    /** The page with the instructions has gone, and there is another one, or none: it is counted, and that one has to be opened too. One that is only slow has not fallen. */
    private fun lost(): Boolean {
        val there = js("typeof oathLoop"); if (there == "object" || (there == null && on { it.router.open && it.page.view === view } != false)) return false
        falls++; j.put("falls", falls); cuts = j.optInt("cuts"); Log.w(TAG, "loop: the page has fallen, $falls"); return true
    }

    /** Ten seconds of menu. The questions come a moment after it, and over a page that asks something the game draws one picture in two: they are answered first. */
    private fun menu() {
        fun calm(): Boolean { val o = look(); if (o == null && lost()) open(null); return o?.optString("ask") == "" }
        var n = 0; until("le domande dell'inizio non sono finite", 300) { n = if (calm()) n + 1 else 0; n > 8 }
        for (time in 1..3) { js("oathLoop.count('menu');0"); var all = true; repeat(10) { SystemClock.sleep(1000); all = calm() && all }; if (all) break }
        j.put("menu", js("oathLoop.count('menu')")); write()
    }

    private fun fight(s: Scene) {
        val f = JSONObject().put("hall", s.hall).put("seconds", seconds); j.put("fight", f); val go = "oathLoop.fight('${s.hall}');0"; js(go)
        var before = 0.0; var now = 0.0; var bell = 0L; var next = 0L; var m = 0 // before: seconds of fight of the pages that have fallen; bell: when the first round has begun
        while (true) {
            if (gone) throw Missing("l'app è stata chiusa prima della fine"); if (SystemClock.elapsedRealtime() > began + limit * 1000L) throw Missing("il tempo a disposizione è finito dopo ${(before + now).toInt()} secondi d'incontro su $seconds$behind")
            val o = look(); if (o == null) { if (lost()) { before += now; now = 0.0; open(null); js(go) } else SystemClock.sleep(250); continue }
            now = o.optDouble("s", now); if (o.opt("load") is Number && !f.has("load")) f.put("load", o.opt("load")); f.put("s", tenths(((before + now) * 1000).toLong()))
            val t = SystemClock.elapsedRealtime(); if (bell == 0L && o.optString("mode") == "fight") { bell = t; next = t + if (s.all) 60_000 else 30_000; Log.i(TAG, "loop: the bell, after ${tenths(t - from)} s") }
            if (bell > 0 && t >= next) { if (s.all) minute(++m) else figures(); write(); next += if (s.all) 60_000 else 30_000 }
            val done = if (s.all) t - bell >= seconds * 1000L else before + now >= seconds; if (bell > 0 && done) break
            val h = o.optJSONObject("hands"); if (h != null) play(h) else SystemClock.sleep(250)
        }
    }

    /** A minute of the long test: pictures, how light they have become, how hot the phone is. */
    private fun minute(m: Int) {
        val c = js("oathLoop.count('fight')") as? JSONObject ?: JSONObject(); val d = js("oathLoop.detail()") as? JSONObject ?: JSONObject(); val s = state()
        val l = JSONObject().put("m", m); for ((k, v) in listOf("fps" to c.opt("fps"), "low" to c.opt("low"), "worst" to c.opt("worst"), "scale" to d.opt("scale"), "tier" to d.opt("tier"))) l.put(k, v); for (k in s.keys()) l.put(k, s.opt(k))
        (j.optJSONArray("minutes") ?: JSONArray().also { j.put("minutes", it) }).put(l); Log.i(TAG, "loop: ${Sheet.minute(l)}"); figures()
    }

    // ---- what it finds -----------------------------------------------------------------------------------------
    private fun phone() {
        val m = ActivityManager.MemoryInfo(); app.getSystemService(ActivityManager::class.java).getMemoryInfo(m)
        val chip = if (Build.VERSION.SDK_INT >= 31) listOf(Build.SOC_MANUFACTURER, Build.SOC_MODEL).filter { it != Build.UNKNOWN }.joinToString(" ") else ""
        val fake = listOf("ranchu", "goldfish", "cutf").any(Build.HARDWARE::startsWith) || listOf("emu", "vsoc", "generic").any(Build.DEVICE::startsWith) || "sdk_gphone" in Build.PRODUCT
        j.put("game", "${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})").put("phone", JSONObject().put("maker", Build.MANUFACTURER).put("model", Build.MODEL).put("device", Build.DEVICE).put("chip", chip).put("board", Build.HARDWARE)
            .put("cores", Runtime.getRuntime().availableProcessors()).put("ram", m.totalMem / MB).put("android", Build.VERSION.RELEASE).put("api", Build.VERSION.SDK_INT).put("virtual", fake)
            .put("webview", on { WebViewCompat.getCurrentWebViewPackage(app)?.let { "${it.versionName} (${it.packageName})" } }.orEmpty())) // here, and not once the page has answered: when it never does, this is the first thing to know
    }

    /** Memory in MB, heat from 0 to 6, the battery in degrees. The page is another program for Android, and nobody but the system can weigh it: of that there is only what is left free, and what its sums take. */
    private fun state(): JSONObject {
        val m = ActivityManager.MemoryInfo(); app.getSystemService(ActivityManager::class.java).getMemoryInfo(m); val own = Debug.MemoryInfo(); Debug.getMemoryInfo(own)
        val b = app.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED)); val warm = b?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) ?: 0
        return JSONObject().put("app", own.totalPss / 1024).put("free", m.availMem / MB).put("heap", js("Math.round((performance.memory?.usedJSHeapSize||0)/1048576)||null")).put("scarce", m.lowMemory)
            .put("heat", if (Build.VERSION.SDK_INT >= 29) app.getSystemService(PowerManager::class.java).currentThermalStatus else null).put("battery", if (warm > 0) warm / 10.0 else null).put("plugged", (b?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0)
    }

    /** What the page knows of the fight. */
    private fun figures() { val t = js("window.oathLoop?.tell()") as? JSONObject ?: return; val f = j.optJSONObject("fight"); for (k in listOf("count", "done")) f?.put(k, t.opt(k)); for (k in listOf("pulse", "env", "report", "detail")) j.put(k, t.opt(k)); j.put("cuts", cuts + t.optInt("cuts")) }

    /** The page of results, as it is now. In the file every time from the beginning: if somebody stops the test, what it knew is there. */
    private fun write(): String {
        val text = Sheet.whole(j.put("took", tenths(SystemClock.elapsedRealtime() - began))); if (file == null) return text
        for (mode in listOf("wt", "w")) try { app.contentResolver.openOutputStream(file, mode)?.use { cut(it); it.write(text.toByteArray()); return text } } catch (e: Exception) { Log.w(TAG, "loop: the file cannot be written ($mode): $e") }
        return text
    }

    /** «w» alone, which some give in place of «wt», may leave there the tail of what was longer. */
    private fun cut(s: OutputStream) { if (s is FileOutputStream) try { s.channel.truncate(0) } catch (_: IOException) { /* not a file: a pipe */ } }

    // ---- asking and touching --------------------------------------------------------------------------------------
    private fun tenths(ms: Long) = Math.round(ms / 100.0) / 10.0
    private fun <T> on(f: (MainActivity) -> T): T? { val said = CountDownLatch(1); var r: T? = null; soon { try { if (!gone) r = f(screen) } catch (e: Throwable) { Log.w(TAG, "loop: $e") }; said.countDown() }; said.await(calm, TimeUnit.SECONDS); return r }
    /** What the page answers. null: there is no page, or it says nothing. One that has fallen never answers what it had been asked: it is not waited for. */
    private fun js(code: String): Any? {
        val said = CountDownLatch(1); var out: String? = null; var asked: WebView? = null; val end = SystemClock.elapsedRealtime() + calm * 1000
        soon { val v = if (gone) null else screen.page.view; asked = v; if (v == null) said.countDown() else v.evaluateJavascript(code) { out = it; said.countDown() } }
        while (!said.await(200, TimeUnit.MILLISECONDS)) if (gone || SystemClock.elapsedRealtime() > end || (asked != null && screen.page.view !== asked)) break
        return out?.let { JSONTokener(it).nextValue() }.takeIf { it != JSONObject.NULL }
    }
    private fun look() = (js("window.oathLoop?.look()") as? JSONObject)?.also { hidden = it.optBoolean("hidden"); asks = it.optString("ask"); ended(it.opt("dead")) }
    /** The game has given up, by itself: what it leaves written on the screen is all there is to know, and nothing more will come. */
    private fun ended(words: Any?) { if (words is String) throw Missing("il gioco si è fermato da solo, e sullo schermo c'è scritto: «${words.trimEnd('.')}»") }
    private val behind get() = if (hidden) " (il gioco non era in primo piano)" else if (asks.isNotEmpty()) " (il gioco chiedeva: «$asks»)" else ""
    private fun until(what: String, step: Long, f: () -> Boolean) {
        var said = SystemClock.elapsedRealtime()
        while (!f()) {
            val now = SystemClock.elapsedRealtime(); if (gone) throw Missing("l'app è stata chiusa prima della fine"); if (now > began + limit * 1000L) throw Missing("$what in tempo$behind")
            if (now - said > 20_000) { said = now; Log.i(TAG, "loop: ${(now - began) / 1000} s, not yet: $what; ${js(STATE)}") }; SystemClock.sleep(step)
        }
    }

    private val hand = Handler(Looper.getMainLooper())
    private val fingers = Fingers()
    /** A piece of what the thumbs do (assets/loop.js), each touch in its moment: the same events that the glass would give. */
    private fun play(h: JSONObject) {
        val to = h.getJSONArray("to"); val ms = h.getLong("ms"); val start = SystemClock.uptimeMillis() + 10; val said = CountDownLatch(1)
        for (i in 0 until to.length()) { val e = to.getJSONArray(i); hand.postAtTime({ if (!gone) fingers.next(e.getInt(1), e.getString(2)[0], e.getDouble(3).toFloat(), e.getDouble(4).toFloat(), SystemClock.uptimeMillis())?.let(::touch) }, start + e.getLong(0)) }
        hand.postAtTime({ said.countDown() }, start + ms); said.await(ms + 60_000, TimeUnit.MILLISECONDS)
    }
    private fun touch(t: Fingers.Touch) {
        val v = screen.page.view ?: return; val at = IntArray(2).also(v::getLocationInWindow); val k = t.ids.size
        val e = MotionEvent.obtain(t.since, SystemClock.uptimeMillis(), t.action, k, Array(k) { i -> MotionEvent.PointerProperties().apply { id = t.ids[i]; toolType = MotionEvent.TOOL_TYPE_FINGER } }, Array(k) { i -> MotionEvent.PointerCoords().apply { x = at[0] + t.xs[i] * v.width; y = at[1] + t.ys[i] * v.height; pressure = 1f; size = 1f } }, 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
        screen.dispatchTouchEvent(e); e.recycle()
    }

    private companion object { const val MB = 1048576L; const val READY = "(g=>g?.mode=='dead'?(document.querySelector('#veil')?.textContent||'').trim():!!g?.ready)(window.gong)"; const val STATE = "JSON.stringify({state:document.readyState,hidden:document.hidden,mode:window.gong?.mode,files:performance.getEntriesByType('resource').length,line:document.getElementById('bootline')?.textContent})" }
}

/** Fingers on a glass as Android tells of them: one event at a time, with all those that are down and which of them it is about. Places in shares of the glass. */
internal class Fingers {
    class Touch(val action: Int, val ids: List<Int>, val xs: List<Float>, val ys: List<Float>, val since: Long)
    private class Finger(val id: Int, var x: Float, var y: Float)
    private val down = ArrayList<Finger>()
    private var since = 0L

    /** k: d down, m moves, u up. null: that finger is not there, or was there already. */
    fun next(id: Int, k: Char, x: Float, y: Float, now: Long): Touch? {
        var i = down.indexOfFirst { it.id == id }; if ((k == 'd') == (i >= 0)) return null
        if (k == 'd') { if (down.isEmpty()) since = now; i = down.indexOfFirst { it.id > id }.let { if (it < 0) down.size else it }; down.add(i, Finger(id, x, y)) } else { down[i].x = x; down[i].y = y }
        val one = down.size == 1; val which = i shl MotionEvent.ACTION_POINTER_INDEX_SHIFT
        val t = Touch(when (k) { 'd' -> if (one) MotionEvent.ACTION_DOWN else MotionEvent.ACTION_POINTER_DOWN or which; 'u' -> if (one) MotionEvent.ACTION_UP else MotionEvent.ACTION_POINTER_UP or which; else -> MotionEvent.ACTION_MOVE }, down.map { it.id }, down.map { it.x }, down.map { it.y }, since)
        if (k == 'u') down.removeAt(i); return t
    }
}
