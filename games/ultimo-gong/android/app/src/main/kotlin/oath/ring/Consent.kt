package oath.ring

import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentInformation.PrivacyOptionsRequirementStatus
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import org.json.JSONObject

/** The consent to the ads, asked with Google's own form. Without a line the choice of the last time counts. Nothing starts until the page asks: under 14 it never does. */
internal class Consent(private val activity: MainActivity) {
    private val info: ConsentInformation by lazy { UserMessagingPlatform.getConsentInformation(activity) }
    private var busy = false
    val can: Boolean get() = info.canRequestAds()

    fun gather(age: String, r: Answer) {
        if (age != "teen" && age != "adult") throw Refusal(Code.BAD, "age"); if (busy) throw Refusal(Code.BUSY); busy = true
        info.requestConsentInfoUpdate(activity, ConsentRequestParameters.Builder().build(),
            { if (activity.awake) UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity) { end(r) } else end(r) }, { end(r) })
    }

    fun options(r: Answer) {
        if (busy) throw Refusal(Code.BUSY); if (info.privacyOptionsRequirementStatus != PrivacyOptionsRequirementStatus.REQUIRED) return r.ok(state()); busy = true
        UserMessagingPlatform.showPrivacyOptionsForm(activity) { e -> if (e == null) end(r) else { busy = false; activity.edges.hide(); r.no(Code.UNAVAILABLE, e.message) } }
    }

    private fun end(r: Answer) { busy = false; activity.edges.hide(); r.ok(state()) }
    /** att is of the iPhone alone. */
    private fun state() = JSONObject().put("can", can).put("att", "none").put("options", when (info.privacyOptionsRequirementStatus) { PrivacyOptionsRequirementStatus.REQUIRED -> "required"; PrivacyOptionsRequirementStatus.NOT_REQUIRED -> "notRequired"; else -> "unknown" })
}
