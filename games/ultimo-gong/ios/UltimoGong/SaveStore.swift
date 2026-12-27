import Foundation

/// The career, kept as a small JSON file that is part of the device backup.
final class SaveStore {
    private let file: URL?
    private var latest: String?

    /// folder: only the tests say which.
    init(folder: URL? = nil) {
        let home = folder ?? (try? FileManager.default.url(
            for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true))
        file = home?.appendingPathComponent("career.json")
    }

    /// The newest there is. Only text that is really a JSON object is handed to the page.
    func load() -> String? {
        if latest == nil, let file, let data = try? Data(contentsOf: file), object(data) != nil {
            latest = String(data: data, encoding: .utf8)
        }
        return latest
    }

    /// false: it is not a career, or it is an older copy of the one that is here.
    @discardableResult
    func store(_ text: String) -> Bool {
        let data = Data(text.utf8)
        guard data.count < 200_000, let new = object(data) else { return false }
        if let old = load().flatMap({ object(Data($0.utf8)) }), !Self.goesOn(from: old, to: new) { return false }
        latest = text // also when the disk is full: a page that starts again finds it
        if let file { try? data.write(to: file, options: .atomic) }
        return true
    }

    /// The same career never goes back: a page that began from an older copy must not write over a newer one.
    /// `born` says which career it is, `n` how many times it was saved, as in farther() of web/src/career.js.
    static func goesOn(from old: [String: Any], to new: [String: Any]) -> Bool {
        guard let born = old["born"] as? Double, born > 0, new["born"] as? Double == born else { return true }
        return (new["n"] as? Double ?? 0) >= (old["n"] as? Double ?? 0)
    }

    private func object(_ data: Data) -> [String: Any]? {
        (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
    }
}
