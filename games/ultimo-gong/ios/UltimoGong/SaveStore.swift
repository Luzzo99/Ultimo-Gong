import Foundation

/// The career, kept as a small JSON file that is part of the device backup.
struct SaveStore {
    private let file: URL? = {
        let folder = try? FileManager.default.url(
            for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        return folder?.appendingPathComponent("career.json")
    }()

    /// Only text that is really a JSON object is handed to the page.
    func load() -> String? {
        guard let file, let data = try? Data(contentsOf: file), isObject(data) else { return nil }
        return String(data: data, encoding: .utf8)
    }

    func store(_ text: String) {
        guard let file, let data = text.data(using: .utf8), data.count < 200_000, isObject(data) else { return }
        try? data.write(to: file, options: .atomic)
    }

    private func isObject(_ data: Data) -> Bool {
        (try? JSONSerialization.jsonObject(with: data)) is [String: Any]
    }
}
