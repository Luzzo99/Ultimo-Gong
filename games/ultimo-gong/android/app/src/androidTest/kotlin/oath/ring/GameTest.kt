package oath.ring

import android.content.pm.ActivityInfo
import android.graphics.Bitmap
import android.graphics.Rect
import android.os.Build
import android.os.ParcelFileDescriptor
import android.os.Process
import android.os.SystemClock
import android.util.Log
import android.view.InputDevice
import android.view.MotionEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.roundToInt
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/**
 * The app on a phone, from its first picture to a page that has been killed, and then on other phones: hot, small, large, with a notch. An emulator draws by itself, a few frames a second: every wait is long, and nothing here measures how fast the game is.
 * -e expect game | notice: what this phone has to show. Without it the test that does not concern this phone is left out.
 * -e expect ads: only the test adverts of Google (theAdverts), on a phone with the services of Google and a network. -e seconds: how long the machine is lent for.
 */
@RunWith(AndroidJUnit4::class)
class GameTest {
    private val inst = InstrumentationRegistry.getInstrumentation()
    private val app = inst.targetContext
    private val expect = InstrumentationRegistry.getArguments().getString("expect").orEmpty()
    private val pictures = File(app.filesDir, "pictures").apply { mkdirs() }
    private val numbers = File(pictures, "numbers.txt")
    private val career = File(app.filesDir, SaveStore.NAME)
    private lateinit var scenario: ActivityScenario<MainActivity>
    private lateinit var screen: MainActivity
    private var phone: Pretended? = null
    private var held: WebView? = null // the page that the test of the whole way holds on to: the adverts look after theirs by themselves, in see()
    private var up = false // it has said hello
    private var doing = "" // the last thing that the test has begun

    /** Somebody who has already had a few fights: the game does not begin with the lesson. With the light picture: here it is drawn by the processor. */
    private val save = """{"v":2,"name":"Prova","id":"p_nino","lesson":true,"swipe":true,"flow":true,"born":5,"n":9,"fights":8,"advice":0,"sessions":6,"beaten":["bullone","metronomo"],"won":[],"at":"italia","set":{"quality":1}}"""

    @Before fun begin() { career.writeText(save); shell("settings put secure immersive_mode_confirmations confirmed"); scenario = ActivityScenario.launch(MainActivity::class.java); scenario.onActivity { screen = it } }
    /** The page goes first: closing the scenario waits too for an app that has nothing to do, and with the page still drawing it has taken up to five minutes. */
    @After fun end() { try { picture("99-fine") } finally { phone?.back(); runCatching { on { it.page.close() } }; scenario.close() } }

    // ---- small tools -----------------------------------------------------------------------------------
    /** On the main thread, in its turn. Not scenario.onActivity, nor scenario.state: they wait first for an app that has nothing to do, and with a page that draws all the time every question took most of a minute. */
    private fun <T> on(f: (MainActivity) -> T): T { var r: Result<T>? = null; inst.runOnMainSync { r = runCatching { f(screen) } }; return r!!.getOrThrow() }
    private fun view(): WebView? = on { it.page.view }
    /** What the page answers. null: there is no page, or it says nothing. */
    private fun js(code: String): Any? {
        val said = CountDownLatch(1); var out: String? = null; var n = if (on { a -> a.page.view?.evaluateJavascript(code) { out = it; said.countDown() } != null }) 60 else 0
        while (n-- > 0 && !said.await(1, TimeUnit.SECONDS)) still()
        still(); return out?.let { JSONTokener(it).nextValue() }.takeIf { it != JSONObject.NULL }
    }
    /** A page that falls is opened again by the app, and nothing that the test had left in the first one is there any more: so it is said at once, with what the phone has written about it, and not a minute later as an answer that does not come. One that the system takes away while it is still getting ready is not the end: the app opens another one, and the table says it. */
    private fun still() {
        if (held == null || screen.page.view === held) return; val next = view()
        val log = shell("logcat -d -v brief Oath:W DEBUG:F lowmemorykiller:I *:S").lines().map { it.substringAfter("): ").trim() }; val gone = log.lastOrNull { it.startsWith("the page has gone") } ?: "the page has gone"; val fell = "crash: true" in gone
        if (!up && !fell) { held = next; return }
        val why = log.takeLastWhile { !it.startsWith("*** ") }.filter { Regex(if (fell) "^(pid: |signal |Cause: |Abort message|#0[0-4] pc )" else "^Kill '.*:sandboxed_process").containsMatchIn(it) }.takeLast(9)
        throw AssertionError("$gone. The last thing that the test had begun: $doing. The app has ${if (next == null) "not opened another one" else "opened another one by itself, from the save"}. The phone has written: ${why.joinToString("; ").ifEmpty { "nothing about it" }}")
    }
    private fun until(what: String, seconds: Int, f: () -> Boolean) {
        val from = SystemClock.elapsedRealtime(); var said = from; var looked = from; doing = what
        while (!f()) {
            still(); val now = SystemClock.elapsedRealtime()
            if (now - looked > 5_000) { looked = now; aside() }
            if (now - from > seconds * 1000L) { picture("98-mai"); throw AssertionError("after $seconds s, still not: $what; the page: ${js(STATE)}; its view: ${given()}; in front: ${front()}") }
            if (now - said > 20_000) { said = now; Log.i(TAG, "${(now - from) / 1000} s, not yet: $what; ${js(STATE)}; in front: ${front()}") }
            SystemClock.sleep(400)
        }
    }
    /** The room that the page has. How large it believes to be is in STATE: the two have to agree. */
    private fun given() = on { a -> a.page.view?.let { "${it.width} × ${it.height} px, density ${a.resources.displayMetrics.density}" } }
    private fun within(seconds: Int, f: () -> Boolean): Boolean { val end = SystemClock.elapsedRealtime() + seconds * 1000L; while (!f()) { if (SystemClock.elapsedRealtime() > end) return false; SystemClock.sleep(400) }; return true }
    private fun picture(name: String, touch: (Bitmap) -> Bitmap = { it }) { val b = touch(inst.uiAutomation.takeScreenshot() ?: return); File(pictures, "$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }; b.recycle() }
    /** The window that gets the keys: over the game there can be one of the system, «the app is not answering», that takes the back button for itself. */
    private fun front() = shell("dumpsys window").lineSequence().filter { "mCurrentFocus" in it }.joinToString { it.trim().take(120) }
    /** Somebody else's «not responding» over the game (the bar of the system, on a slow emulator): «wait», as a person would. If it is the game that does not answer, nothing is touched and the test fails. */
    private fun aside() {
        val f = front(); if ("Application Not Responding" !in f || app.packageName in f) return
        val wait = inst.uiAutomation.rootInActiveWindow?.findAccessibilityNodeInfosByViewId("android:id/aerr_wait")?.firstOrNull()
        Log.i(TAG, "over the game: $f; «wait»: ${wait?.performAction(AccessibilityNodeInfo.ACTION_CLICK)}")
    }
    private fun shell(c: String) = ParcelFileDescriptor.AutoCloseInputStream(inst.uiAutomation.executeShellCommand(c)).use { it.readBytes().decodeToString() }

    /** A finger, from one point to another of the window (0 to 1). */
    private fun swipe(x: Float, y: Float, toX: Float, toY: Float) {
        val t = SystemClock.uptimeMillis(); val steps = 5
        for (i in 0..steps + 1) { val k = minOf(i, steps) / steps.toFloat(); val act = if (i == 0) MotionEvent.ACTION_DOWN else if (i > steps) MotionEvent.ACTION_UP else MotionEvent.ACTION_MOVE
            on { a -> val e = MotionEvent.obtain(t, SystemClock.uptimeMillis(), act, (x + (toX - x) * k) * a.root.width, (y + (toY - y) * k) * a.root.height, 0); e.source = InputDevice.SOURCE_TOUCHSCREEN; a.dispatchTouchEvent(e); e.recycle() }; SystemClock.sleep(16) }
    }

    private fun hello(name: String) { val t = SystemClock.elapsedRealtime(); held = view(); up = false; until("the page says hello", 600) { on { it.router.open } }; held = view(); up = true; Log.i(TAG, "$name: hello after ${(SystemClock.elapsedRealtime() - t) / 1000} s"); until("the title", 120) { js("!!window.gong?.ready") == true }; SystemClock.sleep(1500); picture(name) }

    private fun fight(seconds: Int) { js("gong.fight('metronomo');0"); until("the fight begins", seconds) { if (js("gong.mode") == "intro") swipe(0.5f, 0.5f, 0.5f, 0.5f); js("gong.mode") == "fight" } }
    /** The page asks the age, once: «under 14» keeps consent and ads away from this test, which has to go the same way without a network. */
    private fun menu() { js("gong.enter();0"); until("the first page", 120) { js("gong.mode") == "menu" }; SystemClock.sleep(3000); until("every question is answered", 240) { js(ANSWER) == true } }
    private fun turned(lying: Boolean) { on { it.requestedOrientation = if (lying) ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_PORTRAIT }; until(if (lying) "lying down" else "standing up", 60) { js("innerWidth>innerHeight") == lying } }

    // ---- what ends in the table of the run ---------------------------------------------------------------
    private fun note(what: String, much: String) { Log.i(TAG, "$what: $much"); numbers.appendText("$what | $much\n") }
    /** What the app and the process that holds its page weigh in the memory (PSS). --local: the system counts by itself. Without it the process has to answer too, and that alone brought the page of Android 14 down (its web view is of 2023), in the run 52484551991. */
    private fun memory(at: String) {
        doing = "how much memory, $at"; fun mb(pid: String): Int? { repeat(3) { Regex("TOTAL PSS:\\s+(\\d+)").find(shell("dumpsys meminfo --local $pid"))?.let { return it.groupValues[1].toInt() / 1024 }; SystemClock.sleep(1000) }; return null }
        val page = shell("ps -A -o PID,NAME").lines().filter { "sandboxed_process" in it }.map { it.trim().substringBefore(' ') }; val much = "app ${mb("${Process.myPid()}") ?: "?"} MB, pagina ${page.map(::mb).reduceOrNull { a, b -> if (a == null || b == null) null else a + b } ?: "?"} MB"; still(); note("memoria $at", much)
    }

    // ---- another phone -----------------------------------------------------------------------------------
    /** The phone gets hot, then has to save power: the page hears each of the two once, and nothing while nobody is looking. */
    private fun heat(p: Pretended) {
        js("(()=>{const f=oathNative.onmessage;window.__heat=[];oathNative.onmessage=(e)=>{try{const m=JSON.parse(e.data);if(m.ev==='app.heat')__heat.push(m.d)}catch{}f.call(oathNative,e)}})()"); fun heard() = js("__heat.length") as Int
        p.hot = 2; until("the phone says that it is hot", 20) { p.hot == 2 }; until("the page knows that it is hot", 20) { js("__heat.at(-1)?.k") == 2 }; assertEquals("and so will the next page", 2, on { it.about().getJSONObject("heat").getInt("k") })
        val low = p.save(); if (low) until("the page knows that power is short", 20) { js("__heat.at(-1)?.low") == true }
        SystemClock.sleep(1500); val n = heard(); away(); p.hot = 4; until("the phone says that it is very hot", 20) { p.hot == 4 }; SystemClock.sleep(1500); assertEquals("nothing is said while nobody is looking", n, heard())
        home(); until("the page hears it now", 20) { js("__heat.at(-1)?.k") == 3 }; assertEquals("and once", n + 1, heard())
        p.rest(); until("cool again", 30) { js("__heat.at(-1)?.k") == Rules.heat(p.hot) && js("__heat.at(-1)?.low") == p.saves }
        note("calore${if (low) " e risparmio energetico" else " (il risparmio energetico qui non si accende)"}", "la pagina ha sentito ${js("__heat.map((h)=>h.k+(h.low?' risparmio':'')).join(', ')")}")
    }

    private fun away() { on { it.moveTaskToBack(true) }; until("nobody is looking", 30) { on { it.asleep } } }
    private fun home() { shell("am start -n ${app.packageName}/oath.ring.MainActivity -a android.intent.action.MAIN -c android.intent.category.LAUNCHER"); until("in front again", 60) { on { it.awake } } }

    private fun size(p: Pretended, name: String, what: String, w: Int, h: Int, dpi: Int) { p.screen(w, h, dpi); fills(name, what, w, h) }
    /** Two pictures of the page after now. Before that, the glass can still show what the page was a moment ago: a tablet with the game of the small phone in a corner, or a fight without its pause. */
    private fun painted() { js("window.__two=0;requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__two=1}));0"); until("the page is drawn", 60) { js("window.__two") == 1 } }
    private fun fills(name: String, what: String, w: Int, h: Int, and: String = "") { until("the page is as large as the screen, $w by $h", 90) { (js("Math.abs(innerWidth-$w)+Math.abs(innerHeight-$h)") as? Int ?: 99) < 6 }; painted(); SystemClock.sleep(2500); picture(name); note(what, "la pagina riempie lo schermo, ${js(SIZE)} punti$and") }
    /** Somebody chooses another «display size» in the settings: the pixels are the ones of before, and a page that is told only of them would stay as large as it was. outside: with the game in the background, as whoever goes to the settings and comes back. */
    private fun dense(p: Pretended, name: String, w: Int, h: Int, dpi: Int, outside: Boolean) {
        val was = js(SIZE); val px = on { it.root.width }; if (outside) { away(); within(20) { on { !it.seen } } }; p.dense(dpi); if (outside) { SystemClock.sleep(2000); home() }
        fills(name, "«dimensione dello schermo» cambiata ${if (outside) "dalle impostazioni, e ritorno" else "a gioco aperto"}", w, h, " (erano $was, con gli stessi pixel)"); assertEquals("only the density has changed", px, on { it.root.width })
    }

    /** What the page keeps free and what the phone keeps for its notch, and what is written under it. The two are compared: the first can only be more. */
    private fun edges(p: Pretended, name: String, how: String) {
        fun sides() = (js("['--st','--sr','--sb','--sl'].map((k)=>parseInt(document.documentElement.style.getPropertyValue(k))||0).join(' ')") as? String).orEmpty().split(' ').mapNotNull { it.toIntOrNull() }
        until("the page keeps clear of the notch, $how", 40) { val k = on(p::kept); val s = sides(); k != null && s.size == 4 && k.indices.all { s[it] >= k[it] } }; SystemClock.sleep(2000); picture(name) { b -> on { p.drawn(it, b) } }
        note("tacca, $how", "il telefono chiede ${words(on(p::kept)!!)}, la pagina lascia liberi ${words(sides())}; sotto la tacca: ${(js("($UNDER)(${on(p::where)})") as? String).orEmpty().ifEmpty { "niente" }}")
    }
    private fun words(l: List<Int>) = listOf("sopra", "a destra", "sotto", "a sinistra").zip(l).filter { it.second > 0 }.joinToString(" e ") { "${it.second} px ${it.first}" }.ifEmpty { "niente" }

    // ---- the two tests ---------------------------------------------------------------------------------
    @Test fun anOldPhoneIsToldWhatToDo() {
        val able = on { it.page.able() }; if (expect == "notice") assertFalse("this phone was expected to be too old", able) else assumeTrue(!able)
        assertTrue(on { it.noticed }); assertEquals(null, view()); picture("01-avviso"); on { it.begin() }; assertTrue("again, and it says so again", on { it.noticed }); assertFalse(on { it.isFinishing })
    }

    @Test fun theWholeWay() {
        assumeTrue("the adverts have a test of their own", expect != "ads")
        val able = on { it.page.able() }; if (expect == "game") assertTrue("this phone was expected to be new enough: ${WebSettings.getDefaultUserAgent(app)}", able) else assumeTrue(able)
        numbers.delete(); watch(); hello("01-titolo"); memory("sul titolo"); val p = Pretended(::shell); phone = p; assertEquals("the page is told how hot the phone is", true, js("__oathHost.caps.includes('heat')")); assertEquals(Rules.heat(p.hot), js("__oathHost.heat.k")); assertEquals(p.saves, js("__oathHost.heat.low"))

        // What the page has found, and with what it draws.
        assertEquals("android", js("__oathHost.platform")); assertEquals(1, js("__oathHost.v")); assertEquals(false, js("__oathHost.defaults.blood")); assertEquals("Prova", js("JSON.parse(__oathHost.save).name")); assertEquals(app.packageName, js("__oathHost.app.bundle")); assertEquals("no blood until it is asked for", false, js("gong.career.s.set.blood"))
        assertTrue("WebGL 2", (js("(()=>{const g=document.createElement('canvas').getContext('webgl2');return g?g.getParameter(g.VERSION):''})()") as String).startsWith("WebGL 2.0"))
        assertEquals("nothing of the page comes from the network", 0, js("performance.getEntriesByType('resource').filter(e=>/^https?:/.test(e.name)&&!e.name.startsWith(location.origin)&&!/fetch|xmlhttp/.test(e.initiatorType)).length"))
        assertEquals("the service worker stays out of the app", 404, statusOf("sw.js")); assertEquals(404, statusOf("nothing.js")); assertEquals(200, statusOf("src/main.js"))

        // Ten seconds of a fight, with a finger on the right half of the glass.
        menu(); picture("02-menu"); fight(420); picture("03-incontro")
        val from = clock(); val end = SystemClock.elapsedRealtime() + 10_000; var n = 0
        while (SystemClock.elapsedRealtime() < end) { val side = if (n++ % 2 == 0) 0.12f else -0.12f; swipe(0.75f, 0.6f, 0.75f + side, 0.45f); SystemClock.sleep(250); if (n == 8) picture("04-pugni") }
        until("the time of the fight goes on", 60) { clock() > from + 1 }; picture("05-dopo-dieci-secondi")

        // The back button is of the page, which stops the fight and does not close the app.
        until("the page wants the back button", 20) { on { it.backIsOfThePage } }; 
        until("the keys go to the game", 90) { app.packageName in front() }; shell("input keyevent 4"); until("the pause", 60) { js("gong.paused===true||!!document.querySelector('.modal')") == true }; assertFalse(on { it.isFinishing }); assertTrue(on { it.lifecycle.currentState }.isAtLeast(Lifecycle.State.STARTED)); painted(); picture("06-pausa"); memory("dopo dieci secondi d'incontro")

        // Turned over: the same page goes on.
        js("window.__mark=7;0"); turned(true); SystemClock.sleep(2000); assertEquals("it did not start again", 7, js("window.__mark")); picture("07-sdraiato")
        turned(false); assertEquals(7, js("window.__mark"))

        // Saved, and then the system takes the page away: it comes back by itself, with that very save, and finds the phone as it is now.
        p.hot = 1
        js("oathNative.postMessage(JSON.stringify({v:1,id:0,op:'app.save',a:{data:JSON.stringify({...JSON.parse(__oathHost.save),n:5000,name:'Dopo'})}}));0"); until("the save is on the disk", 30) { career.readText().contains("\"Dopo\"") }
        val old = view(); assertNotNull(old); assertTrue(WebViewFeature.isFeatureSupported(WebViewFeature.GET_WEB_VIEW_RENDERER) && WebViewFeature.isFeatureSupported(WebViewFeature.WEB_VIEW_RENDERER_TERMINATE)); Log.i(TAG, "the test takes the page away"); held = null; on { WebViewCompat.getWebViewRenderProcess(old!!)!!.terminate() }
        until("another page", 60) { view().let { it != null && it !== old } }; hello("08-dopo-la-caduta"); assertEquals(null, js("window.__mark")); assertEquals("Dopo", js("JSON.parse(__oathHost.save).name")); assertEquals("Dopo", js("gong.career.s.name")); assertFalse(on { it.isFinishing }); assertEquals("a little warmer than before", Rules.heat(p.hot), js("__oathHost.heat.k"))
        assertTrue("the page is told that the one before it has gone in front of somebody", js("__oathHost.fell") in listOf("memory", "crash")); assertFalse("once", on { it.about().has("fell") }); assertEquals("it was drawing the lightest tier: now it draws the least picture", -1, js("gong.stage.pic")); picture("08b-piu-leggero")

        // The same page on other phones. It must never start again: here that costs minutes, and a player would lose his fight.
        js("window.__mark=9;0"); heat(p); menu(); val was = js(SIZE); size(p, "09-telefono-piccolo", "telefono piccolo", 320, 568, 160); size(p, "10-tablet", "tablet", 800, 1280, 80); dense(p, "10b-schermo-ingrandito", 640, 1024, 100, false); dense(p, "10c-dalle-impostazioni", 800, 1280, 80, true); p.screen(); until("the screen of before", 60) { js(SIZE) == was }
        if (p.notch() && within(30) { on(p::kept) != null }) { edges(p, "11-tacca-menu", "nel menu"); fight(240); edges(p, "12-tacca-incontro", "nell'incontro"); turned(true); edges(p, "13-tacca-sdraiato", "nell'incontro, girato") } else note("tacca", "non provata: questo sistema simulato non la mostra")
        assertEquals("it did not start again", 9, js("window.__mark")); memory("alla fine")
    }

    /** Seconds of the fight gone by: the clock of the round runs backwards. */
    private fun clock(): Double = (js("(()=>{const m=window.gong?.bout?.match;return m?m.round*m.roundTime-m.time:0})()") as? Number)?.toDouble() ?: 0.0
    private fun statusOf(path: String): Any? { js("window.__st=0;fetch('/$path').then(r=>{__st=r.status},()=>{__st=-1});0"); until("an answer for $path", 20) { js("window.__st") != 0 }; return js("window.__st") }

    // ---- the test adverts of Google ----------------------------------------------------------------------
    // The ones that Google keeps for whoever makes apps: they say «Test Ad», and nobody earns from them. What is asked of the page is in Probe, what is done with the windows of Google in Google: both in Adverts.kt.
    private val unseen = ArrayList<String>()
    private var over = 0L // until when the machine is lent
    private fun left() = (over - SystemClock.elapsedRealtime()) / 1000
    private fun since(t: Long) = (SystemClock.elapsedRealtime() - t) / 1000

    /** One thing to be seen. If it is not, what was there instead is written down, the game goes back to its first page and the next thing is tried all the same: the test fails at the end, and says everything together. If the page itself has gone away in the middle, that says nothing of the adverts: once it is back, the same thing is tried a second time. blocked: why there is no point in trying. */
    private fun see(g: Google, k: String, what: String, blocked: String? = null, f: () -> String) {
        val t = SystemClock.elapsedRealtime(); Log.i(TAG, "$k begins, $what; ${left()} s left"); var lost = false
        fun once() = runCatching { listen(); f() }.getOrElse { e ->
            lost = deaf(); val said = if (lost) "la pagina si è chiusa a metà" else runCatching { picture("$k-mai"); "l'app ha scritto ${g.wrote("$k begins").ifEmpty { g.wrote("a begins") }}; la pagina ha sentito ${heard().takeLast(8)}, ha detto ${told().takeLast(2)}; conti ${js(Probe.WHY)}" }.getOrElse { "$it" }
            tidy(g, lost); "${Probe.NO} ${if (e is AssertionError) e.message else "$e"}; $said"
        }
        var out = if (left() < 90) "${Probe.NO} non c'era più tempo" else if (blocked != null) "${Probe.NO} $blocked" else once()
        if (lost && left() > 500) { Log.i(TAG, "$k once more: $out"); lost = false; out = "${once()}; è il secondo tentativo: la prima volta la pagina si è chiusa a metà" }
        if (Probe.NO in out) unseen.add("$k. $what"); note("$k. $what", "${out.replace('|', '/').replace(Regex("\\s+"), " ")} (${since(t)} s)")
    }
    /** After something that did not go as it should: nothing of Google over the game, the game in front, and on its first page. */
    private fun tidy(g: Google, lost: Boolean = false) = runCatching {
        if (g.screen().isNotEmpty()) { if (g.leave(40) { g.screen().isEmpty() } == null) g.end(); within(20) { on { it.awake } } }
        if (!on { it.awake }) { shell("am start -n ${app.packageName}/oath.ring.MainActivity -a android.intent.action.MAIN -c android.intent.category.LAUNCHER"); within(30) { on { it.awake } } }
        if (!lost) { js(Probe.HOME); within(60) { js(Probe.PAGES) == true } }
    }
    private fun greeted(seconds: Int) { until("the page says hello", seconds) { on { it.router.open } }; until("the title", 180) { js("!!window.gong?.ready") == true }; js("${Probe.EARS};${Probe.TWO};0") }
    /** The system may take the page away while an advert lies over it, and the app opens it again from the save: then it has to be listened to again, and that is worth a line. */
    private fun listen() { if (js(Probe.DEAF) == false) return; note("la pagina", "si è chiusa, e l'app l'ha riaperta dal salvataggio"); greeted(600); js("gong.enter();0"); until("the first page", 180) { js("gong.mode") == "menu" } }

    /** The page that was listened to is not there any more: the system has taken it away, or it has fallen, and the app is opening it again. */
    private fun deaf() = !on { it.router.open } || js(Probe.DEAF) == true
    /** An answer that only the page that is listened to can give. Another one answers 0: whoever waits for something of the first must not wait any longer. */
    private fun mine(code: String): Any? { val s = js("window.__heard?$code:0"); if (s == 0) throw AssertionError("the page has gone away in the middle"); return s }
    private fun lines(name: String, from: Int): List<String> { val a = JSONArray(mine("JSON.stringify($name.slice($from))") as? String ?: "[]"); return List(a.length()) { a.getString(it) } }
    private fun heard(from: Int = 0) = lines("__heard", from)
    private fun told(from: Int = 0) = lines("__said", from)
    private fun ready(kind: String) = heard().lastOrNull { it.startsWith("state $kind ") } == "state $kind true"
    private fun purse() = JSONObject(js(Probe.PURSE) as? String ?: throw AssertionError("the page does not say what is in the purse"))
    private fun saved() = runCatching { JSONObject(career.readText()).optInt("gems") }.getOrDefault(-1)
    /** The room that the page leaves for the strip. It takes it back by itself, whatever the app does: what lies over it is in above(). */
    private fun strip() = (js("gong.host.banner.h") as? Number)?.toInt() ?: -1
    /** Where the strip of Google lies over the page, less the room under it for the bar of the phone. Empty: nowhere. */
    private fun above(): Rect = on { a -> val r = Rect(); (0 until a.root.childCount).map { a.root.getChildAt(it) }.firstOrNull { it !== a.page.view && it.isShown }?.let { if (it.getGlobalVisibleRect(r)) r.bottom -= it.paddingBottom else r.setEmpty() }; r }
    private fun drawn() = (js("gong.stage.r.info.render.frame") as? Number)?.toInt() ?: 0
    private fun consent() = JSONObject(js(Probe.CONSENT) as? String ?: throw AssertionError("the page does not say what was answered"))

    private fun spot(button: String) = mine("(${Probe.SPOT})('$button')") as? String ?: ""
    /** A finger on a button of the page, where it really is: when it has stopped moving, and nothing lies over it. On a phone that is so slow a touch can be lost: whoever plays would try again. felt: what shows that it was not. */
    private fun finger(button: String, what: String, seconds: Int = 60, felt: () -> Boolean = { spot(button).isEmpty() }) {
        for (i in 1..3) {
            var at = ""; var late = false; until("$what can be touched", seconds) { late = i > 1 && felt(); val was = at; at = spot(button); late || at.isNotEmpty() && at == was }
            if (late) return; tap(at); if (within(20, felt)) return; Log.i(TAG, "$what was touched at $at, and nothing has happened")
        }
        throw AssertionError("$what was touched three times, and nothing happens")
    }
    /** Down and up in one breath: on a phone that is so slow two moments apart could be taken for a finger that stays there. It is given to the game alone, and never where the strip lies over it: it cannot fall on an advert. */
    private fun tap(at: String) {
        val (x, y) = at.split(' ').map { it.toFloat() }; val ad = above(); assertTrue("a finger at $at would fall on the strip of Google", ad.isEmpty || on { y * it.root.height } < ad.top); val t = SystemClock.uptimeMillis()
        on { a -> for (act in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) { val e = MotionEvent.obtain(t - 60, if (act == MotionEvent.ACTION_DOWN) t - 60 else t, act, x * a.root.width, y * a.root.height, 0); e.source = InputDevice.SOURCE_TOUCHSCREEN; a.dispatchTouchEvent(e); e.recycle() } }
    }

    /** The page of the prizes with its video. The first one can take a while to come, and the page looks again only when somebody passes by. */
    private fun prizes(seconds: Int) {
        js(Probe.HOME); val t = SystemClock.elapsedRealtime()
        while (true) { finger(".purse[data-a=prizes]", "the purse"); if (within(20) { spot(Probe.VIDEO).isNotEmpty() }) return; if (since(t) > seconds) throw AssertionError("after ${since(t)} s no video is offered"); finger(".head [data-a]", "the way back") }
    }
    private var under = IntArray(0) // what was on the glass before the advert
    private fun glass(part: Rect? = null): IntArray { val b = inst.uiAutomation.takeScreenshot() ?: return IntArray(0); return (if (part == null) Look.points(b) else Look.points(b, part)).also { b.recycle() } }
    /** From a finger on the button to the screen of Google over the game. n: how much the page had heard before. */
    private fun opens(g: Google, kind: String, button: String, what: String, n: Int) {
        under = glass(); finger(button, what) { heard(n).any { it == "open $kind" || it.startsWith("no ") } || spot(button).isEmpty() }
        until("the advert is open ($kind)", 40) { "open $kind" in heard(n) }; if (!within(20) { g.screen().isNotEmpty() }) Log.i(TAG, "$kind: it has no screen of its own")
    }
    /** Its picture, as soon as something may be drawn, and once more when the words of Google can be read on it. That the game has heard of an advert does not mean that there was one to be seen: in front there has to be a screen of Google, or its words, with something drawn on it, and not the page of before. If not, the row says so, and all the rest is tried all the same. */
    private fun shown(g: Google, name: String): String {
        var at = ""; var word = ""; var plain = 100.0; var kept = 0; var bare = true; SystemClock.sleep(2500); picture(name)
        within(15) {
            at = at.ifEmpty { g.screen().substringAfterLast('.') }; val l = g.label(); if (l != null) word = l.first; val b = inst.uiAutomation.takeScreenshot() ?: return@within false; val p = Look.points(b); plain = Look.plain(p); kept = Look.kept(p, under)
            bare = plain >= Look.BARE && (l == null || Look.plain(Look.points(b, l.second)) >= Look.BARE); b.recycle(); word.isNotEmpty() && !bare && kept == 0 // the words can be known to the phone and not be drawn
        }
        SystemClock.sleep(700); if (g.screen().isNotEmpty()) picture(name); Log.i(TAG, "$name: $at, ${g.says().take(24)}; ${"%.1f".format(plain)}% of one colour, $kept stripes of 16 as before"); val read = if (word.isNotEmpty()) "sopra c'è scritto «$word»" else "la scritta «Test Ad» il programma non la legge"; val known = if (word.isEmpty()) read else "la scritta «$word» il telefono la conosce"
        return when {
            at.isEmpty() && word.isEmpty() -> "${Probe.NO} per il gioco l'annuncio si è aperto, ma davanti non c'era nessuna schermata di Google; $read"
            bare -> "${Probe.NO} l'annuncio si è aperto, ma la sua schermata era vuota, di un colore solo per il ${"%.1f".format(plain)}%; $known"
            kept > 0 -> "${Probe.NO} l'annuncio si è aperto, ma sullo schermo si vedeva ancora la pagina di prima; $known"
            word.isEmpty() -> "$read: guardare la fotografia"
            else -> read
        }
    }
    /** Until Google gives the prize: the videos are not all as long. How many seconds. */
    private fun watched(n: Int): Long { val t = SystemClock.elapsedRealtime(); until("Google says that the video has been watched", 240) { on { it.ads.earned } || "close reward" in heard(n) }; return since(t) }
    /** each: how long one way of closing it is given before the next one is tried, in ms. */
    private fun closes(g: Google, kind: String, name: String, n: Int, each: Long = 5_000): String {
        val how = g.leave(150, each, { picture("$name-chiudere-$it") }) { "close $kind" in heard(n) } ?: throw AssertionError("the advert does not close; on it: ${g.says().take(20)}")
        until("the game is in front again", 60) { on { it.awake } }; return how
    }
    /** The same end, for an advert that nobody can close yet. */
    private fun taken(g: Google, kind: String, n: Int): String {
        g.end(); until("the game hears that the advert is gone", 60) { "close $kind" in heard(n) }; until("the game is in front again", 60) { on { it.awake } }; return "la prova ne ha tolto la pagina, perché la prima volta il premio era arrivato prima che si potesse chiudere"
    }

    private fun ring() { fight(300); until("the bell", 90) { js("gong.bout.match.phase") == "fight" } }
    private fun won() { js("(${Probe.DOWN})('f');0"); until("the page of the result", 240) { js("gong.mode") == "result" } }
    private fun pages(what: String) { until(what, 120) { js(Probe.PAGES) == true } }
    /** A window of Google inside our own screen takes the keys away from it. Not a notice of the system: aside() sends that away. */
    private fun covered() = on { it.awake && !it.hasWindowFocus() } && front().let { "=null" !in it && "Not Responding" !in it }
    /** Until Google has answered about the consent. True: with its form, that now lies over the game. */
    private fun asked(what: String): Boolean { var n = 0; until(what, 150) { n = if (covered()) n + 1 else 0; n > 3 || js(Probe.ASKED) == true }; return n > 3 }
    /** The form of the consent, from when it can be seen to its yes. What was pressed on it. */
    private fun agreed(g: Google, name: String): String {
        within(40) { g.says().any { Google.CONSENT.containsMatchIn(it) } }; SystemClock.sleep(1000); picture(name); val l = g.says(); Log.i(TAG, "$name: ${l.take(30)}"); val t = SystemClock.elapsedRealtime(); var how: String? = null; var i = 0
        while (covered() && since(t) < 90) { g.press(Google.CONSENT, i++ % 2 == 1)?.let { how = it }; within(6) { !covered() } }
        if (covered()) throw AssertionError("the form stays there; pressed: $how; on it: ${l.take(20)}"); return "premuto «$how»"
    }

    /** A video once more, on a screen with twice the points for each side: on the other one the words of Google are eight points high. It is for whoever looks at the pictures, and comes when all the rest has been tried: if it does not succeed, nothing is red. */
    private fun large(g: Google) {
        if (left() < 600) return note("annuncio in grande", "non fotografato: non c'era più tempo"); val p = Pretended(::shell); phone = p
        val how = runCatching {
            listen(); js(Probe.HOME); g.home(); js("${Probe.AGAIN};0"); asked("Google has answered as at the beginning"); if (!consent().getBoolean("can")) { g.allow(); js("${Probe.AGAIN};0"); asked("the page asks again, as if Google had said yes") }
            prizes(60); val n = heard().size; p.screen(411, 914, 224); within(20) { js("devicePixelRatio>1") == true }; SystemClock.sleep(3000); opens(g, "reward", Probe.VIDEO, "«Guarda»", n); val label = shown(g, "h-annuncio-grande"); watched(n); closes(g, "reward", "h", n); if (Probe.NO in label) "non fotografato: ${label.substringAfter(Probe.NO).trim()}" else "fotografato, vedi h-annuncio-grande; $label"
        }.getOrElse { Log.i(TAG, "large", it); tidy(g); "non fotografato: ${it.message.orEmpty().take(300)}" }
        p.screen(); note("annuncio in grande", how.replace('|', '/').replace(Regex("\\s+"), " "))
    }

    @Test fun theAdverts() {
        assumeTrue("only where the adverts are looked for", expect == "ads"); watch(); val g = Google(inst, ::shell, ::aside); over = SystemClock.elapsedRealtime() + (InstrumentationRegistry.getArguments().getString("seconds")?.toLongOrNull() ?: 1800L) * 1000
        numbers.delete(); assertTrue("this phone was expected to be new enough", on { it.page.able() }); val t = SystemClock.elapsedRealtime(); greeted(900)
        note("telefono finto", "Android API ${Build.VERSION.SDK_INT}, ${g.about()}; la pagina saluta dopo ${since(t)} s"); picture("01-titolo"); var no: String? = "senza il consenso non si chiede nessun annuncio (vedi a)"

        see(g, "a", "consenso, come fuori dall'Europa") {
            js("gong.enter();0"); until("the first page", 180) { js("gong.mode") == "menu" }; if (consent().getString("age").isEmpty()) finger(".modal.prv [data-v$=adult]", "«Ho 18 anni o più»", 120); val form = asked("Google has answered about the consent"); if (form) { agreed(g, "a-modulo"); until("the page knows the answer", 90) { js(Probe.ASKED) == true } }
            if (!consent().getBoolean("can")) { SystemClock.sleep(8000); js("${Probe.AGAIN};0"); asked("Google has answered again") } // the line may have been missing for a moment
            SystemClock.sleep(1500); picture("a-consenso"); val c = consent(); val can = c.getBoolean("can"); val why = g.wrote("a begins"); if (!can) { g.allow(); js("${Probe.AGAIN};0"); asked("the page asks again, as if Google had said yes") }
            var tries = 1; while (!within(20) { js("!!gong.ads.net?.started") == true } && tries < 4) { tries++; js("gong.host.privacy.advertise();0") }; if (js("!!gong.ads.net?.started") != true) { no = "la libreria degli annunci non è partita (vedi a)"; throw AssertionError("the library of the adverts has not started after $tries tries") }
            no = null; val rest = if (tries > 1) "; la libreria degli annunci è partita alla prova numero $tries" else ""
            if (can) "annunci permessi (can: true), ${if (form) "dopo il modulo: per Google questa macchina è in Europa" else "nessun modulo"} (options: ${c.getString("options")})$rest"
            else "${if (why.any { Google.FORMLESS.containsMatchIn(it) }) "" else Probe.NO + " "}Google non dà il permesso e ha risposto $why. Per vedere lo stesso i suoi annunci di prova, da qui in poi la prova fa come se lo avesse dato$rest"
        }
        see(g, "b", "video del giorno, visto fino alla fine", no) {
            prizes(240); val was = purse(); val disk = saved(); val n = heard().size; val q = told().size; val due = was.getInt("gems") + was.getInt("prize"); picture("b1-prima"); opens(g, "reward", Probe.VIDEO, "«Guarda»", n); val label = shown(g, "b2-annuncio"); val long = watched(n); picture("b3-premio-dato"); val how = closes(g, "reward", "b", n)
            within(20) { told(q).isNotEmpty() }; picture("b4-preso"); until("the prize is in the purse", 60) { purse().getInt("gems") >= due }; SystemClock.sleep(4000); picture("b5-dopo"); val now = purse(); assertEquals("paid once, and no more", due, now.getInt("gems")); assertEquals("one video less for today", was.getInt("left") - 1, now.getInt("left")); until("the save has it", 30) { saved() == due }; assertEquals("it is said once: ${told(q)}", 1, told(q).count { it.startsWith("Preso") })
            "gemme ${was.getInt("gems")} → $due, nel salvataggio $disk → ${saved()}, video rimasti oggi ${was.getInt("left")} → ${now.getInt("left")}; la pagina ha detto «${told(q).joinToString()}» una volta sola; premio di Google dopo $long s, chiuso con: $how; $label"
        }
        // Google's test video cannot be closed before its end, and there comes the prize: for eight seconds it has no cross, and the way back does nothing. So the first time every way is tried, at once and again and again; the second time the test takes the page of the advert away, as the system does when it needs room. For the game it is the same: an advert that is over and has given nothing.
        see(g, "c", "video chiuso prima della fine", no) {
            var given = false
            for (i in 1..2) {
                prizes(if (unseen.isEmpty()) 240 else 60); val was = purse(); val n = heard().size; val q = told().size; opens(g, "reward", Probe.VIDEO, "«Guarda»", n); val how = if (i == 1) closes(g, "reward", "c1", n, 600) else { SystemClock.sleep(1500); picture("c2-aperto"); given = on { it.ads.earned }; taken(g, "reward", n) }; until("the page says how it ended", 60) { told(q).isNotEmpty() }; picture("c$i-dopo"); SystemClock.sleep(3000); val now = purse(); val words = told(q).joinToString(); if (words.startsWith("Preso")) { Log.i(TAG, "c: the prize was there before it could be closed"); continue }
                assertEquals("nothing is paid", was.toString(), now.toString()); assertEquals("nor written", was.getInt("gems"), saved()); assertTrue("it is said: $words", "non è arrivato alla fine" in words); return@see "gemme ${was.getInt("gems")} → ${now.getInt("gems")}, video rimasti oggi ${was.getInt("left")} → ${now.getInt("left")}; la pagina ha detto «$words»; chiuso con: $how"
            }
            "${Probe.NO} tutte e due le volte il premio è stato pagato: la prima l'annuncio non si era lasciato chiudere, la seconda la prova ne ha tolto la pagina appena aperta, e Google il premio ${if (given) "lo aveva già dato" else "non lo aveva ancora dato"}"
        }
        see(g, "d", "KO: «Rialzati con un video»", no) {
            js(Probe.HOME); within(60) { ready("reward") }; ring(); picture("d1-incontro"); within(60) { ready("reward") }; js("(${Probe.DOWN})('p');0")
            until("the page of the KO offers a video", 300) { if (js("gong.mode") == "result") throw AssertionError("counted out, and the fight is over without the page that asks him"); spot("[data-a=koVideo]").isNotEmpty() }; until("the page listens", 30) { js("gong.koReady()") == true }; picture("d2-ko"); val gems = purse().getInt("gems"); val n = heard().size
            opens(g, "reward", "[data-a=koVideo]", "«Rialzati con un video»", n); val label = shown(g, "d3-annuncio"); val long = watched(n); val how = closes(g, "reward", "d", n); until("he is on his feet", 90) { js(Probe.ROSE) == true }; val at = clock(); var rest = "è ripartito da solo"
            until("the fight goes on", 150) { if (js("gong.paused") == true) spot("[data-a=resume]").let { if (it.isNotEmpty()) { rest = "era in pausa: «Riprendi» e riparte"; tap(it) } }; clock() > at + 1 }; picture("d4-in-piedi"); assertEquals("no gems were spent", gems, purse().getInt("gems"))
            "in piedi con il ${js(Probe.LIFE)}% di vita, gemme $gems → ${purse().getInt("gems")}, l'incontro va avanti ($rest); premio di Google dopo $long s, chiuso con: $how; $label"
        }
        see(g, "e", "annuncio fra due pagine, dopo un incontro", no) {
            var after = ""; if (js(Probe.ROSE) == true) { won(); finger("[data-a=after]", "«Continua»"); pages("the pages after a fight with a video"); assertFalse("whoever has just watched a video to get up sees no other advert", "open inter" in heard()); after = "dopo l'incontro della rialzata nessun annuncio, come deve; " }
            js(Probe.HOME); ring(); won(); picture("e1-risultato"); until("an advert is due", 120) { js("gong.ads.due") == true }; val n = heard().size; opens(g, "inter", "[data-a=after]", "«Continua»", n); val label = shown(g, "e2-annuncio"); val how = closes(g, "inter", "e", n)
            pages("the pages after the advert"); SystemClock.sleep(2500); picture("e3-dopo"); val f = drawn(); until("the game goes on", 60) { drawn() > f + 2 }; "${after}al ritorno dal secondo incontro si apre, si chiude con: $how, e il gioco va avanti alla pagina «${js("gong.host.page")}»; $label (contatore degli incontri messo a 2 dalla prova: i primi due non hanno annunci)"
        }
        see(g, "f", "striscia sotto una pagina ferma", no) {
            js(Probe.HOME); finger("[data-a=rank]", "«Classifiche»"); until("the strip has come", 150) { strip() > 0 && !above().isEmpty }; SystemClock.sleep(3000); val ad = above(); val h = (ad.height() / on { it.resources.displayMetrics.density }).roundToInt(); val bare = Look.plain(glass(ad)) >= Look.BARE; picture("f1-striscia")
            ring(); SystemClock.sleep(1000); picture("f2-incontro"); assertEquals("no strip in a fight, for the page", 0, strip()); assertTrue("the strip lies over the fight: ${above()}", above().isEmpty); "${if (bare) "${Probe.NO} la striscia ha il suo posto, ma è vuota, tutta di un colore; " else ""}sotto «Classifiche» è alta $h punti, in un incontro non c'è"
        }
        see(g, "g", "modulo del consenso europeo") {
            js(Probe.HOME); g.europe(); js("${Probe.AGAIN};0"); if (!asked("Google has answered as to a phone in Europe")) { picture("g1-senza-modulo"); return@see "il modulo non si è aperto; Google ha risposto ${g.wrote("g begins")}; la pagina: ${consent()}" }
            val yes = agreed(g, "g1-modulo"); until("the page knows the answer", 90) { js(Probe.ASKED) == true }; SystemClock.sleep(1500); picture("g2-dopo"); val c = consent(); assertTrue("after a yes the adverts are allowed: $c", c.getBoolean("can")); assertEquals("in Europe there is a way back to the choices: $c", "required", c.getString("options"))
            js(Probe.HOME); finger("[data-a=options]", "«Impostazioni»"); finger("[data-a=privacy]", "«Privacy e dati»"); finger("[data-a=prv][data-v=ads]", "«Scelte sulla pubblicità»") { covered() }; val again = agreed(g, "g3-scelte"); "il modulo di Google si apre, $yes, annunci permessi; da «Scelte sulla pubblicità» si riapre, $again"
        }
        if (no == null) large(g); runCatching { g.home() }; assertTrue("not seen: ${unseen.joinToString("; ")}", unseen.isEmpty())
    }

    private companion object {
        /** How far the page has come, when it does not go on. */
        const val STATE = "JSON.stringify({size:innerWidth+' × '+innerHeight+' at '+devicePixelRatio,seconds:Math.round(performance.now()/1000),state:document.readyState,files:performance.getEntriesByType('resource').length,mode:window.gong?.mode,frames:window.gong?.stage?.r.info.render.frame,line:document.getElementById('bootline')?.textContent,bar:document.getElementById('bootbar')?.style.transform})"
        const val SIZE = "innerWidth+' × '+innerHeight"
        /** The words and the buttons that lie under a piece of the screen that is not there. */
        const val UNDER = "(cuts)=>[...document.querySelectorAll('button,a,b,i,p,span,h1,h2,h3')].filter((e)=>{const q=e.getBoundingClientRect();return !e.childElementCount&&e.textContent.trim()&&q.width>0&&q.height>0&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&cuts.some(([l,t,r,b])=>q.left<r-1&&q.right>l+1&&q.top<b-1&&q.bottom>t+1)}).map((e)=>e.textContent.trim().slice(0,24)).slice(0,6).join(', ')"
        const val ANSWER = "(()=>{const q=document.querySelector('.modal.prv');if(!q)return true;q.querySelector('[data-v=\"say:child\"]')?.click();return false})()"
    }
}
