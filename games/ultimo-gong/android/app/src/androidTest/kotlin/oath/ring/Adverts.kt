package oath.ring

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Instrumentation
import android.graphics.Bitmap
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import android.view.accessibility.AccessibilityNodeInfo
import androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry
import androidx.test.runner.lifecycle.Stage
import com.google.android.ump.ConsentDebugSettings
import com.google.android.ump.UserMessagingPlatform
import java.security.MessageDigest
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread
import kotlin.math.abs

/** What the test of the adverts asks of the page. The same lines, read from here, are tried in a browser against tests/host.mjs; the names of the buttons are looked for in the page by tests/android.test.mjs. */
internal object Probe {
    /** From here on the page keeps what the app tells it about the adverts, every no, and every line that it shows for a moment. It is heard from who says it, and not from the place where it is written: the browser does not touch a text that is written again as it was, and two prizes of the same size are the same line twice. */
    const val EARS = "(()=>{if(window.__heard)return;const f=oathNative.onmessage,G=window.gong,say=G.toast;window.__heard=[];window.__said=[];oathNative.onmessage=(e)=>{try{const m=JSON.parse(e.data),d=m.d||{};if((m.ev||'').startsWith('ads.'))__heard.push([m.ev.slice(4),d.kind,d.ready,d.h].filter((x)=>x!==undefined).join(' '));else if(m.ok===false)__heard.push('no '+m.e.code+(m.e.msg?', '+m.e.msg:''))}catch{}f.call(oathNative,e)};G.toast=function(x){if(x)__said.push(String(x));return say.call(this,x)}})()"
    /** This page is not listened to: it is another one, that has taken the place of the one that was. */
    const val DEAF = "!window.__heard"
    /** Where a finger finds a button: the middle of it, from 0 to 1, if it can be seen and nothing lies over it. */
    const val SPOT = "(s)=>{const l=[...document.querySelectorAll('#ui .layer:not(.gone) '+s)].filter((e)=>e.getClientRects().length&&!e.disabled),e=l[l.length-1];if(!e)return null;let r=e.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight){e.scrollIntoView({block:'center'});r=e.getBoundingClientRect()}const x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return t&&e.contains(t)?(x/innerWidth).toFixed(4)+' '+(y/innerHeight).toFixed(4):null}"
    /** The gems, the videos of today, what one of them pays and how many are left. */
    const val PURSE = "JSON.stringify((()=>{const c=gong.career,v=c.claims({video:true}).find((x)=>x.id==='video')||{};return{gems:c.s.gems,clips:c.s.eco.clips,prize:v.gems||0,left:v.left||0}})())"
    /** Somebody who has already had two fights on this phone: the game shows no advert after the first two. */
    const val TWO = "(()=>{gong.ads.s.n=2;gong.ads.keep()})()"
    const val ASKED = "gong.host.privacy.done&&!gong.host.privacy.busy"
    const val CONSENT = "JSON.stringify(gong.host.privacy.s)"
    /** The consent is asked again, as when the game is opened. */
    const val AGAIN = "(()=>{const p=gong.host.privacy;p.asked=p.done=false;gong.hub()})()"
    /** To the first page from wherever it is, without anything being decided about a fight. */
    const val HOME = "(()=>{const g=gong;g.paused=false;if(g.bout)g.toPages();else if(g.mode==='menu')g.hub()})()"
    /** Somebody goes down: 'p' the player, who has the whole count to get up, 'f' the other one, for the third time in the round. */
    const val DOWN = "(d)=>{const m=gong.bout.match,x=m[d];if(d==='f')x.downsRound=2;m.knockdown(x,{type:'hook',side:'L',power:1},false)}"
    const val ROSE = "gong.mode==='fight'&&gong.bout.match.p.rose===true"
    const val LIFE = "Math.round(100*gong.bout.match.p.hp/gong.bout.match.p.max)"
    const val PAGES = "gong.mode==='menu'&&!gong.ads.hushed"
    const val WHY = "JSON.stringify({count:gong.ads.s,ready:gong.ads.net?.has(),started:gong.ads.net?.started})"
    const val VIDEO = "[data-a=watch][data-v=video]"
    const val NO = "NON VISTO:"
}

/** Whoever waits for something that never comes back does it in silence: the app, that no longer answers, or the test, in a question to the system. This writes where they stand, once for each time. The times when the test only rests between one look and the next do not count: it speaks by itself then. */
internal fun watch(test: Thread = Thread.currentThread()) = thread(isDaemon = true, name = "watch") {
    fun at(t: Thread, n: Int) = t.stackTrace.take(n).joinToString(" < ") { "${it.className.substringAfterLast('.')}.${it.methodName}:${it.lineNumber}" }
    val ui = Looper.getMainLooper(); val door = Handler(ui); val rest = Regex("^[^ ]*\\.(sleep|park|wait)"); var was = ""; var same = 0
    while (true) {
        val back = CountDownLatch(1); door.post { back.countDown() }
        if (!back.await(60, TimeUnit.SECONDS)) { Log.w(TAG, "the test waits for the app in ${at(test, 9)}"); Log.w(TAG, "the app has not answered for a minute, it is in ${at(ui.thread, 10)}"); back.await() }
        SystemClock.sleep(20_000); val now = at(test, 9); same = if (now == was && !rest.containsMatchIn(now)) same + 1 else 0; was = now; if (same == 6) Log.w(TAG, "for two minutes the test has been in $now")
    }
}

/** What a picture shows, for who cannot see it: whether anything is drawn there, and whether it is still what was there before. */
internal object Look {
    /** Its points, or those of a part of it. */
    fun points(b: Bitmap, part: Rect = Rect(0, 0, b.width, b.height)): IntArray {
        val x = part.left.coerceIn(0, b.width); val y = part.top.coerceIn(0, b.height); val w = part.right.coerceIn(x, b.width) - x; val h = part.bottom.coerceIn(y, b.height) - y
        return IntArray(w * h).also { if (it.isNotEmpty()) b.getPixels(it, 0, w, x, y, w, h) }
    }
    /** How much of it is of one colour, in hundredths. Colours that nobody can tell apart are the same one. */
    fun plain(p: IntArray): Double { if (p.isEmpty()) return 100.0; val n = IntArray(4096); for (c in p) n[(c shr 12 and 0xf00) or (c shr 8 and 0xf0) or (c shr 4 and 0xf)]++; return n.max() * 100.0 / p.size }
    private fun near(a: Int, b: Int) = abs((a shr 16 and 255) - (b shr 16 and 255)) <= 8 && abs((a shr 8 and 255) - (b shr 8 and 255)) <= 8 && abs((a and 255) - (b and 255)) <= 8
    /** In how many of sixteen stripes across it more than a quarter is drawn, and three quarters are as they were. An advert has none, whatever its colour; the page of before has some, also when the boxers on it go on moving and only its words are still. */
    fun kept(p: IntArray, was: IntArray): Int { val n = p.size / 16; return if (n == 0 || p.size != was.size) 0 else (0 until 16).count { k -> plain(p.copyOfRange(k * n, k * n + n)) < 75 && (k * n until k * n + n).count { near(p[it], was[it]) } >= n * 0.75 } }
    /** From here on a screen is empty: on a black one the clock of the phone and the cross that closes leave 99.8 of one colour, on a white one ten words and a button 98. */
    const val BARE = 99.5
}

/** What Google puts over the game: an advert, that has a screen of its own, or the form of the consent, that is a window over ours. Nothing here ever touches an advert: only the way back of the phone, and the buttons that say of themselves that they close. */
internal class Google(private val inst: Instrumentation, private val shell: (String) -> String, private val aside: () -> Unit) {
    private fun <T> main(f: () -> T): T { var r: Result<T>? = null; inst.runOnMainSync { r = runCatching(f) }; return r!!.getOrThrow() }
    private fun others(): List<Activity> = ActivityLifecycleMonitorRegistry.getInstance().getActivitiesInStage(Stage.RESUMED).filter { it !is MainActivity && !it.javaClass.name.startsWith("androidx.test") }
    /** The screen of Google in front of the game, by the name of its class: the library is inside the app. Nothing: there is none. */
    fun screen(): String = main { others().firstOrNull()?.javaClass?.name.orEmpty() }
    /** The last way, that nobody has on a phone: its page is taken away, as the system does when it needs room. */
    fun end() = main { others().forEach { it.finish() } }

    // ---- what is written on it ---------------------------------------------------------------------------
    private fun nodes(): List<AccessibilityNodeInfo> {
        val all = ArrayList<AccessibilityNodeInfo>(); inst.uiAutomation.rootInActiveWindow?.let { all.add(it) }; var i = 0; val end = SystemClock.elapsedRealtime() + 20_000 // every step of it is a question to the app, that can be slow
        while (i < all.size && all.size < 1500 && SystemClock.elapsedRealtime() < end) { val n = all[i++]; for (k in 0 until n.childCount) n.getChild(k)?.let { all.add(it) } }
        return all
    }
    private fun words(n: AccessibilityNodeInfo): List<String> = listOfNotNull(n.text?.toString(), n.contentDescription?.toString(), n.viewIdResourceName?.substringAfterLast('/')).map { it.trim() }.filter { it.isNotEmpty() }
    fun says(): List<String> = nodes().flatMap { words(it) }.distinct().map { it.take(80) }
    /** The words that say that it is a test advert, and where they are on the glass. */
    fun label(): Pair<String, Rect>? = nodes().firstNotNullOfOrNull { n -> words(n).firstOrNull { LABEL.containsMatchIn(it) }?.let { w -> w.take(80) to Rect().also { n.getBoundsInScreen(it) } } }

    // ---- to close it -------------------------------------------------------------------------------------
    /** Presses what is called so: with the order that is given by who does not see the screen, or with a finger on the middle of it. Only something small, with a short name: a whole advert can be a button too. What it was called; null: there is nothing of the sort. */
    fun press(name: Regex, finger: Boolean = false): String? {
        val all = nodes(); val whole = Rect(); all.firstOrNull()?.getBoundsInScreen(whole); val r = Rect()
        fun called(w: String) = w.length < 40 && name.containsMatchIn(w) // the name of a button, not a sentence of the advert
        fun small(n: AccessibilityNodeInfo): Boolean { n.getBoundsInScreen(r); return !r.isEmpty && r.width().toLong() * r.height() * 5 < whole.width().toLong() * whole.height() }
        for (n in all.filter { it.isVisibleToUser && words(it).any(::called) }.sortedByDescending { it.isClickable }) {
            val b = generateSequence(n) { it.parent }.take(4).firstOrNull { it.isClickable && small(it) } ?: continue; val said = words(n).first(::called)
            if (finger) { b.getBoundsInScreen(r); shell("input tap ${r.centerX()} ${r.centerY()}"); return said }
            if (b.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return said
        }
        return null
    }
    /** Closes the advert as a person would: the way back of the phone, then the button that says so, then a finger on that button, and from the beginning. closed: the game has heard that it is over; each: ms for one way before the next; look: after a try that was not enough. The ways that were tried, or null if it is still there. */
    fun leave(seconds: Int, each: Long = 5_000, look: (Int) -> Unit = {}, closed: () -> Boolean): String? {
        val end = SystemClock.elapsedRealtime() + seconds * 1000L; val ways = ArrayList<String>(); var i = 0; var bare = 0
        while (!closed()) {
            if (SystemClock.elapsedRealtime() > end) return null; aside(); val turn = i++ % 3; var way: String? = null
            // Without a screen of its own nothing is pressed: it is just closing, and the way back would be taken by the game. Unless it stays so: then it lies inside our own screen.
            if (screen().isNotEmpty() || ++bare > 9) { way = if (turn == 0) { shell("input keyevent 4"); "tasto indietro" } else press(CLOSE, turn == 2)?.let { "«$it»${if (turn == 2) " col dito" else ""}" }; Log.i(TAG, "to close it: ${way ?: "no button says so"}"); way?.let { ways.add(it) } }
            val t = SystemClock.elapsedRealtime() + if (way == null) 700 else each; while (!closed() && SystemClock.elapsedRealtime() < t) SystemClock.sleep(250); if (way != null && !closed()) look(i)
        }
        return ways.joinToString(", ").ifEmpty { "si è chiuso da solo" }
    }

    // ---- the consent -------------------------------------------------------------------------------------
    /** From now on Google takes this phone for one in Europe, where nobody has answered yet. An emulator is a phone for tests already; its two names are given all the same, as Google wants them: an MD5 in capitals. */
    @SuppressLint("HardwareIds")
    fun europe() = main {
        val app = inst.targetContext; val b = ConsentDebugSettings.Builder(app).setDebugGeography(ConsentDebugSettings.DebugGeography.DEBUG_GEOGRAPHY_EEA)
        for (w in listOfNotNull("emulator", Settings.Secure.getString(app.contentResolver, Settings.Secure.ANDROID_ID))) b.addTestDeviceHashedId(MessageDigest.getInstance("MD5").digest(w.toByteArray()).joinToString("") { "%02X".format(it) })
        Consent.asIfAllowed = false; Consent.asIfInEurope = b.build(); UserMessagingPlatform.getConsentInformation(app).reset()
    }
    /** From now on the app does as if Google had said yes. Only for its test adverts, and only if it has nothing to say about its own test id. */
    fun allow() = main { Consent.asIfAllowed = true }
    fun home() = main { Consent.asIfAllowed = false; Consent.asIfInEurope = null; UserMessagingPlatform.getConsentInformation(inst.targetContext).reset() }

    /** What the app and the library of the consent have written about adverts since a line of the log: in Google's own words, because whoever reads has nothing else. */
    fun wrote(since: String): List<String> {
        val l = shell("logcat -d -v brief -s Oath:V UserMessagingPlatform:V").lines()
        return l.drop(l.indexOfLast { since in it } + 1).filter { "UserMessagingPlatform" in it || ABOUT.containsMatchIn(it.substringAfter("): ")) }.map { it.substringAfter("): ").trim().take(300) }.distinct().takeLast(6)
    }
    /** The services of Google on this phone, and whether it has a line. */
    fun about(): String = "servizi di Google ${Regex("package:com\\.google\\.android\\.gms versionCode:(\\d+)").find(shell("pm list packages --show-versioncode com.google.android.gms"))?.groupValues?.get(1) ?: "assenti"}, rete ${if ("VALIDATED" in shell("dumpsys connectivity")) "presente" else "assente"}"

    companion object {
        val CLOSE = Regex("(?i)(^|[^a-z])(close|chiudi|dismiss|skip|salta)($|[^a-z])|^close ?(button|btn|ad|video)|^[x×✕✖]$")
        /** The words that Google puts on its test adverts. */
        val LABEL = Regex("(?i)\\btest (ads?|mode)\\b|\\bannuncio di (test|prova)\\b")
        /** It has no form for this id: nothing that the app can do about it. */
        val FORMLESS = Regex("(?i)misconfigur|no form")
        /** The lines of Ads.kt, of Consent.kt and of the router about all this. */
        private val ABOUT = Regex("^(ads|inter|reward|banner|consent)([ :.]|$)|Exception")
        val CONSENT = Regex("(?i)^(i )?(consent|agree|accept|accept all|acconsento|acconsenti|accetto|accetta|accetta tutto)$")
    }
}
