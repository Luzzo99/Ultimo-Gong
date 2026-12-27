import StoreKit
import StoreKitTest
import UIKit
import XCTest
@testable import UltimoGong

/// A whole purchase with the pretended App Store of Xcode: ios/OathOfTheRing.storekit. No account, no money, nothing leaves the simulator.
@MainActor
final class StoreTests: XCTestCase {
    private var session: SKTestSession!
    private var store: Store!
    private var news: [[String: Any]] = []
    private let account = UUID().uuidString

    override func setUp() async throws {
        session = try SKTestSession(configurationFileNamed: "OathOfTheRing")
        session.resetToDefaultState()
        session.disableDialogs = true
        session.clearTransactions()
        news = []
        store = Store()
        store.scene = { UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first }
        store.tell = { [weak self] name, data in
            XCTAssertEqual(name, "store.update")
            self?.news.append(data)
        }
        try checkFile()
        // The daemon of a simulator that has just been turned on may need a moment before it knows the products.
        for _ in 0..<20 where try await items(["noads"]).isEmpty { try await Task.sleep(nanoseconds: 500_000_000) }
        let ready = try await !items(["noads"]).isEmpty
        try XCTSkipUnless(ready, "StoreKit of this simulator does not read the test file")
    }

    override func tearDown() async throws {
        session?.clearTransactions()
        session = nil
        store = nil
    }

    /// The products begin with the bundle id: whoever changes it has to make the file again.
    private func checkFile() throws {
        let file = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "OathOfTheRing", withExtension: "storekit"))
        let bundle = try XCTUnwrap(Bundle.main.bundleIdentifier)
        XCTAssertTrue(try String(contentsOf: file, encoding: .utf8).contains("\"\(bundle).noads\""), "run node tools/make_storekit.mjs")
    }

    private func items(_ skus: [String]) async throws -> [[String: Any]] {
        try await store.products(skus)["items"] as? [[String: Any]] ?? []
    }

    private func owed() async -> [[String: Any]] {
        await store.owed()["items"] as? [[String: Any]] ?? []
    }

    private func until(_ ready: () -> Bool) async {
        for _ in 0..<100 where !ready() { try? await Task.sleep(nanoseconds: 100_000_000) }
    }

    func testProducts() async throws {
        let answer = try await store.products(["gems_starter", "noads", "not_there"])
        let items = try XCTUnwrap(answer["items"] as? [[String: Any]])
        XCTAssertEqual(items.map { $0["id"] as? String }, ["gems_starter", "noads"])
        XCTAssertEqual(items[1]["micros"] as? Int, 4_990_000)
        XCTAssertEqual(items[1]["currency"] as? String, "EUR")
        XCTAssertTrue(try XCTUnwrap(items[1]["price"] as? String).contains("4"))
        XCTAssertEqual(answer["missing"] as? [String], ["not_there"])
    }

    /// Paid, brought to the server, written down, over.
    func testPurchase() async throws {
        let answer = try await store.buy("gems_starter", account: account, order: "o1")
        XCTAssertEqual(answer["state"] as? String, "paid")
        let tx = try XCTUnwrap(answer["tx"] as? String), receipt = try XCTUnwrap(answer["receipt"] as? String)
        XCTAssertEqual(receipt.split(separator: ".").count, 3)
        XCTAssertLessThanOrEqual(receipt.count, 20_000)
        let body = try XCTUnwrap(payload(receipt))
        XCTAssertEqual((body["appAccountToken"] as? String)?.lowercased(), account.lowercased())
        XCTAssertEqual(body["productId"] as? String, Bundle.main.bundleIdentifier! + ".gems_starter")

        let waiting = await owed()
        XCTAssertEqual(waiting.map { $0["tx"] as? String }, [tx])
        XCTAssertEqual(waiting.first?["id"] as? String, "gems_starter")
        try await store.finish(tx)
        let after = await owed()
        XCTAssertTrue(after.isEmpty)
        try await store.finish(tx) // twice is not a mistake
    }

    /// A parent has to say yes: the answer is «pending», and the money arrives later, by itself.
    func testAskToBuy() async throws {
        store.listen()
        session.askToBuyEnabled = true
        let answer = try await store.buy("pk_casa", account: account, order: nil)
        XCTAssertEqual(answer["state"] as? String, "pending")
        XCTAssertNil(answer["receipt"])
        let asked = try XCTUnwrap(session.allTransactions().first { $0.pendingAskToBuyConfirmation })
        try session.approveAskToBuyTransaction(identifier: asked.identifier)
        await until { !news.isEmpty }
        XCTAssertEqual(news.first?["state"] as? String, "paid")
        XCTAssertEqual(news.first?["id"] as? String, "pk_casa")
        XCTAssertNotNil(news.first?["receipt"])
    }

    func testRestoreAndRefund() async throws {
        store.listen()
        let bought = try await store.buy("noads", account: account, order: nil), tx = try XCTUnwrap(bought["tx"] as? String)
        try await store.finish(tx)
        let restored = try await store.restore()["receipts"] as? [String]
        XCTAssertEqual(restored?.count, 1)
        try session.refundTransaction(identifier: UInt(try XCTUnwrap(UInt64(tx))))
        await until { news.contains { $0["state"] as? String == "refunded" } }
        XCTAssertEqual(news.last?["state"] as? String, "refunded")
        XCTAssertEqual(news.last?["id"] as? String, "noads")
    }

    func testRefusals() async throws {
        for (sku, whose) in [("Gems", account), ("gems_starter", "me")] {
            do {
                _ = try await store.buy(sku, account: whose, order: nil)
                XCTFail(sku)
            } catch { XCTAssertEqual((error as? Refusal)?.fault, .bad) }
        }
        do {
            _ = try await store.buy("not_there", account: account, order: nil)
            XCTFail("bought nothing")
        } catch { XCTAssertEqual((error as? Refusal)?.fault, .unavailable) }
    }

    /// What Apple has signed, without looking at the signature: that is the server's work.
    private func payload(_ receipt: String) -> [String: Any]? {
        var text = receipt.split(separator: ".")[1].replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while text.count % 4 != 0 { text += "=" }
        return Data(base64Encoded: text).flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
    }
}
