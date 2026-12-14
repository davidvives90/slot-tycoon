import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(500)
        print('hash with modal', await pg.evaluate("location.href.split('#')[1]"))
        await pg.evaluate("onAndroidBack()"); print('hash after back', await pg.evaluate("location.href.split('#')[1]"))
        await pg.evaluate("S.owned[3]={up:{},spent:0,setup:{},wear:{tyre:0,braid:0},custom:null};S.active=3;show('garage')"); await pg.wait_for_timeout(200)
        print('hash', await pg.evaluate("location.href.split('#')[1]"))
        await pg.click('[data-a=paint]'); await pg.wait_for_timeout(200)
        await pg.click('#np'); await pg.locator('#sw1 i').nth(4).click(); await pg.locator('#sw2 i').nth(13).click(); await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/v_custom.png')
        await pg.click('#cuOk'); await pg.wait_for_timeout(200); print('custom', await pg.evaluate("JSON.stringify(S.owned[3].custom)"))
        await pg.evaluate("onAndroidBack()"); print('screen after back', await pg.evaluate("screen"), await pg.evaluate("location.href.split('#')[1]"))
        await pg.evaluate("show('settings')"); await pg.click('[data-v=tv]'); await pg.wait_for_timeout(100)
        await pg.evaluate("SCREENS.practice.tid='cisne';show('practice')"); await pg.click('#go'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='/tmp/v_tv.png')
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
