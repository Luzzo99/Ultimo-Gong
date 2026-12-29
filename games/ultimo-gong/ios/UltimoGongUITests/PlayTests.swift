import XCTest

/// The pretended iPhone plays: the pages, a fight, the phone lying down and standing up again, another app in front, the graphics taken away. The page itself says when each step is there, and the answer comes when a picture made for the glass of now has been drawn,
/// never because some time has gone by.
final class PlayTests: Outside {
    /// The one of the test for Android (GameTest.kt): somebody who has already had a few fights, or the game would begin with the lesson. With the light picture.
    private static let career = #"{"v":2,"name":"Prova","id":"p_nino","lesson":true,"swipe":true,"flow":true,"born":5,"n":9,"fights":8,"advice":0,"sessions":6,"beaten":["bullone","metronomo"],"won":[],"at":"italia","set":{"quality":1}}"#

    override func setUp() async throws {
        try await super.setUp()
        app.launchEnvironment["OATH_CAREER"] = Self.career
    }

    /// The main page, with the phone lying down and standing up again. By itself: while it asks the phone to turn a test cannot be interrupted, and if the phone does not, what comes afterwards would be lost.
    func testTurns() {
        if opened() { picture("1-menu-verticale") }
        step("edges", "the edges of the main page, standing", within: 180)
        if turn("lying", "the main page", by: "lay") { picture("2-menu-orizzontale") }
        step("edges", "the edges of the main page, lying", within: 180)
        if turn("standing", "the main page", by: "stand") { picture("3-menu-di-nuovo-verticale") }
        step("faults", "at the end", within: 120)
    }

    func testPlays() {
        play()
        step("faults", "at the end", within: 120)
    }

    private func play() {
        if opened(title: "01-titolo") { picture("02-menu") }
        if step("career", "Carriera", within: 300) { picture("03-carriera") }
        if step("shop", "Negozio", within: 300) { picture("04-negozio") }

        guard step("fight", "the fight", within: 600) else { return } // what is seen for the first time has to be compiled, by the processor
        picture("05-incontro")
        step("edges", "the edges of the fight, standing", within: 180)
        step("punches", "ten seconds of it", within: 420)
        picture("06-dopo-dieci-secondi")
        if turn("lying", "the fight", by: "lay", afterwards: true) { picture("07-incontro-orizzontale") }
        step("edges", "the edges of the fight, lying", within: 180)
        if turn("standing", "the fight", by: "stand", afterwards: true) { picture("08-incontro-verticale") }

        // Another app in front, and then back: as in OpeningTests, not with the Home button.
        phone("another app in front") { XCUIApplication(bundleIdentifier: "com.apple.Preferences").activate() }
        rest(3)
        XCTAssertNotEqual(app.state, .runningForeground, "the game has left the screen")
        guard hear("here", "back from another app", within: 240, after: { app.activate() }) else { return }
        // Stopped on its page, if that one stays; or put aside by the game, if it has had to begin again (OpeningTests): whoever was playing goes on with it either way. It is written which of the two it was.
        if step("pause", "the fight has waited", within: 480) { picture("09-tornato") }

        // A phone that freezes: the card that draws goes away, and nobody does anything. The game starts again by itself with a lighter picture, the fight is still there, and the main page says what has happened (web/src/falls.js).
        step("fall", "the graphics taken away", within: 180)
        if step("fallen", "started again by itself", within: 480), step("menu", "the main page, after that", within: 300), step("told", "what it says of it", within: 120) { picture("10-dopo-un-blocco") }
        XCTAssertEqual(app.state, .runningForeground)
    }

    /// From nothing to the main page.
    private func opened(title: String? = nil) -> Bool {
        hear("hello", "opened", within: 900) { app.launch() }
        continueAfterFailure = true // from here on a shape that is wrong must not hide what comes after it: where the page does not agree with the glass it does not say so, and yet it is there. What cannot go on stops by itself
        if step("title", "the title", within: 300), let title { picture(title) }
        return step("menu", "the main page", within: 300)
    }

    /// The phone turned over. If the picture does not take the new shape the test has failed; then the page is asked to measure again, which says what was wrong with it, and lets the rest be seen. False if the phone itself has not turned:
    /// what there is to see is then «mai-lay» or «mai-stand», and a photograph with the name of the other shape would tell a lie.
    private func turn(_ name: String, _ what: String, by way: String, afterwards: Bool = false) -> Bool {
        guard window(way, "\(what) turned, \(name)", afterwards: afterwards) else { return false }
        if !step(name, "\(what) drawn, \(name)", within: 240) { step("mend", "\(what), measured again", within: 120) }
        return true
    }
}
