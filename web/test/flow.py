import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=1, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(300)
        await pg.evaluate("""S.money=5000;S.owned[0]={up:{mot:3,mag:3,tyr:2,tra:3,cha:2,gui:2},spent:0};S.active=0;CHAMPS[0].laps=2;save();
          setInterval(function(){ if(!R) return; var p=R.player; var L=R.track.lanes[p.lane]; var k=0; for(var j=0;j<45;j++){k=Math.max(k,Math.abs(L.k[(p.idx+j)%L.n]));} var vt=k>0?Math.sqrt(p.st.grip*0.97/k):9; input.thr = p.v>vt?0:1; },30)""")
        await pg.click('.tile:has-text("Campeonatos")'); await pg.locator('.card.champ').first.locator('button').click(); await pg.click('#mYes')
        for race in range(4):
            await pg.click('#go')
            await pg.wait_for_selector('#next', timeout=90000)
            print('race',race, await pg.evaluate("document.querySelector('.place').textContent"), await pg.evaluate("document.querySelector('.card.prize b').textContent"))
            await pg.click('#next')
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/f_final.png')
        print(await pg.evaluate("[S.money,JSON.stringify(S.results),S.current]"))
        await pg.click('.btn.big'); await pg.click('.tile:has-text("Campeonatos")'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/f_champs.png')
        # recarga: persistencia
        await pg.reload(); await pg.wait_for_timeout(300)
        print('after reload', await pg.evaluate("[S.money,JSON.stringify(S.results)]"))
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
