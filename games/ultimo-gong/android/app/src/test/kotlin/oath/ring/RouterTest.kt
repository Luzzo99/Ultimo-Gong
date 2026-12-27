package oath.ring

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RouterTest {
    private val out = ArrayList<JSONObject>(); private val notes = ArrayList<String>()
    private val page: (String) -> Unit = { out += JSONObject(it) }
    private val router = Router { notes += it }.apply { on("app.hello") { _, r -> r.ok(JSONObject().put("keyboard", false)) } }
    private fun ask(id: Int, op: String, a: String = "{}", to: (String) -> Unit = page) = router.take("""{"v":1,"id":$id,"op":"$op","a":$a}""", to)
    private fun codes() = out.map { if (it.has("ev")) it.getString("ev") else if (it.getBoolean("ok")) "ok${it.getInt("id")}" else it.getJSONObject("e").getString("code") + it.getInt("id") }

    @Test fun oneAnswerForEachQuestion() {
        var kept: Answer? = null; router.on("ads.show") { _, r -> kept = r }
        ask(1, "ads.show"); assertEquals(emptyList<String>(), codes())
        ask(1, "ads.show"); kept!!.apply { ok(JSONObject().put("shown", true)); ok(); no(Code.BUSY) }
        assertEquals(listOf("ok1"), codes()); assertTrue(out[0].getJSONObject("r").getBoolean("shown"))
        ask(1, "ads.show"); assertEquals("the same number again", 1, out.size)
    }

    @Test fun nobodyKnowsHowToDoIt() { ask(1, "app.fly"); router.take("""{"v":9,"id":2,"op":"app.hello"}""", page); router.take("ciao", page); assertEquals(listOf("unsupported1", "bad2"), codes()); assertFalse(router.open) }

    @Test fun aRefusalAndAFall() {
        router.on("a") { _, _ -> throw Refusal(Code.CONSENT) }; router.on("b") { _, _ -> error("boom") }; router.on("c") { a, _ -> a.getString("missing") }; router.on("d") { _, r -> r.ok(); error("after") }
        ask(1, "a"); ask(2, "b"); ask(3, "c"); ask(4, "d"); assertEquals(listOf("consent1", "internal2", "internal3", "ok4"), codes())
    }

    @Test fun zeroWantsNoAnswer() { var n = 0; router.on("app.haptic") { _, r -> n++; r.ok() }; ask(0, "app.haptic"); ask(0, "app.haptic"); ask(0, "app.fly"); assertEquals(2, n); assertEquals(0, out.size) }

    @Test fun eventsWaitForHello() {
        router.tell("app.pause"); router.tell("app.insets", JSONObject().put("t", 1)); router.tell("app.resume"); router.tell("app.insets", JSONObject().put("t", 2)); assertEquals(0, out.size)
        ask(1, "app.hello"); assertEquals("the answer first, then what was waiting; of the edges only the last", listOf("ok1", "app.pause", "app.resume", "app.insets"), codes()); assertEquals(2, out.last().getJSONObject("d").getInt("t"))
        router.tell("app.back"); assertEquals("app.back", codes().last())
    }

    @Test fun aNewPageStartsFromOne() {
        val old = ArrayList<String>(); var kept: Answer? = null; router.on("store.buy") { _, r -> kept = r }
        ask(1, "app.hello") { old += it }; ask(2, "store.buy") { old += it }; router.leave(); assertFalse(router.open); router.tell("store.update"); assertEquals(1, old.size)
        ask(1, "app.hello"); assertTrue(router.open); assertEquals(listOf("ok1", "store.update"), codes())
        ask(2, "store.buy"); kept!!.ok(); assertEquals("the new page asks with the numbers of the old one", listOf("ok1", "store.update", "ok2"), codes()); assertEquals(1, old.size)
    }

    @Test fun aHelloWithoutLeavingIsANewPageToo() { val old = ArrayList<String>(); ask(1, "app.hello") { old += it }; ask(1, "app.hello"); router.tell("app.back"); assertEquals(1, old.size); assertEquals(listOf("ok1", "app.back"), codes()) }

    @Test fun theLineHasAnEnd() { repeat(5000) { router.tell("store.update", JSONObject().put("n", it)) }; ask(1, "app.hello"); assertEquals(501, out.size); assertEquals(4999, out.last().getJSONObject("d").getInt("n")) }
}
