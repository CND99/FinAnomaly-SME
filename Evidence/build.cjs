// Run from the Evidence directory, using the supplied frozen inputs.
const fs=require('node:fs'),read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').replaceAll('\r','');
let t=read('template.html');
for(const [marker,file] of [['ENGINE','engine.js'],['CONTEXT','context.js'],['UI','interface.js']]){
 if(!t.includes('/* '+marker+' */'))throw Error('Missing '+marker);
 t=t.replace('/* '+marker+' */',()=>read(file));
}
fs.writeFileSync('../FinAnomaly SME.html',t);

