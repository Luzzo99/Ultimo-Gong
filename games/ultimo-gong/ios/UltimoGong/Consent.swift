import AppTrackingTransparency
import UIKit
#if canImport(UserMessagingPlatform)
@preconcurrency import UserMessagingPlatform
#endif

/// Who is playing, as the page has asked. Under fourteen the page never gets as far as here.
enum Age: String {
    case teen, adult
}

/// Google's form for the choices on adverts (UMP). It is asked for at every launch, once, and shows itself only when the law wants it.
/// The question of iOS on tracking is NOT asked from here: UMP asks it, after its own form and only when it still makes sense. Asking for it after somebody
/// has said no is a known reason for a refusal by App Review. What is needed for that is the «IDFA» message, published on the AdMob site.
@MainActor
final class Consent {
    /// Whether this copy of the app has the library in it.
    static var here: Bool {
        #if canImport(UserMessagingPlatform)
        true
        #else
        false
        #endif
    }

    var screen: () -> UIViewController? = { nil }
    private var fresh = false
    private var open = false

    /// Whether adverts may be asked for. The answer of the last launch stays good.
    var can: Bool {
        #if canImport(UserMessagingPlatform)
        ConsentInformation.shared.canRequestAds
        #else
        false
        #endif
    }

    /// The age is not told to UMP: in Italy who is fourteen decides by himself (Codice privacy, 2-quinquies). It is told to the adverts, see Ads.start.
    func gather(_ age: Age) async throws -> [String: Any] {
        #if canImport(UserMessagingPlatform)
        guard !open else { throw Refusal(.busy, "a form is open") }
        open = true
        defer { open = false }
        if !fresh, await update() {
            fresh = true
            // A form that does not open is no reason to stop: without it `can` stays as it was.
            if let screen = screen(), screen.presentedViewController == nil {
                try? await ConsentForm.loadAndPresentIfRequired(from: screen)
            }
        }
        return state
        #else
        throw Refusal(.unavailable, "no consent library in this copy")
        #endif
    }

    /// The same choices again, from the settings.
    func options() async throws -> [String: Any] {
        #if canImport(UserMessagingPlatform)
        guard !open, let screen = screen(), screen.presentedViewController == nil else {
            throw Refusal(.busy, "a form is open")
        }
        // Nothing to choose here: the answer is how things stand, as on Android.
        guard ConsentInformation.shared.privacyOptionsRequirementStatus == .required else { return state }
        open = true
        defer { open = false }
        do { try await ConsentForm.presentPrivacyOptionsForm(from: screen) } catch {
            throw Refusal(.unavailable, String(describing: error))
        }
        return state
        #else
        throw Refusal(.unavailable, "no consent library in this copy")
        #endif
    }

    #if canImport(UserMessagingPlatform)
    /// true: Google has said how things stand today. Without network it says nothing, and nobody waits more than fifteen seconds.
    private func update() async -> Bool {
        let done = Once<Bool>()
        ConsentInformation.shared.requestConsentInfoUpdate(with: RequestParameters()) { error in
            let fine = error == nil
            Task { @MainActor in done.give(fine) }
        }
        Task {
            try? await Task.sleep(for: .seconds(15))
            done.give(false)
        }
        return await done.get()
    }

    private var state: [String: Any] {
        ["can": can, "options": options(ConsentInformation.shared.privacyOptionsRequirementStatus), "att": Self.tracking]
    }

    private func options(_ status: PrivacyOptionsRequirementStatus) -> String {
        switch status {
        case .required: "required"
        case .notRequired: "notRequired"
        default: "unknown"
        }
    }
    #endif

    static var tracking: String {
        switch ATTrackingManager.trackingAuthorizationStatus {
        case .authorized: "authorized"
        case .denied: "denied"
        case .restricted: "restricted"
        case .notDetermined: "notDetermined"
        @unknown default: "none"
        }
    }
}
