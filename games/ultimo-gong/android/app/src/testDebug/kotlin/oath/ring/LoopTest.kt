package oath.ring

import android.view.MotionEvent
import java.io.File
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The two thumbs of a test as Android would tell of them, and the career that a test plays with. */
class LoopTest {
    private val f = Fingers()
    private fun say(id: Int, k: Char, x: Double, now: Long) = f.next(id, k, x.toFloat(), 0.5f, now)?.let { "${it.action and MotionEvent.ACTION_MASK}/${it.action shr MotionEvent.ACTION_POINTER_INDEX_SHIFT} ${it.ids} ${it.xs} ${it.since}" }

    @Test fun oneFinger() { assertEquals("0/0 [0] [0.25] 100", say(0, 'd', 0.25, 100)); assertEquals("2/0 [0] [0.5] 100", say(0, 'm', 0.5, 110)); assertEquals("1/0 [0] [0.5] 100", say(0, 'u', 0.5, 120)); assertEquals("a new gesture has a new beginning", "0/0 [1] [0.75] 200", say(1, 'd', 0.75, 200)) }

    /** The guard is held with the left thumb while the right one punches, then the other way round. */
    @Test fun twoFingers() {
        assertEquals("0/0 [0] [0.25] 100", say(0, 'd', 0.25, 100)); assertEquals("the second one is told apart", "5/1 [0, 1] [0.25, 0.75] 100", say(1, 'd', 0.75, 150)); assertEquals("2/0 [0, 1] [0.25, 0.5] 100", say(1, 'm', 0.5, 160)); assertEquals("6/1 [0, 1] [0.25, 0.5] 100", say(1, 'u', 0.5, 170)); assertEquals("1/0 [0] [0.25] 100", say(0, 'u', 0.25, 180))
        say(1, 'd', 0.75, 300); assertEquals("in the order of their numbers, whoever came first", "5/0 [0, 1] [0.25, 0.75] 300", say(0, 'd', 0.25, 310)); assertEquals("6/0 [0, 1] [0.25, 0.75] 300", say(0, 'u', 0.25, 320)); assertEquals("1/0 [1] [0.75] 300", say(1, 'u', 0.75, 330))
    }

    @Test fun whatIsNotThereIsNotTold() { assertNull(say(0, 'm', 0.5, 1)); assertNull(say(0, 'u', 0.5, 1)); say(0, 'd', 0.5, 1); assertNull(say(0, 'd', 0.5, 2)) }

    /** Somebody who has already had a few fights, with the picture that the game chooses by itself. */
    @Test fun itsCareerIsACareer() {
        val t = File("src/debug/assets/loop.json").readText(); assertTrue(SaveStore.fits(t)); val dir = File.createTempFile("loop", "").apply { delete(); mkdirs() }
        try { File(dir, SaveStore.NAME).writeText(t); assertNotNull(SaveStore(dir).load()) } finally { dir.deleteRecursively() }
        val j = JSONObject(t); assertEquals(0, j.getJSONObject("set").getInt("quality")); assertTrue(j.getBoolean("lesson")); assertTrue("after a fight the age is asked: under fourteen, no advertisements", j.getInt("fights") > 0)
    }
}
