package oath.ring

import org.json.JSONObject

/** Whoever has been asked something answers here, once. A second answer is lost. */
internal class Answer(private val send: (JSONObject?, Refusal?) -> Unit) {
    var done = false; private set
    fun ok(r: JSONObject = JSONObject()) { if (!done) { done = true; send(r, null) } }
    fun no(code: Code, msg: String = "") { if (!done) { done = true; send(null, Refusal(code, msg)) } }
}

/** Takes every question of the page to whoever can answer, and every event of the app to the page. Everything here happens on the main thread. */
internal class Router(private val note: (String) -> Unit = {}) {
    private val ops = HashMap<String, (JSONObject, Answer) -> Unit>()
    private val seen = LinkedHashSet<Long>()          // ids already taken from this page: each is answered once
    private val line = ArrayDeque<Pair<String, String>>() // events that came before app.hello
    private var page: ((String) -> Unit)? = null

    /** The page has said hello, and has not gone away since. */
    val open: Boolean get() = page != null

    fun on(op: String, f: (JSONObject, Answer) -> Unit) { ops[op] = f }

    /** A text from the page; back: the way to that very page. */
    fun take(text: String?, back: (String) -> Unit) {
        val m = Envelope.read(text) ?: return note("a text that is not a question")
        if (m.op == HELLO) { seen.clear(); page = null }
        if (m.id != 0L) { if (!seen.add(m.id)) return note("${m.op}: ${m.id} again"); if (seen.size > KEPT) seen.remove(seen.first()) }
        val answer = Answer { r, e -> if (e != null) note("${m.op}: ${e.code.word} ${e.message}"); if (m.id != 0L) back(if (e == null) Envelope.ok(m.id, r!!) else Envelope.no(m.id, e.code, e.message.orEmpty())) }
        val f = ops[m.op]
        if (f == null) answer.no(if (m.op.isEmpty()) Code.BAD else Code.UNSUPPORTED, m.op)
        else try { f(m.a, answer) } catch (e: Refusal) { answer.no(e.code, e.message.orEmpty()) } catch (e: Exception) { answer.no(Code.INTERNAL, e.toString()) }
        if (m.op == HELLO) { page = back; while (line.isNotEmpty()) back(line.removeFirst().second) }
    }

    /** Something has happened. Before the page has said hello it waits; of what is only a state the last one is enough. */
    fun tell(ev: String, d: JSONObject = JSONObject()) {
        val text = Envelope.event(ev, d); page?.let { return it(text) }
        if (ev in STATES) line.removeAll { it.first == ev }
        line.addLast(ev to text); if (line.size > KEPT) line.removeFirst()
    }

    /** The page is going, or has gone: what happens from now on is for the next one. */
    fun leave() { page = null }

    private companion object { const val HELLO = "app.hello"; const val KEPT = 500; val STATES = setOf("app.insets", "ads.banner") }
}
