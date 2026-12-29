import Foundation
import XCTest

/// The app seen from outside: what its tests have in common. They ask it for something with a word to the whole phone and it answers with another (Rehearsal.swift). Nothing is looked for inside the window: before it touches anything
/// XCTest reads it, and a page that draws all the time does not let itself be read. How long each thing took is written, not judged: a simulator without a graphics card draws a picture a second, and takes minutes to put the first scene together.
@MainActor
class Outside: XCTestCase {
    var app: XCUIApplication!
    /// Whatever happens, nothing is waited for beyond this: who runs a test says how many minutes it has (ios/ci/outside.sh).
    private var end = Date()
    /// A folder of the Mac where that script is listening: the pictures are asked for there, and there the app writes its lines. A simulator can use the disk of the Mac.
    private var mac: URL?
    /// How many pictures in a row the Mac has not taken. After two it is not asked any more: each may cost two minutes.
    private var missed = 0
    private var names: [String] = []

    override func setUp() async throws {
        continueAfterFailure = false
        let given = ProcessInfo.processInfo.environment
        end = Date().addingTimeInterval(60 * (given["OATH_MINUTES"].flatMap { Double($0) } ?? 25))
        mac = given["OATH_SHOTS"].map { URL(fileURLWithPath: $0, isDirectory: true) }
        app = XCUIApplication()
        app.launchEnvironment["OATH_LIGHT"] = "1" // Rehearsal.asked
        if let mac { app.launchEnvironment["OATH_NOTES"] = mac.appendingPathComponent("played.txt").path }
    }

    /// Whoever closes this copy finds a simulator that has nothing to draw.
    override func tearDown() async throws {
        tell("still")
    }

    // MARK: - Words

    func tell(_ step: String) {
        CFNotificationCenterPostNotification(CFNotificationCenterGetDarwinNotifyCenter(), CFNotificationName("oath.do.\(step)" as CFString), nil, nil, true)
    }

    /// Does something, and waits for a word that the app says to the whole phone.
    private func heard(_ word: String, _ what: String, within seconds: TimeInterval, after act: () -> Void) -> Bool {
        let heard = XCTDarwinNotificationExpectation(notificationName: "oath.\(word)"), start = Date()
        act()
        let there = XCTWaiter.wait(for: [heard], timeout: max(1, min(seconds, end.timeIntervalSinceNow))) == .completed
        print("\(what): \(word) after \(Int(Date().timeIntervalSince(start))) s\(there ? "" : ", and it has not been said")")
        return there
    }

    /// The same, for a word without which the test has failed.
    @discardableResult
    func hear(_ word: String, _ what: String, within seconds: TimeInterval, after act: () -> Void) -> Bool {
        let start = Date(), there = heard(word, what, within: seconds, after: act), took = Int(Date().timeIntervalSince(start))
        if !there {
            let why = missing(word) // before the picture: that one asks the page to keep still, and what was being waited for would be given up
            picture("mai-\(word.components(separatedBy: ".").last ?? word)", still: 20)
            if Date() >= end { continueAfterFailure = false } // the test stops here: it would wait for nothing any more, and among the things that it would still ask the phone for there are some that nobody can interrupt
            if ["the page has started again", "its graphics have been taken away"].contains(where: { why.contains($0) }) { continueAfterFailure = false } // and here too: no other step would come to its end, and the minutes are needed to do it once more (ios/ci/outside.sh)
            XCTFail("\(what): the page has not said \(word) after \(took) s\(Date() < end ? "" : ", and the minutes of this test are over"). \(why)")
        }
        return there
    }

    /// Asks the page for a step, and waits until it is there.
    @discardableResult
    func step(_ name: String, _ what: String, within seconds: TimeInterval) -> Bool {
        hear("done.\(name)", what, within: seconds) { tell(name) }
    }

    /// Before something that the phone itself has to do. The page stops drawing, and it stays so until it is asked for another step: a simulator that draws with its processor has no time left for the phone. If the page does not say that it
    /// is still, the phone is asked all the same.
    private func still(_ what: String, within seconds: TimeInterval = 180) {
        _ = heard("done.still", "\(what), first the page keeps still", within: seconds) { tell("still") }
    }

    /// Another app put in front, or this one closed.
    func phone(_ what: String, _ act: () -> Void) {
        still(what)
        let start = Date()
        act()
        print("\(what): the phone after \(Int(Date().timeIntervalSince(start))) s")
    }

    /// Another app in front of this one. Not with the Home button: a simulator that is busy drawing may never take the touch. Who asks for it is answered when the phone has heard, not when the other one is there: on 29 December, on a Mac that
    /// had opened the game for the first time, after eighteen seconds the game was still the one in front. So one looks until it is gone, and asks again every half minute.
    func leaves() {
        let other = XCUIApplication(bundleIdentifier: "com.apple.Preferences"), limit = min(end, Date().addingTimeInterval(180))
        phone("another app in front") {
            repeat {
                other.activate()
                let again = Date().addingTimeInterval(30)
                while app.state == .runningForeground, Date() < again { rest(0.5) }
            } while app.state == .runningForeground && Date() < limit
        }
        rest(3)
        XCTAssertNotEqual(app.state, .runningForeground, "the game has left the screen")
    }

    /// The phone laid down, «lay», or stood up, «stand». It is the app that turns its own window (Rehearsal.turns). Where that does not happen XCTest can be asked to turn the whole phone: it may not come back for half an hour, and nothing here
    /// can interrupt it, so it is not the first thing to try, and never for a test that has something else to do afterwards.
    @discardableResult
    func window(_ way: String, _ what: String, afterwards: Bool = false) -> Bool {
        still(what)
        if afterwards { return step(way, what, within: 240) }
        if heard("done.\(way)", what, within: 120, after: { tell(way) }) { return true }
        if Date() < end { XCUIDevice.shared.orientation = way == "lay" ? .landscapeLeft : .portrait }
        return step(way, "\(what), the whole phone", within: 60)
    }

    /// What the page was still waiting for: the app writes it when the step is given up. Two words are not the end of a step, «hello» and «here»: there it is asked for the title, only to hear how far it has come, or that it does not answer.
    private func missing(_ word: String) -> String {
        let paper = mac?.appendingPathComponent("played.txt"), read = { (paper.flatMap { try? String(contentsOf: $0, encoding: .utf8) } ?? "").components(separatedBy: "\n") }
        if !word.hasPrefix("done.") {
            tell("title")
            rest(10)
        }
        let known = read().count // what was given up before is of another step
        tell("stop")
        rest(3)
        return read().dropFirst(known - 1).first { $0.hasPrefix("NOT REACHED") } ?? "The log of the phone says what was missing (category play)."
    }

    func rest(_ seconds: TimeInterval) {
        _ = XCTWaiter.wait(for: [XCTestExpectation()], timeout: seconds)
    }

    // MARK: - Pictures

    /// The phone as it is seen, island included: only the Mac can take it so, and what it takes is safe on its disk whatever happens to the test. Where it does not, the picture of XCTest, that has no island and is kept with the result.
    /// The page keeps still for it, and stays so until it is asked for the next step: a photograph too is something asked of the phone, and while a page was drawing neither the Mac nor XCTest has managed to take one in a minute.
    func picture(_ wanted: String, still seconds: TimeInterval = 90) {
        let same = names.filter { $0 == wanted }.count
        names.append(wanted)
        let name = same == 0 ? wanted : "\(wanted)-\(same + 1)"
        still(name, within: seconds)
        if taken(name) { return }
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }

    /// The Mac is asked with a file, «name.ask», that goes away when it has done, with the picture or without (ios/ci/outside.sh). Who does not wait any more takes it away himself, and then what the Mac may still get is thrown away: it would show
    /// what is on the screen by then, and once the photograph of the title was one of the shop. One that weighs next to nothing is a black one.
    private func taken(_ name: String) -> Bool {
        guard missed < 2, let mac else { return false }
        let ask = mac.appendingPathComponent("\(name).ask"), shot = mac.appendingPathComponent("\(name).png"), limit = Date().addingTimeInterval(max(60, min(120, end.timeIntervalSinceNow)))
        var answered = (try? Data().write(to: ask)) != nil
        while answered, FileManager.default.fileExists(atPath: ask.path) {
            rest(0.5)
            answered = Date() < limit
        }
        try? FileManager.default.removeItem(at: ask)
        let there = answered && ((try? Data(contentsOf: shot))?.count ?? 0) > 100_000
        missed = there ? 0 : missed + 1
        if !there {
            print("\(name): the Mac has not taken this picture, \(answered ? "it has not come, or it is empty" : "nobody answers there")")
            try? FileManager.default.removeItem(at: shot) // its name is for the one that takes its place
        }
        return there
    }
}
