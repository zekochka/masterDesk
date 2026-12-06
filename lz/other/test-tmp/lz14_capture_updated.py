from pathlib import Path
from playwright.sync_api import sync_playwright

shots = Path(__file__).resolve().parents[1] / 'docs' / 'lz14' / 'screenshots'
shots.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 1800})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:8501', wait_until='networkidle', timeout=60000)
    dismiss = page.get_by_text("Don't show again", exact=True)
    if dismiss.is_visible():
        dismiss.click()

    for heading in ('1. Вехалар және тапсырмалар', '2. Бюджет: жоспар / нақты', '3. Негізгі тәуекелдер', '4. Тәуелділіктер'):
        page.get_by_text(heading, exact=True).wait_for()
    page.wait_for_timeout(2500)
    page.screenshot(path=str(shots / '01_basshylyq.png'))
    print('Leadership: 4 panels PASS')

    page.get_by_text('Команда', exact=True).first.click()
    for heading in ('5. Ағын метрикалары', '6. DORA метрикалары', 'CFD · ЛЗ 9, 19.10–01.11.2026'):
        page.get_by_text(heading, exact=True).wait_for(timeout=30000)
    for value in ('6 тапсырма/спринт', '2.17 күн', '1.86 тапсырма', '3 рет/апта', '14.73 сағат', '16.7 %', '60 минут'):
        assert page.get_by_text(value, exact=True).count() > 0, value
    page.wait_for_timeout(3500)
    assert page.locator('[data-testid="stVegaLiteChart"]').count() >= 5
    page.screenshot(path=str(shots / '02_komanda_flow.png'))
    print('Flow and CFD: PASS')

    page.get_by_text('6. DORA метрикалары', exact=True).evaluate("el => el.scrollIntoView({block: 'start'})")
    page.wait_for_timeout(2000)
    page.screenshot(path=str(shots / '03_komanda_dora.png'), clip={'x': 320, 'y': 630, 'width': 1080, 'height': 1050})
    print('DORA: PASS')

    page.get_by_text('WSJF', exact=True).first.click()
    page.set_viewport_size({'width': 1440, 'height': 1400})
    page.get_by_text('Портфель: WSJF', exact=True).wait_for()
    page.wait_for_timeout(3000)
    page.screenshot(path=str(shots / '04_wsjf.png'))
    print('WSJF: PASS; browser errors:', errors)
    assert not page.locator('[data-testid="stException"]').count()
    assert not errors
    browser.close()
