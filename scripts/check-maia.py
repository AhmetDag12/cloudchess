"""Exercise the real Maia model with Playwright. Set BASE to test a local build."""
import os
import shutil
from playwright.sync_api import sync_playwright, expect


def check(browser, lang):
    page = browser.new_page(viewport={"width": 320, "height": 840}, service_workers="block")
    page.set_default_timeout(15000)
    errors, models = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: models.append(r.status) if ".onnx" in r.url else None)
    page.add_init_script(f"localStorage.setItem('cloudchess_lang_v1','{lang}')")
    page.goto(os.getenv("BASE", "https://cloudchess.online").rstrip("/") + "/analysis",
              wait_until="domcontentloaded")
    panel = page.locator("[data-maia-analysis]")
    toggle = panel.locator("button").first
    toggle.wait_for()
    assert not models
    toggle.click()
    rows = panel.locator("button[aria-pressed]")
    expect(rows.first).to_be_visible(timeout=45000)
    panel.get_by_role("checkbox").check()
    panel.locator("select").nth(1).select_option("2100")
    en = lang == "en"
    panel.get_by_text("All legal moves" if en else "Tüm yasal hamleler").click()
    expect(rows).to_have_count(20)
    rows.last.click()
    panel.get_by_text("Show fewer moves" if en else "Daha az hamle göster").click()
    panel.get_by_text("Compare replies" if en else "Yanıtları karşılaştır").click()
    replies = panel.locator("[data-maia-replies]")
    picks = replies.locator("[data-reply]")
    picks.nth(5).wait_for()
    expect(replies).to_contain_text("2100")
    picks.first.click()
    expect(replies.locator("cg-board")).to_be_visible()
    expect(replies).to_contain_text("1500")
    for _ in range(6):
        picks.first.click()
    expect(replies).to_contain_text("End of preview" if en else "Önizleme sonu")
    replies.get_by_text("← Undo" if en else "← Geri al").click()
    picks.first.wait_for()
    replies.get_by_text("Back to comparison" if en else "Karşılaştırmaya dön").click()
    picks.nth(5).wait_for()
    assert page.evaluate("document.documentElement.scrollWidth") == 320
    panel.locator("select").first.select_option("1200")
    expect(replies).to_have_count(0)
    expect(rows.first).to_be_visible(timeout=45000)
    expect(panel).to_contain_text("1200")
    panel.get_by_text("Compare replies" if en else "Yanıtları karşılaştır").click()
    picks = panel.locator("[data-maia-replies] [data-reply]")
    picks.nth(5).wait_for()
    picks.first.click()
    open_btn = panel.get_by_role("button", name="Open on main board" if en else "Ana tahtada incele")
    expect(open_btn).to_be_visible()
    open_btn.click()
    expect(panel.locator("[data-maia-replies]")).to_have_count(0)
    assert models == [200] and not errors, (models, errors)
    print("Maia comparison, Elo update, continuation and main-board handoff OK", lang)
    page.close()


with sync_playwright() as pw:
    chrome = shutil.which("chromium") or shutil.which("google-chrome")
    browser = pw.chromium.launch(executable_path=chrome)
    for language in ("tr", "en"):
        check(browser, language)
    browser.close()
