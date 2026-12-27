package oath.ring

import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult
import androidx.core.content.ContextCompat
import com.google.android.play.core.review.ReviewManagerFactory
import org.json.JSONObject

/** What happens outside the game: an address, a text to send, a vote. It has to be made while the Activity is being created. */
internal class Outside(private val activity: MainActivity) {
    private var sharing: Answer? = null
    private var chosen = false
    private val sheet = activity.registerForActivityResult(StartActivityForResult()) { later(400) { val r = sharing; sharing = null; r?.ok(JSONObject().put("done", chosen)) } } // the sheet closes a moment before it says what has been chosen
    private val ear = object : BroadcastReceiver() { override fun onReceive(context: Context, intent: Intent) { chosen = true } }
    private val picked = "${activity.packageName}.PICKED"
    init { ContextCompat.registerReceiver(activity.applicationContext, ear, IntentFilter(picked), ContextCompat.RECEIVER_NOT_EXPORTED); activity.lifecycle.addObserver(object : androidx.lifecycle.DefaultLifecycleObserver { override fun onDestroy(owner: androidx.lifecycle.LifecycleOwner) = activity.applicationContext.unregisterReceiver(ear) }) }

    /** False: nothing on this phone can open it. Whatever is not a clean https address is not even tried. */
    fun url(u: String): Boolean = Rules.url(u) && try { activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u)).addCategory(Intent.CATEGORY_BROWSABLE)); true } catch (_: ActivityNotFoundException) { false }

    fun share(title: String, text: String, url: String?, r: Answer) {
        if (sharing != null) throw Refusal(Code.BUSY); if (url != null && !Rules.url(url)) throw Refusal(Code.BAD, "url")
        val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, listOfNotNull(text.ifEmpty { null }, url).joinToString(" ")).putExtra(Intent.EXTRA_SUBJECT, title.take(200)).putExtra(Intent.EXTRA_TITLE, title.take(200))
        val said = PendingIntent.getBroadcast(activity, 0, Intent(picked).setPackage(activity.packageName), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        chosen = false; sharing = r; try { sheet.launch(Intent.createChooser(send, title.take(200).ifEmpty { null }, said.intentSender)) } catch (_: ActivityNotFoundException) { sharing = null; r.no(Code.UNAVAILABLE) }
    }

    fun copy(text: String) = activity.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(activity.getString(R.string.app_name), text))

    /** The shop decides whether to ask for a vote, and does not say what it has decided. */
    fun review(r: Answer) { val m = ReviewManagerFactory.create(activity); m.requestReviewFlow().addOnCompleteListener { t -> if (t.isSuccessful && activity.awake) m.launchReviewFlow(activity, t.result).addOnCompleteListener { activity.edges.hide(); r.ok() } else r.ok() } }
}
