const A=require('./context.js'),assert=require('node:assert/strict');
const h=['date','supplier','invoice','amount'],base=['20.01.2026','Shop','FA-104','1.200,50'];
for(let m of ['1200.50','1,200.50','1.200,50','1 200,50','1200,5'])assert.equal(A.money(m),120050);
for(let m of ['1,200','1.2.3','1,2,60','-3','0'])assert.equal(A.money(m),null);
assert.equal(A.date('31.02.2026'),null);assert.equal(A.date('29.02.2024'),'2024-02-29');assert.equal(A.date('04/03/2024'),'2024-03-04');
function pair(id,s='Shop',x='1200.50',d='2026-01-21'){return A.duplicates(A.normalize([h,base,[d,s,id,x]]).records)[1].kind}
assert.equal(pair('FA-104'),'Exact repeat');assert.equal(pair('FA 104'),'Formatting variant');assert.equal(pair('FA-140'),'Possible transposition');assert.equal(pair('FA-105'),'');assert.equal(pair('FA-140','Shop','1200.50','2026-05-01'),'');assert.equal(pair('FA-104','B'),'');assert.equal(pair('FA-104','Shop','1201'),'');
assert.throws(()=>A.normalize([h,base,[...base,'1']]));
assert.throws(()=>A.normalize([[...h,'currency'],[...base,'RON'],[...base,'GBP']]));
let rows=A.normalize([h,base,['18.01.2026','Shop','FA-103','600.25']]).records;
assert.deepEqual(A.features(rows)[0],[Math.log(1200.5),Math.log(2),Math.log1p(2),Math.log1p(1)]);
assert.deepEqual(A.features(rows)[1],[Math.log(600.25),0,0,0]);
assert.deepEqual(A.review(rows,5).flags,[false,false]);console.log('PASS parsing, dates, duplicates, negatives, currency, prior supplier features and tiny imports')

