const fs=require('fs'),{bench,score,generate}=require('./engine.js');
const original=fs.readFileSync('trials.csv','utf8').trim().split('\n').slice(1);
let out=['share,seed,method,top50_hits,positive_count,average_precision'];
for(let f of [0,.05,.15]){
 let {rows}=bench(f);
 let table=original.filter(l=>+l.split(',')[0]===f);
 if(table.length!==300)throw Error('Missing rows');
 rows.forEach((r,i)=>r.forEach((x,j)=>{if(j!==11&&String(x)!==table[i].split(',')[j+1])throw Error('Mismatch')}));
 let hits=[[],[],[]],aps=[[],[],[]];
 for(let s=30001;s<=30100;s++){
 let {a,labels}=generate(s),z=s+650003;
 function rand(){z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296}
 a=a.map((x,i)=>{let r=rand(),v=Math.round((15000+45000*rand())*100)/100;return !labels[i]&&r<f?v:x});
 let pos=labels.filter(Boolean).length;
 score(a,s).scores.forEach((v,m)=>{
 let order=v.map((_,i)=>i).sort((i,j)=>v[j]-v[i]||i-j),tp=0,ap=0,top=0;
 order.forEach((i,j)=>{if(labels[i]){tp++;ap+=tp/(j+1);if(j<50)top++}});
 hits[m].push(top);aps[m].push(ap/pos);out.push([f,s,['Amount rule','Isolation Forest','Hybrid'][m],top,pos,ap/pos].join(','))
 })
 }
 console.log(f,hits.map(a=>a.reduce((x,y)=>x+y)/100),aps.map(a=>a.reduce((x,y)=>x+y)/100))
}
fs.writeFileSync('ranking.csv',out.join('\n'))
