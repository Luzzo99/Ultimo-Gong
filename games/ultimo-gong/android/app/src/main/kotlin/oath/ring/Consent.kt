package oath.ring

import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentInformation.ConsentStatus
import com.google.android.ump.ConsentInformation.PrivacyOptionsRequirementStatus
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import org.json.JSONObject

/** The consent to the ads, asked with Google's own form. Without a line the choice of the last time counts. Nothing starts until the page asks: under 14 it never does. changed: a form has been over the page, and what he had chosen before may not be true any more. */
internal class Consent(private val activity: MainActivity, private val changed: () -> Unit) {
    private val info: ConsentInformation by lazy { UserMessagingPlatform.getConsentInformation(activity) }
    private var busy = false
    val can: Boolean get() = info.canRequestAds()
    /** Google wants its form to be shown, and it has not been answered yet. */
    private val waits get() = info.consentStatus == ConsentStatus.REQUIRED

    /** form false: only asks Google how things stand, which may take long. Whether a form waits is in the answer, and the page asks again when its menu is on the screen. */
    fun gather(age: String, form: Boolean, r: Answer) {
        if (age != "teen" && age != "adult") throw Refusal(Code.BAD, "age"); if (busy) throw Refusal(Code.BUSY); busy = true
        info.requestConsentInfoUpdate(activity, ConsentRequestParameters.Builder().build(),
            { if (form && activity.awake) { val due = waits; UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity) { if (due) changed(); end(r) } } else end(r) }, { end(r) })
    }

    fun options(r: Answer) {
        if (busy) throw Refusal(Code.BUSY); if (info.privacyOptionsRequirementStatus != PrivacyOptionsRequirementStatus.REQUIRED) return r.ok(state()); busy = true
        UserMessagingPlatform.showPrivacyOptionsForm(activity) { e -> if (e == null) { changed(); end(r) } else { busy = false; activity.edges.hide(); r.no(Code.UNAVAILABLE, e.message) } }
    }

    private fun end(r: Answer) { busy = false; activity.edges.hide(); r.ok(state()) }
    /** att is of the iPhone alone. */
    private fun state() = JSONObject().put("can", can).put("form", waits).put("att", "none").put("options", when (info.privacyOptionsRequirementStatus) { PrivacyOptionsRequirementStatus.REQUIRED -> "required"; PrivacyOptionsRequirementStatus.NOT_REQUIRED -> "notRequired"; else -> "unknown" })
}
