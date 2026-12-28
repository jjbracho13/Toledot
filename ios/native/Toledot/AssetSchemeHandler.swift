import Foundation
import WebKit

/// Sirve la aplicación web empaquetada en el bundle mediante el esquema
/// `toledot://app/...`, sin red, sin servidor local y sin salir de la app.
final class AssetSchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "toledot"
    static let host = "app"

    private let rootURL: URL? = Bundle.main
        .url(forResource: "web", withExtension: nil)?
        .standardizedFileURL

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else {
            fail(urlSchemeTask, code: NSURLErrorBadURL, message: "Petición sin dirección")
            return
        }
        guard let rootURL = rootURL else {
            fail(urlSchemeTask, code: NSURLErrorFileDoesNotExist, message: "No se encontró la carpeta web en la aplicación")
            return
        }

        let rawPath = url.path.isEmpty ? "/index.html" : url.path
        let relative = rawPath.hasPrefix("/") ? String(rawPath.dropFirst()) : rawPath
        let parts = relative
            .split(separator: "/", omittingEmptySubsequences: false)
            .map(String.init)
        let invalid = parts.isEmpty || parts.contains { part in
            part.isEmpty || part == "." || part == ".." || part.contains("\\")
        }
        if invalid {
            respondNotFound(urlSchemeTask, url: url)
            return
        }

        let fileURL = rootURL.appendingPathComponent(relative).standardizedFileURL
        let rootPrefix = rootURL.path.hasSuffix("/") ? rootURL.path : rootURL.path + "/"
        guard fileURL.path.hasPrefix(rootPrefix) else {
            respondNotFound(urlSchemeTask, url: url)
            return
        }

        var isDirectory: ObjCBool = false
        let exists = FileManager.default.fileExists(atPath: fileURL.path, isDirectory: &isDirectory)
        guard exists, !isDirectory.boolValue else {
            respondNotFound(urlSchemeTask, url: url)
            return
        }

        do {
            let data = try Data(contentsOf: fileURL)
            let mime = Self.mimeType(for: fileURL.pathExtension.lowercased())
            let contentType = Self.isText(mime) ? "\(mime); charset=utf-8" : mime
            let headers: [String: String] = [
                "Content-Type": contentType,
                "Content-Length": String(data.count),
                "Cache-Control": "no-cache",
                "X-Content-Type-Options": "nosniff",
            ]
            guard let response = HTTPURLResponse(
                url: url,
                statusCode: 200,
                httpVersion: "HTTP/1.1",
                headerFields: headers
            ) else {
                fail(urlSchemeTask, code: NSURLErrorBadURL, message: "No se pudo crear la respuesta")
                return
            }
            urlSchemeTask.didReceive(response)
            urlSchemeTask.didReceive(data)
            urlSchemeTask.didFinish()
        } catch {
            fail(urlSchemeTask, code: NSURLErrorUnknown, message: error.localizedDescription)
        }
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // La respuesta se lee de forma síncrona del bundle; no hay nada que cancelar.
    }

    private func respondNotFound(_ task: WKURLSchemeTask, url: URL) {
        let body = Data("No encontrado".utf8)
        let headers: [String: String] = [
            "Content-Type": "text/plain; charset=utf-8",
            "Content-Length": String(body.count),
            "Cache-Control": "no-store",
        ]
        guard let response = HTTPURLResponse(
            url: url,
            statusCode: 404,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) else {
            fail(task, code: NSURLErrorBadURL, message: "No encontrado")
            return
        }
        task.didReceive(response)
        task.didReceive(body)
        task.didFinish()
    }

    private func fail(_ task: WKURLSchemeTask, code: Int, message: String) {
        let error = NSError(
            domain: NSURLErrorDomain,
            code: code,
            userInfo: [NSLocalizedDescriptionKey: message]
        )
        task.didFailWithError(error)
    }

    private static func mimeType(for ext: String) -> String {
        switch ext {
        case "html", "htm": return "text/html"
        case "js", "mjs": return "application/javascript"
        case "css": return "text/css"
        case "json": return "application/json"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "webp": return "image/webp"
        case "gif": return "image/gif"
        case "ico": return "image/x-icon"
        case "woff2": return "font/woff2"
        case "woff": return "font/woff"
        case "ttf": return "font/ttf"
        case "txt": return "text/plain"
        case "webmanifest": return "application/manifest+json"
        default: return "application/octet-stream"
        }
    }

    private static func isText(_ mime: String) -> Bool {
        mime.hasPrefix("text/")
            || mime == "application/javascript"
            || mime == "application/json"
            || mime == "image/svg+xml"
            || mime == "application/manifest+json"
    }
}
