import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(300)
        await pg.evaluate("""(function(){S.money=99999;S.owned[0]={up:{mot:4,mag:4,tyr:3,tra:4,cha:3,gui:3},spent:0};S.active=0;
          var c=champById('ini');c.laps=3;startChamp(c,[0]);document.getElementById('mYes').click();document.getElementById('go').click();
          setInterval(function(){ if(!R) return; var p=R.player; var L=R.track.lanes[p.lane]; var k=0; for(var j=0;j<45;j++){k=Math.max(k,Math.abs(L.k[(p.idx+j)%L.n]));} var vt=k>0?Math.sqrt(p.st.grip*(0.97+Math.random()*0.08)/k):9; input.thr = p.v>vt?0:1; },30);})()""")
        await pg.wait_for_timeout(4800+13000)
        await pg.screenshot(path='/tmp/u_race1.png')
        await pg.wait_for_timeout(6000)
        await pg.screenshot(path='/tmp/u_race2.png')
        await pg.wait_for_selector('#next', timeout=60000); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/u_result.png')
        print(errs or 'ok'); await b.close()
asyncio.run(main())
