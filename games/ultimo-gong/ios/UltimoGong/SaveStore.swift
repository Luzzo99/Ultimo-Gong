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

    /// false: see keep().
    @discardableResult
    func store(_ text: String) -> Bool {
        (try? keep(text)) != nil
    }

    /// Refused with `bad`: it is not a career, or it is an older copy of the one that is here. With `internal`: the
    /// phone has not written it, because it has no room. The page tells the player only of the second (docs/PONTE.md).
    func keep(_ text: String) throws {
        let data = Data(text.utf8)
        guard data.count < 200_000, let new = object(data) else { throw Refusal(.bad, "not a career, or too long") }
        if let old = load().flatMap({ object(Data($0.utf8)) }), !Self.goesOn(from: old, to: new) {
            throw Refusal(.bad, "older than the one that is here")
        }
        latest = text // also when the disk is full: a page that starts again finds it
        guard let file else { throw Refusal(.internal, "nowhere to write") }
        do { try data.write(to: file, options: .atomic) } catch {
            throw Refusal(.internal, "not written: \((error as NSError).domain) \((error as NSError).code)")
        }
    }

    /// The same career never goes back: a page that began from an older copy must not write over a newer one.
    /// `born` says which career it is, `n` how many times it was saved: the page never lets that count go back.
    static func goesOn(from old: [String: Any], to new: [String: Any]) -> Bool {
        guard let born = old["born"] as? Double, born > 0, new["born"] as? Double == born else { return true }
        return (new["n"] as? Double ?? 0) >= (old["n"] as? Double ?? 0)
    }

    private func object(_ data: Data) -> [String: Any]? {
        (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
    }
}
