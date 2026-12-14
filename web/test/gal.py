import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width':1250,'height':1100}, device_scale_factor=1.5)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/game/test/gallery.html'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/gallery.png', full_page=True); print(errs or 'ok'); await b.close()
asyncio.run(main())
