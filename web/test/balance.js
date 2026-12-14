const fs=require('fs');const vm=require('vm');
const ctx={Math,Float32Array,Float64Array,console};vm.createContext(ctx);
for(const f of ['src/data.js','src/sim.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
vm.runInContext(`
var TB={};TRACKS.forEach(function(d){TB[d.id]=buildTrack(d);});
var seed=1;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
function avgLap(car,up,c,skill){var tot=0,n=0;c.tracks.forEach(function(tid){[1,2].forEach(function(lane){var t=TB[tid];var r=makeRacer({car:car,up:up,lane:lane,skill:skill});r.profile=aiProfile(t.lanes[lane],r.st,skill);var dt=1/240,time=0,laps=0,last=0,lt=0;while(laps<3&&time<200){stepRacer(r,t,dt,time,rnd);if(r._lapped){laps++;lt=time-last;last=time;}time+=dt;}tot+=lt;n++;});});return tot/n;}
CHAMPS.forEach(function(c){var cars=CARS.filter(function(k){return c.model!=null?k.id===c.model:k.cls===c.cls;});
 var cheap=cars.slice().sort(function(a,b){return a.price-b.price})[0];
 var best=cars.slice().sort(function(a,b){return avgLap(a,rivalUpgrades(a,1),c,0.97)-avgLap(b,rivalUpgrades(b,1),c,0.97)})[0];
 var riv=cars.map(function(k){return avgLap(k,rivalUpgrades(k,c.lvl),c,c.skill)}); var rmin=Math.min.apply(null,riv), ravg=riv.reduce(function(a,b){return a+b})/riv.length;
 console.log(c.id.padEnd(8),'rivals best',rmin.toFixed(2),'avg',ravg.toFixed(2),'| cheap stock',avgLap(cheap,{},c,0.97).toFixed(2),'cheap 50%',avgLap(cheap,rivalUpgrades(cheap,0.5),c,0.97).toFixed(2),'cheap full',avgLap(cheap,rivalUpgrades(cheap,1),c,0.97).toFixed(2),'| best full',best.name,avgLap(best,rivalUpgrades(best,1),c,0.97).toFixed(2));});
`,ctx);
