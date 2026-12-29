import GameController
import os
import UIKit
import WebKit

/// Full-screen web view running the game that ships inside the app, and the strip of the banner over it.
/// Nothing is loaded from the network.
final class GameViewController: UIViewController {
    private let shell: Shell
    private lazy var webView = makeWebView()
    private var begun = false
    /// When the system has stopped the page lately, see webViewWebContentProcessDidTerminate.
    private var falls: [Date] = []
    /// Since when the app has been in front, nil when it is not.
    private var front: Date?
    private(set) var keyboard = false
    #if DEBUG
    private var rehearsal: Rehearsal?
    /// The app is in front again, and its page has not said yet that it is there: rollCall.
    private var awaited = false
    #endif

    // Thumbs swipe right up to the edges: ask the system to wait for a second swipe.
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var prefersStatusBarHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        UIDevice.current.userInterfaceIdiom == .pad ? .all : .allButUpsideDown
    }

    init(shell: Shell) {
        self.shell = shell
        super.init(nibName: nil, bundle: nil)
        shell.screen = self
        shell.bridge.send = { [weak self] in self?.pass($0) }
    }

    required init?(coder: NSCoder) {
        fatalError("not from a storyboard")
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Ink")
        webView.frame = view.bounds
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(webView)
        view.addSubview(shell.ads.strip)
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(keyboardWillShow), name: UIResponder.keyboardWillShowNotification, object: nil)
        center.addObserver(self, selector: #selector(keyboardWillHide), name: UIResponder.keyboardWillHideNotification, object: nil)
        center.addObserver(self, selector: #selector(pause), name: UIApplication.willResignActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(resume), name: UIApplication.didBecomeActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(controllerCame), name: .GCControllerDidConnect, object: nil)
        center.addObserver(self, selector: #selector(controllerWent), name: .GCControllerDidDisconnect, object: nil)
        if !GCController.controllers().isEmpty { controllerCame() }
        _ = shell.heat.read() // the phone tells these two only to whoever has asked once
        center.addObserver(self, selector: #selector(warmer), name: ProcessInfo.thermalStateDidChangeNotification, object: nil)
        center.addObserver(self, selector: #selector(warmer), name: .NSProcessInfoPowerStateDidChange, object: nil)
        #if DEBUG
        if Rehearsal.asked { rehearsal = Rehearsal(webView) { [weak self] in self?.call($0) } }
        #endif
    }

    /// Here for the first time the edges of the window are known, and the page finds them right.
    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        shell.ads.lay(in: view)
        if !begun, view.window != nil {
            begun = true
            startGame()
        }
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        tellInsets()
    }

    @objc private func keyboardWillShow() {
        keyboard = true
        tellInsets()
    }

    @objc private func keyboardWillHide() {
        keyboard = false
        // After typing the boxer's name the page must come back to where it was.
        webView.scrollView.setContentOffset(.zero, animated: true)
        tellInsets()
    }

    @objc private func pause() {
        front = nil
        shell.bridge.tell("app.pause")
    }

    @objc private func resume() {
        front = Date()
        shell.ads.wake()
        if begun, webView.url == nil { startGame() } // stopped while nobody was looking
        shell.bridge.tell("app.resume")
        shell.heat.look()
        #if DEBUG
        rollCall()
        #endif
    }

    /// Warmer, or cooler, or the battery is to be saved from now on. They say it on any thread.
    @objc private nonisolated func warmer() {
        Task { @MainActor in shell.heat.look() }
    }

    /// Who fights with a controller never touches the screen, and the phone would think that nobody is there: as long as one is connected it does not go to sleep.
    @objc private func controllerCame() {
        UIApplication.shared.isIdleTimerDisabled = true
    }

    @objc private func controllerWent(_ note: Notification) {
        UIApplication.shared.isIdleTimerDisabled = GCController.controllers().contains { $0 !== note.object as? GCController }
    }

    private func tellInsets() {
        if begun { shell.bridge.tell("app.insets", shell.insets.merging(["keyboard": keyboard]) { $1 }) }
    }

    /// The page has said hello: from now on it listens. The line with the version is the only sign of life of a build for the shop, that nobody can look into: .github/workflows/oath-ios.yml waits for it.
    func greeted() {
        let info = Bundle.main.infoDictionary ?? [:]
        let version = info["CFBundleShortVersionString"] as? String ?? "", build = info["CFBundleVersion"] as? String ?? ""
        Logger(subsystem: "oath", category: "page").notice("hello, version \(version, privacy: .public) (\(build, privacy: .public))")
        #if DEBUG
        if !Self.light.isEmpty { webView.evaluateJavaScript("window.__oathCalm = true") }
        said("hello")
        pageIsHere()
        #endif
    }

    #if DEBUG
    /// A word to the whole phone, for the test that opens the app from outside. A mark inside the window would not do: to look for it XCTest reads the page too, and a page that draws all the time does not answer.
    private func call(_ word: String) {
        CFNotificationCenterPostNotification(CFNotificationCenterGetDarwinNotifyCenter(), CFNotificationName("oath.\(word)" as CFString), nil, nil, true)
    }

    /// The tests hear it until they ask for something (Rehearsal.tell).
    private func said(_ word: String) {
        if let rehearsal { rehearsal.tell(word) } else { call(word) }
    }

    /// In front again: the page is asked whether it is still there. If the phone had stopped it nobody answers now, and it is the one that takes its place that does, with its hello.
    private func rollCall() {
        guard begun else { return }
        awaited = true
        webView.callAsyncJavaScript("return !!window.gong", arguments: [:], in: nil, in: .page) { [weak self] answer in
            if case .success(let there) = answer, there as? Bool == true { self?.pageIsHere() }
        }
    }

    private func pageIsHere() {
        if awaited { said("here") }
        awaited = false
    }
    #endif

    private func makeWebView() -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(BundledWeb(), forURLScheme: BundledWeb.scheme)
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.userContentController.add(MessageRelay(self), name: "gong")
        configuration.userContentController.add(MessageRelay(self), name: "oath")
        #if DEBUG
        if Rehearsal.career != nil { configuration.websiteDataStore = .nonPersistent() } // what the page remembers by itself: of whoever has played here it finds nothing, and leaves nothing to him
        #endif

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.allowsLinkPreview = false
        webView.isOpaque = false // no white flash before the first frame
        webView.backgroundColor = UIColor(named: "Ink")
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        #if DEBUG
        webView.isInspectable = true
        #endif
        return webView
    }

    /// Loads the page with the latest save already in place: at the start, when the page asks for it, and when the system has stopped it.
    func startGame() {
        shell.bridge.turn()
        _ = try? shell.ads.banner(false)
        let content = webView.configuration.userContentController
        content.removeAllUserScripts()
        content.addUserScript(WKUserScript(source: shell.script() + Self.light, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        webView.load(URLRequest(url: BundledWeb.start))
    }

    /// Only in a copy made to be tried, and only when a test from outside asks for it: a simulator draws with the processor, and with the picture of a real phone it has no time left for its own buttons.
    private static let light: String = {
        #if DEBUG
        if Rehearsal.asked {
            // Once the page has said hello, a picture a second: opening is as in the real app, and then the processor is free for the test.
            // And none at all, with all that moves by itself stopped, while the test waits for the phone to turn, to close this app or to put another one in front: even a picture a second has kept it busy for half an hour.
            return Rehearsal.script + """

            Object.assign(window.__oathHost.defaults, { quality: 1 });
            {
              const draw = window.requestAnimationFrame.bind(window), kept = [], stop = new CSSStyleSheet(); let held = false; stop.replaceSync('*, *::before, *::after { animation-play-state: paused !important; }');
              const next = (f) => (held ? kept.push(f) : draw(f)); window.requestAnimationFrame = (f) => (window.__oathCalm ? setTimeout(() => next(f), 900) : next(f));
              window.__oathHold = (on) => { if (on === held) return; held = on; document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== stop).concat(on ? stop : []); if (!on) for (const f of kept.splice(0)) draw(f); };
            }
            """
        }
        #endif
        return ""
    }()

    /// Text for the page. It travels as an argument: it is never glued to code.
    private func pass(_ text: String) {
        webView.callAsyncJavaScript(
            "window.__oathIn && window.__oathIn(m)", arguments: ["m": text], in: nil, in: .page, completionHandler: nil)
    }

    /// Only the page of the game speaks here, and only from its main frame.
    fileprivate func receive(_ message: WKScriptMessage) {
        let from = message.frameInfo
        guard from.isMainFrame, from.securityOrigin.protocol == BundledWeb.scheme, from.securityOrigin.host == BundledWeb.host
        else { return }
        if message.name == "oath" {
            if let text = message.body as? String { shell.bridge.hear(text) }
        } else {
            shell.old(message.body)
        }
    }
}

extension GameViewController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.isOpaque = true // cheaper to compose from here on
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        if url.scheme == BundledWeb.scheme {
            // A page that reloads by itself would find the career of when it was opened: it gets the one of now.
            guard action.navigationType == .reload else { return .allow }
            Task { startGame() }
            return .cancel
        }
        // Whoever taps a link wants to go there, but not inside the game.
        if action.navigationType == .linkActivated, let link = try? Shell.link(url.absoluteString) {
            _ = await UIApplication.shared.open(link)
        }
        return .cancel
    }

    /// The system may stop the page, in the background or for want of memory: start again from the save. What was bought meanwhile is with Apple, what was earned is
    /// in the vault, the adverts already loaded are still here: nothing is lost but the fight. The next page is told, and draws a lighter picture. If it goes on falling, wait for somebody to touch the screen.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        shell.fallen(front: front.map { Date().timeIntervalSince($0) })
        falls = falls.filter { $0.timeIntervalSinceNow > -60 } + [Date()]
        #if DEBUG
        rehearsal?.stopped += 1
        #endif
        if falls.count < 4 { return startGame() }
        falls = []
        let sorry = UIAlertController(
            title: "Il gioco si è fermato", message: "La carriera è salva. Chiudi le altre app aperte, se ce ne sono, e riparti.",
            preferredStyle: .alert)
        sorry.addAction(UIAlertAction(title: "Riparti", style: .default) { [weak self] _ in self?.startGame() })
        (presentedViewController ?? self).present(sorry, animated: true)
    }
}

/// The content controller keeps its handlers alive, so it must not hold the view controller.
@MainActor
private final class MessageRelay: NSObject, WKScriptMessageHandler {
    private weak var target: GameViewController?

    init(_ target: GameViewController) {
        self.target = target
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.receive(message)
    }
}
