import StoreKit
import UIKit

/// The same thing has two names: `gems_starter` in our catalogue, `<bundle id>.gems_starter` at Apple.
struct Label {
    let prefix: String

    init(bundle: String) {
        prefix = bundle + "."
    }

    /// nil: it is not a name of our catalogue.
    func apple(_ sku: String) -> String? {
        sku.range(of: "^[a-z][a-z0-9_]{0,59}$", options: .regularExpression) == nil ? nil : prefix + sku
    }

    /// nil: it is not one of ours.
    func sku(_ product: String) -> String? {
        guard product.hasPrefix(prefix) else { return nil }
        let sku = String(product.dropFirst(prefix.count))
        return apple(sku) == nil ? nil : sku
    }
}

/// Purchases with StoreKit 2. The app never gives anything by itself: it brings Apple's signed paper to the page, the page to the server, and only when the
/// server has written it down does the page say that the transaction is over (`finish`). Until then Apple keeps giving it back, at every launch.
@MainActor
final class Store {
    /// Somebody may have forbidden purchases on this device: then the page does not speak of them.
    static var here: Bool { AppStore.canMakePayments }

    var tell: (String, [String: Any]) -> Void = { _, _ in }
    var scene: () -> UIWindowScene? = { nil }
    /// A purchase that is over: recorded by the server.
    var sold: (StoreKit.Transaction) -> Void = { _ in }

    private let label: Label
    private var shelf: [String: Product] = [:]
    private var buying = false
    private var ear: Task<Void, Never>?

    init(bundle: String = Bundle.main.bundleIdentifier ?? "") {
        label = Label(bundle: bundle)
    }

    deinit {
        ear?.cancel()
    }

    /// From the very first moment of the app: a purchase approved by a parent, made in the App Store or on another device, or a refund, arrives when it wants.
    func listen() {
        guard ear == nil else { return }
        ear = Task { [weak self] in
            for await paper in StoreKit.Transaction.updates {
                guard let self else { return }
                if var news = self.news(paper) {
                    news["state"] = paper.unsafePayloadValue.revocationDate == nil ? "paid" : "refunded"
                    self.tell("store.update", news)
                }
            }
        }
    }

    func products(_ skus: [String]) async throws -> [String: Any] {
        let found = try await fetch(skus, again: true)
        let items = skus.compactMap { sku in
            found[sku].map { product -> [String: Any] in
                [
                    "id": sku, "price": product.displayPrice, "title": product.displayName,
                    "micros": Int((NSDecimalNumber(decimal: product.price).doubleValue * 1_000_000).rounded()),
                    "currency": product.priceFormatStyle.currencyCode,
                ]
            }
        }
        return ["items": items, "missing": skus.filter { found[$0] == nil }]
    }

    /// account: the public number of the account, that Apple writes in the paper. The number of the order is only checked: Apple has no place for it.
    func buy(_ sku: String, account: String, order: String?) async throws -> [String: Any] {
        guard let account = UUID(uuidString: account) else { throw Refusal(.bad, "account") }
        guard Self.here else { throw Refusal(.unavailable, "purchases are not allowed on this device") }
        guard !buying else { throw Refusal(.busy, "another purchase is open") }
        buying = true
        defer { buying = false }
        guard let product = try await fetch([sku], again: false)[sku] else { throw Refusal(.unavailable, "not on sale: \(sku)") }
        guard let scene = scene() else { throw Refusal(.unavailable, "no window") }
        do {
            switch try await product.purchase(confirmIn: scene, options: [.appAccountToken(account)]) {
            case .success(let paper):
                var news = news(paper) ?? [:]
                news["id"] = nil
                news["state"] = "paid"
                return news
            case .pending: return ["state": "pending"]
            case .userCancelled: return ["state": "cancelled"]
            @unknown default: throw Refusal(.internal, "a new kind of answer")
            }
        } catch {
            let refusal = Self.refusal(error)
            if refusal.fault == .cancelled { return ["state": "cancelled"] }
            throw refusal
        }
    }

    /// How a purchase ended, for a page that never asked for it: the one that did was stopped by the system while he was paying. The same news as of one that arrives by
    /// itself. nil: there is nothing to say.
    static func late(_ sku: String, _ end: [String: Any]) -> [String: Any]? {
        guard let state = end["state"] as? String, state != "cancelled" else { return nil }
        return end.merging(["id": sku]) { $1 }
    }

    /// Everything that is paid and not over yet.
    func owed() async -> [String: Any] {
        var items: [[String: Any]] = []
        for await paper in StoreKit.Transaction.unfinished {
            if let news = news(paper) { items.append(news) }
        }
        return ["items": items]
    }

    /// Only after the server has written it down. One that is not there any more is over already.
    func finish(_ tx: String) async throws {
        guard let id = UInt64(tx) else { throw Refusal(.bad, "tx") }
        for await paper in StoreKit.Transaction.unfinished where paper.unsafePayloadValue.id == id {
            await paper.unsafePayloadValue.finish()
            sold(paper.unsafePayloadValue)
            return
        }
    }

    /// Only from the button: Apple may ask for the password.
    func restore() async throws -> [String: Any] {
        do { try await AppStore.sync() } catch { throw Self.refusal(error) }
        var receipts: [String] = []
        for await paper in StoreKit.Transaction.currentEntitlements where news(paper) != nil {
            receipts.append(paper.jwsRepresentation)
        }
        for await paper in StoreKit.Transaction.unfinished where news(paper) != nil {
            if !receipts.contains(paper.jwsRepresentation) { receipts.append(paper.jwsRepresentation) }
        }
        return ["receipts": receipts]
    }

    /// Whether the phone believes the signature or not is not asked: the server is the one that checks it, and a clock that is wrong must not eat a payment.
    private func news(_ paper: VerificationResult<StoreKit.Transaction>) -> [String: Any]? {
        let transaction = paper.unsafePayloadValue
        guard let sku = label.sku(transaction.productID) else { return nil }
        return ["tx": String(transaction.id), "id": sku, "receipt": paper.jwsRepresentation]
    }

    /// again: the price too, that may have changed with the country of the account.
    private func fetch(_ skus: [String], again: Bool) async throws -> [String: Product] {
        let names = try skus.map { sku -> String in
            guard let name = label.apple(sku) else { throw Refusal(.bad, sku) }
            return name
        }
        if again || skus.contains(where: { shelf[$0] == nil }) {
            do {
                for product in try await Product.products(for: names) {
                    if let sku = label.sku(product.id) { shelf[sku] = product }
                }
            } catch { throw Self.refusal(error) }
        }
        return shelf.filter { skus.contains($0.key) }
    }

    static func refusal(_ error: any Error) -> Refusal {
        let note = String(describing: error)
        switch error {
        case let refusal as Refusal: return refusal
        case StoreKitError.userCancelled: return Refusal(.cancelled, note)
        case StoreKitError.networkError: return Refusal(.offline, note)
        case StoreKitError.notAvailableInStorefront: return Refusal(.unavailable, note)
        case is Product.PurchaseError: return Refusal(.unavailable, note)
        case is URLError: return Refusal(.offline, note)
        default: return Refusal(.internal, note)
        }
    }
}
