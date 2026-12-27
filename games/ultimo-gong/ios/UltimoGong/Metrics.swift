import Foundation
import StoreKit
#if canImport(FirebaseAnalytics) && canImport(FirebaseCore)
import FirebaseAnalytics
import FirebaseCore
#endif

/// The statistics of the game (Firebase). They are off, and the library is not even started, until the player says yes.
/// What may be said is decided in web/src/metrics.js; here it is only checked that it has the shape of an event.
@MainActor
final class Metrics {
    /// The library is in this copy of the app, and so is the file that says whose statistics they are.
    static let here: Bool = {
        #if canImport(FirebaseAnalytics) && canImport(FirebaseCore)
        Bundle.main.url(forResource: "GoogleService-Info", withExtension: "plist") != nil
        #else
        false
        #endif
    }()

    private(set) var on = false

    func allow(_ yes: Bool) throws {
        guard Self.here else { throw Refusal(.unavailable, "no statistics in this copy") }
        #if canImport(FirebaseAnalytics) && canImport(FirebaseCore)
        if yes, FirebaseApp.app() == nil { FirebaseApp.configure() }
        guard FirebaseApp.app() != nil else { return } // no, and it had never been yes: there is nothing to stop
        // Only the statistics. What the adverts may use is asked by Google's own form, see Consent.
        Analytics.setConsent([
            .analyticsStorage: yes ? .granted : .denied, .adStorage: .denied, .adUserData: .denied,
            .adPersonalization: .denied,
        ])
        Analytics.setAnalyticsCollectionEnabled(yes)
        if on, !yes { Analytics.resetAnalyticsData() }
        on = yes
        #endif
    }

    func log(_ name: String, _ values: [String: Any]) throws {
        let event = try Self.event(name, values)
        guard on else { return }
        #if canImport(FirebaseAnalytics) && canImport(FirebaseCore)
        Analytics.logEvent(event.name, parameters: event.values)
        #else
        _ = event
        #endif
    }

    func user(_ key: String, _ value: String?) throws {
        guard Self.named(key, longest: 24), (value ?? "").count <= 36 else { throw Refusal(.bad, "k") }
        guard on else { return }
        #if canImport(FirebaseAnalytics) && canImport(FirebaseCore)
        Analytics.setUserProperty(value, forName: key)
        #endif
    }

    /// A purchase that the server has recorded. StoreKit 2 is not counted by itself, and the page never says anything about money: it would be counted twice.
    func sold(_ transaction: StoreKit.Transaction) {
        guard on, transaction.revocationDate == nil else { return }
        #if canImport(FirebaseAnalytics) && canImport(FirebaseCore)
        Analytics.logTransaction(transaction)
        #endif
    }

    /// Google's limits: forty letters for a name, twenty-five values, a hundred letters for each.
    static func event(_ name: String, _ values: [String: Any]) throws -> (name: String, values: [String: Any]) {
        guard named(name, longest: 40), values.count <= 25 else { throw Refusal(.bad, "name") }
        var clean: [String: Any] = [:]
        for (key, value) in values {
            guard named(key, longest: 40) else { throw Refusal(.bad, key) }
            if let text = value as? String { clean[key] = String(text.prefix(100)) }
            else if let whole = value as? Int { clean[key] = whole }
            else if let number = value as? Double, number.isFinite { clean[key] = number }
            else { throw Refusal(.bad, key) }
        }
        return (name, clean)
    }

    private static func named(_ name: String, longest: Int) -> Bool {
        name.count <= longest && name.range(of: "^[a-z][a-z0-9_]*$", options: .regularExpression) != nil
            && !["firebase_", "google_", "ga_"].contains(where: name.hasPrefix)
    }
}
