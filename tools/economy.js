var fs=require('fs');eval(fs.readFileSync('src/data.js','utf8'));
function fullUpg(cls,pot){var s=0;UPGRADES.forEach(function(u){for(var l=0;l<UPG_MAX;l++)s+=CLASSES[cls].upg*u.w*Math.pow(l+1,1.55)});return s;}
var byCls={};CLASS_ORDER.forEach(function(c){var l=CARS.filter(function(k){return k.cls===c}).map(function(k){return k.price});l.sort(function(a,b){return a-b});byCls[c]=[l[0],l[l.length>>1],l[l.length-1],Math.round(fullUpg(c))];});
console.log('clase  barato  mediano  caro  mejoras-max');CLASS_ORDER.forEach(function(c){console.log(c.padEnd(5),byCls[c].join('  '))});
console.log('\nid       cls req       fee   1ºcarr  races  campeón  totalGanador  medio(4º/8: aprox)  ratio total/mediano');
CHAMPS.forEach(function(c){var cls=c.cls||CARS[c.model].cls;var n=c.tracks.length;var tot=c.prize*n+c.bonus-c.fee;var mid=(c.digital?c.prize*0.28*n:c.prize*0.35*n)-c.fee;console.log((c.id).padEnd(8),cls.padEnd(4),(c.req||'-').padEnd(8),String(c.fee).padStart(6),String(c.prize).padStart(7),String(n).padStart(3),String(c.bonus).padStart(8),String(tot).padStart(9),String(Math.round(mid)).padStart(9),(tot/byCls[cls][1]).toFixed(2))});
