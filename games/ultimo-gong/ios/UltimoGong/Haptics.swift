import UIKit

/// Vibrations for punches, blocks and knockdowns. The names come from `buzz` in web/src/main.js.
@MainActor
final class Haptics {
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let medium = UIImpactFeedbackGenerator(style: .medium)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)
    private let notice = UINotificationFeedbackGenerator()

    func play(_ name: String) {
        switch name {
        case "light": hit(light)
        case "medium": hit(medium)
        case "heavy": hit(heavy)
        case "success": notice.notificationOccurred(.success)
        case "error": notice.notificationOccurred(.error)
        default: break
        }
    }

    private func hit(_ generator: UIImpactFeedbackGenerator) {
        generator.impactOccurred()
        generator.prepare() // the next punch is rarely far away
    }
}
