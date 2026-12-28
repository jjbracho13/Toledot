import UIKit

/// Ciclo de vida basado en escenas (UIScene), obligatorio para apps compiladas
/// con Xcode 27 / SDK de iOS 27. Toledot usa una sola ventana y una sola escena.
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(
        _ scene: UIScene,
        willConnectTo session: UISceneSession,
        options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: windowScene)
        window.backgroundColor = UIColor(
            red: 0xF7 / 255.0,
            green: 0xF2 / 255.0,
            blue: 0xE8 / 255.0,
            alpha: 1.0
        )
        window.rootViewController = ToledotViewController()
        window.makeKeyAndVisible()
        self.window = window
    }
}
