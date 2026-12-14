import asyncio, time
from playwright.async_api import async_playwright
BOT = """window.__bot=setInterval(function(){ if(!R||R.phase!=='race') return; var p=R.player; var L=R.track.lanes[p.lane]; var n=L.n; var k=0; for(var j=0;j<45;j++){k=Math.max(k,Math.abs(L.k[(p.idx+j)%n]));} var vt=k>0?Math.sqrt(p.st.grip*1.0/k):9;
 if(R.tank && (p.fuel<1.3 && p.fuel < R.laps-p.lap-0.5 || p.pitting && p.fuel<R.tank-0.1)){ var d=((R.track.pit[0]+8-p.idx+n)%n)*0.01; if(p.idx>=R.track.pit[0]&&p.idx<=R.track.pit[1]) vt=0; else vt=Math.min(vt,Math.max(0.15,p.st.kBrake*0.8*d)); }
 input.thr = p.v>vt?0:(vt>8?1:Math.min(1,vt/p.st.vmax+0.15)); updateTrigger(); },20)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(400)
        await pg.evaluate("document.querySelector('.modal:not(#pauseMenu)').remove();S.money=50000;S.owned[0]={up:{mot:2,mag:2,tyr:2,tra:2,cha:2,gui:2},spent:0,setup:{},wear:{tyre:0,braid:0},custom:null};S.active=0;save();show('champs')")
        await pg.click('#mk'); t0=time.time(); await pg.wait_for_timeout(200); print('custom screen render s', round(time.time()-t0,2))
        await pg.select_option('#cat', 'm:0'); await pg.wait_for_timeout(300)
        chips = pg.locator('#trk .chip:not([disabled])'); print('valid tracks', await chips.count())
        await pg.locator('#trk .chip:not([disabled])').nth(1).click(); await pg.locator('#trk .chip:not([disabled])').nth(2).click()
        await pg.evaluate("CF.laps=8"); await pg.click('[data-k=fuel][data-v=true]'); await pg.click('[data-k=diff][data-v=dificil]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/c_creator.png', full_page=True)
        await pg.click('#mk'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/c_list.png')
        await pg.locator('.card.mine [data-a=go]').click(); await pg.click('#mYes'); await pg.locator('.card.spon button').first.click()
        await pg.click('#qskip'); await pg.wait_for_timeout(300)
        if await pg.locator('.lanepick button').count(): await pg.locator('.lanepick button').first.click()
        await pg.click('#ok'); await pg.evaluate(BOT); await pg.click('#go'); await pg.wait_for_timeout(500); print('after go', await pg.evaluate('screen'), errs); await pg.screenshot(path='/tmp/c_dbg.png')
        stops=0
        for i in range(60):
            await pg.wait_for_timeout(2000)
            st = await pg.evaluate("R&&R.phase==='race'?[R.player.lap,R.player.fuel.toFixed(2),R.player.stops,R.player.pitting]:null")
            if st and st[3] and not stops: stops=1; await pg.screenshot(path='/tmp/c_pit.png')
            if i%10==0: print(st)
            if not st and i>5: break
        await pg.wait_for_selector('#next', timeout=200000); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/c_result.png', full_page=True)
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
