package oath.ring

import android.content.Context
import android.os.Bundle
import com.google.firebase.FirebaseApp
import com.google.firebase.analytics.FirebaseAnalytics
import com.google.firebase.analytics.FirebaseAnalytics.ConsentStatus
import com.google.firebase.analytics.FirebaseAnalytics.ConsentType

/** The statistics. There only if the app was built with the owner's google-services.json, off until the player says yes (see also the manifest), and never used for ads. */
internal class Stats(context: Context) {
    private val tool: FirebaseAnalytics? = if (FirebaseApp.getApps(context).isEmpty()) null else FirebaseAnalytics.getInstance(context)
    private var on = false
    val can get() = tool != null

    fun consent(yes: Boolean) {
        val t = tool ?: return; on = yes; val no = ConsentStatus.DENIED
        t.setConsent(mapOf(ConsentType.ANALYTICS_STORAGE to (if (yes) ConsentStatus.GRANTED else no), ConsentType.AD_STORAGE to no, ConsentType.AD_USER_DATA to no, ConsentType.AD_PERSONALIZATION to no))
        t.setAnalyticsCollectionEnabled(yes); if (!yes) t.resetAnalyticsData()
    }
    fun log(name: String, values: Map<String, Any>) { if (on) tool?.logEvent(name, Bundle().apply { for ((k, v) in values) when (v) { is Long -> putLong(k, v); is Double -> putDouble(k, v); else -> putString(k, v.toString()) } }) }
    fun user(k: String, v: String?) { if (on) tool?.setUserProperty(k, v) }
}
