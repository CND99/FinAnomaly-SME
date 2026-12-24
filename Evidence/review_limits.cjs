const {score,generate}=require('./engine.js'),fs=require('fs');
let res=[0,.05,.15].map(f=>{
 let sums=Array.from({length:3},()=>Array(101).fill(0));
 for(let s=30001;s<=30100;s++){
 let {a,labels}=generate(s),z=s+650003;
 function rand(){z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296}
 a=a.map((x,i)=>{let r=rand(),v=Math.round((15000+45000*rand())*100)/100;return !labels[i]&&r<f?v:x});
 score(a,s).scores.forEach((v,m)=>{
 let order=v.map((_,i)=>i).sort((i,j)=>v[j]-v[i]||i-j),tp=0;
 order.slice(0,100).forEach((i,j)=>{if(labels[i])tp++;sums[m][j+1]+=tp})
 })
 }
 return sums.map(a=>a.map(x=>x/100))
});
console.log(res.map(a=>a.map(v=>v[50])));fs.writeFileSync('budget.json',JSON.stringify(res))
