package oath.build

import java.io.File
import java.util.Properties

/** The four ids of AdMob: the app and its three units. */
data class AdIds(val app: String, val inter: String, val reward: String, val banner: String) {
    companion object {
        /** The publisher of Google's PUBLIC TEST ids: https://developers.google.com/admob/android/next-gen/test-ads */
        const val TESTER = "3940256099942544"
        /** Google's PUBLIC TEST ids, the only ones a debug build ever uses. They pay nobody. */
        val TEST = AdIds("ca-app-pub-$TESTER~3347511713", "ca-app-pub-$TESTER/1033173712", "ca-app-pub-$TESTER/5224354917", "ca-app-pub-$TESTER/9214589741")
        /** Written in the place of the banner by an owner who does not want one. */
        const val NONE = "no"
    }
}

private val APP = Regex("ca-app-pub-(\\d{16})~\\d{10}")
private val UNIT = Regex("ca-app-pub-(\\d{16})/\\d{10}")
private val PACKAGE = Regex("[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+")
private const val WHERE = "gradle.properties"

/** Why this configuration may not become a build for the store, in the words of whoever has to put it right. Empty: it may. */
fun problems(pack: String, ids: AdIds): List<String> = buildList {
    if (pack.isBlank()) add("oath.applicationId è vuoto: scrivi il nome del pacchetto in $WHERE.")
    else if (pack == "com.example" || pack.startsWith("com.example.")) add("oath.applicationId è ancora «$pack»: il Play Store rifiuta com.example. Scegli il nome definitivo, dopo non si cambia più.")
    else if (!PACKAGE.matches(pack)) add("oath.applicationId «$pack» non è un nome di pacchetto: solo lettere minuscole, cifre e trattini bassi, almeno due parti separate da un punto.")
    val makers = listOfNotNull(check("oath.admob.app", ids.app, APP, "ca-app-pub-<16 cifre>~<10 cifre>"), check("oath.admob.inter", ids.inter, UNIT, UNIT_LOOK), check("oath.admob.reward", ids.reward, UNIT, UNIT_LOOK), if (ids.banner == AdIds.NONE) null else check("oath.admob.banner", ids.banner, UNIT, "$UNIT_LOOK, oppure «${AdIds.NONE}»"))
    if (makers.toSet().size > 1) add("Gli identificativi di AdMob sono di account diversi (${makers.toSet().joinToString()}): devono venire tutti dallo stesso.")
    val units = listOf(ids.inter, ids.reward, ids.banner).filter { UNIT.matches(it) }
    if (units.toSet().size < units.size) add("Due unità di AdMob hanno lo stesso identificativo: ogni tipo di annuncio vuole il suo.")
}

private const val UNIT_LOOK = "ca-app-pub-<16 cifre>/<10 cifre>"

/** Adds what is wrong with one id. Gives back whose it is, when it is a real one. */
private fun MutableList<String>.check(key: String, id: String, look: Regex, words: String): String? {
    if (id.isBlank()) { add("$key è vuoto: copia l'identificativo da AdMob in $WHERE."); return null }
    val maker = look.matchEntire(id)?.groupValues?.get(1)
    if (maker == null) add("$key «$id» non ha la forma giusta: $words.")
    else if (maker == AdIds.TESTER) { add("$key è un identificativo di PROVA di Google: con quello non si guadagna niente. Metti il tuo."); return null }
    return maker
}

/** The key of whoever signs, if there is one. What is missing is said in Italian. */
class Signer(val file: File, val store: String, val alias: String, val key: String) {
    companion object {
        fun read(from: File): Signer? {
            if (!from.isFile) return null
            val p = Properties().apply { from.inputStream().use(::load) }
            fun of(k: String) = p.getProperty(k)?.trim().orEmpty().ifEmpty { error("In ${from.name} manca «$k».") }
            val at = of("storeFile"); val file = File(at).let { if (it.isAbsolute) it else File(from.parentFile, at) }
            if (!file.isFile) error("In ${from.name} «storeFile» porta a un file che non c'è: $file")
            return Signer(file, of("storePassword"), of("keyAlias"), of("keyPassword"))
        }
    }
}
