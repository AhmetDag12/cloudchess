"""Guest smoke test for the mobile site. BASE may point at a local production build."""
import os
import re
import shutil
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

base = os.getenv("BASE", "https://cloudchess.online").rstrip("/")
captures = os.getenv("CAPTURES")


def capture(page, name):
    if captures:
        Path(captures).mkdir(parents=True, exist_ok=True)
        page.wait_for_timeout(400)
        page.screenshot(path=str(Path(captures) / f"{name}.png"))


def check(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)
    page.add_init_script("localStorage.setItem('cloudchess_lang_v1', 'en')")
    page.goto(base + "/?room=bad", wait_until="domcontentloaded")
    expect(page.get_by_role("alert")).to_contain_text("Invalid invitation")
    expect(page).to_have_url(base + "/")
    page.get_by_role("alert").get_by_role("button", name="Close").click()
    page.route("**/api/rooms/ZZZZZ/check", lambda r: r.fulfill(status=404, json={"ok": False}))
    page.goto(base + "/?room=zzzzz", wait_until="domcontentloaded")
    expect(page.get_by_role("alert")).to_contain_text("expired")
    page.get_by_role("alert").get_by_role("button", name="Close").click()
    print("Invalid and expired invite links OK")
    cover = page.locator(".play-cover")
    cover.wait_for()
    page.locator(".advanced-room > summary").click()
    custom = page.locator(".advanced-room details").first
    custom.locator("summary").click()
    position = custom.locator("input")
    position.fill("8/8/6k1/8/8/2K5/4P3/8 w - - 0 1")
    expect(cover.get_by_role("button", name=re.compile("Create Room"))).to_be_visible()
    position.fill("")
    expect(cover.get_by_role("button", name=re.compile("Quick Match"))).to_be_visible()
    page.locator(".advanced-room > summary").click()
    page.evaluate("window.scrollTo(0,0)")
    menu = page.locator("#btn-mobile-menu")
    menu.click()
    drawer = page.get_by_role("dialog")
    expect(drawer.locator("section h2")).to_have_count(5)
    expect(drawer.locator("section button[aria-current=page]")).to_have_count(1)
    assert drawer.locator("section button").evaluate_all("""buttons => buttons.every(button => {
        const rect = button.getBoundingClientRect()
        return rect.height >= 44 && rect.width >= 44
    })""")
    assert drawer.evaluate("el => el.scrollWidth <= el.clientWidth")
    capture(page, "menu")
    page.keyboard.press("Escape")
    expect(drawer).to_have_count(0)
    expect(menu).to_be_focused()
    page.locator(".study-link").first.scroll_into_view_if_needed()
    capture(page, "study")
    menu.click()
    drawer.get_by_role("button", name="Study").click()
    expect(page).to_have_url(re.compile("/openings/?$"))
    page.get_by_role("group", name="Study sections").get_by_role("button", name="Lessons").click()
    expect(page).to_have_url(re.compile("/lessons/?$"))
    expect(drawer).to_have_count(0)
    assert page.evaluate("document.body.style.overflow") != "hidden"
    print("Menu and keyboard navigation OK")

    search = page.get_by_label("Search lessons")
    search.fill("Lucena")
    lesson = page.get_by_role("button", name=re.compile("Lucena"))
    expect(lesson).to_have_count(1)
    lesson.click()
    expect(page.locator("button[aria-current=step]")).to_contain_text("Lucena")
    page.get_by_role("button", name=re.compile("Review with Stockfish")).click()
    expect(page).to_have_url(re.compile("/analysis/?$"))
    expect(page.locator("cg-board piece")).to_have_count(5)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    tools = page.locator(".analysis-tools button")
    expect(tools).to_have_count(5)
    assert tools.evaluate_all("buttons => buttons.every(b => b.offsetHeight >= 44 && b.offsetWidth >= 44)")
    sections = page.get_by_role("group", name="Analysis sections")
    for label in ("Moves", "Tools", "Review"):
        choice = sections.get_by_role("button", name=label)
        choice.click()
        expect(choice).to_have_attribute("aria-pressed", "true")
        expect(page.locator(".analysis-panel > section:visible")).to_have_count(1)
        expect(page.locator("cg-board piece")).to_have_count(5)
    capture(page, "lucena")
    print("Lucena lesson and position transfer OK")

    page.goto(base + "/openings", wait_until="domcontentloaded")
    page.get_by_text("e4", exact=True).first.click()
    expect(page.get_by_text("Black to move", exact=True).first).to_be_visible()
    undo = page.get_by_role("button", name=re.compile("Undo")).first
    expect(undo).to_be_enabled()
    undo.click()
    expect(undo).to_be_disabled()
    page.get_by_role("button", name="My Games", exact=True).click()
    expect(page.get_by_label("My color", exact=True)).to_be_visible()
    print("Opening explorer, undo and personal report OK")

    page.goto(base + "/puzzles", wait_until="domcontentloaded")
    for label, path in [("Tactics", "training"), ("Storm", "storm")]:
        page.locator("button[aria-pressed]").filter(has_text=label).first.click()
        expect(page).to_have_url(re.compile(f"/puzzles/{path}/?$"))
        page.reload(wait_until="domcontentloaded")
        expect(page.locator("button[aria-pressed=true]").filter(has_text=label).first).to_be_visible()
    page.go_back(wait_until="domcontentloaded")
    expect(page.locator("button[aria-pressed=true]").filter(has_text="Tactics").first).to_be_visible()
    actions = page.locator(".puzzle-actions")
    expect(actions.locator("button")).to_have_count(4)
    expect(actions.locator("button").first).to_be_enabled()
    assert actions.evaluate("""el => {
        const bottom = el.getBoundingClientRect().bottom
        return bottom <= document.querySelector('.app-dock').getBoundingClientRect().top
            && bottom <= document.querySelector('.puzzle-stats').getBoundingClientRect().top
    }""")
    page.locator("button[aria-pressed]").filter(has_text="Daily").first.click()
    expect(page).to_have_url(re.compile("/puzzles/?$"))
    capture(page, "puzzles")
    print("Puzzle history and refresh OK")

    page.goto(base + "/puzzles", wait_until="domcontentloaded")
    page.get_by_role("group", name="Puzzle sections").get_by_role("button", name="Vision").click()
    expect(page).to_have_url(re.compile("/coordinates/?$"))
    squares = page.locator(".board-shell button[aria-label]")
    expect(squares).to_have_count(64)
    expect(squares.first).to_be_disabled()
    page.get_by_role("button", name="Start 30 seconds").click()
    target = page.locator(".board-shell .text-6xl").inner_text()
    page.get_by_role("button", name=target, exact=True).click()
    expect(page.get_by_text("100%", exact=True)).to_be_visible()
    capture(page, "coordinates")
    print("Coordinate exercise OK")

    for section in ("tournaments", "clubs"):
        url = "**/api/" + section
        page.route(url, lambda r: r.fulfill(status=503, json={"ok": False}))
        page.goto(base + "/" + section, wait_until="domcontentloaded")
        retry = page.get_by_role("alert").get_by_role("button", name="Retry")
        expect(retry).to_be_visible()
        expect(page.locator(".empty-scene")).to_have_count(0)
        page.unroute(url)
        page.route(url, lambda r: r.fulfill(json={"ok": True, section: []}))
        retry.click()
        expect(page.locator(".empty-scene")).to_be_visible()
        expect(retry).to_have_count(0)
        capture(page, section)
        print(section, "error and recovery OK")

    clubs = [dict(id="a", name="Knights", tag="KNT", avgRating=1420, memberCount=7),
             dict(id="b", name="Rooks", tag="ROK", avgRating=1500, memberCount=4)]
    page.route("**/api/clubs", lambda r: r.fulfill(json={"ok": True, "clubs": clubs}))
    page.reload(wait_until="domcontentloaded")
    club_search = page.get_by_label("Search clubs")
    club_search.fill("knt")
    expect(page.locator(".club-title")).to_have_text("Knights")
    club_search.fill("missing")
    page.get_by_role("button", name="Clear search").click()
    expect(page.locator(".club-title")).to_have_count(2)
    print("Club search and reset OK")

    handle = "LongChessPlayerName"
    player = dict(handle=handle, rank=1, rating=1543, rd=92, online=True,
                  gamesPlayed=20, wins=10, draws=5, losses=5, ratedGames=20)
    page.route("**/api/leaderboard*", lambda r: r.fulfill(json={"ok": True, "entries": [player], "totalRanked": 1}))
    page.goto(base + "/leaderboard", wait_until="domcontentloaded")
    name = page.get_by_text(handle, exact=True).last
    expect(name).to_be_visible()
    assert name.evaluate("el => el.scrollWidth <= el.clientWidth + 1 && el.clientWidth > 0")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "leaders")
    print("Leaderboard OK")
    page.get_by_label("Search players").fill("unmatched")
    page.get_by_role("button", name="Clear search").click()
    expect(name).to_be_visible()

    rooms = [
        dict(roomCode=code, hostName="Player", timeControl=dict(initialMs=300000, incrementMs=3000),
             status=status, spectatorCount=1, whiteName="White", blackName="Black")
        for code, status in (("PKJEM", "waiting"), ("HFBXK", "playing"))
    ]
    page.route("**/api/rooms/open", lambda r: r.fulfill(json={"ok": True, "rooms": rooms}))
    page.goto(base + "/open", wait_until="domcontentloaded")
    for label, code in (("Waiting", "PKJEM"), ("Live", "HFBXK")):
        page.locator(".room-directory").get_by_role("button", name=re.compile("^" + label)).click()
        expect(page.locator(".room-list > div")).to_have_count(1)
        expect(page.locator(".room-list")).to_contain_text(code)
    print("Waiting and live room filters OK")

    page.goto(base + "/bot", wait_until="domcontentloaded")
    page.locator(".bot-colors").get_by_role("button", name="White").click()
    page.get_by_role("button", name=re.compile("^Play against ")).click()
    actions = page.locator(".match-actions")
    expect(page.locator(".player-strip[data-turn]")).to_contain_text("White to move")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    for action in ("Restart", "Resign"):
        button = actions.get_by_role("button", name=action)
        button.click()
        expect(drawer.get_by_role("button", name="Cancel")).to_be_focused()
        if action == "Restart":
            drawer.get_by_role("button", name="Cancel").click()
        else:
            page.keyboard.press("Escape")
        expect(drawer).to_have_count(0)
        expect(button).to_be_focused()
        expect(actions).to_be_visible()
    print("Bot game and confirmation keyboard navigation OK")
    assert not errors, errors


with sync_playwright() as pw:
    chromium = shutil.which("chromium")
    browser = pw.chromium.launch(**({"executable_path": chromium} if chromium else {"channel": "chrome"}))
    check(browser.new_page(viewport={"width": 320, "height": 740}, service_workers="block"))
    browser.close()
