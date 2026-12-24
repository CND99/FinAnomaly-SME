const {bench}=require('./engine.js'),fs=require('fs');
let all=[0,.05,.15].map(bench);
fs.writeFileSync('trials.csv',['share,seed,method,threshold,tp,fp,tn,fn,fpr,recall,precision,f1,ms,chi_square,near_total,near_caught',...all.flatMap(b=>b.rows.map(r=>[b.fraction,...r].join(',')))].join('\n'));
for(let {stats,delta,width} of all)console.log(stats.map(x=>[x.name,x.counts,x.fpr.toFixed(5),x.rec.toFixed(5),x.ms.toFixed(3)]),delta,width);
fs.writeFileSync('summary.json',JSON.stringify(all.map(({rows,...b})=>b),null,2))
