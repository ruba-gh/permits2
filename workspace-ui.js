/* Main workspace: edit the verified facts in place, grouped by their query. */
(()=>{
'use strict';
const analysis=document.getElementById('analysis'),C=window.L2Conversation,W=window.L2Workspace,K=window.KNOWLEDGE;
if(!analysis||!C||!W||!K)return;
const by=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const yn=[['yes','نعم'],['no','لا']];
const parties=[['source','المنشأة السابقة (Source)'],['destination','المنشأة الجديدة (Destination)'],['other','جهة أخرى']];
const schema={
 description:{label:'وصف الشكوى',type:'textarea'},claimAmount:{label:'مبلغ الشكوى (ريال)',type:'amount'},claimStatus:{label:'إذا لم يذكر العميل مبلغًا',choices:[['none','لم يذكر مبلغًا محددًا']]},
 debt:{label:'نتيجة كويري المديونيات',choices:[['found','توجد مديونية'],['none','لا توجد مديونية / No Data']]},
 debtMonths:{label:'عدد أشهر المديونية',type:'integer'},debtAmount:{label:'مبلغ المديونية (ريال)',type:'amount'},
 quarterDate:{label:'أحدث تاريخ ربع سنوي',type:'date'},quarterStatus:{label:'توفر تاريخ الربع',choices:[['none','لا يوجد تاريخ ربع في النتيجة']]},
 debtParty:{label:'المنشأة المحمّلة بالمديونية',choices:parties},
 claimSource:{label:'المبلغ المعترض عليه (بعد التحقق)',choices:[['debt','سجل المديونية الفعلي'],['levy','متأخرات منفصلة عن الدين']]},
 debtStart:{label:'بداية فترة الدين الفعلية',type:'date'},debtEnd:{label:'نهاية فترة الدين الفعلية',type:'date'},
 backend:{label:'مصدر سجل الرخص',choices:[['qiwa','باك قوى'],['other','مصدر آخر']]},
 coverage:{label:'هل الرخصة المدفوعة تخص نفس السجل والسورس؟',choices:[['same','نعم، تم التحقق'],['different','لا']]},
 periodVerified:{label:'تحققتِ من أن فترة الدين تخص النقل وغير مغطاة بـ Paid قبل النقل؟',choices:yn},
 wp:{label:'نتيجة كويري الرخص',choices:[['paid','توجد رخصة مدفوعة (Paid)'],['none','لا توجد رخص / No Data'],['other','توجد سجلات أخرى دون Paid مؤكد']]},
 paidStart:{label:'بداية أحدث رخصة مدفوعة',type:'date'},paidEnd:{label:'نهاية أحدث رخصة مدفوعة',type:'date'},
 duplicate:{label:'رخص مدفوعة مكررة',choices:yn},previousStart:{label:'بداية الرخصة السابقة',type:'date'},previousEnd:{label:'نهاية الرخصة السابقة',type:'date'},
 violation:{label:'هل ثبتت رخصة سنة وإقامة سنتين؟',choices:yn},
 transferDate:{label:'تاريخ النقل',type:'date'},transferType:{label:'نوع النقل',choices:[['normal','منشأة → منشأة'],['domestic','عمالة منزلية → منشأة'],['dependent','تابع → منشأة'],['other','نوع آخر / لا يوجد نقل']]},
 party:{label:'المنشأة المشتكية',choices:parties},runaway:{label:'متغيب وقت النقل (Runaway)',choices:yn},
 ownership:{label:'نقل الملكية (Transfer Ownership)',choices:yn},previousTransfer:{label:'تاريخ النقل السابق إن وجد',type:'date'},
 nationality:{label:'الجنسية',choices:[['YE','يمنية'],['SA','سعودية'],['EG','مصرية'],['BD','بنغلاديشية'],['PK','باكستانية'],['IN','هندية'],['other','أخرى']]},
 iqamaEnd:{label:'انتهاء الإقامة',type:'date'},employment:{label:'حالة العامل الحالية',choices:[['active','على رأس العمل'],['runaway','متغيب'],['other','أخرى']]},
 calcMonths:{label:'مدة التجديد المختارة',choices:[['3','3 أشهر'],['6','6 أشهر'],['9','9 أشهر'],['12','12 شهرًا']]},
 calcDate:{label:'بداية احتساب Calculate',type:'date'},calcAmount:{label:'مبلغ Calculate (ريال)',type:'amount'},
 validate:{label:'نتيجة Validate',choices:[['active','الرخصة سارية / غير مستخدمة'],['periods','خيارات 3 / 6 / 9 / 12'],['error','خطأ أو نتيجة أخرى']]},
 asof:{label:'تاريخ التقييم (اختياري)',type:'date'},nicStart:{label:'بداية الرخصة في الداخلية',type:'date'},nicEnd:{label:'نهاية الرخصة في الداخلية',type:'date'},nicDuration:{label:'مدة الرخصة في الداخلية (أشهر)',type:'integer'},span:{label:'هل مدة الرخصة المدفوعة 6 أشهر؟',choices:yn},sheetDuplicate:{label:'هل الفترة موجودة مسبقًا بالشيت؟',choices:yn},
 exit:{label:'نتيجة كويري الخروج النهائي',choices:[['none','No Data'],['found','ظهر سجل']]}
};
const root=document.createElement('section');root.id='workspaceApp';root.className='workspace-app';
const field=(key,extra='')=>{
 const item=schema[key],id='ws_'+key;
 const control=item.choices?'<select id="'+id+'" data-fact="'+key+'"><option value="">—</option>'+item.choices.map(([v,t])=>'<option value="'+v+'">'+safe(t)+'</option>').join('')+'</select>':item.type==='textarea'?'<textarea id="'+id+'" data-fact="'+key+'" rows="2" autocomplete="off" placeholder="اكتبي وصف الشكوى بدون بيانات شخصية"></textarea>':'<input id="'+id+'" data-fact="'+key+'" autocomplete="off" type="text" '+(item.type==='date'?'dir="ltr" inputmode="text" placeholder="DD-MM-YYYY"':item.type==='amount'||item.type==='integer'?'dir="ltr" inputmode="decimal" placeholder="—"':'')+'>';
 return '<div class="ws-row '+(item.type==='textarea'?'ws-description ':'')+extra+'" data-row="'+key+'"><label for="'+id+'">'+safe(item.label)+'</label><div class="ws-value">'+control+'<small class="ws-error" id="ws_error_'+key+'" hidden></small></div></div>';
};
const group=(id,title,query,body)=>'<section class="ws-group" id="'+id+'"><div class="ws-group-head"><h3>'+title+'</h3>'+(query?'<small dir="ltr">'+query+'</small>':'')+'</div>'+body+'</section>';
root.innerHTML='<div class="ws-top"><h2>المعلومات اللي تأكدنا منها</h2><div class="ws-actions"><button type="button" class="sub" id="wsLegacy">التحليل التفصيلي</button><button type="button" class="sub" id="wsReset">تذكرة جديدة</button></div></div><div class="ws-layout"><form class="ws-card ws-inputs" id="wsForm" autocomplete="off">'+
 group('wsComplaint','شكوى العميل','',field('description')+field('claimAmount')+field('claimStatus','ws-no-claim'))+
 group('wsDebt','المديونيات','Get Indebtedness Details',field('debt')+field('debtMonths','ws-debt-field')+field('debtAmount','ws-debt-field')+field('debtParty','ws-debt-field')+field('quarterDate')+field('quarterStatus','ws-quarter-status')+field('claimSource','ws-source-field')+'<details class="ws-extra ws-debt-field" id="wsDebtExtra"><summary>تفاصيل فترة المديونية (عند الحاجة)</summary>'+field('debtStart')+field('debtEnd')+field('backend')+field('coverage')+'</details>'+field('periodVerified','ws-period-field'))+
 group('wsPermits','رخص العمل','Get Work Permit History',field('wp')+field('paidStart','ws-paid-field')+field('paidEnd','ws-paid-field')+field('duplicate','ws-paid-field')+'<details class="ws-extra ws-paid-field"><summary>الرخصة السابقة (اختياري)</summary>'+field('previousStart')+field('previousEnd')+'</details>'+field('violation','ws-violation-field'))+
 group('wsTransfer','تفاصيل النقل','Transfer Details',field('transferDate')+field('transferType')+field('party')+field('runaway')+field('ownership')+'<details class="ws-extra"><summary>نقل سابق (اختياري)</summary>'+field('previousTransfer')+'</details>')+
 group('wsWorker','بيانات العامل','Interior / MLSD',field('nationality')+field('iqamaEnd')+field('employment'))+
 group('wsCalculate','المقابل المالي','Calculate',field('calcMonths')+field('calcDate')+field('calcAmount'))+
 group('wsValidate','التحقق من الربط','Validate API',field('validate')+field('asof'))+
 group('wsNIC','بيانات الرخصة في الداخلية','NICResponse',field('nicStart')+field('nicEnd')+field('nicDuration')+field('span')+field('sheetDuplicate'))+
 group('wsExit','الخروج النهائي','',field('exit'))+
 '<div class="ws-footer"><button class="primary" type="submit">تحليل الحالة</button><small>البيانات تبقى في هذه الصفحة فقط.</small></div></form>'+
 '<div class="ws-result ws-card" id="wsResult" tabindex="-1" aria-live="polite"><h2>نتيجة التحليل</h2><div id="wsOutcome"></div></div></div>';
const legacyBack=document.createElement('div');legacyBack.id='wsBackHolder';legacyBack.className='hidden';legacyBack.innerHTML='<button type="button" class="sub" id="wsBack">← العودة لبيانات التذكرة</button>';
analysis.prepend(legacyBack);analysis.prepend(root);
const form=by('wsForm'),controls=[...form.querySelectorAll('[data-fact]')];
let finalResult=null,matched=false,lastRoute='';
const hide=(el,hidden)=>el.classList.toggle('ws-hidden',hidden);
const toggle=(sel,show)=>root.querySelectorAll(sel).forEach(el=>hide(el,!show));
function legacy(route){
 analysis.classList.remove('workspace-active');document.body.classList.remove('workspace-screen');legacyBack.classList.remove('hidden');
 if(route&&by('category')&&Array.from(by('category').options).some(o=>o.value===route)){by('category').value=route;by('category').dispatchEvent(new Event('change',{bubbles:true}));}
 window.scrollTo({top:0,behavior:'smooth'});
}
function back(){analysis.classList.add('workspace-active');document.body.classList.add('workspace-screen');legacyBack.classList.add('hidden');update()}
by('wsLegacy').onclick=()=>legacy();by('wsBack').onclick=back;
function read(){
 const f={},errors=[];
 for(const el of controls){
  const key=el.dataset.fact,meta=schema[key],raw=el.value.trim(),row=el.closest('.ws-row'),err=by('ws_error_'+key);let value=raw,error='';
  if(raw&&meta.type==='date'){value=C.dateValue(raw);if(!value)error='التاريخ غير صحيح. يوم-شهر-سنة أو سنة-شهر-يوم.'}
  if(raw&&['amount','integer'].includes(meta.type)){value=C.money(raw);if(value===null||(meta.type==='integer'&&!Number.isInteger(value)))error='أدخلي رقمًا صحيحًا.'}
  if(raw&&!error)f[key]=value;
  row.classList.toggle('ws-filled',!!raw&&!error);
  el.setAttribute('aria-invalid',String(!!error));err.hidden=!error;err.textContent=error;
  if(error)errors.push(key);
 }
 // Hidden dependencies must never become evidence for another case.
 if(f.debt!=='found')for(const k of ['debtMonths','debtAmount','debtParty','debtStart','debtEnd','backend','coverage','periodVerified','claimSource'])delete f[k];
 if(f.wp!=='paid')for(const k of ['paidStart','paidEnd','duplicate','previousStart','previousEnd','violation'])delete f[k];
 if(f.duplicate!=='yes')delete f.violation;
 if(f.quarterDate)delete f.quarterStatus;
 if(f.quarterStatus==='none')delete f.quarterDate;
 return {f,errors};
}
const existsClaim=f=>f.claimAmount!==undefined;
function update(){
 const {f,errors}=read();let r=W.analyze(f,K.templates);
 const found=f.debt==='found',paid=f.wp==='paid';
 toggle('.ws-debt-field',found);toggle('.ws-paid-field',paid);toggle('.ws-quarter-status',!f.quarterDate);
 toggle('.ws-source-field',found&&(r.showSource||f.claimSource||!f.claimAmount));
 toggle('.ws-period-field',found&&(r.showDebtPeriod||f.periodVerified));
 toggle('.ws-violation-field',paid&&f.duplicate==='yes'&&(r.showViolation||f.violation));
 toggle('#wsCalculate',!!r.showCalc);toggle('#wsExit',!!r.showExit);toggle('#wsValidate',!!r.showLink);toggle('#wsNIC',!!r.showLink);toggle('.ws-no-claim',!existsClaim(f));
 const visibleErrors=errors.filter(k=>!by('ws_'+k).closest('.ws-hidden'));
 if(visibleErrors.length)r={kind:'need',title:'صححي الحقول المحددة',description:'بعض القيم غير صالحة ولن تستخدم في التحليل.',missing:visibleErrors,showCalc:r.showCalc};
 finalResult=r;lastRoute=r.route||r.legacy||'';
 const missing=(r.missing||[]).filter(k=>schema[k]);
 root.querySelectorAll('.ws-row').forEach(row=>row.classList.toggle('ws-pending',missing.includes(row.dataset.row)));
 if(missing.some(k=>['debtStart','debtEnd','coverage','backend'].includes(k)))by('wsDebtExtra').open=true;
 const status={ready:'إفادة مقترحة',need:'ناقصنا بيانات',review:'يحتاج تحقق',check:'الخطوة التالية'}[r.kind]||'النتيجة';
 const notes=r.notes?.length?'<ul class="ws-notes">'+r.notes.map(n=>'<li>'+safe(n)+'</li>').join('')+'</ul>':'';
 const missingHtml=missing.length?'<div class="ws-next"><h4>وش باقي؟</h4>'+missing.map(k=>'<button type="button" class="ws-missing" data-focus="'+k+'">'+safe(schema[k].label)+' <span>‹</span></button>').join('')+'</div>':'';
 const ready=r.kind==='ready'&&r.reply;
 by('wsOutcome').innerHTML='<div class="ws-status '+safe(r.kind)+'">'+status+'</div><h3>'+safe(r.title)+'</h3><p>'+safe(r.description)+'</p>'+notes+(r.next?'<div class="ws-next-action">'+safe(r.next)+'</div>':'')+missingHtml+
 (ready?'<div class="ws-reply"><div class="ws-reply-head"><h4>الإفادة المعتمدة</h4><span>'+safe(r.rule||'')+'</span></div><pre>'+safe(r.reply)+'</pre><label class="ws-check"><input type="checkbox" id="wsVerified" '+(matched?'checked':'')+'>راجعت مطابقة العامل والمنشأة والفترة والنص.</label><button class="primary" type="button" id="wsCopy" '+(matched?'':'disabled')+'>نسخ الإفادة</button></div>':r.kind==='ready'?'<p>النص المعتمد غير متوفر لهذا المسار. راجعي مرجع الإفادات.</p>':'')+
 (lastRoute&&!ready?'<button class="sub ws-detail" type="button" id="wsRoute">فتح المسار التفصيلي</button>':'');
 by('wsOutcome').querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{const el=by('ws_'+b.dataset.focus);el.closest('details')?.setAttribute('open','');el.scrollIntoView({block:'center',behavior:'smooth'});el.focus({preventScroll:true})});
 if(by('wsRoute'))by('wsRoute').onclick=()=>legacy(lastRoute);
 if(by('wsVerified'))by('wsVerified').onchange=e=>{matched=e.target.checked;by('wsCopy').disabled=!matched};
 if(by('wsCopy'))by('wsCopy').onclick=async()=>{if(!matched||!finalResult?.reply)return;try{await navigator.clipboard.writeText(finalResult.reply);by('wsCopy').textContent='تم النسخ'}catch{by('wsCopy').textContent='تعذر النسخ؛ حددي النص يدويًا'}};
}
function clearKeys(keys){for(const k of keys)if(by('ws_'+k))by('ws_'+k).value=''}
form.addEventListener('input',e=>{
 matched=false;const k=e.target.dataset.fact;
 if(k==='debt'&&e.target.value!=='found')clearKeys(['debtMonths','debtAmount','debtParty','claimSource','debtStart','debtEnd','backend','coverage','periodVerified']);
 if(k==='wp'&&e.target.value!=='paid')clearKeys(['paidStart','paidEnd','duplicate','previousStart','previousEnd','violation']);
 if(k==='duplicate'&&e.target.value!=='yes')clearKeys(['violation']);
 if(k==='claimAmount'&&e.target.value)clearKeys(['claimStatus']);
 if(k==='claimStatus'&&e.target.value)clearKeys(['claimAmount']);
 if(k==='quarterDate'&&e.target.value)clearKeys(['quarterStatus']);
 if(k==='quarterStatus'&&e.target.value==='none')clearKeys(['quarterDate']);
 if(['debtMonths','debtAmount','debtParty','debtStart','debtEnd','paidStart','paidEnd','transferDate','transferType','party','runaway','ownership','claimAmount'].includes(k))clearKeys(['periodVerified']);
 if(['claimAmount','debtAmount'].includes(k))clearKeys(['claimSource']);
 if(['debt','wp','transferDate','transferType','party','paidEnd','quarterDate','quarterStatus','calcMonths'].includes(k))clearKeys(['calcDate','calcAmount']);
 update();
});
form.addEventListener('change',e=>{const key=e.target.dataset.fact;if(schema[key]?.type==='date'){const d=C.dateValue(e.target.value);if(d)e.target.value=C.printDate(d)}});
form.onsubmit=e=>{e.preventDefault();update();by('wsResult').scrollIntoView({behavior:'smooth',block:'start'});by('wsResult').focus({preventScroll:true})};
by('wsReset').onclick=()=>{if(controls.some(el=>el.value)&&!window.confirm('تذكرة جديدة؟ سيتم مسح البيانات الحالية.'))return;form.reset();matched=false;root.querySelectorAll('details').forEach(d=>d.open=false);update();by('ws_description').focus()};
const oldJump=by('jumpResult')?.onclick;
if(by('jumpResult'))by('jumpResult').onclick=()=>{document.querySelector('[data-tab="analysis"]').click();if(analysis.classList.contains('workspace-active')){by('wsResult').scrollIntoView({block:'nearest'});by('wsResult').focus({preventScroll:true})}else oldJump?.()};
back();
})();
