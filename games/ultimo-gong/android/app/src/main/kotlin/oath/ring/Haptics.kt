package oath.ring

import android.content.Context
import android.media.AudioAttributes
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/** The phone that is felt in the hand. The names are the same as on the iPhone, the times the same as in web/src/haptics.js. */
@Suppress("DEPRECATION")
internal class Haptics(context: Context) {
    private val motor: Vibrator? = if (Build.VERSION.SDK_INT >= 31) context.getSystemService(VibratorManager::class.java)?.defaultVibrator else context.getSystemService(Vibrator::class.java)
    val can = motor?.hasVibrator() == true

    /** False: there is no such name. */
    fun play(kind: String): Boolean {
        val times = TIMES[kind] ?: return false; val m = motor ?: return true
        if (Build.VERSION.SDK_INT < 26) { m.vibrate(times, -1); return true }
        val effect = if (Build.VERSION.SDK_INT < 29) VibrationEffect.createWaveform(times, -1) else when (kind) { "light" -> VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK); "medium" -> VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK); "heavy" -> VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK); "success" -> VibrationEffect.createPredefined(VibrationEffect.EFFECT_DOUBLE_CLICK); else -> VibrationEffect.createWaveform(times, -1) }
        if (Build.VERSION.SDK_INT >= 33) m.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA)) else m.vibrate(effect, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).build())
        return true
    }

    /** Milliseconds: wait, shake, wait, shake. */
    private companion object { val TIMES = mapOf("light" to longArrayOf(0, 10), "medium" to longArrayOf(0, 20), "heavy" to longArrayOf(0, 38), "success" to longArrayOf(0, 12, 40, 24), "error" to longArrayOf(0, 60)) }
}
