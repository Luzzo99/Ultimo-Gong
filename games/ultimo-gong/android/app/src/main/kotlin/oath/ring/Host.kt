package oath.ring

import org.json.JSONArray
import org.json.JSONObject

/** What the page finds before any script of its own: docs/PONTE.md, chapter 1. */
internal object Host {
    /** The app does not start with blood: whoever wants it turns it on. It counts only for careers that have never said anything about it. */
    val DEFAULTS: Map<String, Any> = mapOf("blood" to false)

    /** heat: null on a phone that cannot say it, and then there is no such name. fell: how the page before has ended, if it has gone while somebody was looking; otherwise there is no such name. */
    fun about(app: JSONObject, caps: Collection<String>, keep: Map<String, String>, save: String?, insets: JSONObject, heat: JSONObject? = null, fell: String? = null): JSONObject = JSONObject()
        .put("v", Envelope.V).put("platform", "android").put("app", app).put("caps", JSONArray(caps)).put("keep", JSONObject(keep))
        .put("save", save ?: JSONObject.NULL).put("insets", insets).put("defaults", JSONObject(DEFAULTS)).put("heat", heat).put("fell", fell)
    fun heat(k: Int, low: Boolean): JSONObject = JSONObject().put("k", k).put("low", low)

    /** The script that says it. Everything in it is data: a text of the save can neither end the script nor add anything to it. */
    fun script(about: JSONObject): String = "if(window.top===window)window.__oathHost=" + about.toString().replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029") + ";"

    /** For a web view that cannot run a script before the page: the script goes into the page, before any other. */
    fun into(html: String, script: String): String { val i = (HEAD.find(html) ?: TYPE.find(html))?.range?.last?.plus(1) ?: 0; return html.substring(0, i) + "<script>$script</script>" + html.substring(i) }
    private val HEAD = Regex("<head(\\s[^>]*)?>", RegexOption.IGNORE_CASE); private val TYPE = Regex("<!doctype[^>]*>", RegexOption.IGNORE_CASE)

    /** What kind of file it is. Without the right one a module does not start. */
    fun kind(path: String): String = when (path.substringAfterLast('.', "").lowercase()) {
        "html" -> "text/html"; "js", "mjs" -> "text/javascript"; "css" -> "text/css"; "json" -> "application/json"; "webmanifest" -> "application/manifest+json"
        "png" -> "image/png"; "webp" -> "image/webp"; "jpg", "jpeg" -> "image/jpeg"; "svg" -> "image/svg+xml"; "woff2" -> "font/woff2"; "txt" -> "text/plain"; "wasm" -> "application/wasm"
        else -> "application/octet-stream"
    }
    fun isText(kind: String): Boolean = kind.startsWith("text/") || kind.endsWith("json") || kind.endsWith("+xml")

    /** The file in the app for a path of the page, or null for a path that wants to go somewhere else. */
    fun file(path: String): String? { val p = path.trimStart('/').ifEmpty { "index.html" }; return if (p.split('/').any { it.isEmpty() || it.startsWith('.') } || '\\' in p || '\u0000' in p) null else p }
}
