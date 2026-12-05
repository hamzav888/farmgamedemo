package com.hamzav.sunnybarnfarm;

import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

/**
 * The privacy policy and the credits, for grown-ups: press and hold the app icon and choose
 * "Privacy", or open it from the app's page in Settings. Google Play wants the privacy
 * policy inside the app, and the Creative Commons recordings must be credited inside it;
 * this does both without putting small print (or anything a child could wander into) in
 * the game itself. The credits are the repository's CREDITS.md, which the build copies in.
 */
public class CreditsActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_credits);
        TextView credits = findViewById(R.id.credits);
        credits.setText(load());
    }

    private String load() {
        StringBuilder text = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(getAssets().open("about/CREDITS.md"), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                text.append(plain(line)).append('\n');
            }
        } catch (IOException e) {
            return getString(R.string.credits_missing);
        }
        return text.toString().trim();
    }

    /** Markdown to plain text: headings in capitals, links as "label (address)", no backticks or list dashes. */
    private static String plain(String line) {
        String s = line.replaceAll("\\[([^\\]]+)\\]\\((https?://[^)]+)\\)", "$1 ($2)").replace("`", "");
        if (s.startsWith("# ")) return "";                      // the page already has a title
        if (s.startsWith("## ")) return "\n" + s.substring(3).toUpperCase(java.util.Locale.ROOT);
        if (s.startsWith("- ")) return "• " + s.substring(2);
        return s;
    }
}
