const assert=require('node:assert/strict'),{diagnose}=require('../triage.js');
const ids=d=>d.candidates.map(x=>x.id);
let n=0;function t(label,f){f();n++;console.log('PASS '+label)}
t('unknown stays unknown',()=>assert.deepEqual(ids(diagnose()),[]));
t('complaint is not confirmation',()=>{const d=diagnose({symptoms:['money'],current:'DEBT'});assert.ok(ids(d).includes('LEVY'));assert.equal(d.conflict,'')});
t('calc plus confirmed absence blocks same-claim debt',()=>{const d=diagnose({symptoms:['money'],source:'calcOnly',current:'DEBT'});assert.ok(ids(d).includes('LEVY'));assert.ok(!ids(d).includes('DEBT'));assert.ok(d.conflict)});
t('calc without debt check does not rule out debt',()=>{const d=diagnose({symptoms:['money'],source:'calcUnknown',current:'DEBT'});assert.ok(ids(d).includes('DEBT'));assert.equal(d.conflict,'')});
t('both financial components preserved',()=>{const d=diagnose({symptoms:['money'],source:'both',debtType:'normal',current:'LEVY'});assert.ok(ids(d).includes('LEVY')&&ids(d).includes('DEBT'));assert.equal(d.conflict,'')});
t('runaway evidence redirects ordinary debt',()=>{const d=diagnose({symptoms:['money'],source:'debt',debtType:'runaway',current:'DEBT'});assert.ok(ids(d).includes('RUNAWAY'));assert.ok(d.conflict)});
t('ownership evidence redirects ordinary debt',()=>{const d=diagnose({current:'DEBT',facts:{ownership:'yes'}});assert.ok(ids(d).includes('OWNERSHIP'))});
t('unverified debt type does not block final exit',()=>assert.equal(diagnose({source:'debt',current:'EXIT'}).conflict,''));
t('multiple complaints keep separate paths',()=>{const d=diagnose({symptoms:['money','link'],source:'both',debtType:'mixed'});assert.ok(['DEBT','LEVY','LINK'].every(c=>ids(d).includes(c)))});
t('contradictory current query blocks decision',()=>assert.ok(diagnose({source:'debt',debtType:'normal',current:'DEBT',facts:{debt:'no'}}).conflict));
t('no debt alone cannot prove levy',()=>{const d=diagnose({current:'DEBT',facts:{debt:'no'}});assert.ok(d.candidates.find(x=>x.id==='LEVY').reasons[0].includes('تحققي'));assert.equal(d.conflict,'')});
t('link can coexist with financial complaint',()=>assert.equal(diagnose({symptoms:['money','link'],source:'calcOnly',current:'LINK'}).conflict,''));
t('details remains possible for different debt types',()=>assert.equal(diagnose({source:'debt',debtType:'exit',current:'DETAIL'}).conflict,''));
console.log(n+' tests passed');
