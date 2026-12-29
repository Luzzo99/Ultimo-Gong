package oath.ring

import android.os.SystemClock
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.FrameLayout
import com.google.android.libraries.ads.mobile.sdk.MobileAds
import com.google.android.libraries.ads.mobile.sdk.banner.AdSize
import com.google.android.libraries.ads.mobile.sdk.banner.AdView
import com.google.android.libraries.ads.mobile.sdk.banner.BannerAd
import com.google.android.libraries.ads.mobile.sdk.banner.BannerAdRequest
import com.google.android.libraries.ads.mobile.sdk.common.AdLoadCallback
import com.google.android.libraries.ads.mobile.sdk.common.AdRequest
import com.google.android.libraries.ads.mobile.sdk.common.AgeRestrictedTreatment
import com.google.android.libraries.ads.mobile.sdk.common.FullScreenContentError
import com.google.android.libraries.ads.mobile.sdk.common.LoadAdError
import com.google.android.libraries.ads.mobile.sdk.common.RequestConfiguration
import com.google.android.libraries.ads.mobile.sdk.initialization.InitializationConfig
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAd
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAdEventCallback
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAd
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAdEventCallback
import kotlin.concurrent.thread
import kotlin.math.roundToInt
import org.json.JSONObject

/** The ads. The page decides when; the app only fetches one, shows it and says how it went. The library speaks from threads of its own: soon {} brings everything back to the main one. */
internal class Ads(private val activity: MainActivity, private val consent: Consent) {
    /** One kind of ad that fills the screen, and the one that is ready. */
    private inner class Slot(val kind: String, val fetch: (Slot) -> Unit) {
        var ad: Any? = null; var at = 0L; val waiting = ArrayList<Answer>(); private var stale = false // what is on its way was asked for before he chose again
        val good get() = ad != null && Rules.fresh(at, SystemClock.elapsedRealtime())
        fun came(a: Any) = soon { val ok = !stale; stale = false; ad = a.takeIf { ok }; at = SystemClock.elapsedRealtime(); drain { it.ok(ready(ok)) }; state(ok) }
        fun forget() { stale = waiting.isNotEmpty(); if (ad != null) { ad = null; state(false) } }
        fun failed(e: LoadAdError) = soon { Log.i(TAG, "$kind: ${AdsFacts.why(e)}"); ad = null; stale = false; val off = AdsFacts.offline(e); drain { if (off) it.no(Code.OFFLINE) else it.ok(ready(false)) }; state(false) }
        fun state(ready: Boolean) = activity.router.tell("ads.state", JSONObject().put("kind", kind).put("ready", ready))
        private fun drain(f: (Answer) -> Unit) { val l = waiting.toList(); waiting.clear(); l.forEach(f) }
    }
    private class Show(val slot: Slot, val r: Answer) { var shown = false; var earned = false }

    private val slots = listOf(
        Slot("inter") { s -> InterstitialAd.load(AdRequest.Builder(BuildConfig.AD_INTER).build(), object : AdLoadCallback<InterstitialAd> { override fun onAdLoaded(ad: InterstitialAd) = s.came(ad); override fun onAdFailedToLoad(adError: LoadAdError) = s.failed(adError) }) },
        Slot("reward") { s -> RewardedAd.load(AdRequest.Builder(BuildConfig.AD_REWARD).build(), object : AdLoadCallback<RewardedAd> { override fun onAdLoaded(ad: RewardedAd) = s.came(ad); override fun onAdFailedToLoad(adError: LoadAdError) = s.failed(adError) }) },
    ).associateBy { it.kind }
    private var on = false
    private var age = ""
    private val starting = ArrayList<Answer>()
    private var show: Show? = null
    val showing get() = show != null
    /** The video that is open has been watched for as long as Google wants: it can be closed, and the prize stays. */
    val earned get() = show?.earned == true

    // ---- the start -------------------------------------------------------------------------------------
    fun start(age: String, r: Answer) {
        if (age != "teen" && age != "adult") throw Refusal(Code.BAD, "age"); if (!consent.can) throw Refusal(Code.CONSENT)
        if (on) { if (age != this.age) { this.age = age; MobileAds.setRequestConfiguration(treat(age)); forget() }; return r.ok(ready(true)) }
        starting += r; if (starting.size > 1) return; this.age = age
        thread(name = "ads") { // the library asks not to be started on the main thread
            val ok = try { MobileAds.initialize(activity.applicationContext, InitializationConfig.Builder(BuildConfig.AD_APP).setRequestConfiguration(treat(age)).build()) {}; true } catch (e: Exception) { Log.w(TAG, "ads", e); false }
            soon { on = ok; val l = starting.toList(); starting.clear(); l.forEach { if (ok) it.ok(ready(true)) else it.no(Code.INTERNAL) } }
        }
    }
    /** He has chosen again: the ads and the strip fetched under the choice of before are thrown away, also the ones still on their way, and the page knows. */
    fun forget() { for (s in slots.values) s.forget(); if (!consent.can) wanted = false; drop(); lay() }
    /** From 14 to 17: no ads chosen for the person. For everybody: nothing that is not for teenagers. */
    private fun treat(age: String) = RequestConfiguration.Builder().setAgeRestrictedTreatment(if (age == "teen") AgeRestrictedTreatment.TEEN else AgeRestrictedTreatment.UNSPECIFIED).setMaxAdContentRating(RequestConfiguration.MaxAdContentRating.MAX_AD_CONTENT_RATING_T).build()
    private fun may() { if (!consent.can) throw Refusal(Code.CONSENT); if (!on) throw Refusal(Code.UNAVAILABLE, "ads.start comes first") }

    // ---- the whole screen ------------------------------------------------------------------------------
    fun load(kind: String, r: Answer) {
        val s = slots[kind] ?: throw Refusal(Code.BAD, "kind"); may(); if (s.good) return r.ok(ready(true))
        s.ad = null; s.waiting += r; if (s.waiting.size == 1) s.fetch(s)
    }

    /** Answers when the ad has been closed. An ad is shown once, whatever happens. */
    fun show(kind: String, user: String?, data: String?, r: Answer) {
        val s = slots[kind] ?: throw Refusal(Code.BAD, "kind"); if (data != null && !Rules.proof(data) || user != null && user.length > 64) throw Refusal(Code.BAD, "data"); may(); if (show != null) throw Refusal(Code.BUSY)
        if (!activity.awake) throw Refusal(Code.UNAVAILABLE, "nobody is looking"); val ad = s.ad.takeIf { s.good }; s.ad = null; if (ad == null) throw Refusal(Code.NOFILL)
        val w = Show(s, r); show = w
        when (ad) {
            is InterstitialAd -> { ad.adEventCallback = object : InterstitialAdEventCallback { override fun onAdShowedFullScreenContent() = opened(w); override fun onAdDismissedFullScreenContent() = closed(w); override fun onAdFailedToShowFullScreenContent(fullScreenContentError: FullScreenContentError) = failed(w, "$fullScreenContentError") }; ad.show(activity) }
            is RewardedAd -> {
                if (data != null) AdsFacts.proof(ad, user.orEmpty(), data)
                ad.adEventCallback = object : RewardedAdEventCallback { override fun onAdShowedFullScreenContent() = opened(w); override fun onAdDismissedFullScreenContent() = closed(w); override fun onAdFailedToShowFullScreenContent(fullScreenContentError: FullScreenContentError) = failed(w, "$fullScreenContentError") }
                ad.show(activity) { soon { w.earned = true } }
            }
        }
        later(12_000) { if (!w.shown && activity.awake) failed(w, "it never opened") }
    }
    private fun opened(w: Show) = soon { if (show === w && !w.shown) { w.shown = true; activity.router.tell("ads.open", JSONObject().put("kind", w.slot.kind)) } }
    private fun closed(w: Show) = soon { if (show === w) { if (!w.shown) activity.router.tell("ads.open", JSONObject().put("kind", w.slot.kind)); w.shown = true; end(w) } }
    private fun failed(w: Show, why: String) = soon { if (show === w) { Log.w(TAG, "${w.slot.kind}: $why"); end(w) } }
    private fun end(w: Show) {
        show = null; activity.edges.hide(); if (w.shown) activity.router.tell("ads.close", JSONObject().put("kind", w.slot.kind)); w.slot.state(false)
        w.r.ok(JSONObject().put("shown", w.shown).put("earned", w.earned))
    }
    /** The game is in front again. If the library has not said that the ad was closed, it was closed all the same: the page must not wait for ever. */
    fun back() { val w = show ?: return; if (w.shown) later(2500) { if (activity.awake) closed(w) } }

    // ---- the strip -------------------------------------------------------------------------------------
    val hasBanner get() = BuildConfig.AD_BANNER.isNotEmpty()
    private var strip: FrameLayout? = null
    private var banner: AdView? = null
    private var wide = 0; private var high = 0 // of the banner that is there, in dp. high 0: nothing has come yet
    private var dense = 0f // of the screen that it was made for
    private var wanted = false
    private var told = 0
    private var turn = 0

    /** Answers with what is there now. When the banner comes, or goes, ads.banner says so. */
    fun banner(want: Boolean, r: Answer) {
        if (want) { if (!hasBanner) throw Refusal(Code.UNSUPPORTED); may() }
        wanted = want; val t = ++turn; lay(); if (!want) later(60_000) { if (t == turn) drop() }; r.ok(JSONObject().put("h", told))
    }
    fun hide() { if (wanted) { wanted = false; val t = ++turn; lay(); later(60_000) { if (t == turn) drop() } } }

    /** Puts the strip where it goes: at the bottom, over the page and above the safe area, with nothing behind it that can be touched by mistake. Never with the keyboard. */
    fun lay() {
        val d = activity.resources.displayMetrics.density; val e = activity.edges.insets(); val w = ((activity.root.width / d).toInt() - e.optInt("l") - e.optInt("r"))
        if (wanted && w > 0 && (banner == null || w != wide || d != dense)) { make(w); dense = d }
        val h = if (wanted && !activity.edges.keyboard) high else 0
        strip?.let { it.visibility = if (h > 0) View.VISIBLE else View.GONE; it.setPadding(0, 0, 0, activity.edges.bottom); it.bringToFront() }
        if (h != told) { told = h; activity.router.tell("ads.banner", JSONObject().put("h", h)) }
    }

    private fun make(w: Int) {
        drop(); wide = w; val size = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, w); val v = AdView(activity); banner = v
        strip = FrameLayout(activity).also { it.setBackgroundColor(activity.getColor(R.color.ink)); it.isClickable = true; it.visibility = View.GONE; it.addView(v, FrameLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT, Gravity.CENTER_HORIZONTAL)); activity.root.addView(it, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT, Gravity.BOTTOM)) }
        v.loadAd(BannerAdRequest.Builder(BuildConfig.AD_BANNER, size).build(), object : AdLoadCallback<BannerAd> {
            override fun onAdLoaded(ad: BannerAd) = soon { if (banner === v) { high = (size.getHeightInPixels(activity) / activity.resources.displayMetrics.density).roundToInt(); lay() } }
            override fun onAdFailedToLoad(adError: LoadAdError) = soon { Log.i(TAG, "banner: ${AdsFacts.why(adError)}"); if (banner === v) later(60_000) { if (banner === v && high == 0) { drop(); lay() } } }
        })
    }
    private fun drop() { banner?.destroy(); banner = null; strip?.let { activity.root.removeView(it) }; strip = null; high = 0; wide = 0 }
    fun close() { wanted = false; turn++; drop() }

    private companion object { fun ready(yes: Boolean): JSONObject = JSONObject().put("ready", yes) }
}
