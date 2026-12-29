package oath.ring

import oath.ring.Fit.Step.AGAIN
import oath.ring.Fit.Step.ENOUGH
import oath.ring.Fit.Step.PUSH
import oath.ring.Fit.Step.RIGHT
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class RulesTest {
    @Test fun theReceipt() {
        val r = Rules.receipt("abc.AO-J1\"x", "gems_starter")!!; val g = JSONObject(r).getJSONObject("google")
        assertEquals(1, JSONObject(r).length()); assertEquals(2, g.length()); assertEquals("abc.AO-J1\"x", g.getString("token")); assertEquals("gems_starter", g.getString("sku"))
        assertNull("longer than the server takes", Rules.receipt("x".repeat(20_000), "gems_starter")); val most = 20_000 - Rules.receipt("", "a")!!.length; assertEquals(20_000, Rules.receipt("x".repeat(most), "a")!!.length); assertNull(Rules.receipt("x".repeat(most + 1), "a"))
    }

    @Test fun names() {
        for (s in listOf("gems_starter", "noads", "pk_casa", "k2")) assertTrue(s, Rules.sku(s)); for (s in listOf("", "Gems", "gems starter", "com.example.gems", "a".repeat(41), "gems\n", "è")) assertFalse(s, Rules.sku(s))
        assertTrue(Rules.uuid("3f2504e0-4f89-41d3-9a0c-0305e82c3301")); for (s in listOf("", "3f2504e0", "3f2504e0-4f89-41d3-9a0c-0305e82c330", "3f2504e0-4f89-41d3-9a0c-0305e82c3301 ", "nino@example.org")) assertFalse(s, Rules.uuid(s))
        val id = "0123456789abcdef01234567"; assertTrue(Rules.proof("$id.$id")); for (s in listOf(id, "$id.$id.$id", "$id.${id}0", "$id:$id", "$id.$id&x=1")) assertFalse(s, Rules.proof(s))
    }

    @Test fun addresses() {
        for (u in listOf("https://example.org", "https://example.org/", "https://example.org/a/b?c=d&e=%20#f", "https://a.example.org:8443/x")) assertTrue(u, Rules.url(u))
        for (u in listOf("", "http://example.org", "javascript:alert(1)", "https://", "https:///x", "https://user@example.org", "https://user:pw@example.org/", "https://example.org/a b", "https://example.org\\@evil.org", "intent://x#Intent;end", "market://details?id=x", "https://example.org/\"x", "https://example.org/<x>", " https://example.org", "HTTPS://example.org", "https://example.org/" + "a".repeat(2000))) assertFalse(u.take(60), Rules.url(u))
    }

    @Test fun theAgeOfTheWebView() {
        assertEquals(113, Rules.chromium("Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UQ1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/113.0.5672.136 Mobile Safari/537.36"))
        assertEquals(52, Rules.chromium("Mozilla/5.0 (Linux; Android 7.0; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/52.0.2743.100 Mobile Safari/537.36")); assertEquals(0, Rules.chromium("")); assertEquals(0, Rules.chromium("Chrome/"))
    }

    @Test fun anAdGetsOld() { assertTrue(Rules.fresh(1000, 1000)); assertTrue(Rules.fresh(0, 55 * 60_000L - 1)); assertFalse(Rules.fresh(0, 55 * 60_000L)); assertFalse("the clock went back", Rules.fresh(1000, 999)) }

    @Test fun howHot() { assertEquals(listOf(0, 1, 2, 3, 3, 3, 3), (0..6).map(Rules::heat)); assertEquals("a number that nobody has written about", 0, Rules.heat(-1)) }

    @Test fun onlyWhatChangesAndNotTooOften() {
        val c = Calm<Int>(); c.knows(0); assertEquals("the page has found it by itself", -1L, c.ask(0, 5000)); assertEquals("the first change goes out at once", 0L, c.ask(2, 5000)); assertEquals(-1L, c.ask(2, 5001))
        assertEquals("the next one has to wait", 700L, c.ask(3, 5300)); assertEquals("gone up and come back: nothing to say", -1L, c.ask(2, 5600)); assertEquals("only the last one", 0L, c.ask(1, 6000)); assertEquals(1000L, c.ask(0, 6000)); assertEquals(0L, c.ask(0, 60_000))
        val d = Calm<Int>(); assertEquals("nobody has said anything yet", 0L, d.ask(0, 0)); d.knows(3); assertEquals(-1L, d.ask(3, 1)); assertEquals("a page that has started again does not bring forward the next one", 990L, d.ask(1, 10))
    }

    @Test fun whatTheStatisticsTake() {
        for (s in listOf("fight_end", "a", "a1")) assertTrue(s, Rules.word(s)); for (s in listOf("", "1a", "_a", "Fight", "fight end", "firebase_x", "google_x", "ga_x", "a".repeat(41))) assertFalse(s, Rules.word(s)); assertFalse(Rules.word("a".repeat(25), 24))
        val v = Rules.values(JSONObject("""{"round":3,"time":2.5,"how":"ko","won":true,"list":[1],"none":null,"Bad":1,"google_x":1}""")); assertEquals(mapOf("round" to 3L, "time" to 2.5, "how" to "ko", "won" to 1L), v)
        assertEquals(100, (Rules.values(JSONObject().put("t", "x".repeat(500)))["t"] as String).length); assertEquals(25, Rules.values(JSONObject().apply { repeat(60) { put("k$it", it) } }).size)
    }

    @Test fun afterThreeFallsItStops() {
        val f = Falls(); assertTrue(f.again(0)); assertTrue(f.again(10_000)); assertFalse(f.again(20_000)); f.forget(); assertTrue(f.again(21_000))
        val g = Falls(); for (t in 0L..600_000L step 40_000L) assertTrue("now and then is not a fault", g.again(t))
    }

    /** Only what has happened in front of somebody makes the next picture lighter. */
    @Test fun whatTheNextPageHearsOfIt() {
        assertEquals("crash", Falls.word(true, 60_000)); assertEquals("the system wanted the memory", "memory", Falls.word(false, 60_000)); for (crash in listOf(true, false)) { assertNull("nobody was looking", Falls.word(crash, null)); assertNull("stopped before he came back", Falls.word(crash, 2_999)); assertNotNull(Falls.word(crash, 3_000)) }
    }

    // ---- the page as wide as its view -------------------------------------------------------------------
    private fun Fit.see(vararg pages: Int, px: Int = 320, density: Float = 1f) = pages.map { look(it, px, density) }

    @Test fun aPageOfTheRightWidthIsLeftAlone() {
        val f = Fit(); assertEquals(listOf(AGAIN, RIGHT), f.see(320, 320)); assertEquals("it was never touched", 0, f.kept)
        for (page in 410..412) assertEquals("1080 pixels at 420 dpi are 411.4 dp: $page", listOf(AGAIN, RIGHT), Fit().see(page, page, px = 1080, density = 2.625f)); assertEquals(listOf(AGAIN, PUSH), Fit().see(413, 413, px = 1080, density = 2.625f))
        for (page in 408..413) assertEquals("where a pixel is two dp: $page", listOf(AGAIN, RIGHT), Fit().see(page, page, px = 200, density = 78 / 160f)); assertEquals(listOf(AGAIN, PUSH), Fit().see(414, 414, px = 200, density = 78 / 160f))
        assertEquals("right, wrong, right: not twice in a row", listOf(AGAIN, AGAIN, AGAIN, RIGHT), Fit().see(320, 457, 320, 320))
    }

    @Test fun aPageThatHasKeptTheWidthOfBeforeIsPushed() {
        val f = Fit(); assertEquals("the run in which it was found", listOf(AGAIN, PUSH, AGAIN, RIGHT), f.see(457, 457, 320, 320)); assertEquals(457, f.kept)
        val g = Fit(); assertEquals("the web view hears of the new density only later: pushed again, not at every look", listOf(AGAIN, PUSH, AGAIN, PUSH, AGAIN, PUSH, AGAIN, RIGHT), g.see(457, 457, 456, 456, 457, 457, 320, 320)); assertEquals("what it had kept is what it had at the beginning", 457, g.kept)
        assertEquals("narrower than its view is wrong too", listOf(AGAIN, PUSH), Fit().see(640, 640, px = 400, density = 0.5f))
        val h = Fit(3); assertEquals("a web view that never listens is not pushed for ever", 3, h.see(*IntArray(7) { 457 }).count { it == PUSH }); assertEquals(ENOUGH, h.see(457).last())
    }

    @Test fun whatIsStillMovingIsLeftAlone() {
        val f = Fit(); assertEquals("a phone that is being opened: first the density, then the pixels, then the page", listOf(AGAIN, AGAIN, AGAIN, AGAIN, RIGHT), listOf(f.look(411, 1080, 2.8125f), f.look(411, 2208, 2.8125f), f.look(841, 2208, 2.8125f), f.look(785, 2208, 2.8125f), f.look(785, 2208, 2.8125f))); assertEquals(0, f.kept)
        val g = Fit(); assertEquals("a page that is loading does not know, a view that has not been laid out neither", listOf(AGAIN, AGAIN, AGAIN), g.see(0, 0) + g.see(457, px = 0)); assertEquals("and what was seen before does not count", listOf(AGAIN, AGAIN, AGAIN, PUSH), g.see(457, 0, 457, 457))
    }
}
