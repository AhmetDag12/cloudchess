"""Replay, mix, miss, persist and restore position-specific replies."""
import os
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.getenv('BASE', 'http://127.0.0.1:4173')
out = Path(os.getenv('CAPTURES', '/tmp/lesson-replies'))
out.mkdir(parents=True, exist_ok=True)


def check(p, en):
    lang = 'en' if en else 'tr'
    errors = []
    p.set_default_timeout(18000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script(f"""localStorage.setItem('cloudchess_lang_v1','{lang}');
        localStorage.setItem('cloudchess_tema_v1','{"koyu" if en else "acik"}')""")
    p.goto(base + '/lessons', wait_until='domcontentloaded')
    panel = p.locator('dialog.lesson-desk').first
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

    def attempts(key):
        return p.evaluate("""id=>JSON.parse(localStorage.getItem('cloudchess_lesson_fsrs_v1')||'{}')[id]?.attempts||0""",key)

    click_workshop = p.get_by_role("button", name='Study variations' if en else 'Varyantları çalış', exact=True)
    click_workshop.first.click()
    expect(panel.locator('select')).to_have_value('methods')
    panel.locator("button.kart").filter(has_text="Knight promotion" if en else "At terfisi").first.click()
    click('Kendim deneyeyim', 'Try it myself')
    play('e7', 'e8')
    panel.get_by_role('button',name='Queen' if en else 'Vezir',exact=True).click()
    panel.get_by_role('button',name=re.compile('Compare moves' if en else 'Hamleleri karşılaştır')).click()
    dlg = p.get_by_role('dialog',name='Compare moves' if en else 'Hamleleri karşılaştır')
    dlg.get_by_text('Play the reply' if en else 'Yanıtı oynat',exact=True).click()
    expect(dlg.locator('nav [aria-current]')).to_contain_text('Qg5#')
    expect(dlg.get_by_role('status')).to_contain_text('e8=N+',timeout=18000)
    capture('mate')
    dlg.get_by_role('button',name=re.compile('Example' if en else 'Örnek')).click()
    dlg.locator('nav button').last.click()
    expect(dlg.locator('nav [aria-current]')).to_contain_text('Nxg7')
    capture('fork')
    dlg.get_by_text('Return to practice' if en else 'Alıştırmaya dön',exact=True).click()
    play('e7','e8')
    panel.get_by_role('button',name='Knight' if en else 'At',exact=True).click()
    p.wait_for_timeout(850)
    play('e8','g7')
    expect(panel).to_contain_text('Next FSRS review' if en else 'Sonraki FSRS tekrarı')
    assert attempts('spot:study_knight_fork_escape_0_0')==1
    p.keyboard.press('Escape')
    open_desk()
    panel.locator('select').select_option('position')
    capture('strategy')
    panel.locator('button.kart').filter(has_text='Fischer').first.click()
    expect(panel.locator('.lesson-branches button').first).to_be_visible()
    capture('strategy-plan')
    click('Kitaplık','Library')
    panel.locator('select').select_option('course_ruy_lopez')
    name = 'Opponent replies' if en else 'Rakip yanıtları'
    panel.get_by_role('button',name=re.compile(name)).click()
    capture('spanish-replies')
    # This position is also a full lesson's starting board. Open it in
    # the context of the preceding reply, then resume from the right ply.
    panel.locator('button.kart').filter(has_text='Morphy').filter(has_text='Nxe4').first.click()
    expect(panel.get_by_text('Replay the reply' if en else 'Yanıtı tekrar izle')).to_be_visible()
    expect(panel).to_contain_text('Nxe4')
    click('Tam dersi aç','Open full lesson')
    expect(panel.locator('nav [aria-current]')).to_contain_text('d4!')
    click('Kitaplık','Library')
    click('Yanıtları karıştır','Mix replies')
    expect(panel.get_by_text('Replay the reply' if en else 'Yanıtı tekrar izle')).to_be_visible()
    expect(panel.locator('svg.cg-shapes line')).to_have_count(0)
    capture('spanish-recall')
    click('Kitaplık','Library')
    panel.locator('select').select_option('methods')
    panel.get_by_role('button',name=re.compile(name)).click()
    panel.locator('input').fill('Three against three' if en else 'Üçe üç')
    spot = 'spot:study_breakthrough_center_0_2'
    other = 'spot:study_breakthrough_center_1_2'
    panel.locator('button.kart').filter(has_text='axb6').first.click()
    click('Yanıtı tekrar izle','Replay the reply')
    expect(panel.get_by_text('Replay the reply' if en else 'Yanıtı tekrar izle')).to_be_visible()
    assert attempts(spot) == 0
    play('a5','a6')
    expect(panel).to_contain_text('a6??')
    capture('wrong-reply')
    assert attempts(spot) == 1
    panel.get_by_role('button', name=re.compile('Compare moves' if en else 'Hamleleri karşılaştır')).click()
    review = p.get_by_role('dialog', name='Compare moves' if en else 'Hamleleri karşılaştır')
    review.get_by_text('Play the reply' if en else 'Yanıtı oynat', exact=True).click()
    expect(review.locator('nav [aria-current]')).to_have_text('bxa6')
    review.get_by_role('button', name=re.compile('Example' if en else 'Örnek')).click()
    expect(review.locator('nav [aria-current]')).to_contain_text('c6')
    expect(review.get_by_role('status')).to_contain_text('c6')
    capture('compare')
    p.keyboard.press('Escape')
    expect(review).to_have_count(0)
    assert attempts(spot) == 1
    click('Bu varyantı incele','Explore this line')
    expect(panel.locator('nav [aria-current]')).to_contain_text('a6??')
    expect(panel).to_contain_text('3/5')
    click('Kitaplık','Library')
    panel.locator('button.kart').filter(has_text='cxb6').first.click()
    expect(panel.get_by_text('Replay the reply' if en else 'Yanıtı tekrar izle')).to_be_visible()
    play('c5','c6')
    assert attempts(other) == 1
    play('a5','a6')
    expect(panel).to_contain_text('Next FSRS review' if en else 'Sonraki FSRS tekrarı')
    capture('corrected')
    assert attempts(spot) == attempts(other) == 1
    click('Tam dersi aç','Open full lesson')
    expect(panel.locator('nav [aria-current]')).to_contain_text('a6!')
    expect(panel).to_contain_text('3/5')
    panel.get_by_role('button',name=re.compile('Practise opponent replies' if en else 'Rakip yanıtlarını çalış')).click()
    seen = set()
    for i in range(2):
        expect(panel.get_by_text('Replay the reply' if en else 'Yanıtı tekrar izle')).to_be_visible()
        move = 'axb6' if 'axb6' in panel.inner_text() else 'cxb6'
        seen.add(move)
        if move == 'axb6':
            play('c5','c6')
        else:
            play('a5','a6')
        expect(panel).to_contain_text('Next FSRS review' if en else 'Sonraki FSRS tekrarı')
        if i == 0:
            click('Sonraki ders','Next lesson')
    assert seen == {'axb6', 'cxb6'}
    assert attempts(spot) == attempts(other) == 2
    p.reload(wait_until='domcontentloaded')
    open_desk()
    panel.locator('select').select_option('spots')
    expect(panel.locator('button.kart').filter(has_text='axb6')).to_have_count(1)
    expect(panel.locator('button.kart').filter(has_text='cxb6')).to_have_count(1)
    capture('reply-review')
    p.goto(base + '/openings', wait_until='domcontentloaded')
    def action(tr, eng):
        p.get_by_text(eng if en else tr, exact=True).first.click()

    action('Kurslar','Courses')
    p.locator('button.w-full.text-left').filter(has_text=re.compile(r'\d+ (chapters|bölüm)')).nth(2).click()
    action('Model maçlar sineması','Model game cinema')
    for step in (1, 2):
        action('Sonraki soru veya son','Next question or end')
        action('Yanıtı göster','Show answer')
        if step == 1:
            action('Devam','Continue')
    action('Planları karşılaştır', 'Compare plans')
    expect(panel.locator('h2')).to_contain_text('Fischer')
    expect(panel.locator('nav [aria-current]')).to_contain_text('a4')
    capture('game-plan')
    p.keyboard.press('Escape')
    expect(panel).to_have_count(0)
    action('Devam','Continue')
    # The defence was already played. Reconstruct the user's last decision,
    # not the opponent's capture, and return to the original exercise.
    p.goto(base + '/lessons', wait_until='domcontentloaded')
    entry = p.get_by_role('textbox', name='SAN')
    entry.fill('d2d5')
    entry.press('Enter')
    p.get_by_role('button',name='Compare moves' if en else 'Hamleleri karşılaştır',exact=True).click()
    expect(dlg.locator('nav [aria-current]')).to_contain_text('Qd5+')
    dlg.get_by_text('Play the reply' if en else 'Yanıtı oynat',exact=True).click()
    expect(dlg.locator('nav [aria-current]')).to_contain_text('Kxd5')
    p.screenshot(path=out / f'{lang}-endgame-reply.png')
    p.keyboard.press('Escape')
    expect(dlg).to_have_count(0)
    assert not errors, errors
    print(lang, 'opponent replies, traps, strategy, FSRS and exact source jump OK',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for en in [False, True]:
        w,h=(1440,900) if en else (390,844)
        p=browser.new_page(viewport=dict(width=w,height=h),service_workers='block')
        try:
            check(p,en)
        except Exception:
            p.screenshot(path=out/'error-reply.png')
            print(p.locator('body').inner_text()[-600:])
            raise
        p.close()
    browser.close()
