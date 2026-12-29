package oath.ring

import java.util.Locale
import kotlin.math.roundToInt
import org.json.JSONObject

/** The three tests of docs/TELEFONI-VERI.md. seconds: how long is fought, all: together with the pages between one fight and the next; limit: within how many seconds it is over in any case, long before the five minutes (fifteen for the third) after which nobody waits any more. */
internal enum class Scene(val title: String, val hall: String, val place: String, val seconds: Int, val all: Boolean, val limit: Int) {
    ONE("Un incontro", "porto", "Porto Vecchio, una sala come tante", 120, false, 240),
    HEAVY("La sala più pesante", "usa", "New York, la più grande, con tutto il suo pubblico", 90, false, 220),
    LONG("Dieci minuti di fila", "porto", "Porto Vecchio, una sala come tante", 600, true, 780);

    companion object { fun of(n: Int): Scene? = entries.getOrNull(n - 1) }
}

/**
 * What a test has found: a page for whoever reads Italian and not figures, and under it the same figures as JSON, for whoever has made the game. All of it comes from one object, which Loop.kt fills as it goes on: so it can be written at any
 * moment, and a test that somebody stops half way leaves what it knew.
 */
internal object Sheet {
    fun whole(j: JSONObject): String = "${text(j)}\n\nPER CHI HA FATTO IL GIOCO: gli stessi numeri, in JSON\n$j\n"

    fun text(j: JSONObject): String = buildString {
        fun part(title: String, lines: List<String?>) { val l = lines.filterNotNull(); if (l.isNotEmpty()) { append("\n\n").append(title); for (x in l) append('\n').append(x) } }
        val phone = j.optJSONObject("phone") ?: JSONObject(); val fake = phone.optBoolean("virtual"); val scene = Scene.of(j.optInt("n")); val missing = j.optJSONArray("missing")
        append("OATH OF THE RING · prova su un telefono ").append(if (fake) "simulato" else "vero").append("\nProva ${j.optInt("n")} di ${Scene.entries.size}").append(scene?.let { ", «${it.title}»" }.orEmpty()).append(": ")
        append(when { !j.optBoolean("over") -> "ancora in corso dopo ${time(j.optDouble("took", 0.0))}. Questi sono i numeri fino a qui."; missing != null && missing.length() > 0 -> "non è arrivata alla fine, si è fermata dopo ${time(j.optDouble("took", 0.0))}."; else -> "finita, in ${time(j.optDouble("took", 0.0))}." })
        if (missing != null) for (i in 0 until missing.length()) append("\nChe cosa è mancato: ").append(missing.optString(i)).append('.')
        if (fake) append("\nAttenzione: un telefono simulato disegna senza una vera scheda grafica. Le sue immagini al secondo non dicono niente di un telefono vero.")

        fun times(k: String) = j.optInt(k).takeIf { it > 0 }?.let { if (it == 1) "una volta" else "$it volte" }
        part("RISULTATO", listOf(verdict(j), slower(j), warm(j), times("falls")?.let { "Durante la prova la pagina del gioco è caduta $it ed è ripartita da sola: di solito è la memoria che non basta." },
            times("cuts")?.let { "Durante la prova il telefono ha tolto la grafica al gioco $it, e in quei momenti sullo schermo non si muove niente: di solito è la memoria che non basta. Quel tempo non è contato nelle immagini al secondo." }))
        part("IL TELEFONO", listOf(
            "Modello: ${listOf(phone.word("maker"), phone.word("model")).filterNotNull().joinToString(" ").ifEmpty { "non dichiarato" }}${phone.word("device")?.let { " ($it)" }.orEmpty()}",
            "Processore: ${phone.word("chip") ?: "il telefono non lo dice${phone.word("board")?.let { " (scheda: $it)" }.orEmpty()}"}${phone.num("cores")?.let { ", ${it.toInt()} nuclei" }.orEmpty()}",
            phone.num("ram")?.let { "Memoria: ${n(it / 1024)} GB" }, phone.word("android")?.let { "Android: $it (API ${phone.optInt("api")})" }, "Pagina web di sistema (WebView): ${phone.word("webview") ?: "non trovata"}", j.optJSONObject("env")?.word("gpu")?.let { "Scheda grafica: $it" }, j.word("game")?.let { "Versione del gioco: $it" }))

        j.optJSONObject("start")?.let { s -> part(if (s.optBoolean("cold", true)) "L'APERTURA, in secondi da quando l'app parte" else "L'APERTURA, in secondi dall'inizio di questa prova (l'app era già accesa per la prova di prima)", listOf(
            s.num("hello")?.let { "La pagina risponde dopo ${n(it)}" }, s.num("title")?.let { "Il titolo dopo ${n(it)}" }, s.num("menu")?.let { "Il menu dopo ${n(it)}" }, j.optJSONObject("fight")?.num("load")?.let { "Per preparare un incontro, dal menu al ring: ${n(it / 1000)} (il manifesto dei due pugili resta comunque 2 secondi e mezzo)" })) }
        part("IL MENU", listOf(j.optJSONObject("menu")?.let(::pictures)))
        j.optJSONObject("fight")?.let { f -> part("L'INCONTRO (${scene?.place.orEmpty()})", listOf(f.optJSONObject("count")?.let(::pictures), j.optJSONObject("detail")?.let { "Immagine disegnata al ${it.optInt("scale")}% della misura piena, dettaglio ${it.optInt("tier")} su 4" }, f.optJSONArray("done")?.length()?.takeIf { it > 0 }?.let { "Incontri finiti prima di questo: $it" })) }
        part("MINUTO PER MINUTO", minutes(j))
        val a = j.optJSONObject("before"); val z = j.optJSONObject("after")
        fun both(name: String, k: String, f: (Double) -> String): String? { val x = a?.num(k); val y = z?.num(k); return if (x == null && y == null) null else "$name: ${listOfNotNull(x?.let { "${f(it)} all'inizio" }, y?.let { "${f(it)} alla fine" }).joinToString(", ")}" }
        part("MEMORIA E CALORE", listOf(both("Memoria dell'app, senza la pagina del gioco che per Android è un programma a parte", "app") { "${dots(it)} MB" }, both("Memoria libera del telefono", "free") { "${dots(it)} MB" }, both("Memoria usata dai calcoli del gioco", "heap") { "${dots(it)} MB" }, if (z?.optBoolean("scarce") == true) "Alla fine il telefono diceva di avere poca memoria libera." else null,
            both("Calore, come lo dice il telefono", "heat") { heat(it.toInt()) } ?: if (a != null) "Calore: questo telefono non lo dice (lo fa da Android 10 in poi)" else null, both("Temperatura della batteria", "battery") { "${n(it)} gradi" }?.plus(if (z?.optBoolean("plugged") == true) ", con il telefono in carica" else "")))
        j.word("report")?.let { part("IL RAPPORTO DEL GIOCO SULL'ULTIMO INCONTRO", listOf(it)) }
    }

    /** Whether it keeps the pace, in one sentence. The cause only if the report of the game gives one: its lines that begin with an arrow. */
    fun verdict(j: JSONObject): String {
        val c = j.optJSONObject("fight")?.optJSONObject("count"); val fps = c?.num("fps") ?: return "Dell'incontro non ci sono numeri."
        val p = j.optJSONObject("pulse"); val aim = p?.num("aim") ?: j.optJSONObject("env")?.num("aim") ?: 60.0; val want = if (p?.optJSONObject("pace")?.optBoolean("even") == true) 60.0 else minOf(60.0, aim) // sixty is the measure: more, on a faster screen, is a gift; the even thirty it goes down to when it cannot do sixty is not what was wanted
        val low = c.num("low")
        if (fps >= want * 0.95) return "Tiene ${want.roundToInt()} immagini al secondo${if (fps > want * 1.1) ", e su questo schermo, che è più veloce, arriva a ${pics(fps)}" else ""}.${low?.takeIf { it < want * 0.9 }?.let { " Nei momenti peggiori (1 immagine su 50) scende a ${pics(it)}." }.orEmpty()}"
        val why = j.word("report").orEmpty().lines().filter { it.startsWith("→ ") }.map { it.drop(2).trim() }.filterNot { it.startsWith("Tutto regolare") }.take(2)
        return "Fa ${pics(fps)} immagini al secondo, e il gioco ne vorrebbe ${want.roundToInt()}. " + when { why.isNotEmpty() -> "La causa più probabile, secondo il rapporto del gioco: «${why.joinToString(" ")}»"; p != null -> "Il rapporto del gioco non dice perché."; else -> "Il gioco non ha un suo rapporto: ogni immagine è durata più di un quarto di secondo, o l'incontro è stato troppo corto." }
    }

    /** Whether it gets slower as time goes on: the first two minutes and the last two. */
    private fun slower(j: JSONObject): String? {
        val l = list(j).mapNotNull { it.num("fps") }; if (l.size < 4) return null; val a = l.take(2).average(); val z = l.takeLast(2).average()
        return "Nei primi due minuti ${pics(a)} immagini al secondo, negli ultimi due ${pics(z)}: ${if (z < a * 0.9) "con il tempo rallenta." else "con il tempo non rallenta."}"
    }
    private fun warm(j: JSONObject): String? {
        val l = list(j); val top = l.mapNotNull { it.num("heat") }.maxOrNull()?.toInt() ?: return null
        return if (top <= 0) "In tutto questo tempo il telefono non ha mai detto di essere caldo." else "Il telefono ha detto di scaldarsi dal minuto ${l.first { (it.num("heat") ?: 0.0) > 0 }.optInt("m")}, fino a: ${heat(top)}."
    }
    private fun list(j: JSONObject): List<JSONObject> = j.optJSONArray("minutes")?.let { a -> (0 until a.length()).mapNotNull(a::optJSONObject) }.orEmpty()
    private fun minutes(j: JSONObject): List<String> = list(j).map(::minute)
    /** A minute of the long test, on a line of its own: also in the log, as soon as it has gone by. */
    fun minute(m: JSONObject): String = "Minuto ${m.optInt("m")}: " + listOfNotNull(m.num("fps")?.let { "${pics(it)} immagini al secondo" } ?: "nessuna immagine d'incontro", m.num("low")?.let { "${pics(it)} nei momenti peggiori" }, m.num("scale")?.let { "immagine al ${it.toInt()}%, dettaglio ${m.optInt("tier")} su 4" },
        m.num("heat")?.let { "calore: ${heat(it.toInt())}" }, m.num("battery")?.let { "batteria ${n(it)} gradi" }, m.num("app")?.let { "app ${dots(it)} MB" }, m.num("free")?.let { "libera ${dots(it)} MB" }).joinToString("; ")

    private fun pictures(c: JSONObject): String = "${pics(c.optDouble("fps"))} immagini al secondo in ${time(c.optDouble("s", 0.0))}; ${pics(c.optDouble("low"))} nei momenti peggiori (1 su 50); la più lenta è durata ${dots(c.optDouble("worst"))} millesimi di secondo"
    /** Android's seven steps of heat (PowerManager.THERMAL_STATUS_…). */
    private fun heat(k: Int): String = listOf("nessuno", "leggero", "medio", "forte", "critico", "emergenza", "si sta spegnendo").getOrElse(k) { "sconosciuto" } + " ($k su 6)"

    private fun n(x: Double): String = String.format(Locale.ITALY, "%.1f", x).removeSuffix(",0")
    private fun pics(x: Double): String = if (x.isNaN()) "?" else if (x < 9.95) n(x) else x.roundToInt().toString()
    private fun dots(x: Double): String = if (x.isNaN()) "?" else String.format(Locale.ITALY, "%,d", x.toLong())
    private fun time(s: Double): String { val t = s.roundToInt(); val m = t / 60; val r = t % 60; return listOfNotNull(some(m, "minuto", "minuti").takeIf { m > 0 }, some(r, "secondo", "secondi").takeIf { r > 0 || m == 0 }).joinToString(" e ") }
    private fun some(k: Int, one: String, more: String) = "$k ${if (k == 1) one else more}"
    private fun JSONObject.num(k: String): Double? = (opt(k) as? Number)?.toDouble()
    private fun JSONObject.word(k: String): String? = (opt(k) as? String)?.trim()?.ifEmpty { null }
}
