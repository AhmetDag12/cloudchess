package online.cloudchess.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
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

        view = new WebView(this);
        view.setBackgroundColor(0xff101b19);
        android.widget.FrameLayout layout = new android.widget.FrameLayout(this);
        layout.addView(view);
        if (Build.VERSION.SDK_INT >= 35) {
            layout.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(layout);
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

            @Override public void onPageFinished(WebView web, String url) {
                if (!local(Uri.parse(url))) return;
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
        if (view.canGoBack()) view.goBack();
        else super.onBackPressed();
    }
    @Override protected void onSaveInstanceState(Bundle state) { super.onSaveInstanceState(state); view.saveState(state); }
    @Override protected void onPause() { view.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); view.onResume(); }
    @Override protected void onDestroy() {
        if (picker != null) picker.onReceiveValue(null);
        if (exports != null) exports.close();
        view.destroy();
        super.onDestroy();
    }
}
