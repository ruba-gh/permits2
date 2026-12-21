/* Local evidence comparisons. No tariff, debt rounding or eligibility rules added. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.L2Evidence=api})(typeof window==='object'?window:globalThis,()=>{
'use strict';
const validDate=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s};
const fmt=s=>s.split('-').reverse().join('-');
function debt(f){
 const missing=[],notes=[];const result=(kind,detail)=>({kind,detail,missing,notes});
 if(f.debt!=='yes')return result(f.debt==='no'?'no-debt':'missing',f.debt==='no'?'لا يوجد سجل دين مطابق بعد التحقق؛ افحصي مصدر الرسوم بدل الحكم على المديونية.':'ابدئي بسجل Get Indebtedness Details.');
 if(f.runaway==='yes'||f.ownership==='yes'||f.normal==='no')return result('other','هذه ليست حالة نقل عادي مثبتة؛ راجعي المسار الموافق لبيانات النقل.');
 for(const [k,label] of Object.entries({normal:'نوع النقل',runaway:'Runaway وقت النقل',ownership:'Transfer Ownership',party:'جهة تحميل الدين',transfer:'Transfer Date'}))if(!f[k])missing.push(label);
 if(f.party==='destination'||f.party==='other')notes.push('جهة التحميل ليست Source في هذا النقل؛ لا تفترضي أن هذا هو النقل أو الدين المعني.');
 if(f.claim!==''&&f.amount!==''&&Number.isFinite(+f.claim)&&Number.isFinite(+f.amount)){if(Math.round(+f.claim*100)!==Math.round(+f.amount*100))return result('conflict','مبلغ السجل لا يساوي مبلغ المطالبة؛ تحققي من الفاتورة المطابقة بدل جمع السجلات.');notes.push('مبلغ السجل يطابق مبلغ المطالبة؛ هذا لا يثبت صحة الاحتساب.')}
 const dates=['transfer','debtStart','debtEnd','paidStart','paidEnd'];
 for(const k of dates)if(f[k]&&!validDate(f[k]))return result('conflict','يوجد تاريخ غير صالح.');
 if(f.debtStart&&f.debtEnd&&f.debtStart>f.debtEnd||f.paidStart&&f.paidEnd&&f.paidStart>f.paidEnd)return result('conflict','بداية الفترة بعد نهايتها؛ راجعي التواريخ.');
 if(f.paidEnd&&f.transfer){const d=Math.round((Date.parse(f.transfer)-Date.parse(f.paidEnd))/86400000);notes.push(d>0?'آخر Paid ينتهي قبل النقل بـ '+d+' يوم (فرق خام).':d<0?'آخر Paid ينتهي بعد النقل بـ '+(-d)+' يوم.':'نهاية Paid توافق يوم النقل؛ راجعي حدود السريان.')}
 if(f.debtStart&&f.debtEnd)notes.push('فترة الدين: '+fmt(f.debtStart)+' ← '+fmt(f.debtEnd)+'.');
 if(f.paidStart&&f.paidEnd&&f.debtStart&&f.debtEnd){
  if(f.paidStart<=f.debtStart&&f.paidEnd>=f.debtEnd)notes.push('فترة الدين المدخلة مغطاة بالكامل بفترة Paid المدخلة.');
  else if(f.paidStart<=f.debtEnd&&f.paidEnd>=f.debtStart)notes.push('هناك تداخل جزئي بين فترة الدين وPaid؛ لا نستنتج الحذف.');
  else notes.push('لا تداخل بين الفترتين المدخلتين؛ افحصي أي رخص Paid أقدم.');
 }
 if(missing.length)return result('missing','استكملي بيانات النقل والجهة الواردة أدناه.');
 if(f.party!=='source')return result('review','لا يمكن إثبات صحة دين النقل العادي على المنشأة السابقة من هذه الجهة.');
 if(f.normal==='yes'&&f.runaway==='no'&&f.ownership==='no'&&dates.every(k=>validDate(f[k]))&&f.backend==='qiwa'&&f.coverage==='same'&&f.paidStart<f.transfer&&f.paidEnd>f.transfer&&f.paidStart<=f.debtStart&&f.paidEnd>=f.debtEnd&&f.debtEnd<=f.transfer&&f.claim!==''&&f.amount!==''&&+f.claim>0&&Math.round(+f.claim*100)===Math.round(+f.amount*100))return result('wp055','مرشح WP-055: فترة الدين نفسها مغطاة بالكامل برخصة Paid للسورس، سارية قبل النقل، من باك قوى. تحققي من تطابق السجل قبل التصعيد.');
 if(f.paidEnd&&f.transfer&&f.paidEnd<f.transfer&&f.debtStart&&f.debtEnd&&f.debtStart>f.paidEnd&&f.debtEnd<=f.transfer&&f.party==='source')return result('review','التواريخ والجهة تتوافق مبدئياً مع احتمال دين نقل عادي. لا توجد معادلة موثقة تثبت المبلغ والأرباع من هذه البيانات وحدها؛ راجعي R-024 بعد التحقق من الاستحقاق.');
 return result('review','لا تكفي الأدلة لإثبات صحة الدين أو خطئه؛ قارني فترة الدين الفعلية مع جميع الرخص المدفوعة للنقل المعني. لا تستخدمي Calculate لإثبات الدين.');
}
function fillLinkTemplate(template,wp,iq){if(!validDate(wp)||!validDate(iq))return template;let i=0;return template.replace(/تاريخ 0/g,()=> 'تاريخ '+fmt([wp,iq][i++]||iq))}
return {debt,fillLinkTemplate};
});
