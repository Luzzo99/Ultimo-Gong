import UIKit
import WebKit

/// Full-screen web view running the game that ships inside the app.
/// Nothing is loaded from the network.
final class GameViewController: UIViewController {
    private let saves = SaveStore()
    private let haptics = Haptics()
    private lazy var webView = makeWebView()

    // Thumbs swipe right up to the edges: ask the system to wait for a second swipe.
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var prefersStatusBarHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        UIDevice.current.userInterfaceIdiom == .pad ? .all : .allButUpsideDown
    }

    override func loadView() {
        view = webView
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        // After typing the boxer's name the page must come back to where it was.
        NotificationCenter.default.addObserver(
            self, selector: #selector(keyboardWillHide), name: UIResponder.keyboardWillHideNotification, object: nil)
        startGame()
    }

    @objc private func keyboardWillHide() {
        webView.scrollView.setContentOffset(.zero, animated: true)
    }

    private func makeWebView() -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(BundledWeb(), forURLScheme: BundledWeb.scheme)
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.userContentController.add(MessageRelay(self), name: "gong")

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

    /// Loads the page with the latest save already in place.
    private func startGame() {
        let content = webView.configuration.userContentController
        content.removeAllUserScripts()
        if let save = saves.load() {
            content.addUserScript(WKUserScript(
                source: "window.__gongSave = \(save);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        webView.load(URLRequest(url: BundledWeb.start))
    }

    /// Messages from the page: { k: "save", data: String } and { k: "haptic", v: String }.
    fileprivate func receive(_ body: Any) {
        guard let message = body as? [String: Any], let kind = message["k"] as? String else { return }
        switch kind {
        case "save": if let data = message["data"] as? String { saves.store(data) }
        case "haptic": if let name = message["v"] as? String { haptics.play(name) }
        default: break
        }
    }
}

extension GameViewController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.isOpaque = true // cheaper to compose from here on
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        action.request.url?.scheme == BundledWeb.scheme ? .allow : .cancel
    }

    /// The system may stop the page while the app is in the background: start again from the save.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        startGame()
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
        target?.receive(message.body)
    }
}
