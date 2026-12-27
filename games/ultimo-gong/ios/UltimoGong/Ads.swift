import AVFAudio
import UIKit
#if canImport(GoogleMobileAds)
@preconcurrency import GoogleMobileAds
#endif

/// The names of our places at AdMob. They come from ios/Config, through Info.plist: Google's test ones in Debug, nothing in Release until the owner writes his.
struct AdUnits {
    let app: String
    let inter: String
    let reward: String
    let banner: String

    init(_ info: [String: Any]) {
        func id(_ key: String) -> String {
            (info[key] as? String ?? "").trimmingCharacters(in: .whitespaces)
        }
        app = id("GADApplicationIdentifier")
        inter = id("OathAdInter")
        reward = id("OathAdReward")
        banner = id("OathAdBanner")
    }

    var full: Bool { !app.isEmpty && !inter.isEmpty && !reward.isEmpty }
    /// The strip can be left out.
    var strip: Bool { full && !banner.isEmpty }
}

enum AdKind: String {
    case inter, reward
}

/// The game plays along with the silent switch and with the music of other apps, and wants that back after an advert.
enum Sound {
    static func claim() {
        try? AVAudioSession.sharedInstance().setCategory(.ambient)
        try? AVAudioSession.sharedInstance().setActive(true)
    }
}

/// Google's adverts. When one may be shown is the business of the page; here it is only loaded, shown, and told how it went.
@MainActor
final class Ads: NSObject {
    static var here: Bool {
        #if canImport(GoogleMobileAds)
        true
        #else
        false
        #endif
    }

    let units: AdUnits
    var screen: () -> UIViewController? = { nil }
    var allowed: () -> Bool = { false }
    var tell: (String, [String: Any]) -> Void = { _, _ in }

    /// Opaque, over the page, along the bottom edge. The page leaves room for it, and nothing of the page is ever under it.
    let strip = UIView()
    /// How much of the page it covers, in points, above the safe area.
    private(set) var height: CGFloat = 0

    /// An advert kept too long is not paid for any more: Google gives it an hour.
    private static let good: TimeInterval = 55 * 60

    #if canImport(GoogleMobileAds)
    private var started = false
    private var age: Age?
    /// Goes up when the choices change: what was asked for before is not shown any more.
    private var round = 0
    private var inter: InterstitialAd?
    private var reward: RewardedAd?
    private var since: [AdKind: Date] = [:]
    private var loading: [AdKind: Task<Bool, Never>] = [:]
    private var showing: Once<Bool>?
    private var kind = AdKind.inter
    private var opened = false
    private var earned = false
    private var banner: BannerView?
    #endif

    init(units: AdUnits = AdUnits(Bundle.main.infoDictionary ?? [:])) {
        self.units = units
        super.init()
        strip.backgroundColor = UIColor(named: "Ink")
        strip.isHidden = true
    }

    /// The age is told to Google before anything is asked for: for a teenager there are no personal adverts, whatever he has answered to the form.
    func start(_ age: Age) throws {
        guard Self.here, units.full else { throw Refusal(.unavailable, "no adverts in this copy") }
        guard allowed() else { throw Refusal(.consent) }
        #if canImport(GoogleMobileAds)
        MobileAds.shared.requestConfiguration.maxAdContentRating = .teen
        MobileAds.shared.requestConfiguration.ageRestrictedTreatment = age == .teen ? .teen : .unspecified
        if age != self.age { forget() }
        self.age = age
        guard !started else { return }
        started = true
        MobileAds.shared.start()
        #endif
    }

    /// He has chosen again: the adverts and the strip fetched under the choice of before are thrown away, also the ones still on their way, and the page knows.
    func forget() {
        #if canImport(GoogleMobileAds)
        guard started else { return }
        round += 1
        for kind in [AdKind.inter, .reward] where since[kind] != nil {
            drop(kind)
            tell("ads.state", ["kind": kind.rawValue, "ready": false])
        }
        let up = banner != nil
        unhang()
        if up, (try? ready()) != nil { hang() }
        #endif
    }

    /// false: there is none today. It is not an error, it happens every day.
    func load(_ kind: AdKind) async throws -> Bool {
        #if canImport(GoogleMobileAds)
        try ready()
        if fresh(kind) { return true }
        if let task = loading[kind] { return await task.value }
        let task = Task { await fetch(kind) }
        loading[kind] = task
        let got = await task.value
        loading[kind] = nil
        return got
        #else
        throw Refusal(.unavailable, "no adverts in this copy")
        #endif
    }

    /// Comes back when the advert is closed. user, data: they go to Google before it opens, and from Google to our server, signed.
    func show(_ kind: AdKind, user: String?, data: String?) async throws -> (shown: Bool, earned: Bool) {
        if let data, data.range(of: "^[a-f0-9]{24}\\.[a-f0-9]{24}$", options: .regularExpression) == nil {
            throw Refusal(.bad, "data")
        }
        if let user, user.range(of: "^[A-Za-z0-9-]{1,64}$", options: .regularExpression) == nil {
            throw Refusal(.bad, "user")
        }
        #if canImport(GoogleMobileAds)
        try ready()
        guard showing == nil, let screen = screen(), screen.presentedViewController == nil else {
            throw Refusal(.busy, "something else is open")
        }
        guard fresh(kind) else {
            drop(kind)
            again(kind)
            throw Refusal(.nofill)
        }
        let end = Once<Bool>()
        showing = end
        self.kind = kind
        opened = false
        earned = false
        switch kind {
        case .inter: inter?.present(from: screen)
        case .reward:
            if user != nil || data != nil {
                let options = ServerSideVerificationOptions()
                options.userIdentifier = user
                options.customRewardText = data
                reward?.serverSideVerificationOptions = options
            }
            reward?.present(from: screen) { [weak self] in self?.earned = true }
        }
        watch(end, over: screen)
        let shown = await end.get()
        showing = nil
        drop(kind)
        Sound.claim()
        if opened { tell("ads.close", ["kind": kind.rawValue]) }
        again(kind)
        return (shown, shown && earned)
        #else
        throw Refusal(.unavailable, "no adverts in this copy")
        #endif
    }

    /// The height of the strip as it is now. When the advert arrives, or goes, the page is told by itself.
    func banner(_ on: Bool) throws -> CGFloat {
        guard Self.here, units.strip else { throw Refusal(.unavailable, "no banner in this copy") }
        #if canImport(GoogleMobileAds)
        if on {
            try ready()
            if banner == nil { hang() }
        } else {
            unhang() // not hidden: a hidden one goes on asking for adverts that nobody sees
        }
        #endif
        return height
    }

    /// Where the strip is. Called at every change of the window, which may also be a turn of the phone.
    func lay(in view: UIView) {
        let below = view.safeAreaInsets.bottom, bounds = view.bounds
        strip.isHidden = height == 0
        strip.frame = CGRect(x: 0, y: bounds.height - below - height, width: bounds.width, height: height + below)
        #if canImport(GoogleMobileAds)
        guard let banner else { return }
        let wanted = size(in: view)
        if banner.adSize.size.width != wanted.size.width {
            banner.adSize = wanted
            banner.load(Request())
        }
        let size = banner.adSize.size
        banner.frame = CGRect(x: (bounds.width - size.width) / 2, y: 0, width: size.width, height: size.height)
        #endif
    }

    /// Back from the background: what has been kept too long is thrown away, and the page knows.
    func wake() {
        #if canImport(GoogleMobileAds)
        guard started, showing == nil else { return }
        for kind in [AdKind.inter, .reward] where since[kind] != nil && !fresh(kind) {
            drop(kind)
            tell("ads.state", ["kind": kind.rawValue, "ready": false])
            again(kind)
        }
        #endif
    }

    #if canImport(GoogleMobileAds)
    private func ready() throws {
        guard started else { throw Refusal(.unavailable, "ads.start comes first") }
        guard allowed() else { throw Refusal(.consent) }
    }

    private func fresh(_ kind: AdKind) -> Bool {
        guard let since = since[kind], Date().timeIntervalSince(since) < Self.good else { return false }
        return kind == .inter ? inter != nil : reward != nil
    }

    private func drop(_ kind: AdKind) {
        since[kind] = nil
        if kind == .inter { inter = nil } else { reward = nil }
    }

    private func again(_ kind: AdKind) {
        Task { _ = try? await load(kind) }
    }

    private func fetch(_ kind: AdKind) async -> Bool {
        let round = round
        do {
            switch kind {
            case .inter:
                let ad = try await InterstitialAd.load(with: units.inter, request: Request())
                try still(round)
                ad.fullScreenContentDelegate = self
                inter = ad
            case .reward:
                let ad = try await RewardedAd.load(with: units.reward, request: Request())
                try still(round)
                ad.fullScreenContentDelegate = self
                reward = ad
            }
            since[kind] = Date()
        } catch {
            drop(kind)
        }
        let got = since[kind] != nil
        tell("ads.state", ["kind": kind.rawValue, "ready": got])
        return got
    }

    private func still(_ round: Int) throws {
        guard round == self.round else { throw Refusal(.consent, "asked for before he chose again") }
    }

    /// Should the library ever forget to say that it is over, the page must not wait for ever.
    private func watch(_ end: Once<Bool>, over screen: UIViewController) {
        Task { [weak self, weak screen] in
            var bare = 0
            while !end.over {
                try? await Task.sleep(for: .seconds(2))
                let front = UIApplication.shared.applicationState == .active
                bare = front && screen?.presentedViewController == nil ? bare + 1 : 0
                if bare == 3 { end.give(self?.opened ?? false) }
            }
        }
    }

    /// The low one, fifty or sixty points: Google's «large» banners may take a fifth of the screen, and here behind it there is a menu.
    private func size(in view: UIView) -> AdSize {
        let sides = view.safeAreaInsets.left + view.safeAreaInsets.right
        return currentOrientationAnchoredAdaptiveBanner(width: view.bounds.width - sides)
    }

    private func hang() {
        guard let screen = screen(), let view = screen.view else { return }
        let banner = BannerView(adSize: size(in: view))
        banner.adUnitID = units.banner
        banner.rootViewController = screen
        banner.delegate = self
        strip.addSubview(banner)
        self.banner = banner
        banner.load(Request())
    }

    private func unhang() {
        banner?.removeFromSuperview()
        banner = nil
        tall(0)
    }

    private func tall(_ height: CGFloat) {
        guard height != self.height else { return }
        self.height = height
        if let view = screen()?.view { lay(in: view) }
        tell("ads.banner", ["h": Double(height)])
    }
    #endif
}

#if canImport(GoogleMobileAds)
extension Ads: FullScreenContentDelegate {
    func adWillPresentFullScreenContent(_ ad: FullScreenPresentingAd) {
        opened = true
        tell("ads.open", ["kind": kind.rawValue])
    }

    func adDidDismissFullScreenContent(_ ad: FullScreenPresentingAd) {
        showing?.give(true)
    }

    func ad(_ ad: FullScreenPresentingAd, didFailToPresentFullScreenContentWithError error: Error) {
        showing?.give(false)
    }
}

extension Ads: BannerViewDelegate {
    func bannerViewDidReceiveAd(_ bannerView: BannerView) {
        if bannerView === banner { tall(bannerView.adSize.size.height) }
    }

    func bannerView(_ bannerView: BannerView, didFailToReceiveAdWithError error: Error) {
        if bannerView === banner { tall(0) }
    }
}
#endif
