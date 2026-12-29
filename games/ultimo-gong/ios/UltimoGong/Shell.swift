import StoreKit
import UIKit

/// Everything that the app lends to the page, tied to the names of docs/PONTE.md. It is born with the app and outlives every page.
@MainActor
final class Shell {
    let bridge = Bridge()
    let saves: SaveStore
    let vault: Vault
    let store = Store()
    let ads = Ads()
    let consent = Consent()
    let metrics = Metrics()
    let heat = Heat()
    private let haptics = Haptics()
    /// Who shows the page. All that opens over it asks here.
    weak var screen: GameViewController?
    /// How the page before this one has ended, if it has gone while somebody was looking. The next one reads it in the script and draws less; it is told until one has said hello (docs/PONTE.md, `fell`).
    private var fell: String?

    init(saves: SaveStore = SaveStore(), vault: Vault = Vault()) {
        self.saves = saves
        self.vault = vault
        store.tell = { [weak self] in self?.bridge.tell($0, $1) }
        store.scene = { [weak self] in self?.screen?.view.window?.windowScene }
        store.sold = { [weak self] in self?.metrics.sold($0) }
        ads.tell = { [weak self] in self?.bridge.tell($0, $1) }
        ads.screen = { [weak self] in self?.screen }
        ads.allowed = { [weak self] in self?.consent.can ?? false }
        consent.screen = { [weak self] in self?.screen }
        consent.changed = { [weak self] in self?.ads.forget() }
        heat.tell = { [weak self] in self?.bridge.tell("app.heat", $0.data) }
        heat.heard = { [weak self] in self?.bridge.greeted == true && UIApplication.shared.applicationState == .active }
        app()
        adverts()
        till()
        statistics()
    }

    /// What this copy, with this configuration, really can do. The page shows no button for what is not here.
    var caps: [String] {
        var caps = ["save", "haptic", "keep", "url", "share", "copy", "review", "heat"]
        if Ads.here, Consent.here, ads.units.full { caps += ["consent", "ads"] + (ads.units.strip ? ["banner"] : []) }
        if Store.here { caps.append("store") }
        if Metrics.here { caps.append("stats") }
        return caps
    }

    /// How the options start where nobody has chosen yet: no blood, for the age that the App Store writes on the game. The same on Android (Host.kt).
    static let defaults = ["blood": false]

    /// What the page finds before its first line runs. It is written again for every page, so that it always brings the latest career.
    func script() -> String {
        let info = Bundle.main.infoDictionary ?? [:], save = saves.load()
        var host: [String: Any] = [
            "v": Envelope.version, "platform": "ios", "caps": caps, "keep": vault.all,
            "save": save as Any? ?? NSNull(), "insets": insets, "defaults": Self.defaults, "heat": heat.now(),
            "app": [
                "version": info["CFBundleShortVersionString"] as? String ?? "",
                "build": info["CFBundleVersion"] as? String ?? "",
                "bundle": Bundle.main.bundleIdentifier ?? "", "os": UIDevice.current.systemVersion,
            ],
        ]
        if let fell { host["fell"] = fell }
        guard let data = try? JSONSerialization.data(withJSONObject: host), let text = String(data: data, encoding: .utf8)
        else { return "" }
        return "window.__oathHost = \(text);" + (save.map { "\nwindow.__gongSave = \($0);" } ?? "")
    }

    /// The page has gone by itself. front: for how many seconds the app had been in front, nil if it was not.
    /// In the background the system stops a page as a habit, and an app that was asleep hears of it only when it is in front again: in the first three seconds it means nothing.
    func fallen(front: TimeInterval?) {
        if let front, front >= 3 { fell = "gone" }
    }

    var insets: [String: Any] {
        let safe = screen?.view.safeAreaInsets ?? .zero
        return ["t": Double(safe.top), "r": Double(safe.right), "b": Double(safe.bottom), "l": Double(safe.left)]
    }

    /// The old handler of the page, that knows only these two: { k: "save", data } and { k: "haptic", v }.
    func old(_ body: Any) {
        guard let message = body as? [String: Any], let kind = message["k"] as? String else { return }
        switch kind {
        case "save": if let data = message["data"] as? String { saves.store(data) }
        case "haptic": if let name = message["v"] as? String { haptics.play(name) }
        default: break
        }
    }

    // MARK: - The app itself

    private func app() {
        bridge.now(Bridge.hello) { [unowned self] _ in
            fell = nil // it has read it
            screen?.greeted()
            Task { heat.look() } // the answer first: the page has been some time on its way
            return ["insets": insets, "keyboard": screen?.keyboard ?? false]
        }
        bridge.now("app.save") { [unowned self] in
            try saves.keep(try $0.text("data", longest: 200_000))
            return [:]
        }
        bridge.now("app.haptic") { [unowned self] in
            haptics.play(try $0.text("v"))
            return [:]
        }
        bridge.now("app.keep") { [unowned self] in
            try vault.keep(try $0.text("k"), try $0.maybe("v", longest: Vault.longest))
            return [:]
        }
        bridge.now("app.copy") {
            UIPasteboard.general.string = try $0.text("text", longest: 20_000)
            return [:]
        }
        bridge.now("app.reload") { [unowned self] _ in
            // The answer first: after this there is no page to give it to.
            Task { screen?.startGame() }
            return [:]
        }
        // Only Android has a back button of its own.
        bridge.now("app.depth") { _ in [:] }
        bridge.now("app.review") { [unowned self] _ in
            if let scene = screen?.view.window?.windowScene { AppStore.requestReview(in: scene) }
            return [:]
        }
        bridge.later("app.url") {
            let url = try Self.link(try $0.text("url"))
            guard await UIApplication.shared.open(url) else { throw Refusal(.unavailable, "nobody opens it") }
            return [:]
        }
        bridge.later("app.share") { [unowned self] in
            let text = try $0.text("text", longest: 20_000), title = try $0.maybe("title") ?? ""
            let url = try $0.maybe("url").map { try Self.link($0) }
            return ["done": try await share(title, text, url)]
        }
    }

    /// The only addresses that leave the game.
    static func link(_ text: String) throws -> URL {
        guard let url = URL(string: text), url.scheme?.lowercased() == "https", let host = url.host, !host.isEmpty,
              url.user == nil, url.password == nil
        else { throw Refusal(.bad, "url") }
        return url
    }

    private func share(_ title: String, _ text: String, _ url: URL?) async throws -> Bool {
        guard let screen, let view = screen.view, screen.presentedViewController == nil else {
            throw Refusal(.busy, "something else is open")
        }
        let items: [Any] = [Letter(title: title, text: text)] + (url.map { [$0] } ?? [])
        let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil), end = Once<Bool>()
        sheet.completionWithItemsHandler = { _, done, _, _ in end.give(done) }
        // On an iPad it hangs from a point of the page.
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 40, width: 1, height: 1)
        screen.present(sheet, animated: true)
        return await end.get()
    }

    // MARK: - Consent and adverts

    private func adverts() {
        bridge.later("consent.gather") { [unowned self] in
            try await consent.gather(try $0.choice("age", Age.self), form: $0.all["form"] == nil || (try $0.flag("form")))
        }
        bridge.later("consent.options") { [unowned self] _ in try await consent.options() }
        bridge.now("ads.start") { [unowned self] in
            try ads.start(try $0.choice("age", Age.self))
            return ["ready": true]
        }
        bridge.later("ads.load") { [unowned self] in
            ["ready": try await ads.load(try $0.choice("kind", AdKind.self))]
        }
        bridge.later("ads.show") { [unowned self] in
            let kind = try $0.choice("kind", AdKind.self)
            let end = try await ads.show(kind, user: try $0.maybe("user"), data: try $0.maybe("data"))
            return ["shown": end.shown, "earned": end.earned]
        }
        bridge.now("ads.banner") { [unowned self] in ["h": Double(try ads.banner(try $0.flag("on")))] }
    }

    // MARK: - Purchases

    private func till() {
        bridge.later("store.products") { [unowned self] in try await store.products(try $0.list("ids")) }
        bridge.later("store.buy") { [unowned self] in
            try await store.buy(try $0.text("id"), account: try $0.text("account"), order: try $0.maybe("order"))
        }
        bridge.orphaned("store.buy") { [unowned self] in
            if let sku = try? $0.text("id"), let news = Store.late(sku, $1) { bridge.tell("store.update", news) }
        }
        bridge.later("store.owed") { [unowned self] _ in await store.owed() }
        bridge.later("store.finish") { [unowned self] in
            try await store.finish(try $0.text("tx"))
            return [:]
        }
        bridge.later("store.restore") { [unowned self] _ in try await store.restore() }
    }

    // MARK: - Statistics

    private func statistics() {
        bridge.now("stats.consent") { [unowned self] in
            try metrics.allow(try $0.flag("on"))
            return [:]
        }
        bridge.now("stats.log") { [unowned self] in
            try metrics.log(try $0.text("name"), $0.all["p"] as? [String: Any] ?? [:])
            return [:]
        }
        bridge.now("stats.user") { [unowned self] in
            try metrics.user(try $0.text("k"), try $0.maybe("v"))
            return [:]
        }
    }
}

/// What is shared, with the title as the subject of an e-mail.
private final class Letter: NSObject, UIActivityItemSource {
    private let title: String
    private let text: String

    init(title: String, text: String) {
        self.title = title
        self.text = text
    }

    func activityViewControllerPlaceholderItem(_ controller: UIActivityViewController) -> Any {
        text
    }

    func activityViewController(_ controller: UIActivityViewController, itemForActivityType type: UIActivity.ActivityType?) -> Any? {
        text
    }

    func activityViewController(_ controller: UIActivityViewController, subjectForActivityType type: UIActivity.ActivityType?) -> String {
        title
    }
}
