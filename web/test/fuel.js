const fs=require('fs');const vm=require('vm');
const ctx={Math,Float32Array,Float64Array,console};vm.createContext(ctx);
for(const f of ['src/data.js','src/sim.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
vm.runInContext(`var c=CHAMPS.filter(function(x){return x.id==='gtwc'})[0];
c.tracks.forEach(function(tid){var t=buildTrack(TRACKS.filter(function(x){return x.id===tid})[0]);
 var car=CARS[45];var r=makeRacer({car:car,up:rivalUpgrades(car,0.85),lane:1,skill:0.97,tank:c.tank,raceLaps:c.laps});r.profile=aiProfile(t.lanes[1],r.st,0.97);
 var dt=1/240,time=0,pitT=0,minF=99;while(r.lap<c.laps&&time<400){stepRacer(r,t,dt,time,function(){return 0.5});if(r.pitting)pitT+=dt;minF=Math.min(minF,r.fuel);if(r._lapped)r.lap++;time+=dt;}
 console.log(tid.padEnd(13),'tiempo',time.toFixed(1),'paradas',r.stops,'tiempo parado',pitT.toFixed(1),'combustible mínimo',minF.toFixed(2),'restante',r.fuel.toFixed(2));});`,ctx);
