import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    /// nil only while the unit tests use the app as a table to work on: they bring their own pieces.
    private(set) lazy var shell: Shell? = Self.probed ? nil : Self.made()

    private static func made() -> Shell {
        #if DEBUG
        if let shell = Rehearsal.shell() { return shell } // the test that plays from outside brings a career of its own
        #endif
        return Shell()
    }

    private static var probed: Bool {
        #if DEBUG
        ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil
        #else
        false
        #endif
    }

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
        // Ambient: the silent switch mutes the game, and music from other apps keeps playing.
        Sound.claim()
        // Before the page exists: what was paid for while the game was closed arrives at once, and waits in line.
        shell?.store.listen()
        return true
    }

    func application(
        _ application: UIApplication,
        configurationForConnecting session: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        UISceneConfiguration(name: "Default", sessionRole: session.role)
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene), shell = (UIApplication.shared.delegate as? AppDelegate)?.shell
        window.rootViewController = shell.map { GameViewController(shell: $0) } ?? UIViewController()
        window.makeKeyAndVisible()
        self.window = window
    }
}
