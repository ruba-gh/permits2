/* Compact adaptive workspace. Local evidence only; no query data is persisted. */
(()=>{
'use strict';
const analysis=document.getElementById('analysis'),C=window.L2Conversation,W=window.L2Workspace,K=window.KNOWLEDGE;
if(!analysis||!C||!W||!K)return;
const by=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const yn=[['yes','نعم'],['no','لا']];
const parties=[['source','Source · السابقة'],['destination','Destination · الجديدة'],['other','أخرى']];
const schema={
 intentOverride:{label:'موضوع الشكوى',choices:[['levy','مقابل مالي'],['debt','مديونية'],['link','ربط / تجديد'],['exit','خروج نهائي'],['yemen','مبادرة اليمنيين']]},
 description:{label:'وصف الشكوى',type:'textarea',placeholder:'اختياري إذا كانت البيانات كافية'},claimAmount:{label:'مبلغ الشكوى',type:'amount',placeholder:'ريال (اختياري)'},
 debt:{label:'نتيجة المديونيات',choices:[['found','توجد مديونية'],['zero','مديونية صفرية'],['none','No Data']]},
 debtType:{label:'نوع الدين بعد التحقق',choices:[['workPermit','رخص عمل'],['finalExit','خروج نهائي'],['other','ليس رخصًا ولا خروجًا نهائيًا']]},
 wafideen:{label:'العامل موجود في شيت الوافدين؟',choices:yn},wafideenRange:{label:'فترة الإعفاء من الشيت',type:'period',keys:['wafideenStart','wafideenEnd']},wafideenAmount:{label:'المبلغ المستحق في الشيت',type:'amount'},
 quarterStatus:{label:'هل ظهر ربع سنوي؟',choices:[['found','نعم'],['none','لا']]},otherQuarterDate:{label:'ربع آخر (اختياري)',type:'date'},zeroLinked:{label:'هل انعكس الدين الصفري بقوى؟',choices:yn},transferQuarter:{label:'ربع النقل المرتبط',type:'date'},transferQuarterStart:{label:'Start Date لربع النقل',type:'date'},
 debtCreated:{label:'تاريخ إنشاء المديونية (اختياري)',type:'date'},debtMonths:{label:'الأشهر (اختياري)',type:'integer'},debtAmount:{label:'مبلغ المديونية (عند الحاجة)',type:'amount'},quarterDate:{label:'أحدث ربع سنوي',type:'date'},
 debtParty:{label:'جهة تحميل الدين',choices:parties},claimSource:{label:'مصدر المبلغ المعترض عليه',choices:[['debt','سجل الدين'],['levy','متأخرات منفصلة']]},
 debtPeriod:{label:'فترة الدين الفعلية',type:'period',keys:['debtStart','debtEnd']},
 backend:{label:'مصدر الرخص',choices:[['qiwa','باك قوى'],['other','مصدر آخر']]},coverage:{label:'الرخصة لنفس السجل والسورس؟',choices:[['same','نعم'],['different','لا']]},
 periodVerified:{label:'فترة الدين تخص النقل وغير مغطاة برخصة Paid؟',choices:yn},
 wp:{label:'نتيجة الرخص',choices:[['paid','Paid'],['none','No Data'],['other','غير مدفوعة / أخرى']]},
 paidPeriod:{label:'أحدث رخصة مدفوعة',type:'period',keys:['paidStart','paidEnd']},
 duplicate:{label:'رخص مكررة',choices:yn},
 previousPeriod:{label:'الرخصة السابقة المدفوعة (اختياري)',type:'period',keys:['previousStart','previousEnd']},
 violation:{label:'ثبتت رخصة سنة وإقامة سنتين؟',choices:yn},
 transferType:{label:'نوع النقل',choices:[['normal','منشأة لمنشأة'],['domestic','عمالة منزلية'],['dependent','تابع'],['none','لا نقل'],['other','أخرى']]},
 transferDate:{label:'تاريخ النقل',type:'date'},party:{label:'المنشأة المشتكية',choices:parties},
 runaway:{label:'متغيب وقت النقل',choices:yn},ownership:{label:'نقل ملكية',choices:yn},previousTransfer:{label:'نقل سابق (اختياري)',type:'date'},
 nationality:{label:'الجنسية',choices:[['YE','يمني/يمنية'],['other','أخرى']]},
 iqamaEnd:{label:'انتهاء الإقامة',type:'date'},employment:{label:'الحالة الحالية',choices:[['active','على رأس العمل'],['runaway','متغيب'],['other','أخرى']]},
 calcMonths:{label:'مدة التجديد (اختياري)',choices:[['3','3'],['6','6'],['9','9'],['12','12']]},
 calcDate:{label:'بداية الاحتساب',type:'date'},calcAmount:{label:'مبلغ Calculate (اختياري)',type:'amount'},calcMatch:{label:'المبلغ مطابق للمطالبة؟',choices:yn},
 mlsdIqamaEnd:{label:'انتهاء الإقامة في MLSD',type:'date'},verifiedReference:{label:'تاريخ المرجع المؤكد (إذا مختلف)',type:'date'},referenceType:{label:'نوع المرجع المؤكد',choices:[['paid','رخصة'],['quarter','ربع']]},referenceConfirmed:{label:'أكدتِ المرجع لهذه الحالة؟',choices:yn},
 exemptionComplaint:{label:'اعتراض على الإعفاء؟',choices:yn},exemptionStatus:{label:'نتيجة التحقق من الإعفاء',choices:[['active','ساري حتى تاريخ'],['none','غير مستحق'],['unknown','لم يتضح']]},exemptionEnd:{label:'نهاية الإعفاء',type:'date'},dailyRate:{label:'المعدل اليومي الفعلي',type:'amount'},
 validate:{label:'نتيجة Validate',choices:[['active','سارية / غير مستخدمة'],['periods','خيارات 3 / 6 / 9 / 12'],['180','منع بسبب 180 يوم'],['error','خطأ / أخرى']]},
 nicJson:{label:'لصق NICResponse (JSON)',type:'json'},nicPeriod:{label:'بداية ونهاية رخصة الداخلية',type:'period',keys:['nicStart','nicEnd']},nicDuration:{label:'مدة الداخلية (أشهر)',type:'integer'},span:{label:'مدة Paid تساوي 6 أشهر؟',choices:yn},sheetDuplicate:{label:'الفترة موجودة بالشيت مسبقًا؟',choices:yn},
 exit:{label:'كويري الخروج النهائي',choices:[['none','No Data'],['found','ظهر سجل']]},robo:{label:'نتيجة Robo Agent',choices:[['none','لا توجد مديونية'],['found','ظهر سجل']]},paymentStatus:{label:'حالة رقم سداد المديونية',choices:[['paid','Paid'],['waiting','بانتظار الدفع'],['rejected','Rejected'],['noData','No Data']]},paymentProof:{label:'إثبات السداد مطابق لنفس الرقم؟',choices:yn},outside:{label:'العامل خارج المملكة؟',choices:yn},lastExit:{label:'آخر مغادرة',type:'date'}
};
const root=document.createElement('section');root.id='workspaceApp';root.className='workspace-app';
const field=(key,extra='')=>{
 const item=schema[key],id='ws_'+key;
 let control,labelTag=item.choices?'span':'label';
 if(item.choices){
  control='<div class="ws-radio" id="'+id+'" data-fact="'+key+'" role="radiogroup" aria-labelledby="'+id+'_label">'+item.choices.map(([v,t])=>'<label class="ws-option"><input type="radio" name="'+id+'" value="'+safe(v)+'"><span>'+safe(t)+'</span></label>').join('')+'</div>';
 }else if(['textarea','period','json'].includes(item.type)){
  const attrs=item.type==='period'?'dir="ltr" placeholder="DD-MM-YYYY ⇥ DD-MM-YYYY"':item.type==='json'?'dir="ltr" placeholder="ألصقي JSON كاملًا هنا"':'placeholder="'+safe(item.placeholder||'')+'"';
  control='<textarea id="'+id+'" data-fact="'+key+'" rows="'+(item.type==='json'?3:item.type==='period'?1:2)+'" '+attrs+' autocomplete="off"></textarea>';
 }else{
  control='<input id="'+id+'" data-fact="'+key+'" autocomplete="off" type="text" '+(item.type==='date'?'dir="ltr" inputmode="text" placeholder="DD-MM-YYYY"':'dir="ltr" inputmode="decimal" placeholder="'+safe(item.placeholder||'—')+'"')+'>';
 }
 const hint=item.type==='period'?'<small class="ws-hint">الصقي التاريخين معًا (بداية ثم نهاية)، أو تاريخ النهاية فقط.</small>':'';
 return '<div class="ws-row '+(['textarea','json','period'].includes(item.type)?'ws-wide ':'')+extra+'" data-row="'+key+'"><'+labelTag+' id="'+id+'_label" '+(item.choices?'':'for="'+id+'"')+' class="ws-label">'+safe(item.label)+'</'+labelTag+'><div class="ws-value">'+control+hint+'<small class="ws-error" id="ws_error_'+key+'" hidden></small></div></div>';
};
const group=(id,title,query,body)=>'<section class="ws-group" id="'+id+'"><div class="ws-group-head"><h3>'+title+'</h3>'+(query?'<small dir="ltr">'+query+'</small>':'')+'</div>'+body+'</section>';
const details=(id,title,body,cls='')=>'<details class="ws-extra '+cls+'" id="'+id+'"><summary>'+title+'</summary>'+body+'</details>';
root.innerHTML='<div class="ws-top"><h2>المعلومات اللي تأكدنا منها</h2><div class="ws-actions"><button type="button" class="sub" id="wsLegacy">التحليل التفصيلي</button><button type="button" class="sub" id="wsReset">تذكرة جديدة</button></div></div><div class="ws-layout"><form class="ws-card ws-inputs" id="wsForm" autocomplete="off">'+
 group('wsComplaint','شكوى العميل','',field('intentOverride')+field('description')+details('wsClaimExtra','مبلغ الشكوى (اختياري)',field('claimAmount')))+
 group('wsDebt','المديونيات','Get Indebtedness Details',field('debt')+field('debtType','ws-debt-type')+field('debtAmount','ws-debt-field')+field('quarterStatus','ws-quarter-status')+field('quarterDate','ws-quarter-field')+details('wsOtherQuarter','إضافة ربع آخر (اختياري)',field('otherQuarterDate'),'ws-quarter-field')+field('zeroLinked','ws-zero')+field('transferQuarter','ws-zero-detail')+field('transferQuarterStart','ws-zero-detail')+field('wafideen','ws-wafideen')+field('wafideenRange','ws-wafideen-detail')+field('wafideenAmount','ws-wafideen-detail')+field('debtParty','ws-debt-party')+field('claimSource','ws-source-field')+field('periodVerified','ws-period-field')+details('wsDebtExtra','تفاصيل الدين (اختياري)',field('debtMonths')+field('debtCreated')+field('debtPeriod')+field('backend')+field('coverage'),'ws-debt-field'))+
 group('wsPermits','رخص العمل','Get Work Permit History',field('wp')+field('paidPeriod','ws-paid-field')+field('duplicate','ws-paid-field')+details('wsPreviousPermit','إضافة الرخصة السابقة (اختياري)',field('previousPeriod'),'ws-paid-field')+field('violation','ws-violation-field'))+
 group('wsTransfer','النقل (حسب المتاح)','Transfer Details',field('transferType')+details('wsTransferDetails','تفاصيل النقل',field('transferDate')+field('party')+field('runaway')+field('ownership'))) +
 group('wsWorker','بيانات العامل','Interior / MLSD',field('iqamaEnd')+field('mlsdIqamaEnd','ws-mlsd')+field('nationality','ws-nationality')+field('employment','ws-employment'))+
 group('wsCalculate','المقابل المالي','Calculate',field('calcDate')+field('calcMatch','ws-calc-match')+details('wsCalcExtra','المبلغ والمدة (عند الحاجة)',field('calcMonths')+field('calcAmount'))+field('verifiedReference','ws-ref')+field('referenceType','ws-ref')+field('referenceConfirmed','ws-ref')+field('exemptionComplaint')+field('exemptionStatus','ws-exemption')+field('exemptionEnd','ws-exemption-detail')+field('dailyRate','ws-exemption-detail'))+
 group('wsValidate','التحقق من الربط','Validate API',field('validate'))+
 group('wsNIC','بيانات الداخلية','NICResponse',field('nicJson')+'<div id="wsNICPreview" class="ws-nic-preview" aria-live="polite"></div>'+details('wsNICManual','إدخال يدوي بدل JSON',field('nicPeriod')+field('nicDuration'))+field('span','ws-span')+field('sheetDuplicate','ws-sheet'))+
 group('wsExit','الخروج النهائي','',field('exit')+field('robo','ws-robo')+field('paymentStatus','ws-payment')+field('paymentProof','ws-proof')+field('outside','ws-exit-facts')+field('lastExit','ws-exit-facts'))+
 '<div class="ws-footer"><button class="primary" type="submit">عرض النتيجة</button><small>البيانات تبقى في هذه الصفحة فقط.</small></div></form>'+
 '<div class="ws-result ws-card" id="wsResult" tabindex="-1" aria-live="polite"><h2>نتيجة التحليل</h2><div id="wsOutcome"></div></div></div>';
const legacyBack=document.createElement('div');legacyBack.id='wsBackHolder';legacyBack.className='hidden';legacyBack.innerHTML='<button type="button" class="sub" id="wsBack">← العودة لبيانات التذكرة</button>';
analysis.prepend(legacyBack);analysis.prepend(root);document.body.classList.add('ws-focus');
const form=by('wsForm'),controls=[...form.querySelectorAll('[data-fact]')];
let finalResult=null,matched=false,lastRoute='';
const hide=(el,hidden)=>el.classList.toggle('ws-hidden',hidden);
const toggle=(sel,show)=>root.querySelectorAll(sel).forEach(el=>hide(el,!show));
const getRaw=el=>el?.matches('.ws-radio')?(el.querySelector('input:checked')?.value||''):(el?.value||'');
const value=k=>getRaw(by('ws_'+k));
const focusKey=k=>({paidStart:'paidPeriod',paidEnd:'paidPeriod',previousStart:'previousPeriod',previousEnd:'previousPeriod',debtStart:'debtPeriod',debtEnd:'debtPeriod',nicStart:'nicJson',nicEnd:'nicJson',nicDuration:'nicJson',wafideenStart:'wafideenRange',wafideenEnd:'wafideenRange'}[k]||k);
function legacy(route){
 analysis.classList.remove('workspace-active');document.body.classList.remove('workspace-screen');legacyBack.classList.remove('hidden');
 if(route&&by('category')&&Array.from(by('category').options).some(o=>o.value===route)){by('category').value=route;by('category').dispatchEvent(new Event('change',{bubbles:true}));}
 window.scrollTo({top:0,behavior:'smooth'});
}
function back(){analysis.classList.add('workspace-active');document.body.classList.add('workspace-screen');legacyBack.classList.add('hidden');update()}
by('wsLegacy').onclick=()=>legacy();by('wsBack').onclick=back;
function read(){
 const f={},errors=[];let nic={values:{}};
 for(const el of controls){
  const key=el.dataset.fact,meta=schema[key],raw=getRaw(el).trim(),row=el.closest('.ws-row'),err=by('ws_error_'+key);let val=raw,error='';
  if(raw&&meta.type==='date'){val=W.dateInput(raw);if(!val)error='تاريخ غير صحيح.'}
  if(raw&&['amount','integer'].includes(meta.type)){val=C.money(raw);if(val===null||(meta.type==='integer'&&!Number.isInteger(val)))error='الرقم غير صحيح.'}
  if(raw&&meta.type==='period'){const result=W.parsePeriod(raw);error=result.error||'';if(!error){if(result.start)f[meta.keys[0]]=result.start;if(result.end)f[meta.keys[1]]=result.end;}}
  else if(raw&&meta.type==='json'){nic=W.parseNIC(raw);error=nic.error||'';}
  else if(raw&&!error)f[key]=val;
  row.classList.toggle('ws-filled',!!raw&&!error);
  el.setAttribute('aria-invalid',String(!!error));err.hidden=!error;err.textContent=error;
  if(error)errors.push(key);
 }
 if(value('nicJson').trim()){
  for(const k of ['nicStart','nicEnd','nicDuration'])delete f[k];
  Object.assign(f,nic.values||{});
 }
 if(f.debt!=='found')for(const k of ['debtMonths','debtCreated','debtAmount','debtParty','debtStart','debtEnd','backend','coverage','periodVerified','claimSource','debtType','wafideen','wafideenStart','wafideenEnd','wafideenAmount','paymentStatus','paymentProof'])delete f[k];
 if((f.debt==='none'&&f.quarterStatus!=='found')||!f.debt||f.quarterStatus==='none'){delete f.quarterDate;delete f.otherQuarterDate;}
 if(f.debt!=='zero'){delete f.zeroLinked;delete f.transferQuarter;delete f.transferQuarterStart;}
 if(f.wafideen!=='yes'){delete f.wafideenStart;delete f.wafideenEnd;delete f.wafideenAmount;}
 if(f.exemptionStatus!=='active'){delete f.exemptionEnd;delete f.dailyRate;}
 if(f.wp!=='paid')for(const k of ['paidStart','paidEnd','duplicate','previousStart','previousEnd','violation'])delete f[k];
 if(f.duplicate!=='yes')delete f.violation;
 if(f.runaway!=='yes'){delete f.nationality;delete f.employment;}
 if(f.transferType==='none'){delete f.transferDate;delete f.party;delete f.runaway;delete f.ownership;delete f.previousTransfer;}
 return {f,errors,nic};
}
function update(){
 const {f,errors,nic}=read();let r=W.analyze(f,K.templates);
 const found=f.debt==='found',paid=f.wp==='paid',link=!!r.showLink,exit=!!r.showExit;
 const wafPath=!!r.showWafideen&&f.debtType==='other';
 const transferNeeded=!link&&!exit&&!wafPath&&(!!f.wp||found||f.debt==='zero'||f.debt==='none');
 const rawMissing=r.missing||[];
 toggle('#wsDebt',!link||f.validate==='periods');toggle('.ws-debt-field',found&&!link&&!exit&&!wafPath);toggle('#wsPermits',!wafPath);toggle('.ws-debt-type',found&&!link);toggle('.ws-quarter-status',!link&&!exit&&!wafPath&&!!f.debt);toggle('.ws-quarter-field',!link&&!exit&&!wafPath&&f.quarterStatus!=='none'&&(found||f.debt==='zero'||f.quarterStatus==='found'));
 toggle('.ws-wafideen',found&&!link&&!exit&&f.debtType==='other');toggle('.ws-wafideen-detail',found&&!link&&!exit&&f.debtType==='other'&&f.wafideen==='yes');
 toggle('.ws-zero',!link&&!exit&&f.debt==='zero');toggle('.ws-zero-detail',!link&&!exit&&f.debt==='zero'&&f.zeroLinked==='no');
 toggle('.ws-debt-party',found&&!link&&!wafPath&&(rawMissing.includes('debtParty')||!!f.debtParty||r.route==='DEBT'||r.route==='RUNAWAY'));
 toggle('.ws-paid-field',paid);toggle('[data-row=duplicate]',paid&&!link);toggle('#wsPreviousPermit',paid&&(!link||f.paidEnd!==f.iqamaEnd));toggle('.ws-source-field',found&&!link&&!exit&&!wafPath);toggle('.ws-period-field',found&&!link&&!wafPath&&(r.showDebtPeriod||!!f.periodVerified));
 toggle('.ws-violation-field',paid&&f.duplicate==='yes'&&(r.showViolation||!!f.violation));
 toggle('#wsTransfer',transferNeeded);
 toggle('#wsTransferDetails',f.transferType!=='none');
 if((f.transferType&&f.transferType!=='none'||found&&rawMissing.some(k=>['transferDate','party','runaway','ownership'].includes(k)))&&!by('wsTransferDetails').open&& !by('wsTransferDetails').dataset.userClosed)by('wsTransferDetails').open=true;
 toggle('#wsWorker',!wafPath&&(link||exit||f.runaway==='yes'||f.duplicate==='yes'||f.wp==='none'||!!r.showReference));
 toggle('.ws-mlsd',!!r.showReference||!!f.mlsdIqamaEnd);
 toggle('.ws-nationality',f.runaway==='yes');toggle('.ws-employment',f.runaway==='yes'&&found);
 toggle('#wsCalculate',!!r.showCalc);toggle('.ws-calc-match',!!r.showCalc&&!!f.calcDate);toggle('.ws-ref',!!r.showReference||!!f.verifiedReference);toggle('.ws-exemption',!!r.showExemption||f.exemptionComplaint==='yes');toggle('.ws-exemption-detail',f.exemptionStatus==='active');toggle('#wsExit',exit);toggle('.ws-robo',exit&&f.debt==='none'&&f.exit==='none');toggle('.ws-payment',exit&&found);toggle('.ws-proof',exit&&f.paymentStatus==='rejected');toggle('.ws-exit-facts',exit&&found);toggle('#wsValidate',link&&!!f.paidEnd&&!!f.iqamaEnd&&f.paidEnd!==f.iqamaEnd);
 const needNic=link&&f.validate&&f.validate!=='error'&&f.validate!=='180'&&f.paidEnd!==f.iqamaEnd&&!(f.validate==='periods'&&f.debt==='found');
 toggle('#wsNIC',!!needNic);toggle('.ws-span',rawMissing.includes('span')||!!f.span);toggle('.ws-sheet',rawMissing.includes('sheetDuplicate')||!!f.sheetDuplicate);
 toggle('#wsNICManual',!value('nicJson').trim()||!!nic.error||Object.keys(nic.values||{}).length<3);
 const v=nic.values||{};
 by('wsNICPreview').innerHTML=Object.keys(v).length?'<div class="ws-nic-values">'+(v.nicStart?'<div><small>البداية</small><strong dir="ltr">'+safe(C.printDate(v.nicStart))+'</strong></div>':'')+(v.nicEnd?'<div><small>النهاية</small><strong dir="ltr">'+safe(C.printDate(v.nicEnd))+'</strong></div>':'')+(v.nicDuration?'<div><small>المدة</small><strong>'+safe(v.nicDuration)+' أشهر</strong></div>':'')+'</div>':'';
 // Invalid input is never used; unrelated errors do not hide the preliminary diagnosis.
 const visibleErrors=errors.filter(k=>!by('ws_'+k).closest('.ws-hidden')&&(!by('ws_'+k).closest('details')||by('ws_'+k).closest('details').open));
 const missing=[...new Set(rawMissing.map(focusKey).filter(k=>schema[k]&&!by('ws_'+k).closest('.ws-hidden')))];
 if(visibleErrors.length){r={...r,kind:r.kind==='ready'||r.kind==='candidate'?'review':r.kind,reply:null,candidateReply:null,workNotes:null,description:r.description+' صححي الحقول ذات التاريخ أو القيمة غير الصالحة قبل الاعتماد.'};}
 finalResult=r;lastRoute=r.route||r.legacy||'';
 root.querySelectorAll('.ws-row').forEach(row=>row.classList.toggle('ws-pending',missing.includes(row.dataset.row)));
 const status={ready:'إفادة مقترحة',candidate:'حالة مرشحة',need:'تحليل مبدئي',review:'يحتاج تحقق',check:'الخطوة التالية'}[r.kind]||'النتيجة';
 const notes=[...(r.notes||[])];if(f.paidEnd&&f.iqamaEnd){const g=W.calendarGap(f.paidEnd,f.iqamaEnd);if(g)notes.push(g.totalDays===0?'نهاية الرخصة والإقامة متطابقتان.':(f.paidEnd>f.iqamaEnd?'الرخصة تنتهي بعد الإقامة بـ ':'الإقامة تنتهي بعد الرخصة بـ ')+g.totalDays+' يوم ('+g.months+' شهر و'+g.days+' يوم).');}if(f.paidEnd&&f.transferDate&&found){const g=W.calendarGap(f.paidEnd,f.transferDate);if(g){notes.push((f.transferDate>=f.paidEnd?'من انتهاء الرخصة إلى النقل: ':'آخر رخصة تنتهي بعد النقل بـ ')+g.months+' شهر و'+g.days+' يوم ('+g.totalDays+' يوم).');if(f.transferDate>f.paidEnd&&f.transferType==='normal')notes.push('تقريب حسابي لأعلى لمضاعفات 3: '+g.roundedQuarter+' شهر (ليس تأكيدًا لصحة الدين).');}}if(f.debtCreated&&f.transferDate&&found)notes.push(f.debtCreated===f.transferDate?'إنشاء المديونية يطابق تاريخ النقل.':'إنشاء المديونية لا يطابق تاريخ النقل.');if(f.runaway==='yes'&&f.employment==='active')notes.push('على رأس العمل حاليًا لا يغيّر حالة التغيب المسجلة وقت النقل.');if(found&&f.debtMonths&&r.route&&['DEBT','RUNAWAY','OWNERSHIP'].includes(r.route))notes.push('مدة سجل الدين: '+f.debtMonths+' أشهر.');
 const notesHtml=notes.length?'<ul class="ws-notes">'+notes.map(n=>'<li>'+safe(n)+'</li>').join('')+'</ul>':'';
 const missingHtml=missing.length?'<div class="ws-next"><h4>الناقص لهذا الاستنتاج</h4>'+missing.map(k=>'<button type="button" class="ws-missing" data-focus="'+k+'">'+safe(schema[k].label)+' <span>‹</span></button>').join('')+'</div>':'';
 const text=r.kind==='ready'?r.reply:r.kind==='candidate'?r.candidateReply:r.workNotes||null;
 by('wsOutcome').innerHTML='<div class="ws-status '+safe(r.kind)+'">'+status+'</div><h3>'+safe(r.title)+'</h3><p>'+safe(r.description)+'</p>'+notesHtml+(r.next?'<div class="ws-next-action">'+safe(r.next)+'</div>':'')+missingHtml+
 (text?'<div class="ws-reply"><div class="ws-reply-head"><h4>'+(r.workNotes?'Work Notes':r.kind==='candidate'?'الإفادة المرشحة للمراجعة':'الإفادة المعتمدة')+'</h4><span>'+safe(r.rule||'')+'</span></div><pre>'+safe(text)+'</pre><label class="ws-check"><input type="checkbox" id="wsVerified" '+(matched?'checked':'')+'>'+(r.kind==='candidate'?'تحققت من تطابق العامل والمنشأة والفترة واستبعاد الحالات الخاصة (التغيب والملكية والتكرار).':'راجعت مطابقة العامل والمنشأة والفترة والنص.')+'</label><button class="primary" type="button" id="wsCopy" '+(matched?'':'disabled')+'>'+(r.workNotes?'نسخ Work Notes':'نسخ الإفادة')+'</button></div>':r.kind==='ready'?'<p>النص المعتمد غير متوفر لهذا المسار. راجعي مرجع الإفادات.</p>':'')+
 (lastRoute&&!text?'<button class="sub ws-detail" type="button" id="wsRoute">فتح المسار التفصيلي</button>':'');
 by('wsOutcome').querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{const el=by('ws_'+b.dataset.focus);el.closest('details')?.setAttribute('open','');el.scrollIntoView({block:'center',behavior:'smooth'});(el.querySelector('input')||el).focus({preventScroll:true})});
 if(by('wsRoute'))by('wsRoute').onclick=()=>legacy(lastRoute);
 if(by('wsVerified'))by('wsVerified').onchange=e=>{matched=e.target.checked;by('wsCopy').disabled=!matched};
 if(by('wsCopy'))by('wsCopy').onclick=async()=>{const text=finalResult?.kind==='ready'?finalResult.reply:finalResult?.kind==='candidate'?finalResult.candidateReply:finalResult?.workNotes||null;if(!matched||!text)return;try{await navigator.clipboard.writeText(text);by('wsCopy').textContent='تم النسخ'}catch{by('wsCopy').textContent='تعذر النسخ؛ حددي النص يدويًا'}};
}
function clearKeys(keys){for(const k of keys){const el=by('ws_'+k);if(!el)continue;if(el.matches('.ws-radio'))el.querySelectorAll('input').forEach(i=>i.checked=false);else el.value=''}}
form.addEventListener('input',e=>{
 const el=e.target.closest('[data-fact]');if(!el)return;matched=false;const k=el.dataset.fact,v=getRaw(el);
 if(k==='debt'){
  if(v!=='found')clearKeys(['debtMonths','debtCreated','debtAmount','debtParty','claimSource','debtPeriod','backend','coverage','periodVerified','debtType','wafideen','wafideenRange','wafideenAmount','paymentStatus','paymentProof']);
  if(v!=='zero')clearKeys(['zeroLinked','transferQuarter','transferQuarterStart']);
  if(v==='none'&&value('quarterStatus')!=='found')clearKeys(['quarterDate','otherQuarterDate']);
 }
 if(k==='quarterStatus'&&v==='none')clearKeys(['quarterDate','otherQuarterDate']);
 if(k==='debtType'&&v!=='other')clearKeys(['wafideen','wafideenRange','wafideenAmount']);
 if(k==='wafideen'&&v!=='yes')clearKeys(['wafideenRange','wafideenAmount']);
 if(k==='exemptionStatus'&&v!=='active')clearKeys(['exemptionEnd','dailyRate']);
 if(k==='wp'&&v!=='paid')clearKeys(['paidPeriod','duplicate','previousPeriod','violation']);
 if(k==='duplicate'&&v!=='yes')clearKeys(['violation']);
 if(k==='transferType'){
  delete by('wsTransferDetails').dataset.userClosed;
  if(v==='none')clearKeys(['transferDate','party','runaway','ownership','previousTransfer','nationality','employment']);
 }
 if(k==='runaway'&&v!=='yes')clearKeys(['nationality','employment']);
 if(k==='nicJson')clearKeys(['nicPeriod','nicDuration','span','sheetDuplicate']);
 if(['nicPeriod','nicDuration'].includes(k)&&value('nicJson'))clearKeys(['nicJson','span','sheetDuplicate']);
 if(['debtMonths','debtCreated','debtAmount','debtParty','debtPeriod','paidPeriod','previousPeriod','transferDate','transferType','party','runaway','ownership','claimAmount'].includes(k))clearKeys(['periodVerified']);
 if(['claimAmount','debtAmount'].includes(k))clearKeys(['claimSource']);
 // Preserve Calculate observations while correcting earlier dates; re-confirm only amount matching.
 if(['claimAmount','calcAmount','calcMonths','party','transferType','transferDate','debt'].includes(k))clearKeys(['calcMatch']);
 if(['verifiedReference','referenceType','paidPeriod','otherQuarterDate','quarterDate','calcDate'].includes(k))clearKeys(['referenceConfirmed']);
 update();
});
by('wsTransferDetails').addEventListener('toggle',()=>{if(!by('wsTransferDetails').open)by('wsTransferDetails').dataset.userClosed='yes'});
form.addEventListener('change',e=>{const el=e.target.closest('[data-fact]');if(!el)return;const key=el.dataset.fact;if(schema[key]?.type==='date'){const d=W.dateInput(el.value);if(d)el.value=C.printDate(d)}if(schema[key]?.type==='period'){const p=W.parsePeriod(el.value);if(!p.error&&p.end)el.value=(p.start?C.printDate(p.start)+'  →  ':'')+C.printDate(p.end)}});
form.onsubmit=e=>{e.preventDefault();update();by('wsResult').scrollIntoView({behavior:'smooth',block:'start'});by('wsResult').focus({preventScroll:true})};
by('wsReset').onclick=()=>{if(controls.some(el=>getRaw(el))&&!window.confirm('تذكرة جديدة؟ سيتم مسح البيانات الحالية.'))return;form.reset();matched=false;root.querySelectorAll('details').forEach(d=>d.open=false);delete by('wsTransferDetails').dataset.userClosed;update();by('ws_description').focus()};
const oldJump=by('jumpResult')?.onclick;
if(by('jumpResult'))by('jumpResult').onclick=()=>{document.querySelector('[data-tab="analysis"]').click();if(analysis.classList.contains('workspace-active')){by('wsResult').scrollIntoView({block:'nearest'});by('wsResult').focus({preventScroll:true})}else oldJump?.()};
back();
})();

