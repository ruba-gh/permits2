const assert=require('node:assert/strict'),{debt}=require('../evidence.js');
const base={debt:'yes',normal:'yes',runaway:'no',ownership:'no',party:'source',transfer:'2026-10-01',debtStart:'2026-01-01',debtEnd:'2026-06-30',paidStart:'2025-12-01',paidEnd:'2026-12-01',backend:'qiwa',coverage:'same',claim:'2400',amount:'2400'};
const cases=[
['matching paid period and Qiwa',base,'wp055'],
['old debt not covered',{...base,debtStart:'2025-01-01'},'review'],
['partial paid overlap',{...base,paidStart:'2026-04-01'},'review'],
['debt absent',{...base,debt:'no'},'no-debt'],
['runaway confirmed',{...base,runaway:'yes'},'other'],
['ownership confirmed',{...base,ownership:'yes'},'other'],
['amount mismatch',{...base,claim:'2401'},'conflict'],
['uncertain source',{...base,party:''},'missing'],
['destination is not source',{...base,party:'destination'},'review'],
['no Qiwa proof',{...base,backend:''},'review'],
['same worker not confirmed',{...base,coverage:''},'review'],
['end matches transfer boundary',{...base,paidEnd:base.transfer},'review'],
['invalid date',{...base,paidEnd:'2026-02-30'},'conflict'],
['uncovered debt does not prove correctness',{...base,paidEnd:'2025-12-31'},'review'],
['no claim amount',{...base,claim:''},'review'],
['future debt not WP055',{...base,debtEnd:'2026-11-01'},'review']
];for(const [name,f,kind] of cases){assert.equal(debt(f).kind,kind,name);console.log('PASS',name)}console.log(cases.length,'checks passed')
global.window={};require('../knowledge.js');const tpl=window.KNOWLEDGE.templates['T-04'].text;const generated=require('../evidence.js').fillLinkTemplate(tpl,'2027-03-01','2027-03-01');assert.equal(generated,tpl.replace(/تاريخ 0/g,'تاريخ 01-03-2027'));assert(!generated.includes('تاريخ 0 '));console.log('PASS both T-04 date placeholders substituted independently')
