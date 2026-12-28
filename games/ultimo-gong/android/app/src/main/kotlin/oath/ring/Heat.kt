package oath.ring

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.PowerManager
import android.os.SystemClock
import androidx.core.content.ContextCompat
import org.json.JSONObject

/** How hot the phone is, and whether he has asked it to save power: the page can lighten its pictures before the phone slows down. Android says the first from version 10 on; before that nothing of this exists. It is told to the page and to nobody else: no log, no statistics. */
internal class Heat(private val activity: MainActivity) {
    private val power = activity.getSystemService(PowerManager::class.java)
    private val calm = Calm<Pair<Int, Boolean>>()
    private var given: Pair<Int, Boolean>? = null // what the next start of the page finds
    private var waiting = false
    private var stop: () -> Unit = {}

    init {
        if (Build.VERSION.SDK_INT >= 29) {
            val hot = PowerManager.OnThermalStatusChangedListener { look() }; val saving = object : BroadcastReceiver() { override fun onReceive(context: Context, intent: Intent) = look() }; val all = activity.applicationContext
            power.addThermalStatusListener(activity.mainExecutor, hot); ContextCompat.registerReceiver(all, saving, IntentFilter(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED), ContextCompat.RECEIVER_NOT_EXPORTED)
            stop = { power.removeThermalStatusListener(hot); all.unregisterReceiver(saving) }
        }
    }

    private fun read(): Pair<Int, Boolean>? = if (Build.VERSION.SDK_INT >= 29) Rules.heat(power.currentThermalStatus) to power.isPowerSaveMode else null

    /** For the page that is about to start. */
    fun now(): JSONObject? { given = read(); return given?.let { Host.heat(it.first, it.second) } }
    /** That page is on its way, and finds it by itself. */
    fun found() { given?.let { calm.knows(it) } }

    /** Something may have changed. The next start of the page finds it in any case; the page that is there hears it only if it has said hello and somebody is looking, otherwise as soon as both are true again. */
    fun look() {
        val x = read() ?: return; if (x != given) activity.page.renew(); if (waiting || activity.asleep || !activity.router.open) return
        val wait = calm.ask(x, SystemClock.elapsedRealtime()); if (wait == 0L) activity.router.tell("app.heat", Host.heat(x.first, x.second)) else if (wait > 0) { waiting = true; later(wait) { waiting = false; look() } }
    }

    fun close() = stop()
}
