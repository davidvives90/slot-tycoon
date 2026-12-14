import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(400)
        await pg.evaluate("var m=document.querySelector('.modal:not(#pauseMenu)');if(m)m.remove();S.owned[0]={up:{mot:2,mag:2,tyr:2,tra:2,cha:2,gui:2},spent:0,setup:{},wear:{tyre:0,braid:0},custom:null};S.active=0;save();show('home')")
        await pg.click('.tile.wide'); await pg.wait_for_timeout(200)
        P=lambda name: pg.locator('.piece', has_text=name).first.click()
        for nm in ['Embudo','Recta','R2 90°','Recta','R2 90°','Chicane deslizante','Recta']: await P(nm)
        await pg.click('[data-dir="-1"]'); await P('R2 90°'); await pg.click('[data-dir="1"]'); await P('Horquilla R1 180°'); await P('Recta')
        await pg.click('[data-mod=slip]'); await P('R2 90°'); await pg.click('[data-mod=slip]'); await P('Salto'); await P('Recta')

        await pg.wait_for_timeout(200); print('info', await pg.inner_text('#binfo'))
        await pg.screenshot(path='/tmp/b_open.png')
        await pg.click('#close'); await pg.wait_for_timeout(200); print('close:', await pg.inner_text('#bmsg'), '|', await pg.inner_text('#binfo'))
        await pg.screenshot(path='/tmp/b_closed.png')
        await pg.click('#save'); await pg.wait_for_timeout(300); print('save:', await pg.inner_text('#bmsg'), 'tracks', await pg.evaluate('S.userTracks.length'))
        await pg.screenshot(path='/tmp/b_saved.png', full_page=True)
        if await pg.evaluate('S.userTracks.length'):
            await pg.locator('[data-a=try]').first.click(); await pg.click('#go'); await pg.wait_for_timeout(4000)
            await pg.screenshot(path='/tmp/b_try.png')
            print('lane lens', await pg.evaluate("R.track.lanes.map(function(L){return L.len.toFixed(2)})"))
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
