"""Inspect a release and exercise its installed client without a live server."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
import mimetypes
import os
import shutil
import subprocess
import sys
import threading

from playwright.sync_api import expect, sync_playwright

apk = Path(sys.argv[1]).resolve()
archive = ZipFile(apk)
assert not archive.testzip()
names = archive.namelist()
assert len(names) == len(set(names))
assert not any(name.endswith((".p12", ".jks", ".keystore", ".pass", ".onnx", ".map", "/sw.js")) for name in names)
for path in ["AndroidManifest.xml", "classes.dex", "assets/LICENSE", "assets/THIRD_PARTY_LICENSES.md",
             "assets/www/openings.json", "assets/www/puzzles/index.json", "assets/www/export.js"]:
    assert path in names, path
assert any(path.endswith(".wasm") and "/stockfish/" in path for path in names)
policy = archive.read("assets/policy.txt").decode().strip()
assert "registerSW" not in archive.read("assets/www/index.html").decode()


class LocalClient(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if self.headers.get("Sec-Fetch-Dest") == "document" or path == "/":
            path = "/index.html"
        try:
            data = archive.read("assets/www" + path)
        except KeyError:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(path)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        if path.endswith(".html"):
            self.send_header("Content-Security-Policy", policy)
        self.end_headers()
        self.wfile.write(data)


# A separate loopback address keeps production same-origin URL resolution and CSP.
server = ThreadingHTTPServer(("127.0.0.2", 0), LocalClient)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = "http://127.0.0.2:" + str(server.server_port)
subprocess.run([sys.executable, "scripts/check-navigation.py"], env={**os.environ, "BASE": base}, check=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), headless=True)
    page = browser.new_page(viewport={"width": 360, "height": 720})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base + "/") else r.abort())
    page.goto(base + "/puzzles/training")
    expect(page.locator(".puzzle-actions button").first).to_be_enabled(timeout=15000)
    with page.expect_response(lambda r: "/stockfish/" in r.url and r.url.endswith(".wasm")) as engine:
        page.goto(base + "/analysis")
        expect(page.locator("cg-board").first).to_be_visible()
    assert engine.value.ok
    # Simulate the native picker acknowledging each chunk of a local backup.
    result = page.evaluate("""async () => {
        const {port1,port2} = new MessageChannel();
        const raw = 'chess'.repeat(22000);
        const saved = new Promise(resolve => {
            let text = '';
            port1.onmessage = ({data}) => {
                if (data === 'done') return resolve(text === raw);
                if (data.startsWith('data:')) text += atob(data.slice(5));
                port1.postMessage('next');
            };
        });
        window.dispatchEvent(new MessageEvent('message', {data:'cloudchess-export',ports:[port2]}));
        const a = document.createElement('a');
        a.download = 'backup.json';
        a.href = URL.createObjectURL(new Blob([raw]));
        a.click();
        URL.revokeObjectURL(a.href);
        return Promise.race([saved,new Promise(resolve=>setTimeout(()=>resolve(false),5000))]);
    }""")
    assert result and not errors, errors
    print("Packaged assets, offline puzzle, analysis board and chunked export OK")
    browser.close()
server.shutdown()
