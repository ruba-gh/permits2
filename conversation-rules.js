/* Conversational decision support. No external AI, network calls, or client data storage. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.L2Conversation=api})(typeof window==='object'?window:globalThis,()=>{
'use strict';
const labels={transferType:'نوع النقل',transferDate:'تاريخ النقل',party:'جهة المنشأة المشتكية',runaway:'التغيب وقت النقل',ownership:'نقل الملكية',debt:'نتيجة كويري المديونيات',wp:'نتيجة كويري الرخص',claimAmount:'مبلغ الشكوى',debtAmount:'مبلغ المديونية بالكويري',calcAmount:'مبلغ Calculate',calcDate:'بداية Calculate',paidEnd:'نهاية أحدث رخصة مدفوعة',quarterDate:'تاريخ الربع السنوي',iqamaEnd:'انتهاء الإقامة',nationality:'الجنسية',exit:'كويري الخروج النهائي'};
const question={
transferType:{label:'وش نوع النقل الموجود بالكويري؟',choices:[['domestic','عمالة منزلية → منشأة'],['normal','منشأة → منشأة'],['other','نوع مختلف']]},
party:{label:'المنشأة اللي اشتكت هي أي جهة بالنقل؟',choices:[['destination','الجديدة (Destination)'],['source','السابقة (Source)'],['other','جهة أخرى / غير واضح']]},
debt:{label:'وش نتيجة كويري المديونيات لنفس المطالبة؟',choices:[['none','No Data / ما فيه سجل'],['found','ظهر سجل مديونية'],['unknown','ما تحققت بعد']]},
wp:{label:'وش ظهر في Get Work Permit History؟',choices:[['none','No Data / ما فيه رخص'],['paid','فيه رخصة مدفوعة'],['unknown','ما تحققت بعد']]},
runaway:{label:'هل العامل كان متغيبًا وقت النقل؟',choices:[['no','لا'],['yes','نعم'],['unknown','غير متحقق']]},
ownership:{label:'هل Transfer Ownership مثبت؟',choices:[['no','لا'],['yes','نعم'],['unknown','غير متحقق']]},
exit:{label:'وش نتيجة كويري الخروج النهائي؟',choices:[['none','No Data'],['found','ظهر سجل'],['unknown','ما تحققت بعد']]},
transferDate:{label:'متى كان تاريخ النقل؟',input:'date'},
claimAmount:{label:'كم المبلغ اللي يشتكي منه العميل؟',input:'number'},
debtAmount:{label:'كم مبلغ سجل المديونية المطابق؟',input:'number'},
calcAmount:{label:'وش مبلغ المقابل المالي اللي ظهر في Calculate؟',input:'number'},
calcDate:{label:'من أي تاريخ بدأ الاحتساب في Calculate؟',input:'date'},
paidEnd:{label:'متى تنتهي أحدث رخصة عمل Paid؟',input:'date'},
quarterDate:{label:'وش تاريخ الربع السنوي الظاهر؟',input:'date'},
iqamaEnd:{label:'متى تنتهي الإقامة؟',input:'date'}
};
const digit=s=>String(s||'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[,،]/g,'');
const money=v=>{const n=Number(digit(v).replace(/[,\s]/g,''));return Number.isFinite(n)&&n>=0?n:null};
function dateValue(v){
const s=digit(v).trim();let y,m,d,a=s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
if(a){y=+a[1];m=+a[2];d=+a[3]}else{a=s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);if(!a)return '';y=+a[3];m=+a[2];d=+a[1]}
const t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d?String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'):'';
}
const printDate=v=>v?String(v).split('-').reverse().join('-'):'';
const amountEqual=(a,b)=>a!==undefined&&a!==''&&b!==undefined&&b!==''&&money(a)!==null&&money(b)!==null&&Math.abs(money(a)-money(b))<.005;
const formatAmount=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
function detectIntent(raw){
const s=digit(raw).toLowerCase();if(/خروج نهائي|اغلاق ملف المنش|إغلاق ملف المنش|شطب السجل/.test(s))return 'exit';
if(/ربط|فالديت|validate|تجديد الإقام|تجديد الاقام/.test(s))return 'link';
if(/يمني|يمنية|مبادرة/.test(s)&&/مبادرة|اعفا|إعفا/.test(s))return 'yemen';
if(/رخص(?:ة)? عمل متأخر|متأخرات|متاخرات|مقابل مالي/.test(s))return 'levy';
if(/مديوني/.test(s)&&!/(?:ما في|لا توجد|ما فيه|ما طلع|no data)\s*(?:بيانات\s*)?(?:في\s*)?(?:المديونية|مديوني)/.test(s))return 'debt';
if(/متأخر|متاخر|رسوم|فاتورة|مبلغ|calculate|كالك/.test(s))return 'levy';
return 'unknown'
}
function extract(raw,old={}){
const f={...old},s=digit(raw).toLowerCase();const proposed=detectIntent(s);
if(proposed!=='unknown'&&!f.intent)f.intent=proposed;
if(/عمالة منزلية\s*(?:إلى|الى|لـ|->|→)\s*منشأة|نقل(?:ت|ها)?\s*(?:من|عن)\s*عمالة منزلية|عامل منزلي|تابع.*(?:نقل|منشأة)/.test(s))f.transferType='domestic';
else if(/منشأة\s*(?:إلى|الى|->|→)\s*منشأة|نقل منشأة لمنشأة/.test(s))f.transferType='normal';
if(/(?:المنشأة|المنشاه)\s*(?:الجديدة|الجديده)|destination|هي المنشأة الجديدة/.test(s))f.party='destination';
else if(/(?:المنشأة|المنشاه)\s*(?:السابقة|القديمه|القديمة)|source/.test(s))f.party='source';
if(/(?:ما|لم|مو|غير)\s+(?:كانت\s+)?متغيب|غير متغيب|لم يكن متغيب/.test(s))f.runaway='no';else if(/(?:كان|كانت|وهو|وهي)\s*متغيب|متغيب(?:ة)? عن العمل/.test(s))f.runaway='yes';
if(/(?:ما في|لا يوجد|بدون|ليس)\s*(?:transfer ownership|نقل ملكية)|no transfer ownership/.test(s))f.ownership='no';else if(/transfer ownership\s*[:=]\s*(?:true|yes)|نقل ملكية مثبت/.test(s))f.ownership='yes';
if(/(?:لا يوجد|ما في|ما طلعت|ما طلع|no data|بدون)\s*(?:لي|له|لها)?\s*(?:بيانات\s*)?(?:في\s*)?(?:المديونية|مديوني|كويري المديوني)|(?:كويري المديونيات|المديونيات).*?(?:no data|ما طلع|لا توجد بيانات)/.test(s))f.debt='none';
else if(/(?:وجدت|ظهر|طلعت|عليه|عليها)\s*(?:لي|له|لها)?\s*مديوني|سجل مديونية|مديونية \d/.test(s))f.debt='found';
if(/(?:لا توجد|ما فيه|ما في|ما طلعت|ما طلع|no data|بدون)\s*(?:لي\s*)?(?:بيانات\s*)?(?:رخص عمل|رخصة عمل|رخص\s*(?:سابقة|مدفوعة)?|في كويري الرخص)|(?:ولا|لا)\s*(?:في\s*)?(?:الرخص|رخص عمل)/.test(s))f.wp='none';
else if(/(?:رخصة|رخص)\s*(?:عمل\s*)?(?:مدفوع|paid|سابقة)|work permit history.*paid/.test(s))f.wp='paid';
if(/(?:كويري\s*)?(?:الخروج النهائي).*?(?:no data|لا\s*(?:توجد|يوجد)\s*بيانات|ما طلع)/.test(s))f.exit='none';
else if(/(?:الخروج النهائي).*?(?:ظهر|طلعت)\s*(?:سجل|بيانات)/.test(s))f.exit='found';
if(/هندي|هندية/.test(s))f.nationality='IN';if(/يمني|يمنية/.test(s))f.nationality='YE';
const dates=[...s.matchAll(/\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4}|\d{4}\s*شهر\s*\d{1,2}\s*يوم\s*\d{1,2})\b/g)];
for(const match of dates){const token=match[0];let normalized=token;if(/شهر/.test(token)){const z=token.match(/(\d{4})\s*شهر\s*(\d{1,2})\s*يوم\s*(\d{1,2})/);normalized=z[1]+'-'+z[2]+'-'+z[3]}const d=dateValue(normalized);if(!d)continue;
const pre=s.slice(Math.max(0,match.index-55),match.index),post=s.slice(match.index+token.length,match.index+token.length+18);
if(/(?:calculate|الكالك|الاحتساب|محسوب|من حسب|من تاريخ)/.test(pre)&&!/النقل|نقلت/.test(pre.slice(-19)))f.calcDate=d;
else if(/(?:الربع|quarter)/.test(pre))f.quarterDate=d;
else if(/(?:انتهاء الإقام|تنتهي إقام|الاقامة تنتهي|الإقامة تنتهي|اقامتها تنتهي|iqama)/.test(pre))f.iqamaEnd=d;
else if(/(?:نهاية|تنتهي|انتهاء).*?(?:الرخص|paid)|(?:الرخص|paid).*?(?:انته|تنتهي)/.test(pre))f.paidEnd=d;
else if(/(?:نقل|انتقل|انتقلت|التحويل|transfer date)/.test(pre)||/نقل/.test(post))f.transferDate=d;
}
const nums=[...s.matchAll(/(?:^|[^\d])(\d{1,3}(?:,\d{3})+|\d{4,6})(?:\s*(?:ريال|ر\.س))?/g)];
for(const n of nums){const a=money(n[1]);const tail=s.slice(n.index+n[0].length,n.index+n[0].length+1);if(a===null||a<100||/^[-/]/.test(n[0])||/^[-/]/.test(tail))continue;const pre=s.slice(Math.max(0,n.index-48),n.index);
if(/(?:calculate|الكالك|الكالكيت|الحاسبة|الاحتساب)/.test(pre.slice(-25)))f.calcAmount=a;
else if(/(?:مشتك|شكوى|مبلغ|فاتورة|يطلب|قيمة)/.test(pre.slice(-35)))f.claimAmount=a;
}
return f
}
function diagnose(f={},templates={}){
const claim=f.claimAmount,calc=f.calcAmount,calcDate=f.calcDate,transfer=f.transferDate;
const result=(title,kind,description,next='',extra={})=>({title,kind,description,next, ...extra});
const need=(key,title,description)=>result(title,'need',description,question[key]?.label||'',{ask:key});
const approved=(id)=>templates[id]?.text||'';
if(!f.intent)return result('ابدئي بوصف الشكوى','need','اكتبي كلام العميل كما هو، وبعده نتائج الكويريات بأي ترتيب.','ابدئي بالشكوى ثم البيانات.');
if(f.intent==='exit'){
if(!f.debt)return need('debt','شكوى مديونية تمنع إغلاق المنشأة','شيكي على مديونيات المنشأة أولًا؛ لا نعتبر طلب الإلغاء إثبات خطأ.');
if(f.debt==='none'&&!f.exit)return need('exit','لا يوجد سجل في كويري المديونيات','شيكي على كويري الخروج النهائي باستخدام رقم المنشأة.');
if(f.debt==='none'&&f.exit==='none')return result('لم يظهر سجل في الاستعلامين','check','الخطوة التالية Robo Agent برقم المنشأة لاستخراج الإفادة الفعلية. No Data لا يثبت إلغاء الدين.','استخدمي Robo Agent. إذا ما ظهر شيء، راجعي رقم الفاتورة أو السداد وصورة الملاحظة.');
return result('مديونية إغلاق منشأة — تحتاج مطابقة','review','راجعي سجل الدين ومبلغ الفاتورة والجهة قبل تحديد الإجراء.','لا يمكن الحكم من وصف العميل وحده.');
}
if(f.intent==='link')return result('ربط رخصة العمل بالإقامة','review','هذا المسار يعتمد على آخر Paid وValidate وNICResponse والفرق بين تواريخ الرخصة والإقامة.','استخدمي زر «التحليل التفصيلي» للاستفادة من المحرك الحالي دون اختصار شروط الربط.',{legacy:'LINK'});
if(f.intent==='yemen'||f.nationality==='YE'&&/مبادرة/.test(f.description||''))return result('تحقق مبادرة العمالة اليمنية','review','المبادرة تعفي رسوم المديونيات بشروطها، ولا تعفي المقابل المالي. لا يكفي أن العامل يمني أو متغيب وحده.','تحققي من تاريخ التغيب قبل 1/1/1448 هـ وتاريخ النقل وتجديد الرخصة خلال 11 أكتوبر–10 ديسمبر 2026، ونوع المبلغ.',{legacy:'YEMEN'});
if(f.transferType==='domestic'){
if(!transfer)return need('transferDate','نقل عمالة منزلية إلى منشأة','نتحقق من تاريخ النقل قبل المقارنة.');
if(!f.party)return need('party','نقل عمالة منزلية إلى منشأة','حددي هل المشتكي هو المنشأة الجديدة.');
if(f.party!=='destination')return result('جهة المنشأة لا تطابق المثال','review','المثال المثبت يخص المنشأة الجديدة بعد النقل.','راجعي النقل الذي يخص المطالبة.');
if(!f.wp)return need('wp','نقل عمالة منزلية — نراجع الرخص','شيكي Get Work Permit History.');
if(!f.debt)return need('debt','نقل عمالة منزلية — نراجع الدين','شيكي كويري المديونيات، ولا تخلطين بين الدين والمتأخرات.');
if(f.debt==='found')return result('يوجد سجل مديونية يحتاج فصله','review','وجود دين يغير مسار التحقق؛ افصلي مبلغ الدين عن Calculate.','راجعي مصدر المبلغ أولًا.');
if(f.wp==='paid')return result('ظهر تاريخ رخصة سابقة','review','حالة النقل من عمالة منزلية بدون رخص سابقة لا تنطبق تلقائيًا.','راجعي أحدث Paid والربع ثم Calculate.');
if(!f.calcAmount&&f.calcAmount!==0)return need('calcAmount','المرجح: مقابل مالي بعد نقل عمالة منزلية','افتحي Calculate وتحققي من مبلغ المقابل.');
if(!calcDate)return need('calcDate','قارني بداية الاحتساب بتاريخ النقل','مبلغ Calculate وحده لا يكفي.');
if(transfer!==calcDate)return result('تاريخ الاحتساب مختلف عن النقل','review','تاريخ النقل '+printDate(transfer)+' بينما بداية Calculate '+printDate(calcDate)+'.','راجعي سبب الاختلاف قبل اختيار الإفادة.');
if(claim===undefined||claim==='')return need('claimAmount','بداية الاحتساب مطابقة للنقل','نحتاج مطابقة مبلغ الشكوى أيضًا.');
if(!amountEqual(calc,claim))return result('المبلغ غير مطابق للشكوى','review','العميل يشتكي من '+formatAmount(claim)+'، وCalculate يعرض '+formatAmount(calc)+'.','راجعي هل الفاتورة ونفس المنشأة والفترة.');
const text='حسب قواعد العمل يتم تجديد رخصة العمل للموظف (عامل منزلي-تابع) بعد نقله من كفالة فردية بالاعتماد على تاريخ النقل '+printDate(transfer)+' وليس تاريخ الاقامة.';
return result('نقل عمالة منزلية — الاحتساب مطابق','ready','لا تظهر رخص سابقة أو مديونية في النتائج التي أدخلتيها، والمنشأة هي الجديدة. بداية Calculate ومبلغه يطابقان النقل والشكوى.','الإفادة المعتمدة من الحالات المؤكدة. راجعي تطابق العامل والفاتورة قبل الإرسال.',{reply:text,rule:'نقل عمالة منزلية → منشأة'});
}
if(f.intent==='debt'){
if(!f.debt)return need('debt','نحدد هل المطالبة مديونية فعلية','ابدئي بكويري المديونيات وليس Calculate.');
if(f.debt==='none')return result('لا يظهر سجل دين','check','ممكن المطالبة متأخرات مقابل مالي وليست مديونية.','قارني مبلغ العميل بـ Calculate؛ ولا تفترضي أن المديونية ملغاة.',{switchTo:'levy'});
if(!f.transferType)return need('transferType','ظهرت مديونية','وش نوع النقل من الكويري؟');
if(!f.runaway)return need('runaway','تحديد المسؤول عن مديونية النقل','وش حالة Runaway وقت النقل؟');
if(!f.ownership)return need('ownership','نراجع نقل الملكية','هل Transfer Ownership مثبت؟');
if(!f.party)return need('party','تحديد جهة تحميل الدين','المشتكي Source ولا Destination؟');
if(f.ownership!=='no'||f.runaway==='unknown'||f.ownership==='unknown')return result('تحتاج مراجعة مسار مختلف','review','نقل الملكية أو غياب إثبات التغيب يمنع تطبيق قاعدة النقل العادي.','افتحي التحليل التفصيلي لمسار الدين.',{legacy:'DEBT'});
if(f.runaway==='yes')return result('مديونية نقل عامل متغيب','review','القاعدة الموثقة لحالة التغيب تتجه إلى المنشأة الجديدة، لكن يلزم مطابقة سجل الدين وفترة النقل والجهة.','تحققي من مبلغ سجل الدين والجهة؛ لا تستخدمي Calculate لإثبات المديونية.',{legacy:'RUNAWAY'});
if(f.transferType==='normal'&&f.party==='source'){
if(!f.transferDate)return need('transferDate','مديونية نقل عادي — تحققي من النقل','خذي تاريخ النقل الفعلي لسجل المديونية.');
if(f.claimAmount===undefined)return need('claimAmount','مديونية على المنشأة السابقة','خذي مبلغ الشكوى.');
if(f.debtAmount===undefined)return need('debtAmount','مطابقة الدين بالشكوى','كم مبلغ سجل المديونية لنفس المنشأة والعامل والنقل؟');
if(!amountEqual(f.claimAmount,f.debtAmount))return result('مبلغ الدين لا يطابق الشكوى','review','لا ترسلي إفادة صحة المديونية قبل مطابقة المبلغ والسجل.','راجعي هل هناك أكثر من مديونية أو طلب مختلف.');
return result('مديونية نقل عادي على المنشأة السابقة','check','مبلغ المديونية يطابق الشكوى والنقل عادي بلا تغيب أو نقل ملكية.','أكدي أن فترة السجل تخص نفس النقل ثم راجعي الإفادة المعتمدة.',{rule:'R-024',legacy:'DEBT'});
}
return result('الجهة أو نوع النقل يحتاج مطابقة','review','لا تعطي إفادة المنشأة السابقة لهذا السجل تلقائيًا.','راجعي Source/Destination وسجل المديونية.',{legacy:'DEBT'});
}
if(f.intent==='levy'||f.intent==='unknown'){
if(!f.debt)return need('debt','المرجح: رسوم أو متأخرات','أول شيء شيكي هل فيه مديونية تخص نفس المبلغ.');
if(f.debt==='found')return result('ظهر دين أيضًا','review','وجود مديونية لا يعني أن كل الرسوم دين؛ قارني مبلغ الشكوى بCalculate وسجل الدين.', 'حددي مصدر نفس المبلغ.',{legacy:'LEVY'});
if(!f.wp)return need('wp','لا يوجد سجل دين مطابق','وش نتيجة Get Work Permit History؟');
if(f.wp==='paid'){
if(!f.paidEnd)return need('paidEnd','ظهر سجل رخصة عمل','خذي انتهاء أحدث رخصة Paid.');
if(!f.quarterDate)return need('quarterDate','نحدد مرجع الاحتساب','قارني تاريخ الربع السنوي بنهاية آخر Paid.');
const latest=f.paidEnd>=f.quarterDate?f.paidEnd:f.quarterDate;
if(!f.calcDate)return need('calcDate','الأحدث بين الرخصة والربع: '+printDate(latest),'شيكي تاريخ بداية Calculate.');
if(f.calcDate!==latest)return result('بداية Calculate لا تطابق المرجع الأحدث','review','المقارنة بين آخر Paid '+printDate(f.paidEnd)+' والربع '+printDate(f.quarterDate)+' تشير إلى '+printDate(latest)+'.','راجعي تفاصيل النقل أو القاعدة الخاصة قبل الإفادة.');
if(f.calcAmount===undefined)return need('calcAmount','تاريخ Calculate مطابق للأحدث','باقي مبلغ Calculate.');
if(f.claimAmount===undefined)return need('claimAmount','باقي مطابقة المبلغ','كم مبلغ الشكوى؟');
if(!amountEqual(f.claimAmount,f.calcAmount))return result('مبلغ Calculate مختلف عن الشكوى','review','لا يوجد تطابق مالي مثبت.','تحققي من الفاتورة والمنشأة والفترة.');
const id=f.paidEnd>=f.quarterDate?'R-009a':'R-009c';
const body=approved(id).replace('()', '('+printDate(latest)+')');
return result('مقابل مالي — التاريخ والمبلغ متطابقان','ready','بداية Calculate تساوي المرجع الأحدث ('+printDate(latest)+')، والمبلغ يطابق الشكوى.','راجعي استبعاد الحالات الخاصة قبل إرسال النص المعتمد.',{reply:body||null,rule:id,legacy:'LEVY'});
}
return result('ما فيه رخص سابقة','check','نحتاج تحديد مرجع الاحتساب من نوع النقل وتاريخ الخدمة والإقامة، وليس الاستنتاج من No Data وحدها.','شيكي تفاصيل النقل ثم Calculate.',{legacy:'LEVY'});
}
return result('الحالة تحتاج تحققًا إضافيًا','review','أدخلي بيانات الكويريات الفعلية، ولا نعتمد وصف العميل وحده.','افتحي التحليل التفصيلي إذا الحالة غير موجودة هنا.');
}
return {labels,question,dateValue,printDate,money,amountEqual,detectIntent,extract,diagnose};
});