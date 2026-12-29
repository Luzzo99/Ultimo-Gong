package oath.ring

import java.io.File

/**
 * What belongs to whoever plays here, put aside while a test plays in its place, and put back after. Every step is the change of a name on the same disk: nothing is copied, nothing can be left half written.
 * The list in the folder says what there was at the beginning, so that a stop at any moment leaves no doubt about whose a file is; where there is a doubt, nothing is deleted.
 */
internal class Aside(private val dir: File, private val things: List<File>) {
    private val list = File(dir, "list")
    private fun mine(f: File) = File(dir, f.name)
    /** Something is aside, or was going to be. */
    val on: Boolean get() = list.isFile || things.any { mine(it).exists() }

    /** False: something could not be moved, and all is as before. */
    fun take(): Boolean {
        back(); if (on || !list.replaceWith(things.filter { it.exists() }.joinToString("\n") { it.name })) return false // what cannot be put back is not put aside a second time
        for (f in things) if (f.exists() && !f.renameTo(mine(f))) { back(); return false }
        return true
    }

    /** All as it was. What a test has left in its place goes; what had not been moved yet stays where it is. Called again after a stop in the middle, it goes on from there. */
    fun back() {
        if (!on) return
        val were = if (list.isFile) list.readLines().toSet() else null
        for (f in things) if (mine(f).exists()) { f.deleteRecursively(); mine(f).renameTo(f) } else if (were != null && f.name !in were) f.deleteRecursively()
        if (things.none { mine(it).exists() }) dir.deleteRecursively()
    }
}
