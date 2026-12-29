package oath.ring

import java.io.File
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SaveStoreTest {
    private val dir = File.createTempFile("oath", "").also { it.delete(); it.mkdirs() }
    private val file = File(dir, "career.json"); private val half = File(dir, "career.json.new")
    private val saves = SaveStore(dir)
    @After fun clean() { dir.deleteRecursively() }
    private fun save(born: Long = 5, n: Int = 1, after: Long = 0, id: String = "p_nino", fights: Int = 0, beaten: Int = 0, won: Int = 0) = """{"v":2,"id":"$id","born":$born,"n":$n,"after":$after,"fights":$fights,"beaten":[${List(beaten) { "\"b$it\"" }.joinToString()}],"won":[${List(won) { "\"w$it\"" }.joinToString()}]}"""

    @Test fun writtenAndRead() { assertNull(saves.load()); val s = save(n = 3).dropLast(1) + ""","name":"Nicolò «Ñ» 🥊"}"""; assertTrue(saves.store(s)); assertEquals(s, saves.load()); assertEquals(s, SaveStore(dir).load()); assertFalse(half.exists()) }

    @Test fun onlyACareerIsWritten() {
        assertTrue(saves.store(save())); for (t in listOf("", "null", "[]", "{", "ciao", save().dropLast(1), save() + "x")) assertFalse(t, saves.store(t)); assertEquals(save(), saves.load())
    }

    /** The limit is in bytes and is the same as on the iPhone: fewer than 200,000. */
    @Test fun theLimit() {
        fun long(bytes: Int, c: String = "x") = """{"a":"${c.repeat((bytes - 8) / c.toByteArray().size)}"}""".let { it + " ".repeat(bytes - it.toByteArray().size) }
        assertTrue(saves.store(long(199_999))); assertEquals(199_999, saves.load()!!.length); assertFalse(saves.store(long(200_000))); assertTrue(saves.store(long(199_999, "è"))); assertFalse("counted in bytes, not in letters", saves.store(long(200_000, "è")))
    }

    /** No room, here a folder that cannot be made: the page has to hear it, because it tells the player (MainActivity answers «internal»). The same as testWhatIsNotWrittenIsSaid on the iPhone. */
    @Test fun whatIsNotWrittenIsSaid() { file.writeText("x"); val nowhere = SaveStore(File(file, "in")); assertFalse(nowhere.store(save(n = 3))); assertNull(nowhere.load()); assertTrue(file.delete()); assertTrue("there is room again", nowhere.store(save(n = 3))); assertEquals(save(n = 3), nowhere.load()) }

    @Test fun aSpoiledFileIsNoCareer() { file.writeText("{\"v\":2,"); assertNull(saves.load()); file.writeText(""); assertNull(saves.load()); file.writeBytes(ByteArray(300_000) { 'x'.code.toByte() }); assertNull(saves.load()) }

    @Test fun stoppedHalfWay() {
        file.writeText(save(n = 4)); half.writeText(save(n = 5).dropLast(9)); assertEquals("half of it is thrown away", save(n = 4), saves.load()); assertFalse(half.exists())
        half.writeText(save(n = 5)); assertEquals("whole, and only not in its place yet", save(n = 5), saves.load())
        half.writeText(save(n = 3)); assertEquals(save(n = 4), saves.load())
        file.delete(); assertEquals(save(n = 3), saves.load()); assertTrue(saves.store(save(n = 6))); assertEquals(save(n = 6), saves.load())
    }

    /** The same as testCareerNeverGoesBack on the iPhone. */
    @Test fun theSameCareerNeverGoesBack() {
        assertTrue(saves.store(save(n = 8, fights = 6))); assertFalse("a page that began from an older copy", SaveStore(dir).store(save(n = 3))); assertEquals(save(n = 8, fights = 6), saves.load())
        assertTrue(saves.store(save(n = 8, fights = 7))); assertTrue(saves.store(save(n = 9))); assertTrue("begun again", saves.store(save(born = 6, n = 1))); assertEquals(save(born = 6, n = 1), saves.load())
        assertTrue("nothing was here", SaveStore.goesOn(null, save())); assertTrue("the first versions do not say when", SaveStore.goesOn(save(born = 0, n = 8), save(born = 0, n = 1))); assertTrue(SaveStore.goesOn("{}", "{}"))
    }

    /** Of two careers, the same answers as farther() in web/src/career.js. */
    @Test fun theOneThatGoesFarther() {
        fun best(a: String, b: String) = if (SaveStore.farther(a, b) === a) "a" else "b"
        assertEquals("b", best(save(n = 1), save(n = 2))); assertEquals("a", best(save(n = 2), save(n = 1))); assertEquals("a", best(save(n = 2), save(n = 2, fights = 9)))
        assertEquals("he has started again", "a", best(save(born = 9, after = 5), save(born = 5, n = 80, fights = 30))); assertEquals("b", best(save(born = 5, n = 80, fights = 30), save(born = 9, after = 5)))
        assertEquals("two careers", "b", best(save(born = 5, fights = 3), save(born = 9, fights = 4))); assertEquals("a", best(save(born = 5, beaten = 1), save(born = 9, fights = 99))); assertEquals("b", best(save(born = 5, beaten = 1), save(born = 9, won = 2)))
        assertEquals("nothing done yet", "b", best(save(born = 0, id = ""), save(born = 0))); assertEquals("a", best("{}", "{}")); assertEquals("odd things count as nothing", "b", best("""{"born":"5","n":[],"fights":null}""", save(born = 5)))
    }

    @Test fun notes() {
        val f = File(dir, "sub/keep.json"); val a = Notes(f); assertFalse(a.old); assertNull(a["token"]); a["token"] = "x\"y"; assertTrue(a.old); assertEquals("x\"y", Notes(f)["token"]); assertTrue(Notes(f).old)
        a["token"] = null; assertNull(Notes(f)["token"]); assertTrue(Notes(f).old); f.writeText("{"); assertNull(Notes(f)["token"])
        val g = Notes(File(dir, "g.json")); g.flush(); assertTrue("asked, and there was nothing", Notes(File(dir, "g.json")).old); assertEquals("{}", JSONObject(File(dir, "g.json").readText()).toString())
    }
}
