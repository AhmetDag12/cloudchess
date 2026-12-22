package online.cloudchess.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.Button;
import android.widget.TextView;
import android.widget.ImageView;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/** Load the installed client from the APK. API calls and sockets keep their production origin. */
public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://cloudchess.online";
    private static final int OPEN = 1;
    static final int SAVE = 2;
    private WebView view;
    private FrameLayout layout;
    private View recovery;
    private boolean ready;
    private final Runnable timeout = () -> {
        if (!ready) showRecovery();
    };

    // Never depend on the renderer itself to draw a recovery message.
    private void showRecovery() {
        if (isFinishing() || isDestroyed() || recovery != null) return;
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setBackgroundColor(0xff101b19);
        int pad = Math.round(24 * getResources().getDisplayMetrics().density);
        panel.setPadding(pad, pad, pad, pad);
        ImageView icon = new ImageView(this);
        icon.setImageResource(R.mipmap.ic_launcher);
        panel.addView(icon, pad * 3, pad * 3);
        TextView message = new TextView(this);
        message.setGravity(Gravity.CENTER);
        message.setText(R.string.recovery);
        message.setTextSize(16);
        message.setTextColor(0xfff0f6ef);
        message.setPadding(0, pad, 0, pad);
        panel.addView(message);
        Button retry = new Button(this);
        retry.setText(R.string.retry);
        retry.setOnClickListener(v -> {
            startActivity(new Intent(this, MainActivity.class));
            finish();
        });
        panel.addView(retry);
        Button browser = new Button(this);
        browser.setText(R.string.browser);
        browser.setOnClickListener(v -> {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(ORIGIN + "/"))); }
            catch (ActivityNotFoundException error) { toast(R.string.browser_error); }
        });
        panel.addView(browser);
        recovery = panel;
        layout.addView(panel, -1, -1);
    }

    private void awaitContent(WebView current) {
        if (view != current || ready || isDestroyed()) return;
        current.evaluateJavascript("Boolean(document.querySelector('#root > *'))", result -> {
            if (view != current || isDestroyed()) return;
            if ("true".equals(result)) {
                ready = true;
                layout.removeCallbacks(timeout);
                if (recovery != null) layout.removeView(recovery);
                recovery = null;
            } else {
                current.postDelayed(() -> awaitContent(current), 1000);
            }
        });
    }
    private ValueCallback<Uri[]> picker;
    private Exports exports;
    private String csp;

    private static boolean local(Uri url) {
        return "https".equals(url.getScheme()) && "cloudchess.online".equals(url.getEncodedAuthority());
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        try (BufferedReader input = new BufferedReader(new InputStreamReader(
                getAssets().open("policy.txt"), StandardCharsets.UTF_8))) {
            csp = input.readLine();
        } catch (IOException error) { throw new IllegalStateException(error); }

        layout = new FrameLayout(this);
        if (Build.VERSION.SDK_INT >= 35) {
            layout.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(layout);
        try { view = new WebView(this); }
        catch (RuntimeException missingProvider) { showRecovery(); return; }
        view.setBackgroundColor(0xff101b19);
        layout.addView(view);
        layout.postDelayed(timeout, 20000);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptThirdPartyCookies(view, false);

        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!request.isForMainFrame()) return !"https".equals(url.getScheme());
                if (local(url)) return false;
                if (request.hasGesture() && "https".equals(url.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE)); }
                    catch (ActivityNotFoundException e) { toast(R.string.browser_error); }
                }
                return true;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!local(url)) return request.isForMainFrame() ? missing() : null;
                String path = url.getPath();
                if (path == null || path.contains("..") || path.contains("\\") || path.indexOf(0) != -1) return missing();
                if (request.isForMainFrame()) return asset("index.html");
                if (path.startsWith("/api/") || path.startsWith("/ws/") ||
                        path.equals("/models/maia3_5m.onnx")) return null;
                if (!path.startsWith("/") || !"GET".equals(request.getMethod())) return missing();
                return asset(path.substring(1));
            }

            @Override public boolean onRenderProcessGone(WebView web, RenderProcessGoneDetail detail) {
                if (web != view) return true;
                layout.removeCallbacks(timeout);
                if (exports != null) { exports.close(); exports = null; }
                layout.removeView(web);
                view = null;
                web.destroy();
                showRecovery();
                return true;
            }

            @Override public void onPageFinished(WebView web, String url) {
                if (view != web || !local(Uri.parse(url))) return;
                awaitContent(web);
                if (exports != null) exports.close();
                exports = new Exports(MainActivity.this, web, Uri.parse(ORIGIN));
            }
        });
        view.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView web, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                Intent open = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(open, OPEN); }
                catch (ActivityNotFoundException e) { picker = null; callback.onReceiveValue(null); toast(R.string.file_error); }
                return true;
            }
        });
        if (state == null || view.restoreState(state) == null) view.loadUrl(ORIGIN + "/");
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private WebResourceResponse asset(String name) {
        try {
            String mime = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(
                    name.substring(name.lastIndexOf('.') + 1));
            if (name.endsWith(".js") || name.endsWith(".mjs")) mime = "text/javascript";
            else if (name.endsWith(".wasm")) mime = "application/wasm";
            else if (name.endsWith(".svg")) mime = "image/svg+xml";
            else if (name.endsWith(".woff2")) mime = "font/woff2";
            else if (name.endsWith(".json")) mime = "application/json";
            else if (name.endsWith(".webp")) mime = "image/webp";
            else if (name.endsWith(".css")) mime = "text/css";
            else if (name.endsWith(".html")) mime = "text/html";
            if (mime == null) mime = "application/octet-stream";
            Map<String,String> headers = new HashMap<>();
            headers.put("X-Content-Type-Options", "nosniff");
            headers.put("Referrer-Policy", "no-referrer");
            headers.put("Cache-Control", "no-store");
            if (name.endsWith(".html")) headers.put("Content-Security-Policy", csp);
            return new WebResourceResponse(mime, mime.startsWith("text/") ? "UTF-8" : null,
                    200, "OK", headers, getAssets().open("www/" + name));
        } catch (IOException error) { return missing(); }
    }

    void toast(int message) { Toast.makeText(this, message, Toast.LENGTH_SHORT).show(); }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (request == OPEN && picker != null) {
            picker.onReceiveValue(uri == null ? null : new Uri[] {uri});
            picker = null;
        } else if (request == SAVE && exports != null) exports.destination(uri);
    }

    @Override public void onBackPressed() {
        if (view != null && recovery == null && view.canGoBack()) view.goBack();
        else super.onBackPressed();
    }
    @Override protected void onSaveInstanceState(Bundle state) { super.onSaveInstanceState(state); if (view != null) view.saveState(state); }
    @Override protected void onPause() { if (view != null) view.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (view != null) view.onResume(); }
    @Override protected void onDestroy() {
        if (picker != null) picker.onReceiveValue(null);
        if (exports != null) exports.close();
        layout.removeCallbacks(timeout);
        if (view != null) {
            layout.removeView(view);
            view.destroy();
            view = null;
        }
        super.onDestroy();
    }
}
