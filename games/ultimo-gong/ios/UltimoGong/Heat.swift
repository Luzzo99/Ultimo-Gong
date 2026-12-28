import Foundation

/// How hot the phone is, and whether he has asked it to save power: the page can lighten its pictures before the phone slows everything down.
/// It is told to the page and to nobody else: no log, no statistics. The same on Android (Heat.kt).
@MainActor
final class Heat {
    struct State: Equatable {
        /// 0 cool, 1 warm, 2 hot, 3 very hot.
        let k: Int
        let low: Bool

        var data: [String: Any] { ["k": k, "low": low] }
    }

    var read: () -> State = {
        State(k: Heat.step(ProcessInfo.processInfo.thermalState), low: ProcessInfo.processInfo.isLowPowerModeEnabled)
    }
    var tell: (State) -> Void = { _ in }
    /// Whether the page listens, and somebody is looking at it.
    var heard: () -> Bool = { false }

    /// The least time between one word and the next.
    let pace: Duration
    private var known: State? // by the page
    private var resting = false

    init(pace: Duration = .seconds(1)) {
        self.pace = pace
    }

    nonisolated static func step(_ state: ProcessInfo.ThermalState) -> Int {
        switch state {
        case .nominal: return 0
        case .fair: return 1
        case .serious: return 2
        case .critical: return 3
        @unknown default: return 3 // what is invented after «critical» is not cooler
        }
    }

    /// For the page that is about to open: it finds it by itself.
    func now() -> [String: Any] {
        let state = read()
        known = state
        return state.data
    }

    /// Something may have changed. The next page finds it in any case; the one that is there hears it only while it listens and somebody is looking, otherwise as soon as both are true again.
    /// Of what changes during the rest only the last is said.
    func look() {
        let state = read()
        guard state != known, !resting, heard() else { return }
        known = state
        tell(state)
        resting = true
        Task { [weak self, pace] in
            try? await Task.sleep(for: pace)
            self?.resting = false
            self?.look()
        }
    }
}
