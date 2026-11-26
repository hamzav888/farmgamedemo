import UIKit
import WebKit

/// The whole app: one full-screen web view that runs the game from the bundle.
final class GameViewController: UIViewController {

    /// The colour around the game's stage (the page's own background), so launch, load and play all match.
    static let backdrop = UIColor(red: 28.0 / 255.0, green: 58.0 / 255.0, blue: 92.0 / 255.0, alpha: 1)

    private var webView: WKWebView?
    private var assets: WebAssetHandler?
    private let shell = WebShell()

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = GameViewController.backdrop

        let www = Bundle.main.bundleURL.appendingPathComponent("www", isDirectory: true)
        let handler = WebAssetHandler(root: www)

        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(handler, forURLScheme: WebAssetHandler.scheme)
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.allowsAirPlayForMediaPlayback = false
        configuration.allowsPictureInPictureMediaPlayback = false
        configuration.dataDetectorTypes = []
        configuration.userContentController.addUserScript(
            WKUserScript(source: WebShell.userScript, injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let web = WKWebView(frame: view.bounds, configuration: configuration)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = shell
        web.uiDelegate = shell
        web.isOpaque = false
        web.backgroundColor = GameViewController.backdrop
        web.scrollView.backgroundColor = GameViewController.backdrop
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.showsVerticalScrollIndicator = false
        web.scrollView.showsHorizontalScrollIndicator = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif

        view.addSubview(web)
        webView = web
        assets = handler

        web.load(URLRequest(url: WebAssetHandler.startURL))
    }

    // A game for small children: nothing on screen but the game, landscape only,
    // and the edge swipes need a second, deliberate swipe before they leave the app.
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
}
