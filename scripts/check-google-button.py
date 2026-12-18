"""Check the real Google sign-in iframe without starting an account session."""
import re
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, Error


def check(browser, host):
    page = browser.new_page(locale="tr-TR", viewport={"width": 390, "height": 844})
    page.set_default_timeout(18000)
    failures = []
    events = []
    page.on("response", lambda res: events.append(f"{urlsplit(res.url).path} {res.status}")
            if "accounts.google.com" in res.url or "/api/auth/google" in res.url else None)
    page.on("requestfailed", lambda req: events.append(f"{urlsplit(req.url).path} {req.failure}")
            if "accounts.google.com" in req.url or "/api/auth/google" in req.url else None)
    page.on("console", lambda msg: events.append(msg.text.split("?")[0][:125])
            if msg.type == "error" else None)
    page.on("console", lambda msg: failures.append("Google Identity Services error")
            if msg.type == "error" and "GSI_LOGGER" in msg.text else None)
    page.on("response", lambda res: failures.append(f"Google HTTP {res.status}")
            if res.url.startswith("https://accounts.google.com/gsi/") and res.status >= 400 else None)
    step = "home"
    try:
        page.goto("https://" + host + "/", wait_until="domcontentloaded")
        step = "account panel"
        page.get_by_role("button", name=re.compile("Giriş yap veya ücretsiz hesap oluştur|Sign in or create a free account", re.I)).click()
        step = "Google button"
        # GIS can render an accessible button in the host document or inside its iframe.
        label = re.compile("Google", re.I)
        for _ in range(40):
            matches = [f for f in page.frames if f == page.main_frame or
                       f.url.startswith("https://accounts.google.com/gsi/")]
            if any(f.get_by_role("button", name=label).first.is_visible() for f in matches):
                break
            page.wait_for_timeout(250)
        else:
            failures.append("Google button missing")
        page.wait_for_timeout(1000)
    except Error:
        failures.append(step + " missing")
    finally:
        if failures:
            events.extend("frame " + urlsplit(f.url).path + " " + f.locator("body").inner_text(timeout=2000)[:110]
                          for f in page.frames if f.url.startswith("https://accounts.google.com/gsi/"))
            events.append("Dialog " + " ".join(page.get_by_role("dialog").all_inner_texts())[:230])
            print("::notice::" + host + " " + " | ".join(events).replace("\n", " ")[:1050])
        page.close()
    if failures:
        print(f"::error::{host} " + ", ".join(failures))
        return False
    print(f"::notice::{host} Google sign-in button visible in Chrome")
    return True


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome")
    results = [check(browser, host) for host in ["cloudchess.online", "www.cloudchess.online"]]
    browser.close()
    if not all(results):
        raise SystemExit(1)
