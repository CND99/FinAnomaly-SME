// Optional browser regression tests. Run in Evidence with Playwright, Chrome and JSZip installed.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{let b=await chromium.launch({channel:'chrome'});try{
 let p=await b.newPage({offline:true,viewport:{width:1366,height:840}});p.setDefaultTimeout(5000);let issues=[];
 p.on('pageerror',e=>issues.push(e.message));p.on('request',req=>{if(/^https?:/.test(req.url()))issues.push(req.url())});
 const txt=id=>p.innerText('#'+id),click=id=>p.click('#'+id),nav=i=>p.click('#tabs button:nth-child('+i+')'),snap=async(sel,n)=>{if(process.argv.includes('--images'))await p.locator(sel).screenshot({path:'../../rev_'+n+'.png'})};
 await p.goto(require('url').pathToFileURL(require('path').resolve('../FinAnomaly SME.html')).href);
 await nav(2);await snap('#cash','cash');await nav(3);await p.selectOption('#scenario',{index:2});await p.hover('#run');await p.waitForTimeout(300);
 assert.equal(await p.locator('#run').evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
 await snap('section:nth-of-type(3)','exp');
 await nav(4);assert.match(await txt('year'),/2,700/);await snap('#econextra','cost');await snap('section:nth-of-type(4)','economics');await nav(1);
 async function load(name){await p.setInputFiles('#file',name);await p.waitForFunction(n=>document.querySelector('#source').textContent.includes(n),name)}
 await load('boundaries.csv');assert.match(await txt('kpi'),/Possible repeats\s*2/);assert.match(await txt('queue'),/Formatting variant/);assert.match(await txt('queue'),/Possible transposition/);
 await click('linkFlow');assert.match(await txt('flowSource'),/5 rows used · 1 outside/);assert.match(await txt('plot'),/4,872.1/);
 console.log('PASS 5 rows included (day 90), 1 excluded (day 91). Net -4872.10 MDL.');
 await nav(1);await load('MHRA_April_2024_GBP.csv');console.log(await txt('scopeText'));assert.match(await txt('scopeText'),/188,350/);assert.match(await txt('scopeText'),/5 rows/);
 await snap('#scope','scope');await p.locator('#queue button').first().click();assert.match(await txt('facts'),/Context score/);assert.doesNotMatch(await txt('facts'),/9,921|MDL/);await p.keyboard.press('Escape');
 await click('linkFlow');console.log(await txt('flowSource'));assert.match(await txt('plot'),/8,365,386.39/);assert.match(await txt('plot'),/GBP/);await snap('#cash','replay');
 await click('reset');assert.match(await txt('plot'),/20,300/);await nav(1);await load('quarter.csv');assert.match(await txt('kpi'),/2,060/);
 let zip=new (require('jszip'))(),grid=[['date','supplier','invoice','amount'],['31.01.2026','Sample','AB/451','1,200.50'],['01.02.2026','Sample','AB-451','1200,50']];
 zip.file('xl/worksheets/sheet1.xml','<worksheet><sheetData>'+grid.map((r,j)=>'<row>'+r.map((v,i)=>'<c r="'+String.fromCharCode(65+i)+(j+1)+'" t="inlineStr"><is><t>'+v+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>');
 await p.setInputFiles('#file',{name:'fixture.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:await zip.generateAsync({type:'nodebuffer'})});await p.waitForFunction(()=>document.querySelector('#source').textContent.includes('fixture.xlsx'));assert.match(await txt('queue'),/Formatting variant/);
 await p.setInputFiles('#file',{name:'invalid.csv',mimeType:'text/csv',buffer:Buffer.from('date,supplier,invoice,amount\n31.02.2026,X,AB,1')});await p.waitForFunction(()=>document.querySelector('#msg').textContent.includes('retained'));assert.match(await txt('source'),/fixture/);
 await p.setViewportSize({width:390,height:844});for(let i=1;i<=4;i++){await nav(i);assert.equal(await p.evaluate(()=>document.body.scrollWidth),390)}
 assert.deepEqual(issues,[]);console.log('PASS import controls, forecast, decompressed XLSX worksheet fixture, invalid date rejection, 390 px views, button contrast, unit cost, offline operation.');
}finally{await b.close()}})()
