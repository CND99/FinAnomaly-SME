const A=require('./context.js'),fs=require('fs'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const parse=s=>s.trim().replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.split(','));
const {records:r,currency}=A.normalize(parse(fs.readFileSync('MHRA_April_2024_GBP.csv','utf8')));
assert.equal(r.length,95);assert.equal(currency,'GBP');
const a=A.review(r,5),hits=A.duplicates(r).filter(x=>x.kind);
const summary={rows:r.length,currency,vendors:new Set(r.map(x=>A.norm(x.s))).size,repeatHistory:a.X.filter(x=>x[3]>0).length,gbp:r.reduce((s,v)=>s+Math.round(v.x*100),0)/100,threshold:a.fence,above:r.filter(x=>x.x>a.fence).length,dupes:hits.length,context:a.flags.filter(Boolean).length};
const out=['trial,target_row,change,amount_rank,amount_forest_rank,context_rank,amount_ms,forest_ms,context_ms'];
const sum=[0,0,0],times=[[],[],[]],rank=(s,i)=>s.map((_,j)=>j).sort((x,y)=>s[y]-s[x]||x-y).indexOf(i)+1;
for(let t=0;t<105;t++){
 let i=(t*37+9)%r.length,b=r.map(x=>({...x})),change=t%2?10:.1;
 b[i].x=Math.round(b[i].x*change*100)/100;
 let start=performance.now(),one=rank(b.map(x=>x.x),i),p=performance.now(),two=rank(A.forest(b.map(x=>[Math.log(x.x)]),713+t),i),q=performance.now(),three=rank(A.forest(A.features(b),713+t),i),end=performance.now();
 if(t<5)continue;
 let rs=[one,two,three],dur=[p-start,q-p,end-q];rs.forEach((v,j)=>{if(v<=5)sum[j]++;times[j].push(dur[j])});
 out.push([t-4,b[i].id,change,...rs,...dur.map(v=>v.toFixed(6))].join(','))
}
summary.top5=sum;summary.ms=times.map(a=>{a.sort((x,y)=>x-y);return [a[49],a[94]]});
summary.byFactor=[.1,10].map(f=>[0,1,2].map(j=>out.slice(1).map(s=>s.split(',')).filter(s=>+s[2]===f&&+s[j+3]<=5).length));
console.log(JSON.stringify(summary));fs.writeFileSync('stress.csv',out.join('\n')+'\n');fs.writeFileSync('validation.json',JSON.stringify(summary,null,2))

