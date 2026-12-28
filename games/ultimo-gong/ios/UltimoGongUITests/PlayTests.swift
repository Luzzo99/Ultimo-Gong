import Foundation
import XCTest

/// The pretended iPhone plays: the pages, a fight, the phone lying down and standing up again, another app in front. The page itself says when each step is there: it is asked with a word to the whole phone, and the answer comes
/// when a picture made for the glass of now has been drawn, never because some time has gone by (Rehearsal.swift). How long each step took is written, not judged: a simulator without a graphics card draws a picture a second.
@MainActor
final class PlayTests: XCTestCase {
    /// The one of the test for Android (GameTest.kt): somebody who has already had a few fights, or the game would begin with the lesson. With the light picture.
    private static let career = #"{"v":2,"name":"Prova","id":"p_nino","lesson":true,"swipe":true,"flow":true,"born":5,"n":9,"fights":8,"advice":0,"sessions":6,"beaten":["bullone","metronomo"],"won":[],"at":"italia","set":{"quality":1}}"#
    /// Whatever happens, no step is waited for longer than this, counted from the beginning.
    private static let longest: TimeInterval = 25 * 60

    private var app: XCUIApplication!
    private var end = Date()
    /// A folder of the Mac where somebody is listening (.github/workflows/oath-ios.yml): the pictures are asked for there, and there the app writes its lines. A simulator can use the disk of the Mac.
    private var mac: URL?
    private var listened = true
    private var names: [String] = []

    override func setUp() async throws {
        continueAfterFailure = true // a shape that is wrong must not hide what comes after it: what cannot go on stops by itself
        end = Date().addingTimeInterval(Self.longest)
        mac = ProcessInfo.processInfo.environment["OATH_SHOTS"].map { URL(fileURLWithPath: $0, isDirectory: true) }
        app = XCUIApplication()
        app.launchEnvironment["OATH_LIGHT"] = "1" // GameViewController.light
        app.launchEnvironment["OATH_CAREER"] = Self.career
        if let mac { app.launchEnvironment["OATH_NOTES"] = mac.appendingPathComponent("played.txt").path }
    }

    func testPlays() {
        play()
        step("faults", "at the end", within: 30)
    }

    private func play() {
        guard hear("hello", "opened", within: 900, after: { app.launch() }) else { return }
        if step("title", "the title", within: 180) { picture("01-titolo") }
        if step("menu", "the main page", within: 300) { picture("02-menu") } // where the page does not agree with the glass it does not say so, and yet it is there: the rest is worth seeing
        step("edges", "the edges of the main page, standing", within: 60)
        turn("lying", "the main page") { XCUIDevice.shared.orientation = .landscapeLeft }
        picture("03-menu-orizzontale")
        step("edges", "the edges of the main page, lying", within: 60)
        turn("standing", "the main page") { XCUIDevice.shared.orientation = .portrait }

        if step("career", "Carriera", within: 240) { picture("04-carriera") }
        if step("shop", "Negozio", within: 240) { picture("05-negozio") }

        guard step("fight", "the fight", within: 600) else { return } // what is seen for the first time has to be compiled, by the processor
        picture("06-incontro")
        step("edges", "the edges of the fight, standing", within: 60)
        step("punches", "ten seconds of it", within: 300)
        picture("07-dopo-dieci-secondi")
        turn("lying", "the fight") { XCUIDevice.shared.orientation = .landscapeLeft }
        picture("08-incontro-orizzontale")
        step("edges", "the edges of the fight, lying", within: 60)
        turn("standing", "the fight") { XCUIDevice.shared.orientation = .portrait }
        picture("09-incontro-verticale")

        // Another app in front, and then back: as in OpeningTests, not with the Home button.
        XCUIApplication(bundleIdentifier: "com.apple.Preferences").activate()
        rest(3)
        XCTAssertNotEqual(app.state, .runningForeground, "the game has left the screen")
        guard hear("here", "back from another app", within: 150, after: { app.activate() }) else { return }
        step("pause", "the fight has waited", within: 60)
        picture("10-pausa")
        XCTAssertEqual(app.state, .runningForeground)
    }

    // MARK: - Words

    /// Does something, and waits for a word that the app says to the whole phone.
    private func hear(_ word: String, _ what: String, within seconds: TimeInterval, after act: () -> Void) -> Bool {
        let heard = XCTDarwinNotificationExpectation(notificationName: "oath.\(word)"), start = Date()
        act()
        let there = XCTWaiter.wait(for: [heard], timeout: max(1, min(seconds, end.timeIntervalSinceNow))) == .completed
        let took = Int(Date().timeIntervalSince(start))
        print("\(what): \(word) after \(took) s\(there ? "" : ", and it has not been said")")
        if !there {
            picture("mai-\(word.components(separatedBy: ".").last ?? word)")
            XCTFail("\(what): the page has not said \(word) after \(took) s. \(missing())")
        }
        return there
    }

    /// Asks the page for a step, and waits until it is there. act: what is done to the phone meanwhile.
    @discardableResult
    private func step(_ name: String, _ what: String, within seconds: TimeInterval, after act: () -> Void = {}) -> Bool {
        hear("done.\(name)", what, within: seconds) {
            tell(name)
            act()
        }
    }

    /// The phone turned over. If the picture does not take the new shape the test has failed; then the page is asked to measure again, which says what was wrong with it, and lets the rest be seen.
    private func turn(_ name: String, _ what: String, _ act: () -> Void) {
        let right = step(name, "\(what) turned, \(name)", within: 150) {
            rest(2) // first the page says how it was
            act()
        }
        if !right { step("mend", "\(what), measured again", within: 60) }
    }

    private func tell(_ step: String) {
        CFNotificationCenterPostNotification(CFNotificationCenterGetDarwinNotifyCenter(), CFNotificationName("oath.do.\(step)" as CFString), nil, nil, true)
    }

    /// What the page was still waiting for: the app writes it when the step is given up.
    private func missing() -> String {
        tell("stop")
        rest(3)
        guard let mac, let text = try? String(contentsOf: mac.appendingPathComponent("played.txt"), encoding: .utf8) else { return "The log of the phone says what was missing (category play)." }
        return text.components(separatedBy: "\n").last { $0.hasPrefix("NOT REACHED") } ?? ""
    }

    private func rest(_ seconds: TimeInterval) {
        _ = XCTWaiter.wait(for: [XCTestExpectation()], timeout: seconds)
    }

    // MARK: - Pictures

    /// The phone as it is seen, island included: only the Mac can take it so. Where it does not, the picture of XCTest, that has no island.
    private func picture(_ wanted: String) {
        let same = names.filter { $0 == wanted }.count
        names.append(wanted)
        let name = same == 0 ? wanted : "\(wanted)-\(same + 1)"
        rest(1)
        if taken(name) { return }
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }

    /// The Mac is asked with a file, «name.ask», that goes away when the picture is there. One that weighs next to nothing is a black one.
    private func taken(_ name: String) -> Bool {
        guard listened, let mac else { return false }
        let ask = mac.appendingPathComponent("\(name).ask"), shot = mac.appendingPathComponent("\(name).png"), limit = Date().addingTimeInterval(60)
        listened = (try? Data().write(to: ask)) != nil
        while listened, FileManager.default.fileExists(atPath: ask.path) {
            rest(0.5)
            listened = Date() < limit // nobody is there: not another minute for each picture
        }
        let there = listened && ((try? Data(contentsOf: shot))?.count ?? 0) > 100_000
        if !there { print("\(name): the Mac has not taken this picture, \(listened ? "it is empty" : "nobody answers there")") }
        return there
    }
}
