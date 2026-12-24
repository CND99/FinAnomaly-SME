function parse(t){let lines=t.replace(/^\uFEFF/,'').trim().split(/\r?\n/),sep=lines[0].includes(';')?';':',';return lines.map(line=>{let row=[],v='',q=false;for(let i=0;i<line.length;i++){let c=line[i];if(c=='"'){if(q&&line[i+1]=='"'){v+='"';i++}else q=!q}else if(!q&&c==sep){row.push(v.trim());v=''}else v+=c}if(q)throw Error('Check CSV quoting. Multiline fields are unsupported.');return [...row,v.trim()]})}
async function loadTable(file){if(!/\.xlsx$/i.test(file.name))return parse(await file.text());
if(file.size>5000000)throw Error('Use a smaller XLSX file.');
let zip=await JSZip.loadAsync(file),xml=async path=>{let f=zip.file(path);if(!f||f._data.uncompressedSize>16000000)throw Error('Missing or oversized worksheet. Export CSV instead.');return new DOMParser().parseFromString(await f.async('string'),'application/xml')};
let strings=zip.file('xl/sharedStrings.xml')?Array.from((await xml('xl/sharedStrings.xml')).querySelectorAll('si'),x=>x.textContent):[];
let sheet=await xml('xl/worksheets/sheet1.xml');
if(sheet.querySelector('f'))throw Error('Paste values only before importing.');
return Array.from(sheet.querySelectorAll('row'),row=>{let cells=[];for(let c of row.querySelectorAll('c')){let i=c.getAttribute('r').match(/^[A-Z]+/)[0];if(i.length>1)throw Error('Use template columns only.');let k=i.charCodeAt(0)-65,v=c.querySelector('v')?.textContent||'',t=c.getAttribute('t');if(t=='s')v=strings[+v];if(t=='inlineStr')v=c.textContent;cells[k]=String(v).trim()}return Array.from(cells,x=>x||'')}).filter(row=>row.some(Boolean))
}
const ranking=[[46.3,25.14,37.77],[15.16,12.85,14.15],[5.89,2.76,9.34]];
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-GB',{maximumFractionDigits:2}),pct=n=>(100*n).toFixed(2)+'%',el=(tag,v)=>{let x=document.createElement(tag);x.textContent=v;return x};
Array.from($('tabs').children).forEach((b,i)=>b.onclick=()=>{document.querySelectorAll('section').forEach((s,j)=>s.hidden=i!==j);Array.from($('tabs').children).forEach((c,j)=>c.className=i===j?'on':'')});
function table(node,arr){let t=document.createElement('table');arr.forEach((r,i)=>{let tr=document.createElement('tr');r.forEach(v=>tr.append(el(i?'td':'th',v)));t.append(tr)});node.append(t)}
function tiles(node,arr){node.replaceChildren();node.className='tiles';arr.forEach(([k,v])=>{let d=el('div','');d.append(el('small',k),el('strong',v));node.append(d)})}
function save(name,arr){let a=el('a','');a.href=URL.createObjectURL(new Blob([arr.map(r=>r.map(v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')]));a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
let uploaded=false,ccy="MDL",forecastUnit="MDL",linked=false,contextView=null;let modelView;let ledger=[],source='',shown=25,report,stats=studies[0].stats,trialRows;
function load(rows,title,ok,fileMode=false){
 const parsed=ReviewTools.normalize(rows);
 ledger=parsed.records;ccy=parsed.currency;uploaded=fileMode;
 if(linked)example(18);
 $('scope').hidden=!uploaded;$('share').value=5;
 document.querySelectorAll('.fileunit').forEach(e=>e.textContent=ccy);
 $('search').value='';source=title;$('suitable').checked=ok;$('filter').selectedIndex=0;$('msg').textContent='';audit()
}
function audit(){
 let seen=new Map,a=ledger.map(r=>r.x),valid=$('suitable').checked&&a.length>=minimumBenfordRows&&Math.max(...a)/Math.min(...a)>=100;
 let model=modelView=valid?score(a,30001):null;
 const matches=ReviewTools.duplicates(ledger);
 contextView=uploaded?ReviewTools.review(ledger,+$('share').value):null;
 let pending=0;ledger.forEach((r,i)=>{
  let m=matches[i];r.note=[];r.kind=m.kind;r.match=m.idx;r.dupe=Boolean(m.kind);
  if(r.dupe){r.note.push(m.kind+' · compare row '+(m.idx+2));pending+=Math.round(r.x*100)}
  if(uploaded){
   if(r.x>contextView.fence)r.note.push('Above file fence');
   if(contextView.flags[i])r.note.push('Context rank '+contextView.ranks[i]);
  }else{
   if(r.x>=stats[0].cut)r.note.push('Above demo threshold');
   if(valid&&model.scores[2][i]>=stats[2].cut)r.note.push('Hybrid alert · '+digits(r.x)+' prefix')
  }
 });
 pending/=100;
 if(uploaded){
  let g=contextView;
  $('cur').textContent=ccy+' · '+ledger.length+' rows';
  $('scopeText').textContent='Large amount fence '+fmt(g.fence)+' '+ccy+' (upper quartile plus 1.5 interquartile ranges). '+(ledger.length<8?'Context alerts require at least eight records.':'Context flags '+g.flags.filter(Boolean).length+' rows. Equal scores use file order. A flat score distribution produces no context alerts.')+' The Benford display is exploratory and separate from the queue.';
  $('budgetVal').textContent=$('share').value+'%';
 }
 $('source').textContent=source+' · '+ccy;
 tiles($('kpi'),[['Payments',fmt(a.length)],['Review queue',ledger.filter(r=>r.note.length).length],['Possible repeats',ledger.filter(r=>r.dupe).length],['Repeat value, '+ccy,fmt(pending)]]);
 let c=$('chart');c.replaceChildren();if(!valid)c.append(el('p','Statistical scoring paused. Confirm suitability and supply at least '+minimumBenfordRows+' payments across a 100-fold range. Duplicate and amount checks remain active.'));else{
 let d=model.d;digitChart(d);c.append(el('p','χ² = '+fmt(d.chi)+' across 90 groups. Largest positive deviations shown below. This is a population check, not a verdict on individual invoices.'));
 d.residual.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,5).forEach(([v,i])=>{c.append(el('small',(i+10)+' · '+d.counts[i]+' observed / '+fmt(d.expected[i])+' expected'));let b=el('div','');b.className='bar';b.style.width=100*d.counts[i]/Math.max(...d.counts)+'%';c.append(b)})}
 shown=25;art();pairTool();draw()
}
$('more').onclick=()=>{shown+=25;draw()};$('filter').onchange=()=>{shown=25;draw()};$('export').onclick=()=>save('payment_review',report);$('suitable').onchange=audit;
$('sample').onclick=()=>load(parse(SMALL),'Atelier Lunca · Simulated quarter',false);
$('large').onclick=()=>load(parse(LARGE),'Statistical demo · Seed 30001',true);
$('file').onchange=async function(){let f=this.files[0];if(!f)return;$('importer').close();try{if(f.size>5000000)throw Error('Maximum file size is 5 MB.');load(await loadTable(f),f.name,false,true)}catch(e){$('msg').textContent=e.message+' Previous ledger retained.'}this.value=''};
const icons={home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',flow:'M2 12h5l4-9 4 18 3-9h4',lab:'M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M15 8h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9M12 6v2m0 8v2',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.2',up:'M12 16V3m-5 5 5-5 5 5M3 14v6h18v-6',down:'M12 3v13m-5-5 5 5 5-5M3 15v6h18v-6',play:'M6 3l14 9-14 9z'};
document.querySelectorAll('[data-i]').forEach(x=>x.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[x.dataset.i]+'"/></svg>'));
function go(i){Array.from($('tabs').children)[i].click();window.scrollTo(0,0)}
function art(){
 let g=$('kpi'),all=ledger.map(r=>r.x),n=ledger.length,statsA=[r=>1,r=>+!!r.note.length,r=>+r.dupe,r=>r.dupe?r.x:0],max=all.reduce((a,b)=>Math.max(a,b),0);
 Array.from(g.children).forEach((v,j)=>{
 let a=Array(12).fill(0);ledger.forEach((r,i)=>a[Math.floor(i*12/n)]+=statsA[j](r));
 let col=['#534df4','#ed6449','#8961ed','#15866c'][j],m=Math.max(1,...a);
 if(v.lastChild.textContent.length>6)v.lastChild.className='long';
 v.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 96 40">'+a.map((y,i)=>'<rect x="'+(8*i)+'" y="'+(37-32*y/m)+'" height="'+(2+32*y/m)+'" width="5.6" rx="2.8" fill="'+col+'" opacity="'+(y?1:.13)+'"/>').join('')+'</svg>')
 });
 let by=new Map;ledger.forEach(r=>by.set(r.s,(by.get(r.s)||0)+r.x));let list=Array.from(by).sort((a,b)=>b[1]-a[1]);$('vendors').replaceChildren();
 list.slice(0,5).forEach(([name,amount])=>{let v=el('div',''),b=el('button',name),bar=el('div',''),piece=el('b','');v.className='supplier';bar.className='track';piece.style.width=amount/list[0][1]*100+'%';bar.append(piece);b.onclick=()=>{$('search').value=name;$('filter').selectedIndex=1;shown=25;draw();$('review').scrollIntoView()};v.append(b,bar,el('b',fmt(amount)));$('vendors').append(v)});
 if(list.length>5)$('vendors').append(el('p','Showing the five largest of '+fmt(list.length)+' suppliers.'));
 let k=Math.min(n,70),a=Array(k).fill(0);all.forEach((v,i)=>{let b=Math.floor(i*k/n);a[b]=Math.max(a[b],v)});
 $('patternNote').textContent='Largest payment '+fmt(max)+' '+ccy+'. '+(n>k?'Peak per group of rows.':'One bar per payment in file order.');
 $('pattern').innerHTML='<svg width="100%" viewBox="0 0 470 150" role="img" aria-label="Payment values in ledger order"><path d="M5 10H465M5 65H465M5 120H465" stroke="#e1e4f0"/>'+a.map((v,i)=>'<rect fill="'+(v===max?'#fc765b':'#544eed')+'" x="'+(5+i*460/k)+'" y="'+(120-110*v/max)+'" height="'+(110*v/max)+'" width="'+(345/k)+'" rx="2"><title>'+fmt(v)+' '+ccy+'</title></rect>').join('')+'<text x="5" y="144" fill="#525876" font-size="13">First row</text><text x="465" y="144" fill="#525876" font-size="13" text-anchor="end">Last row</text></svg>'
}
function inspect(r,i){
 $('inv').textContent=r.id;$('memo').value=r.memo||'';
 let box=$('facts');box.replaceChildren(el('p',r.s+' · '+fmt(r.x)+' '+ccy));
 let old=r.match??i,f=ledger[old],gap=Math.abs(Date.parse(r.d)-Date.parse(f.d))/86400000;
 let gr=el('div','');gr.className='pair';
 for(let [label,amt,key] of (r.dupe?[['First · row '+(old+2),f.d,f.id],['Repeat · row '+(i+2),r.d,r.id]]:[['Payment',fmt(r.x),r.d],[uploaded?'File fence':'Rule cutoff',fmt(uploaded?contextView.fence:stats[0].cut),ccy]])){
 let c=el('div','');c.className='receipt';c.append(el('small',label),el('strong',amt),el('small',key));gr.append(c)}
 box.append(gr,el('p',r.dupe?r.kind+' · '+gap+' days apart. Compare the original invoice and both bank references. This is a candidate only.':(r.note.join(' / ')||'No automatic alert.')+' Compare the purchase order and delivery record.'));
 if(uploaded){
 let g=contextView,u=g.X[i],past=Math.round(Math.expm1(u[3])),detail=el('div','');detail.className='tint';
 detail.append(el('h3','Supplier context'),el('p',past?past+' earlier rows · '+Math.round(Math.expm1(u[2]))+' days since last row · '+Math.exp(u[1]).toFixed(2)+' times the median of up to 25 prior payments.':'First payment for this supplier. History inputs are neutral.'),el('p','Context score '+g.scores[i].toFixed(4)+' · rank '+g.ranks[i]+' of '+ledger.length+' · '+(g.flags[i]?'inside':'outside')+' selected review group.'));
 box.append(detail)
 }
 if(modelView&&!uploaded){let sel=modelView.scores;let s=el('div','');s.className='tint';s.append(el('h3','Why this score?'));['Amount rule','Isolation Forest','Hybrid'].forEach((name,j)=>{let value=sel[j][i];s.append(el('p',name+' · '+(j?value.toFixed(4):fmt(value))+' / '+(j?stats[j].cut.toFixed(4):fmt(stats[j].cut))+(value>=stats[j].cut?' · flagged':' · below cutoff')))});let q=digits(r.x)-10;s.append(el('small','Prefix '+(q+10)+' occurred '+modelView.d.counts[q]+' times. Expected '+fmt(modelView.d.expected[q])+'.'));box.append(s)}
 for(let [k,state] of [['clear','Checked'],['follow','Follow up'],['undo','']])$(k).onclick=()=>{r.state=state;r.memo=state?$('memo').value.trim():'';$('detail').close();draw()};
 $('detail').showModal()
}
function draw(){
 let f=$('filter').selectedIndex,q=$('search').value.toLowerCase().trim(),pending=0;
 let rows=ledger.map((r,i)=>{if(r.note.length&&!r.state)pending++;return [i+2,r.d,r.s,r.id,fmt(r.x),r.note.join(' / ')||'Clear',r.state||'Inspect',r.memo||'']}).filter((row,i)=>{
 let r=ledger[i];return [r.note.length,true,r.dupe,r.note.length&&!r.state,r.state==='Follow up',r.state==='Checked'][f]&&(!q||q==="prefix:"+digits(r.x)||[r.s,r.id,r.d].some(v=>v.toLowerCase().includes(q)))});
 $('progress').textContent=fmt(pending)+' alerts pending · '+fmt(rows.length)+' in this view';
 report=[['Row','Date','Supplier','Invoice',ccy,'Finding','Review','Note'],...rows.map(r=>r.map((v,i)=>i===4?ledger[r[0]-2].x:v))];
 $('queue').replaceChildren();table($('queue'),[report[0].slice(0,7),...rows.slice(0,shown).map(r=>r.slice(0,7))]);if(!rows.length){let d=el('div','No matches. Change the filter or clear your search.');d.className='empty';$('queue').append(d)}$('more').hidden=rows.length<=shown;
 Array.from($('queue').querySelectorAll('tr')).slice(1).forEach((tr,i)=>{
 let idx=rows[i][0]-2,r=ledger[idx],btn=el('button',r.state||'Inspect'),av=el('span',r.s.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase());
 av.className='av a'+(r.s.charCodeAt(0)%4);tr.children[2].prepend(av);
 let flag=el('span',r.dupe?(uploaded?r.kind:'Possible duplicate'):r.note.length?r.note[0]:'No alert');flag.className='badge '+(r.dupe?'':r.note.length?'blue':'ok');flag.title=rows[i][5];tr.children[5].replaceChildren(flag);
 tr.lastChild.replaceChildren(btn);btn.onclick=()=>inspect(r,idx)
 })
}
$('search').oninput=()=>{shown=25;draw()};
const cases=[
 ['Is it safe to pay again?', [['10 Apr · FA-104','519 MDL','Delta Test'],['28 Apr · FA-104','519 MDL','Delta Test']], 'The payment file shows two identical references. What should the bookkeeper do first?', ['Delete the second record','Compare both with the bank statement','Pay both because the dates differ'],1,'In this case only one bank transfer settled. The second row is a recording error. Correct it with a documented adjustment. Two matching entries alone cannot establish a loss.'],
 ['Is a large payment suspicious?', [['FA-115 · 13 May','12,400 MDL','Equipment'],['Amount cutoff','9,921.70 MDL','Rule alert']], 'A signed order and the delivery note agree with this payment. What does the alert establish?', ['It crossed a threshold. Record the checks.','The supplier committed fraud.','Every large payment needs reversing.'],0,'The workshop bought equipment. The alert is a false positive in this scenario. An amount alone cannot tell you the purpose of a purchase.'],
 ['Can the workshop pay on time?', [['Day 12','−3,700 MDL','Forecast balance'],['Day 18','+23,000 MDL','Client receipt']], 'The final balance is positive. Which change closes the funding gap before the bills fall due?', ['Wait until day 90','Delay the receipt to day 25','Agree to receive the money on day 11'],2,'Moving the receipt to day 11 keeps the daily balance positive. Both plans finish at 20,300 MDL. In practice the client must agree first.']
];
let points=0;
function quiz(i){
 $('steps').innerHTML=[0,1,2].map(j=>'<b class="'+(j<=i?'lit':'')+'"></b>').join('');
 let box=$('challenge');box.replaceChildren();
 if(i===cases.length){box.innerHTML='<div class="tint"><small>Practice complete</small><div class="big">'+points+' / 3 correct</div><p>Match the records, verify the reason and check the date. A warning is a question for the reviewer.</p></div><div class="actions"><button id="restart">Try again</button><button class="primary" id="tryFlow">Test the cash gap</button></div>';$('restart').onclick=()=>{points=0;quiz(0)};$('tryFlow').onclick=()=>{$('case').close();go(1);$('reset').click()};return}
 let [title,slips,question,opts,key,why]=cases[i];box.innerHTML='<h2 class="caseTitle">'+title+'</h2><div class="pair">'+slips.map(([d,n,v])=>'<div class="receipt"><small>'+d+'</small><strong>'+n+'</strong><small>'+v+'</small></div>').join('')+'</div><p>'+question+'</p>';
 opts.forEach((answer,j)=>{let b=el('button',answer);b.className='choice';box.append(b);b.onclick=()=>{let yes=j===key;if(yes)points++;box.querySelectorAll('button').forEach((x,k)=>{x.disabled=true;if(k===key)x.classList.add('right');else if(k===j)x.classList.add('wrong')});let h=el('p',(yes?'Correct. ':'Check the highlighted answer. ')+why),next=el('button',i===2?'See my score':'Next case');next.className='primary';next.onclick=()=>quiz(i+1);box.append(h,next);next.focus()}})
 $('case').scrollTop=0
}
$('start').onclick=()=>{points=0;quiz(0);$('case').showModal()};
function flowChart(v,mini){
 let w=mini?470:610,h=mini?134:244,top=mini?15:24,x=i=>16+(w-34)*i/90,lo=Math.min(...v,0),hi=Math.max(...v,0),y=n=>top+(hi-n)*(h-top-29)/(hi-lo||1),f=v.indexOf(Math.min(...v)),p='M16 '+y(v[0])+v.slice(1).map((a,i)=>'H'+x(i+1)+'V'+y(a)).join(''),id=mini?'miniC':'largeC';
 let base=y(0),idx=Math.min(w-50,Math.max(52,x(f)));
 return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="90 day balance. Lowest '+fmt(v[f])+' '+forecastUnit+'"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="#635dff" stop-opacity=".28"/><stop offset="1" stop-color="#635dff" stop-opacity=".03"/></linearGradient><clipPath id="'+id+'below"><rect y="'+base+'" width="'+w+'" height="'+h+'"/></clipPath></defs>'+[0,.4,.8].map(t=>'<path d="M16 '+(top+t*(base-top))+'H'+(w-18)+'" stroke="#e6e9f4"/>').join('')+'<path d="'+p+'V'+base+'H16Z" fill="url(#'+id+')"/><path d="M16 '+base+'H'+(w-18)+'" stroke="#e78068" stroke-dasharray="4 4"/><path d="'+p+'" stroke="#4942f2" stroke-linejoin="round" stroke-width="3.1" fill="none"/><path d="'+p+'" stroke="#f46141" stroke-width="4" fill="none" clip-path="url(#'+id+'below)"/><circle cx="'+x(f)+'" cy="'+y(v[f])+'" fill="'+(v[f]<0?'#f6573a':'#148665')+'" stroke="white" stroke-width="2" r="5"/>'+[0,30,60,90].map(t=>'<text x="'+x(t)+'" y="'+(h-5)+'" text-anchor="'+(t===0?'start':t===90?'end':'middle')+'" font-size="'+(mini?14:16)+'">Day '+t+'</text>').join('')+'</svg>'
}
let initial=$('plan').value;
function setLink(flag,msg){
 linked=flag;forecastUnit=flag?ccy:'MDL';
 document.querySelectorAll('.flowunit').forEach(e=>e.textContent=forecastUnit);
 $('flowName').textContent=flag?'Ledger replay / '+forecastUnit:'Atelier Lunca / standalone scenario';
 $('flowSource').textContent=msg;
 $('flowIntro').textContent=flag?'This is a historical outflow scenario. Enter opening funds and any expected receipt below.':'Move the client receipt to see if the workshop can meet its bills on time.';
 $('early').hidden=flag;
}
function replay(){
 const start=ledger.map(r=>r.d).sort()[0],daily=Array(90).fill(0);let used=0;
 ledger.forEach(r=>{let i=(Date.parse(r.d)-Date.parse(start))/86400000;if(i<90){daily[i]+=Math.round(100*r.x);used++}});
 setLink(true,source+' · Day 1 is '+start+' · '+used+' rows used · '+(ledger.length-used)+' outside the window. Opening funds and receipts start at zero.');
 $('plan').value=daily.map((v,i)=>v?(i+1)+' -'+(v/100).toFixed(2):'').filter(Boolean).join('\n');
 $('day').value=1;$('opening').value=0;$('receipt').value=0;refresh()
}
$('useLedger').onclick=replay;$('linkFlow').onclick=()=>{replay();go(1)};
$('reviewNow').onclick=()=>$('review').scrollIntoView();$('share').oninput=audit;
setLink(false,'Workshop scenario. Choose Use current ledger to replace the example.');

function refresh(){
 let open=amountCents($('opening').value),amt=amountCents($('receipt').value),day=+$('day').value,events=Array(91).fill(0);$('dayBadge').textContent='Day '+day;$('safe').textContent='';
 let error=msg=>{$('plot').textContent=msg;$('miniText').textContent='Last valid scenario shown. Check the schedule.';$('flowCSV').disabled=$('best').disabled=true};
 if(open===null||amt===null||amt<0)return error('Enter a valid opening balance and a non-negative receipt.');
 for(let l of $('plan').value.split('\n').filter(l=>l.trim())){let [d,y,...rest]=l.trim().split(/\s+/),n=amountCents(y);if(!/^\d+$/.test(d)||+d<1||+d>90||n===null||rest.length)return error('Check schedule entry '+l);events[+d]+=n}
 function calc(t){let x=open;return events.map((e,i)=>(x+=e+(i===t?amt:0))/100)}
 let v=calc(day),f=v.findIndex(n=>n<0),low=Math.min(...v),days=v.filter(n=>n<0).length;
 $('miniAmount').innerHTML=fmt(v[90])+' <span>'+forecastUnit+' closing</span>';$('mini').innerHTML=flowChart(v,true);$('miniBadge').className='badge '+(f<0?'ok':'');$('miniBadge').textContent=f<0?'No shortfall':'Gap on day '+f;$('miniText').textContent='Minimum '+fmt(low)+' '+forecastUnit+' · '+days+' days below zero · '+(linked?'Ledger replay':'Separate scenario');
 $('plot').innerHTML='<div id="k"></div><div class="plot" id="flowgraph">'+flowChart(v,false)+'</div><p>'+days+' days below zero. '+(f<0?'The plan covers all scheduled payments.':'At least '+fmt(-low)+' '+forecastUnit+' extra would cover the lowest balance.')+'</p>';tiles($('k'),[['First shortfall',f<0?'None':'Day '+f],['Lowest '+forecastUnit,fmt(low)],['Closing '+forecastUnit,fmt(v[90])]]);
 $('flowCSV').disabled=$('best').disabled=false;
 $('flowCSV').onclick=()=>save('forecast',[['Day','Movement '+forecastUnit,'Balance '+forecastUnit],...v.map((val,i)=>[i,(events[i]+(i===day?amt:0))/100,val])]);
 $('best').onclick=()=>{for(let t=90;t>0;t--)if(Math.min(...calc(t))>=0){$('day').value=t;refresh();$('safe').textContent='Day '+t+' is the latest date that avoids a negative daily closing balance.';return}$('safe').textContent='No receipt date covers every day. Reconsider the opening funds or the schedule.'}
}
for(let id of ['receipt','day','opening','plan'])$(id).oninput=refresh;
$('calc').onclick=refresh;
function example(d){setLink(false,'Workshop scenario. Choose Use current ledger to replace the example.');$('opening').value=26000;$('plan').value=initial;$('receipt').value=23000;$('day').value=d;refresh()}
$('reset').onclick=()=>example(18);$('early').onclick=()=>example(11);
function budget(){
 let k=+$('limit').value,j=$('scenario').selectedIndex,a=budgets[j].map(s=>s[k]),winner=a.indexOf(Math.max(...a));$('limitVal').textContent=k+' checks';
 $('budgetBars').innerHTML=a.map((n,i)=>'<div class="line"><b>'+methods[i]+'</b><span>'+n.toFixed(2)+' / '+k+'</span></div><div class="track"><b style="width:'+100*n/k+'%;background:'+['#202148','#3679bc','#5446ef'][i]+'"></b></div>').join('')+'<p>'+methods[winner]+' finds the most errors on average at this limit. Changing the review budget affects the shortlist only.</p>'
}

function result(){
 let t=$('results'),i=$('scenario').selectedIndex,b=studies[i],a=b.stats,r=a[0],h=a[2],diff=(h.rec-r.rec)*100;
 t.replaceChildren();let v=el('div','');tiles(v,[['Rule · false alerts',fmt(r.counts[1])],['Hybrid · false alerts',fmt(h.counts[1])],['Hybrid recall',pct(h.rec)],['Joint target',h.fpr<=r.fpr*.6&&diff>=-5?'Met':'Missed']]);t.append(v);
 let change=1-h.fpr/r.fpr;t.append(el('h2','What changed?'),el('p','The hybrid’s false-positive rate was '+pct(Math.abs(change))+(change>0?' lower':' higher')+' than the rule’s. Mean recall changed by '+diff.toFixed(2)+' percentage points. The paired 95% interval for the false-positive rate difference is '+((b.delta-b.width)*100).toFixed(2)+' to '+((b.delta+b.width)*100).toFixed(2)+' points.'));
 let g=el('div','');g.className='chartbox';g.append(el('small','Planted errors · Green caught / Vermilion missed'));
 for(let s of a){let [tp,fp,tn,fn]=s.counts;g.append(el('div',s.name+' · '+fmt(tp)+' caught / '+fmt(fn)+' missed'));let bar=el('div','');bar.className='track';bar.innerHTML='<b style="width:'+100*tp/(tp+fn)+'%"></b><b style="flex:1"></b>';g.append(bar)}t.append(g);
 let box=el('div','');box.className='scroll';table(box,[['Method','False alarms','FPR','Recall','Precision','F1','Mean ms'],...a.map(s=>[s.name,fmt(s.counts[1]),pct(s.fpr),pct(s.rec),pct(s.prec),pct(s.f1),s.ms.toFixed(3)])]);t.append(box,el('p','100 ledgers · 120,000 simulated payments. Counts are pooled. Rates are ledger averages. Timings depend on the device.'));$('raw').disabled=!b.rows;$('raw').textContent=b.rows?'Export 300 rows ':'Run to enable export';extraGraphs()
}
$('scenario').onchange=result;
$('run').onclick=()=>{let i=$('scenario').selectedIndex;$('run').disabled=$('scenario').disabled=true;$('run').textContent='Running…';setTimeout(()=>{try{studies[i]=bench(studies[i].fraction);result()}finally{$('run').disabled=$('scenario').disabled=false;$('run').textContent='Rerun this setting'}},60)};
$('raw').onclick=()=>{let b=studies[$('scenario').selectedIndex];save('trials_'+b.fraction,[['share','seed','method','threshold','tp','fp','tn','fn','fpr','recall','precision','f1','ms','chi_square','near_total','near_caught'],...b.rows.map(r=>[b.fraction,...r])])};
$('template').onclick=()=>save('quarter',parse(SMALL));let vals=[8,3,150,200,0];['Manual hours','Assisted hours','Hourly cost (MDL)','Monthly operating cost (MDL)','Verified recoveries (MDL)'].forEach((s,i)=>{let l=el('label',s+' '),b=el('input','');b.type='number';b.min=0;b.value=vals[i];b.oninput=()=>{vals[i]=b.valueAsNumber;calcCost()};l.append(b);$('econ').append(l,el('br',''))});
function calcCost(){let [m,a,r,c,v]=vals;
 const setup=['dev','setup','devRate'].map(id=>$(id).valueAsNumber);
 $('year').replaceChildren();$('yearText').textContent='';
 if([...setup,...vals].every(x=>Number.isFinite(x)&&x>=0)){
  let initial=(setup[0]+setup[1])*setup[2],monthly=(m-a)*r+v-c,full=initial+12*(a*r+c),net=monthly*12-initial;
  tiles($('year'),[['Setup + build MDL',fmt(initial)],['Full year cost MDL',fmt(full)],['Year 1 net MDL',fmt(net)],['Payback in months',monthly>0?fmt(initial/monthly):'None']]);
  $('yearText').textContent='Manual cost '+fmt(12*m*r)+' MDL per year. First-year return on total assisted cost '+(full?pct(net/full):'undefined')+'. This is a scenario, not a measured saving.'
 }else $('yearText').textContent='Use non-negative numbers for all costs and hours.';
if(vals.some(x=>!Number.isFinite(x)||x<0))return $('saving').textContent='Use non-negative numbers.';let net=(m-a)*r+v-c;tiles($('saving'),[['Monthly net MDL',fmt(net)],['Annualised MDL',fmt(net*12)],['Operating ROI',c?pct(net/c):'Undefined']]);$('saving').append(el('p',r?'Break-even time saved per month is '+fmt((c-v)*60/r)+' minutes.':'No hourly cost to offset.'))}
for(let id of ['dev','setup','devRate'])$(id).oninput=calcCost;
$('sample').click();$('calc').click();calcCost();result()
function extraGraphs(){
 const colors=['#172a27','#477C94','#b23e25'],labels=['Rule','Forest','Hybrid'];
 let i=$('scenario').selectedIndex,box=$('results'),art=el('article','');
 art.innerHTML='<h2>Compare the spending mix</h2><p>Each point represents 100 paired ledgers. The shaded column is the current selection. Choose a different setting above to update the results.</p><div id="twins"></div>';
 box.append(art);
 for(let [metric,max,title] of [['fpr',.3,'False positives / lower is better'],['rec',1,'Recall / higher is better']]){
 let group=el('div','');group.append(el('small',title));let x=[39,132,318],sy=v=>169-140*v/max;
 let svg='<svg viewBox="0 0 450 203" role="img" aria-label="'+title+'"><rect x="'+(x[i]-14)+'" y="12" width="28" height="162" fill="#e8e7db"/>';
 for(let v of [0,max/2,max])svg+='<path d="M37 '+sy(v)+'h284" stroke="#ccd0c5"/><text x="32" y="'+(sy(v)+4)+'" font-size="12" text-anchor="end">'+Math.round(v*100)+'%</text>';
 x.forEach((v,j)=>svg+='<text x="'+v+'" y="190" font-size="13" text-anchor="middle">'+[0,5,15][j]+'%</text>');
 colors.forEach((col,m)=>{let vals=studies.map(b=>b.stats[m][metric]);svg+='<polyline stroke="'+col+'" fill="none" stroke-width="2.2" points="'+vals.map((v,j)=>x[j]+','+sy(v)).join(' ')+'"/>';vals.forEach((v,j)=>svg+='<circle cx="'+x[j]+'" cy="'+sy(v)+'" r="3.7" fill="'+col+'"><title>'+labels[m]+' · '+pct(v)+'</title></circle>');svg+='<text x="327" y="'+(sy(vals[2])+4)+'" fill="'+col+'" font-size="13">'+labels[m]+' '+pct(vals[2])+'</text>'});
 group.insertAdjacentHTML('beforeend',svg+'</svg>');$('twins').append(group)
 }
 let q=el('article','');q.append(el('h2','How many payments can you check?'),el('p','Mean planted errors among the highest ranked payments across 100 ledgers. Every method gets the same number of checks. This comparison uses ranking, independent of fixed cutoffs.'));box.append(q);
 q.insertAdjacentHTML('beforeend','<label class="strip">Review limit<input id="limit" min="5" max="100" value="50" step="5" type="range"><span id="limitVal" class="badge blue"></span></label><div id="budgetBars"></div>');$('limit').oninput=budget;budget();box.prepend(q);
 let latency=el('article','');latency.append(el('h2','Scoring time per ledger'),el('p','Mean milliseconds across 100 ledgers of 1,200 rows. Includes model scoring only. Rerun to measure this device.'));
 let peak=Math.max(0.000001,...studies[i].stats.map(m=>m.ms));
 for(let m of studies[i].stats){let bar=el('div',''),fill=el('b','');bar.className='track';fill.style.width=m.ms/peak*100+'%';fill.style.background='#3531da';bar.append(fill);latency.append(el('strong',m.name+' · '+m.ms.toFixed(5)+' ms'),bar)}
 box.append(latency);
}
function digitChart(d){
 let c=$('chart'),p=el('div',''),mx=Math.max(...d.expected,...d.counts)*1.1;
 p.className='scroll';let s='<svg style="min-width:630px;width:100%" viewBox="0 0 960 207" role="img" aria-label="All 90 observed and expected digit pairs">',points=[];
 d.counts.forEach((v,i)=>{let x=22+10.2*i,h=144*v/mx;points.push(x+','+(158-144*d.expected[i]/mx));s+='<rect x="'+(x-3.3)+'" width="6.6" y="'+(158-h)+'" height="'+h+'" fill="'+(d.residual[i]>=3?'#b23e25':'#126b66')+'"><title>Prefix '+(10+i)+' · '+v+' observed / '+fmt(d.expected[i])+' expected</title></rect>';if(i%10==0||i==89)s+='<text x="'+x+'" y="179" font-size="12" text-anchor="middle">'+(10+i)+'</text>'});
 p.innerHTML=s+'<polyline stroke="#172a27" stroke-width="2" fill="none" points="'+points.join(' ')+'"/></svg>';c.prepend(p);c.prepend(el('small','Observed count by prefix · Dark curve = expected · Red = residual ≥ 3'))
}

function pairTool(){
 
 if(!modelView)return;
 let v=el('div',''),name=el('label','Explore a digit pair'),num=el('input',''),btn=el('button','View payments'),out=el('p','');
 v.className='tint';num.type='range';num.min=10;num.max=99;num.value=99;name.append(num);v.append(name,out,btn);$('chart').prepend(v);
 function explain(){let i=+num.value-10,d=modelView.d;out.textContent='Prefix '+num.value+' · '+d.counts[i]+' observed · '+fmt(d.expected[i])+' expected · Residual '+d.residual[i].toFixed(2);btn.textContent='View '+d.counts[i]+' payments';btn.disabled=!d.counts[i]}
 num.oninput=explain;explain();
 btn.onclick=()=>{$('search').value='prefix:'+num.value;$('filter').selectedIndex=1;shown=25;draw();$('review').scrollIntoView()}
}
$('large').addEventListener('click',()=>$('digitsPanel').scrollIntoView());
$('sample').addEventListener('click',()=>window.scrollTo(0,0));
