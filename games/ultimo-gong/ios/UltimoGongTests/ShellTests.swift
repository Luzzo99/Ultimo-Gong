import XCTest
@testable import UltimoGong

/// The small rules of the pieces, and what the page finds when it opens.
@MainActor
final class ShellTests: XCTestCase {
    func testPrefix() {
        let label = Label(bundle: "it.casa.gioco")
        XCTAssertEqual(label.apple("gems_starter"), "it.casa.gioco.gems_starter")
        XCTAssertEqual(label.sku("it.casa.gioco.gems_starter"), "gems_starter")
        for wrong in ["", "Gems", "a.b", "a b", "è", "1a", "../a", String(repeating: "a", count: 61)] {
            XCTAssertNil(label.apple(wrong), wrong)
        }
        for other in ["gems_starter", "it.casa.gioco", "it.casa.gioco.", "it.casa.giocogems", "com.other.gems_starter", "it.casa.gioco.a.b"] {
            XCTAssertNil(label.sku(other), other)
        }
    }

    func testTheNewsOfAPurchaseThatEndedLate() {
        let news = Store.late("gems_starter", ["state": "paid", "tx": "7", "receipt": "x"])
        XCTAssertEqual(news as? [String: String], ["id": "gems_starter", "state": "paid", "tx": "7", "receipt": "x"])
        XCTAssertEqual(Store.late("noads", ["state": "pending"]) as? [String: String], ["id": "noads", "state": "pending"])
        XCTAssertNil(Store.late("noads", ["state": "cancelled"]))
    }

    func testAdUnits() {
        let none = AdUnits([:]), some = AdUnits(["GADApplicationIdentifier": "a", "OathAdInter": "b", "OathAdReward": " c "])
        XCTAssertFalse(none.full)
        XCTAssertTrue(some.full)
        XCTAssertFalse(some.strip)
        XCTAssertEqual(some.reward, "c")
        XCTAssertFalse(AdUnits(["GADApplicationIdentifier": "", "OathAdInter": "b", "OathAdReward": "c", "OathAdBanner": "d"]).strip)
    }

    /// This is a Debug build: the only adverts it can ask for are Google's test ones.
    func testThisBuildHasTestAdverts() {
        let units = AdUnits(Bundle.main.infoDictionary ?? [:])
        for id in [units.app, units.inter, units.reward, units.banner] {
            XCTAssertTrue(id.hasPrefix("ca-app-pub-3940256099942544"), id)
        }
    }

    func testLinks() throws {
        XCTAssertEqual(try Shell.link("https://example.org/privacy?a=1").host, "example.org")
        for wrong in ["http://example.org", "gong://localhost/index.html", "javascript:alert(1)", "https://", "https:///a", "tel:112", "https://a:b@example.org", "ciao"] {
            XCTAssertThrowsError(try Shell.link(wrong), wrong)
        }
    }

    func testEvents() throws {
        let event = try Metrics.event("fight_end", ["won": 1, "time": 12.5, "way": String(repeating: "k", count: 120)])
        XCTAssertEqual(event.name, "fight_end")
        XCTAssertEqual(event.values["won"] as? Int, 1)
        XCTAssertEqual(event.values["time"] as? Double, 12.5)
        XCTAssertEqual((event.values["way"] as? String)?.count, 100)
        for wrong in ["", "Fight", "1a", "a b", "firebase_a", "google_a", "ga_a", String(repeating: "a", count: 41)] {
            XCTAssertThrowsError(try Metrics.event(wrong, [:]), wrong)
        }
        XCTAssertThrowsError(try Metrics.event("a", ["b": ["c"]]))
        XCTAssertThrowsError(try Metrics.event("a", Dictionary(uniqueKeysWithValues: (0..<26).map { ("k\($0)", $0) })))
    }

    /// The test that plays from outside (UltimoGongUITests/PlayTests.swift) brings a career of its own. Unless it asks for it, none of that is there: the career is the one of whoever plays.
    func testNobodyRehearsesByItself() {
        XCTAssertFalse(Rehearsal.asked)
        XCTAssertNil(Rehearsal.shell())
        XCTAssertEqual(Rehearsal.script, "")
    }

    private func shell(_ drawer: Drawer = Drawer()) -> Shell {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        addTeardownBlock { try? FileManager.default.removeItem(at: folder) }
        return Shell(saves: SaveStore(folder: folder), vault: Vault(drawer))
    }

    /// The object that the page reads before anything else, taken out of the script.
    private func host(_ shell: Shell) throws -> [String: Any] {
        let line = try XCTUnwrap(shell.script().split(separator: "\n").first), start = "window.__oathHost = "
        XCTAssertTrue(line.hasPrefix(start))
        return try XCTUnwrap(JSONSerialization.jsonObject(with: Data(line.dropFirst(start.count).dropLast().utf8)) as? [String: Any])
    }

    func testWhatThePageFinds() throws {
        let drawer = Drawer(), shell = shell(drawer), first = try host(shell)
        XCTAssertEqual(first["v"] as? Int, 1)
        XCTAssertEqual(first["platform"] as? String, "ios")
        XCTAssertTrue(first["save"] is NSNull)
        XCTAssertEqual(first["keep"] as? [String: String], [:])
        XCTAssertEqual(first["defaults"] as? [String: Bool], ["blood": false]) // until somebody asks for it
        XCTAssertFalse(shell.script().contains("__gongSave"))
        let caps = try XCTUnwrap(first["caps"] as? [String])
        XCTAssertTrue(Set(["save", "haptic", "keep", "url", "share", "copy", "review", "heat"]).isSubset(of: caps))
        let heat = try XCTUnwrap(first["heat"] as? [String: Any]), real = Heat().read()
        XCTAssertEqual(Set(heat.keys), ["k", "low"])
        XCTAssertEqual(heat["k"] as? Int, real.k)
        XCTAssertEqual(heat["low"] as? Bool, real.low)
        print("This phone says: heat \(real.k), power saving \(real.low ? "on" : "off")") // for the summary of the workflow, and only in a test
        XCTAssertEqual(caps.contains("ads"), Ads.here && Consent.here && shell.ads.units.full)
        XCTAssertEqual(caps.contains("banner"), Ads.here && Consent.here && shell.ads.units.strip)
        XCTAssertEqual(caps.contains("stats"), Metrics.here)

        // The page speaks, then the system stops it: the next one finds what the last one said.
        shell.bridge.hear(#"{"v":1,"id":0,"op":"app.keep","a":{"k":"token","v":"abc"}}"#)
        shell.bridge.hear(#"{"v":1,"id":0,"op":"app.save","a":{"data":"{\"born\":1,\"n\":2}"}}"#)
        let second = try host(shell)
        XCTAssertEqual(second["save"] as? String, #"{"born":1,"n":2}"#)
        XCTAssertEqual(second["keep"] as? [String: String], ["token": "abc"])
        XCTAssertTrue(shell.script().hasSuffix(#"window.__gongSave = {"born":1,"n":2};"#))
        shell.old(["k": "save", "data": #"{"born":1,"n":3}"#]) // the way of before
        XCTAssertEqual(try host(shell)["save"] as? String, #"{"born":1,"n":3}"#)
    }

    /// A page that has gone in front of somebody: the next one hears it, and only that one. In the background, or in the first moments after coming back from there, it is a habit of the system.
    func testAPageThatHasFallen() async throws {
        let shell = shell()
        shell.fallen(front: nil)
        shell.fallen(front: 2.9)
        XCTAssertNil(try host(shell)["fell"])
        shell.fallen(front: 3)
        XCTAssertEqual(try host(shell)["fell"] as? String, "gone")
        XCTAssertEqual(try host(shell)["fell"] as? String, "gone") // the one that was opened has gone too, before it could say hello
        shell.bridge.hear(#"{"v":1,"id":1,"op":"app.hello","a":{}}"#)
        try await Task.sleep(nanoseconds: 20_000_000) // what a hello sets going must find the shell still there
        XCTAssertNil(try host(shell)["fell"])
    }

    func testHowHotItIs() {
        let all: [ProcessInfo.ThermalState] = [.nominal, .fair, .serious, .critical]
        XCTAssertEqual(all.map(Heat.step), [0, 1, 2, 3])
        XCTAssertEqual(Heat().pace, .seconds(1))
    }

    /// The page hears what has changed, once, only while somebody is looking, and never twice in the same moment: of more changes, the last.
    func testTheHeatIsToldWhenItChanges() async {
        let heat = Heat(pace: .milliseconds(150))
        var state = Heat.State(k: 0, low: false), looking = true, said: [Heat.State] = []
        heat.read = { state }
        heat.heard = { looking }
        heat.tell = { said.append($0) }
        func rest() async { try? await Task.sleep(for: .milliseconds(400)) }

        XCTAssertEqual(heat.now()["k"] as? Int, 0) // the page that opens finds it by itself
        heat.look()
        XCTAssertEqual(said, [])
        state = .init(k: 2, low: false)
        heat.look()
        heat.look()
        XCTAssertEqual(said, [state])
        state = .init(k: 3, low: false)
        heat.look()
        state = .init(k: 3, low: true)
        heat.look()
        XCTAssertEqual(said.count, 1) // not so soon
        await rest()
        XCTAssertEqual(said, [.init(k: 2, low: false), .init(k: 3, low: true)])
        await rest()

        looking = false
        state = .init(k: 1, low: false)
        heat.look()
        state = .init(k: 0, low: false)
        heat.look()
        await rest()
        XCTAssertEqual(said.count, 2) // nobody is looking
        looking = true
        heat.look()
        heat.look()
        XCTAssertEqual(said.dropFirst(2), [state])
        await rest()
        state = .init(k: 1, low: true)
        _ = heat.now() // another page: it has found this
        heat.look()
        XCTAssertEqual(said.count, 3)
    }

    /// From the notice of the phone to the line for the page: not before its hello.
    func testTheHeatWaitsForTheHello() async {
        let shell = shell()
        var said: [String] = []
        shell.bridge.send = { if $0.contains("app.heat") { said.append($0) } }
        shell.heat.heard = { [unowned shell] in shell.bridge.greeted } // whoever tries it may have another window in front
        _ = shell.script()
        shell.heat.read = { .init(k: 3, low: true) }
        shell.heat.look()
        XCTAssertEqual(said, [])
        shell.bridge.hear(#"{"v":1,"id":1,"op":"app.hello"}"#)
        for _ in 0..<200 where said.isEmpty { try? await Task.sleep(nanoseconds: 5_000_000) }
        XCTAssertEqual(said, [#"{"d":{"k":3,"low":true},"ev":"app.heat","v":1}"#])
    }

    /// Every operation of docs/PONTE.md is there, and nothing starts before its time.
    func testEveryOperation() async {
        let shell = shell()
        var codes: [Int: String] = [:]
        shell.bridge.send = { text in
            let object = (try? JSONSerialization.jsonObject(with: Data(text.utf8))) as? [String: Any]
            guard let id = object?["id"] as? Int else { return }
            codes[id] = (object?["e"] as? [String: Any])?["code"] as? String ?? "ok"
        }
        let bare = [
            "app.save", "app.haptic", "app.keep", "app.url", "app.share", "app.copy", "consent.gather", "ads.start", "ads.load", "ads.show",
            "ads.banner", "store.products", "store.buy", "store.finish", "stats.consent", "stats.log", "stats.user",
        ]
        for (index, op) in bare.enumerated() { shell.bridge.hear(#"{"v":1,"id":\#(index + 1),"op":"\#(op)"}"#) }
        for _ in 0..<200 where codes.count < bare.count { try? await Task.sleep(nanoseconds: 5_000_000) }
        for (index, op) in bare.enumerated() { XCTAssertEqual(codes[index + 1], "bad", op) } // they all want something

        shell.bridge.hear(#"{"v":1,"id":100,"op":"ads.start","a":{"age":"adult"}}"#)
        XCTAssertEqual(codes[100], Ads.here ? "consent" : "unavailable") // nobody has been asked anything yet
        shell.bridge.hear(#"{"v":1,"id":101,"op":"ads.banner","a":{"on":true}}"#)
        XCTAssertEqual(codes[101], "unavailable")
        shell.bridge.hear(#"{"v":1,"id":102,"op":"app.url","a":{"url":"http://example.org"}}"#)
        for _ in 0..<200 where codes[102] == nil { try? await Task.sleep(nanoseconds: 5_000_000) }
        XCTAssertEqual(codes[102], "bad")
        shell.bridge.hear(#"{"v":1,"id":103,"op":"app.depth","a":{"back":true}}"#)
        XCTAssertEqual(codes[103], "ok")
        shell.bridge.hear(#"{"v":1,"id":104,"op":"consent.gather","a":{"age":"adult","form":"no"}}"#)
        for _ in 0..<200 where codes[104] == nil { try? await Task.sleep(nanoseconds: 5_000_000) }
        XCTAssertEqual(codes[104], "bad")
    }
}
