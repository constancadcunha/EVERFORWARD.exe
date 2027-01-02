import Foundation

/// Requests the workspace makes: to the computer it was installed from, and to the public services someone asks for.
final class Network: NSObject, URLSessionDataDelegate {
    static let shared = Network()
    typealias Done = (_ head: [String: Any], _ body: Data?) -> Void
    private final class Waiting { var data = Data(); let limit: Int; let done: Done; var address = ""; init(_ limit: Int, _ done: @escaping Done) { self.limit = limit; self.done = done } }

    private var waiting: [Int: Waiting] = [:]
    private let queue: OperationQueue = { let made = OperationQueue(); made.maxConcurrentOperationCount = 1; return made }()
    private lazy var session: URLSession = {
        let settings = URLSessionConfiguration.ephemeral
        settings.httpShouldSetCookies = false
        settings.httpCookieAcceptPolicy = .never
        settings.urlCache = nil
        settings.timeoutIntervalForResource = 600
        return URLSession(configuration: settings, delegate: self, delegateQueue: queue)
    }()

    func send(_ text: String, body: Data?, done: @escaping Done) {
        let asked = (try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any]) ?? [:]
        var address = asked["url"] as? String ?? ""
        var headers = asked["headers"] as? [String: String] ?? [:]
        if asked["computer"] as? Bool == true {
            guard let computer = Connection.current else { return done(["error": "No computer"], nil) }
            address = computer.origin + address
            headers["Origin"] = computer.origin
        } else if address.hasPrefix("http://") {
            // iOS only speaks to public sites over a secure connection, and nearly all of them offer one.
            address = "https://" + address.dropFirst(7)
        }
        guard let url = URL(string: address) else { return done(["error": "Address not allowed"], nil) }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: (asked["timeout"] as? Double ?? 15000) / 1000)
        request.httpMethod = asked["method"] as? String ?? "GET"
        for (name, value) in headers { request.setValue(value, forHTTPHeaderField: name) }
        let task = body.map { session.uploadTask(with: request, from: $0) } ?? session.dataTask(with: request)
        queue.addOperation { [self] in
            waiting[task.taskIdentifier] = Waiting(asked["limit"] as? Int ?? 16 << 20, done)
            task.resume()
        }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest) async -> URLRequest? { nil }
    func urlSession(_ session: URLSession, didReceive challenge: URLAuthenticationChallenge) async -> (URLSession.AuthChallengeDisposition, URLCredential?) {
        Connection.current?.answer(challenge) ?? (.performDefaultHandling, nil)
    }
    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        guard let item = waiting[dataTask.taskIdentifier] else { return }
        item.data.append(data)
        if item.data.count > item.limit { dataTask.cancel() }
    }
    func urlSession(_ session: URLSession, task: URLSessionTask, didFinishCollecting metrics: URLSessionTaskMetrics) {
        waiting[task.taskIdentifier]?.address = metrics.transactionMetrics.last?.remoteAddress ?? ""
    }
    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard let item = waiting.removeValue(forKey: task.taskIdentifier) else { return }
        guard error == nil, let response = task.response as? HTTPURLResponse else { return item.done(["error": error?.localizedDescription ?? "No answer"], nil) }
        var headers: [String: String] = [:]
        for (name, value) in response.allHeaderFields { headers["\(name)".lowercased()] = "\(value)" }
        item.done(["status": response.statusCode, "headers": headers, "address": item.address], item.data)
    }

    static func addresses(of host: String) -> [String] {
        var hints = addrinfo(), first: UnsafeMutablePointer<addrinfo>?
        hints.ai_socktype = SOCK_STREAM
        guard getaddrinfo(host, nil, &hints, &first) == 0 else { return [] }
        defer { freeaddrinfo(first) }
        var found: [String] = [], next = first
        while let item = next {
            var name = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            if getnameinfo(item.pointee.ai_addr, item.pointee.ai_addrlen, &name, socklen_t(name.count), nil, 0, NI_NUMERICHOST) == 0 { found.append(String(cString: name)) }
            next = item.pointee.ai_next
        }
        return found
    }
}
