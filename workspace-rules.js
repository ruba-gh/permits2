/* Evidence-first form adapter. Approved texts remain in knowledge.js. */
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./conversation-rules.js'):root.L2Conversation,
    typeof module==='object'&&module.exports?require('./evidence.js'):root.L2Evidence);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.L2Workspace=api;
})(typeof window==='object'?window:globalThis,(C,E)=>{
'use strict';
const exists=v=>v!==undefined&&v!==null&&v!=='';
const eq=C.amountEqual, dt=C.printDate;
const addDay=d=>new Date(Date.parse(d+'T00:00:00Z')+86400000).toISOString().slice(0,10);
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
 const m=new Date(Date.UTC(a.getUTCFullYear(),a.getUTCMonth()+6,1));
 m.setUTCDate(Math.min(a.getUTCDate(),new Date(Date.UTC(m.getUTCFullYear(),m.getUTCMonth()+1,0)).getUTCDate()));
 return Math.abs((b-m)/86400000)<=1;
};
const overlaps=(a,b,c,d)=>a&&b&&c&&d&&a<=d&&b>=c;
function analyze(f={},templates={}){
 f={...f};
 // No Data means no quarter record; zero debt means a record with a quarter.
 if(f.debt==='none'){delete f.quarterDate;f.quarterStatus='none'}
 if(f.debt==='zero')delete f.debtAmount;
 const intent=C.detectIntent(f.description||'');
 const done=(kind,title,description,extra={})=>({kind,title,description,...extra});
 const ask=(title,description,missing,extra={})=>done('need',title,description,{missing,...extra});
 const reply=(id,ref,title,description,extra={})=>done('ready',title,description,{rule:id,reply:templates[id]?.text?.replace('()',ref?'('+dt(ref)+')':'()')||null,...extra});
 const review=(title,description,route,extra={})=>done('review',title,description,{route,...extra});
 const need=(keys,title,description,extra={})=>ask(title,description,keys.filter(k=>!exists(f[k])),extra);
 const isFinancial=['levy','debt','yemen'].includes(intent)||exists(f.claimAmount)||exists(f.debt)||exists(f.calcAmount)||exists(f.wp);
 const debtMatch=f.debt==='found'&&(eq(f.claimAmount,f.debtAmount)||f.claimSource==='debt');
 const conflictingDebt=f.debt==='found'&&exists(f.claimAmount)&&exists(f.debtAmount)&&!eq(f.claimAmount,f.debtAmount);
 const chargePossible=['none','zero'].includes(f.debt)||f.debt==='found'&&(
  f.claimSource==='levy'||conflictingDebt);
 const allowCalc=intent!=='exit'&&intent!=='link'&&chargePossible;
 const financial={showCalc:allowCalc};
 if(!f.description&&!isFinancial)return ask('بانتظار بيانات التذكرة','أدخلي شكوى العميل ونتائج الكويريات بالترتيب.', ['description']);
 if(intent==='exit'){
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
   if(f.nicStart===i&&f.nicEnd===w&&months>=6&&rem>=0&&rem<=1&&(f.span==='yes'||sixMonths(f.paidStart,f.paidEnd))){
     if(+f.nicDuration===6)return reply('T-05',null,'اختيار مدة التجديد 6 أشهر','مدة 6 أشهر مثبتة؛ لا شيت.',link);
     if(+f.nicDuration===3){
       if(!exists(f.sheetDuplicate))return need(['sheetDuplicate'],'مرشح الربط 6 أشهر','تحققي من عدم تكرار نفس الفترة في الشيت.',link);
       return review(f.sheetDuplicate==='yes'?'الفترة مدرجة مسبقًا':'مرشح الشيت: 6 أشهر',detail+' راجعي الإجراء والحقول والتاق قبل التنفيذ.','LINK',link);
     }
   }
   if(f.nicStart===i&&f.nicEnd===w&&+f.nicDuration===6&&!exists(f.span))return need(['span'],'الداخلية تعرض 6 أشهر','تأكدي من مدة الرخصة المدفوعة.',link);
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
   if(f.ownership==='yes')return review('مديونية نقل ملكية','لا تنطبق قاعدة النقل العادي. راجعي مسار نقل الملكية.','OWNERSHIP');
   if(f.transferType&&f.transferType!=='normal')return review('مديونية — نوع نقل مختلف','لا تطبقي قاعدة نقل منشأة إلى منشأة تلقائيًا.','DEBT');
   if(f.runaway==='yes')return review('مديونية نقل عامل متغيب',
     f.debtParty==='destination'&&f.party==='destination'?'المطالبة تخص مديونية على المنشأة الجديدة، والنقل مسجل كمتغيب. راجعي فترة الدين وإفادة التغيب المعتمدة.':'تحققي من جهة التحميل وفترة الدين؛ لا نطبق إفادة التغيب تلقائيًا على جهة مختلفة.',
     'RUNAWAY',{rule:'DEBT-R'});
   const neededDebt=['party','debtParty','transferType','transferDate','runaway','ownership'].filter(k=>!exists(f[k]));
   if(neededDebt.length)return ask('مديونية نقل خدمات — مرشح مبدئي','المبلغ يطابق سجل المديونية. '+(f.debtParty==='source'?'المديونية على المنشأة السابقة. ':'')+'لا تستخدمي Calculate. نحتاج فقط تأكيد ظروف النقل والجهة قبل إفادة صحة المديونية.',neededDebt,{route:'DEBT'});
   if(f.runaway!=='no'||f.ownership!=='no')return review('تعذر تأكيد النقل العادي','تحققي من حالة التغيب والملكية.','DEBT');
   const evidence=E.debt({debt:'yes',normal:'yes',runaway:'no',ownership:'no',party:f.debtParty,transfer:f.transferDate,claim:f.claimAmount??'',amount:f.debtAmount??'',debtStart:f.debtStart, debtEnd:f.debtEnd,paidStart:f.paidStart,paidEnd:f.paidEnd,backend:f.backend,coverage:f.coverage});
   if(evidence.kind==='conflict')return review('تعارض في بيانات المديونية',evidence.detail,'DEBT');
   if(evidence.kind==='wp055')return review('مرشح WP-055 — مديونية رخص سارية أثناء النقل',evidence.detail,'DEBT',{rule:'WP-055',next:'External · مديونية_رخص_سارية_نقل',notes:evidence.notes});
   if(f.party!=='source'||f.debtParty!=='source')return review('مديونية نقل عادي — جهة التحميل تحتاج تحقق','القاعدة تتعلق بالمنشأة السابقة، وبيانات الشكوى أو سجل الدين ليست Source.','DEBT',{notes:evidence.notes});
   if(overlaps(f.previousStart,f.previousEnd,f.debtStart,f.debtEnd))return review('فترة المديونية تتداخل مع رخصة سابقة مدفوعة','تاريخ الرخصة السابقة الذي أدخلتيه يغطي جزءًا من فترة الدين. راجعي سجل الاستحقاق قبل إفادة صحة المديونية.','DEBT',{showDebtPeriod:true,notes:evidence.notes});
   if(f.periodVerified==='yes'&&!(f.debtStart&&f.debtEnd&&f.paidStart&&f.paidEnd&&f.paidStart<=f.debtEnd&&f.paidEnd>=f.debtStart))
     return reply('R-024',null,'مديونية نقل خدمات على المنشأة السابقة','النقل عادي دون تغيب أو نقل ملكية، وتم تأكيد مطابقة السجل وفترة الدين.',{route:'DEBT'});
   if(f.periodVerified==='yes'&&f.debtStart&&f.debtEnd&&f.paidStart&&f.paidEnd&&f.paidStart<=f.debtEnd&&f.paidEnd>=f.debtStart)return review('فترة المديونية تتداخل مع Paid','لا ترسلي إفادة صحة المديونية قبل حل التعارض بين الفترة المدخلة والتأكيد.','DEBT',{notes:evidence.notes,showDebtPeriod:true});
   if(f.periodVerified==='no')return review('مديونية نقل — الفترة غير مثبتة أو مغطاة','راجعي فترة الدين والرخص المدفوعة؛ لا ترسلي إفادة صحة المديونية.','DEBT',{notes:evidence.notes,showDebtPeriod:true});
   return ask('مديونية نقل خدمات على المنشأة السابقة','الجهة والنقل يتوافقان مع القاعدة. باقي التأكد من فترة المديونية والرخص المدفوعة.',['periodVerified'],{showDebtPeriod:true,notes:evidence.notes,route:'DEBT'});
 }
 if(!allowCalc)return review('تحتاج مراجعة مصدر الرسوم','تحققي من نوع السجل قبل اختيار الإفادة.','LEVY');
 if(f.debt==='found'&&!conflictingDebt&&f.claimSource!=='levy')return ask('افصلي المطالبتين','حددي مصدر مبلغ الشكوى.',['claimSource'],{showSource:true});
 if(!exists(f.wp))return need(['wp'],'المرجح: مقابل مالي / متأخرات','ما ظهر دين مطابق للمطالبة. تحققّي من الرخص.',financial);
 if(f.wp==='other')return review('حالات رخص أخرى','لم تثبت أحدث رخصة مدفوعة أو No Data. راجعي سجل الرخص.','LEVY',financial);
 if(f.ownership==='yes'||f.transferType==='other'||f.party==='other'||f.runaway==='unknown'||f.ownership==='unknown')return review('المقابل المالي — حالة نقل خاصة','تحتاج مراجعة شروط المسار الخاص؛ لا تستخدم إفادة نقل عادي تلقائيًا.','LEVY',financial);
 if(f.wp==='paid'&&!exists(f.paidEnd))return need(['paidEnd'],'المقابل المالي — الرخصة المدفوعة','أدخلي نهاية أحدث Paid.',financial);
 if(f.wp==='paid'&&f.paidStart&&f.paidStart>f.paidEnd)return review('تواريخ الرخصة متعارضة','بداية الرخصة بعد نهايتها. صححي التواريخ.','LEVY',financial);
 if(!exists(f.nationality)&&f.runaway==='yes')return need(['nationality'],'عامل متغيب — تحققي من الجنسية','قد تتعلق الشكوى بمبادرة العمالة اليمنية.',financial);
 const yemeni=f.nationality==='YE'&&f.runaway==='yes';
 if(!yemeni&&f.runaway==='yes')return review('مقابل مالي لعامل متغيب','راجعي الحالة الخاصة قبل اعتماد مرجع الاحتساب.','LEVY',financial);
 if((f.wp==='paid'||f.debt==='zero')&&!exists(f.quarterDate)&&!yemeni&&f.debt!=='none')return need(['quarterDate'],'المقابل المالي — تاريخ الربع','السجل الصفري أو سجل الدين يتضمن تاريخ ربع. أدخلي التاريخ لمقارنته بآخر Paid.',financial);
 if(f.wp==='paid'&&f.duplicate==='yes'&&!yemeni&&f.violation!=='no'){
   if(f.violation==='yes'){
    if(!exists(f.calcDate))return need(['calcDate'],'مخالفة مدد التجديد المثبتة','أدخلي بداية Calculate.',financial);
    if(!eq(f.claimAmount,f.calcAmount))return ask('مخالفة مدد التجديد المثبتة','طابقي مبلغ الشكوى وCalculate قبل الإفادة.',['claimAmount','calcAmount'].filter(k=>!exists(f[k])),financial);
    return done('ready','مخالفة مدد التجديد المثبتة','ثبتت رخصة سنة وإقامة سنتين، وتطابق المبلغ.',{...financial,rule:'T-03',route:'VIO',reply:templates['T-03']?.text?.replace('()',dt(f.calcDate))});
   }
   return ask('رخص مدفوعة مكررة','التكرار وحده لا يثبت المخالفة. هل ثبت تجديد رخصة سنة وإقامة سنتين؟',['violation'],{...financial,showViolation:true,route:'VIO'});
 }
 if(f.wp==='none'&&!f.transferType&&!exists(f.calcDate))return need(['transferType'],'لا توجد رخص سابقة — مقابل مالي مرشح','حددي نوع النقل إن كان متوفرًا، أو أدخلي نتيجة Calculate لعرض مرجع الاحتساب الظاهر.',financial);
 const reference=f.wp==='paid'?(f.quarterDate&&f.quarterDate>f.paidEnd?f.quarterDate:f.paidEnd):(['domestic','dependent'].includes(f.transferType)?f.transferDate:null);
 if(!exists(f.calcDate)||!exists(f.calcAmount))return need(['calcDate','calcAmount'],'المقابل المالي — '+(reference?'المرجع المرشح '+dt(reference):'Calculate'),(reference?'قارني تاريخ الاحتساب بالمرجع المرشح. ':'')+'أدخلي بداية الاحتساب ومبلغه لنفس العامل والمنشأة والمدة.',financial);
 if(!exists(f.claimAmount)){
   if(yemeni&&f.wp==='paid'&&(f.calcDate===f.paidEnd||f.calcDate===addDay(f.paidEnd)||f.calcDate===f.quarterDate))return reply('T-01',null,'مقابل مالي لعامل يمني متغيب','مبلغ الشكوى غير مدخل. الإفادة توضح نطاق المبادرة فقط ولا تؤكد صحة مبلغ الشكوى.',{...financial,route:'YEMEN'});
   {
    return review('المقابل المالي — المبلغ لم يُدخل','بداية Calculate: '+dt(f.calcDate)+(reference?'؛ المرجع المرشح: '+dt(reference):'')+'. المبلغ الظاهر في Calculate '+fmt(f.calcAmount)+' ريال. لا يمكن تأكيد مطابقة مبلغ الشكوى دون وجوده.','LEVY',financial);
   }
 }
 if(!eq(f.claimAmount,f.calcAmount))return review('مبلغ Calculate لا يطابق الشكوى','الشكوى '+fmt(f.claimAmount)+' ريال وCalculate '+fmt(f.calcAmount)+' ريال. راجعي الفاتورة أو مدة التجديد.','LEVY',financial);
 if(yemeni){
   const validRef=f.wp==='paid'&&(f.calcDate===f.paidEnd||f.calcDate===addDay(f.paidEnd)||f.calcDate===f.quarterDate);
   if(!validRef)return review('عامل يمني متغيب — راجعي تاريخ الاحتساب','المبادرة لا تشمل المقابل المالي، لكن مرجع بداية الحساب غير مطابق للمثال المثبت.','YEMEN',{...financial,rule:'T-01'});
   return reply('T-01',null,'مقابل مالي لعامل يمني متغيب','المبلغ مطابق لـ Calculate. إعفاء المبادرة يخص المديونيات بشروطها فقط ولا يشمل المقابل المالي.',{...financial,route:'YEMEN'});
 }
 if(f.wp==='none'&&['domestic','dependent'].includes(f.transferType)){
   if(!f.transferDate||!f.party)return need(['transferDate','party'],'مقابل مالي بعد نقل من كفالة فردية','لا توجد رخص سابقة؛ المرجع هو تاريخ النقل إذا كانت المنشأة المشتكية الجديدة. استكملي هاتين المعلومتين فقط.',financial);
   const r=C.diagnose({...f,intent:'levy',transferType:'domestic',debt:'none'},templates);
   if(f.debt==='found')return review('نقل من كفالة فردية مع سجل دين آخر','افصلي السجلين وراجعي مسار المقابل المالي.','LEVY',financial);
   if(r.kind==='ready'&&(f.debt==='zero'||f.runaway!=='no'||f.ownership!=='no'))return done('candidate',r.title,'تاريخ النقل والمبلغ متطابقان. '+(f.debt==='zero'?'يوجد سجل مديونية صفري؛ تحققي أن تاريخ الربع لا يغير المرجع. ':'')+'راجعي استبعاد حالات النقل الخاصة قبل الإفادة.',{...financial,route:'LEVY',rule:r.rule,candidateReply:r.reply});
   return {...r,...financial,missing:r.ask?[r.ask]:[],route:'LEVY',...(f.transferType==='dependent'&&r.kind==='ready'?{title:'نقل تابع إلى منشأة — الاحتساب مطابق'}:{})};
 }
 if(f.wp==='paid'){
   const latest=f.quarterDate&&f.quarterDate>f.paidEnd?f.quarterDate:f.paidEnd;
   const fromPaid=latest===f.paidEnd;
   const matched=f.calcDate===latest||(fromPaid&&f.calcDate===addDay(latest));
   if(!matched)return review('تاريخ Calculate مختلف عن المرجع الأحدث','أحدث تاريخ بين الرخصة والربع: '+dt(latest)+'، بينما بداية Calculate: '+dt(f.calcDate)+'.','LEVY',financial);
   if(f.runaway!=='no'||f.ownership!=='no'||!f.party||!f.transferType||f.duplicate===undefined){
     const id=fromPaid?'R-009a':'R-009c';
     return done('candidate',fromPaid?'المقابل المالي — انتهاء الرخصة الحالية':'المقابل المالي — الربع السنوي الأحدث','المبلغ وتاريخ Calculate متطابقان مع المرجع '+dt(latest)+'. تفاصيل النقل أو الرخص المكررة غير مكتملة؛ راجعي استبعاد الحالات الخاصة، دون الحاجة لإدخال تاريخ نقل غير متوفر.',{...financial,route:'LEVY',rule:id,candidateReply:templates[id]?.text?.replace('()','('+dt(latest)+')')});
   }
   return reply(fromPaid?'R-009a':'R-009c',latest,fromPaid?'المقابل المالي — انتهاء الرخصة الحالية':'المقابل المالي — الربع السنوي الأحدث','مبلغ Calculate يطابق الشكوى، والمرجع '+dt(latest)+' هو الأحدث بين نهاية الرخصة والربع المدخل.',{...financial,route:'LEVY'});
 }
 return review('المقابل المالي — لا توجد رخصة سابقة','لم يثبت مرجع الاحتساب؛ راجعي تاريخ النقل ونوعه وتاريخ الإقامة.','LEVY',financial);
}
return {analyze,dateInput,parsePeriod,parseNIC,sixMonths};
});

