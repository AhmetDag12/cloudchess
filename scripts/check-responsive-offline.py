"""Responsive landscape/tablet, keyboard move input, offline banner, and Settings a11y checks."""
import os
import re
import shutil
from playwright.sync_api import expect, sync_playwright

base = os.getenv("BASE", "http://127.0.0.1:4173").rstrip("/")

VIEWPORTS = [
    ("mobile-portrait-320", 320, 680),
    ("mobile-landscape-844x390", 844, 390),
    ("mobile-landscape-667x375", 667, 375),
    ("tablet-portrait-768x1024", 768, 1024),
    ("tablet-landscape-1024x768", 1024, 768),
    ("desktop-1280x720", 1280, 720),
]

ROUTES = ["/", "/bot", "/analysis", "/openings", "/lessons", "/puzzles", "/coordinates", "/insights"]
BOARD_ROUTES = {"/openings", "/lessons", "/puzzles", "/coordinates", "/analysis"}


def find_browser():
    chromium = shutil.which("chromium")
    if chromium:
        return {"executable_path": chromium}
    if os.path.exists("/usr/bin/google-chrome"):
        return {"executable_path": "/usr/bin/google-chrome"}
    return {"channel": "chrome"}


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(**find_browser(), headless=True, args=["--no-sandbox"])
        errors = []

        # 1. Responsive matrix across 6 viewports & 8 routes
        for name, w, h in VIEWPORTS:
            ctx = browser.new_context(viewport={"width": w, "height": h}, service_workers="block")
            page = ctx.new_page()
            page.set_default_timeout(12000)
            page.add_init_script("localStorage.setItem('cloudchess_lang_v1', 'en')")
            page.on("pageerror", lambda e, vp=name: errors.append(f"[{vp}] {e}"))
            is_short_landscape = w > h and h <= 500
            for route in ROUTES:
                page.goto(f"{base}{route}", wait_until="domcontentloaded")
                # Lazy routes and local fonts may finish after DOMContentLoaded.
                heading = page.locator("h1")
                expect(heading).to_have_count(1)
                expect(heading).to_have_class(re.compile(r"\bbaslik-sayfa\b"))
                if route in BOARD_ROUTES:
                    page.locator(".board-shell").first.wait_for(state="visible")
                page.evaluate("document.fonts.ready")
                metrics = page.evaluate("""() => {
                    const sw = document.documentElement.scrollWidth;
                    const iw = window.innerWidth;
                    const ih = window.innerHeight;
                    const board = document.querySelector('.board-shell');
                    const br = board ? board.getBoundingClientRect() : null;
                    return {
                        overflowX: sw > iw + 1 ? sw - iw : 0,
                        boardH: br ? Math.round(br.height) : null,
                        boardW: br ? Math.round(br.width) : null,
                        ih,
                    };
                }""")
                assert metrics["overflowX"] == 0, f"{name} {route} horizontal overflow: {metrics}"
                if is_short_landscape and route in BOARD_ROUTES:
                    assert metrics["boardH"] is not None, f"{name} {route} missing .board-shell"
                    assert metrics["boardH"] <= metrics["ih"] - 50, (
                        f"{name} {route} board too tall for landscape viewport: {metrics}"
                    )
            print(f"Responsive OK: {name} ({w}x{h})")
            ctx.close()

        # 2. Keyboard move input on tablet landscape (1024x768) and phone landscape (844x390)
        for label, w, h in [("tablet-1024x768", 1024, 768), ("landscape-844x390", 844, 390)]:
            ctx = browser.new_context(viewport={"width": w, "height": h}, service_workers="block")
            page = ctx.new_page()
            page.set_default_timeout(12000)
            page.add_init_script("localStorage.setItem('cloudchess_lang_v1', 'en')")
            page.on("pageerror", lambda e, vp=label: errors.append(f"[{vp}] {e}"))

            page.goto(f"{base}/analysis", wait_until="domcontentloaded")
            inp = page.get_by_label("Enter move in SAN or UCI notation")
            expect(inp).to_be_visible()
            inp.fill("e4")
            inp.press("Enter")
            expect(page.get_by_text("e4", exact=True).first).to_be_visible()
            inp.fill("invalid99")
            inp.press("Enter")
            expect(page.get_by_role("alert")).to_contain_text("Illegal or invalid move")

            page.goto(f"{base}/puzzles", wait_until="domcontentloaded")
            p_inp = page.get_by_label("Enter move in SAN or UCI notation")
            expect(p_inp).to_be_visible()
            p_inp.focus()
            assert p_inp.evaluate("el => el === document.activeElement"), f"{label} puzzle move input not focusable"
            print(f"Keyboard move input OK: {label}")
            ctx.close()

        # 3. Settings accessibility, offline cache panel & licenses parity
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, service_workers="block")
        page = ctx.new_page()
        page.set_default_timeout(12000)
        page.add_init_script("localStorage.setItem('cloudchess_lang_v1', 'en')")
        page.on("pageerror", lambda e: errors.append(f"[settings] {e}"))
        page.goto(f"{base}/", wait_until="domcontentloaded")
        page.get_by_role("button", name="Settings").first.click()
        dialog = page.get_by_role("dialog", name="Settings")
        expect(dialog).to_be_visible()

        switches = dialog.get_by_role("switch")
        assert switches.count() >= 6, f"Expected >=6 role=switch controls, got {switches.count()}"
        for i in range(switches.count()):
            sw = switches.nth(i)
            checked = sw.get_attribute("aria-checked")
            label = (sw.get_attribute("aria-label") or "").strip()
            assert checked in ("true", "false"), f"Switch {i} missing aria-checked"
            assert label, f"Switch {i} missing aria-label"

        cache_summary = dialog.locator("summary").filter(has_text="Offline cache & storage")
        cache_summary.click()
        expect(dialog.get_by_text("Maia-3 & ONNX", exact=True)).to_be_visible()
        expect(dialog.get_by_text("Stockfish WASM", exact=True)).to_be_visible()
        print("Settings a11y & Offline Cache UI OK")

        dialog.get_by_role("button", name="About and open source licenses").click()
        lic = page.get_by_role("dialog", name="Licenses and credits")
        expect(lic).to_be_visible()
        for expected_text in ("ts-fsrs", "AGPL-3.0", "cemoss17", "Syzygy", "Baloo 2, Nunito & Martian Mono"):
            expect(lic.get_by_text(expected_text).first).to_be_visible()
        lic.get_by_role("button", name="Close").click()
        expect(lic).to_have_count(0)
        print("Licenses parity & close button a11y OK")

        # 4. Offline banner simulation and offline lesson switching
        # (Context blocks service workers; warm the lazy PositionalStudyPanel chunk once first —
        # production builds precache PositionalStudyPanel-*.js in dist/sw.js.)
        page.goto(f"{base}/lessons", wait_until="domcontentloaded")
        expect(page.locator("[data-offline-banner='true']")).to_have_count(0)
        page.get_by_role("button", name="Positional plans").click()
        expect(page.get_by_text("1/32").or_(page.get_by_text("0/32")).first).to_be_visible()
        expect(page.get_by_role("button", name="Endgame (4)")).to_be_visible()
        page.get_by_role("button", name="Tactics & patterns").click()
        expect(page.get_by_text("0/30").first).to_be_visible()
        expect(page.get_by_role("button", name="Explain with arrows")).to_be_visible()
        page.get_by_role("button", name="Endgames & technique").click()
        page.get_by_role("button", name="Practical rules").click()
        rules_dialog = page.get_by_role("dialog", name="Practical Endgame Rules Pocket Guide")
        expect(rules_dialog).to_be_visible()
        expect(rules_dialog.get_by_text("The Lucena Bridge")).to_be_visible()
        rules_dialog.get_by_role("button", name="Flashcards").click()
        expect(rules_dialog.get_by_role("button", name="Reveal rule")).to_be_visible()
        rules_dialog.get_by_role("button", name="Reveal rule").click()
        expect(rules_dialog.get_by_role("button", name="Practice this lesson")).to_be_visible()
        rules_dialog.get_by_role("button", name="Close").click()
        expect(rules_dialog).to_have_count(0)

        ctx.set_offline(True)
        page.evaluate("window.dispatchEvent(new Event('offline'))")
        expect(page.locator("[data-offline-banner='true']")).to_be_visible()
        page.get_by_role("button", name="Positional plans").click()
        expect(page.get_by_text("1/32").or_(page.get_by_text("0/32")).first).to_be_visible()
        ctx.set_offline(False)
        page.evaluate("window.dispatchEvent(new Event('online'))")
        expect(page.locator("[data-offline-banner='true']")).to_have_count(0)
        print("Offline status banner, practical rules guide & flashcards, tactics & positional switching OK")

        # 4b. Opening Courses tab (search, Najdorf masterclass, mixed exam, auto-play) & Explorer opponent-reply arrows
        page.goto(f"{base}/openings", wait_until="domcontentloaded")
        expect(page.get_by_role("button", name="Opponent replies")).to_be_visible()
        page.get_by_role("button", name="Courses").click()
        expect(page.get_by_role("heading", name="Opening masterclass courses")).to_be_visible()
        course_search = page.get_by_label("Search courses")
        course_search.fill("Vienna")
        expect(page.get_by_text("Vienna Game", exact=False).first).to_be_visible()
        course_search.fill("")
        page.get_by_text("Sicilian Defense: Najdorf Masterclass").click()
        expect(page.get_by_text("Golden rules to remember")).to_be_visible()
        expect(page.get_by_role("button", name="Mixed course exam")).to_be_visible()
        page.get_by_role("button", name="Learn with arrows").first.click()
        expect(page.get_by_text("Key takeaways (Remember this!)")).to_be_visible()
        expect(page.get_by_role("button", name="Auto-play")).to_be_visible()
        print("Opening Masterclass Courses (search, Najdorf, mixed exam, auto-play) & Opponent replies OK")

        # 5. CoachContinuation trap/defense preview & Open on main board handoff
        page.goto(f"{base}/analysis", wait_until="domcontentloaded")
        inp = page.get_by_label("Enter move in SAN or UCI notation")
        for mv in ("e4", "e5", "Bc4", "Nc6", "Qh5"):
            inp.fill(mv)
            inp.press("Enter")
        replies = page.locator("[data-coach-replies]")
        expect(replies).to_be_visible()
        replies.get_by_role("button", name="Trap · Nf6").click()
        preview = page.locator("[data-coach-preview]")
        expect(preview).to_be_visible()
        expect(preview).to_contain_text("Qxf7")
        replies.get_by_role("button", name="Alternative · g6").click()
        expect(preview).to_contain_text("g6")
        preview.locator("[data-coach-apply]").click()
        expect(preview).to_have_count(0)
        expect(page.get_by_text("g6", exact=True).first).to_be_visible()
        print("CoachContinuation Nf6/g6 preview & Open on main board OK")

        ctx.close()
        browser.close()
        assert not errors, f"Page errors detected: {errors}"


if __name__ == "__main__":
    main()
