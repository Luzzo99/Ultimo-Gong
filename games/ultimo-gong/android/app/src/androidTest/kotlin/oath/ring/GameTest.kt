package oath.ring

import android.content.pm.ActivityInfo
import android.graphics.Bitmap
import android.os.ParcelFileDescriptor
import android.os.Process
import android.os.SystemClock
import android.util.Log
import android.view.InputDevice
import android.view.MotionEvent
import android.view.accessibility.AccessibilityNodeInfo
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
        val said = CountDownLatch(1); var out: String? = null; if (!on { a -> a.page.view?.evaluateJavascript(code) { out = it; said.countDown() } != null }) return null
        return if (said.await(60, TimeUnit.SECONDS)) out?.let { JSONTokener(it).nextValue() }.takeIf { it != JSONObject.NULL } else null
    }
    private fun until(what: String, seconds: Int, f: () -> Boolean) {
        val from = SystemClock.elapsedRealtime(); var said = from; var looked = from
        while (!f()) {
            val now = SystemClock.elapsedRealtime()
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

    private fun hello(name: String) { val t = SystemClock.elapsedRealtime(); until("the page says hello", 420) { on { it.router.open } }; Log.i(TAG, "$name: hello after ${(SystemClock.elapsedRealtime() - t) / 1000} s"); until("the title", 120) { js("!!window.gong?.ready") == true }; SystemClock.sleep(1500); picture(name) }

    private fun fight(seconds: Int) { js("gong.fight('metronomo');0"); until("the fight begins", seconds) { if (js("gong.mode") == "intro") swipe(0.5f, 0.5f, 0.5f, 0.5f); js("gong.mode") == "fight" } }
    /** The page asks the age, once: «under 14» keeps consent and ads away from this test, which has to go the same way without a network. */
    private fun menu() { js("gong.enter();0"); until("the first page", 120) { js("gong.mode") == "menu" }; SystemClock.sleep(3000); until("every question is answered", 240) { js(ANSWER) == true } }
    private fun turned(lying: Boolean) { on { it.requestedOrientation = if (lying) ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_PORTRAIT }; until(if (lying) "lying down" else "standing up", 60) { js("innerWidth>innerHeight") == lying } }

    // ---- what ends in the table of the run ---------------------------------------------------------------
    private fun note(what: String, much: String) { Log.i(TAG, "$what: $much"); numbers.appendText("$what | $much\n") }
    /** What the app and the process that holds its page weigh in the memory (PSS). */
    private fun memory(at: String) {
        fun mb(pid: String): Int { repeat(3) { Regex("TOTAL PSS:\\s+(\\d+)").find(shell("dumpsys meminfo $pid"))?.let { return it.groupValues[1].toInt() / 1024 }; SystemClock.sleep(1000) }; return 0 }
        val page = shell("ps -A -o PID,NAME").lines().filter { "sandboxed_process" in it }.map { it.trim().substringBefore(' ') }; note("memoria $at", "app ${mb("${Process.myPid()}")} MB, pagina ${page.sumOf(::mb)} MB")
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
    private fun fills(name: String, what: String, w: Int, h: Int, and: String = "") { until("the page is as large as the screen, $w by $h", 90) { (js("Math.abs(innerWidth-$w)+Math.abs(innerHeight-$h)") as? Int ?: 99) < 6 }; SystemClock.sleep(2500); picture(name); note(what, "la pagina riempie lo schermo, ${js(SIZE)} punti$and") }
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
        val able = on { it.page.able() }; if (expect == "game") assertTrue("this phone was expected to be new enough: ${js("navigator.userAgent")}", able) else assumeTrue(able)
        numbers.delete(); hello("01-titolo"); memory("sul titolo"); val p = Pretended(::shell); phone = p; assertEquals("the page is told how hot the phone is", true, js("__oathHost.caps.includes('heat')")); assertEquals(Rules.heat(p.hot), js("__oathHost.heat.k")); assertEquals(p.saves, js("__oathHost.heat.low"))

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
        until("the keys go to the game", 90) { app.packageName in front() }; shell("input keyevent 4"); until("the pause", 60) { js("gong.paused===true||!!document.querySelector('.modal')") == true }; assertFalse(on { it.isFinishing }); assertTrue(on { it.lifecycle.currentState }.isAtLeast(Lifecycle.State.STARTED)); picture("06-pausa"); memory("dopo dieci secondi d'incontro")

        // Turned over: the same page goes on.
        js("window.__mark=7;0"); turned(true); SystemClock.sleep(2000); assertEquals("it did not start again", 7, js("window.__mark")); picture("07-sdraiato")
        turned(false); assertEquals(7, js("window.__mark"))

        // Saved, and then the system takes the page away: it comes back by itself, with that very save, and finds the phone as it is now.
        p.hot = 1
        js("oathNative.postMessage(JSON.stringify({v:1,id:0,op:'app.save',a:{data:JSON.stringify({...JSON.parse(__oathHost.save),n:5000,name:'Dopo'})}}));0"); until("the save is on the disk", 30) { career.readText().contains("\"Dopo\"") }
        val old = view(); assertNotNull(old); assertTrue(WebViewFeature.isFeatureSupported(WebViewFeature.GET_WEB_VIEW_RENDERER) && WebViewFeature.isFeatureSupported(WebViewFeature.WEB_VIEW_RENDERER_TERMINATE)); on { WebViewCompat.getWebViewRenderProcess(old!!)!!.terminate() }
        until("another page", 60) { view().let { it != null && it !== old } }; hello("08-dopo-la-caduta"); assertEquals(null, js("window.__mark")); assertEquals("Dopo", js("JSON.parse(__oathHost.save).name")); assertEquals("Dopo", js("gong.career.s.name")); assertFalse(on { it.isFinishing }); assertEquals("a little warmer than before", Rules.heat(p.hot), js("__oathHost.heat.k"))

        // The same page on other phones. It must never start again: here that costs minutes, and a player would lose his fight.
        js("window.__mark=9;0"); heat(p); menu(); val was = js(SIZE); size(p, "09-telefono-piccolo", "telefono piccolo", 320, 568, 160); size(p, "10-tablet", "tablet", 800, 1280, 80); dense(p, "10b-schermo-ingrandito", 640, 1024, 100, false); dense(p, "10c-dalle-impostazioni", 800, 1280, 80, true); p.screen(); until("the screen of before", 60) { js(SIZE) == was }
        if (p.notch() && within(30) { on(p::kept) != null }) { edges(p, "11-tacca-menu", "nel menu"); fight(240); edges(p, "12-tacca-incontro", "nell'incontro"); turned(true); edges(p, "13-tacca-sdraiato", "nell'incontro, girato") } else note("tacca", "non provata: questo sistema simulato non la mostra")
        assertEquals("it did not start again", 9, js("window.__mark")); memory("alla fine")
    }

    /** Seconds of the fight gone by: the clock of the round runs backwards. */
    private fun clock(): Double = (js("(()=>{const m=window.gong?.bout?.match;return m?m.round*m.roundTime-m.time:0})()") as? Number)?.toDouble() ?: 0.0
    private fun statusOf(path: String): Any? { js("window.__st=0;fetch('/$path').then(r=>{__st=r.status},()=>{__st=-1});0"); until("an answer for $path", 20) { js("window.__st") != 0 }; return js("window.__st") }

    private companion object {
        /** How far the page has come, when it does not go on. */
        const val STATE = "JSON.stringify({size:innerWidth+' × '+innerHeight+' at '+devicePixelRatio,seconds:Math.round(performance.now()/1000),state:document.readyState,files:performance.getEntriesByType('resource').length,mode:window.gong?.mode,frames:window.gong?.stage?.r.info.render.frame,line:document.getElementById('bootline')?.textContent,bar:document.getElementById('bootbar')?.style.transform})"
        const val SIZE = "innerWidth+' × '+innerHeight"
        /** The words and the buttons that lie under a piece of the screen that is not there. */
        const val UNDER = "(cuts)=>[...document.querySelectorAll('button,a,b,i,p,span,h1,h2,h3')].filter((e)=>{const q=e.getBoundingClientRect();return !e.childElementCount&&e.textContent.trim()&&q.width>0&&q.height>0&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&cuts.some(([l,t,r,b])=>q.left<r-1&&q.right>l+1&&q.top<b-1&&q.bottom>t+1)}).map((e)=>e.textContent.trim().slice(0,24)).slice(0,6).join(', ')"
        const val ANSWER = "(()=>{const q=document.querySelector('.modal.prv');if(!q)return true;q.querySelector('[data-v=\"say:child\"]')?.click();return false})()"
    }
}
