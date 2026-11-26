import Foundation
import WebKit

/// Serves the game's own files to the web view.
///
/// The build copies the game (index.html, js, css, sounds, voice…) into the app
/// bundle's `www` folder. This handler answers `sunnybarn://app/…` requests from
/// that folder, so the game runs from a real origin with no network at all:
/// its `fetch()` calls for the sound and voice manifests work exactly as they do
/// on the web, and its saved stars (localStorage) belong to that origin.
final class WebAssetHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "sunnybarn"
    static let origin = "sunnybarn://app"
    static let startURL = URL(string: "sunnybarn://app/index.html")!

    private let root: URL
    private let rootPath: String

    init(root: URL) {
        self.root = root.standardizedFileURL.resolvingSymlinksInPath()
        self.rootPath = self.root.path.hasSuffix("/") ? self.root.path : self.root.path + "/"
        super.init()
    }

    // MARK: WKURLSchemeHandler

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        let request = urlSchemeTask.request
        let url = request.url ?? WebAssetHandler.startURL

        guard let file = fileURL(for: url),
              let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            respond(to: urlSchemeTask, url: url, status: 404,
                    headers: ["Content-Type": "text/plain; charset=utf-8"], body: Data("Not found".utf8))
            return
        }

        var headers = [
            "Content-Type": WebAssetHandler.mimeType(for: file.pathExtension),
            "Accept-Ranges": "bytes",
            "Cache-Control": "no-cache",
        ]

        // Media elements ask for byte ranges; fetch() does not. Answer both.
        if let header = request.value(forHTTPHeaderField: "Range"),
           let range = WebAssetHandler.byteRange(from: header, length: data.count) {
            headers["Content-Range"] = "bytes \(range.lowerBound)-\(range.upperBound - 1)/\(data.count)"
            respond(to: urlSchemeTask, url: url, status: 206, headers: headers, body: data.subdata(in: range))
        } else {
            respond(to: urlSchemeTask, url: url, status: 200, headers: headers, body: data)
        }
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // Every request is answered synchronously in `start`, so there is never anything left to cancel.
    }

    // MARK: Helpers

    /// The file a URL points at, or nil if it is missing or would escape the `www` folder.
    private func fileURL(for url: URL) -> URL? {
        var path = url.path
        if path.isEmpty || path.hasSuffix("/") { path += "index.html" }
        let candidate = root.appendingPathComponent(path).standardizedFileURL.resolvingSymlinksInPath()
        guard candidate.path.hasPrefix(rootPath) else { return nil }
        var isDirectory: ObjCBool = false
        guard FileManager.default.fileExists(atPath: candidate.path, isDirectory: &isDirectory), !isDirectory.boolValue else { return nil }
        return candidate
    }

    private func respond(to task: WKURLSchemeTask, url: URL, status: Int, headers: [String: String], body: Data) {
        var fields = headers
        fields["Content-Length"] = String(body.count)
        fields["Access-Control-Allow-Origin"] = WebAssetHandler.origin
        guard let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: fields) else {
            task.didFailWithError(URLError(.badServerResponse))
            return
        }
        task.didReceive(response)
        task.didReceive(body)
        task.didFinish()
    }

    /// Parses a single `bytes=a-b`, `bytes=a-` or `bytes=-n` range.
    static func byteRange(from header: String, length: Int) -> Range<Int>? {
        let prefix = "bytes="
        guard length > 0, header.hasPrefix(prefix) else { return nil }
        let spec = header.dropFirst(prefix.count)
        guard !spec.contains(","), let dash = spec.firstIndex(of: "-") else { return nil }
        let first = spec[spec.startIndex..<dash].trimmingCharacters(in: .whitespaces)
        let last = spec[spec.index(after: dash)...].trimmingCharacters(in: .whitespaces)
        if first.isEmpty {
            guard let suffix = Int(last), suffix > 0 else { return nil }
            return max(0, length - suffix)..<length
        }
        guard let start = Int(first), start >= 0, start < length else { return nil }
        if last.isEmpty { return start..<length }
        guard let end = Int(last), end >= start else { return nil }
        return start..<min(end + 1, length)
    }

    static func mimeType(for pathExtension: String) -> String {
        switch pathExtension.lowercased() {
        case "html", "htm": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "webmanifest": return "application/manifest+json; charset=utf-8"
        case "txt", "md": return "text/plain; charset=utf-8"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "gif": return "image/gif"
        case "webp": return "image/webp"
        case "ico": return "image/x-icon"
        case "woff2": return "font/woff2"
        case "woff": return "font/woff"
        case "ttf": return "font/ttf"
        case "otf": return "font/otf"
        case "m4a", "mp4", "aac": return "audio/mp4"
        case "mp3": return "audio/mpeg"
        case "ogg", "oga": return "audio/ogg"
        case "wav": return "audio/wav"
        default: return "application/octet-stream"
        }
    }
}
