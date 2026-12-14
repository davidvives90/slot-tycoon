const fs=require('fs');const vm=require('vm');
const ctx={Math,Float32Array,Float64Array,console};vm.createContext(ctx);
for(const f of ['src/data.js','src/sim.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
vm.runInContext(`
var TB={};TRACKS.forEach(function(d){TB[d.id]=buildTrack(d);});CHAMPS=CHAMPS.filter(function(c){return c.cup!=='real'});
var seed=1;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
function lapTime(car,up,tid,lane,skill,nm){var t=TB[tid];var r=makeRacer({name:'x',car:car,up:up,lane:lane,skill:skill,noMag:nm});r.profile=aiProfile(t.lanes[lane],r.st,skill);
 var dt=1/240,time=0,laps=0,lapT=[],last=0,offs=0;while(laps<3&&time<200){var ev=stepRacer(r,t,dt,time,rnd);if(ev==='off')offs++;if(r._lapped){laps++;lapT.push(time-last);last=time;}time+=dt;}
 return {t:lapT[2]||999,offs:offs};}
CHAMPS.forEach(function(c){var cars=CARS.filter(function(k){return c.model!=null?k.id===c.model:k.cls===c.cls;});
 var mn=1e9,mx=0,mnI='',mxI='',offs=0;
 cars.forEach(function(car){[0,1].forEach(function(full){var up=rivalUpgrades(car,full);c.tracks.forEach(function(tid){[0,TB[tid].nMain-1].forEach(function(l){var r=lapTime(car,up,tid,l,full?0.99:0.9,c.noMag);offs+=r.offs;if(r.t<mn){mn=r.t;mnI=car.name+'/'+tid+'/'+l+'/'+full}if(r.t>mx){mx=r.t;mxI=car.name+'/'+tid+'/'+l+'/'+full}});});});});
 console.log(c.id.padEnd(8),'min',mn.toFixed(2),mnI.padEnd(48),'max',mx.toFixed(2),mxI,'offs',offs);});
`,ctx);
