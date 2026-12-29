package oath.ring

import java.io.File
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** A test on a true phone plays with a career of its own: whoever has the game on that phone finds his as it was, however the test has ended. */
class AsideTest {
    private val home = File.createTempFile("aside", "").apply { delete(); mkdirs() }
    private val files = File(home, "files").apply { mkdirs() }; private val here = File(home, "no_backup").apply { mkdirs() }
    private val career = File(files, "career.json"); private val half = File(files, "career.json.new"); private val keep = File(here, "keep.json"); private val page = File(home, "app_webview")
    private val dir = File(here, "loop")
    /** Another one each time, as in a process that has just started. */
    private fun aside() = Aside(dir, listOf(career, half, keep, page))
    private fun mine() { career.writeText("mine"); keep.writeText("key"); File(page, "Default").mkdirs(); File(page, "Default/memory").writeText("of the page") }
    private fun assertMine() { assertEquals("mine", career.readText()); assertFalse(half.exists()); assertEquals("key", keep.readText()); assertEquals("of the page", File(page, "Default/memory").readText()); assertFalse(dir.exists()); assertFalse(aside().on) }
    /** What a test leaves behind. */
    private fun play() { career.writeText("of the test"); half.writeText("half of the test"); keep.writeText("{}"); File(page, "Default").mkdirs(); File(page, "Default/memory").writeText("of the test"); File(page, "more").writeText("x") }

    @After fun clean() { home.deleteRecursively() }

    @Test fun putAsideAndBack() { mine(); assertTrue(aside().take()); assertTrue(aside().on); for (f in listOf(career, half, keep, page)) assertFalse(f.name, f.exists()); play(); aside().back(); assertMine() }

    @Test fun aNewPhoneIsNewAgain() { assertTrue(aside().take()); assertTrue(aside().on); play(); aside().back(); for (f in listOf(career, half, keep, page, dir)) assertFalse(f.name, f.exists()) }

    @Test fun aSecondTestDoesNotTakeTheFirstForHim() { mine(); assertTrue(aside().take()); play(); assertTrue("the first one was stopped", aside().take()); assertFalse(career.exists()); play(); aside().back(); assertMine() }

    @Test fun nothingToPutBack() { mine(); aside().back(); assertMine() }

    /** Stopped at every step of putting aside, and of putting back. */
    @Test fun stoppedInTheMiddle() {
        for (n in 0..4) for (played in listOf(false, true)) {
            home.deleteRecursively(); files.mkdirs(); here.mkdirs(); mine(); dir.mkdirs(); File(dir, "list").writeText("career.json\nkeep.json\napp_webview")
            for (f in listOf(career, keep, page).take(n)) assertTrue(f.renameTo(File(dir, f.name))); if (played && n == 3) play()
            aside().back(); assertMine()
        }
        for (n in 0..3) { home.deleteRecursively(); files.mkdirs(); here.mkdirs(); mine(); assertTrue(aside().take()); play(); for (f in listOf(career, keep, page).take(n)) { f.deleteRecursively(); assertTrue(File(dir, f.name).renameTo(f)) }; aside().back(); assertMine() }
    }

    /** Without its list what is in the folder comes back all the same, and what is in doubt is left alone. */
    @Test fun withoutTheList() { mine(); assertTrue(aside().take()); assertTrue(File(dir, "list").delete()); half.writeText("whose?"); aside().back(); assertEquals("mine", career.readText()); assertEquals("whose?", half.readText()); assertFalse(dir.exists()) }

    /** Where nothing can be written nobody plays, and nothing has moved. */
    @Test fun aFullDisk() { mine(); dir.parentFile!!.let { File(it, "loop").writeText("a file in the place of the folder") }; assertFalse(aside().take()); assertEquals("mine", career.readText()); assertEquals("key", keep.readText()); assertTrue(page.isDirectory) }
}
