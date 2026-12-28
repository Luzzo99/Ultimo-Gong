package oath.ring

import android.content.pm.ActivityInfo
import android.graphics.Bitmap
import android.os.ParcelFileDescriptor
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
 * The app on a phone, from its first picture to a page that has been killed. An emulator draws by itself, a few frames a second: every wait is long, and nothing here measures how fast the game is.
 * -e expect game | notice: what this phone has to show. Without it the test that does not concern this phone is left out.
 */
@RunWith(AndroidJUnit4::class)
class GameTest {
    private val inst = InstrumentationRegistry.getInstrumentation()
    private val app = inst.targetContext
    private val expect = InstrumentationRegistry.getArguments().getString("expect").orEmpty()
    private val pictures = File(app.filesDir, "pictures").apply { mkdirs() }
    private val career = File(app.filesDir, SaveStore.NAME)
    private lateinit var scenario: ActivityScenario<MainActivity>
    private lateinit var screen: MainActivity

    /** Somebody who has already had a few fights: the game does not begin with the lesson. With the light picture: here it is drawn by the processor. */
    private val save = """{"v":2,"name":"Prova","id":"p_nino","lesson":true,"swipe":true,"flow":true,"born":5,"n":9,"fights":8,"advice":0,"sessions":6,"beaten":["bullone","metronomo"],"won":[],"at":"italia","set":{"quality":1}}"""

    @Before fun begin() { career.writeText(save); shell("settings put secure immersive_mode_confirmations confirmed"); scenario = ActivityScenario.launch(MainActivity::class.java); scenario.onActivity { screen = it } }
    @After fun end() { try { picture("99-fine") } finally { scenario.close() } }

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
            if (now - from > seconds * 1000L) { picture("98-mai"); throw AssertionError("after $seconds s, still not: $what; the page: ${js(STATE)}; in front: ${front()}") }
            if (now - said > 20_000) { said = now; Log.i(TAG, "${(now - from) / 1000} s, not yet: $what; ${js(STATE)}; in front: ${front()}") }
            SystemClock.sleep(400)
        }
    }
    private fun picture(name: String) { val b = inst.uiAutomation.takeScreenshot() ?: return; File(pictures, "$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }; b.recycle() }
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

    // ---- the two tests ---------------------------------------------------------------------------------
    @Test fun anOldPhoneIsToldWhatToDo() {
        val able = on { it.page.able() }; if (expect == "notice") assertFalse("this phone was expected to be too old", able) else assumeTrue(!able)
        assertTrue(on { it.noticed }); assertEquals(null, view()); picture("01-avviso"); on { it.begin() }; assertTrue("again, and it says so again", on { it.noticed }); assertFalse(on { it.isFinishing })
    }

    @Test fun theWholeWay() {
        val able = on { it.page.able() }; if (expect == "game") assertTrue("this phone was expected to be new enough: ${js("navigator.userAgent")}", able) else assumeTrue(able)
        hello("01-titolo")

        // What the page has found, and with what it draws.
        assertEquals("android", js("__oathHost.platform")); assertEquals(1, js("__oathHost.v")); assertEquals(false, js("__oathHost.defaults.blood")); assertEquals("Prova", js("JSON.parse(__oathHost.save).name")); assertEquals(app.packageName, js("__oathHost.app.bundle")); assertEquals("no blood until it is asked for", false, js("gong.career.s.set.blood"))
        assertTrue("WebGL 2", (js("(()=>{const g=document.createElement('canvas').getContext('webgl2');return g?g.getParameter(g.VERSION):''})()") as String).startsWith("WebGL 2.0"))
        assertEquals("nothing of the page comes from the network", 0, js("performance.getEntriesByType('resource').filter(e=>/^https?:/.test(e.name)&&!e.name.startsWith(location.origin)&&!/fetch|xmlhttp/.test(e.initiatorType)).length"))
        assertEquals("the service worker stays out of the app", 404, statusOf("sw.js")); assertEquals(404, statusOf("nothing.js")); assertEquals(200, statusOf("src/main.js"))

        // Ten seconds of a fight, with a finger on the right half of the glass.
        // The page asks the age, once: «under 14» keeps consent and ads away from this test, which has to go the same way without a network.
        js("gong.enter();0"); until("the first page", 120) { js("gong.mode") == "menu" }; SystemClock.sleep(3000); until("every question is answered", 240) { js(ANSWER) == true }; picture("02-menu"); js("gong.fight('metronomo');0")
        until("the fight begins", 420) { if (js("gong.mode") == "intro") swipe(0.5f, 0.5f, 0.5f, 0.5f); js("gong.mode") == "fight" }; picture("03-incontro")
        val from = clock(); val end = SystemClock.elapsedRealtime() + 10_000; var n = 0
        while (SystemClock.elapsedRealtime() < end) { val side = if (n++ % 2 == 0) 0.12f else -0.12f; swipe(0.75f, 0.6f, 0.75f + side, 0.45f); SystemClock.sleep(250); if (n == 8) picture("04-pugni") }
        until("the time of the fight goes on", 60) { clock() > from + 1 }; picture("05-dopo-dieci-secondi")

        // The back button is of the page, which stops the fight and does not close the app.
        until("the page wants the back button", 20) { on { it.backIsOfThePage } }; 
        until("the keys go to the game", 90) { app.packageName in front() }; shell("input keyevent 4"); until("the pause", 60) { js("gong.paused===true||!!document.querySelector('.modal')") == true }; assertFalse(on { it.isFinishing }); assertTrue(on { it.lifecycle.currentState }.isAtLeast(Lifecycle.State.STARTED)); picture("06-pausa")

        // Turned over: the same page goes on.
        js("window.__mark=7;0"); on { it.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE }; until("lying down", 60) { js("innerWidth>innerHeight") == true }; SystemClock.sleep(2000); assertEquals("it did not start again", 7, js("window.__mark")); picture("07-sdraiato")
        on { it.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT }; until("standing up", 60) { js("innerHeight>innerWidth") == true }; assertEquals(7, js("window.__mark"))

        // Saved, and then the system takes the page away: it comes back by itself, with that very save.
        js("oathNative.postMessage(JSON.stringify({v:1,id:0,op:'app.save',a:{data:JSON.stringify({...JSON.parse(__oathHost.save),n:5000,name:'Dopo'})}}));0"); until("the save is on the disk", 30) { career.readText().contains("\"Dopo\"") }
        val old = view(); assertNotNull(old); assertTrue(WebViewFeature.isFeatureSupported(WebViewFeature.GET_WEB_VIEW_RENDERER) && WebViewFeature.isFeatureSupported(WebViewFeature.WEB_VIEW_RENDERER_TERMINATE)); on { WebViewCompat.getWebViewRenderProcess(old!!)!!.terminate() }
        until("another page", 60) { view().let { it != null && it !== old } }; hello("08-dopo-la-caduta"); assertEquals(null, js("window.__mark")); assertEquals("Dopo", js("JSON.parse(__oathHost.save).name")); assertEquals("Dopo", js("gong.career.s.name")); assertFalse(on { it.isFinishing })
    }

    /** Seconds of the fight gone by: the clock of the round runs backwards. */
    private fun clock(): Double = (js("(()=>{const m=window.gong?.bout?.match;return m?m.round*m.roundTime-m.time:0})()") as? Number)?.toDouble() ?: 0.0
    private fun statusOf(path: String): Any? { js("window.__st=0;fetch('/$path').then(r=>{__st=r.status},()=>{__st=-1});0"); until("an answer for $path", 20) { js("window.__st") != 0 }; return js("window.__st") }

    private companion object {
        /** How far the page has come, when it does not go on. */
        const val STATE = "JSON.stringify({seconds:Math.round(performance.now()/1000),state:document.readyState,files:performance.getEntriesByType('resource').length,mode:window.gong?.mode,frames:window.gong?.stage?.r.info.render.frame,line:document.getElementById('bootline')?.textContent,bar:document.getElementById('bootbar')?.style.transform})"
        const val ANSWER = "(()=>{const q=document.querySelector('.modal.prv');if(!q)return true;q.querySelector('[data-v=\"say:child\"]')?.click();return false})()"
    }
}
