"""Run against a local web build on 5173 and Wrangler on 8787. Creates a local guest game."""
import re
import shutil
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:5173"


def new_player(browser, url=BASE):
    page = browser.new_page(viewport={"width": 390, "height": 850}, has_touch=True,
                            permissions=["clipboard-read", "clipboard-write"], service_workers="block")
    page.set_default_timeout(12000)
    page.add_init_script("localStorage.setItem('cloudchess_lang_v1', 'en')")
    page.goto(url, wait_until="domcontentloaded")
    return page


def play(page, file):
    move = page.locator("#keyboard-move-input")
    expect(move).to_be_enabled()
    board = page.locator("cg-board").first
    board.scroll_into_view_if_needed()
    box = board.bounding_box()
    for rank in (6.5, 4.5):
        board.tap(position={"x": file * box["width"] / 8, "y": rank * box["height"] / 8})
    expect(move).to_be_disabled()


def check(browser):
    host = new_player(browser)
    host.get_by_role("button", name="Create Room", exact=True).click()
    host.get_by_text("Challenge a friend", exact=True).wait_for()
    host.locator("#btn-copy-invite").click()
    expect(host.locator("#btn-copy-invite")).to_contain_text("Copied")
    url = host.evaluate("navigator.clipboard.readText()")
    assert re.fullmatch(re.escape(BASE) + r"/\?room=[A-Z0-9]{5,6}", url)
    whatsapp = host.locator("#btn-whatsapp-invite").get_attribute("href")
    assert url in parse_qs(urlparse(whatsapp).query)["text"][0]
    host.set_viewport_size({"width": 1180, "height": 860})
    host.get_by_title("Copy spectator link").click()
    expect(host.get_by_text("Spectator link copied", exact=True)).to_be_visible()
    watch = host.evaluate("navigator.clipboard.readText()")
    assert watch == url + "&spectate=1"

    viewer = new_player(browser)
    field = viewer.get_by_label("Join by Code or Link")
    field.fill(watch)
    field.press("Enter")
    expect(viewer).to_have_url(watch)
    viewer.get_by_text("Challenge a friend", exact=True).wait_for()

    guest = new_player(browser, url)
    guest.locator("#keyboard-move-input").wait_for()
    guest.reload()
    guest.locator("#keyboard-move-input").wait_for()
    extra = new_player(browser, url)
    expect(extra).to_have_url(watch)
    extra.locator("cg-board").first.wait_for()

    white, black = (host, guest) if host.locator("#keyboard-move-input").is_enabled() else (guest, host)
    play(white, 4.5)
    play(black, 3.5)
    for page in (host, guest, viewer, extra):
        expect(page.locator("body")).to_contain_text("e5")
    print("Player, spectator, full room, reconnect and touch moves OK")


with sync_playwright() as pw:
    chromium = shutil.which("chromium")
    browser = pw.chromium.launch(**({"executable_path": chromium} if chromium else {"channel": "chrome"}))
    check(browser)
    browser.close()
