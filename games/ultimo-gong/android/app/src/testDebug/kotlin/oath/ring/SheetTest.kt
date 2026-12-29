package oath.ring

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** The page that the owner reads and sends: what it says must be what has been measured, and a cause only where the game gives one. */
class SheetTest {
    private val fine = "OATH OF THE RING · fluidità\nImmagini al secondo: 60 in media\n→ Tutto regolare: il gioco tiene il passo dello schermo."
    private fun fight(fps: Double, low: Double = fps) = """{"hall":"porto","seconds":120,"s":120.4,"load":3400,"count":{"n":7000,"s":120.4,"fps":$fps,"low":$low,"worst":61},"done":[]}"""
    private fun sheet(more: String = "", fps: Double = 59.7, report: String = fine, pulse: String = """{"fps":60,"aim":60,"pace":{"even":false}}""") = JSONObject("""{"v":1,"n":1,"game":"1.0.0 (1)","over":true,"missing":[],"took":161.4,
        "phone":{"maker":"Marca","model":"Modello 5","device":"m5","chip":"","board":"mt6765","cores":8,"ram":3789,"android":"13","api":33,"virtual":false,"webview":"131.0.6778.39 (com.google.android.webview)"},
        "start":{"cold":true,"hello":1.9,"title":4.1,"menu":5.0},"menu":{"n":590,"s":10.0,"fps":58.9,"low":41.2,"worst":88},"fight":${fight(fps)},"detail":{"scale":85,"tier":3},"env":{"gpu":"Mali-G78","aim":60},"pulse":$pulse,
        "before":{"app":182,"free":2100,"heat":0,"battery":29.0,"plugged":true},"after":{"app":1190,"free":1980,"heat":1,"battery":31.5,"plugged":true}$more}""").put("report", report)

    @Test fun aTestThatWentWell() {
        val t = Sheet.text(sheet())
        for (l in listOf("OATH OF THE RING · prova su un telefono vero", "Prova 1 di 3, «Un incontro»: finita, in 2 minuti e 41 secondi.", "Tiene 60 immagini al secondo.", "Modello: Marca Modello 5 (m5)", "Processore: il telefono non lo dice (scheda: mt6765), 8 nuclei", "Memoria: 3,7 GB", "Android: 13 (API 33)", "Scheda grafica: Mali-G78",
            "La pagina risponde dopo 1,9", "Il titolo dopo 4,1", "Il menu dopo 5", "Per preparare un incontro, dal menu al ring: 3,4 (il manifesto dei due pugili resta comunque 2 secondi e mezzo)", "59 immagini al secondo in 10 secondi; 41 nei momenti peggiori (1 su 50); la più lenta è durata 88 millesimi di secondo", "Immagine disegnata al 85% della misura piena, dettaglio 3 su 4",
            "Memoria dell'app, senza la pagina del gioco che per Android è un programma a parte: 182 MB all'inizio, 1.190 MB alla fine", "Calore, come lo dice il telefono: nessuno (0 su 6) all'inizio, leggero (1 su 6) alla fine", "Temperatura della batteria: 29 gradi all'inizio, 31,5 gradi alla fine, con il telefono in carica")) assertTrue("$l\n---\n$t", t.lines().any { it.contains(l) })
        assertTrue("the report of the game is there as it is", fine in t); assertFalse("no long dashes", '—' in t); assertFalse("ancora" in t); assertFalse("mancato" in t); assertFalse("null" in t); assertFalse("simulato" in t)
    }

    @Test fun theCauseOnlyIfTheGameSaysIt() {
        assertEquals("Fa 41 immagini al secondo, e il gioco ne vorrebbe 60. La causa più probabile, secondo il rapporto del gioco: «Il limite è il processore.»", Sheet.verdict(sheet(fps = 41.3, report = "x\n→ Il limite è il processore.")))
        assertEquals("Fa 41 immagini al secondo, e il gioco ne vorrebbe 60. Il rapporto del gioco non dice perché.", Sheet.verdict(sheet(fps = 41.3, report = fine)))
        assertEquals("it has gone down to an even thirty, that is not what was wanted", "Fa 30 immagini al secondo, e il gioco ne vorrebbe 60. La causa più probabile, secondo il rapporto del gioco: «Non ne teneva 60. Il limite è il processore.»", Sheet.verdict(sheet(fps = 30.0, report = "→ Non ne teneva 60.\n→ Il limite è il processore.\n→ E altro.", pulse = """{"fps":30,"aim":30,"pace":{"even":true}}""")))
        assertEquals("Tiene 30 immagini al secondo.", Sheet.verdict(sheet(fps = 29.6, pulse = """{"fps":30,"aim":30,"pace":{"even":false}}""")))
        assertEquals("Tiene 60 immagini al secondo. Nei momenti peggiori (1 immagine su 50) scende a 33.", Sheet.verdict(sheet().put("fight", JSONObject(fight(59.0, 33.3)))))
        // A screen faster than sixty: the game goes there too when the picture is already at its best. Sixty is still the measure.
        assertEquals("Tiene 60 immagini al secondo, e su questo schermo, che è più veloce, arriva a 97. Nei momenti peggiori (1 immagine su 50) scende a 48.", Sheet.verdict(sheet(pulse = """{"fps":97,"aim":120,"pace":{"even":false}}""").put("fight", JSONObject(fight(97.2, 48.0)))))
        assertEquals("Tiene 60 immagini al secondo.", Sheet.verdict(sheet(fps = 61.0, pulse = """{"fps":61,"aim":90,"pace":{"even":false}}"""))); assertTrue(Sheet.verdict(sheet(fps = 48.0, pulse = """{"fps":48,"aim":90,"pace":{"even":false}}""")).startsWith("Fa 48 immagini al secondo, e il gioco ne vorrebbe 60."))
    }

    /** The emulator of ci/loop.sh: a picture takes a second, and the game has no report of its own. */
    @Test fun aPretendedPhoneSaysSo() {
        val j = sheet(fps = 1.4, report = "Nessun incontro misurato finora: disputa almeno un round e torna qui.", pulse = "null"); j.getJSONObject("phone").put("virtual", true); val t = Sheet.text(j)
        assertTrue(t.startsWith("OATH OF THE RING · prova su un telefono simulato\n")); assertTrue("Attenzione: un telefono simulato disegna senza una vera scheda grafica." in t); assertTrue("Fa 1,4 immagini al secondo, e il gioco ne vorrebbe 60. Il gioco non ha un suo rapporto" in t)
    }

    @Test fun halfATestSaysWhatItKnows() {
        val j = JSONObject("""{"v":1,"n":2,"took":31.0,"phone":{"maker":"Marca","model":"M","android":"9","api":28,"cores":4,"ram":1900,"virtual":false},"start":{"cold":false,"hello":12.3}}"""); val t = Sheet.text(j)
        assertTrue(t, "Prova 2 di 3, «La sala più pesante»: ancora in corso dopo 31 secondi. Questi sono i numeri fino a qui." in t); assertTrue("Dell'incontro non ci sono numeri." in t); assertTrue("La pagina risponde dopo 12,3" in t); assertTrue("dall'inizio di questa prova (l'app era già accesa per la prova di prima)" in t); assertFalse("Il titolo" in t); assertFalse("null" in t)
        val z = Sheet.text(j.put("over", true).put("missing", org.json.JSONArray().put("il titolo non è arrivato in tempo"))); assertTrue(z, "non è arrivata alla fine, si è fermata dopo 31 secondi.\nChe cosa è mancato: il titolo non è arrivato in tempo." in z)
        assertTrue(Sheet.text(JSONObject().put("n", 7).put("over", true)).startsWith("OATH OF THE RING · prova su un telefono vero\nProva 7 di 3: finita, in 0 secondi."))
    }

    /** Ten minutes: whether it gets slower, and from when it says that it is warm. */
    @Test fun theLongOne() {
        fun ten(last: Int, heat: Int) = (1..10).joinToString(",", ""","n":3,"minutes":[""", "]") { """{"m":$it,"fps":${if (it > 8) last else 60},"low":50,"scale":100,"tier":3,"heat":${if (it > 6) heat else 0},"battery":${28 + it},"app":200,"free":1500}""" }
        val slow = Sheet.text(sheet(ten(44, 2).replace("\"n\":3,", "")).put("n", 3)); assertTrue(slow, "Nei primi due minuti 60 immagini al secondo, negli ultimi due 44: con il tempo rallenta." in slow); assertTrue("Il telefono ha detto di scaldarsi dal minuto 7, fino a: medio (2 su 6)." in slow)
        assertTrue(slow, "Minuto 9: 44 immagini al secondo; 50 nei momenti peggiori; immagine al 100%, dettaglio 3 su 4; calore: medio (2 su 6); batteria 37 gradi; app 200 MB; libera 1.500 MB" in slow); assertEquals(10, slow.lines().count { it.startsWith("Minuto ") })
        val even = Sheet.text(sheet(ten(59, 0).replace("\"n\":3,", "")).put("n", 3)); assertTrue("con il tempo non rallenta." in even); assertTrue("In tutto questo tempo il telefono non ha mai detto di essere caldo." in even)
        assertTrue("Alla fine il telefono diceva di avere poca memoria libera." in Sheet.text(sheet().put("after", JSONObject("""{"app":2,"scarce":true}""")))); assertFalse("poca memoria" in even)
        assertTrue("before Android 10 nobody says it", "Calore: questo telefono non lo dice (lo fa da Android 10 in poi)" in Sheet.text(sheet().put("before", JSONObject("""{"app":1}""")).put("after", JSONObject("""{"app":2}"""))))
    }

    /** Under the page the same figures, on one line, for whoever has made the game. */
    @Test fun theFiguresAreUnderThePage() { val j = sheet(); val l = Sheet.whole(j).trim().lines().last(); assertEquals(120.4, JSONObject(l).getJSONObject("fight").getDouble("s"), 0.0) }

    @Test fun theFallsOfThePage() { assertTrue("la pagina del gioco è caduta 2 volte ed è ripartita da sola" in Sheet.text(sheet(""","falls":2"""))); assertFalse("caduta" in Sheet.text(sheet())) }

    @Test fun theGraphicsTakenAway() { assertTrue("il telefono ha tolto la grafica al gioco una volta, e in quei momenti sullo schermo non si muove niente" in Sheet.text(sheet(""","cuts":1"""))); assertFalse("tolto la grafica" in Sheet.text(sheet(""","cuts":0"""))) }

    @Test fun threeTestsWithinTheirTime() { assertEquals(3, Scene.entries.size); for (s in Scene.entries) assertTrue(s.title, s.seconds + 60 <= s.limit && s.limit < if (s == Scene.LONG) 840 else 300); assertEquals(Scene.ONE, Scene.of(1)); assertEquals(null, Scene.of(0)); assertEquals(null, Scene.of(4)) }
}
