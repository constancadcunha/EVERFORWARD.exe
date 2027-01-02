import Foundation
import UniformTypeIdentifiers
import WebKit

/// Gives the web view its pages, pictures and answers from inside this app. Nothing here needs a network.
final class Pages: NSObject, WKURLSchemeHandler {
    static let scheme = "everforward"
    static let origin = "everforward://app"
    private static let folder = Bundle.main.bundleURL.appending(path: "offline/pages")
    private static let policy = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: https://audio-ssl.itunes.apple.com; frame-src https://www.youtube-nocookie.com https://open.spotify.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'"
    private var active: [ObjectIdentifier: Reply] = [:]

    static func owns(_ url: URL?) -> Bool { url?.scheme == scheme && url?.host() == "app" }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let reply = Reply(task) { [weak self] in self?.active[ObjectIdentifier(task)] = nil }
        active[ObjectIdentifier(task)] = reply
        let request = task.request, url = request.url!
        if url.path().hasPrefix("/api/") { return Self.ask(request, reply) }
        let path = url.path(percentEncoded: false)
        var file = Self.folder.appending(path: path)
        // Judged by the address alone. A real iPhone has two spellings for where an app lives, so comparing whole paths fails there.
        let known = !path.split(separator: "/").contains("..") && FileManager.default.fileExists(atPath: file.path) && path != "/" && !path.hasSuffix("/")
        if !known {
            guard !["/assets/", "/rooms/", "/ocr/", "/fonts/"].contains(where: path.hasPrefix) else { reply.begin(status: 404, headers: [:]); return reply.finish() }
            file = Self.folder.appending(path: "index.html")
        }
        var headers = ["content-type": Self.type(file), "x-content-type-options": "nosniff", "referrer-policy": "same-origin", "content-security-policy": Self.policy]
        // Only the reader for scans may compile WebAssembly.
        if path.hasPrefix("/ocr/") { headers["content-security-policy"] = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'" }
        reply.file(status: 200, headers: headers, path: file.path)
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) { active.removeValue(forKey: ObjectIdentifier(task))?.stopped = true }

    static func ask(_ request: URLRequest, _ answer: Answering) {
        let url = request.url!
        var headers: [String: String] = [:]
        for (name, value) in request.allHTTPHeaderFields ?? [:] { headers[name.lowercased()] = value }
        headers["host"] = "app"
        if headers["origin"] == nil { headers["origin"] = origin }
        headers["authorization"] = nil
        headers["cookie"] = Session.cookie
        var body = request.httpBody
        if body == nil, let stream = request.httpBodyStream {
            var data = Data(), part = [UInt8](repeating: 0, count: 1 << 16)
            stream.open()
            while case let size = stream.read(&part, maxLength: part.count), size > 0 { data.append(contentsOf: part[0..<size]) }
            stream.close()
            body = data
        }
        headers["content-length"] = "\(body?.count ?? 0)"
        Engine.shared.ask(request.httpMethod ?? "GET", url.path() + (url.query().map { "?" + $0 } ?? ""), headers: headers, body: body, answer: answer)
    }

    private static func type(_ file: URL) -> String {
        switch file.pathExtension {
        case "html": "text/html; charset=utf-8"
        case "js", "mjs": "text/javascript; charset=utf-8"
        case "css": "text/css; charset=utf-8"
        case "json", "webmanifest": "application/json; charset=utf-8"
        case "svg": "image/svg+xml"
        case "woff2": "font/woff2"
        case "gz": "application/gzip"
        default: UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        }
    }
}

/// One answer on its way to the page. The page may stop waiting at any time, and must not be told anything after that.
private final class Reply: Answering {
    private let task: WKURLSchemeTask, over: () -> Void
    var stopped = false
    init(_ task: WKURLSchemeTask, over: @escaping () -> Void) { self.task = task; self.over = over }

    private func tell(_ act: @escaping (WKURLSchemeTask) -> Void) {
        if Thread.isMainThread { if !stopped { act(task) } } else { DispatchQueue.main.async { [self] in if !stopped { act(task) } } }
    }
    func begin(status: Int, headers: [String: String]) {
        let kept = Session.keep(headers)
        tell { $0.didReceive(HTTPURLResponse(url: $0.request.url!, statusCode: status, httpVersion: "HTTP/1.1", headerFields: kept)!) }
    }
    func part(_ data: Data) { tell { $0.didReceive(data) } }
    func finish() { tell { [self] in stopped = true; $0.didFinish(); over() } }

    /// Sound and film ask for a file in pieces.
    func file(status: Int, headers: [String: String], path: String) {
        let wanted = task.request.value(forHTTPHeaderField: "Range")
        DispatchQueue.global(qos: .userInitiated).async { [self] in
            guard let file = FileHandle(forReadingAtPath: path), let size = try? Int(file.seekToEnd()) else { begin(status: 404, headers: [:]); return finish() }
            defer { try? file.close() }
            var headers = headers, from = 0, to = size - 1, code = status
            headers["accept-ranges"] = "bytes"
            if let wanted, size > 0, let found = wanted.wholeMatch(of: /bytes=(\d*)-(\d*)/) {
                if found.1.isEmpty { from = max(0, size - (Int(found.2) ?? 0)) } else { from = Int(found.1) ?? 0; to = min(to, Int(found.2) ?? to) }
                guard from <= to else { begin(status: 416, headers: ["content-range": "bytes */\(size)"]); return finish() }
                code = 206
                headers["content-range"] = "bytes \(from)-\(to)/\(size)"
            }
            headers["content-length"] = "\(to - from + 1)"
            begin(status: code, headers: headers)
            try? file.seek(toOffset: UInt64(from))
            var left = to - from + 1
            while left > 0, !stopped, let data = try? file.read(upToCount: min(left, 1 << 20)), !data.isEmpty { part(data); left -= data.count }
            finish()
        }
    }
}

/// An answer kept as a file, for saving and sharing.
final class Saving: Answering {
    private let done: (URL?) -> Void
    private let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    private var file: URL?, handle: FileHandle?
    init(_ done: @escaping (URL?) -> Void) { self.done = done }

    private func name(_ headers: [String: String]) -> String {
        let line = headers["content-disposition"] ?? ""
        let found = line.firstMatch(of: /filename\*=UTF-8''([^;]+)/).flatMap { String($0.1).removingPercentEncoding } ?? line.firstMatch(of: /filename="([^"]+)"/).map { String($0.1) }
        return (found ?? "EVERFORWARD").replacingOccurrences(of: "/", with: "-")
    }
    func begin(status: Int, headers: [String: String]) {
        guard status == 200 else { return }
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let place = folder.appending(path: name(headers))
        FileManager.default.createFile(atPath: place.path, contents: nil)
        file = place
        handle = try? FileHandle(forWritingTo: place)
    }
    func part(_ data: Data) { try? handle?.write(contentsOf: data) }
    func file(status: Int, headers: [String: String], path: String) {
        begin(status: status, headers: headers)
        if let file { try? handle?.close(); handle = nil; try? FileManager.default.removeItem(at: file); try? FileManager.default.copyItem(at: URL(filePath: path), to: file) }
        finish()
    }
    func finish() { try? handle?.close(); let made = file; DispatchQueue.main.async { [done] in done(made) } }
}

/// Who is signed in on this phone. Pages from inside an app have no cookies of their own, so the key stays in the keychain.
enum Session {
    private static let lock = NSLock()
    private static let item: [CFString: Any] = [kSecClass: kSecClassGenericPassword, kSecAttrService: "everforward", kSecAttrAccount: "session"]
    private static var held: String? = {
        var found: CFTypeRef?
        let asked = item.merging([kSecReturnData: true]) { $1 }
        return SecItemCopyMatching(asked as CFDictionary, &found) == errSecSuccess ? (found as? Data).map { String(decoding: $0, as: UTF8.self) } : nil
    }()
    static var cookie: String? { lock.withLock { held } }

    static func keep(_ headers: [String: String]) -> [String: String] {
        guard let line = headers["set-cookie"] else { return headers }
        let pair = line.split(separator: ";").first.map(String.init) ?? ""
        let next = pair.hasSuffix("=") ? nil : pair
        lock.withLock {
            held = next
            SecItemDelete(item as CFDictionary)
            if let next { SecItemAdd(item.merging([kSecValueData: Data(next.utf8), kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]) { $1 } as CFDictionary, nil) }
        }
        return headers.filter { $0.key != "set-cookie" }
    }
}
