import SwiftUI
import WebKit
import CryptoKit

@main
struct EverForwardApp: App {
    var body: some Scene {
        WindowGroup { WorkspaceView().ignoresSafeArea().preferredColorScheme(.dark) }
    }
}

/// Where the workspace lives, and what proves each side is who it says it is. Written by `npm run phone:install`.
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

    func owns(_ url: URL?) -> Bool {
        url?.scheme == address.scheme && url?.host() == address.host() && url?.port == address.port
    }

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
    private let connection = Connection.current
    private var page: WKWebView!
    private let notice = UIStackView()
    private let words = UILabel()
    private var saved: [ObjectIdentifier: URL] = [:]
    private var keep: [WKDownload] = []

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Backdrop")
        page = makePage(WKWebViewConfiguration())
        fill(page, in: view)
        buildNotice()
        open()
        NotificationCenter.default.addObserver(self, selector: #selector(returned), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    private func makePage(_ settings: WKWebViewConfiguration) -> WKWebView {
        settings.allowsInlineMediaPlayback = true
        settings.preferences.isElementFullscreenEnabled = true
        settings.applicationNameForUserAgent = "EverForwardPhone"
        // Web pages inside an app have no print command of their own, so it is handed to the iPhone's print sheet.
        settings.userContentController.removeAllScriptMessageHandlers()
        settings.userContentController.removeAllUserScripts()
        settings.userContentController.add(PrintRequest { [weak self] in self?.printPage($0) }, name: "print")
        settings.userContentController.addUserScript(WKUserScript(source: "window.print=()=>window.webkit.messageHandlers.print.postMessage('')", injectionTime: .atDocumentStart, forMainFrameOnly: true))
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

    private func buildNotice() {
        words.numberOfLines = 0
        words.textAlignment = .center
        words.textColor = .white
        words.font = .preferredFont(forTextStyle: .body)
        words.adjustsFontForContentSizeCategory = true
        var look = UIButton.Configuration.filled()
        look.title = "Try again"
        look.baseBackgroundColor = .white
        look.baseForegroundColor = UIColor(named: "Backdrop")
        look.cornerStyle = .small
        look.contentInsets = .init(top: 12, leading: 22, bottom: 12, trailing: 22)
        let again = UIButton(configuration: look, primaryAction: UIAction { [weak self] _ in self?.open() })
        notice.axis = .vertical
        notice.alignment = .center
        notice.spacing = 20
        notice.addArrangedSubview(words)
        notice.addArrangedSubview(again)
        notice.isHidden = true
        notice.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(notice)
        NSLayoutConstraint.activate([
            notice.centerYAnchor.constraint(equalTo: view.centerYAnchor), notice.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            notice.widthAnchor.constraint(lessThanOrEqualToConstant: 420), notice.leadingAnchor.constraint(greaterThanOrEqualTo: view.leadingAnchor, constant: 28)
        ])
    }

    private func open() {
        guard let connection else { return say("This copy was built without the details of your workspace. Install it again with npm run phone:install on your computer.") }
        notice.isHidden = true
        page.isHidden = false
        page.load(URLRequest(url: page.url.flatMap { connection.owns($0) ? $0 : nil } ?? connection.address, timeoutInterval: 20))
    }

    @objc private func returned() { if !notice.isHidden { open() } }

    private func say(_ text: String) {
        words.text = text
        page.isHidden = true
        notice.isHidden = false
        UIAccessibility.post(notification: .screenChanged, argument: words)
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

private final class PrintRequest: NSObject, WKScriptMessageHandler {
    let act: (WKWebView) -> Void
    init(_ act: @escaping (WKWebView) -> Void) { self.act = act }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        if let page = message.webView { act(page) }
    }
}

extension WorkspaceController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, respondTo challenge: URLAuthenticationChallenge) async -> (URLSession.AuthChallengeDisposition, URLCredential?) {
        let answer = connection?.answer(challenge) ?? (.cancelAuthenticationChallenge, nil)
        if answer.0 == .cancelAuthenticationChallenge, webView === page {
            say("Something answered, but it isn’t the computer this app was installed from, so nothing was sent to it.\n\nIf you changed computers or made new keys, install the app again with npm run phone:install.")
        }
        return answer
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        if action.shouldPerformDownload { return .download }
        guard let url = action.request.url, action.targetFrame?.isMainFrame ?? true else { return .allow }
        if connection?.owns(url) == true || ["blob", "about"].contains(url.scheme) { return .allow }
        // Other sites open in the browser, so the workspace never shares its window with them.
        if action.navigationType == .linkActivated || action.targetFrame == nil { await UIApplication.shared.open(url) }
        return .cancel
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        let kept = (response.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition")?.lowercased().hasPrefix("attachment") ?? false
        return kept || !response.canShowMIMEType ? .download : .allow
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { begin(download) }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { begin(download) }
    private func begin(_ download: WKDownload) { download.delegate = self; keep.append(download) }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let code = (error as NSError).code
        // 102 is a page that turned into a download, and a cancelled load was replaced by another one.
        guard webView === page, code != NSURLErrorCancelled, code != 102 else { return }
        say("Your workspace isn’t answering.\n\nCheck that your computer is awake with EVERFORWARD.exe and npm run phone both running, that this phone is on the same Wi-Fi, and that Local Network is on for this app in Settings.")
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}

extension WorkspaceController: WKDownloadDelegate {
    func download(_ download: WKDownload, respondTo challenge: URLAuthenticationChallenge) async -> (URLSession.AuthChallengeDisposition, URLCredential?) {
        connection?.answer(challenge) ?? (.cancelAuthenticationChallenge, nil)
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String) async -> URL? {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appending(path: suggestedFilename)
        saved[ObjectIdentifier(download)] = file
        return file
    }

    func downloadDidFinish(_ download: WKDownload) {
        keep.removeAll { $0 === download }
        guard let file = saved.removeValue(forKey: ObjectIdentifier(download)) else { return }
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
        let alert = UIAlertController(title: "The file wasn’t saved", message: "Nothing in your workspace changed. Please try again.", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        front.present(alert, animated: true)
    }
}

extension WorkspaceController: WKUIDelegate {
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let url = action.request.url else { return nil }
        guard connection?.owns(url) == true || url.scheme == "blob" else { UIApplication.shared.open(url); return nil }
        // Photos, files and shared pages of the workspace open over it, with a way back.
        let window = makePage(configuration)
        let holder = UIViewController()
        holder.view.backgroundColor = UIColor(named: "Backdrop")
        fill(window, in: holder.view)
        holder.navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak holder] _ in holder?.dismiss(animated: true) })
        front.present(UINavigationController(rootViewController: holder), animated: true)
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
        origin.host == connection?.address.host() && frame.isMainFrame ? .grant : .deny
    }
}
