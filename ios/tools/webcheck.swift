// A check of the app's web layer that needs no Xcode, only the command-line tools.
//
// It loads the game in a macOS web view through the very same WebAssetHandler and
// WebShell the iOS app uses, taps "Let's Play!", and reports what the game itself
// sees: its scripts, its sound and voice files, its saved stars, and that nothing can
// navigate away. Sound is disconnected from the speakers for the run.
//
//   ios/scripts/copy-web.sh "$PWD" /tmp/sbf-www
//   swiftc -swift-version 5 -O ios/SunnyBarnFarm/WebAssetHandler.swift ios/SunnyBarnFarm/WebShell.swift \
//          ios/tools/webcheck.swift -o /tmp/sbf-webcheck
//   /tmp/sbf-webcheck /tmp/sbf-www [snapshot.png]
import AppKit
import WebKit

@main
struct WebCheck {
    static func main() {
        let args = CommandLine.arguments
        guard args.count >= 2 else { print("usage: webcheck <www folder> [snapshot.png]"); exit(2) }
        let checker = Checker(root: URL(fileURLWithPath: args[1]), snapshot: args.count > 2 ? URL(fileURLWithPath: args[2]) : nil)
        let app = NSApplication.shared
        app.setActivationPolicy(.prohibited)
        checker.start()
        app.run()
    }
}

final class Checker: NSObject {
    let web: WKWebView
    let handler: WebAssetHandler
    let shell = WebShell()
    let snapshot: URL?
    var window: NSWindow?

    // silence, and a record of every error the page raises
    static let harnessScript = """
    (function () {
      window.__errors = [];
      window.addEventListener('error', function (e) { window.__errors.push(String(e.message || e) + ' @ ' + (e.filename || '') + ':' + (e.lineno || '')); });
      window.addEventListener('unhandledrejection', function (e) { window.__errors.push('rejection: ' + String(e.reason)); });
      var connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (dst) {
        if (dst instanceof AudioDestinationNode) return dst;
        return connect.apply(this, arguments);
      };
      if (window.speechSynthesis) { try { window.speechSynthesis.speak = function () {}; } catch (e) {} }
    })();
    """

    init(root: URL, snapshot: URL?) {
        self.snapshot = snapshot
        handler = WebAssetHandler(root: root)
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(handler, forURLScheme: WebAssetHandler.scheme)
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.userContentController.addUserScript(WKUserScript(source: Checker.harnessScript, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        configuration.userContentController.addUserScript(WKUserScript(source: WebShell.userScript, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1194, height: 834), configuration: configuration)   // an 11-inch iPad, in points
        super.init()
        web.navigationDelegate = shell
        web.uiDelegate = shell
    }

    func start() {
        let w = NSWindow(contentRect: web.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        w.contentView = web
        window = w
        web.load(URLRequest(url: WebAssetHandler.startURL))
        waitForGame(tries: 40)
        after(60) { print("TIMEOUT"); exit(3) }
    }

    /// Waits for the game to build itself, then presses "Let's Play!" the way a finger would.
    func waitForGame(tries: Int) {
        js("!!(window.game && window.game.farm)") { built in
            if (built as? Bool) == true {
                self.js("try { document.getElementById('btn-start').click(); return 'tapped'; } catch (e) { return 'TAP FAILED ' + e + ' ' + (e && e.stack); }") { result in
                    print("start: \(result ?? "nil")")
                    self.after(9.0) { self.report() }
                }
            } else if tries > 0 {
                self.after(0.5) { self.waitForGame(tries: tries - 1) }
            } else { print("the game never built itself"); self.report() }
        }
    }

    func after(_ seconds: Double, _ work: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + seconds, execute: work) }

    func js(_ source: String, _ done: @escaping (Any?) -> Void) {
        web.callAsyncJavaScript(source.contains("await") || source.contains("return") ? source : "return (" + source + ")",
                                arguments: [:], in: nil, in: .page) { result in
            switch result {
            case .success(let value): done(value)
            case .failure(let error): done("JS ERROR: \(error)")
            }
        }
    }

    func report() {
        let probe = """
        const out = {};
        out.href = location.href; out.origin = location.origin; out.shell = window.__nativeShell;
        out.gameBuilt = !!(window.game && window.game.farm); out.started = !!(window.game && window.game.started);
        out.splashHidden = document.getElementById('splash').classList.contains('hidden');
        out.fredoka = document.fonts.check('700 24px Fredoka');
        out.serviceWorkerApi = 'serviceWorker' in navigator;
        out.audioState = Sfx.ctx ? Sfx.ctx.state : 'no context';
        const S = Sfx._sfx;
        out.sfxSounds = S.mf ? Object.keys(S.mf.sounds).length : 0;
        out.sfxDecoded = Object.keys(S.buf).filter(k => Sfx.hasSample(k)).length;
        out.sfxTakesDecoded = Object.values(S.buf).reduce((n, a) => n + a.filter(Boolean).length, 0);
        out.bedsDecoded = Object.keys(S.beds).length;
        out.voiceLines = Voice.clips ? Object.keys(Voice.clips.lines).length : 0;
        out.voiceUsingClips = Voice.usingClips();
        // one narrator clip and one music track, fetched and decoded the way the game does it
        try {
          const line = Object.keys(Voice.clips.lines)[0];
          const ab = await (await fetch(Voice.clipBase + 'voice/' + Voice.clips.lines[line])).arrayBuffer();
          const buf = await Sfx.ctx.decodeAudioData(ab);
          out.voiceClip = { bytes: ab.byteLength === 0 ? 'detached' : ab.byteLength, seconds: +buf.duration.toFixed(2) };
        } catch (e) { out.voiceClip = 'FAILED ' + e; }
        try {
          const k = Object.keys(Sfx.TRACKS)[0];
          const r = await fetch(Sfx._trackBase + Sfx.TRACKS[k].file);
          out.musicTrack = { status: r.status, type: r.headers.get('content-type'), bytes: (await r.arrayBuffer()).byteLength };
        } catch (e) { out.musicTrack = 'FAILED ' + e; }
        // the shell: missing files, escapes, byte ranges, storage
        out.missing = (await fetch('nope/missing.json')).status;
        out.escape = (await fetch('/%2e%2e/%2e%2e/Info.plist')).status;
        const rr = await fetch('index.html', { headers: { Range: 'bytes=0-14' } });
        out.range = { status: rr.status, contentRange: rr.headers.get('content-range'), text: await rr.text() };
        try { localStorage.setItem('sbf_check', '1'); out.localStorage = localStorage.getItem('sbf_check') === '1'; localStorage.removeItem('sbf_check'); } catch (e) { out.localStorage = 'FAILED ' + e; }
        out.stars = localStorage.getItem('sbf_stars');
        out.errors = window.__errors;
        return JSON.stringify(out, null, 1);
        """
        js(probe) { value in
            print(value as? String ?? String(describing: value))
            // nothing may leave the game: a link out must be refused, and the page must still be the game afterwards
            self.js("location.href = 'https://example.com/'; return 'asked'") { _ in
                self.after(1.5) {
                    self.js("location.href") { href in
                        print("after trying to leave: \(href ?? "nil")")
                        self.finish()
                    }
                }
            }
        }
    }

    func finish() {
        guard let snapshot = snapshot else { exit(0) }
        // the window is never shown, so the page gets no animation frames: step the game by hand for the picture
        js("for (let i = 0; i < 240; i++) game.farm.update(1 / 30); game.ctx.save(); game.scene.render(game.ctx); game.ctx.restore(); return true") { _ in
            self.after(0.5) { self.snap(to: snapshot) }
        }
    }

    func snap(to snapshot: URL) {
        web.takeSnapshot(with: nil) { image, _ in
            if let tiff = image?.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff), let png = rep.representation(using: .png, properties: [:]) {
                try? png.write(to: snapshot); print("snapshot: \(snapshot.path)")
            } else { print("snapshot failed") }
            exit(0)
        }
    }
}
