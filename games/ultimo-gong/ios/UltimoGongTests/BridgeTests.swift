import XCTest
@testable import UltimoGong

/// The envelope and the router: docs/PONTE.md, chapter 2.
@MainActor
final class BridgeTests: XCTestCase {
    private var said: [[String: Any]] = []

    private func bridge() -> Bridge {
        said = []
        let bridge = Bridge()
        bridge.send = { [unowned self] text in
            let object = try? JSONSerialization.jsonObject(with: Data(text.utf8))
            said.append(object as? [String: Any] ?? [:])
        }
        bridge.now(Bridge.hello) { _ in ["keyboard": false] }
        return bridge
    }

    private func fault(_ index: Int) -> String? {
        (said[index]["e"] as? [String: Any])?["code"] as? String
    }

    /// Waits for something that arrives by itself.
    private func until(_ ready: () -> Bool) async {
        for _ in 0..<200 where !ready() { try? await Task.sleep(nanoseconds: 5_000_000) }
    }

    func testQuestionIsRead() throws {
        let question = try XCTUnwrap(Envelope.read(#"{"v":1,"id":17,"op":"store.buy","a":{"id":"noads"}}"#))
        XCTAssertEqual(question.id, 17)
        XCTAssertEqual(question.op, "store.buy")
        XCTAssertEqual(try question.arguments.text("id"), "noads")
        XCTAssertNil(question.fault)
    }

    func testWhatIsNotAnEnvelopeIsLeftAlone() {
        for text in ["", "ciao", "[]", "null", "17", #"{"v":1,"op":"app.hello"}"#, #"{"v":1,"id":-1,"op":"x"}"#, #"{"v":1,"id":"1","op":"x"}"#] {
            XCTAssertNil(Envelope.read(text), text)
        }
        XCTAssertNil(Envelope.read(#"{"v":1,"id":1,"op":"x","a":{"t":""# + String(repeating: "a", count: Envelope.longest) + #""}}"#))
    }

    func testWrongShapesAreTold() {
        XCTAssertEqual(Envelope.read(#"{"v":2,"id":1,"op":"app.hello"}"#)?.fault, .unsupported)
        XCTAssertEqual(Envelope.read(#"{"id":1,"op":"app.hello"}"#)?.fault, .unsupported)
        XCTAssertEqual(Envelope.read(#"{"v":1,"id":1}"#)?.fault, .bad)
        XCTAssertEqual(Envelope.read(#"{"v":1,"id":1,"op":"x","a":[]}"#)?.fault, .bad)
    }

    func testAnswerRefusalAndEvent() {
        XCTAssertEqual(Envelope.answer(3, ["h": 50]), #"{"id":3,"ok":true,"r":{"h":50},"v":1}"#)
        XCTAssertEqual(Envelope.refusal(4, Refusal(.nofill, "x")), #"{"e":{"code":"nofill","msg":"x"},"id":4,"ok":false,"v":1}"#)
        XCTAssertEqual(Envelope.event("ads.close", ["kind": "inter"]), #"{"d":{"kind":"inter"},"ev":"ads.close","v":1}"#)
        XCTAssertTrue(Envelope.answer(5, ["bad": Date()]).contains("internal"))
    }

    func testArguments() throws {
        let some = Arguments(["t": "a", "empty": "", "null": NSNull(), "n": 3, "yes": true, "list": ["a", "b"], "mixed": ["a", 1]])
        XCTAssertEqual(try some.text("t"), "a")
        XCTAssertThrowsError(try some.text("empty"))
        XCTAssertThrowsError(try some.text("n"))
        XCTAssertThrowsError(try some.text("t", longest: 0))
        XCTAssertNil(try some.maybe("null"))
        XCTAssertNil(try some.maybe("none"))
        XCTAssertThrowsError(try some.maybe("n"))
        XCTAssertTrue(try some.flag("yes"))
        XCTAssertThrowsError(try some.flag("t"))
        XCTAssertEqual(try some.list("list"), ["a", "b"])
        XCTAssertThrowsError(try some.list("mixed"))
        XCTAssertEqual(try Arguments(["k": "teen"]).choice("k", Age.self), .teen)
        XCTAssertThrowsError(try Arguments(["k": "child"]).choice("k", Age.self))
    }

    func testNewsWaitForHello() {
        let bridge = bridge()
        bridge.tell("store.update", ["tx": "1"])
        bridge.tell("ads.state", ["kind": "inter"])
        XCTAssertTrue(said.isEmpty)
        bridge.hear(#"{"v":1,"id":1,"op":"app.hello","a":{}}"#)
        XCTAssertEqual(said.count, 3)
        XCTAssertEqual(said[0]["id"] as? Int, 1) // the answer first
        XCTAssertEqual(said[1]["ev"] as? String, "store.update")
        XCTAssertEqual(said[2]["ev"] as? String, "ads.state")
        bridge.tell("app.pause")
        XCTAssertEqual(said.last?["ev"] as? String, "app.pause")
    }

    func testOneAnswerForEachNumber() {
        let bridge = bridge()
        var done = 0
        bridge.now("app.save") { _ in
            done += 1
            return [:]
        }
        bridge.hear(#"{"v":1,"id":7,"op":"app.save"}"#)
        bridge.hear(#"{"v":1,"id":7,"op":"app.save"}"#)
        XCTAssertEqual(done, 1)
        XCTAssertEqual(said.count, 1)
        // Without a number: done every time, and never an answer.
        bridge.hear(#"{"v":1,"id":0,"op":"app.save"}"#)
        bridge.hear(#"{"v":1,"id":0,"op":"app.save"}"#)
        bridge.hear(#"{"v":1,"id":0,"op":"nothing.like.it"}"#)
        XCTAssertEqual(done, 3)
        XCTAssertEqual(said.count, 1)
    }

    func testFaults() async {
        let bridge = bridge()
        bridge.now("a") { _ in throw Refusal(.consent) }
        bridge.later("b") { _ in throw Refusal(.offline) }
        bridge.later("c") { _ in throw URLError(.badURL) }
        bridge.hear(#"{"v":1,"id":1,"op":"a"}"#)
        bridge.hear(#"{"v":1,"id":2,"op":"app.fly"}"#)
        XCTAssertEqual(fault(0), "consent")
        XCTAssertEqual(fault(1), "unsupported")
        bridge.hear(#"{"v":1,"id":3,"op":"b"}"#)
        await until { said.count == 3 }
        bridge.hear(#"{"v":1,"id":4,"op":"c"}"#)
        await until { said.count == 4 }
        XCTAssertEqual(fault(2), "offline")
        XCTAssertEqual(fault(3), "internal")
    }

    /// The page starts again while an advert is open: its answer has nobody to go to, and the new page may use the same number.
    func testAnotherPage() async {
        let bridge = bridge(), gate = Once<Bool>()
        bridge.later("ads.show") { _ in ["shown": await gate.get()] }
        bridge.later("store.owed") { _ in ["items": [Any]()] }
        bridge.hear(#"{"v":1,"id":1,"op":"app.hello"}"#)
        bridge.hear(#"{"v":1,"id":2,"op":"ads.show"}"#)
        bridge.turn()
        XCTAssertFalse(bridge.greeted)
        bridge.tell("ads.close", ["kind": "reward"])
        gate.give(true)
        gate.give(false) // the second one does not count, and does no harm
        try? await Task.sleep(nanoseconds: 50_000_000)
        XCTAssertEqual(said.count, 1)
        bridge.hear(#"{"v":1,"id":2,"op":"app.fly"}"#) // the last words of the old page, on their way while it goes
        bridge.hear(#"{"v":1,"id":1,"op":"app.hello"}"#)
        XCTAssertEqual(said.count, 4)
        XCTAssertEqual(said[3]["ev"] as? String, "ads.close")
        bridge.hear(#"{"v":1,"id":2,"op":"store.owed"}"#)
        await until { said.count == 5 }
        XCTAssertNotNil(said[4]["r"])
    }

    /// Somebody pays, and the system stops the page under the payment: the end is not lost.
    func testAnEndThatNobodyWaitsFor() async {
        let bridge = bridge()
        var gates = [Once<Bool>(), Once<Bool>()], lost: [String] = []
        let first = gates[0]
        bridge.later("store.buy") { _ in
            _ = await gates.removeFirst().get()
            return ["state": "paid"]
        }
        bridge.orphaned("store.buy") { asked, end in lost.append("\(asked.all["id"] ?? "") \(end["state"] ?? "")") }
        bridge.hear(#"{"v":1,"id":1,"op":"app.hello"}"#)
        bridge.hear(#"{"v":1,"id":2,"op":"store.buy","a":{"id":"gems_starter"}}"#)
        await until { gates.count == 1 }
        bridge.turn()
        bridge.hear(#"{"v":1,"id":1,"op":"app.hello"}"#)
        first.give(true)
        await until { !lost.isEmpty }
        XCTAssertEqual(lost, ["gems_starter paid"])
        XCTAssertEqual(said.count, 2)
        // The page that asked is still there: it has its answer, and nobody else is told.
        gates[0].give(true)
        bridge.hear(#"{"v":1,"id":2,"op":"store.buy","a":{"id":"noads"}}"#)
        await until { said.count == 3 }
        XCTAssertEqual(said[2]["id"] as? Int, 2)
        XCTAssertEqual(lost.count, 1)
    }
}
