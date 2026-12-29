import XCTest

/// The app opens, the page says hello, and it still does after everything that happens to an app.
final class OpeningTests: Outside {
    func testOpens() {
        opened("opened", within: 900) // it is put into the phone again for each test: what the one before has compiled may not be there any more
        picture("1-aperto")
        rest(10)
        picture("2-dopo-10-secondi")
        turn("lying", by: "lay")
        picture("3-orizzontale")
        turn("standing", by: "stand")
        picture("4-verticale")
        XCTAssertEqual(app.state, .runningForeground)
    }

    func testComesBack() {
        opened("opened for the first time", within: 900) // nothing is ready yet in a simulator that has just been made: every drawing has to be compiled, by the processor
        // Another app in front, and then back. Not with the Home button: a simulator that is busy drawing may never take the touch.
        phone("another app in front") { XCUIApplication(bundleIdentifier: "com.apple.Preferences").activate() }
        rest(3)
        XCTAssertNotEqual(app.state, .runningForeground, "the game has left the screen")
        hear("here", "back from another app", within: 240) { app.activate() }
        step("go", "it draws again", within: 240)
        picture("5-tornato")
        phone("closed") { app.terminate() }
        opened("opened again", within: 300)
        rest(4)
        picture("6-riaperto")
    }

    /// As far as the title, like PlayTests. The hello is said when the page has been put together; its first pictures come after it, and something in them may still have to be compiled: until they are there the page cannot keep still, and the phone
    /// has no time for what it is asked.
    private func opened(_ what: String, within seconds: TimeInterval) {
        hear("hello", what, within: seconds) { app.launch() }
        step("title", "\(what), the title", within: 300)
    }

    /// Only the picture: whether its shape is right is for PlayTests to say.
    private func turn(_ how: String, by way: String) {
        window(way, "turned, \(how)")
        step("go", "it draws again, \(how)", within: 240)
        rest(2)
    }
}
