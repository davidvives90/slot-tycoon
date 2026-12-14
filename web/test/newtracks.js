const fs=require('fs');const vm=require('vm');
const ctx={Math,Float32Array,Float64Array,console};vm.createContext(ctx);
for(const f of ['src/data.js','src/sim.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
vm.runInContext(`var ids=process_ids;
function lt(car,up,t,lane,sk,nm){return simLapTime(car,up,t,lane,sk,3,function(){return 0.5},null,nm);}
ids.forEach(function(id){var t=buildTrack(TRACKS.filter(function(x){return x.id===id})[0]);var row=id.padEnd(12);
 CLASS_ORDER.forEach(function(c){var cars=CARS.filter(function(k){return k.cls===c});var pw=function(k){return k.cv/k.kg};var f=cars.slice().sort(function(a,b){return pw(b)-pw(a)})[0],s=cars.slice().sort(function(a,b){return pw(a)-pw(b)})[0];
 row+=' '+c+' '+lt(f,rivalUpgrades(f,1),t,0,0.99,false).toFixed(1)+'-'+lt(s,{},t,3,0.9,true).toFixed(1);});console.log(row);});`,Object.assign(ctx,{process_ids:process.argv.slice(2)}));
