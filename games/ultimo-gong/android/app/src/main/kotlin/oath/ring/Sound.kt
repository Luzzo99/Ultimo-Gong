package oath.ring

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build

/** The loudspeaker. As on the iPhone, the game plays over the music of another app and never stops it. When nobody else is playing it asks for the loudspeaker, so that a call or an alarm can take it: quiet(true), and quiet(false) when it comes back. */
@Suppress("DEPRECATION")
internal class Sound(context: Context, private val quiet: (Boolean) -> Unit) : AudioManager.OnAudioFocusChangeListener {
    private val manager = context.getSystemService(AudioManager::class.java)
    private val request = if (Build.VERSION.SDK_INT < 26) null else AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()).setOnAudioFocusChangeListener(this).build()
    private var held = false
    private var away = false

    fun take() { if (held || manager.isMusicActive) return; held = AudioManager.AUDIOFOCUS_REQUEST_GRANTED == if (Build.VERSION.SDK_INT >= 26) manager.requestAudioFocus(request!!) else manager.requestAudioFocus(this, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN) }
    fun drop() { away = false; if (!held) return; held = false; if (Build.VERSION.SDK_INT >= 26) manager.abandonAudioFocusRequest(request!!) else manager.abandonAudioFocus(this) }

    override fun onAudioFocusChange(change: Int) = when (change) {
        AudioManager.AUDIOFOCUS_LOSS_TRANSIENT -> { away = true; quiet(true) }
        AudioManager.AUDIOFOCUS_GAIN -> give()
        AudioManager.AUDIOFOCUS_LOSS -> { held = false; give() } // somebody has put his own music on: the game goes on over it
        else -> Unit
    }
    private fun give() { if (away) { away = false; quiet(false) } }
}
