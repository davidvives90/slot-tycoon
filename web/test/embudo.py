import asyncio
from playwright.async_api import async_playwright
BOT = """window.__bot=setInterval(function(){ if(!R||R.phase!=='race') return; var p=R.player; var L=R.track.lanes[p.lane]; var n=L.n,mn=9; for(var j=0;j<Math.round((0.12+p.v*0.25)/0.01);j+=2){mn=Math.min(mn,R.prof[(p.idx+j)%n]);} if(p.warnMerge) mn=0; input.thr = p.v>mn*1.0?0:1; updateTrigger(); },20)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':412,'height':880}, device_scale_factor=2, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('file:///home/claude/game/dist/index.html'); await pg.wait_for_timeout(400)
        await pg.evaluate("""(function(){var m=document.querySelector('.modal:not(#pauseMenu)');if(m)m.remove();S.cam='follow';S.owned[7]={up:{mot:3,mag:3,tyr:3,tra:3,cha:3,gui:3},spent:0,setup:{},wear:{tyre:0,braid:0},custom:null};S.active=7;
          var c=champById('clapro');c.laps=4;var riv=RIVALS.slice(0,3).map(function(rv){var car=CARS[7];return {name:rv.name,trait:rv.trait,car:7,up:rivalUpgrades(car,0.6),skill:0.95};});
          S.current={champ:'clapro',car:7,race:4,rivals:riv,pts:[0,0,0,0],log:[],sponsor:null,quali:{lanes:[0,1,2,3],order:[0,1,2,3],times:[1,2,3,4],picking:false}};startSession('race');})();"""+BOT)
        log=[]
        await pg.evaluate("window.__ev=[];setInterval(function(){if(!R)return;R.racers.forEach(function(r){if(r.holdAt!=null)window.__ev.push('hold '+r.name)});},100)")
        shot=0
        for i in range(70):
            await pg.wait_for_timeout(1000)
            st = await pg.evaluate("R&&R.phase==='race'?R.racers.map(function(r){return [r.name.split(' ')[0],r.lap,r.offs,r.idx,r.holdAt!=null]}):null")
            if not st: break
            if shot<3 and any(x[4] for x in st): await pg.screenshot(path=f'/tmp/emb_{shot}.png'); shot+=1
        ev = await pg.evaluate("window.__ev.length")
        await pg.wait_for_selector('#next', timeout=90000); await pg.wait_for_timeout(300)
        res = await pg.evaluate("Array.from(document.querySelectorAll('.tbl.res tr')).slice(1).map(function(t){return t.innerText.replace(/\\s+/g,' ')})")
        print('hold samples',ev); print('\n'.join(res)); print(errs or 'no errors'); await b.close()
asyncio.run(main())
