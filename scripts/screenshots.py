"""Run against the real running application: pip install playwright; python -m playwright install chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
out = Path(__file__).resolve().parents[1] / 'screenshots'
out.mkdir(exist_ok=True)
base = 'http://localhost:5000'
with sync_playwright() as p:
    import os
    browser = p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    response = page.request.get(base + '/api/recipes')
    assert response.ok, 'Start and seed the backend first'
    recipes = response.json()
    assert recipes, 'Seed the database first'
    for theme in ('light', 'dark'):
        for name in ('index', 'recipes', 'details', 'planner', 'manage', 'community', 'discover'):
            page.goto(base + '/' + name + '.html' + ('?id=' + recipes[0]['_id'] if name == 'details' else ''))
            page.evaluate('(theme) => { if ((document.body.classList.contains("dark")) !== (theme === "dark")) document.querySelector("#theme-toggle").click() }', theme)
            page.wait_for_load_state('networkidle')
            page.evaluate('Promise.all(Array.from(document.images, i => i.decode()))')
            page.evaluate('document.fonts.ready')
            page.screenshot(path=str(out / f'{name}-{theme}.jpg'), quality=88, full_page=True)
    browser.close()
