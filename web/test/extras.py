import asyncio
from playwright.async_api import async_playwright
BOT = """window.__bot=setInterval(function(){ if(!R||R.phase!=='race') return; var p=R.player; var L=R.track.lanes[p.lane]; var k=0; for(var j=0;j<45;j++){k=Math.max(k,Math.abs(L.k[(p.idx+j)%L.n]));} var vt=k>0?Math.sqrt(p.st.grip*0.97/k):9; input.thr = p.v>vt?0:1; updateTrigger(); },25)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(700)
        await pg.click('#mNo') if await pg.locator('#mNo').count() else None
        await pg.evaluate("S.money=90000;S.owned[0]={up:{mot:3},spent:0,setup:{},wear:{tyre:0,braid:0},custom:null};S.owned[12]={up:{},spent:0,setup:{},wear:{tyre:0,braid:0},custom:null};S.active=0;S.results.f1=1;save();show('home')")
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/x_home.png', full_page=True)
        for sc in ['team','ach','gallery','daily']:
            await pg.evaluate(f"show('{sc}')"); await pg.wait_for_timeout(400); await pg.screenshot(path=f'/tmp/x_{sc}.png', full_page=True)
        await pg.evaluate("dealerTab='USED';show('dealer')"); await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/x_market.png', full_page=True)
        await pg.evaluate("show('team')"); await pg.locator('#drv button').first.click(); await pg.wait_for_timeout(200)
        print('driver', await pg.evaluate("S.team.driver&&S.team.driver.name"), 'ach', await pg.evaluate("Object.keys(S.ach)"))
        await pg.evaluate("show('settings')"); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/x_settings.png', full_page=True)
        # reto diario
        await pg.evaluate(BOT)
        await pg.evaluate("show('daily')"); await pg.click('#go'); await pg.wait_for_timeout(7000)
        await pg.screenshot(path='/tmp/x_daily_race.png')
        await pg.wait_for_selector('#mOk', timeout=120000); print('daily', await pg.evaluate("JSON.stringify(S.daily)"), await pg.evaluate("JSON.stringify(dailyChallenge().target)"))
        await pg.click('#mOk')
        # práctica de noche y lluvia con línea ideal
        await pg.evaluate("S.assist=2;SCREENS.practice.tid='montecarlo';SCREENS.practice.lane=0;SCREENS.practice.rain=true;SCREENS.practice.night=true;show('practice')")
        await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/x_practice.png', full_page=True)
        await pg.click('#go'); await pg.wait_for_timeout(26000); await pg.screenshot(path='/tmp/x_night.png'); print('laps', await pg.evaluate('R.player.lap'))
        await pg.evaluate("pauseRace()"); await pg.click('#btnPhoto2'); await pg.wait_for_timeout(300)
        print('photos', await pg.evaluate("loadPhotos().length"))
        await pg.click('#btnQuit'); await pg.wait_for_timeout(300)
        # fantasma compartible
        await pg.evaluate("if(!S.ghosts['montecarlo_0'])S.ghosts['montecarlo_0']={t:9.123,car:0,s:[0.01,0.05,0.12,0.2]}")
        code = await pg.evaluate("ghostCode('montecarlo',0,false)")
        print('ghost code len', len(code or ''))
        await pg.evaluate("delete S.ghosts['montecarlo_0']")
        print('import', await pg.evaluate(f"!!importGhost({code!r})"), await pg.evaluate("!!S.ghosts['montecarlo_0'].imported"))
        # barro
        await pg.evaluate("S.assist=0;SCREENS.practice.tid='dakar';SCREENS.practice.lane=0;SCREENS.practice.rain=false;SCREENS.practice.night=false;show('practice')")
        await pg.click('#go'); await pg.wait_for_timeout(9000); await pg.screenshot(path='/tmp/x_mud.png')
        await pg.evaluate("pauseRace()"); await pg.click('#btnQuit'); await pg.wait_for_timeout(300)
        # podio
        await pg.evaluate("""(function(){var c=CHAMPS[0];S.current={cond:[],champ:c.id,car:0,race:c.tracks.length,rivals:[{name:'Ana Lozano',car:1,up:{},skill:.9,trait:0},{name:'Iker',car:2,up:{},skill:.9,trait:0},{name:'Dani',car:3,up:{},skill:.9,trait:0}],pts:[5,3,1,9],log:[1,1,1],offers:[],quali:null};save();show('final');})()""")
        await pg.wait_for_timeout(2500); await pg.screenshot(path='/tmp/x_podium.png', full_page=True)
        await pg.evaluate("show('gallery')"); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/x_gallery.png', full_page=True)
        print('season btn', await pg.evaluate("canNewSeason()"))
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
