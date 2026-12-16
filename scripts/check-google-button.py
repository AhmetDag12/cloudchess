"""Check the real Google sign-in iframe without starting an account session."""
import re
from playwright.sync_api import sync_playwright, Error


def check(browser, host):
    page = browser.new_page(locale="tr-TR", viewport={"width": 390, "height": 844})
    page.set_default_timeout(18000)
    failures = []
    page.on("console", lambda msg: failures.append("Google Identity Services error")
            if msg.type == "error" and "GSI_LOGGER" in msg.text else None)
    page.on("response", lambda res: failures.append(f"Google HTTP {res.status}")
            if res.url.startswith("https://accounts.google.com/gsi/") and res.status >= 400 else None)
    step = "home"
    try:
        page.goto("https://" + host + "/", wait_until="domcontentloaded")
        step = "account panel"
        page.get_by_text(re.compile("Giriş / Hesap|Sign In / Account")).first.click()
        step = "Google button"
        frame = page.frame_locator('iframe[src^="https://accounts.google.com/gsi/button"]')
        frame.get_by_role("button").first.wait_for(state="visible")
        page.wait_for_timeout(1000)
    except Error:
        failures.append(step + " missing")
    finally:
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
