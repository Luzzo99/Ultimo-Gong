import Foundation
import Security

/// Where the words are really put. The tests bring one of their own.
protocol Shelf {
    func read(_ key: String) -> String?
    /// nil takes it away. false: it could not be done.
    func write(_ key: String, _ value: String?) -> Bool
}

/// The few words that must outlive the memory of the web view: the key of the online account, the receipts not handed over yet, the videos still to be paid.
struct Vault {
    static let keys = ["token", "receipts", "owed"]
    static let longest = 500_000

    let shelf: any Shelf

    init(_ shelf: any Shelf = Keychain()) {
        self.shelf = shelf
    }

    /// Only what is there: a key without a value does not appear.
    var all: [String: String] {
        var found: [String: String] = [:]
        for key in Self.keys { found[key] = shelf.read(key) }
        return found
    }

    func keep(_ key: String, _ value: String?) throws {
        guard Self.keys.contains(key) else { throw Refusal(.bad, "k") }
        guard shelf.write(key, value) else { throw Refusal(.internal, "the keychain did not take \(key)") }
    }
}

/// Readable after the first unlock, and carried along by an encrypted backup: with a new phone the account is not lost, nor what was paid for.
struct Keychain: Shelf {
    private let service = (Bundle.main.bundleIdentifier ?? "oath") + ".keep"

    private func item(_ key: String) -> [CFString: Any] {
        [kSecClass: kSecClassGenericPassword, kSecAttrService: service, kSecAttrAccount: key]
    }

    func read(_ key: String) -> String? {
        var query = item(key)
        query[kSecReturnData] = true
        query[kSecMatchLimit] = kSecMatchLimitOne
        var found: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess, let data = found as? Data else {
            return nil
        }
        return String(data: data, encoding: .utf8)
    }

    func write(_ key: String, _ value: String?) -> Bool {
        guard let value else {
            let status = SecItemDelete(item(key) as CFDictionary)
            return status == errSecSuccess || status == errSecItemNotFound
        }
        let content: [CFString: Any] = [
            kSecValueData: Data(value.utf8), kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlock,
        ]
        let status = SecItemUpdate(item(key) as CFDictionary, content as CFDictionary)
        guard status == errSecItemNotFound else { return status == errSecSuccess }
        return SecItemAdd(item(key).merging(content) { $1 } as CFDictionary, nil) == errSecSuccess
    }
}
