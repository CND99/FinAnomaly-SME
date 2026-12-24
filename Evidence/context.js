// Supplementary ranking for uploaded ledgers. The original paper's detectors stay in engine.js.
const ReviewTools=(()=>{
function money(v){
 let s=String(v).trim();
 if(/^\d{1,3}([ \u00a0\u202f]\d{3})+([,.]\d{1,2})?$/.test(s))s=s.replace(/[ \u00a0\u202f]/g,'');
 if(/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s))s=s.replaceAll(',','');
 if(/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s))s=s.replaceAll('.','');
 if(!/^\d+(?:[.,]\d{1,2})?$/.test(s))return null;
 let [a,b='']=s.split(/[.,]/),n=Number(a+b.padEnd(2,'0'));return n>0&&n<=1e11?n:null
}
function date(d){
 let a=d.match(/^(\d\d)[.\/](\d\d)[.\/](\d{4})$/);
 if(a)d=a[3]+'-'+a[2]+'-'+a[1];
 if(/^\d{5}$/.test(d))d=new Date((+d-25569)*86400000).toISOString().slice(0,10);
 if(!/^\d{4}-\d\d-\d\d$/.test(d)||isNaN(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)return null;
 return d
}
function norm(s){return s.normalize('NFKC').toLowerCase().replace(/[\s_./\u2010-\u2015-]+/g,'')}
function normalize(rows){
 const h=rows[0].map(x=>x.trim().toLowerCase()),ix=['date','supplier','invoice','amount'].map(k=>h.indexOf(k)),cur=h.indexOf('currency');
 if(new Set(h).size!==h.length||ix.includes(-1)||rows.length<2||rows.length>20001)throw Error('Use four required columns and 1 to 20,000 payments.');
 let currency=cur<0?'MDL':String(rows[1][cur]).trim().toUpperCase();
 if(!['MDL','GBP','EUR','USD','DKK','RON'].includes(currency))throw Error('Use one supported currency code.');
 let records=rows.slice(1).map((r,i)=>{
  if(r.length!==h.length)throw Error('Check column count in row '+(i+2)+'. Quote amounts containing the CSV delimiter.');
  let [raw,s,id,v]=ix.map(j=>String(r[j]??'').trim()),d=date(raw),n=money(v);
  if(cur>=0&&String(r[cur]).trim().toUpperCase()!==currency)throw Error('Mixed currencies in row '+(i+2)+'. Split the file first.');
  if(!d||!n||!norm(s)||!norm(id)||id.length>120||s.length>240)throw Error('Check the date, supplier, invoice and positive amount in row '+(i+2)+'.');
  return {d,s,id,x:n/100,key:JSON.stringify([norm(s),norm(id),n])}
 });return {records,currency}
}
// Only adjacent swaps qualify as typo candidates. Adjacent serial numbers are often legitimate.
function duplicates(rows){
 let known=new Map;
 return rows.map((r,i)=>{
  let inv=norm(r.id),prefix=JSON.stringify([norm(r.s),Math.round(100*r.x)]),key=prefix+inv,idx=known.get(key),kind='';
  if(idx!==undefined)kind=rows[idx].id===r.id&&rows[idx].s===r.s?'Exact repeat':'Formatting variant';
  else if(inv.length>=5){
   for(let j=1;j<inv.length;j++){
    if(inv[j]===inv[j-1])continue;
    const alt=inv.slice(0,j-1)+inv[j]+inv[j-1]+inv.slice(j+1);
    let prev=known.get(prefix+alt);if(prev!==undefined&&Math.abs(Date.parse(r.d)-Date.parse(rows[prev].d))<=30*86400000){idx=prev;kind='Possible transposition';break}
   }
  }
  if(!known.has(key))known.set(key,i);return {idx,kind}
 })
}
function features(rows){
 let hist=new Map,out=[];
 for(let i of rows.map((r,i)=>i).sort((a,b)=>rows[a].d.localeCompare(rows[b].d)||a-b)){
  const r=rows[i],s=norm(r.s),day=Date.parse(r.d)/86400000;
  let p=hist.get(s)||{vals:[],last:day,n:0},a=p.vals.slice().sort((x,y)=>x-y),k=a.length;
  let med=k?(a[Math.floor(k/2)]+a[Math.floor((k-1)/2)])/2:r.x;
  out[i]=[Math.log(r.x),Math.log(r.x/med),Math.log1p(day-p.last),Math.log1p(p.n)];
  p.n++;p.vals.push(r.x);if(p.vals.length>25)p.vals.shift();p.last=day;hist.set(s,p)
 }return out
}
function forest(X,seed=713){
 let rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 let n=X.length,size=Math.min(128,n),max=Math.ceil(Math.log2(size)),C=[0,0],trees=[];
 if(n<2)return X.map(()=>.5);
 for(let i=2;i<=size;i++)C[i]=C[i-1]+2/i;
 function tree(a,d){
  if(d>=max||a.length<2)return C[a.length];
  let choices=[];
  for(let j=0;j<X[0].length;j++){let v=a.map(i=>X[i][j]),l=Math.min(...v),h=Math.max(...v);if(l<h)choices.push([j,l,h])}
  if(!choices.length)return C[a.length];
  let [j,l,h]=choices[Math.floor(rng()*choices.length)],cut=l+rng()*(h-l);if(cut<=l)cut=h;
  return [j,cut,tree(a.filter(i=>X[i][j]<cut),d+1),tree(a.filter(i=>X[i][j]>=cut),d+1)]
 }
 for(let t=0;t<32;t++){
  let a=X.map((_,i)=>i);
  for(let i=0;i<size;i++){let j=i+Math.floor(rng()*(n-i));[a[i],a[j]]=[a[j],a[i]]}
  trees.push(tree(a.slice(0,size),0))
 }
 return X.map(v=>{let total=0;for(let t of trees){while(Array.isArray(t)){total++;t=t[v[t[0]]<t[1]?2:3]}total+=t}return 2**(-total/32/C[size])})
}
function review(rows,share){
 const X=features(rows),scores=forest(X),budget=Math.ceil(rows.length*share/100);
 let order=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]||a-b);
 let ranks=[];order.forEach((v,i)=>ranks[v]=i+1);
 const sorted=rows.map(r=>r.x).sort((x,y)=>x-y),q=p=>sorted[Math.floor((sorted.length-1)*p)],fence=q(.75)+1.5*(q(.75)-q(.25));
 return {X,scores,ranks,fence,budget,order,flags:ranks.map(k=>rows.length>=8&&scores[order[0]]!==scores[order.at(-1)]&&k<=budget)}
}
return {features,forest,review,duplicates,normalize,money,date,norm}
})();
if(typeof module!=='undefined')module.exports=ReviewTools;

