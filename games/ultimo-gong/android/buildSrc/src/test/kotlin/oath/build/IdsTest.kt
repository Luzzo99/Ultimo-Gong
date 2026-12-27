package oath.build

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class IdsTest {
    // Made up for this test, from digits in a row: they belong to nobody and are never put in an app.
    private val mine = AdIds("ca-app-pub-1111111111111111~1111111111", "ca-app-pub-1111111111111111/2222222222", "ca-app-pub-1111111111111111/3333333333", "ca-app-pub-1111111111111111/4444444444")
    private val pack = "it.prova.oath"
    private fun wrong(pack: String = this.pack, ids: AdIds = mine) = problems(pack, ids)

    @Test fun realOnesPass() { assertEquals(emptyList<String>(), wrong()); assertEquals(emptyList<String>(), wrong(ids = mine.copy(banner = "no"))) }

    @Test fun anExampleIsNotAPackage() {
        for (p in listOf("com.example.ultimogong", "com.example", "")) assertEquals(p, 1, wrong(p).size)
        assertEquals(emptyList<String>(), wrong("com.examples.oath")) // another name, that only looks like it
        for (p in listOf("oath", "It.Prova", "it..oath", "it.1oath", "it.prova-oath", " it.prova")) assertEquals(p, 1, wrong(p).size)
    }

    @Test fun emptyIdsAreNamedOneByOne() {
        val w = wrong(ids = AdIds("", "", " ", ""))
        assertEquals(4, w.size); for (k in listOf("app", "inter", "reward", "banner")) assertTrue(k, w.any { it.startsWith("oath.admob.$k è vuoto") })
    }

    @Test fun everyTestIdIsRefused() {
        val w = wrong(ids = AdIds.TEST); assertEquals(4, w.size); assertTrue(w.all { "PROVA" in it })
        assertEquals(1, wrong(ids = mine.copy(reward = AdIds.TEST.reward)).size)
        assertEquals("any unit of that publisher", 1, wrong(ids = mine.copy(inter = "ca-app-pub-${AdIds.TESTER}/8691691433")).size)
    }

    @Test fun theShapeIsChecked() {
        for (id in listOf("ca-app-pub-1111111111111111/1111111111", "ca-app-pub-111~1", "pub-1111111111111111", mine.app + " ", "ca-app-pub-1111111111111111~1111111111\"")) assertEquals(id, 1, wrong(ids = mine.copy(app = id)).size)
        assertEquals("an app is not a unit", 1, wrong(ids = mine.copy(inter = mine.app)).size)
        assertEquals("only the banner can be left out", 1, wrong(ids = mine.copy(reward = "no")).size)
    }

    @Test fun oneAccountAndOneUnitEach() {
        assertEquals(1, wrong(ids = mine.copy(reward = "ca-app-pub-9999999999999999/3333333333")).size)
        assertEquals(1, wrong(ids = mine.copy(reward = mine.inter)).size)
    }

    @Test fun theKeyIsReadOrMissedInItalian() {
        val dir = File.createTempFile("oath", "").also { it.delete(); it.mkdirs() }
        try {
            val f = File(dir, "keystore.properties"); assertNull(Signer.read(f))
            f.writeText("storeFile=\nstorePassword=\nkeyAlias=\nkeyPassword=\n"); assertTrue(why(f).contains("manca «storeFile»"))
            f.writeText("storeFile=my.jks\nstorePassword=a\nkeyAlias=b\nkeyPassword=c\n"); assertTrue(why(f).contains("non c'è"))
            File(dir, "my.jks").writeText("x"); val s = Signer.read(f)!!; assertEquals(listOf(File(dir, "my.jks").path, "a", "b", "c"), listOf(s.file.path, s.store, s.alias, s.key))
        } finally { dir.deleteRecursively() }
    }

    private fun why(f: File) = try { Signer.read(f); "" } catch (e: IllegalStateException) { e.message!! }
}
