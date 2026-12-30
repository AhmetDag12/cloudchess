"""One attempt, one local schedule. Verify both languages with the network offline."""
import os
import shutil
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

out = Path(os.environ.get('CAPTURES', '/tmp/cloudchess-puzzles'))
out.mkdir(parents=True, exist_ok=True)
base = os.environ.get('BASE', 'http://127.0.0.1:4173').rstrip('/')


def verify(page, lang):
    en = lang == 'en'
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(20000)
    page.add_init_script(f"localStorage.setItem('cloudchess_lang_v1','{lang}')")
    page.goto(base + '/puzzles/training', wait_until='domcontentloaded')
    for _ in range(150):
        if page.evaluate('() => !!navigator.serviceWorker.controller'):
            break
        page.wait_for_timeout(300)
    else:
        raise AssertionError('No active service worker')
    page.context.set_offline(True)

    def click(tr, english):
        page.get_by_role('button', name=english if en else tr, exact=True).click()

    def queue():
        return page.evaluate("JSON.parse(localStorage.getItem('cc_retry_v1.guest.puzzles')||'[]')")

    click('Oyun ortası','Middlegame')
    motif = page.locator('#middlegame-motif')
    expect(motif.locator('option')).to_have_count(17)
    motif.select_option('middlegame-fork')
    click('Açıklamalı örneği çöz','Try the annotated example')
    click('İpucu','Hint')
    click('Hedefi Göster','Show target')
    click('Çözüm','Solution')
    page.get_by_text('Why put a knight' if en else 'Atı kenara götürmenin', exact=False).first.wait_for()
    cards = queue()
    assert len(cards) == 1 and cards[0]['id'] == '0IEiO'
    assert cards[0]['fsrs']['reps'] == cards[0]['missCount'] == 1
    assert cards[0]['fsrs']['due'] > cards[0]['fsrs']['last_review']
    page.reload(wait_until='domcontentloaded')
    click('Listeyi gör', 'View list')
    assert queue() == cards
    drawer = page.get_by_role('button', name='Remove from queue' if en else 'Listeden kaldır')
    drawer.scroll_into_view_if_needed()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    page.screenshot(path=out / f'{lang}-puzzle-review.png')
    drawer.click()
    assert queue() == []
    assert not errors, errors
    print(lang, 'offline hints, reveal, reload and removal OK', flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for lang in ('tr', 'en'):
        width, height = (390, 844) if lang == 'tr' else (1440, 900)
        page = browser.new_page(viewport=dict(width=width, height=height))
        try:
            verify(page, lang)
        except Exception:
            page.screenshot(path=out / 'error-puzzle.png')
            print(page.locator('body').inner_text()[-900:])
            raise
        finally:
            page.close()
    browser.close()
