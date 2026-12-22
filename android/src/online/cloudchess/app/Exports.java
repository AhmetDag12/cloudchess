package online.cloudchess.app;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;
import java.io.IOException;
import java.io.OutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** A single-purpose channel to the local page. Only the system picker chooses the destination. */
final class Exports {
    private final MainActivity activity;
    private final WebMessagePort port;
    private final ExecutorService writer = Executors.newSingleThreadExecutor();
    private OutputStream output;
    private boolean picking, writing, closed;

    Exports(MainActivity activity, WebView web, Uri origin) {
        this.activity = activity;
        WebMessagePort[] ports = web.createWebMessageChannel();
        port = ports[0];
        port.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort source, WebMessage message) {
                String data = message.getData();
                if (closed || picking || data == null) return;
                if (writing) write(data);
                else if (data.startsWith("save:")) choose(data.substring(5));
            }
        });
        web.postWebMessage(new WebMessage("cloudchess-export", new WebMessagePort[] {ports[1]}), origin);
    }

    private void choose(String name) {
        if (!name.matches("[a-zA-Z0-9_.-]{1,150}\\.(pgn|json|png)")) { reply("error"); return; }
        String type = name.endsWith(".png") ? "image/png" : name.endsWith(".json") ?
                "application/json" : "application/x-chess-pgn";
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(type)
                .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE, name);
        picking = true;
        try { activity.startActivityForResult(intent, MainActivity.SAVE); }
        catch (android.content.ActivityNotFoundException e) { picking = false; reply("error"); }
    }

    void destination(Uri uri) {
        if (!picking) return;
        picking = false;
        if (uri == null) { reply("cancel"); return; }
        writing = true;
        writer.execute(() -> {
            try {
                output = activity.getContentResolver().openOutputStream(uri, "wt");
                reply(output == null ? "error" : "next");
            } catch (IOException | RuntimeException e) { reply("error"); }
        });
    }

    private void write(String chunk) {
        writer.execute(() -> {
            try {
                if (output == null || chunk.length() > 131072) throw new IOException();
                if ("done".equals(chunk)) {
                    output.close();
                    output = null;
                    reply("saved");
                } else if (chunk.startsWith("data:")) {
                    output.write(Base64.decode(chunk.substring(5), Base64.NO_WRAP));
                    reply("next");
                } else throw new IOException();
            } catch (IOException | RuntimeException e) { finish(); reply("error"); }
        });
    }

    private void reply(String status) {
        activity.runOnUiThread(() -> {
            if (closed) return;
            if (!"next".equals(status)) writing = false;
            if ("error".equals(status)) activity.toast(R.string.file_error);
            if ("saved".equals(status)) activity.toast(R.string.saved);
            port.postMessage(new WebMessage(status));
        });
    }

    private void finish() {
        if (output != null) try { output.close(); } catch (IOException ignored) {}
        output = null;
    }

    void close() {
        closed = true;
        port.close();
        writer.execute(this::finish);
        writer.shutdown();
    }
}
