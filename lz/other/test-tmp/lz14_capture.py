from pathlib import Path
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1]
shots = base / 'docs' / 'lz14' / 'screenshots'
shots.mkdir(parents=True, exist_ok=True)

views = [
    ('Басшылық', '01_basshylyq.png', 1800, [
        '1. Вехалар және тапсырмалар', '2. Бюджет: жоспар / нақты',
        '3. Негізгі тәуекелдер', '4. Тәуелділіктер',
    ]),
    ('Команда', '02_komanda.png', 800, [
        '5. Ағын метрикалары', '6. DORA метрикалары',
    ]),
    ('WSJF', '03_wsjf.png', 1400, ['Портфель: WSJF']),
]

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    browser_errors = []
    page.on('pageerror', lambda error: browser_errors.append(str(error)))
    page.goto('http://127.0.0.1:8501', wait_until='networkidle', timeout=60000)
    dismiss = page.get_by_text("Don't show again", exact=True)
    if dismiss.is_visible():
        dismiss.click()
    for label, filename, height, headings in views:
        page.set_viewport_size({'width': 1440, 'height': height})
        page.get_by_text(label, exact=True).first.click()
        for heading in headings:
            page.get_by_text(heading, exact=True).wait_for(timeout=30000)
        if label == 'Басшылық':
            for value in ('27.5%', '825 000 ₸', '286 400 ₸'):
                page.get_by_text(value, exact=True).first.wait_for(timeout=30000)
        elif label == 'Команда':
            page.get_by_text('0 issue/апта', exact=True).wait_for(timeout=30000)
            assert page.get_by_text('Дерек жоқ', exact=True).count() >= 6
        page.wait_for_timeout(3500)
        if label == 'WSJF':
            assert page.locator('[data-testid="stVegaLiteChart"]').count() == 1
        errors = page.locator('[data-testid="stException"]').all_text_contents()
        assert not errors, f'{label}: {errors}'
        page.screenshot(path=str(shots / filename), full_page=True)
        print(f'{label}: PASS; {len(headings)} panels; {filename}')
    print('Browser page errors:', browser_errors)
    browser.close()
