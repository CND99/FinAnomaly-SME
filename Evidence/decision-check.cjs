// Optional browser test. Run in Evidence with Node.js, Playwright and Chrome.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({offline:true});p.setDefaultTimeout(5000);
  let errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../FinAnomaly SME.html')).href);
  await p.getByRole('button',{name:'Economics',exact:true}).click();
  let snapshots=[];
  for(const [hours,monthly,annual,payback] of [[3,550,2700,'7.09'],[4.5,325,0,'12'],[6,100,-2700,'39'],[7,-50,-4500,'None']]){
   await p.locator('#econ input').nth(1).fill(String(hours));
   const read=async s=>p.locator(s+' strong').allTextContents();
   const a=await read('#saving'),y=await read('#year');
   const values=[a[0],y[2],y[3]].map(v=>v.replaceAll(',','').replace('−','-'));
   console.log(hours,values);assert.deepEqual(values,[String(monthly),String(annual),payback]);
   snapshots.push({assistedHours:hours,monthlyNetMDL:+values[0],annualNetMDL:+values[1],paybackMonths:values[2]})
  }
  await p.getByRole('button',{name:'Ledger',exact:true}).click();
  await p.setInputFiles('#file',path.join(__dirname,'boundaries.csv'));
  await p.waitForFunction(()=>document.querySelector('#source').textContent.includes('boundaries.csv'));
  let state=async()=>Promise.all(['source','kpi','queue'].map(x=>p.innerText('#'+x)));
  const before=await state();
  await p.setInputFiles('#file',{name:'bad-date.csv',mimeType:'text/csv',buffer:Buffer.from('date,supplier,invoice,amount\n31.02.2026,Delta,FA-104,519')});
  await p.waitForFunction(()=>document.querySelector('#msg').textContent.includes('retained'));
  assert.deepEqual(await state(),before);assert.deepEqual(errs,[]);
  const result={browser:b.version(),offline:true,snapshots,invalidDate:'31.02.2026',notice:await p.innerText('#msg'),unchanged:['source','kpi','queue']};
  fs.writeFileSync(path.join(__dirname,'decision-check.json'),JSON.stringify(result,null,2)+'\n');console.log(result.notice)
 }finally{await b.close()}
})();
