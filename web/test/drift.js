const fs=require('fs');const vm=require('vm');
const ctx={Math,Float32Array,Float64Array,console};vm.createContext(ctx);
for(const f of ['src/data.js','src/sim.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
vm.runInContext(`var t=buildTrack(TRACKS[0]);
[false,true].forEach(function(nm){ console.log(nm?'SIN IMÁN':'CON IMÁN');
[1.05,1.1,1.15,1.2,1.3,1.6].forEach(function(f){var r=makeRacer({car:CARS[0],up:{},lane:1,skill:f,noMag:nm});r.profile=aiProfile(t.lanes[1],r.st,f);
 var dt=1/240,time=0,first=-1,off=-1,maxS=0,curveEnd=-1,trace=[];while(time<20&&off<0){var wasK=Math.abs(t.lanes[1].k[r.idx])>0;var ev=stepRacer(r,t,dt,time,function(){return 1});var isK=Math.abs(t.lanes[1].k[r.idx])>0;
 if(Math.abs(r.slide)>0.02&&first<0)first=time;maxS=Math.max(maxS,Math.abs(r.slide));if(ev==='off')off=time;
 if(first>0&&wasK&&!isK&&curveEnd<0){curveEnd=time;} if(curveEnd>0&&trace.length<9&&Math.round((time-curveEnd)*240)%30==0)trace.push((r.slide*57.3).toFixed(0));time+=dt;}
 console.log('  exceso',((f*f-1)*100).toFixed(0)+'%','máx',(maxS*57.3).toFixed(0)+'°', off>0?'SALE tras '+(off-first).toFixed(2)+'s de derrape':'aguanta', curveEnd>0?'| recta (cada 0.125s): '+trace.join(' '):'');});
 var tm=0;var r2=makeRacer({car:CARS[0],up:{},lane:1,skill:0.97,noMag:nm});r2.profile=aiProfile(t.lanes[1],r2.st,0.97);var tt=0,last=0,laps=0,lt=0;while(laps<3){stepRacer(r2,t,1/240,tt,function(){return 1});tt+=1/240;if(r2._lapped){laps++;lt=tt-last;last=tt;}}console.log('  vuelta óvalo Mini',lt.toFixed(2));
});`,ctx);
