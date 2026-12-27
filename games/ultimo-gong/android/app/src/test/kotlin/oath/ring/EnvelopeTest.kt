package oath.ring

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class EnvelopeTest {
    @Test fun aQuestionIsRead() {
        val m = Envelope.read("""{"v":1,"id":17,"op":"store.buy","a":{"id":"gems_starter","n":2}}""")!!
        assertEquals(17L, m.id); assertEquals("store.buy", m.op); assertEquals("gems_starter", m.a.getString("id")); assertEquals(2, m.a.getInt("n"))
        assertEquals("without arguments", 0, Envelope.read("""{"v":1,"id":0,"op":"app.hello"}""")!!.a.length())
        assertEquals("arguments that are not an object", 0, Envelope.read("""{"v":1,"id":0,"op":"app.hello","a":[1]}""")!!.a.length())
    }

    @Test fun whatIsNotAQuestionIsNothing() {
        for (t in listOf(null, "", "ciao", "[]", "null", "17", "{", """{"v":1,"id":1,"op":"a"} x""", """{"v":1,"op":"a"}""", """{"v":1,"id":"1","op":"a"}""", """{"v":1,"id":-1,"op":"a"}""", """{"v":1,"id":1.5,"op":"a"}""", """{"v":1,"id":1e300,"op":"a"}""", "{v:1,id:1,op:'a'}", """{"v":1,"id":true,"op":"a"}""")) assertNull("$t", Envelope.read(t))
        assertNull("too long", Envelope.read("""{"v":1,"id":1,"op":"a","a":{"x":"${"x".repeat(Envelope.MAX)}"}}"""))
    }

    /** It has a number, so whoever asked is told that it was not understood. */
    @Test fun aQuestionOfAnotherVersionHasNoName() {
        for (t in listOf("""{"v":2,"id":3,"op":"app.hello"}""", """{"id":3,"op":"app.hello"}""", """{"v":1,"id":3}""", """{"v":1,"id":3,"op":7}""", """{"v":1,"id":3,"op":"${"x".repeat(41)}"}""")) { val m = Envelope.read(t)!!; assertEquals(3L, m.id); assertEquals("", m.op) }
    }

    @Test fun answersAndEvents() {
        val ok = JSONObject(Envelope.ok(5, JSONObject().put("h", 50))); assertEquals(1, ok.getInt("v")); assertEquals(5, ok.getInt("id")); assertTrue(ok.getBoolean("ok")); assertEquals(50, ok.getJSONObject("r").getInt("h"))
        val no = JSONObject(Envelope.no(6, Code.NOFILL, "x".repeat(900))); assertFalse(no.getBoolean("ok")); assertEquals("nofill", no.getJSONObject("e").getString("code")); assertEquals(300, no.getJSONObject("e").getString("msg").length); assertFalse(no.has("r"))
        val ev = JSONObject(Envelope.event("app.back", JSONObject())); assertEquals("app.back", ev.getString("ev")); assertFalse(ev.has("id")); assertEquals(0, ev.getJSONObject("d").length())
    }

    @Test fun theCodesAreThoseOfTheContract() = assertEquals("offline nofill busy cancelled consent unavailable unsupported bad timeout internal", Code.entries.joinToString(" ") { it.word })

    @Test fun strictJson() {
        for (t in listOf("{}", " {\n} ", """{"a":[1,-0.5,2e10,1E-3,true,false,null,"x\né\"\\",{"b":{}}],"c":""}""", """{"a":[]}""")) assertTrue(t, Strict.isObject(t))
        for (t in listOf("", "[]", "1", "\"{}\"", "{", "}", "{}{}", "{} x", "{a:1}", "{'a':1}", """{"a":1,}""", """{"a":[1,]}""", """{"a":01}""", """{"a":+1}""", """{"a":.5}""", """{"a":1.}""", """{"a":1e}""", """{"a":NaN}""", """{"a":undefined}""", """{"a":"x}""", "{\"a\":\"x\ny\"}", """{"a":"\x"}""", """{"a":"\u12G4"}""", """{"a" 1}""", """{"a":1 "b":2}""", """{"a":tru}""", "{\"a\":" + "[".repeat(5000) + "]".repeat(5000) + "}")) assertFalse(t.take(40), Strict.isObject(t))
    }
}
