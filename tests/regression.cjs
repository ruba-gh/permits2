/* Run: node tests/regression.cjs [path/to/baseline]
   No customer data; all inputs below are synthetic verification fixtures. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.argv[2]?path.resolve(process.argv[2]):null;
let passed=0;function test(name,fn){fn();passed++;console.log('PASS '+name)}
function runtime(dir){const vals={};const nodes=new Proxy({}, {get(o,id){return o[id]||(o[id]={value:'',checked:false})}});const context=vm.createContext({window:{},document:{getElementById:id=>nodes[id]},console});vm.runInContext(fs.readFileSync(path.join(dir,'knowledge.js'),'utf8'),context);const code=fs.readFileSync(path.join(dir,'app.js'),'utf8');vm.runInContext(code.slice(0,code.indexOf("$('category').innerHTML=opts")),context);return {nodes,context,set(input){for(const key of Object.keys(nodes)){nodes[key].value='';nodes[key].checked=false}for(const [key,v] of Object.entries(input)){nodes[key].value=v}nodes.aligned.checked=true},ev(input){this.set(input);return JSON.parse(JSON.stringify(vm.runInContext('evaluate()',context)))},run(code){return vm.runInContext(code,context)}}}
const cur=runtime(root), orig=base?runtime(base):null;
const k=cur.context.window.KNOWLEDGE;
test('65 original IDs, 37 templates, 22 queries',()=>{assert.equal(k.rows.length,65);assert.equal(new Set(k.rows.map(r=>r.id)).size,65);assert.equal(Object.keys(k.templates).length,37);assert.equal(k.queries.length,22)});
if(base)test('byte-exact unchanged knowledge, engine and original stylesheet',()=>{for(const f of ['knowledge.js','app.js','style.css'])assert.deepEqual(fs.readFileSync(path.join(root,f)),fs.readFileSync(path.join(base,f)))});
const dates={category:'LINK',wp:'2027-12-31',iq:'2027-12-31',asof:'2026-12-20'};
const fixtures=[
['equal active',dates,'NO_TECHNICAL_ISSUE'],['equal expired',{...dates,asof:'2028-01-01'},'HUMAN_REVIEW'],
['link missing',{...dates,iq:''},'NEED_INPUT'],['link validate needed',{...dates,iq:'2027-06-30'},'NEED_INPUT'],
['link NIC 3 to 6',{...dates,iq:'2027-06-30',validate:'active',nicStart:'2027-06-30',nicEnd:'2027-12-31',nicDuration:'3',span:'yes',duplicate:'no'},'RECOMMEND_SHEET'],
['link NIC 6',{...dates,iq:'2027-06-30',validate:'active',nicStart:'2027-06-30',nicEnd:'2027-12-31',nicDuration:'6',span:'yes'},'RECOMMEND_REPLY'],
['link duplicate',{...dates,iq:'2027-06-30',validate:'active',nicStart:'2027-06-30',nicEnd:'2027-12-31',nicDuration:'3',span:'yes',duplicate:'yes'},'HUMAN_REVIEW'],
['link debt exact',{...dates,iq:'2027-09-30',wp:'2027-12-30',validate:'periods',debt:'yes',duplicate:'no'},'RECOMMEND_SHEET'],
['link debt rounded boundary',{...dates,iq:'2027-01-01',wp:'2027-03-29',validate:'periods',debt:'yes'},'HUMAN_REVIEW'],
['debt correct',{category:'DEBT',debt:'yes',normal:'yes',runaway:'no',ownership:'no',correct:'yes',wrong:'no'},'RECOMMEND_REPLY'],
['debt wrong',{category:'DEBT',debt:'yes',normal:'yes',runaway:'no',ownership:'no',correct:'no',wrong:'yes'},'RECOMMEND_ESCALATION'],
['debt conflict',{category:'DEBT',debt:'yes',normal:'yes',runaway:'no',ownership:'no',correct:'yes',wrong:'yes'},'HUMAN_REVIEW'],
['debt absent',{category:'DEBT',debt:'no'},'HUMAN_REVIEW'],
['exit wrong',{category:'EXIT',worker:'yes',debt:'yes',wrong:'yes'},'RECOMMEND_ESCALATION'],
['exit paid',{category:'EXIT',worker:'yes',debt:'yes',wrong:'no',paid:'yes'},'HUMAN_REVIEW'],
['exit no worker',{category:'EXIT',worker:'no',est:'yes'},'MISSING_APPROVED_TEXT'],
['exit future',{category:'EXIT',worker:'yes',debt:'yes',wrong:'no',paid:'no',future:'yes'},'RECOMMEND_ESCALATION'],
['debt payment no data',{category:'DPAY',dpay:'noData'},'RECOMMEND_REPLY'],
['debt payment waiting',{category:'DPAY',dpay:'waiting'},'WAITING_PAYMENT'],
['Yemen outside window',{category:'YEMEN',yemeni:'yes',transfer:'2026-12-11'},'RECOMMEND_REPLY'],
['Yemen within window',{category:'YEMEN',yemeni:'yes',before:'yes',transfer:'2026-11-15',renew:'2026-11-20',debt:'yes'},'RECOMMEND_REPLY'],
['Yemen nonmatching nationality',{category:'YEMEN',yemeni:'no'},'HUMAN_REVIEW'],
['levy reference matching',{category:'LEVY',reference:'wp',referenceDate:'2026-07-01',calcDate:'2026-07-01',same:'yes',special:'yes'},'RECOMMEND_REPLY'],
['levy reference mismatch',{category:'LEVY',reference:'wp',referenceDate:'2026-07-01',calcDate:'2026-07-02',same:'yes',special:'yes'},'HUMAN_REVIEW'],
['levy plus 91',{category:'LEVY',reference:'entry',referenceDate:'2026-01-01',calcDate:'2026-04-02',same:'yes',special:'yes'},'RECOMMEND_REPLY'],
['levy C13',{category:'LEVY',reference:'max',referenceDate:'2026-05-01',calcDate:'2026-05-01',wp:'2026-04-01',quarter:'2026-03-01',transfer:'2026-05-01',same:'yes',special:'yes'},'HUMAN_REVIEW'],
['violation confirmed',{category:'VIO',violation:'yes',referenceDate:'2026-04-02'},'RECOMMEND_REPLY'],
['violation not proven',{category:'VIO',violation:'no',referenceDate:'2026-04-02'},'HUMAN_REVIEW'],
['runaway',{category:'RUNAWAY',debt:'yes',runaway:'yes',active:'yes'},'HUMAN_REVIEW'],
['ownership',{category:'OWNERSHIP',debt:'yes',ownership:'yes'},'HUMAN_REVIEW']
];
for(const [name,input,status] of fixtures)test(name,()=>{let r=cur.ev(input);assert.equal(r.status,status);if(orig)assert.deepEqual(r,orig.ev(input))});
test('exact unchanged T04 substitution',()=>assert.equal(cur.ev(dates).template,k.templates['T-04'].text.replace('تاريخ 0','تاريخ 31-12-2027').replace('تاريخ 0','تاريخ 31-12-2027')));
test('date formats ambiguity, leap day, invalid dates',()=>{assert.equal(cur.run("iso(date('2026-04-03'))"),'2026-04-03');assert.equal(cur.run("iso(date('03/04/2026','dmy'))"),'2026-04-03');assert.throws(()=>cur.run("date('03/04/2026')"),/ملتبس/);assert.throws(()=>cur.run("date('2026-02-30')"),/غير صالح/);assert.equal(cur.run("iso(date('29-02-2024'))"),'2024-02-29')});
test('signed calendar gap and month clamp',()=>{assert.equal(cur.run("gap(date('2026-01-31'),date('2026-02-28')).months"),1);assert.equal(cur.run("gap(date('2026-02-28'),date('2026-01-31')).days"),-28)});
const ux=fs.readFileSync(path.join(root,'ux.js'),'utf8');
cur.run("const by=$;const has=id=>!!val(id);const get=val;const syncDate=()=>{};"+ux.slice(ux.indexOf('function activePlan()'),ux.indexOf('function resetField(')));
function plan(input){cur.set(input);return JSON.parse(JSON.stringify(cur.run('activePlan()')))}
test('equal dates hide Validate/debt/NIC',()=>assert.deepEqual(plan(dates).ids,['wp','iq']));
test('missing Validate shown after dates',()=>assert.deepEqual(plan({...dates,iq:'2027-06-30'}).ids,['wp','iq','validate']));
test('active Validate shows NIC but not debt',()=>assert.deepEqual(plan({...dates,iq:'2027-06-30',validate:'active'}).ids,['wp','iq','validate','nicStart','nicEnd','nicDuration']));
test('period options ask debt before NIC',()=>assert.deepEqual(plan({...dates,iq:'2027-06-30',validate:'periods'}).ids,['wp','iq','validate','debt']));
test('duplicate conditional only when confirmed sheet candidate',()=>{assert.ok(plan(fixtures[4][1]).ids.includes('duplicate'));assert.ok(!plan(fixtures[5][1]).ids.includes('duplicate'))});
test('no confirmed debt hides transfer checks',()=>assert.deepEqual(plan({category:'DEBT',debt:'no'}).ids,['debt']));
test('exit wrong established hides paid/future',()=>assert.deepEqual(plan(fixtures[13][1]).ids,['worker','debt','wrong']));
test('Yemen outside window hides later eligibility checks',()=>assert.deepEqual(plan({category:'YEMEN',yemeni:'yes',before:'yes',transfer:'2026-12-11'}).ids,['yemeni','before','transfer']));
test('C13 uses the same max date and not new entitlement',()=>{const p=plan(fixtures[25][1]);assert.ok(p.ids.includes('wp'));assert.equal(cur.nodes.referenceDate.value,'2026-05-01')});
test('no customer data storage changed',()=>{assert.ok(!/localStorage\.setItem\([^,]*(?:description|paste|iqama)/i.test(ux));assert.ok(ux.includes("writePref('l2compact'"));assert.ok(ux.includes("writePref('l2navcollapsed'"))});
console.log('TOTAL: '+passed+' checks passed. Browser rendering/clipboard require real-browser acceptance.');

