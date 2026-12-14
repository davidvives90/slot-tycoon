import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(300)
        old = '{"money":3000,"owned":{"0":{"up":{"mot":1,"mag":0,"tyr":0,"tra":0,"cha":0,"gui":0},"spent":100}},"active":0,"results":{},"current":{"champ":"ini","car":0,"race":1,"rivals":[{"name":"Marta Ferrer","car":2,"up":{},"skill":0.9},{"name":"Zzz","car":3,"up":{},"skill":0.9},{"name":"Ana Lozano","car":4,"up":{},"skill":0.9}],"pts":[10,7,5,3],"log":[1]},"records":{},"sound":true,"races":1,"earned":450}'
        await pg.evaluate("localStorage.setItem('slot_tycoon_v1', %r)" % old); await pg.reload(); await pg.wait_for_timeout(400)
        print('screen', await pg.evaluate('screen')); await pg.click('#qskip'); await pg.wait_for_timeout(300)
        if await pg.locator('.lanepick button').count(): await pg.locator('.lanepick button').first.click()
        await pg.click('#ok'); await pg.click('#go'); await pg.wait_for_timeout(1500)
        print('race running', await pg.evaluate('!!R && R.mode')); print(errs or 'no errors'); await b.close()
asyncio.run(main())
