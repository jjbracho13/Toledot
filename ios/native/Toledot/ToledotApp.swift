import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.backgroundColor = UIColor(
            red: 0xF7 / 255.0,
            green: 0xF2 / 255.0,
            blue: 0xE8 / 255.0,
            alpha: 1.0
        )
        window.rootViewController = ToledotViewController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}
