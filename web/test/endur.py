import asyncio
from playwright.async_api import async_playwright
BOT = """window.__bot=setInterval(function(){ if(!R||R.phase!=='race') return; var p=R.player; var L=R.track.lanes[p.lane]; var k=0; for(var j=0;j<45;j++){k=Math.max(k,Math.abs(L.k[(p.idx+j)%L.n]));} var vt=k>0?Math.sqrt(p.st.grip*0.97/k):9; input.thr = p.v>vt?0:1; updateTrigger(); },25)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e))); pg.on('console', lambda m: errs.append('CON '+m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(700)
        await pg.click('#mNo') if await pg.locator('#mNo').count() else None
        ids = await pg.evaluate("CARS.filter(function(c){return c.cls==='GT'}).slice(0,2).map(function(c){return c.id})")
        await pg.evaluate(f"S.money=90000;[{ids[0]},{ids[1]}].forEach(function(i){{S.owned[i]={{up:{{}},spent:0,setup:{{}},wear:{{tyre:0,braid:0}},custom:null}}}});S.active={ids[0]};S.team.driver=DRIVER_POOL[2];S.team.mech=1;S.team.eng=1;var c=champById('dig_end');c.timed=30;c.weather='rain';c.light='night';startChamp(c,[{ids[0]}]);")
        await pg.click('#mYes'); await pg.wait_for_timeout(400)
        if await pg.locator('.card.spon button').count(): await pg.locator('.card.spon button').first.click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/e_champ.png', full_page=True)
        print('mate', await pg.evaluate("S.current.rivals.filter(function(r){return r.mate}).length"), await pg.evaluate("JSON.stringify(S.current.cond)"))
        await pg.evaluate(BOT)
        await pg.click('#qgo'); await pg.wait_for_selector('#ok', timeout=120000); await pg.click('#ok'); await pg.wait_for_timeout(200)
        await pg.click('#go'); await pg.wait_for_timeout(12000); await pg.screenshot(path='/tmp/e_race.png')
        await pg.evaluate("knockOff(R.racers[3],R.track);knockOff(R.racers[4],R.track)")
        await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/e_sc.png')
        for k in range(8):
            await pg.wait_for_timeout(8000)
            st = await pg.evaluate("R? JSON.stringify({t:R.t.toFixed(1),ph:R.phase,timed:R.timed,flag:R.flagOut,sc:R.sc,y:R.yellow,r:R.racers.map(function(r){return [r.lap,!!r.finished,!!r.off,r.v.toFixed(2)]})}) : screen")
            print(st)
            if not st.startswith('{'): break
        await pg.wait_for_selector('#next', timeout=150000); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/e_result.png', full_page=True)
        print('money', await pg.evaluate("S.money"))
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
