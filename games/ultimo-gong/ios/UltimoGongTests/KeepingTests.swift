import Security
import XCTest
@testable import UltimoGong

/// A keychain made of a dictionary.
final class Drawer: Shelf {
    var things: [String: String] = [:]
    var stuck = false

    func read(_ key: String) -> String? {
        things[key]
    }

    func write(_ key: String, _ value: String?) -> Bool {
        if !stuck { things[key] = value }
        return !stuck
    }
}

/// What must not be lost: the career, the key of the account, the receipts.
@MainActor
final class KeepingTests: XCTestCase {
    private func folder() throws -> URL {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        addTeardownBlock { try? FileManager.default.removeItem(at: folder) }
        return folder
    }

    func testVault() throws {
        let drawer = Drawer(), vault = Vault(drawer)
        XCTAssertTrue(vault.all.isEmpty)
        try vault.keep("token", "abc")
        try vault.keep("owed", "[]")
        XCTAssertEqual(vault.all, ["token": "abc", "owed": "[]"])
        try vault.keep("token", nil)
        XCTAssertEqual(vault.all, ["owed": "[]"])
        XCTAssertThrowsError(try vault.keep("password", "x")) { XCTAssertEqual(($0 as? Refusal)?.fault, .bad) }
        drawer.stuck = true
        XCTAssertThrowsError(try vault.keep("token", "x")) { XCTAssertEqual(($0 as? Refusal)?.fault, .internal) }
    }

    /// The real one. A build without any signature at all has no right to it.
    func testKeychain() throws {
        let keychain = Keychain(), key = "test"
        let probe: [CFString: Any] = [
            kSecClass: kSecClassGenericPassword, kSecAttrService: "oath.probe", kSecAttrAccount: "probe", kSecValueData: Data(),
        ]
        let status = SecItemAdd(probe as CFDictionary, nil)
        SecItemDelete(probe as CFDictionary)
        try XCTSkipIf(status == errSecMissingEntitlement, "this build is not signed")
        addTeardownBlock { _ = keychain.write(key, nil) }
        XCTAssertTrue(keychain.write(key, nil))
        XCTAssertNil(keychain.read(key))
        XCTAssertTrue(keychain.write(key, "uno"))
        XCTAssertTrue(keychain.write(key, "due è più di uno"))
        XCTAssertEqual(keychain.read(key), "due è più di uno")
        XCTAssertTrue(keychain.write(key, nil))
        XCTAssertNil(keychain.read(key))
    }

    func testCareerIsKept() throws {
        let folder = try folder(), store = SaveStore(folder: folder)
        XCTAssertNil(store.load())
        XCTAssertTrue(store.store(#"{"born":5,"n":3,"name":"Nico"}"#))
        XCTAssertEqual(SaveStore(folder: folder).load(), #"{"born":5,"n":3,"name":"Nico"}"#)
    }

    func testOnlyACareerIsKept() throws {
        let store = SaveStore(folder: try folder())
        for text in ["", "null", "[1]", "{", "alert(1)", #"{"a":""# + String(repeating: "a", count: 200_000) + #""}"#] {
            XCTAssertFalse(store.store(text))
        }
        XCTAssertNil(store.load())
    }

    func testCareerNeverGoesBack() throws {
        let store = SaveStore(folder: try folder())
        XCTAssertTrue(store.store(#"{"born":5,"n":8}"#))
        XCTAssertFalse(store.store(#"{"born":5,"n":7}"#)) // the same one, older
        XCTAssertEqual(store.load(), #"{"born":5,"n":8}"#)
        XCTAssertTrue(store.store(#"{"born":5,"n":8,"x":1}"#))
        XCTAssertTrue(store.store(#"{"born":5,"n":9}"#))
        XCTAssertTrue(store.store(#"{"born":6,"n":1}"#)) // begun again
        XCTAssertEqual(store.load(), #"{"born":6,"n":1}"#)
    }

    /// A phone with no room, here a folder that is not there: the page has to hear it, because it tells the player. An older
    /// copy is another matter.
    func testWhatIsNotWrittenIsSaid() throws {
        let nowhere = try folder().appendingPathComponent("gone"), store = SaveStore(folder: nowhere)
        XCTAssertFalse(store.store(#"{"born":5,"n":3}"#))
        XCTAssertThrowsError(try store.keep(#"{"born":5,"n":4}"#)) { XCTAssertEqual(($0 as? Refusal)?.fault, .internal) }
        XCTAssertEqual(store.load(), #"{"born":5,"n":4}"#) // a page that starts again finds it
        XCTAssertNil(SaveStore(folder: nowhere).load())
        XCTAssertThrowsError(try store.keep(#"{"born":5,"n":3}"#)) { XCTAssertEqual(($0 as? Refusal)?.fault, .bad) }
        try FileManager.default.createDirectory(at: nowhere, withIntermediateDirectories: true) // there is room again
        XCTAssertNoThrow(try store.keep(#"{"born":5,"n":4}"#))
        XCTAssertEqual(SaveStore(folder: nowhere).load(), #"{"born":5,"n":4}"#)
    }

    /// The careers of the first versions do not say when they were born.
    func testOldCareers() {
        XCTAssertTrue(SaveStore.goesOn(from: ["n": 8.0], to: ["n": 1.0]))
        XCTAssertTrue(SaveStore.goesOn(from: ["born": 0.0, "n": 8.0], to: ["born": 0.0, "n": 1.0]))
        XCTAssertTrue(SaveStore.goesOn(from: ["born": 5.0], to: ["born": 5.0]))
        XCTAssertFalse(SaveStore.goesOn(from: ["born": 5.0, "n": 1.0], to: ["born": 5.0]))
    }
}
