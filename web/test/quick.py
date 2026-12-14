import asyncio
from playwright.async_api import async_playwright
BOT = """window.__bot=setInterval(function(){ if(!R||R.phase!=='race') return; var p=R.player; var L=R.track.lanes[p.lane]; var k=0; for(var j=0;j<45;j++){k=Math.max(k,Math.abs(L.k[(p.idx+j)%L.n]));} var vt=k>0?Math.sqrt(p.st.grip*0.97/k):9; input.thr = p.v>vt?0:1; updateTrigger(); },25)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e))); pg.on('console', lambda m: errs.append('CON '+m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(700)
        if await pg.locator('#mNo').count(): await pg.click('#mNo')
        await pg.evaluate("S.money=30000;S.owned[0]={up:{mot:2},spent:0,setup:{},wear:{tyre:0.1,braid:0.1},custom:null};S.owned[13]={up:{},spent:0,setup:{},wear:{tyre:0,braid:0},custom:null};S.active=0;save();show('home')")
        await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/q_home.png', full_page=True)
        # concesionario: buscar y favoritos
        await pg.evaluate("dealerTab='ALL';show('dealer')"); await pg.wait_for_timeout(300)
        await pg.fill('#dq', 'porsche'); await pg.wait_for_timeout(300)
        print('porsche count', await pg.locator('#list .card').count())
        await pg.locator('#list [data-fav]').first.click(); await pg.click('[data-sort=pw]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/q_dealer.png', full_page=True)
        await pg.evaluate("dealerTab='FAV';DQ.q='';show('dealer')"); await pg.wait_for_timeout(300); print('favs', await pg.locator('#list .card').count())
        # carrera rápida
        await pg.evaluate("show('quick')"); await pg.wait_for_timeout(300)
        await pg.click('#pt'); await pg.wait_for_timeout(300); await pg.fill('#tq', 'monz'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/q_picker.png')
        await pg.locator('.pi[data-t]').first.click(); await pg.wait_for_timeout(300)
        await pg.evaluate("QR.laps=1;QR.tid='judia'"); await pg.evaluate("show('quick')"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/q_quick.png', full_page=True)
        money0 = await pg.evaluate("S.money"); wear0 = await pg.evaluate("S.owned[0].wear.tyre")
        await pg.evaluate(BOT); await pg.click('#go'); await pg.wait_for_timeout(500)
        print('screen', await pg.evaluate("screen"))
        await pg.click('#skipq') if await pg.locator('#skipq').count() else None
        await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/q_champ.png', full_page=True)
        await pg.click('#qgo'); await pg.wait_for_selector('#ok, #lanes', timeout=200000); await pg.wait_for_timeout(300)
        if await pg.locator('#lanes').count(): await pg.locator('.lanepick button').first.click(); await pg.wait_for_timeout(200)
        await pg.click('#ok'); await pg.wait_for_timeout(200)
        await pg.click('#go'); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/q_lights.png')
        await pg.wait_for_timeout(5000); await pg.screenshot(path='/tmp/q_race.png')
        await pg.wait_for_selector('#next', timeout=300000); await pg.click('#next'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/q_final.png', full_page=True)
        print('money', money0, await pg.evaluate("S.money"), 'wear', wear0, await pg.evaluate("S.owned[0].wear.tyre"), 'results', await pg.evaluate("JSON.stringify(S.results)"), 'ach', await pg.evaluate("Object.keys(S.ach)"))
        # entrenamiento en circuito real con selector
        await pg.evaluate("SCREENS.practice.tid='r_spa';show('practice')"); await pg.wait_for_timeout(300); await pg.click('#go'); await pg.wait_for_timeout(4000)
        await pg.screenshot(path='/tmp/q_spa.png')
        await pg.evaluate("S.cam='tv'"); await pg.click('#btnCam'); await pg.wait_for_timeout(700); await pg.screenshot(path='/tmp/q_spa2.png')
        print(errs[:6] or 'no errors'); await b.close()
asyncio.run(main())
