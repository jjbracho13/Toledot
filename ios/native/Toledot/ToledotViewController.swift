import UIKit
import UniformTypeIdentifiers
import WebKit

/// Contenedor iOS autónomo de Toledot: toda la aplicación (interfaz, genealogías
/// y texto bíblico RVR1960) viaja dentro del bundle, en la carpeta `web`, y se
/// sirve al WKWebView desde el esquema local `toledot://app/`. No usa red.
final class ToledotViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler, UIDocumentPickerDelegate {
    private enum PickerPurpose {
        case export
        case importBackup
    }

    private static let startURL = URL(string: "toledot://app/index.html")!
    private static let lastURLKey = "toledot.lastURL"

    private static let themeObserverScript = """
    (function () {
      function report() {
        try {
          var dark = document.documentElement.classList.contains("dark");
          window.webkit.messageHandlers.toledotTheme.postMessage(dark ? "dark" : "light");
        } catch (e) {}
      }
      report();
      try {
        var observer = new MutationObserver(report);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      } catch (e) {}
    })();
    """

    private let pageBackground = UIColor(red: 0xF7 / 255.0, green: 0xF2 / 255.0, blue: 0xE8 / 255.0, alpha: 1)
    private let accent = UIColor(red: 0x95 / 255.0, green: 0x67 / 255.0, blue: 0x1C / 255.0, alpha: 1)
    private let textPrimary = UIColor(red: 0x24 / 255.0, green: 0x1D / 255.0, blue: 0x14 / 255.0, alpha: 1)
    private let textMuted = UIColor(red: 0x6D / 255.0, green: 0x61 / 255.0, blue: 0x50 / 255.0, alpha: 1)

    private var webView: WKWebView!
    private var errorView: UIView!
    private var errorDetailLabel: UILabel!
    private var pendingExportURL: URL?
    private var pickerPurpose: PickerPurpose = .export
    private var isDarkTheme = false

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = pageBackground
        configureWebView()
        configureErrorView()
        loadInitialPage()
    }

    override var preferredStatusBarStyle: UIStatusBarStyle {
        isDarkTheme ? .lightContent : .darkContent
    }

    // MARK: - WebView

    private func configureWebView() {
        let controller = WKUserContentController()
        controller.add(self, name: "toledotExport")
        controller.add(self, name: "toledotImport")
        controller.add(self, name: "toledotTheme")
        controller.add(self, name: "toledotShareImage")
        controller.addUserScript(
            WKUserScript(
                source: Self.themeObserverScript,
                injectionTime: .atDocumentEnd,
                forMainFrameOnly: true
            )
        )

        let configuration = WKWebViewConfiguration()
        configuration.userContentController = controller
        configuration.websiteDataStore = .default()
        configuration.setURLSchemeHandler(AssetSchemeHandler(), forURLScheme: AssetSchemeHandler.scheme)
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.navigationDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.allowsLinkPreview = true
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.keyboardDismissMode = .interactive
        webView.isOpaque = false
        webView.backgroundColor = .clear
        webView.scrollView.backgroundColor = .clear
        self.webView = webView
        view.addSubview(webView)
        NSLayoutConstraint.activate([
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
    }

    private func loadInitialPage() {
        showWebView()
        if let saved = UserDefaults.standard.string(forKey: Self.lastURLKey),
           let url = URL(string: saved),
           url.scheme == AssetSchemeHandler.scheme,
           url.host == AssetSchemeHandler.host {
            _ = webView.load(URLRequest(url: url))
        } else {
            _ = webView.load(URLRequest(url: Self.startURL))
        }
    }

    @objc private func retryLoad() {
        showWebView()
        _ = webView.load(URLRequest(url: Self.startURL))
    }

    // MARK: - Navegación

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.cancel)
            return
        }
        if url.scheme?.lowercased() == AssetSchemeHandler.scheme,
           url.host == AssetSchemeHandler.host {
            decisionHandler(.allow)
            return
        }
        if let scheme = url.scheme?.lowercased(),
           ["about", "data", "blob", "javascript"].contains(scheme) {
            decisionHandler(.allow)
            return
        }
        // Cualquier dirección externa (web, correo, etc.) se abre fuera de la app.
        if navigationAction.targetFrame == nil || navigationAction.navigationType == .linkActivated {
            UIApplication.shared.open(url, options: [:], completionHandler: nil)
        }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        showWebView()
        if let url = webView.url?.absoluteString {
            UserDefaults.standard.set(url, forKey: Self.lastURLKey)
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        handleNavigationError(error)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        handleNavigationError(error)
    }

    private func handleNavigationError(_ error: Error) {
        let nsError = error as NSError
        if nsError.domain == NSURLErrorDomain, nsError.code == NSURLErrorCancelled {
            return
        }
        if nsError.domain == "WebKitErrorDomain", nsError.code == 102 {
            return
        }
        showError(nsError.localizedDescription)
    }

    // MARK: - Vista de error

    private func configureErrorView() {
        let container = UIView()
        container.translatesAutoresizingMaskIntoConstraints = false
        container.backgroundColor = pageBackground
        container.isHidden = true
        view.addSubview(container)
        NSLayoutConstraint.activate([
            container.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            container.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            container.topAnchor.constraint(equalTo: view.topAnchor),
            container.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])

        let title = UILabel()
        title.text = "No se pudo abrir Toledot"
        title.font = .systemFont(ofSize: 24, weight: .bold)
        title.textColor = textPrimary
        title.numberOfLines = 0

        let help = UILabel()
        help.text = "La aplicación se guarda completa dentro de este teléfono y no necesita conexión. Pulsa «Reintentar»; si el problema continúa, cierra la aplicación por completo y vuelve a abrirla."
        help.font = .systemFont(ofSize: 15)
        help.textColor = textMuted
        help.numberOfLines = 0

        var buttonConfig = UIButton.Configuration.filled()
        buttonConfig.title = "Reintentar"
        buttonConfig.baseBackgroundColor = accent
        buttonConfig.baseForegroundColor = .white
        buttonConfig.cornerStyle = .medium
        buttonConfig.contentInsets = NSDirectionalEdgeInsets(top: 13, leading: 16, bottom: 13, trailing: 16)
        let retry = UIButton(configuration: buttonConfig)
        retry.addTarget(self, action: #selector(retryLoad), for: .touchUpInside)

        let detail = UILabel()
        detail.font = .systemFont(ofSize: 11)
        detail.textColor = textMuted
        detail.numberOfLines = 0
        detail.isHidden = true
        errorDetailLabel = detail

        let stack = UIStackView(arrangedSubviews: [title, help, retry, detail])
        stack.axis = .vertical
        stack.alignment = .fill
        stack.spacing = 14
        stack.setCustomSpacing(22, after: help)
        stack.setCustomSpacing(18, after: retry)
        stack.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: container.safeAreaLayoutGuide.topAnchor, constant: 30),
            stack.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: 24),
            stack.trailingAnchor.constraint(equalTo: container.trailingAnchor, constant: -24),
        ])
        errorView = container
    }

    private func showWebView() {
        errorView?.isHidden = true
        webView?.isHidden = false
    }

    private func showError(_ detail: String) {
        let clean = detail.trimmingCharacters(in: .whitespacesAndNewlines)
        errorDetailLabel.text = clean.isEmpty ? "" : "Detalle técnico: \(clean)"
        errorDetailLabel.isHidden = clean.isEmpty
        errorView.isHidden = false
        webView.isHidden = true
    }

    // MARK: - Puentes JavaScript

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.name {
        case "toledotExport":
            handleExport(message.body)
        case "toledotImport":
            presentImportPicker()
        case "toledotTheme":
            let dark = (message.body as? String) == "dark"
            if dark != isDarkTheme {
                isDarkTheme = dark
                setNeedsStatusBarAppearanceUpdate()
            }
        case "toledotShareImage":
            handleShareImage(message.body)
        default:
            break
        }
    }

    private func handleShareImage(_ body: Any) {
        guard let payload = body as? [String: Any],
              let base64 = payload["base64"] as? String,
              let data = Data(base64Encoded: base64, options: .ignoreUnknownCharacters),
              let image = UIImage(data: data) else {
            return
        }
        guard presentedViewController == nil else { return }
        var items: [Any] = [image]
        if let text = payload["text"] as? String, !text.isEmpty {
            items.append(text)
        }
        let activity = UIActivityViewController(activityItems: items, applicationActivities: nil)
        if let popover = activity.popoverPresentationController {
            popover.sourceView = view
            popover.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
            popover.permittedArrowDirections = []
        }
        present(activity, animated: true)
    }

    private func handleExport(_ body: Any) {
        guard let payload = body as? [String: Any],
              let content = payload["content"] as? String else {
            return
        }
        let rawName = (payload["filename"] as? String) ?? "toledot-copia.json"
        let filename = sanitizeFilename(rawName)
        let fileURL = FileManager.default.temporaryDirectory.appendingPathComponent(filename)
        do {
            try content.write(to: fileURL, atomically: true, encoding: .utf8)
        } catch {
            showMessage(
                title: "No se pudo guardar",
                message: "No se pudo preparar la copia de seguridad para guardarla en el teléfono."
            )
            return
        }
        pendingExportURL = fileURL
        pickerPurpose = .export
        let picker = UIDocumentPickerViewController(forExporting: [fileURL], asCopy: true)
        picker.delegate = self
        picker.modalPresentationStyle = .formSheet
        present(picker, animated: true)
    }

    private func presentImportPicker() {
        guard presentedViewController == nil else { return }
        let picker = UIDocumentPickerViewController(
            forOpeningContentTypes: [.json, .plainText, .data],
            asCopy: true
        )
        picker.delegate = self
        picker.allowsMultipleSelection = false
        picker.modalPresentationStyle = .formSheet
        pickerPurpose = .importBackup
        present(picker, animated: true)
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        switch pickerPurpose {
        case .export:
            cleanupExportFile()
        case .importBackup:
            guard let url = urls.first else { return }
            importBackup(from: url)
        }
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        if pickerPurpose == .export {
            cleanupExportFile()
        }
    }

    private func cleanupExportFile() {
        if let url = pendingExportURL {
            try? FileManager.default.removeItem(at: url)
            pendingExportURL = nil
        }
    }

    private func importBackup(from url: URL) {
        let scoped = url.startAccessingSecurityScopedResource()
        defer {
            if scoped {
                url.stopAccessingSecurityScopedResource()
            }
        }
        do {
            let data = try Data(contentsOf: url)
            guard let text = String(data: data, encoding: .utf8) else {
                showMessage(
                    title: "No se pudo leer la copia",
                    message: "El archivo debe ser una copia de seguridad JSON de Toledot."
                )
                return
            }
            applyBackup(text)
        } catch {
            showMessage(
                title: "No se pudo leer la copia",
                message: "No se pudo abrir el archivo seleccionado."
            )
        }
    }

    private func applyBackup(_ text: String) {
        guard let literal = javaScriptStringLiteral(text) else {
            showMessage(
                title: "No se pudo leer la copia",
                message: "El archivo debe ser una copia de seguridad JSON de Toledot."
            )
            return
        }
        let script = "window.__toledotApplyBackup && window.__toledotApplyBackup(\(literal));"
        webView.evaluateJavaScript(script) { [weak self] _, error in
            guard error != nil else { return }
            self?.showMessage(
                title: "No se pudo leer la copia",
                message: "El archivo debe ser una copia de seguridad JSON de Toledot."
            )
        }
    }

    private func javaScriptStringLiteral(_ text: String) -> String? {
        guard let data = try? JSONSerialization.data(withJSONObject: [text], options: []),
              let array = String(data: data, encoding: .utf8),
              array.count >= 2 else {
            return nil
        }
        return String(array.dropFirst().dropLast())
    }

    private func sanitizeFilename(_ raw: String) -> String {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        let replaced = trimmed
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "\\", with: "_")
        let safe = replaced.isEmpty ? "toledot-copia.json" : replaced
        return safe.hasSuffix(".json") ? safe : safe + ".json"
    }

    private func showMessage(title: String, message: String) {
        guard presentedViewController == nil else { return }
        let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Aceptar", style: .default))
        present(alert, animated: true)
    }
}
