/* Evidence-first form adapter. Approved texts remain in knowledge.js. */
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./conversation-rules.js'):root.L2Conversation,
    typeof module==='object'&&module.exports?require('./evidence.js'):root.L2Evidence);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.L2Workspace=api;
})(typeof window==='object'?window:globalThis,(C,E)=>{
'use strict';
const exists=v=>v!==undefined&&v!==null&&v!=='';
const eq=C.amountEqual, dt=C.printDate;
const addDay=d=>dateInput(d)?new Date(Date.parse(d+'T00:00:00Z')+86400000).toISOString().slice(0,10):'';
const daysBetween=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const dateMatches=(actual,ref)=>!!ref&&(actual===ref||actual===addDay(ref));
function calendarGap(start,end){
 if(!dateInput(start)||!dateInput(end))return null;
 const [a,b]=start<=end?[start,end]:[end,start];
 const x=new Date(a+'T00:00:00Z'),y=new Date(b+'T00:00:00Z');
 let months=(y.getUTCFullYear()-x.getUTCFullYear())*12+y.getUTCMonth()-x.getUTCMonth();
 const plus=n=>{const d=new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+n,1));d.setUTCDate(Math.min(x.getUTCDate(),new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return d.toISOString().slice(0,10)};
 if(plus(months)>b)months--;const days=daysBetween(plus(months),b);
 return {months,days,totalDays:daysBetween(a,b),roundedQuarter:Math.ceil((months+(days>0?1:0))/3)*3};
}
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
const clean=s=>String(s??'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[\u200e\u200f\u202a-\u202e]/g,'');
function dateInput(raw){
 const text=clean(raw).trim();
 const m=text.match(/^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4})(?:[T ]\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:\s*(?:AM|PM|Z|[+-]\d{2}:?\d{2}))?)?$/i);
 if(!m)return '';
 const normal=C.dateValue(m[1]);
 if(normal)return normal;
 const us=m[1].match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
 return us&&+us[1]<=12&&+us[2]>12?C.dateValue(us[3]+'-'+us[1]+'-'+us[2]):'';
}
function parsePeriod(raw){
 const text=clean(raw).trim();
 if(!text)return {start:'',end:''};
 const tokens=text.match(/(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4})(?:[T ]\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:\s*(?:AM|PM|Z|[+-]\d{2}:?\d{2}))?)?/gi)||[];
 if(tokens.length<1||tokens.length>2)return {error:'ألصقي تاريخ البداية والنهاية، أو النهاية فقط.'};
 const dates=tokens.map(dateInput);
 if(dates.some(d=>!d))return {error:'يوجد تاريخ غير صالح.'};
 if(dates.length===2&&dates[0]>dates[1])return {error:'البداية بعد النهاية. راجعي ترتيب العمودين.'};
 return {start:dates.length===2?dates[0]:'',end:dates.at(-1)};
}
function parseNIC(raw){
 if(!String(raw??'').trim())return {values:{}};
 const values={},conflicts=new Set(),invalid=new Set();
 const keys={workpermitstartdateg:'nicStart',workpermitenddateg:'nicEnd',workpermitduration:'nicDuration'};
 function walk(obj,depth=0){
  if(depth>16||obj==null)return;
  if(typeof obj==='string'&&/^\s*[\[{]/.test(obj)){try{walk(JSON.parse(obj),depth+1)}catch{};return}
  if(typeof obj!=='object')return;
  for(const [key,val] of Object.entries(obj)){
   const k=keys[key.replace(/[^a-z]/gi,'').toLowerCase()];
   if(k){
    const value=k==='nicDuration'?(String(val??'').trim()&&Number.isInteger(Number(clean(val)))&&Number(clean(val))>0?Number(clean(val)):null):dateInput(val);
    if(!value){invalid.add(k);continue}
    if(exists(values[k])&&values[k]!==value)conflicts.add(k);
    else values[k]=value;
   } else walk(val,depth+1);
  }
 }
 try{walk(JSON.parse(raw));}catch{return {values:{},error:'JSON غير صالح. ألصقي رد NICResponse كاملًا أو أدخلي القيم يدويًا.'}}
 if(conflicts.size)return {values:{},error:'يوجد أكثر من رخصة بقيم مختلفة في الرد. اختاري السجل المعني يدويًا.'};
 if(invalid.size)return {values:{},error:'يوجد تاريخ أو مدة غير صالحة في الرد. راجعي السجل المعني.'};
 if(!Object.keys(values).length)return {values:{},error:'لم أجد حقول workPermitStartDateG / workPermitEndDateG / workPermitDuration.'};
 if(values.nicStart&&values.nicEnd&&values.nicStart>values.nicEnd)return {values:{},error:'بداية الرخصة في الداخلية بعد نهايتها.'};
 return {values};
}
const sixMonths=(start,end)=>{
 if(!start||!end||start>end)return false;
 const a=new Date(start+'T00:00:00Z'),b=new Date(end+'T00:00:00Z');
 // Confirmed six-month permit examples span 178–184 days, with matching NIC dates required by caller.
 const duration=(b-a)/86400000;
 return duration>=178&&duration<=184;
};
const overlaps=(a,b,c,d)=>a&&b&&c&&d&&a<=d&&b>=c;
function analyze(f={},templates={}){
 f={...f};
 // No Data is not an assertion that a quarter does not exist. The UI sets quarterStatus when a date is entered.
 if(f.debt==='none'&&f.quarterStatus!=='found'){delete f.quarterDate;delete f.otherQuarterDate;}
 if(f.quarterStatus==='none'){delete f.quarterDate;delete f.otherQuarterDate;}
 const quarters=[f.quarterDate,f.otherQuarterDate].filter(Boolean).sort();
 if(f.debt==='zero')delete f.debtAmount;
 const detected=C.detectIntent(f.description||'');
 // A date is also evidence that the quarter exists, even when the debt query has no balance.
 const intent=f.intentOverride||(detected!=='unknown'?detected:
   f.debtType==='finalExit'||f.exit==='found'?'exit':
   f.validate?'link':
   f.calcDate?'levy':
   f.debt==='found'?'debt':'unknown');
 const done=(kind,title,description,extra={})=>({kind,title,description,...extra});
 const ask=(title,description,missing,extra={})=>done('need',title,description,{missing,...extra});
 const reply=(id,ref,title,description,extra={})=>done('ready',title,description,{rule:id,reply:templates[id]?.text?.replace('()',ref?'('+dt(ref)+')':'()')||null,...extra});
 const review=(title,description,route,extra={})=>done('review',title,description,{route,...extra});
 const need=(keys,title,description,extra={})=>ask(title,description,keys.filter(k=>!exists(f[k])),extra);
 const isFinancial=['levy','debt','yemen'].includes(intent)||exists(f.claimAmount)||exists(f.debt)||exists(f.calcAmount)||exists(f.wp);
 const debtMatch=f.debt==='found'&&f.claimSource!=='levy'&&(eq(f.claimAmount,f.debtAmount)||f.claimSource==='debt'||intent==='debt'&&!exists(f.claimAmount));
 const conflictingDebt=f.debt==='found'&&exists(f.claimAmount)&&exists(f.debtAmount)&&!eq(f.claimAmount,f.debtAmount);
 const chargePossible=['none','zero'].includes(f.debt)||f.debt==='found'&&(
  f.claimSource==='levy'||conflictingDebt||intent==='levy'||intent==='yemen');
 const allowCalc=intent!=='exit'&&intent!=='link'&&chargePossible;
 const financial={showCalc:allowCalc};
 if(!f.description&&!f.intentOverride&&!isFinancial)return ask('بانتظار بيانات التذكرة','أدخلي شكوى العميل ونتائج الكويريات بالترتيب.', ['description']);
 if(intent==='exit'){
   const exit={showExit:true,route:'EXIT'};
   if(f.debt==='none'&&f.exit==='none'&&f.robo==='none')return done('review','اطلبي رقم المنشأة الصحيح','لم تظهر مديونية في كويريات المنشأة أو الخروج النهائي أو Robo Agent. اطلبي رقم المنشأة الصحيح أو صورة الفاتورة المحددة.',{...exit,next:'استكمال البيانات · لا External'});
   if(f.debt==='found'){
    if(!f.paymentStatus)return need(['paymentStatus'],'مديونية خروج نهائي','شيكي رقم السداد في كويري الدفع، وليس حالة رخصة العمل.',exit);
    if(f.paymentStatus==='paid'||f.paymentStatus==='rejected'&&f.paymentProof==='yes')return done('review','تحقق من سداد المديونية','حالة السداد '+f.paymentStatus+'؛ لا تخلطي بين حالة الرخصة والديْن.',{...exit,next:'External · Save · تحقق_مديونيه',workNotes:'مديونية خروج نهائي، حالة السداد '+f.paymentStatus+'. يرجى التحقق من حالة المديونية والسداد.\nتحقق_مديونيه'});
    if(f.paymentStatus==='rejected'&&!f.paymentProof)return need(['paymentProof'],'رقم السداد Rejected','هل يوجد إثبات سداد مطابق لنفس الرقم؟',exit);
    if(f.lastExit&&f.paidEnd&&f.lastExit<f.paidEnd&&f.outside==='yes')return review('مديونية خروج نهائي تحتاج تحقق','العامل غادر قبل انتهاء آخر رخصة مدفوعة بـ '+daysBetween(f.lastExit,f.paidEnd)+' يوم؛ المديونية موجودة ولا تُعد مدفوعة بمجرد دفع الرخصة.','EXIT',{...exit,next:'External · Save · تحقق_مديونيه',workNotes:'مديونية خروج نهائي والعامل غادر المملكة قبل انتهاء آخر رخصة عمل مدفوعة. حالة السداد: '+f.paymentStatus+'. يرجى التحقق من صحة المديونية.\nتحقق_مديونيه'});
   }
   const r=C.diagnose({...f,intent},templates);
   return {...r,route:'EXIT',missing:r.ask?[r.ask]:[],showExit:true};
 }
 if(intent==='link'){
   const link={showLink:true,route:'LINK'};
   if(!exists(f.wp))return need(['wp'],'ربط الرخصة بالإقامة','تحققي من أحدث رخصة Paid.',link);
   if(f.wp!=='paid')return review('ربط الرخصة — لا توجد Paid مؤكدة','راجعي حالة الرخص في المسار التفصيلي.','LINK',link);
   if(!exists(f.paidEnd)||!exists(f.iqamaEnd))return need(['paidEnd','iqamaEnd'],'ربط الرخصة بالإقامة','أدخلي نهاية أحدث Paid وانتهاء الإقامة.',link);
   const w=f.paidEnd,i=f.iqamaEnd,as=f.asof||new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
   const days=Math.round((Date.parse(w)-Date.parse(i))/86400000);
   const previousNote=f.previousStart&&f.previousEnd?' الرخصة السابقة المدفوعة: '+dt(f.previousStart)+' – '+dt(f.previousEnd)+'.'+(overlaps(f.previousStart,f.previousEnd,f.paidStart,f.paidEnd)?' توجد فترة متداخلة مع الرخصة الحالية؛ تحققي من الاستخدام.':''):'';
   const detail='فرق نهاية الرخصة عن الإقامة: '+days+' يوم.'+previousNote;
   if(w===i){
    if(w<as)return review('الرخصة والإقامة متساويتان لكن منتهيتان','لا تنطبق إفادة السريان.','LINK',link);
    return done('ready','لا توجد مشكلة تقنية','الرخصة والإقامة ساريتان لنفس التاريخ. لا شيت.',{...link,rule:'T-04',reply:templates['T-04']?.text?.replace('تاريخ 0','تاريخ '+dt(w)).replace('تاريخ 0','تاريخ '+dt(i))});
   }
   if(!exists(f.validate))return need(['validate'],'تواريخ الرخصة والإقامة مختلفة',detail+' تحققي من Validate.',link);
   if(f.validate==='180'){
    const remaining=daysBetween(as,i),permitRemaining=daysBetween(as,w);
    if(remaining>180||permitRemaining>180){const id=remaining>180?'R-016a':'R-016b',end=remaining>180?i:w;
      return done('ready','منع التجديد لأكثر من 180 يوم','الإقامة: '+remaining+' يوم من اليوم؛ الرخصة: '+permitRemaining+' يوم. '+detail+' لا ترفعي للربط بناءً على الفرق وحده.',{...link,rule:id,reply:templates[id]?.text?.replace('()','([رقم الإقامة])').replace('()','('+dt(end)+')')});
    }
    return review('ملاحظة 180 يوم غير متوافقة مع التواريخ','لا تتجاوز الإقامة ولا الرخصة 180 يومًا. راجعي مسار WP-060.','LINK',link);
   }
   if(f.validate==='error')return review('رسالة خطأ في Validate',detail+' راجعي الخطأ في الدليل.','LINK',link);
   if(f.validate==='periods'&&!exists(f.debt))return need(['debt'],'خيارات التجديد ظهرت',detail+' تحققي من كويري المديونيات.',link);
   if(f.validate==='periods'&&f.debt==='found')return review('ربط الرخصة — مع مديونية',detail+' راجعي مسار فرق المديونية ومدة الشيت.','LINK',link);
   if(!exists(f.nicStart)||!exists(f.nicEnd)||!exists(f.nicDuration))return need(['nicStart','nicEnd','nicDuration'],'ربط الرخصة — نتيجة الداخلية',detail+' أدخلي بيانات NICResponse.',link);
   // Same calendar-month gap criterion as app.js for the confirmed six-month cases.
   const a=new Date(i+'T00:00:00Z'),b=new Date(w+'T00:00:00Z');
   const months=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();
   const m=new Date(Date.UTC(a.getUTCFullYear(),a.getUTCMonth()+6,1));
   m.setUTCDate(Math.min(a.getUTCDate(),new Date(Date.UTC(m.getUTCFullYear(),m.getUTCMonth()+1,0)).getUTCDate()));
   const rem=Math.round((b-m)/86400000);
   if(f.nicStart===i&&f.nicEnd===w&&sixMonths(i,w)&&(f.span==='yes'||sixMonths(f.paidStart,f.paidEnd))){
     if(+f.nicDuration===6)return reply('T-05',null,'اختيار مدة التجديد 6 أشهر','مدة 6 أشهر مثبتة؛ لا شيت.',link);
     if(+f.nicDuration===3){
       if(!exists(f.sheetDuplicate))return need(['sheetDuplicate'],'مرشح الربط 6 أشهر','تحققي من عدم تكرار نفس الفترة في الشيت.',link);
       return review(f.sheetDuplicate==='yes'?'الفترة مدرجة مسبقًا':'مرشح الشيت: 6 أشهر',detail+' راجعي الإجراء والحقول والتاق قبل التنفيذ.','LINK',link);
     }
   }
   if(f.nicStart===i&&f.nicEnd===w&&+f.nicDuration===6&&!exists(f.span)&&!f.paidStart)return need(['span'],'الداخلية تعرض 6 أشهر','تأكدي من مدة الرخصة المدفوعة.',link);
   return review('ربط الرخصة — اختلاف الفترة',detail+' راجعي الرخصة السابقة والفترة غير المستخدمة في المسار التفصيلي.','LINK',link);
 }
 if(!isFinancial&&intent==='unknown')return review('الشكوى تحتاج تحديد مسارها','لا يوجد دليل كافٍ على أنها رسوم أو مديونية. افتحي مسار الحالة المناسب في التحليل التفصيلي.','COMPOSITE');
 if(!exists(f.debt))return need(['debt'],'حددي مصدر الرسوم','ابدئي بنتيجة كويري المديونيات، بغض النظر عن اسم المشكلة عند العميل.');
 if(f.debt==='found'&&f.claimSource==='debt'&&conflictingDebt)return review('مبلغ المديونية مختلف','السجل المحدد لا يطابق مبلغ الشكوى. تحققي من نفس العامل والمنشأة والفاتورة.', 'DEBT');
 if(f.debt==='found'&&eq(f.claimAmount,f.debtAmount)&&f.claimSource==='levy')return review('مصدر الرسوم متعارض','مبلغ المديونية يساوي الشكوى لكن المصدر المحدد هو Calculate. افصلي الفاتورتين قبل اختيار الإفادة.','DEBT');
 if(f.debt==='found'&&!debtMatch&&!chargePossible){
   const missing=['debtAmount','claimAmount'].filter(k=>!exists(f[k]));
   return ask('ظهر سجل مديونية','نحتاج مطابقة مبلغ السجل مع الشكوى؛ إذا لم يذكر العميل مبلغًا، تحققي من مصدر المطالبة.',missing.length?missing:['claimSource'],{showSource:true});
 }
 if(debtMatch){
   if(f.debtType==='other'||f.transferType==='none'&&f.debtType!=='finalExit'){
     const debt={route:'DEBT',showWafideen:true};
     if(!f.debtType)return need(['debtType'],'مديونية دون سجل نقل','استبعدي مديونية رخص العمل والخروج النهائي؛ إن لم تكن أيًا منهما ابحثي في شيت الوافدين.',debt);
     if(f.debtType==='other'){
       if(!f.wafideen)return need(['wafideen'],'شيكي شيت الوافدين','هذه ليست مديونية رخص العمل ولا خروج نهائي. ابحثي عن العامل في الشيت قبل External.',debt);
       if(f.wafideen==='no')return review('العامل غير موجود في شيت الوافدين','لم يظهر سبب الدين في الشيت. لا نفترض تغيير المهنة.','DEBT',{...debt,next:'External · Save · تحقق_مديونيه',workNotes:'توجد مديونية ولم يظهر سببها في الكويريات أو شيت الوافدين. يرجى التحقق من سبب المديونية.\nتحقق_مديونيه'});
       if(f.wafideen==='yes'){
         if(!f.wafideenStart||!f.wafideenEnd||!exists(f.wafideenAmount))return need(['wafideenStart','wafideenEnd','wafideenAmount'],'العامل موجود في شيت الوافدين','خذي فترة الإعفاء والمبلغ المستحق من الشيت نفسه.',debt);
         if(f.wafideenStart>f.wafideenEnd)return review('فترة الشيت غير صحيحة','البداية بعد النهاية.','DEBT',debt);
         const text=templates['T-07']?.text?.replace('[التاريخ]',dt(f.wafideenStart)).replace('[التاريخ]',dt(f.wafideenEnd)).replace('[المبلغ]',fmt(f.wafideenAmount));
         return done('ready','مديونية الوافدين — تغيير المهنة مثبت بالشيت','استكملي رقم الإقامة في ServiceNow؛ لا تحتاجين External.',{...debt,rule:'T-07',reply:text,next:'Close'});
       }
     }
     return review('مديونية رخص بدون نقل','لا تنطبق قاعدة النقل العادي؛ راجعي الاستحقاق.','DEBT');
   }
   if(f.debtType==='finalExit')return analyze({...f,intentOverride:'exit'},templates);
   if(f.ownership==='yes')return review('مديونية نقل ملكية','لا تنطبق قاعدة النقل العادي. راجعي مسار نقل الملكية.','OWNERSHIP');
   if(f.transferType&&f.transferType!=='normal')return review('مديونية — نوع نقل مختلف','لا تطبقي قاعدة نقل منشأة إلى منشأة تلقائيًا.','DEBT');
   if(f.runaway==='yes'&&f.ownership==='no'&&f.transferType==='normal'&&f.party==='source'&&f.debtParty==='source')return review('مديونية تغيب على المنشأة القديمة','المديونية مسجلة على Source رغم أن العامل كان متغيبًا وقت النقل. تحققي من نفس العامل والنقل.','RUNAWAY',{next:'External · Save · تحقق_مديونيه',workNotes:'مديونية رخص عمل على المنشأة السابقة رغم أن العامل كان متغيباً عن العمل وقت نقل الخدمات. يرجى التحقق من صحة تحميل المديونية على المنشأة السابقة.\nتحقق_مديونيه'});
   if(f.runaway==='yes')return review('مديونية نقل عامل متغيب',
     f.debtParty==='destination'&&f.party==='destination'?'المطالبة تخص مديونية على المنشأة الجديدة، والنقل مسجل كمتغيب. راجعي فترة الدين وإفادة التغيب المعتمدة.':'تحققي من جهة التحميل وفترة الدين؛ لا نطبق إفادة التغيب تلقائيًا على جهة مختلفة.',
     'RUNAWAY',{rule:'DEBT-R'});
   const neededDebt=['party','debtParty','transferType','transferDate','runaway','ownership'].filter(k=>!exists(f[k]));
   if(neededDebt.length)return ask('مديونية نقل خدمات — مرشح مبدئي',(eq(f.claimAmount,f.debtAmount)?'المبلغ يطابق سجل المديونية. ':'المطالبة تخص سجل مديونية؛ لم تُطابق المبالغ. ')+(f.debtParty==='source'?'المديونية على المنشأة السابقة. ':'')+'لا تستخدمي Calculate. نحتاج فقط تأكيد ظروف النقل والجهة قبل إفادة صحة المديونية.',neededDebt,{route:'DEBT'});
   if(f.runaway!=='no'||f.ownership!=='no')return review('تعذر تأكيد النقل العادي','تحققي من حالة التغيب والملكية.','DEBT');
   const evidence=E.debt({debt:'yes',normal:'yes',runaway:'no',ownership:'no',party:f.debtParty,transfer:f.transferDate,claim:f.claimAmount??'',amount:f.debtAmount??'',debtStart:f.debtStart, debtEnd:f.debtEnd,paidStart:f.paidStart,paidEnd:f.paidEnd,backend:f.backend,coverage:f.coverage});
   if(evidence.kind==='conflict')return review('تعارض في بيانات المديونية',evidence.detail,'DEBT');
   if(evidence.kind==='wp055')return review('مرشح WP-055 — مديونية رخص سارية أثناء النقل',evidence.detail,'DEBT',{rule:'WP-055',next:'External · مديونية_رخص_سارية_نقل',notes:evidence.notes});
   if(f.party!=='source'||f.debtParty!=='source')return review('مديونية نقل عادي — جهة التحميل تحتاج تحقق','القاعدة تتعلق بالمنشأة السابقة، وبيانات الشكوى أو سجل الدين ليست Source.','DEBT',{notes:evidence.notes});
   if(overlaps(f.previousStart,f.previousEnd,f.debtStart,f.debtEnd))return review('فترة المديونية تتداخل مع رخصة سابقة مدفوعة','تاريخ الرخصة السابقة الذي أدخلتيه يغطي جزءًا من فترة الدين. راجعي سجل الاستحقاق قبل إفادة صحة المديونية.','DEBT',{showDebtPeriod:true,notes:evidence.notes});
   if(f.periodVerified==='yes'&&!(f.debtStart&&f.debtEnd&&f.paidStart&&f.paidEnd&&f.paidStart<=f.debtEnd&&f.paidEnd>=f.debtStart))
     return reply('R-024',null,'مديونية نقل خدمات على المنشأة السابقة','النقل عادي دون تغيب أو نقل ملكية، وتم تأكيد مطابقة السجل وفترة الدين.',{route:'DEBT'});
   if(f.periodVerified==='yes'&&f.debtStart&&f.debtEnd&&f.paidStart&&f.paidEnd&&f.paidStart<=f.debtEnd&&f.paidEnd>=f.debtStart)return review('فترة المديونية تتداخل مع Paid','لا ترسلي إفادة صحة المديونية قبل حل التعارض بين الفترة المدخلة والتأكيد.','DEBT',{notes:evidence.notes,showDebtPeriod:true});
   // Exact recorded interval, not a guessed tariff or retroactively reconstructed period.
   // The latest Paid ending before the debt starts excludes older Paid overlap.
   const provenGap=f.wp==='paid'&&f.paidEnd&&f.debtStart&&f.debtEnd&&f.paidEnd<f.debtStart&&f.debtStart<=f.debtEnd&&f.debtEnd<=f.transferDate;
   if(provenGap&&!f.periodVerified)return done('candidate','مديونية نقل عادي — الفترة متوافقة','الفترة المدخلة بعد نهاية أحدث رخصة مدفوعة وحتى النقل. راجعي مطابقة السجل والفاتورة قبل الإغلاق.',{route:'DEBT',rule:'R-024',candidateReply:templates['R-024']?.text,notes:evidence.notes,next:'Close بعد مطابقة السجل'});
   if(f.periodVerified==='no')return review('مديونية نقل — الفترة غير مثبتة أو مغطاة','راجعي فترة الدين والرخص المدفوعة؛ لا ترسلي إفادة صحة المديونية.','DEBT',{notes:evidence.notes,showDebtPeriod:true});
   return ask('مديونية نقل خدمات على المنشأة السابقة','الجهة والنقل يتوافقان مع القاعدة. باقي التأكد من فترة المديونية والرخص المدفوعة.',['periodVerified'],{showDebtPeriod:true,notes:evidence.notes,route:'DEBT'});
 }
 if(!allowCalc)return review('تحتاج مراجعة مصدر الرسوم','تحققي من نوع السجل قبل اختيار الإفادة.','LEVY');
 if(f.debt==='found'&&!conflictingDebt&&f.claimSource!=='levy'&&intent!=='levy'&&intent!=='yemen')return ask('افصلي المطالبتين','حددي مصدر مبلغ الشكوى.',['claimSource'],{showSource:true});
 if(!exists(f.wp))return need(['wp'],'المرجح: مقابل مالي / متأخرات','ما ظهر دين مطابق للمطالبة. تحققّي من الرخص.',financial);
 if(f.wp==='other')return review('حالات رخص أخرى','لم تثبت أحدث رخصة مدفوعة أو No Data. راجعي سجل الرخص.','LEVY',financial);
 if(f.ownership==='yes'||f.transferType==='other'||f.party==='other'||f.runaway==='unknown'||f.ownership==='unknown')return review('المقابل المالي — حالة نقل خاصة','تحتاج مراجعة شروط المسار الخاص؛ لا تستخدم إفادة نقل عادي تلقائيًا.','LEVY',financial);
 if(f.debt==='zero'&&f.zeroLinked==='no'){
   const z={...financial,route:'LEVY',showZero:true};
   if(!f.transferType||!f.runaway||!f.ownership)return need(['transferType','runaway','ownership'],'مديونية صفرية — بيانات النقل','تحققي من النقل المسجل قبل WP-062.',z);
   if(f.transferType!=='normal'||f.runaway!=='no'||f.ownership!=='no')return review('مديونية صفرية — تحققي من النقل','تأكيد عدم الربط وحده لا يثبت انطباق WP-062 على النقل الخاص.','LEVY',z);
   if(!f.transferQuarter||!f.transferQuarterStart||!f.calcDate||!f.paidEnd)return need(['transferQuarter','transferQuarterStart','calcDate','paidEnd'],'تحققي من ربع النقل','الربع الأحدث ليس بالضرورة ربع النقل. خذي Start Date الخاص بربع النقل.',z);
   if(dateMatches(f.calcDate,f.transferQuarterStart)||dateMatches(f.calcDate,f.transferQuarter))return review('الاحتساب مرتبط بربع النقل','لا يظهر تعارض واضح مع ربع النقل؛ لا تصعيد تلقائي.','LEVY',z);
   if(dateMatches(f.calcDate,f.paidEnd))return review('Zero Debt Issue — لم ينعكس الدين الصفري','Calculate يعتمد نهاية الرخصة السابقة بدل ربع النقل المحدد.','LEVY',{...z,next:'External · Save · zero_debt_issue',rule:'WP-062',workNotes:'مديونية صفرية لم يتم ربطها بقوى نتيجة عدم احتسابها وادى ذلك الى احتساب الرخصة من تاريخ انتهاء الرخصة السابقة\nzero_debt_issue\nWork Permit - Zero Debt Issue'});
   return review('مديونية صفرية — مرجع مختلف','قارني مرجع الاحتساب مع ربع النقل قبل التصعيد.','LEVY',z);
 }
 if(f.wp==='paid'&&!exists(f.paidEnd))return need(['paidEnd'],'المقابل المالي — الرخصة المدفوعة','أدخلي نهاية أحدث Paid.',financial);
 if(f.wp==='paid'&&f.paidStart&&f.paidStart>f.paidEnd)return review('تواريخ الرخصة متعارضة','بداية الرخصة بعد نهايتها. صححي التواريخ.','LEVY',financial);
 if(!exists(f.nationality)&&f.runaway==='yes')return need(['nationality'],'عامل متغيب — تحققي من الجنسية','قد تتعلق الشكوى بمبادرة العمالة اليمنية.',financial);
 const yemeni=f.nationality==='YE'&&f.runaway==='yes';
 if(!yemeni&&f.runaway==='yes')return review('مقابل مالي لعامل متغيب','راجعي الحالة الخاصة قبل اعتماد مرجع الاحتساب.','LEVY',financial);
 if((f.wp==='paid'||f.debt==='zero')&&!quarters.length&&!yemeni&&f.debt!=='none'&&f.quarterStatus!=='none')return need(['quarterDate'],'المقابل المالي — تاريخ الربع','السجل الصفري أو سجل الدين يتضمن تاريخ ربع. أدخلي التاريخ لمقارنته بآخر Paid.',financial);
 if(f.wp==='paid'&&f.duplicate==='yes'&&!yemeni&&f.violation!=='no'){
   if(f.violation==='yes'){
    if(!exists(f.calcDate))return need(['calcDate'],'مخالفة مدد التجديد المثبتة','أدخلي بداية Calculate.',financial);
    if(!eq(f.claimAmount,f.calcAmount))return ask('مخالفة مدد التجديد المثبتة','طابقي مبلغ الشكوى وCalculate قبل الإفادة.',['claimAmount','calcAmount'].filter(k=>!exists(f[k])),financial);
    return done('ready','مخالفة مدد التجديد المثبتة','ثبتت رخصة سنة وإقامة سنتين، وتطابق المبلغ.',{...financial,rule:'T-03',route:'VIO',reply:templates['T-03']?.text?.replace('()',dt(f.calcDate))});
   }
   return ask('رخص مدفوعة مكررة','التكرار وحده لا يثبت المخالفة. هل ثبت تجديد رخصة سنة وإقامة سنتين؟',['violation'],{...financial,showViolation:true,route:'VIO'});
 }
 if(f.wp==='none'&&!f.transferType&&!exists(f.calcDate))return need(['transferType'],'لا توجد رخص سابقة — مقابل مالي مرشح','حددي نوع النقل إن كان متوفرًا، أو أدخلي نتيجة Calculate لعرض مرجع الاحتساب الظاهر.',financial);
 const latestQuarter=quarters.at(-1);
 const latest=f.wp==='paid'?(latestQuarter&&latestQuarter>f.paidEnd?latestQuarter:f.paidEnd):latestQuarter;
 const reference=f.wp==='paid'?latest:(['domestic','dependent'].includes(f.transferType)?f.transferDate:latestQuarter);
 if(!f.calcDate)return need(['calcDate'],'المقابل المالي — '+(reference?'المرجع المرشح '+dt(reference):'Calculate'),'أدخلي بداية الاحتساب فقط. مبلغ Calculate مطلوب عند مقارنة فاتورة محددة.',financial);
 if(f.calcMatch==='no')return review('المبلغ غير مطابق للمطالبة','تحققي من العامل والمنشأة والمدة والفاتورة قبل الإغلاق.','LEVY',financial);
 if(exists(f.claimAmount)&&exists(f.calcAmount)&&!eq(f.claimAmount,f.calcAmount))return review('مبلغ Calculate لا يطابق الشكوى','الشكوى '+fmt(f.claimAmount)+' ريال وCalculate '+fmt(f.calcAmount)+' ريال. راجعي الفاتورة أو مدة التجديد.','LEVY',financial);
 const amountConfirmed=eq(f.claimAmount,f.calcAmount)||f.calcMatch==='yes';
 const amountNote=amountConfirmed?'المبلغ مطابق للشكوى. ':'تاريخ الاحتساب مطابق؛ لم نثبت مبلغ الفاتورة حسابيًا. ';
 const financialReply=(id,ref,title,description,forceCandidate=false)=>{
   const text=templates[id]?.text?.replace('()',ref?'('+dt(ref)+')':'()')||null;
   if(f.exemptionComplaint==='yes'||/متفرغ|إعفاء المنشآت الصغيرة|اعفاء المنشآت الصغيرة/.test(f.description||'')){
     if(!f.exemptionStatus)return need(['exemptionStatus'],'تحققي من إعفاء المنشأة الصغيرة','مطابقة تاريخ الاحتساب لا تكفي لاعتراض الإعفاء. تحققي من استحقاق الإعفاء ونهاية سريانه.',{...financial,showExemption:true});
     if(f.exemptionStatus==='active'){
       if(!f.exemptionEnd||!exists(f.dailyRate))return need(['exemptionEnd','dailyRate'],'إعفاء المنشأة ساري','خذي تاريخ نهاية الإعفاء والمعدل اليومي الخاص بالحالة، لا تفترضي معدلًا ثابتًا.',{...financial,showExemption:true});
       return done('candidate','إفادة الرخصة والإعفاء','راجعي الفترة بعد انتهاء الإعفاء والمعدل اليومي الفعلي قبل إرسال الإفادتين.',{...financial,showExemption:true,route:'LEVY',rule:id,candidateReply:text+'\n\n'+templates['T-08']?.text?.replace('[التاريخ]',dt(f.exemptionEnd)).replace('[المعدل]',String(f.dailyRate)),next:'Close بعد التحقق'});
     }
     if(f.exemptionStatus==='unknown')return review('الإعفاء يحتاج تحقق','راجعي استحقاق الإعفاء قبل إغلاق التكت.','LEVY',{...financial,showExemption:true});
   }
   const kind=forceCandidate?'candidate':'ready';
   return done(kind,title,amountNote+description,{...financial,route:'LEVY',rule:id,[kind==='ready'?'reply':'candidateReply']:text,next:kind==='ready'?'Close بعد مراجعة الإفادة':'راجعي استبعاد الحالات الخاصة ثم Close'});
 };
 // An initiative objection is answered by scope, not as proof of the invoice. Verify a known reference when possible.
 if(yemeni){
   const refMatch=dateMatches(f.calcDate,f.paidEnd)||quarters.some(q=>dateMatches(f.calcDate,q))||dateMatches(f.calcDate,f.mlsdIqamaEnd)||dateMatches(f.calcDate,f.iqamaEnd)||dateMatches(f.calcDate,f.verifiedReference);
   const window=f.transferDate?(f.transferDate<'2026-10-11'?'قبل المبادرة':f.transferDate>'2026-12-10'?'خارج المبادرة':'داخل فترة المبادرة'):'تاريخ النقل غير مدخل';
   if(!refMatch)return review('عامل يمني متغيب — راجعي تاريخ الاحتساب','الإعفاء لا يشمل المقابل المالي، لكن تاريخ البداية لا يطابق مرجعًا مدخلًا. تحققي من الأرباع الأخرى أو تاريخ الإقامة في MLSD أو المرجع المعتمد.','YEMEN',{...financial,rule:'T-01',showReference:true});
   return reply('T-01',null,'مقابل مالي لعامل يمني متغيب',window+'. '+amountNote+'الإعفاء يخص المديونيات بشروطها فقط ولا يشمل المقابل المالي.',{...financial,route:'YEMEN',next:'Close بعد مراجعة الإفادة'});
 }
 if(f.wp==='none'&&['domestic','dependent'].includes(f.transferType)){
   if(!f.transferDate||!f.party)return need(['transferDate','party'],'مقابل مالي بعد نقل من كفالة فردية','المرجع تاريخ النقل إذا كانت المنشأة المشتكية الجديدة.',financial);
   if(f.party!=='destination'||f.calcDate!==f.transferDate||f.debt==='found')return review('نقل من كفالة فردية — يحتاج تحقق','تأكدي من جهة النقل وتطابق تاريخ البداية وأي دين منفصل.','LEVY',financial);
   const text='حسب قواعد العمل يتم تجديد رخصة العمل للموظف (عامل منزلي-تابع) بعد نقله من كفالة فردية بالاعتماد على تاريخ النقل '+dt(f.transferDate)+' وليس تاريخ الاقامة.';
   const candidate=f.debt==='zero'||f.runaway!=='no'||f.ownership!=='no'||!amountConfirmed;
   return done(candidate?'candidate':'ready','نقل من العمالة المنزلية — الاحتساب مطابق',amountNote+'بداية Calculate توافق تاريخ النقل.',{...financial,route:'LEVY',rule:'نقل عمالة منزلية → منشأة',[candidate?'candidateReply':'reply']:text,next:'Close بعد مراجعة الإفادة'});
 }
 if(f.wp==='paid'){
   const fromPaid=latest===f.paidEnd;
   if(dateMatches(f.calcDate,latest))return financialReply(fromPaid?'R-009a':'R-009c',latest,fromPaid?'المقابل المالي — الرخصة الحالية':'المقابل المالي — الربع السنوي', 'المرجع '+dt(latest)+' هو الأحدث بين الرخصة والأرباع المدخلة.',f.runaway!=='no'&&f.transferType!=='none'||f.ownership==='yes'||!amountConfirmed);
   if(f.verifiedReference&&dateMatches(f.calcDate,f.verifiedReference)&&f.referenceConfirmed==='yes'&&['quarter','paid'].includes(f.referenceType))return financialReply(f.referenceType==='quarter'?'R-009c':'R-009a',f.verifiedReference,'مرجع احتساب مؤكد من السجل','المرجع ليس أحدث سجل؛ تم تأكيد أنه المرجع الصحيح لهذه الحالة.',true);
   return review('تاريخ Calculate مختلف عن المرجع الأحدث','أحدث تاريخ: '+dt(latest)+'؛ بداية Calculate: '+dt(f.calcDate)+'. لا تصعيد تلقائي: قارني بقية الأرباع والرخص وتحققي من المرجع الفعلي.', 'LEVY',{...financial,showReference:true,showZero:f.debt==='zero'});
 }
 if(f.wp==='none'){
   if(latestQuarter&&dateMatches(f.calcDate,latestQuarter))return financialReply('R-009c',latestQuarter,'المقابل المالي — الربع السنوي','بداية الاحتساب توافق الربع.',true);
   if(f.transferType==='normal'&&f.transferDate===f.calcDate&&f.party==='destination')return financialReply('R-009b',f.transferDate,'المقابل المالي — تاريخ النقل','لا توجد رخص سابقة، والاحتساب يطابق النقل.',!amountConfirmed||f.runaway!=='no'||f.ownership!=='no');
   if(f.iqamaEnd&&dateMatches(f.calcDate,f.iqamaEnd))return financialReply('R-009d',null,'المقابل المالي — تاريخ الإقامة','لا توجد رخصة عمل مصدرة؛ الاحتساب يطابق تاريخ الإقامة.',!amountConfirmed);
   if(f.mlsdIqamaEnd&&dateMatches(f.calcDate,f.mlsdIqamaEnd)&&f.iqamaEnd&&f.mlsdIqamaEnd!==f.iqamaEnd)return review('اختلاف تاريخ الإقامة بين MLSD والداخلية','Calculate مطابق لـ MLSD، لكن الداخلية تعرض تاريخًا مختلفًا. تحققي من مسار اختلاف البيانات؛ لا تصعيد تلقائي في كل حالة.','LEVY',{...financial,showReference:true});
   if(!f.iqamaEnd)return need(['iqamaEnd'],'لا توجد رخص سابقة','قارني بداية الاحتساب بتاريخ انتهاء الإقامة.',financial);
   return review('لا توجد رخص سابقة — تاريخ مختلف','قارني تاريخ الإقامة في MLSD والداخلية وتاريخ النقل؛ لا تعتمدي دخول المملكة +91 يوم إلا إذا ثبت عدم وجود رخصة وإقامة مصدرة.','LEVY',{...financial,showReference:true});
 }

 return review('المقابل المالي — لا توجد رخصة سابقة','لم يثبت مرجع الاحتساب؛ راجعي تاريخ النقل ونوعه وتاريخ الإقامة.','LEVY',financial);
}
return {analyze,dateInput,parsePeriod,parseNIC,sixMonths,calendarGap};
});


