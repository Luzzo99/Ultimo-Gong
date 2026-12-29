package oath.ring

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class HostTest {
    private val edges = JSONObject().put("t", 30).put("r", 0).put("b", 0).put("l", 0)
    private fun about(save: String?, keep: Map<String, String> = emptyMap()) = Host.about(JSONObject().put("version", "1.0.0").put("build", "1").put("bundle", "com.example.ultimogong").put("os", "16"), listOf("save", "keep"), keep, save, edges)

    @Test fun whatTheContractSays() {
        val h = about("""{"v":2}""", mapOf("token" to "t"))
        assertEquals(setOf("v", "platform", "app", "caps", "keep", "save", "insets", "defaults"), h.keys().asSequence().toSet())
        assertEquals("android", h.getString("platform")); assertEquals("the save is a text", """{"v":2}""", h.getString("save")); assertEquals("t", h.getJSONObject("keep").getString("token")); assertFalse(h.getJSONObject("keep").has("owed"))
        assertEquals("save", h.getJSONArray("caps").getString(0)); assertEquals(30, h.getJSONObject("insets").getInt("t")); assertTrue(about(null).isNull("save"))
        assertFalse("no blood until somebody asks for it", h.getJSONObject("defaults").getBoolean("blood")); assertEquals(1, h.getJSONObject("defaults").length())
    }

    @Test fun howHotItIs() {
        val h = Host.about(JSONObject(), listOf("heat"), emptyMap(), null, edges, Host.heat(2, true)).getJSONObject("heat")
        assertEquals(setOf("k", "low"), h.keys().asSequence().toSet()); assertEquals(2, h.getInt("k")); assertTrue(h.getBoolean("low")); assertFalse("a phone that does not know it says nothing", about(null).has("heat"))
        assertTrue(Host.script(JSONObject().put("heat", Host.heat(0, false))).contains(""""low":false"""))
    }

    @Test fun howThePageBeforeHasEnded() {
        for (word in listOf("crash", "memory")) assertEquals(word, Host.about(JSONObject(), emptyList(), emptyMap(), null, edges, fell = word).getString("fell")); assertFalse("a page that has ended well says nothing", about(null).has("fell"))
    }

    @Test fun nothingGetsOutOfTheScript() {
        val nasty = "{\"name\":\"</script><script>alert(1)</script><!-- \u2028\u2029 \\\" ' `\${x}\"}"; val s = Host.script(about(nasty))
        assertTrue(s.startsWith("if(window.top===window)window.__oathHost={")); assertTrue(s.endsWith("};")); assertFalse('<' in s); assertFalse('\u2028' in s); assertFalse('\u2029' in s)
        assertEquals("and it comes back as it was", nasty, JSONObject(s.substringAfter("__oathHost=").dropLast(1)).getString("save"))
    }

    @Test fun beforeEveryOtherScript() {
        assertEquals("<!DOCTYPE html><html><head><script>X</script><script>y</script></head>", Host.into("<!DOCTYPE html><html><head><script>y</script></head>", "X"))
        assertEquals("<head lang=\"it\"><script>X</script><meta>", Host.into("<head lang=\"it\"><meta>", "X")); assertEquals("a page with no head", "<!doctype html><script>X</script><header>", Host.into("<!doctype html><header>", "X")); assertEquals("<script>X</script>a", Host.into("a", "X"))
        assertEquals("a dollar is a dollar", "<head><script>\$1</script>", Host.into("<head>", "\$1"))
    }

    @Test fun kinds() {
        for ((p, k) in mapOf("index.html" to "text/html", "src/main.js" to "text/javascript", "css/style.css" to "text/css", "a/b.WEBP" to "image/webp", "x.png" to "image/png", "f.woff2" to "font/woff2", "l.txt" to "text/plain", "m.json" to "application/json", "m.webmanifest" to "application/manifest+json", "strano" to "application/octet-stream")) assertEquals(p, k, Host.kind(p))
        assertTrue(Host.isText("text/javascript")); assertTrue(Host.isText("application/json")); assertTrue(Host.isText("image/svg+xml")); assertFalse(Host.isText("image/webp"))
    }

    @Test fun onlyFilesOfTheGame() {
        assertEquals("index.html", Host.file("")); assertEquals("index.html", Host.file("/")); assertEquals("src/main.js", Host.file("src/main.js")); assertEquals("a b.txt", Host.file("/a b.txt"))
        for (p in listOf("../secret", "src/../../x", ".git/config", "src//x", "a\\b", "x/", "a\u0000b", "src/.hidden")) assertNull(p, Host.file(p))
    }
}
