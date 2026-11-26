package com.hamzav.sunnybarnfarm;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Serves the game's own files to the web view.
 *
 * The build copies the game (index.html, js, css, sounds, voice…) into the app's assets
 * under "www". This answers https://appassets.androidplatform.net/… requests from that
 * folder, so the game runs from a real origin with no network at all: its fetch() calls
 * for the sound and voice manifests work exactly as they do on the web, and its saved
 * stars (localStorage) belong to that origin. The host name is one Google reserves for
 * this purpose; nothing is ever fetched from it.
 */
final class GameAssets {

    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST;
    static final String START_URL = ORIGIN + "/index.html";

    private static final String ROOT = "www";

    private GameAssets() { }

    static boolean isGameUrl(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) && HOST.equals(uri.getHost());
    }

    /** The response for a request: the file, a 404 for a missing one, a 403 for anything that is not the game. */
    static WebResourceResponse respond(AssetManager assets, Uri uri) {
        if (!isGameUrl(uri)) return plain(403, "Forbidden");

        String path = uri.getPath();
        if (path == null || path.isEmpty()) path = "/";
        if (path.endsWith("/")) path += "index.html";
        // nothing may reach outside the www folder
        for (String part : path.split("/")) {
            if (part.equals("..")) return plain(404, "Not Found");
        }

        try {
            InputStream in = assets.open(ROOT + path, AssetManager.ACCESS_STREAMING);
            String mime = mimeType(path);
            String encoding = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("+xml") ? "utf-8" : null;
            return new WebResourceResponse(mime, encoding, 200, "OK", headers(), in);
        } catch (IOException missing) {
            return plain(404, "Not Found");
        }
    }

    private static Map<String, String> headers() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-cache");
        headers.put("Access-Control-Allow-Origin", ORIGIN);
        return headers;
    }

    private static WebResourceResponse plain(int status, String reason) {
        InputStream body = new ByteArrayInputStream(reason.getBytes(StandardCharsets.UTF_8));
        return new WebResourceResponse("text/plain", "utf-8", status, reason, headers(), body);
    }

    static String mimeType(String path) {
        int dot = path.lastIndexOf('.');
        String ext = dot < 0 ? "" : path.substring(dot + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "html": case "htm": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "txt": case "md": return "text/plain";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "gif": return "image/gif";
            case "webp": return "image/webp";
            case "ico": return "image/x-icon";
            case "woff2": return "font/woff2";
            case "woff": return "font/woff";
            case "ttf": return "font/ttf";
            case "otf": return "font/otf";
            case "m4a": case "mp4": case "aac": return "audio/mp4";
            case "mp3": return "audio/mpeg";
            case "ogg": case "oga": return "audio/ogg";
            case "wav": return "audio/wav";
            default: return "application/octet-stream";
        }
    }
}
