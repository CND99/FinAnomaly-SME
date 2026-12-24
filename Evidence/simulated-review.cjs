// No human responses. Run in a copy of Evidence with node simulated-review.cjs.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks'),A=require('./context.js');
let seed=24122026;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
// Reproduce the test notebook's list design. Keep the hidden source group out of the input.
function list(k){
 const r=Array.from({length:18},(_,i)=>({id:'B'+(k+1)+'-'+(300+i),s:['Nord','Atelier','Lemn','Est'][i%4],x:200+37*((i*7+k)%13),d:'2026-04-04',group:i}));
 r[15]={...r[1]};r[16]={...r[4],id:r[4].id.replace('-',' ')};r[17]={...r[8],x:r[8].x+1,group:17};
 for(let i=17;i>0;i--){let j=Math.floor(rand()*(i+1));[r[i],r[j]]=[r[j],r[i]]}
 let seen=new Set(),target=[];
 let rows=r.map(({group,...v},i)=>{if(seen.has(group))target.push(i+1);seen.add(group);return v});
 return {rows,target}
}
// Exhaustive comparison simulates checking one earlier record at a time.
// It is software, not an estimate of human review time.
function scan(rows){
 let picks=[],checks=0;
 for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++){
  checks++;let a=rows[i],b=rows[j];
  if(a.s===b.s&&a.x===b.x&&a.id.replace(/[- ]/g,'')===b.id.replace(/[- ]/g,'')){picks.push(i+1);break}
 }
 return {checks,picks}
}
function hints(rows){let picks=[];A.duplicates(rows).forEach((v,i)=>{if(v.kind)picks.push(i+1)});return {picks,checks:picks.length}}
function bench(fn,rows){
 for(let j=0;j<100;j++)fn(rows);
 const t=performance.now();let count=0;
 for(let j=0;j<1000;j++)count+=fn(rows).picks.length;
 let us=(performance.now()-t); // milliseconds per 1,000 lists = microseconds per list
 assert.equal(count,2000);return +us.toFixed(3)
}
let data=[['pair','list','algorithm','reference_rows','predicted_rows','pairs_compared_or_hints_shown','true_positive','false_positive','false_negative','mean_cpu_wall_us_per_list']],input=[['list','row','date','supplier','invoice','amount_mdl','expected_repeat']];
for(let i=0;i<8;i++){
 const {rows,target}=list(i);assert.equal(target.length,2);
 rows.forEach((v,j)=>input.push([i+1,j+1,v.d,v.s,v.id,v.x,+target.includes(j+1)]));
 for(const fn of ([0,3,5,6].includes(i)?[scan,hints]:[hints,scan])){
  let {picks,checks}=fn(rows),tp=picks.filter(n=>target.includes(n)).length;
  data.push([1+Math.floor(i/2),i+1,fn.name,target.join('|'),picks.join('|'),checks,tp,picks.length-tp,target.length-tp,bench(fn,rows)]);
  assert.deepEqual(picks,target)
 }
}
// Plausible but different labels. Dates, amounts and identifiers may be insufficient.
let tests=[['format','FA 104','2026-04-04','Nord',519,1],['different price','FA-104','2026-04-04','Nord',520,0],['different supplier','FA-104','2026-04-04','Lemn',519,0],['swapped digits day 30','FA-140','2026-05-04','Nord',519,1],['swapped digits day 31','FA-140','2026-05-05','Nord',519,1],['separate valid invoice','FA-140','2026-05-04','Nord',519,0]];
let edge=[['case','invoice','date','supplier','amount_mdl','intended_repeat','flag','review_outcome']];
for(const [name,id,d,s,x,truth] of tests){
 let kind=A.duplicates([{s:'Nord',id:'FA-104',x:519,d:'2026-04-04'},{s,id,x,d}])[1].kind;
 edge.push([name,id,d,s,x,truth,kind||'none',truth?(kind?'TP':'FN'):(kind?'FP':'TN')])
}
for(const [file,ary] of [['simulation-inputs',input],['simulation-trials',data],['simulation-limits',edge]]){
 fs.writeFileSync(path.join(__dirname,file+'.csv'),ary.map(row=>row.join(',')).join('\n')+'\n')
}
console.log(process.version,process.platform,process.arch);
console.table(data.slice(1));console.table(edge.slice(1));
