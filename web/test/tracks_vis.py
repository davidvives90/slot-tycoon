import asyncio, sys
from playwright.async_api import async_playwright
BOT = """window.__bot=setInterval(function(){ if(!R||R.phase!=='race') return; var p=R.player; var L=R.track.lanes[p.lane]; var n=L.n,mn=9; for(var j=0;j<Math.round((0.12+p.v*0.25)/0.01);j+=2){mn=Math.min(mn,R.prof[(p.idx+j)%n]);} input.thr = p.v>mn*1.02?0:1; updateTrigger(); },20)"""
async def main():
    ids = sys.argv[1].split(',')
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(400); await pg.evaluate("window.CAMMODE='"+(sys.argv[2] if len(sys.argv)>2 else 'follow')+"'")
        await pg.evaluate("var m=document.querySelector('.modal:not(#pauseMenu)');if(m)m.remove();S.money=99999;S.owned[7]={up:{mot:3,mag:3,tyr:3,tra:3,cha:3,gui:3},spent:0,setup:{},wear:{tyre:0,braid:0},custom:null};S.active=7;S.cam=(window.CAMMODE||'follow');save();"+BOT)
        for tid in ids:
            await pg.evaluate(f"R=null;SCREENS.practice.tid='{tid}';SCREENS.practice.lane=2;show('practice')"); await pg.wait_for_timeout(200)
            await pg.click('#go')
            for k in range(3):
                await pg.wait_for_timeout(2600); await pg.screenshot(path=f'/tmp/tv_{tid}_{k}.png')
            print(tid, await pg.evaluate("[R.player.lap, R.player.offs, R.player.bestLap&&R.player.bestLap.toFixed(2)]"))
            await pg.evaluate("pauseRace()"); await pg.click('#btnQuit'); await pg.wait_for_timeout(200)
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
