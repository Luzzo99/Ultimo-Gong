package oath.ring

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** Writes a file all at once: whoever reads finds the old one or the new one, never half of it. */
internal fun File.replaceWith(text: String): Boolean = try {
    val half = File(parentFile, "$name.new"); parentFile?.mkdirs()
    FileOutputStream(half).use { it.write(text.toByteArray()); it.fd.sync() }
    half.renameTo(this).also { if (!it) half.delete() }
} catch (_: IOException) { false }

/** The career, kept as a small JSON file. It is the only file of the app that goes into the copy of the phone (res/xml/backup_*.xml). */
internal class SaveStore(private val dir: File) {
    private val file get() = File(dir, NAME)
    private val half get() = File(dir, "$NAME.new") // left by whoever was stopped between writing and putting it in its place

    /** Only text that is really a JSON object is handed to the page. If there are two, the one that goes farther. */
    fun load(): String? {
        val a = read(file); val b = read(half); if (b == null) half.delete()
        return if (a == null) b else if (b == null) a else farther(a, b)
    }

    /** False: it was not a career, or an older copy of the one that is here, or it could not be written. What was there stays. */
    fun store(text: String): Boolean = fits(text) && goesOn(load(), text) && file.replaceWith(text)

    private fun read(f: File): String? = try { if (f.length() in 1 until LIMIT) f.readText().takeIf(::fits) else null } catch (_: IOException) { null }

    companion object {
        const val NAME = "career.json"
        const val LIMIT = 200_000L // bytes: the same as in SaveStore.swift

        fun fits(text: String): Boolean = text.length < LIMIT && text.toByteArray().size < LIMIT && Strict.isObject(text)

        /** The same career never goes back: a page that began from an older copy must not write over a newer one. The same rule as in SaveStore.swift; `n` says how many times it was saved, and the page never lets that count go back. */
        fun goesOn(old: String?, new: String): Boolean { if (old == null) return true; val x = JSONObject(old); val y = JSONObject(new); val born = x.num("born"); return born <= 0 || y.num("born") != born || y.num("n") >= x.num("n") }

        /** Which of two saves goes farther. The same career: the one saved more often, because both were written here one after the other (the page, whose copies come from more places, looks at the fights first: farther() in web/src/career.js). Two careers, as over there: the one that replaced the other, or the one with more behind it. */
        fun farther(a: String, b: String): String {
            val x = JSONObject(a); val y = JSONObject(b); val bornX = x.num("born"); val bornY = y.num("born")
            if (bornX == bornY && bornX != 0.0) return if (y.num("n") > x.num("n")) b else a
            if (x.num("after").let { it != 0.0 && it == bornY }) return a
            if (y.num("after").let { it != 0.0 && it == bornX }) return b
            return if (way(y) > way(x)) b else a
        }
        private fun way(s: JSONObject): Double = (if (s.opt("id") is String && s.opt("id") != "") 1 else 0) + s.num("fights") + (s.size("beaten") + s.size("won")) * 100.0
        private fun JSONObject.num(k: String): Double = (opt(k) as? Number)?.toDouble() ?: 0.0
        private fun JSONObject.size(k: String): Int = (opt(k) as? JSONArray)?.length() ?: 0
    }
}

/** A few small texts in one file, for what must not leave this phone. */
internal class Notes(private val file: File) {
    private val all: JSONObject = try { JSONObject(file.readText()) } catch (_: IOException) { JSONObject() } catch (_: JSONException) { JSONObject() }
    /** Something has been written here before: this is not the first start on this phone. */
    var old = file.isFile; private set
    operator fun get(k: String): String? = all.opt(k) as? String
    operator fun set(k: String, v: String?) { if (v == null) all.remove(k) else all.put(k, v); flush() }
    fun flush() { old = file.replaceWith(all.toString()) || old }
}
