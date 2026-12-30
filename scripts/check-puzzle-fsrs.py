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
    entry = page.get_by_role('textbox', name='SAN')
    entry.fill('c3e4')
    entry.press('Enter')
    click('Hamleleri karşılaştır · Nce4','Compare moves · Nce4')
    dialog = page.get_by_role('dialog', name='Compare moves' if en else 'Hamleleri karşılaştır')
    expect(dialog).to_be_visible()
    expect(dialog.locator('nav [aria-current]')).to_contain_text('Nce4')
    page.keyboard.press('Escape')
    expect(dialog).to_have_count(0)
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

    # Seed only this isolated context with a full local list. Two similar
    # cards have future reviews but only one has been missed repeatedly.
    page.evaluate('''card => {
        const rows = Array.from({length: 500}, (_, i) => ({
            ...card, id: 'history-' + String(i).padStart(3, '0'),
            missCount: i === 14 ? 4 : 1,
            fsrs: { ...card.fsrs, state: 2, due: card.fsrs.last_review +
              (i === 2 || i === 14 ? 30 * 86400000 : 0) }
        }));
        localStorage.setItem('cc_retry_v1.guest.puzzles', JSON.stringify(rows));
    }''', cards[0])
    full = queue()
    page.reload(wait_until='domcontentloaded')
    click('Listeyi gör', 'View list')
    expect(drawer).to_have_count(8)
    click('Sonraki sayfa', 'Next page')
    expect(page.get_by_text('9–16 / 500', exact=True)).to_be_visible()
    search = page.get_by_role('searchbox', name='Search by theme' if en else 'Tema, puan')
    search.fill('history-499')
    expect(drawer).to_have_count(1)
    expect(page.get_by_text('#history-499', exact=True)).to_be_visible()
    search.fill('fork' if en else 'çatal')
    expect(page.get_by_text('1–8 / 500', exact=True)).to_be_visible()
    filters = page.get_by_role('combobox', name='Filter review list' if en else 'Tekrar listesini süz')
    filters.select_option('due')
    expect(page.get_by_text('1–8 / 498', exact=True)).to_be_visible()
    filters.select_option('repeated')
    expect(drawer).to_have_count(1)
    expect(page.get_by_text('#history-014', exact=True)).to_be_visible()
    search.scroll_into_view_if_needed()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    page.screenshot(path=out / f'{lang}-puzzle-filter.png')
    click('Gizle', 'Hide list')
    click('Oyun ortası','Middlegame')
    motif.select_option('middlegame-fork')
    click('Açıklamalı örneği çöz','Try the annotated example')
    click('İpucu','Hint')
    undo = page.get_by_role('button', name='Undo last list change' if en else 'Son liste değişikliğini geri al')
    expect(undo).to_be_visible()
    assert len(queue()) == 500
    assert {q['id'] for q in full} - {q['id'] for q in queue()} == {'history-002'}
    assert queue()[-1]['id'] == '0IEiO'
    undo.click()
    assert queue() == full
    assert not errors, errors
    print(lang, 'offline hints, reload, removal, filters, pagination, capacity and undo OK', flush=True)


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
