import XCTest

/// The app from outside: it opens, the page says hello, and it still does after everything that happens to an app. The pictures are kept with the result.
@MainActor
final class OpeningTests: XCTestCase {
    private var app: XCUIApplication!

    override func setUp() async throws {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launch()
    }

    /// The identifier that GameViewController gives to the window when `app.hello` arrives.
    /// A simulator without a graphics card may take minutes to put the first scene together: the time is written, not judged.
    private func hello(_ when: String, _ seconds: TimeInterval = 300) {
        let start = Date()
        let there = app.descendants(matching: .any)["oath.hello"].firstMatch.waitForExistence(timeout: seconds)
        if !there { picture("0-mai") }
        print("\(when): hello after \(Int(Date().timeIntervalSince(start))) s")
        XCTAssertTrue(there, "\(when): the page has not said hello after \(Int(seconds)) s")
    }

    private func picture(_ name: String, after seconds: TimeInterval = 0) {
        if seconds > 0 { _ = XCTWaiter.wait(for: [XCTestExpectation()], timeout: seconds) }
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }

    func testOpens() {
        hello("opened")
        picture("1-aperto")
        picture("2-dopo-10-secondi", after: 10)
        XCUIDevice.shared.orientation = .landscapeLeft
        picture("3-orizzontale", after: 4)
        XCUIDevice.shared.orientation = .portrait
        picture("4-verticale", after: 4)
        XCTAssertEqual(app.state, .runningForeground)
    }

    func testComesBack() {
        hello("opened for the first time", 900) // nothing is ready yet in a simulator that has just been made: every drawing has to be compiled, by the processor
        XCUIDevice.shared.press(.home)
        _ = XCTWaiter.wait(for: [XCTestExpectation()], timeout: 3)
        app.activate()
        hello("back from the home screen", 60)
        picture("5-tornato", after: 2)
        app.terminate()
        app.launch()
        hello("opened again")
        picture("6-riaperto", after: 5)
    }
}
