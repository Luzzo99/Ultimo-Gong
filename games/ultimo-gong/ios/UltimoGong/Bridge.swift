import Foundation

/// Why a question could not be answered: the codes of docs/PONTE.md.
enum Fault: String {
    case offline, nofill, busy, cancelled, consent, unavailable, unsupported, bad, timeout
    case `internal`
}

struct Refusal: Error {
    let fault: Fault
    /// For the log only: nobody reads it on the screen.
    let note: String

    init(_ fault: Fault, _ note: String = "") {
        self.fault = fault
        self.note = note
    }
}

/// What came with a question. Every field is looked at before anything is done with it.
struct Arguments {
    let all: [String: Any]

    init(_ all: [String: Any] = [:]) {
        self.all = all
    }

    func text(_ key: String, longest: Int = 4_096) throws -> String {
        guard let text = all[key] as? String, !text.isEmpty, text.utf8.count <= longest else {
            throw Refusal(.bad, key)
        }
        return text
    }

    /// nil when it is not there, or null; refused when it is there and is something else.
    func maybe(_ key: String, longest: Int = 4_096) throws -> String? {
        guard let value = all[key], !(value is NSNull) else { return nil }
        guard let text = value as? String, text.utf8.count <= longest else { throw Refusal(.bad, key) }
        return text
    }

    func flag(_ key: String) throws -> Bool {
        guard let flag = all[key] as? Bool else { throw Refusal(.bad, key) }
        return flag
    }

    func list(_ key: String, most: Int = 200) throws -> [String] {
        guard let list = all[key] as? [String], !list.isEmpty, list.count <= most else { throw Refusal(.bad, key) }
        return list
    }

    func choice<Kind: RawRepresentable>(_ key: String, _ kind: Kind.Type) throws -> Kind where Kind.RawValue == String {
        guard let value = Kind(rawValue: try text(key)) else { throw Refusal(.bad, key) }
        return value
    }
}

/// One line of JSON, the same both ways.
enum Envelope {
    struct Question {
        let id: Int
        let op: String
        let arguments: Arguments
        /// It is addressed to us, but nothing can be done with it.
        let fault: Fault?
    }

    static let version = 1
    /// Twenty receipts of twenty thousand characters, and room to spare.
    static let longest = 1_500_000

    /// nil: it is not one of ours, or it carries no number to answer to.
    static func read(_ text: String) -> Question? {
        guard text.utf8.count <= longest,
              let object = (try? JSONSerialization.jsonObject(with: Data(text.utf8))) as? [String: Any],
              let id = object["id"] as? Int, id >= 0
        else { return nil }
        let op = object["op"] as? String ?? "", given = object["a"], all = given as? [String: Any]
        let known = object["v"] as? Int == version, sound = !op.isEmpty && (given == nil || all != nil)
        return Question(
            id: id, op: op, arguments: Arguments(all ?? [:]), fault: !known ? .unsupported : !sound ? .bad : nil)
    }

    static func answer(_ id: Int, _ result: [String: Any]) -> String {
        write(["v": version, "id": id, "ok": true, "r": result])
            ?? refusal(id, Refusal(.internal, "an answer that is not JSON"))
    }

    static func refusal(_ id: Int, _ refusal: Refusal) -> String {
        let why = ["code": refusal.fault.rawValue, "msg": String(refusal.note.prefix(300))]
        return write(["v": version, "id": id, "ok": false, "e": why]) ?? ""
    }

    static func event(_ name: String, _ data: [String: Any]) -> String? {
        write(["v": version, "ev": name, "d": data])
    }

    private static func write(_ object: [String: Any]) -> String? {
        guard JSONSerialization.isValidJSONObject(object),
              let data = try? JSONSerialization.data(withJSONObject: object, options: [.sortedKeys])
        else { return nil }
        return String(data: data, encoding: .utf8)
    }
}

/// Hands each question of the page to whoever can answer it, once, and keeps the news until the page listens.
/// It knows nothing of web views: the text leaves through `send`, so that all of it can be tried in a test.
@MainActor
final class Bridge {
    typealias Prompt = @MainActor (Arguments) throws -> [String: Any]
    typealias Patient = @MainActor (Arguments) async throws -> [String: Any]
    typealias Orphan = @MainActor (Arguments, [String: Any]) -> Void

    /// The first thing a page says.
    static let hello = "app.hello"
    private static let mostWaiting = 200

    var send: (String) -> Void = { _ in }
    private(set) var greeted = false

    private var prompt: [String: Prompt] = [:]
    private var patient: [String: Patient] = [:]
    private var orphan: [String: Orphan] = [:]
    private var asked = Set<Int>()
    private var waiting: [String] = []
    private var page = 0

    /// Done before the next question is even looked at: a save must not wait in a queue.
    func now(_ op: String, _ work: @escaping Prompt) {
        prompt[op] = work
    }

    /// Done when it is done: an advert, a purchase, a form.
    func later(_ op: String, _ work: @escaping Patient) {
        patient[op] = work
    }

    /// For an end that has to be heard of also when the page that asked has gone meanwhile: the question, and how it ended.
    func orphaned(_ op: String, _ work: @escaping Orphan) {
        orphan[op] = work
    }

    /// Another page is about to load. What the old one was waiting for has nobody to go to any more, and the numbers start again.
    func turn() {
        page += 1
        greeted = false
        asked = []
    }

    func hear(_ text: String) {
        guard let question = Envelope.read(text) else { return }
        let id = question.id
        if question.op == Self.hello, !greeted { turn() } // whatever was asked before was asked by the page that is going away
        if id != 0, !asked.insert(id).inserted { return }
        if let fault = question.fault {
            return refuse(id, Refusal(fault, question.op))
        }
        if let work = prompt[question.op] {
            do { answer(id, try work(question.arguments)) } catch { refuse(id, Self.refusal(error)) }
            if question.op == Self.hello { greet() }
        } else if let work = patient[question.op] {
            let from = page
            Task {
                do {
                    let result = try await work(question.arguments)
                    if from == page { answer(id, result) } else { orphan[question.op]?(question.arguments, result) }
                } catch {
                    if from == page { refuse(id, Self.refusal(error)) }
                }
            }
        } else {
            refuse(id, Refusal(.unsupported, question.op))
        }
    }

    /// News for the page. Before it has said hello they wait in line.
    func tell(_ name: String, _ data: [String: Any] = [:]) {
        guard let text = Envelope.event(name, data) else { return }
        if greeted { return send(text) }
        waiting.append(text)
        if waiting.count > Self.mostWaiting { waiting.removeFirst() }
    }

    private func greet() {
        greeted = true
        let news = waiting
        waiting = []
        news.forEach(send)
    }

    private func answer(_ id: Int, _ result: [String: Any]) {
        if id != 0 { send(Envelope.answer(id, result)) }
    }

    private func refuse(_ id: Int, _ refusal: Refusal) {
        if id != 0 { send(Envelope.refusal(id, refusal)) }
    }

    private static func refusal(_ error: any Error) -> Refusal {
        error as? Refusal ?? Refusal(.internal, String(describing: error))
    }
}

/// Something that ends once, whoever says it first: the advert that closes, or the clock that got tired of waiting.
@MainActor
final class Once<Value: Sendable> {
    private var value: Value?
    private var waiting: CheckedContinuation<Value, Never>?

    var over: Bool { value != nil }

    func give(_ value: Value) {
        guard self.value == nil else { return }
        self.value = value
        waiting?.resume(returning: value)
        waiting = nil
    }

    func get() async -> Value {
        if let value { return value }
        return await withCheckedContinuation { waiting = $0 }
    }
}
