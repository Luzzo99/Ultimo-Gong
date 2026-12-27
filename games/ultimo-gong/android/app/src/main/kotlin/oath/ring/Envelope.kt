package oath.ring

import org.json.JSONException
import org.json.JSONObject

/** The error codes of docs/PONTE.md. */
internal enum class Code { OFFLINE, NOFILL, BUSY, CANCELLED, CONSENT, UNAVAILABLE, UNSUPPORTED, BAD, TIMEOUT, INTERNAL; val word = name.lowercase() }

/** Something that cannot be done, with the code the page is told. */
internal class Refusal(val code: Code, message: String = "") : Exception(message)

/** What the page asks. id 0: it does not want an answer. */
internal class Ask(val id: Long, val op: String, val a: JSONObject)

/** The envelope of docs/PONTE.md: one JSON text, both ways. */
internal object Envelope {
    const val V = 1
    /** A career may be 200,000 bytes long, and every quote in it takes a backslash. Nothing longer is even read. */
    const val MAX = 600_000
    private const val LAST = 9007199254740991 // Number.MAX_SAFE_INTEGER

    /** Null: it is not a question, and there is nobody to answer. A question that can be answered but not understood is a refusal: see [Router]. */
    fun read(text: String?): Ask? {
        if (text == null || text.length > MAX || !Strict.isObject(text)) return null
        val m = try { JSONObject(text) } catch (_: JSONException) { return null }
        val id = whole(m.opt("id")) ?: return null
        val op = m.opt("op") as? String
        return Ask(id, if (whole(m.opt("v")) == V.toLong() && op != null && op.length in 1..40) op else "", m.optJSONObject("a") ?: JSONObject())
    }

    private fun whole(x: Any?): Long? = (x as? Number)?.toDouble()?.takeIf { it in 0.0..LAST.toDouble() && it % 1.0 == 0.0 }?.toLong()

    fun ok(id: Long, r: JSONObject): String = JSONObject().put("v", V).put("id", id).put("ok", true).put("r", r).toString()
    fun no(id: Long, code: Code, msg: String): String = JSONObject().put("v", V).put("id", id).put("ok", false).put("e", JSONObject().put("code", code.word).put("msg", msg.take(300))).toString()
    fun event(name: String, d: JSONObject): String = JSONObject().put("v", V).put("ev", name).put("d", d).toString()
}

/** The JSON of the standard and nothing else: the reader inside Android also takes texts that a page would refuse, cut in half or with something after the end. */
internal object Strict {
    fun isObject(text: String): Boolean = Reader(text).run { space(); at < text.length && text[at] == '{' && value(0) && run { space(); at == text.length } }

    private class Reader(val s: String) {
        var at = 0
        fun space() { while (at < s.length && (s[at] == ' ' || s[at] == '\n' || s[at] == '\r' || s[at] == '\t')) at++ }
        private fun eat(c: Char): Boolean { space(); if (at < s.length && s[at] == c) { at++; return true }; return false }
        private fun word(w: String): Boolean = s.startsWith(w, at).also { if (it) at += w.length }

        fun value(deep: Int): Boolean {
            space(); if (at >= s.length || deep > 60) return false
            return when (s[at]) {
                '{' -> list('}', deep) { string() && eat(':') && value(deep + 1) }
                '[' -> list(']', deep) { value(deep + 1) }
                '"' -> string()
                't' -> word("true"); 'f' -> word("false"); 'n' -> word("null")
                else -> number()
            }
        }
        private inline fun list(end: Char, deep: Int, one: () -> Boolean): Boolean {
            at++; if (eat(end)) return true
            while (true) { space(); if (!one()) return false; if (eat(end)) return true; if (!eat(',')) return false }
        }
        private fun string(): Boolean {
            if (at >= s.length || s[at] != '"') return false; at++
            while (at < s.length) when (val c = s[at++]) {
                '"' -> return true
                '\\' -> { if (at >= s.length) return false; when (s[at++]) { '"', '\\', '/', 'b', 'f', 'n', 'r', 't' -> {}; 'u' -> { if (at + 4 > s.length || (at until at + 4).any { !hex(s[it]) }) return false; at += 4 }; else -> return false } }
                else -> if (c < ' ') return false
            }
            return false
        }
        private fun hex(c: Char) = c in '0'..'9' || c in 'a'..'f' || c in 'A'..'F'
        private fun digits(): Boolean { val from = at; while (at < s.length && s[at] in '0'..'9') at++; return at > from }
        private fun number(): Boolean {
            if (s[at] == '-') at++; if (at < s.length && s[at] == '0') at++ else if (!digits()) return false
            if (at < s.length && s[at] == '.') { at++; if (!digits()) return false }
            if (at < s.length && (s[at] == 'e' || s[at] == 'E')) { at++; if (at < s.length && (s[at] == '+' || s[at] == '-')) at++; if (!digits()) return false }
            return true
        }
    }
}
