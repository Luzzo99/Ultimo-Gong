package oath.ring

import android.util.Log
import com.google.android.ump.ConsentDebugSettings
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentInformation.ConsentStatus
import com.google.android.ump.ConsentInformation.PrivacyOptionsRequirementStatus
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.FormError
import com.google.android.ump.UserMessagingPlatform
import org.json.JSONObject

/** The consent to the ads, asked with Google's own form. Without a line the choice of the last time counts. Nothing starts until the page asks: under 14 it never does. changed: a form has been over the page, and what he had chosen before may not be true any more. */
internal class Consent(private val activity: MainActivity, private val changed: () -> Unit) {
    private val info: ConsentInformation by lazy { UserMessagingPlatform.getConsentInformation(activity) }
    private var busy = false
    val can: Boolean get() = info.canRequestAds() || BuildConfig.DEBUG && asIfAllowed
    /** Google wants its form to be shown, and it has not been answered yet. */
    private val waits get() = info.consentStatus == ConsentStatus.REQUIRED

    /** form false: only asks Google how things stand, which may take long. Whether a form waits is in the answer, and the page asks again when its menu is on the screen. */
    fun gather(age: String, form: Boolean, r: Answer) {
        if (age != "teen" && age != "adult") throw Refusal(Code.BAD, "age"); if (busy) throw Refusal(Code.BUSY); busy = true
        info.requestConsentInfoUpdate(activity, asked(),
            { if (form && activity.awake) { val due = waits; UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity) { e -> no(e); if (due) changed(); end(r) } } else end(r) }, { e -> no(e); end(r) })
    }
    private fun asked(): ConsentRequestParameters { val b = ConsentRequestParameters.Builder(); if (BuildConfig.DEBUG) asIfInEurope?.let { b.setConsentDebugSettings(it) }; return b.build() }
    /** Google did not answer, or it has no form for this app: the page goes on with what is known, and the reason is in the log. */
    private fun no(e: FormError?) { if (e != null) Log.i(TAG, "consent: ${e.errorCode}, ${e.message}") }

    fun options(r: Answer) {
        if (busy) throw Refusal(Code.BUSY); if (info.privacyOptionsRequirementStatus != PrivacyOptionsRequirementStatus.REQUIRED) return r.ok(state()); busy = true
        UserMessagingPlatform.showPrivacyOptionsForm(activity) { e -> if (e == null) { changed(); end(r) } else { busy = false; activity.edges.hide(); r.no(Code.UNAVAILABLE, e.message) } }
    }

    private fun end(r: Answer) { busy = false; activity.edges.hide(); r.ok(state()) }
    /** att is of the iPhone alone. */
    private fun state() = JSONObject().put("can", can).put("form", waits).put("att", "none").put("options", when (info.privacyOptionsRequirementStatus) { PrivacyOptionsRequirementStatus.REQUIRED -> "required"; PrivacyOptionsRequirementStatus.NOT_REQUIRED -> "notRequired"; else -> "unknown" })

    companion object {
        // For the test of the adverts alone (Adverts.kt): nobody else writes here. Only a copy to try, that has Google's public test ids and no others, looks at them: in a build for the shop BuildConfig.DEBUG is false, and nothing of this is left.
        /** The form that is shown in Europe, seen from a machine that is in America. */
        var asIfInEurope: ConsentDebugSettings? = null
        /** Should Google have no form for its own test id, it says no to whoever has never answered: with this its test adverts can be seen all the same. */
        var asIfAllowed = false
    }
}
