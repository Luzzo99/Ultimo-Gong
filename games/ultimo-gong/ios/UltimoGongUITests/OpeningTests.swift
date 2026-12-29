import XCTest

/// The app opens, the page says hello, and it still does after everything that happens to an app.
final class OpeningTests: Outside {
    func testOpens() {
        hear("hello", "opened", within: 900) { app.launch() } // it is put into the phone again for each test: what the one before has compiled may not be there any more
        picture("1-aperto")
        rest(10)
        picture("2-dopo-10-secondi")
        turn("lying") { XCUIDevice.shared.orientation = .landscapeLeft }
        picture("3-orizzontale")
        turn("standing") { XCUIDevice.shared.orientation = .portrait }
        picture("4-verticale")
        XCTAssertEqual(app.state, .runningForeground)
    }

    func testComesBack() {
        hear("hello", "opened for the first time", within: 900) { app.launch() } // nothing is ready yet in a simulator that has just been made: every drawing has to be compiled, by the processor
        // Another app in front, and then back. Not with the Home button: a simulator that is busy drawing may never take the touch.
        phone("another app in front") { XCUIApplication(bundleIdentifier: "com.apple.Preferences").activate() }
        rest(3)
        XCTAssertNotEqual(app.state, .runningForeground, "the game has left the screen")
        hear("here", "back from another app", within: 120) { app.activate() }
        step("go", "it draws again", within: 60)
        picture("5-tornato")
        phone("closed") { app.terminate() }
        hear("hello", "opened again", within: 300) { app.launch() }
        rest(4)
        picture("6-riaperto")
    }

    /// Only the picture: whether its shape is right is for PlayTests to say.
    private func turn(_ how: String, _ act: () -> Void) {
        phone("turned, \(how)", act)
        step("go", "it draws again, \(how)", within: 90)
        rest(2)
    }
}
