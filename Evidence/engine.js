// Reproducible, one-dimensional Isolation Forest on log payment amounts.
function randomFor(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function digits(x){
 if(!Number.isFinite(x)||x<=0)throw Error('Digit analysis requires positive finite amounts.');
 return Number(x.toExponential().split('e')[0].replace('.','').padEnd(2,'0').slice(0,2))
}
const digitProbabilities=Array.from({length:90},(_,i)=>Math.log10(1+1/(10+i)));
const minimumBenfordRows=Math.ceil(5/digitProbabilities.at(-1));
function distribution(a){
 if(!a.length)throw Error('Digit analysis requires at least one amount.');
 let counts=Array(90).fill(0),chi=0;
 for(let v of a)counts[digits(v)-10]++;
 let expected=digitProbabilities.map(p=>a.length*p);
 let residual=counts.map((n,i)=>{chi+=(n-expected[i])**2/expected[i];return (n-expected[i])/Math.sqrt(expected[i])});
 return {chi,residual,counts,expected}
}
function forest(values,r){
 if(values.length<2||values.some(v=>!Number.isFinite(v)))throw Error('Isolation Forest requires at least two finite values.');
 const sampleSize=Math.min(128,values.length),maxDepth=Math.ceil(Math.log2(sampleSize));
 let correction=[0,0];for(let i=2;i<=sampleSize;i++)correction[i]=correction[i-1]+2/i;
 function tree(a,d){
  if(d==maxDepth||a.length<2)return correction[a.length];
  let lo=Math.min(...a),hi=Math.max(...a);if(lo==hi)return correction[a.length];
  let cut=hi-(hi-lo)*(1-r());
  if(cut<=lo)cut=hi;
  return [cut,tree(a.filter(v=>v<cut),d+1),tree(a.filter(v=>v>=cut),d+1)]
 }
 let trees=Array.from({length:32},()=>{let pool=values.slice();for(let j=0;j<sampleSize;j++){let i=j+Math.floor(r()*(pool.length-j));[pool[j],pool[i]]=[pool[i],pool[j]]}return tree(pool.slice(0,sampleSize),0)});
 return values.map(v=>{let total=0;for(let t of trees){while(Array.isArray(t)){total++;t=t[v<t[0]?1:2]}total+=t}return 2**(-total/32/correction[sampleSize])})
}

function amountCents(text){
 const match=String(text??'').trim().match(/^([+-]?)(\d+)(?:[.,](\d{1,2}))?$/);
 if(!match)return null;
 const cents=Number(match[2]+(match[3]||'').padEnd(2,'0'));
 return Number.isSafeInteger(cents)?(match[1]==='-'?-cents:cents):null;
}


const methods=['Amount rule','Isolation Forest','Hybrid'];
function score(a,seed){
 let start=performance.now(),rule=a.slice(),rt=performance.now()-start;
 start=performance.now();let iso=forest(a.map(Math.log),randomFor(seed+937));let it=performance.now()-start;
 start=performance.now();let d=distribution(a),hy=iso.map((v,i)=>v+.035*Math.max(0,Math.min(3,d.residual[digits(a[i])-10]))*Math.min(1,d.chi/180));
 return {scores:[rule,iso,hy],d,time:[rt,it,it+performance.now()-start]}
}
function generate(seed){
 let rnd=randomFor(seed),a=[],labels=[];
 for(let i=0;i<1200;i++){
 let k=rnd()<.04?(rnd()<.5?1:2):0;
 let x=k===1?9900+99*rnd():k===2?15000+45000*rnd():10**(1+3*rnd());
 a.push(Math.round(x*100)/100);labels.push(k)
 }return {a,labels}
}
function bench(fraction=0){
 let calibration=[[],[],[]];
 for(let s=20001;s<=20020;s++){
 let {a,labels}=generate(s);
 score(a,s).scores.forEach((v,m)=>v.forEach((x,i)=>{if(labels[i])calibration[m].push(x)}))}
 let thresholds=calibration.map(v=>v.sort((a,b)=>a-b)[Math.floor(v.length*.1)]);
 let rows=[];
 for(let s=30001;s<=30100;s++){
 let {a,labels}=generate(s);
 // Identical error rows and random draws across paired settings.
 let u=randomFor(s+650003);
 for(let i=0;i<a.length;i++){
   let replace=u(),amount=Math.round((15000+45000*u())*100)/100;
   if(!labels[i]&&replace<fraction)a[i]=amount;
 }
 let {scores,time,d}=score(a,s);
 scores.forEach((v,m)=>{let tp=0,fp=0,tn=0,fn=0,near=0,hit=0;
 v.forEach((x,i)=>{let flag=x>=thresholds[m];if(labels[i]===1){near++;if(flag)hit++}if(labels[i])flag?tp++:fn++;else flag?fp++:tn++});
 rows.push([s,methods[m],thresholds[m],tp,fp,tn,fn,fp/(fp+tn),tp/(tp+fn),tp/(tp+fp||1),2*tp/(2*tp+fp+fn),time[m],d.chi,near,hit])})
 }
 let stats=methods.map((name,i)=>{let sub=rows.filter(x=>x[1]===name),mean=k=>sub.reduce((a,b)=>a+b[k],0)/100;
 return {name,cut:thresholds[i],counts:[3,4,5,6].map(k=>Math.round(mean(k)*100)),fpr:mean(7),rec:mean(8),prec:mean(9),f1:mean(10),ms:mean(11),sd:Math.sqrt(sub.reduce((a,b)=>a+(b[7]-mean(7))**2,0)/99),near:[13,14].map(k=>Math.round(mean(k)*100))}});
 const paired=Array.from({length:100},(_,i)=>rows[3*i+2][7]-rows[3*i][7]);
const delta=stats[2].fpr-stats[0].fpr;
const width=1.984*Math.sqrt(paired.reduce((n,x)=>n+(x-delta)**2,0)/99)/10;
return {stats,rows,delta,width,fraction}
}
if(typeof module!='undefined')module.exports={bench,score,generate}
