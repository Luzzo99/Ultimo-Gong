package oath.ring

import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.KeyEvent
import android.view.WindowManager
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.lifecycle.Lifecycle
import java.io.File
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import org.json.JSONObject

internal const val TAG = "Oath"
private val hand = Handler(Looper.getMainLooper())
/** On the main thread, where everything of the app happens. The libraries call from threads of their own. */
internal fun soon(f: () -> Unit) { hand.post(f) }
internal fun later(ms: Long, f: () -> Unit) { hand.postDelayed(f, ms) }

/** The game, full screen, and what the phone lends it. Who says what to whom is in docs/PONTE.md. */
class MainActivity : ComponentActivity() {
    internal val router = Router { android.util.Log.w(TAG, it) }
    internal lateinit var root: FrameLayout; private set
    internal lateinit var outside: Outside; private set
    internal lateinit var page: Page; private set
    internal lateinit var edges: Edges; private set
    private lateinit var saves: SaveStore
    private lateinit var keep: Keep
    private lateinit var haptics: Haptics
    private lateinit var sound: Sound
    private lateinit var consent: Consent
    internal lateinit var ads: Ads; private set
    private lateinit var stats: Stats
    private lateinit var heat: Heat
    private lateinit var notice: Notice
    private var store: Store? = null
    private val disk = Executors.newSingleThreadExecutor()
    private val falls = Falls()
    private var fell: String? = null   // how the last page has gone, until another one has said hello
    private var front: Long? = null    // since when the app has been in front
    private var career: String? = null // the newest one, even if the disk is full
    private var ready = false          // what was kept has been read: the page may start
    internal var asleep = false; private set
    private var late = false           // the key of the account came after the page: it does not know it
    private var density = 0f           // of the screen, for which everything was measured

    /** The back button belongs to the page only while it says so (app.depth): on its first page the phone does what it always does. */
    private val back = object : OnBackPressedCallback(false) { override fun handleOnBackPressed() = router.tell("app.back") }

    internal val awake get() = lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)
    internal val seen get() = lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED) // on the screen, even if the fingers are somewhere else
    internal val noticed get() = notice.up
    internal val backIsOfThePage get() = back.isEnabled

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (!isTaskRoot && intent.action == Intent.ACTION_MAIN && intent.hasCategory(Intent.CATEGORY_LAUNCHER)) return finish() // until Android 10, whoever had opened the game from the installer and then touches the icon gets a second one on top: the first is still there
        volumeControlStream = AudioManager.STREAM_MUSIC; WebViewDebug.set(); density = resources.displayMetrics.density
        if (Build.VERSION.SDK_INT >= 28) window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = if (Build.VERSION.SDK_INT >= 30) WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS else WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
        root = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.ink)) }; setContentView(root)
        val here = noBackupFilesDir; saves = SaveStore(filesDir); career = saves.load()
        keep = Keep(this, Notes(File(here, "keep.json"))); haptics = Haptics(this); outside = Outside(this); consent = Consent(this) { ads.forget() }; stats = Stats(this); heat = Heat(this)
        page = Page(this); notice = Notice(this); ads = Ads(this, consent); if (hasPlay()) store = Store(this, Notes(File(here, "store.json")))
        sound = Sound(this) { quiet -> if (!ads.showing) router.tell(if (quiet) "app.pause" else "app.resume") }
        edges = Edges(this) { router.tell("app.insets", it); page.renew(); ads.lay() }
        root.addOnLayoutChangeListener { _, l, _, r, _, ol, _, or, _ -> if (r - l != or - ol) soon { if (!isDestroyed) ads.lay() } } // turned, folded, or sharing the screen
        onBackPressedDispatcher.addCallback(this, back); wire()
        keep.ready({ late = true; if (!isDestroyed) meet() }) { ready = true; if (!isDestroyed) begin() }
    }

    /** The page starts again to find the key that came late: on its first pages at once, elsewhere as soon as he comes back to them. */
    private fun meet() { if (late && !back.isEnabled) page.again() }

    /** Opens the game, or says why it cannot be opened. */
    internal fun begin() {
        falls.forget()
        if (!page.able()) notice.old() else if (page.open()) notice.hide() else notice.old()
    }

    override fun onResume() {
        super.onResume(); front = SystemClock.elapsedRealtime(); edges.hide(); sound.take()
        if (ready && page.view == null && !notice.up) begin() // it was closed while nobody was looking
        page.view?.onResume(); if (asleep) router.tell("app.resume"); asleep = false; ads.back(); store?.look(); heat.look(); page.look()
    }
    override fun onPause() { asleep = true; front = null; router.tell("app.pause"); page.view?.onPause(); sound.drop(); super.onPause() }
    /** From here on the system may close the app without a word: what was being written has to be written. */
    override fun onStop() { try { disk.submit {}.get(2, TimeUnit.SECONDS) } catch (_: Exception) { /* a slow disk: it goes on by itself */ }; super.onStop() }
    override fun onDestroy() { if (::page.isInitialized) { page.close(); ads.close(); store?.close(); heat.close() }; disk.shutdown(); super.onDestroy() }
    override fun onWindowFocusChanged(hasFocus: Boolean) { super.onWindowFocusChanged(hasFocus); if (hasFocus) edges.hide() }
    /** Turned, opened, or with another «display size». Other pixels are told to everybody by the system. With another density the same pixels are other dp, and nobody would say so to the page, to the edges and to the strip. A little later: a phone that is being opened has its new pixels only after this. */
    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig); if (density == 0f) return // it is closing: see onCreate
        notice.again(); val d = resources.displayMetrics.density; if (d == density) return; density = d
        page.dense(); later(300) { if (!isDestroyed) edges.again() }
    }

    /** A button of a controller that nobody wanted comes back as «back»: it is not the back button. */
    @SuppressLint("RestrictedApi") // the checker takes the method of the Activity for one of the library
    override fun dispatchKeyEvent(event: KeyEvent): Boolean = if (event.keyCode == KeyEvent.KEYCODE_BACK && event.flags and KeyEvent.FLAG_FALLBACK != 0) true else super.dispatchKeyEvent(event)

    /** The page has gone by itself. In the background it waits: starting it again now would only take memory from somebody else. In front of somebody it may have been too much for this phone: the next one hears it, and draws less. */
    internal fun fallen(crash: Boolean) {
        val now = SystemClock.elapsedRealtime(); Falls.word(crash, front?.let { now - it })?.let { fell = it }
        leaving(); if (!falls.again(now)) notice.fallen() else if (awake && !page.open()) notice.old()
    }

    /** The page is starting again, or has gone: nothing of it is on the screen any more. */
    internal fun leaving() { router.leave(); heat.found(); back.isEnabled = false; late = false; ads.hide() }

    private fun hasPlay() = try { packageManager.getPackageInfo("com.android.vending", 0); true } catch (_: PackageManager.NameNotFoundException) { false }

    /** What this app can do, on this phone and with the ids it was built with. Nothing else may have a button. */
    private fun caps(): List<String> = buildList {
        add("save"); if (haptics.can) add("haptic"); add("keep"); add("url"); add("share"); add("copy"); if (store != null) { add("review"); add("store") }
        if (BuildConfig.AD_APP.isNotEmpty() && BuildConfig.AD_INTER.isNotEmpty() && BuildConfig.AD_REWARD.isNotEmpty()) { add("ads"); add("consent"); if (ads.hasBanner) add("banner") }
        if (stats.can) add("stats"); if (Build.VERSION.SDK_INT >= 29) add("heat")
    }

    internal fun about(): JSONObject = Host.about(JSONObject().put("version", BuildConfig.VERSION_NAME).put("build", BuildConfig.VERSION_CODE.toString()).put("bundle", BuildConfig.APPLICATION_ID).put("os", Build.VERSION.RELEASE), caps(), keep.all(), career, edges.insets(), heat.now(), fell)

    private fun wire() {
        fun JSONObject.text(k: String, max: Int = 4000): String = (opt(k) as? String)?.takeIf { it.length <= max } ?: throw Refusal(Code.BAD, k)
        fun JSONObject.maybe(k: String): String? = (opt(k) as? String)?.ifEmpty { null } // empty is the same as not there
        fun JSONObject.yes(k: String): Boolean = opt(k) as? Boolean ?: throw Refusal(Code.BAD, k)
        router.on("app.hello") { _, r ->
            android.util.Log.i(TAG, "hello, version ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})") // the only sign of life of a build that nobody can look into: ci/proof.sh waits for it
            r.ok(JSONObject().put("insets", edges.insets()).put("keyboard", edges.keyboard)); soon { heat.look(); page.look() }
            if (fell != null) { fell = null; page.renew() } // it has read it: it is told once
        }
        router.on("app.save") { a, r ->
            val t = a.text("data", SaveStore.LIMIT.toInt()); if (!SaveStore.fits(t) || !SaveStore.goesOn(career, t)) throw Refusal(Code.BAD, "not a career, or too long, or older")
            career = t; page.renew(); disk.execute { val ok = saves.store(t); soon { if (ok) r.ok() else r.no(Code.INTERNAL, "not written") } }
        }
        router.on("app.haptic") { a, r -> if (haptics.play(a.text("v"))) r.ok() else r.no(Code.BAD, "v") }
        router.on("app.keep") { a, r -> val k = a.text("k"); if (k !in Keep.KEYS || !(a.isNull("v") || a.opt("v") is String)) throw Refusal(Code.BAD, k); keep.put(k, if (a.isNull("v")) null else a.text("v", 60_000)); page.renew(); r.ok() }
        router.on("app.url") { a, r -> val u = a.text("url"); if (!Rules.url(u)) throw Refusal(Code.BAD, "url"); if (outside.url(u)) r.ok() else r.no(Code.UNAVAILABLE, "nothing opens it") }
        router.on("app.share") { a, r -> outside.share(a.maybe("title").orEmpty(), a.text("text", 60_000), a.maybe("url"), r) }
        router.on("app.copy") { a, r -> outside.copy(a.text("text", 60_000)); r.ok() }
        router.on("app.review") { _, r -> outside.review(r) }
        router.on("app.reload") { _, r -> r.ok(); soon { page.again() } }
        router.on("app.depth") { a, r -> back.isEnabled = a.yes("back"); r.ok(); soon(::meet) }
        router.on("consent.gather") { a, r -> consent.gather(a.text("age"), !a.has("form") || a.yes("form"), r) }
        router.on("consent.options") { _, r -> consent.options(r) }
        router.on("ads.start") { a, r -> ads.start(a.text("age"), r) }
        router.on("ads.load") { a, r -> ads.load(a.text("kind"), r) }
        router.on("ads.show") { a, r -> ads.show(a.text("kind"), a.maybe("user"), a.maybe("data"), r) }
        router.on("ads.banner") { a, r -> ads.banner(a.yes("on"), r) }
        store?.let { s ->
            router.on("store.products") { a, r -> val l = a.optJSONArray("ids") ?: throw Refusal(Code.BAD, "ids"); s.products(List(l.length()) { l.opt(it) as? String ?: "" }, r) }
            router.on("store.buy") { a, r -> s.buy(a.text("id"), a.text("account"), r) }
            router.on("store.owed") { _, r -> s.owed(r) }
            router.on("store.finish") { a, r -> s.finish(a.text("tx")); r.ok() }
            router.on("store.restore") { _, r -> s.restore(r) }
        }
        if (stats.can) {
            router.on("stats.consent") { a, r -> stats.consent(a.yes("on")); r.ok() }
            router.on("stats.log") { a, r -> val n = a.text("name"); if (!Rules.word(n)) throw Refusal(Code.BAD, n); stats.log(n, Rules.values(a.optJSONObject("p") ?: JSONObject())); r.ok() }
            router.on("stats.user") { a, r -> val k = a.text("k"); if (!Rules.word(k, 24)) throw Refusal(Code.BAD, k); stats.user(k, a.opt("v")?.takeIf { it != JSONObject.NULL }?.toString()?.take(36)); r.ok() }
        }
    }
}

/** Chrome on a computer can look inside the page, only in a build for whoever makes the game. */
private object WebViewDebug { fun set() { if (BuildConfig.DEBUG) try { WebView.setWebContentsDebuggingEnabled(true) } catch (_: Throwable) { /* no web view: see Notice */ } } }
