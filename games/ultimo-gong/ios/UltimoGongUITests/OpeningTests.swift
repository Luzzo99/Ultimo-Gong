import XCTest

/// The app from outside: it opens, the page says hello, and it still does after everything that happens to an app. The pictures are kept with the result.
@MainActor
final class OpeningTests: XCTestCase {
    private var app: XCUIApplication!

    override func setUp() async throws {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchEnvironment["OATH_LIGHT"] = "1" // GameViewController.light
    }

    /// Does something, and waits for the word that the app says to the whole phone when it has worked: GameViewController.call. Nothing is looked for inside the window: a page that draws all the time does not let itself be read.
    /// A simulator without a graphics card may take minutes to put the first scene together: the time is written, not judged.
    private func hear(_ word: String, _ when: String, within seconds: TimeInterval = 300, after act: () -> Void) {
        let heard = XCTDarwinNotificationExpectation(notificationName: "oath.\(word)")
        let start = Date()
        act()
        let there = XCTWaiter.wait(for: [heard], timeout: seconds) == .completed
        if !there { picture("0-mai") }
        print("\(when): \(word) after \(Int(Date().timeIntervalSince(start))) s")
        XCTAssertTrue(there, "\(when): the page has not said \(word) after \(Int(seconds)) s")
    }

    private func picture(_ name: String, after seconds: TimeInterval = 0) {
        if seconds > 0 { _ = XCTWaiter.wait(for: [XCTestExpectation()], timeout: seconds) }
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }

    func testOpens() {
        hear("hello", "opened") { app.launch() }
        picture("1-aperto")
        picture("2-dopo-10-secondi", after: 10)
        XCUIDevice.shared.orientation = .landscapeLeft
        picture("3-orizzontale", after: 4)
        XCUIDevice.shared.orientation = .portrait
        picture("4-verticale", after: 4)
        XCTAssertEqual(app.state, .runningForeground)
    }

    func testComesBack() {
        hear("hello", "opened for the first time", within: 900) { app.launch() } // nothing is ready yet in a simulator that has just been made: every drawing has to be compiled, by the processor
        // Another app in front, and then back. Not with the Home button: a simulator that is busy drawing may never take the touch.
        XCUIApplication(bundleIdentifier: "com.apple.Preferences").activate()
        _ = XCTWaiter.wait(for: [XCTestExpectation()], timeout: 3)
        XCTAssertNotEqual(app.state, .runningForeground, "the game has left the screen")
        hear("here", "back from another app", within: 120) { app.activate() }
        picture("5-tornato", after: 2)
        app.terminate()
        hear("hello", "opened again") { app.launch() }
        picture("6-riaperto", after: 5)
    }
}
