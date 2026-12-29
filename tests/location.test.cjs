const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(require('node:path').join(__dirname,'..'));
const gaon=fs.readFileSync('gaon-studio.js','utf8');
const places=vm.runInNewContext(gaon.match(/const places=(\[[^\n]+\]);/)[1]);
const kinds=Object.fromEntries(places.map((name,i)=>['gaon_v1_'+i,'🎨 '+name+' · 2D']));
Object.assign(kinds,{village:'🌞 गाँव (दिन)',b_river_bridge:'गाँव की नदी पर लकड़ी का पुल',b_wheat_lane:'खेतों के बीच गाँव की पगडंडी',office:'दफ्तर'});
const src=fs.readFileSync('story-video.js','utf8');
const code=src.slice(src.indexOf(' const sets17='),src.indexOf(' el("work-form").addEventListener("submit"',src.indexOf(' function stage17(')));
assert(code.includes('function stage17'));
const ctx=vm.createContext({SVSBg:{KINDS:kinds},places11:new Map([['paint-qa-0',{}]]),structuredClone});
vm.runInContext(code+'\nthis.resolve=villagePlace17;this.stage=stage17;',ctx);
let n=0;
for(const [index,place] of places.entries()){
 assert.equal(ctx.resolve(place,kinds,'village'),'gaon_v1_'+index,place);n++;
}
for(const [place,expected] of [
 ['गाँव',0],['गांव',0],['आँगन',0],['आंगन',0],['घर के बाहर',0],['गाँव (दिन)',0],
 ['बरसात का गाँव',31],['बारिश वाला गांव',31],['बारिश की गली',31],['बर्फीला गाँव',29],
 ['रात का गाँव',6],['गांव (रात)',6],['जंगल',7],['रात का जंगल',20],['पुल',22],
 ['नदी पर पुल','b_river_bridge'],['गाँव की नदी पर लकड़ी का पुल','b_river_bridge'],
 ['गेहूँ की पगडंडी','b_wheat_lane'],['रसोई',9],['स्कूल',10],['कक्षा',16],['दरबार',12],['शादी का मंडप',25],
 ['अज्ञात स्थान','office'],['गाँव का कुआँ',5],['  घर   का आँगन  ',0],['गाँव में बारिश',31]
]){assert.equal(ctx.resolve(place,kinds,'office'),typeof expected==='number'?'gaon_v1_'+expected:expected,place);n++;}
const doc=()=>({cast:[],scenes:['गाँव','बरसात का गाँव','रसोई','बर्फीला गाँव','नदी पर पुल'].map(location=>({location,lines:[],layers:[{kind:'bg',proc:'village',name:'गाँव'}]}))});
const a=doc();ctx.stage(a,'village',{uid:()=>''},false);
assert.deepEqual(a.scenes.map(x=>x.layers[0].proc),['gaon_v1_0','gaon_v1_31','gaon_v1_9','gaon_v1_29','b_river_bridge']);
const b=doc();ctx.stage(b,'paint-qa-0',{uid:()=>''},false);
assert(b.scenes.every(x=>x.layers[0].proc==='village'),'explicit image override stays untouched for install11');
const c={cast:[],scenes:[{lines:[{text:'गाँव में बारिश हो रही है'}],layers:[{kind:'bg',proc:'village',name:'गाँव'}]}]};
ctx.stage(c,'village',{uid:()=>''},false);
assert.equal(c.scenes[0].layers[0].proc,'gaon_v1_31');
console.log(n+' label and alias checks; three stage adapter regressions passed; chosen picture precedence preserved');
