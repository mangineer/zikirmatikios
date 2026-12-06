import UIKit
import WebKit

final class WebViewController: UIViewController {
    private let bridge = NativeBridge()
    private var webView: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()

        view.backgroundColor = ThemeColor.current
        setupWebView()
        setupEdgeGesture()
        loadPage()
    }

    override var preferredStatusBarStyle: UIStatusBarStyle {
        .lightContent
    }

    override var prefersHomeIndicatorAutoHidden: Bool {
        false
    }

    // MARK: - Kurulum

    private func setupWebView() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserGesture = []
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false

        let contentController = WKUserContentController()
        contentController.addUserScript(
            WKUserScript(
                source: initialStateScript(),
                injectionTime: .atDocumentStart,
                forMainFrameOnly: true
            )
        )

        if let bridgeURL = Bundle.main.url(forResource: "bridge", withExtension: "js", subdirectory: "Web"),
           let source = try? String(contentsOf: bridgeURL, encoding: .utf8) {
            contentController.addUserScript(
                WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true)
            )
        }

        if let tweaksURL = Bundle.main.url(forResource: "ios-tweaks", withExtension: "js", subdirectory: "Web"),
           let source = try? String(contentsOf: tweaksURL, encoding: .utf8) {
            contentController.addUserScript(
                WKUserScript(source: source, injectionTime: .atDocumentEnd, forMainFrameOnly: true)
            )
        }

        configuration.userContentController = contentController
        bridge.register(on: configuration)
        bridge.viewController = self
        bridge.onThemeColor = { [weak self] color in
            self?.applyTheme(color)
        }

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.navigationDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = ThemeColor.current
        webView.scrollView.backgroundColor = ThemeColor.current
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.bounces = false
        webView.scrollView.showsVerticalScrollIndicator = false
        webView.scrollView.showsHorizontalScrollIndicator = false
        webView.allowsBackForwardNavigationGestures = false
        webView.allowsLinkPreview = false
        if #available(iOS 16.4, *) {
            webView.isInspectable = true
        }

        view.addSubview(webView)
        NSLayoutConstraint.activate([
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        self.webView = webView
        bridge.webView = webView
    }

    private func initialStateScript() -> String {
        let initial: [String: Any] = [
            "platform": "ios",
            "reminder": ReminderManager.shared.snapshotForJS(),
            "themeColor": UserDefaults.standard.string(forKey: ThemeColor.defaultsKey) ?? ThemeColor.fallbackHex,
            "storage": NativeBridge.storageSnapshot(),
            "notificationPermission": "notDetermined"
        ]

        guard let data = try? JSONSerialization.data(withJSONObject: initial, options: []),
              let json = String(data: data, encoding: .utf8) else {
            return "window.__zikirmatikInitial = {};"
        }

        return "window.__zikirmatikInitial = \(json);"
    }

    private func loadPage() {
        guard let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") else {
            print("Web/index.html bulunamadı.")
            return
        }
        let readRoot = index.deletingLastPathComponent()
        webView.loadFileURL(index, allowingReadAccessTo: readRoot)
    }

    private func applyTheme(_ color: UIColor) {
        view.backgroundColor = color
        webView.backgroundColor = color
        webView.scrollView.backgroundColor = color
    }

    // MARK: - Geri

    private func setupEdgeGesture() {
        let gesture = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(handleEdgePan(_:)))
        gesture.edges = .left
        webView.addGestureRecognizer(gesture)
    }

    @objc private func handleEdgePan(_ gesture: UIScreenEdgePanGestureRecognizer) {
        guard gesture.state == .ended else { return }

        webView.evaluateJavaScript("window.zikirmatikHandleBack ? window.zikirmatikHandleBack() : '0'") { result, _ in
            if let value = result as? String, value == "1" {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
        }
    }
}

extension WebViewController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        bridge.sendInitialState()
        PrayerManager.shared.refreshIfNeeded()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        print("WebView yüklenemedi: \(error.localizedDescription)")
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        print("WebView başlangıç hatası: \(error.localizedDescription)")
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        if let url = navigationAction.request.url,
           let scheme = url.scheme?.lowercased(),
           scheme == "http" || scheme == "https" {
            DispatchQueue.main.async {
                UIApplication.shared.open(url)
            }
            decisionHandler(.cancel)
            return
        }

        decisionHandler(.allow)
    }
}
