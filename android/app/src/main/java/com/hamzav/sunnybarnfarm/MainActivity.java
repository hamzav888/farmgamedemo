package com.hamzav.sunnybarnfarm;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** The whole app: one full-screen web view that runs the game from the app's own assets. */
public class MainActivity extends Activity {

    /** The colour around the game's stage (the page's own background), so launch, load and play all match. */
    private static final int BACKDROP = Color.rgb(0x1C, 0x3A, 0x5C);

    /**
     * The oldest Android System WebView the game is laid out for (it uses the CSS "inset"
     * property, which arrived in version 87, in late 2020). Nearly every device is far past
     * this, because Google Play keeps the WebView up to date by itself; one that is not gets
     * a plain "please update" message instead of a broken game.
     */
    static final int MIN_WEBVIEW = 87;

    /** Asks the game to take one step back towards the farm; the answer is "true" if it did. */
    private static final String BACK_SCRIPT =
            "(function(){var g=window.game;return !!(g&&typeof g.back==='function'&&g.back());})()";

    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);      // the volume keys always mean the game's sound
        hideSystemBars();

        // Android 13 and newer hand the back button over this way; older ones call onBackPressed().
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }

        try {
            web = new WebView(this);
        } catch (RuntimeException noWebView) {
            // the device's WebView is missing, switched off, or in the middle of being updated
            showNotice(R.string.webview_missing);
            return;
        }
        int version = webViewVersion(web.getSettings().getUserAgentString());
        if (version > 0 && version < MIN_WEBVIEW) {
            web.destroy();
            web = null;
            showNotice(R.string.webview_outdated);
            return;
        }

        boolean debuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        WebView.setWebContentsDebuggingEnabled(debuggable);

        // The game never needs a service worker inside the app; make sure one can never reach the network either.
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                return GameAssets.respond(getAssets(), request.getUrl());
            }
        });

        web.setLayoutParams(new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.setBackgroundColor(BACKDROP);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        // small hands press hard and for a long time: no long-press menu, no buzz
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(view -> true);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);                    // the saved stars
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);                              // the game lays out its own text; a system font size must not break it
        settings.setSupportMultipleWindows(false);

        web.setWebViewClient(new GameClient());
        setContentView(web);

        web.loadUrl(GameAssets.START_URL);
    }

    /** The major version in a WebView's user agent ("… Chrome/131.0.6778.135 …"), or 0 if it does not say. */
    static int webViewVersion(String userAgent) {
        if (userAgent == null) return 0;
        Matcher chrome = Pattern.compile("Chrom(?:e|ium)/(\\d{1,4})").matcher(userAgent);
        return chrome.find() ? Integer.parseInt(chrome.group(1)) : 0;
    }

    /** A message for a grown-up, in place of a game that could not run. */
    private void showNotice(int message) {
        TextView note = new TextView(this);
        note.setText(message);
        note.setTextColor(Color.WHITE);
        note.setTextSize(20);
        note.setLineSpacing(0, 1.25f);
        note.setGravity(Gravity.CENTER);
        int pad = Math.round(40 * getResources().getDisplayMetrics().density);
        note.setPadding(pad, pad, pad, pad);
        note.setBackgroundColor(BACKDROP);
        setContentView(note);
    }

    /**
     * The back button. Inside a mini-game, the barn or a menu it goes one step back towards
     * the farm; on the farm itself the app steps aside (it is not closed, so coming back
     * finds the farm as it was).
     */
    private void goBack() {
        if (web == null) {
            moveTaskToBack(true);
            return;
        }
        web.evaluateJavascript(BACK_SCRIPT, handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override
    @SuppressWarnings("deprecation")    // still the way in on Android 12 and older
    public void onBackPressed() {
        goBack();
    }

    /** Keeps the web view on the game and nothing else. */
    private final class GameClient extends WebViewClient {

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            // every request is answered here, from the app's assets or with a refusal: nothing goes to the network
            return GameAssets.respond(getAssets(), request.getUrl());
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            // true = "handled", which here means dropped: the game has no links out, and it stays that way
            return !GameAssets.isGameUrl(request.getUrl());
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // Android reclaimed the page's process (usually while the app was in the background): start again
            if (web != null) {
                ViewGroup parent = (ViewGroup) web.getParent();
                if (parent != null) parent.removeView(web);
                web.destroy();
                web = null;
            }
            recreate();
            return true;
        }
    }

    // A game for small children: nothing on screen but the game.
    private void hideSystemBars() {
        Window window = getWindow();
        window.getDecorView();      // make sure the window has its frame before asking for its controller
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.systemBars());
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            window.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    // The game stops its sound and its clock when its page is hidden (js/audio.js); pass that on.
    @Override
    protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            ViewGroup parent = (ViewGroup) web.getParent();
            if (parent != null) parent.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
