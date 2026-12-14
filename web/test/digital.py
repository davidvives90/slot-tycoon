import asyncio, sys
from playwright.async_api import async_playwright
TID = sys.argv[1] if len(sys.argv)>1 else 'd_sierra'
BOT = """window.__bot=setInterval(function(){ if(!R||R.phase!=='race') return; var p=R.player; var L=R.track.lanes[p.lane]; var n=L.n,mn=9; var prof=aiProfile(L,p.st,1); for(var j=0;j<Math.round((0.12+p.v*0.25)/0.01);j+=3){mn=Math.min(mn,prof[(p.idx+j)%n]);}
 R.racers.forEach(function(o){ if(o===p||o.off) return; var d=(o.idx-p.idx+n)%n; if(d<60 && Math.abs(latOf(o)-latOf(p))<0.075) { mn=Math.min(mn,o.v); if(Math.random()<0.05) p.wantChange=true; } });
 input.thr = p.v>mn*1.0?0:1; updateTrigger(); },30)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(400)
        await pg.evaluate(f"""(function(){{var m=document.querySelector('.modal:not(#pauseMenu)');if(m)m.remove();S.cam='follow';S.owned[7]={{up:{{mot:3,mag:3,tyr:3,tra:3,cha:3,gui:3}},spent:0,setup:{{}},wear:{{tyre:0,braid:0}},custom:null}};S.active=7;
          var c=champById('dig_cla');c.laps=4;c.tracks=['{TID}'];var pool=CARS.filter(function(k){{return k.cls==='CLA'}});
          var riv=RIVALS.slice(0,7).map(function(rv,i){{var car=pool[i%pool.length];return {{name:rv.name,trait:rv.trait,car:car.id,up:rivalUpgrades(car,0.4),skill:0.92+i*0.006}};}});
          S.current={{champ:'dig_cla',car:7,race:0,rivals:riv,pts:[0,0,0,0,0,0,0,0],log:[],sponsor:null,quali:null}};save();finishQuali(9.5);}})()""")
        await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/dg_quali.png')
        await pg.click('#ok'); await pg.wait_for_timeout(200); await pg.evaluate(BOT); await pg.click('#go')
        await pg.evaluate("window.__chg=0;window.__crash=0;setInterval(function(){if(!R)return;R.racers.forEach(function(r){if(r.changing&&!r.__c){window.__chg++;r.__c=1} if(!r.changing)r.__c=0;})},50)")
        await pg.wait_for_timeout(3000); await pg.screenshot(path='/tmp/dg_grid.png')
        for k in range(4):
            await pg.wait_for_timeout(3500); await pg.screenshot(path=f'/tmp/dg_{k}.png')
        print('changes', await pg.evaluate('window.__chg'), 'offs', await pg.evaluate("R?R.racers.map(function(r){return r.offs}).join(','):''"))
        await pg.wait_for_selector('#next', timeout=200000); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/dg_res.png', full_page=True)
        print(await pg.evaluate("Array.from(document.querySelectorAll('.tbl.res tr')).slice(1).map(function(t){return t.innerText.replace(/\\s+/g,' ').slice(0,70)}).join('\\n')"))
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
