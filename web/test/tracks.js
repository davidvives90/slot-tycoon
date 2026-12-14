const fs=require('fs');const vm=require('vm');
const ctx={Math,Float32Array,Float64Array,console};vm.createContext(ctx);
for(const f of ['src/data.js','src/sim.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const out={};
vm.runInContext(`TRACKS.forEach(function(d){try{var t=buildTrack(d);}catch(e){console.log(d.id,"ERR",e.message);return;}
 // self intersection: min distance between points far apart along track
 var minD=1e9,step=5; for(var i=0;i<t.n;i+=step)for(var j=i+80;j<t.n;j+=step){ if(t.n-(j-i)<80)continue; var d2=Math.hypot(t.cx[i]-t.cx[j],t.cy[i]-t.cy[j]); if(d2<minD)minD=d2;}
 var solved=solveSegs(d.segs); var negs=solved.segs.filter(function(s){return s[0]==='S'&&s[1]<0}).length;
 var rmin=1e9; t.lanes.forEach(function(L){for(var i=0;i<L.n;i++){if(Math.abs(L.k[i])>0) rmin=Math.min(rmin,1/Math.abs(L.k[i]));}});
 console.log(d.id.padEnd(13), 'len', t.len.toFixed(2), 'lanes', t.lanes.map(function(L){return L.len.toFixed(2)}).join('/'),'close',t.closeErr.toFixed(4),'turn',(t.endH*180/Math.PI).toFixed(1),'minSep',minD.toFixed(2),'negStraights',negs,'rmin',rmin.toFixed(2),'vars',JSON.stringify(solved.segs.filter(function(s){return s[0]==='S'}).map(function(s){return +s[1].toFixed(2)})));
 TRK_OUT[d.id]={x:Array.from(t.cx).filter(function(_,i){return i%4==0}),y:Array.from(t.cy).filter(function(_,i){return i%4==0})};
});`, Object.assign(ctx,{TRK_OUT:out}));
fs.writeFileSync('/tmp/tracks.json',JSON.stringify(out));
