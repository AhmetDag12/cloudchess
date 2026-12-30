"""Guided board, mixed FSRS review, underpromotion and archived game checks."""
import os
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.getenv('BASE', 'http://127.0.0.1:4173')
out = Path(os.getenv('CAPTURES', '/tmp/guided-lessons'))
out.mkdir(parents=True, exist_ok=True)


def check(p, en):
    lang = 'en' if en else 'tr'
    errors = []
    p.set_default_timeout(18000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script(f"""localStorage.setItem('cloudchess_lang_v1','{lang}');
        localStorage.setItem('cloudchess_tema_v1','{"koyu" if en else "acik"}')""")
    p.goto(base + '/lessons', wait_until='domcontentloaded')
    panel = p.locator('dialog.lesson-desk')
    def click(tr, eng):
        panel.get_by_text(eng if en else tr, exact=True).first.click()

    def open_desk():
        p.get_by_role('button', name=re.compile("Guided lessons" if en else "Adım adım dersler")).first.click()
        panel.wait_for()

    def capture(name):
        p.wait_for_timeout(300)
        p.screenshot(path=out / f'{lang}-{name}.png')
        assert panel.evaluate("d=>d.scrollWidth<=d.clientWidth+1")

    def play(a, b):
        board = panel.locator('cg-board')
        board.evaluate("b=>b.scrollIntoView({block:'center'})")
        p.wait_for_timeout(330)
        r = board.bounding_box()
        for sq in [a, b]:
            x = "abcdefgh".index(sq[0])
            y = 8-int(sq[1])
            p.mouse.click(r['x']+r['width']*(x+.5)/8, r['y']+r['height']*(y+.5)/8)
            p.wait_for_timeout(100)
        p.wait_for_timeout(800)

    open_desk()
    capture('library')
    click('İki kaleyle son iki basamak', 'Two rungs of the rook ladder')
    capture('learn')
    click('Hamleyi izle', 'Show move')
    click('Kendim deneyeyim', 'Try it myself')
    play('a5', 'a6')
    play('b4', 'b7')
    play('a6', 'a8')
    expect(panel).to_contain_text('Next FSRS review' if en else 'Sonraki FSRS tekrarı')
    capture('review')
    click('Kitaplık', 'Library')
    click('Atla terfi çatalı', 'Promote with a fork')
    click('Kendim deneyeyim', 'Try it myself')
    play('c7','c8')
    panel.get_by_role('button',name='Knight' if en else 'At', exact=True).click()
    p.wait_for_timeout(850)
    play('c8','b6')
    expect(panel).to_contain_text('Next FSRS review' if en else 'Sonraki FSRS tekrarı')
    p.keyboard.press('Escape')
    expect(panel).to_have_count(0)
    p.evaluate("""()=>{const k='cloudchess_lesson_fsrs_v1',data=JSON.parse(localStorage.getItem(k))
       data['example:ladder'].memory.due=new Date(Date.now()-5000);localStorage.setItem(k,JSON.stringify(data))}""")
    open_desk()
    click('Şimdi tekrarla','Review now')
    expect(panel.locator('cg-board')).to_be_visible()
    expect(panel.locator('svg.cg-shapes line')).to_have_count(0)
    click('Fikir','Idea')
    click('Taşı göster','Show piece')
    capture('recall')
    click('Kitaplık','Library')
    panel.locator('input').fill('Lucena')
    click('Lucena · Köprünün son taşı', 'Lucena · The last piece of the bridge')
    expect(panel).to_contain_text('1/5')
    expect(panel).to_contain_text('Re4!')
    capture('lucena-bridge')
    click('Kitaplık', 'Library')
    panel.locator('input').fill('Lucena')
    panel.get_by_role('button',name=re.compile('Lucena Bridge Technique' if en else 'Lucena Pozisyonu')).click()
    expect(panel).to_contain_text('1/13')
    capture('lucena')
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    expect(panel).to_have_count(0)
    # Use only this isolated browser context. Do not touch the user's game history.
    p.evaluate('''()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open("cloudchess_db_v1")
      req.onsuccess=()=>{
        const t=req.result.transaction("games","readwrite")
        t.oncomplete=()=>resolve(true)
        t.onerror=()=>reject(t.error)
        t.objectStore("games").put({id:"test",historyOrder:-Date.now(),date:new Date().toISOString(),
          source:"local",whiteName:"A",blackName:"B",userColor:"w",result:"0-1",pgn:"1.a3 e5 0-1",
          analysisSummary:{depth:12,mistakes:[{ply:1,playedSan:"a3",color:"w",
          fenBefore:"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          bestMoveUci:"e2e4",bestMoveSan:"e4",classification:"Mistake",pvSan:["e4","e5","Nf3"]}]}})
      }
    })''')
    open_desk()
    panel.locator("select").select_option("opening")
    expect(panel.locator("button.kart").first).to_be_visible()
    panel.locator("select").select_option("game")
    panel.locator("button.kart").first.click()
    click("Maçla karşılaştır","Compare with the game")
    expect(panel).to_contain_text("a3")
    capture("game")
    click("Kendim deneyeyim","Try it myself")
    play("e2","e4")
    play("g1","f3")
    expect(panel).to_contain_text('Next FSRS review' if en else 'Sonraki FSRS tekrarı')
    assert p.evaluate('''()=>new Promise(resolve=>{
      const req=indexedDB.open("cloudchess_db_v1")
      req.onsuccess=()=>{
        const rows=req.result.transaction("mistake_cards").objectStore("mistake_cards").getAll()
        rows.onsuccess=()=>resolve(rows.result.some(r=>r.id.endsWith(":e2e4") && r.attempts===1))
      }
    })''')
    click('Kitaplık','Library')
    panel.locator('select').select_option('course_ruy_lopez')
    click('5 dakika çalış','Study for 5 minutes')
    expect(panel).to_contain_text('Morphy')
    capture('spanish')
    before=p.evaluate("localStorage.getItem('cloudchess_lesson_fsrs_v1')")
    click('Bu konuma nasıl geldik?', 'How we got here')
    click('İleri','Forward')
    expect(panel.locator('nav [aria-current]')).to_contain_text('e4')
    capture('setup')
    click('Karar konumuna dön','Return to decision')
    click('Varyant dene','Explore a variation')
    play('b5','a4')
    expect(panel.locator('nav [aria-current]')).to_contain_text('Ba4')
    click('Stockfish yanıtını oyna','Try Stockfish’s line')
    expect(panel.locator('nav button').nth(2)).to_be_visible(timeout=45000)
    capture('explore')
    click('Geri','Back')
    expect(panel.locator('nav [aria-current]')).to_contain_text('Ba4')
    click('Karar konumuna dön','Return to decision')
    expect(panel).to_contain_text('Morphy')
    assert p.evaluate("localStorage.getItem('cloudchess_lesson_fsrs_v1')")==before
    click('Kitaplık','Library')
    panel.locator('select').select_option('course_grunfeld')
    panel.get_by_role('button',name=re.compile('Single decisions' if en else 'Tek hamle çalış')).click()
    capture('single')
    panel.locator('button.kart').first.click()
    expect(panel.locator('svg.cg-shapes line')).to_have_count(0)
    click('Tam dersi aç','Open full lesson')
    expect(panel.locator('.lesson-branches')).to_be_visible()
    click('Kitaplık','Library')
    panel.locator('select').select_option('methods')
    click('Üçe üç · İki piyon ver, yol aç','Three against three · Give two to free one')
    click('Kendim deneyeyim','Try it myself')
    play('b5','b6')
    play('a5','a6')
    click('Bu varyantı incele','Explore this line')
    expect(panel).to_contain_text('3/5')
    capture('breakthrough')
    click('Kitaplık','Library')
    panel.locator('select').select_option('spots')
    panel.locator('button.kart').filter(has_text=re.compile('Three against' if en else 'Üçe üç')).first.click()
    expect(panel.locator('svg.cg-shapes line')).to_have_count(0)
    play('c5','c6')
    expect(panel).to_contain_text('Next FSRS review' if en else 'Sonraki FSRS tekrarı')
    capture('spot')
    assert not errors, errors
    print(lang, 'guided library, moves, promotion, FSRS and Lucena OK',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for en in [False, True]:
        w,h=(1440,900) if en else (390,844)
        p=browser.new_page(viewport=dict(width=w,height=h),service_workers='block')
        try:
            check(p,en)
        except Exception:
            p.screenshot(path=out/'error.png')
            print(p.locator('body').inner_text()[-600:])
            raise
        p.close()
    browser.close()
