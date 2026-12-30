"""Bilingual study and single-page A4 checks against a local Vite build."""
import os
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv("BASE", "http://127.0.0.1:4173")
out = Path(os.getenv("CAPTURES", "/tmp/cloudchess-study"))
out.mkdir(exist_ok=True, parents=True)


def check(page, lang):
    en = lang == "en"
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)
    page.add_init_script(f"""localStorage.setItem('cloudchess_lang_v1','{lang}');
        localStorage.setItem('cloudchess_tema_v1','{"koyu" if en else "acik"}');
        window.print=()=>document.body.append(document.querySelector('.study-print').cloneNode(true))""")

    def click(tr, eng):
        page.get_by_text(eng if en else tr, exact=True).first.click()

    def capture(name):
        page.wait_for_timeout(200)
        page.screenshot(path=out / f"{lang}-{name}.png")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), name

    def move(a, b, flip=False):
        board = page.locator("cg-board").first
        board.evaluate("el=>el.scrollIntoView({block:'center'})")
        page.wait_for_timeout(350)
        rect = board.bounding_box()
        for square in (a, b):
            x, y = "abcdefgh".index(square[0]), 8 - int(square[1])
            if flip:
                x, y = 7 - x, 7 - y
            page.mouse.click(rect["x"] + rect["width"] * (x + .5) / 8,
                             rect["y"] + rect["height"] * (y + .5) / 8)
            page.wait_for_timeout(120)

    def card(name):
        page.get_by_role("button", name=re.compile("· PDF")).click()
        page.wait_for_selector(".study-print", state="attached")
        page.emulate_media(media="print")
        page.wait_for_function("Array.from(document.querySelectorAll('.diagram img')).every(i=>i.naturalWidth)")
        pdf = page.pdf(path=out / f"{lang}-{name}.pdf", prefer_css_page_size=True, print_background=True)
        count = len(re.findall(rb"/Type\s*/Page\b", pdf))
        print(lang, name, count, page.locator(".study-print").bounding_box()["height"], flush=True)
        assert count == 1, name
        page.evaluate("document.querySelector('.study-print').remove()")
        page.emulate_media(media="screen")

    page.goto(base + "/openings")
    click("Kurslar", "Courses")
    click("Hangi açılışı oynamalıyım?", "Which opening should I play?")
    for tr, eng in [("Keskin", "Sharp"), ("Yarı açık", "Semi-open"), ("Yoğun", "Intensive"),
                    ("Bilmiyorum", "Unknown"), ("Hızlı", "Rapid")]:
        page.locator("details[open]").get_by_text(eng if en else tr, exact=True).first.click()
    capture("style")
    click("Hangi açılışı oynamalıyım?", "Which opening should I play?")
    for i in range(14):
        page.locator("button.w-full.text-left").filter(has_text=re.compile(r"\d+ (chapters|bölüm)")).nth(i).click()
        card(f"course-{i+1:02}")
        if i == 0:
            click("Model maçlar sineması", "Model game cinema")
            click("Sonraki soru veya son", "Next question or end")
            click("İpucu", "Hint")
            capture("cinema")
            move("e7", "e5", flip=True)
            page.get_by_text(re.compile("Same move!" if en else "Aynı hamle!")).first.wait_for()
            answer = page.locator('main .studio-layout [aria-live="polite"]').filter(has_text="d5")
            answer.wait_for()
            if not en:
                page.wait_for_function("""() => {
                  const r = document.querySelector('main .studio-layout [aria-live="polite"]').getBoundingClientRect()
                  const board = document.querySelector('main .studio-layout cg-board').getBoundingClientRect()
                  const header = document.querySelector('.shell-page header').getBoundingClientRect()
                  return board.top >= header.bottom - 1 && r.bottom <= innerHeight - 54
                }""")
            capture("cinema-answer")
            click("Devam", "Continue")
            for step in range(2, 6):
                click("Sonraki soru veya son", "Next question or end")
                page.locator('main .studio-layout [aria-live="polite"]').filter(has_text=f"{step}/5").wait_for()
                click("Yanıtı göster", "Show answer")
                click("Devam", "Continue")
            click("Sonraki soru veya son", "Next question or end")
            page.get_by_text("Revisit the five decisions" if en else "Beş kararı yeniden incele").wait_for()
            choices = page.locator('main .studio-layout section button')
            assert choices.count() == 5
            choices.nth(2).click()
            page.locator('main .studio-layout [aria-live="polite"]').filter(has_text="3/5").wait_for()
            page.locator("main > button").filter(has_text="←").first.click()
        click("Tüm kurslar", "All courses")
    page.goto(base + "/lessons")
    click("Piyon atlası", "Pawn atlas")
    click("Görev 1", "Task 1")
    click("İpucu", "Hint")
    capture("atlas")
    move("b2", "b4")
    page.get_by_text("Correct" if en else "Doğru", exact=True).first.wait_for()
    page.goto(base + "/coordinates")
    for tr, eng in [("Kare rengi", "Square color"), ("En kısa at yolu", "Shortest knight path"), ("Kör hesap", "Blind calculation")]:
        click(tr, eng)
        click("Başla", "Start")
        capture(eng.split()[0])
    page.goto(base + "/insights")
    page.wait_for_timeout(1000)
    page.evaluate("""async()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('cloudchess_db_v1')
      req.onsuccess=()=>{
        const t=req.result.transaction('games','readwrite')
        t.oncomplete=()=>resolve(true)
        t.onerror=()=>reject(t.error)
        t.objectStore('games').put({id:'example',historyOrder:-Date.now(),date:new Date().toISOString(),
          opening:'Italian Game',source:'local',whiteName:'A',blackName:'B',result:'1-0',userColor:'b',
          pgn:'1. e4 e5 2. Nf3 Nc6 3. Bc4 h6 1-0'})
      }
    })""")
    page.reload()
    card("coach")
    page.locator("summary").filter(has_text="First course" if en else "İlk kurs").click()
    capture("deviation")
    click("Bu kararını çalış", "Practice your decision")
    page.locator("cg-board").first.wait_for()
    page.get_by_text(re.compile(r"^5/\d+$")).first.wait_for(state="attached")
    capture("target")
    assert not errors, errors


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for language in ["tr", "en"]:
        w, h = (390, 844) if language == "tr" else (1440, 900)
        page = browser.new_page(viewport=dict(width=w, height=h), service_workers="block")
        try:
            check(page, language)
        except Exception:
            print(page.locator("body").inner_text()[:500])
            raise
        page.close()
    browser.close()
