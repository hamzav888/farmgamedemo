import Foundation
import WebKit

/// Keeps the web view on the game and nothing else.
///
/// The game has no links out, and this makes sure it stays that way inside the
/// app: any navigation that is not one of the game's own bundled pages is
/// cancelled, and nothing can open a second window.
final class WebShell: NSObject, WKNavigationDelegate, WKUIDelegate {

    /// Runs before the page's own scripts, on every page load.
    static let userScript = """
    (function () {
      window.__nativeShell = 'ios';
      var style = document.createElement('style');
      style.textContent = 'html,body{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;overscroll-behavior:none}';
      (document.head || document.documentElement).appendChild(style);
      // no pinch zoom, no long-press menu: small hands press hard and for a long time
      ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu'].forEach(function (name) {
        document.addEventListener(name, function (e) { e.preventDefault(); }, { passive: false });
      });
    })();
    """

    static func isAllowed(_ url: URL?) -> Bool {
        guard let scheme = url?.scheme?.lowercased() else { return false }
        return scheme == WebAssetHandler.scheme || scheme == "about"
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(WebShell.isAllowed(navigationAction.request.url) ? .allow : .cancel)
    }

    /// If iOS reclaims the web content process while the app is in the background, start the game again.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.load(URLRequest(url: WebAssetHandler.startURL))
    }

    /// `window.open` and `target="_blank"` never get a window.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        return nil
    }
}
