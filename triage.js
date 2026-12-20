/* Routing suggestions only: the existing decision engine remains authoritative. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.L2Triage=api})(typeof window==='object'?window:globalThis,()=>{
'use strict';
const symptoms={
money:{label:'اعتراض على مبلغ أو رسوم',paths:['DEBT','LEVY']},
link:{label:'تعذر تجديد الإقامة بعد سداد الرخصة',paths:['LINK']},
payment:{label:'مشكلة رقم سداد أو انعكاس الدفع',paths:['PAY','DPAY']},
renew:{label:'تعذر إصدار أو تجديد رخصة العمل',paths:['RENEW']},
indicator:{label:'الرخصة تظهر منتهية رغم السريان',paths:['INDICATOR']},
initiative:{label:'طلب إعفاء أو مبادرة',paths:['EXEMPT','YEMEN']},
exit:{label:'مطالبة مرتبطة بالخروج النهائي',paths:['EXIT']},
details:{label:'طلب تفاصيل دين أو رقم سداده',paths:['DETAIL']},
violation:{label:'اختلاف مدد التجديد',paths:['VIO','LINK']},
court:{label:'طلب متعلق بحكم قضائي',paths:['COURT']},
other:{label:'غير واضح / مشكلة أخرى',paths:[]}
};
const debtPaths=['DEBT','DETAIL','RUNAWAY','OWNERSHIP','EXIT'];
const types={normal:['DEBT','نقل عادي مثبت (دون تغيب أو ملكية)'],runaway:['RUNAWAY','تغيب مثبت وقت النقل'],ownership:['OWNERSHIP','نقل ملكية مثبت'],exit:['EXIT','سجل خروج نهائي مطابق']};
function diagnose(input={}){
const s=new Set(input.symptoms||[]),src=input.source||'',type=input.debtType||'',current=input.current||'',f=input.facts||{},poss=new Map(),blocked=new Map();
const add=(id,reason)=>{if(!poss.has(id))poss.set(id,[]);if(!poss.get(id).includes(reason))poss.get(id).push(reason)};
const block=(id,reason)=>blocked.set(id,reason);
for(const key of s){const symptom=symptoms[key];if(symptom)for(const c of symptom.paths)add(c,'المشكلة الظاهرة: '+symptom.label)}
if(src==='calcOnly'){add('LEVY','الرسوم في Calculate مع غياب سجل دين لنفس المطالبة');for(const id of debtPaths)block(id,'لا يوجد سجل دين مثبت لنفس المطالبة، والرسوم ظاهرة في Calculate. راجعي مسار المقابل المالي.')}
else if(src==='calcUnknown'){add('LEVY','رسوم في Calculate؛ نتيجة المديونيات غير محسومة');if(s.has('money'))add('DEBT','يلزم التحقق من سجل الدين قبل استبعاده')}
else if(src==='debt'||src==='both'){if(src==='both')add('LEVY','رسوم Calculate ومطالبة دين منفصلتان؛ افحصي كل واحدة');if(types[type]){const [id,reason]=types[type];add(id,reason);for(const other of ['DEBT','RUNAWAY','OWNERSHIP','EXIT'])if(other!==id)block(other,'نوع سجل الدين المحدد: '+reason+'؛ اختاري المسار الموافق أو أعيدي تحديد السجل.')}else{add('DEBT','سجل دين موجود؛ حددي النوع');add('DETAIL','يمكن فحص تفاصيل سجل الدين إذا كانت مطلوبة')}}
if(current==='DEBT'||current==='DETAIL'){
if(f.ownership==='yes')add('OWNERSHIP','Transfer Ownership مثبت في بيانات المسار الحالي');
if(f.runaway==='yes')add('RUNAWAY','التغيب وقت النقل مثبت في بيانات المسار الحالي');
if(f.debt==='no'&&src!=='calcOnly')add('LEVY','لا دين مثبت هنا؛ تحققي هل المطالبة متأخرات في Calculate');
}
if(current==='LEVY'&&f.debt==='yes')add('DEBT','ظهر دين أيضًا؛ افصلي المطالبة عن رسوم Calculate وحددي نوع الدين');
const discrepancies=[];
if(src==='calcOnly'&&f.debt==='yes'&&debtPaths.includes(current))discrepancies.push('نتيجة الدين في المسار الحالي تخالف مصدر المطالبة المختار. تحققي من أن النتيجتين تخصان المطالبة نفسها.');
if((src==='debt'||src==='both')&&f.debt==='no'&&debtPaths.includes(current))discrepancies.push('تم اختيار سجل دين موجود، لكن نتيجة التحقق في المسار الحالي لا تثبته.');
if(current==='DEBT'||current==='DETAIL'){if(f.ownership==='yes'&&f.runaway==='yes')discrepancies.push('ظهر التغيب ونقل الملكية معًا؛ لا يمكن اختيار النقل العادي دون حسم سياق السجل.')}
if(current&&blocked.has(current))discrepancies.unshift(blocked.get(current));
for(const id of blocked.keys())poss.delete(id);
const candidates=[...poss].map(([id,reasons])=>({id,reasons}));
return {candidates,blocked:[...blocked].map(([id,reason])=>({id,reason})),conflict:discrepancies.join(' ')};
}
return {symptoms,types,diagnose};
});
