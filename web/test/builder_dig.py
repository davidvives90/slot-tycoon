import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(400)
        await pg.evaluate("var m=document.querySelector('.modal:not(#pauseMenu)');if(m)m.remove();S.owned[0]={up:{},spent:0,setup:{},wear:{tyre:0,braid:0},custom:null};S.active=0;save();show('builder')")
        await pg.click('[data-dg="1"]'); await pg.wait_for_timeout(200)
        P=lambda name: pg.locator('.piece', has_text=name).first.click()
        for nm in ['Cambio de carril','Recta','R2 90°','Recta','R2 90°','Cambio de carril','Recta']: await P(nm)
        await pg.click('[data-dir="-1"]'); await P('R2 90°'); await pg.click('[data-dir="1"]'); await P('Horquilla R1 180°'); await P('Recta'); await P('R2 90°'); await P('Recta')
        await pg.click('#save'); await pg.wait_for_timeout(300); print('save:', await pg.inner_text('#bmsg'), '|', await pg.inner_text('#binfo'), 'tracks', await pg.evaluate('S.userTracks.length'))
        await pg.screenshot(path='/tmp/bd.png')
        if await pg.evaluate('S.userTracks.length'):
            await pg.locator('[data-a=try]').first.click(); await pg.wait_for_timeout(200)
            print('lane chips', await pg.locator('.chips.lanes .chip').count())
            await pg.click('#go'); await pg.wait_for_timeout(1500)
            print('changers', await pg.evaluate('R.track.changers.length'), 'lanebtn', await pg.evaluate("getComputedStyle(document.getElementById('btnLane')).display"))
        await pg.evaluate("R=null;CF=null;show('custom')"); await pg.click('[data-k=digital][data-v=true]'); await pg.wait_for_timeout(300)
        print('digital tracks in creator', await pg.locator('#trk .chip').count())
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
