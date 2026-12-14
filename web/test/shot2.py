import asyncio, json
from playwright.async_api import async_playwright
TRACK = __import__('sys').argv[1] if len(__import__('sys').argv)>1 else 'ini'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(300)
        champ, race, car, gripf = json.loads(__import__('sys').argv[2]) if len(__import__('sys').argv)>2 else ('ini',0,0,1.15)
        await pg.evaluate(f"""(function(){{var m=document.querySelector('.modal:not(#pauseMenu)');if(m)m.remove();S.cam='follow';S.money=99999;S.owned[{car}]={{up:{{mot:0,mag:0,tyr:0,tra:0,cha:0,gui:0}},spent:0,setup:{{}},wear:{{tyre:0,braid:0}},custom:null}};S.active={car};
          var c=champById('{champ}');var riv=RIVALS.slice(0,3).map(function(rv){{var car=CARS[{car}];return {{name:rv.name,trait:rv.trait,car:car.id,up:rivalUpgrades(car,0.5),skill:0.95}};}});
          S.current={{champ:c.id,car:{car},race:{race},rivals:riv,pts:[0,0,0,0],log:[],sponsor:null,quali:{{lanes:[0,1,2,3],order:[0,1,2,3],times:[1,2,3,4],picking:false}}}};startSession('race');}})()""")
        await pg.wait_for_timeout(1200); await pg.screenshot(path='/tmp/t_lights.png')
        await pg.wait_for_timeout(3600)
        await pg.evaluate("""setInterval(function(){ if(!R) return; var p=R.player; var L=R.track.lanes[p.lane]; var k=0; for(var j=0;j<30;j++){k=Math.max(k,Math.abs(L.k[(p.idx+j)%%L.n]));} var vt=k>0?Math.sqrt(p.st.grip*%s/k):9; input.thr = p.v>vt?0:1; updateTrigger(); },30)""" % gripf)
        for i in range(6):
            await pg.wait_for_timeout(1300); await pg.screenshot(path=f'/tmp/t_race{i}.png')
        print(await pg.evaluate("R.racers.map(r=>[r.name,r.lap,r.offs,r.bestLap&&r.bestLap.toFixed(2)])"))
        print(errs or 'ok'); await b.close()
asyncio.run(main())
