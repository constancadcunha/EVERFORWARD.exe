import SwiftUI
import WebKit
import CryptoKit

@main
struct EverForwardApp: App {
    var body: some Scene {
        WindowGroup { WorkspaceView().ignoresSafeArea().preferredColorScheme(.dark) }
    }
}

/// The computer this app was installed from, and what proves each side is who it says it is. Written by `npm run phone:install`.
struct Connection {
    let address: URL
    let fingerprint: String
    let identity: URLCredential

    static let current: Connection? = {
        guard let file = Bundle.main.url(forResource: "connection", withExtension: "plist"),
              let values = NSDictionary(contentsOf: file) as? [String: String],
              let address = values["address"].flatMap(URL.init(string:)), address.scheme == "https",
              let fingerprint = values["fingerprint"], let password = values["password"],
              let bundle = Bundle.main.url(forResource: "phone", withExtension: "p12"),
              let data = try? Data(contentsOf: bundle) else { return nil }
        var items: CFArray?
        guard SecPKCS12Import(data as CFData, [kSecImportExportPassphrase: password] as CFDictionary, &items) == errSecSuccess,
              let first = (items as? [[String: Any]])?.first, let value = first[kSecImportItemIdentity as String] else { return nil }
        let identity = value as! SecIdentity
        return Connection(address: address, fingerprint: fingerprint,
                          identity: URLCredential(identity: identity, certificates: nil, persistence: .forSession))
    }()

    var origin: String { "https://\(address.host() ?? ""):\(address.port ?? 443)" }

    /// Only the certificate made for this workspace is accepted for its address. Every other site is checked by iOS as usual.
    func answer(_ challenge: URLAuthenticationChallenge) -> (URLSession.AuthChallengeDisposition, URLCredential?) {
        let space = challenge.protectionSpace
        guard space.host == address.host(), space.port == address.port ?? 443 else { return (.performDefaultHandling, nil) }
        switch space.authenticationMethod {
        case NSURLAuthenticationMethodClientCertificate:
            return (.useCredential, identity)
        case NSURLAuthenticationMethodServerTrust:
            guard let trust = space.serverTrust, let chain = SecTrustCopyCertificateChain(trust) as? [SecCertificate], let leaf = chain.first else {
                return (.cancelAuthenticationChallenge, nil)
            }
            let found = SHA256.hash(data: SecCertificateCopyData(leaf) as Data).map { String(format: "%02x", $0) }.joined()
            return found == fingerprint ? (.useCredential, URLCredential(trust: trust)) : (.cancelAuthenticationChallenge, nil)
        default:
            return (.performDefaultHandling, nil)
        }
    }
}

struct WorkspaceView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> WorkspaceController { WorkspaceController() }
    func updateUIViewController(_ controller: WorkspaceController, context: Context) {}
}

final class WorkspaceController: UIViewController {
    private let pages = Pages()
    private let video = VideoWindow()
    private var page: WKWebView!
    private var saved: [ObjectIdentifier: URL] = [:]
    private var keep: [WKDownload] = []

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Backdrop")
        page = makePage(WKWebViewConfiguration())
        fill(page, in: view)
        page.load(URLRequest(url: URL(string: Pages.origin + "/")!))
        Engine.shared.changed = { [weak self] in self?.page.evaluateJavaScript("dispatchEvent(new Event('everforward-synced'))") }
        Engine.shared.wake()
        NotificationCenter.default.addObserver(self, selector: #selector(returned), name: UIApplication.willEnterForegroundNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(left), name: UIApplication.didEnterBackgroundNotification, object: nil)
    }

    @objc private func returned() { Engine.shared.wake() }
    /// The last thing written still reaches the computer after the app is closed, if the computer answers.
    @objc private func left() {
        let app = UIApplication.shared
        var task = UIBackgroundTaskIdentifier.invalid
        let end = { if task != .invalid { app.endBackgroundTask(task); task = .invalid } }
        task = app.beginBackgroundTask(expirationHandler: end)
        Engine.shared.wake()
        DispatchQueue.main.asyncAfter(deadline: .now() + 15, execute: end)
    }

    /// What a page inside an app lacks: printing, files as request bodies, and knowing that its workspace is always there.
    private static let helpers = """
    window.print=()=>window.webkit.messageHandlers.print.postMessage('');
    window.everforwardPhone={play:id=>window.webkit.messageHandlers.video.postMessage(id),computer:\(Connection.current.map { "'" + $0.origin + "'" } ?? "''")};
    Object.defineProperty(Navigator.prototype,'onLine',{get:()=>true,configurable:true});
    {const ask=window.fetch.bind(window);window.fetch=async(to,options)=>ask(to,options&&options.body instanceof Blob?{...options,body:await options.body.arrayBuffer()}:options);}
    """

    private func makePage(_ settings: WKWebViewConfiguration) -> WKWebView {
        settings.allowsInlineMediaPlayback = true
        settings.preferences.isElementFullscreenEnabled = true
        settings.applicationNameForUserAgent = "EverForwardPhone"
        if settings.urlSchemeHandler(forURLScheme: Pages.scheme) == nil { settings.setURLSchemeHandler(pages, forURLScheme: Pages.scheme) }
        settings.userContentController.removeAllScriptMessageHandlers()
        settings.userContentController.removeAllUserScripts()
        settings.userContentController.add(PageRequest { [weak self] page, _ in self?.printPage(page) }, name: "print")
        settings.userContentController.add(PageRequest { [weak self] _, id in self?.playVideo(id) }, name: "video")
        settings.userContentController.addUserScript(WKUserScript(source: Self.helpers, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let made = WKWebView(frame: .zero, configuration: settings)
        made.navigationDelegate = self
        made.uiDelegate = self
        made.allowsBackForwardNavigationGestures = true
        made.isOpaque = false
        made.backgroundColor = .clear
        made.scrollView.backgroundColor = .clear
        made.scrollView.contentInsetAdjustmentBehavior = .never
        return made
    }

    private func fill(_ child: UIView, in parent: UIView) {
        child.translatesAutoresizingMaskIntoConstraints = false
        parent.addSubview(child)
        let edge = parent.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            child.topAnchor.constraint(equalTo: edge.topAnchor), child.bottomAnchor.constraint(equalTo: edge.bottomAnchor),
            child.leadingAnchor.constraint(equalTo: edge.leadingAnchor), child.trailingAnchor.constraint(equalTo: edge.trailingAnchor)
        ])
    }

    /// YouTube only plays for an app that says who it is, so its player gets a window that can. That window knows nothing of the workspace.
    private func playVideo(_ id: String) {
        guard id.wholeMatch(of: /[\w-]{11}/) != nil, let url = URL(string: "https://www.youtube-nocookie.com/embed/\(id)?playsinline=1&rel=0&autoplay=1") else { return }
        let settings = WKWebViewConfiguration()
        settings.websiteDataStore = .nonPersistent()
        settings.allowsInlineMediaPlayback = true
        settings.mediaTypesRequiringUserActionForPlayback = []
        settings.preferences.isElementFullscreenEnabled = true
        let player = WKWebView(frame: .zero, configuration: settings)
        player.navigationDelegate = video
        player.uiDelegate = video
        player.isOpaque = false
        player.backgroundColor = .black
        var request = URLRequest(url: url)
        request.setValue("https://\(Bundle.main.bundleIdentifier ?? "")", forHTTPHeaderField: "Referer")
        player.load(request)
        present(player, over: .black)
    }

    private func present(_ window: WKWebView, over color: UIColor?) {
        let holder = UIViewController()
        holder.view.backgroundColor = color
        fill(window, in: holder.view)
        holder.navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak holder] _ in holder?.dismiss(animated: true) })
        front.present(UINavigationController(rootViewController: holder), animated: true)
    }

    private func printPage(_ source: WKWebView) {
        let sheet = UIPrintInteractionController.shared
        let info = UIPrintInfo.printInfo()
        info.jobName = source.title ?? "EVERFORWARD.exe"
        sheet.printInfo = info
        sheet.printFormatter = source.viewPrintFormatter()
        sheet.present(animated: true)
    }

    private var front: UIViewController {
        var top: UIViewController = self
        while let next = top.presentedViewController, !next.isBeingDismissed { top = next }
        return top
    }
}

private final class PageRequest: NSObject, WKScriptMessageHandler {
    let act: (WKWebView, String) -> Void
    init(_ act: @escaping (WKWebView, String) -> Void) { self.act = act }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        if let page = message.webView, message.frameInfo.isMainFrame { act(page, message.body as? String ?? "") }
    }
}

/// Anything pressed in YouTube's player that leads elsewhere opens outside the app.
private final class VideoWindow: NSObject, WKNavigationDelegate, WKUIDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url, action.targetFrame?.isMainFrame ?? true, url.host() != "www.youtube-nocookie.com" else { return .allow }
        await UIApplication.shared.open(url)
        return .cancel
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { UIApplication.shared.open(url) }
        return nil
    }
}

extension WorkspaceController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        if action.shouldPerformDownload {
            guard Pages.owns(action.request.url) else { return .download }
            save(action.request)
            return .cancel
        }
        guard let url = action.request.url, action.targetFrame?.isMainFrame ?? true else { return .allow }
        if Pages.owns(url) || ["blob", "about"].contains(url.scheme) { return .allow }
        // Other sites open in the browser, so the workspace never shares its window with them.
        if action.navigationType == .linkActivated || action.targetFrame == nil { await UIApplication.shared.open(url) }
        return .cancel
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        let kept = (response.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition")?.lowercased().hasPrefix("attachment") ?? false
        guard kept || !response.canShowMIMEType else { return .allow }
        guard let url = response.response.url, Pages.owns(url) else { return .download }
        save(URLRequest(url: url))
        return .cancel
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { begin(download) }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { begin(download) }
    private func begin(_ download: WKDownload) { download.delegate = self; keep.append(download) }

    /// For finding out why a phone shows nothing: run with `devicectl device process launch --console`. Says whether the page was drawn, and never what is on it.
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard webView === page else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
            webView.evaluateJavaScript("(document.querySelector('.shell')?'drawn':'empty')+', scripts '+document.scripts.length") { found, _ in
                FileHandle.standardError.write(Data("EVERFORWARD page: \(found ?? "no answer"), engine: \(Engine.shared.failure ?? "ready")\n".utf8))
            }
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}

extension WorkspaceController: WKDownloadDelegate {
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String) async -> URL? {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appending(path: suggestedFilename)
        saved[ObjectIdentifier(download)] = file
        return file
    }

    func downloadDidFinish(_ download: WKDownload) {
        keep.removeAll { $0 === download }
        if let file = saved.removeValue(forKey: ObjectIdentifier(download)) { share(file) }
    }

    fileprivate func save(_ request: URLRequest) { Pages.ask(request, Saving { [weak self] file in if let file { self?.share(file) } else { self?.sayUnsaved() } }) }

    private func share(_ file: URL) {
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        // The copy made for the share sheet is private, so it goes as soon as the sheet closes.
        sheet.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) }
        front.present(sheet, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        keep.removeAll { $0 === download }
        if let file = saved.removeValue(forKey: ObjectIdentifier(download)) { try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) }
        sayUnsaved()
    }

    private func sayUnsaved() {
        let alert = UIAlertController(title: "The file wasn’t saved", message: "Nothing in your workspace changed. Please try again.", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        front.present(alert, animated: true)
    }
}

extension WorkspaceController: WKUIDelegate {
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let url = action.request.url else { return nil }
        guard Pages.owns(url) || url.scheme == "blob" else { UIApplication.shared.open(url); return nil }
        // Photos, files and shared pages of the workspace open over it, with a way back.
        let window = makePage(configuration)
        present(window, over: UIColor(named: "Backdrop"))
        return window
    }

    func webViewDidClose(_ webView: WKWebView) { if webView !== page { front.dismiss(animated: true) } }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async {
        await withCheckedContinuation { done in
            let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in done.resume() })
            front.present(alert, animated: true)
        }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async -> Bool {
        await withCheckedContinuation { done in
            let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in done.resume(returning: false) })
            alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in done.resume(returning: true) })
            front.present(alert, animated: true)
        }
    }

    /// iOS still asks before the camera or microphone is used the first time. This only skips a second question from the page.
    func webView(_ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin, initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        origin.protocol == Pages.scheme && frame.isMainFrame ? .grant : .deny
    }
}
