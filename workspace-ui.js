/* Compact adaptive workspace. Local evidence only; no query data is persisted. */
(()=>{
'use strict';
const analysis=document.getElementById('analysis'),C=window.L2Conversation,W=window.L2Workspace,K=window.KNOWLEDGE;
if(!analysis||!C||!W||!K)return;
const by=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const yn=[['yes','نعم'],['no','لا']];
const parties=[['source','Source'],['destination','Destination'],['other','أخرى']];
const schema={
 intentOverride:{label:'نوع المطالبة',choices:[['levy','مقابل مالي'],['debt','مديونية'],['link','ربط / تجديد'],['exit','خروج نهائي'],['yemen','مبادرة اليمنيين']]},
 description:{label:'وصف الشكوى',type:'textarea',placeholder:'وصف مختصر (اختياري)'},claimAmount:{label:'مبلغ الشكوى',type:'amount',placeholder:'ريال (اختياري)'},
 debt:{label:'الحالة',choices:[['found','موجودة'],['zero','صفرية'],['none','No Data']]},
 debtType:{label:'نوع المديونية',choices:[['workPermit','رخص عمل'],['finalExit','خروج نهائي'],['other','ليس رخصًا ولا خروجًا نهائيًا']]},
 wafideen:{label:'شيت الوافدين',choices:yn},wafideenRange:{label:'فترة الإعفاء من الشيت',type:'period',keys:['wafideenStart','wafideenEnd']},wafideenAmount:{label:'المبلغ المستحق في الشيت',type:'amount'},
 quarterStatus:{label:'سجل الربع',choices:[['found','نعم'],['none','لا']]},otherQuarterDate:{label:'ربع آخر (اختياري)',type:'date'},zeroLinked:{label:'انعكاس الدين في قوى',choices:yn},transferQuarter:{label:'ربع النقل المرتبط',type:'date'},transferQuarterStart:{label:'Start Date لربع النقل',type:'date'},
 debtCreated:{label:'تاريخ الإنشاء',type:'date'},debtMonths:{label:'الأشهر',type:'integer'},debtAmount:{label:'مبلغ المديونية',type:'amount'},quarterDate:{label:'أحدث ربع سنوي',type:'date'},
 debtParty:{label:'جهة تحميل الدين',choices:parties},claimSource:{label:'مصدر المبلغ المعترض عليه',choices:[['debt','سجل الدين'],['levy','متأخرات منفصلة']]},
 debtPeriod:{label:'فترة الدين الفعلية',type:'period',keys:['debtStart','debtEnd']},
 backend:{label:'مصدر الرخص',choices:[['qiwa','باك قوى'],['other','مصدر آخر']]},coverage:{label:'الرخصة تخص السورس',choices:[['same','نعم'],['different','لا']]},
 periodVerified:{label:'مطابقة فترة الدين للنقل والرخص',choices:yn},
 wp:{label:'الحالة',choices:[['paid','Paid'],['none','No Data'],['other','غير مدفوعة']]},
 paidPeriod:{label:'آخر رخصة Paid',type:'period',keys:['paidStart','paidEnd']},
 duplicate:{label:'رخص مكررة',choices:yn},
 previousPeriod:{label:'الرخصة السابقة المدفوعة (اختياري)',type:'period',keys:['previousStart','previousEnd']},
 violation:{label:'رخصة سنة وإقامة سنتين',choices:yn},
 transferType:{label:'نوع النقل',choices:[['normal','منشأة لمنشأة'],['domestic','عمالة منزلية'],['dependent','تابع'],['none','لا نقل'],['other','أخرى']]},
 transferDate:{label:'تاريخ النقل',type:'date'},party:{label:'المنشأة المشتكية',choices:parties},
 runaway:{label:'متغيب وقت النقل',choices:yn},ownership:{label:'نقل ملكية',choices:yn},previousTransfer:{label:'نقل سابق',type:'date'},
 nationality:{label:'الجنسية',choices:[['YE','يمني/يمنية'],['other','أخرى']]},
 iqamaEnd:{label:'انتهاء الإقامة',type:'date'},employment:{label:'الحالة الحالية',choices:[['active','على رأس العمل'],['runaway','متغيب'],['other','أخرى']]},
 calcMonths:{label:'مدة التجديد',choices:[['3','3'],['6','6'],['9','9'],['12','12']]},
 calcDate:{label:'بداية الاحتساب',type:'date'},calcAmount:{label:'مبلغ Calculate',type:'amount'},calcMatch:{label:'مطابقة المبلغ',choices:yn},
 mlsdIqamaEnd:{label:'انتهاء الإقامة في MLSD',type:'date'},verifiedReference:{label:'المرجع الفعلي',type:'date'},referenceType:{label:'نوع المرجع المؤكد',choices:[['paid','رخصة'],['quarter','ربع']]},referenceConfirmed:{label:'المرجع مؤكد',choices:yn},
 exemptionComplaint:{label:'اعتراض على الإعفاء؟',choices:yn},exemptionStatus:{label:'نتيجة التحقق من الإعفاء',choices:[['active','ساري حتى تاريخ'],['none','غير مستحق'],['unknown','لم يتضح']]},exemptionEnd:{label:'نهاية الإعفاء',type:'date'},dailyRate:{label:'المعدل اليومي الفعلي',type:'amount'},
 validate:{label:'نتيجة Validate',choices:[['active','سارية / غير مستخدمة'],['periods','خيارات 3 / 6 / 9 / 12'],['180','منع بسبب 180 يوم'],['error','خطأ / أخرى']]},
 nicJson:{label:'لصق NICResponse (JSON)',type:'json'},nicPeriod:{label:'بداية ونهاية رخصة الداخلية',type:'period',keys:['nicStart','nicEnd']},nicDuration:{label:'مدة الداخلية (أشهر)',type:'integer'},span:{label:'مدة الرخصة 6 أشهر',choices:yn},sheetDuplicate:{label:'الفترة مدرجة بالشيت',choices:yn},
 exit:{label:'كويري الخروج النهائي',choices:[['none','No Data'],['found','ظهر سجل']]},robo:{label:'نتيجة Robo Agent',choices:[['none','لا موجودة'],['found','ظهر سجل']]},paymentStatus:{label:'حالة رقم سداد المديونية',choices:[['paid','Paid'],['waiting','بانتظار الدفع'],['rejected','Rejected'],['noData','No Data']]},paymentProof:{label:'إثبات سداد مطابق',choices:yn},outside:{label:'خارج المملكة',choices:yn},lastExit:{label:'آخر مغادرة',type:'date'}
};
const root=document.createElement('section');root.id='workspaceApp';root.className='workspace-app';
const field=(key,extra='')=>{
 const item=schema[key],id='ws_'+key;
 const useSelect=!!item.choices&&(item.choices.length>3||['debtType','intentOverride','claimSource','paymentStatus','employment','exemptionStatus','referenceType','debtParty','party'].includes(key));
 let control,labelTag=item.choices&&!useSelect?'span':'label';
 if(useSelect){
   control='<select id="'+id+'" data-fact="'+key+'"><option value="">'+(key==='intentOverride'?'تلقائي':'—')+'</option>'+item.choices.map(([v,t])=>'<option value="'+safe(v)+'">'+safe(t)+'</option>').join('')+'</select>';
 }else if(item.choices){
  control='<div class="ws-radio" id="'+id+'" data-fact="'+key+'" role="radiogroup" aria-labelledby="'+id+'_label">'+item.choices.map(([v,t])=>'<label class="ws-option"><input type="radio" name="'+id+'" value="'+safe(v)+'"><span>'+safe(t)+'</span></label>').join('')+'</div>';
 }else if(['textarea','period','json'].includes(item.type)){
  const attrs=item.type==='period'?'dir="ltr" placeholder="DD-MM-YYYY ⇥ DD-MM-YYYY"':item.type==='json'?'dir="ltr" placeholder="ألصقي JSON كاملًا هنا"':'placeholder="'+safe(item.placeholder||'')+'"';
  control='<textarea id="'+id+'" data-fact="'+key+'" rows="'+(item.type==='json'?3:item.type==='period'?1:1)+'" '+attrs+' autocomplete="off"></textarea>';
 }else{
  control='<input id="'+id+'" data-fact="'+key+'" autocomplete="off" type="text" '+(item.type==='date'?'dir="ltr" inputmode="text" placeholder="DD-MM-YYYY"':'dir="ltr" inputmode="decimal" placeholder="'+safe(item.placeholder||'—')+'"')+'>';
 }
 const hint='';
 return '<div class="ws-row '+(['json'].includes(item.type)?'ws-wide ':'')+extra+'" data-row="'+key+'"><'+labelTag+' id="'+id+'_label" '+(labelTag==='span'?'':'for="'+id+'"')+' class="ws-label">'+safe(item.label)+'</'+labelTag+'><div class="ws-value">'+control+hint+'<small class="ws-error" id="ws_error_'+key+'" hidden></small></div></div>';
};
const group=(id,title,query,body)=>'<section class="ws-group" id="'+id+'"><div class="ws-group-head"><h3>'+title+'</h3>'+(query?'<small dir="ltr">'+query+'</small>':'')+'</div>'+body+'</section>';
const details=(id,title,body,cls='')=>'<details class="ws-extra '+cls+'" id="'+id+'"><summary>'+title+'</summary>'+body+'</details>';
root.innerHTML='<div class="ws-top"><h1>رخص العمل</h1><div class="ws-actions"><button type="button" class="ws-link" id="wsLegacy">المسارات</button><button type="button" class="ws-new" id="wsReset">+ تذكرة جديدة</button></div></div><div class="ws-layout"><form class="ws-card ws-inputs" id="wsForm" autocomplete="off">'+
 group('wsComplaint','المطالبة','',field('intentOverride')+details('wsClaimExtra','وصف ومبلغ المطالبة',field('description')+field('claimAmount')))+
 group('wsDebt','المديونيات','Get Indebtedness Details',field('debt')+field('debtType','ws-debt-type')+field('quarterDate','ws-quarter-field')+field('quarterStatus','ws-quarter-status')+details('wsOtherQuarter','إضافة ربع آخر (اختياري)',field('otherQuarterDate'),'ws-quarter-field')+field('zeroLinked','ws-zero')+field('transferQuarter','ws-zero-detail')+field('transferQuarterStart','ws-zero-detail')+field('wafideen','ws-wafideen')+field('wafideenRange','ws-wafideen-detail')+field('wafideenAmount','ws-wafideen-detail')+field('debtParty','ws-debt-party')+field('claimSource','ws-source-field')+field('periodVerified','ws-period-field')+details('wsDebtExtra','سجل المديونية',field('debtMonths')+field('debtCreated')+field('debtPeriod')+field('debtAmount')+field('backend')+field('coverage'),'ws-debt-field'))+
 group('wsPermits','رخص العمل','Get Work Permit History',field('wp')+field('paidPeriod','ws-paid-field')+details('wsPreviousPermit','رخص سابقة / تكرار',field('duplicate')+field('previousPeriod')+field('violation','ws-violation-field'),'ws-paid-field'))+
 group('wsTransfer','النقل','Transfer Details',field('transferType')+details('wsTransferDetails','تفاصيل النقل',field('transferDate')+field('party')+field('runaway')+field('ownership'))) +
 group('wsWorker','بيانات العامل','Interior / MLSD',field('iqamaEnd')+field('mlsdIqamaEnd','ws-mlsd')+field('nationality','ws-nationality')+field('employment','ws-employment'))+
 group('wsCalculate','المقابل المالي','Calculate',field('calcDate')+details('wsCalcExtra','مبلغ ومدة التجديد',field('calcMonths')+field('calcAmount')+field('calcMatch','ws-calc-match'))+field('verifiedReference','ws-ref')+field('referenceType','ws-ref')+field('referenceConfirmed','ws-ref')+details('wsExemptionExtra','إعفاء المنشأة',field('exemptionComplaint')+field('exemptionStatus','ws-exemption')+field('exemptionEnd','ws-exemption-detail')+field('dailyRate','ws-exemption-detail')))+
 group('wsValidate','التحقق من الربط','Validate API',field('validate'))+
 group('wsNIC','بيانات الداخلية','NICResponse',field('nicJson')+'<div id="wsNICPreview" class="ws-nic-preview" aria-live="polite"></div>'+details('wsNICManual','إدخال يدوي بدل JSON',field('nicPeriod')+field('nicDuration'))+field('span','ws-span')+field('sheetDuplicate','ws-sheet'))+
 group('wsExit','الخروج النهائي','',field('exit')+field('robo','ws-robo')+field('paymentStatus','ws-payment')+field('paymentProof','ws-proof')+field('outside','ws-exit-facts')+field('lastExit','ws-exit-facts'))+
 '</form>'+
 '<div class="ws-result ws-card" id="wsResult" tabindex="-1" aria-live="polite"><h2>النتيجة</h2><div id="wsOutcome"></div></div></div>';
const legacyBack=document.createElement('div');legacyBack.id='wsBackHolder';legacyBack.className='hidden';legacyBack.innerHTML='<button type="button" class="sub" id="wsBack">← رخص العمل</button>';
analysis.prepend(legacyBack);analysis.prepend(root);document.body.classList.add('ws-focus');
const form=by('wsForm'),controls=[...form.querySelectorAll('[data-fact]')];
let finalResult=null,lastRoute='';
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
by('wsLegacy').onclick=()=>legacy(lastRoute);by('wsBack').onclick=back;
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
 if(f.quarterDate||f.otherQuarterDate)f.quarterStatus='found';
 if((f.debt==='none'&&f.quarterStatus!=='found')||!f.debt||f.quarterStatus==='none'){delete f.quarterDate;delete f.otherQuarterDate;}
 if(f.debt!=='zero'){delete f.zeroLinked;delete f.transferQuarter;delete f.transferQuarterStart;}
 if(f.wafideen!=='yes'){delete f.wafideenStart;delete f.wafideenEnd;delete f.wafideenAmount;}
 if(f.exemptionStatus!=='active'){delete f.exemptionEnd;delete f.dailyRate;}
 if(f.wp!=='paid')for(const k of ['paidStart','paidEnd','duplicate','previousStart','previousEnd','violation'])delete f[k];
 if(f.duplicate!=='yes')delete f.violation;
 if(f.runaway!=='yes'){delete f.nationality;delete f.employment;}
 if(f.transferType==='none'){delete f.transferDate;delete f.party;delete f.runaway;delete f.ownership;delete f.previousTransfer;}
 if(f.paidStart&&f.paidEnd){const g=W.calendarGap(f.paidStart,f.paidEnd);if(g)f.span=W.sixMonths(f.paidStart,f.paidEnd)?'yes':'no';}
 if(f.claimAmount!=null&&f.calcAmount!=null)f.calcMatch=C.amountEqual(f.claimAmount,f.calcAmount)?'yes':'no';
 return {f,errors,nic};
}
function update(){
 const {f,errors,nic}=read();let r=W.analyze(f,K.templates);
 const found=f.debt==='found',paid=f.wp==='paid',link=!!r.showLink,exit=!!r.showExit;
 const wafPath=!!r.showWafideen&&f.debtType==='other';
 const transferNeeded=!link&&!exit&&!wafPath&&(!!f.wp||found||f.debt==='zero'||f.debt==='none');
 const rawMissing=r.missing||[];
 toggle('#wsDebt',!link||f.validate==='periods');toggle('.ws-debt-field',found&&!link&&!exit&&!wafPath);toggle('#wsPermits',!wafPath);toggle('.ws-debt-type',found&&!link&&!exit);toggle('.ws-quarter-status',!link&&!exit&&!wafPath&&!f.quarterDate&&(rawMissing.includes('quarterDate')||f.quarterStatus==='none'));toggle('.ws-quarter-field',!link&&!exit&&!wafPath&&!!f.debt);
 toggle('.ws-wafideen',found&&!link&&!exit&&f.debtType==='other');toggle('.ws-wafideen-detail',found&&!link&&!exit&&f.debtType==='other'&&f.wafideen==='yes');
 toggle('.ws-zero',!link&&!exit&&f.debt==='zero'&&(!!r.showZero||!!f.zeroLinked));toggle('.ws-zero-detail',!link&&!exit&&f.debt==='zero'&&f.zeroLinked==='no');
 toggle('.ws-debt-party',found&&!link&&!wafPath&&(rawMissing.includes('debtParty')||!!f.debtParty||r.route==='DEBT'||r.route==='RUNAWAY'));
 toggle('.ws-paid-field',paid);toggle('[data-row=duplicate]',paid&&!link);toggle('#wsPreviousPermit',paid&&(!link||f.paidEnd!==f.iqamaEnd));toggle('.ws-source-field',found&&!link&&!exit&&!wafPath&&(rawMissing.includes('claimSource')||r.showSource||f.intentOverride==='levy'||f.claimSource||f.calcDate));toggle('.ws-period-field',found&&!link&&!wafPath&&(r.showDebtPeriod||!!f.periodVerified));
 toggle('.ws-violation-field',paid&&f.duplicate==='yes'&&(r.showViolation||!!f.violation));
 toggle('#wsTransfer',transferNeeded);
 toggle('#wsTransferDetails',!!f.transferType&&f.transferType!=='none');
 if((f.transferType&&f.transferType!=='none'||found&&rawMissing.some(k=>['transferDate','party','runaway','ownership'].includes(k)))&&!by('wsTransferDetails').open&& !by('wsTransferDetails').dataset.userClosed)by('wsTransferDetails').open=true;
 toggle('#wsWorker',!wafPath&&(link||exit||f.runaway==='yes'||f.duplicate==='yes'||f.wp==='none'||!!r.showReference));
 toggle('.ws-mlsd',!!r.showReference||!!f.mlsdIqamaEnd);
 toggle('.ws-nationality',f.runaway==='yes');toggle('.ws-employment',f.runaway==='yes'&&found);
 toggle('#wsCalculate',!!r.showCalc);toggle('.ws-calc-match',!!r.showCalc&&!!f.calcDate&&f.claimAmount!=null&&f.calcAmount==null);toggle('.ws-ref',!!r.showReference||!!f.verifiedReference);toggle('.ws-exemption',!!r.showExemption||f.exemptionComplaint==='yes');toggle('.ws-exemption-detail',f.exemptionStatus==='active');toggle('#wsExit',exit);toggle('.ws-robo',exit&&f.debt==='none'&&f.exit==='none');toggle('.ws-payment',exit&&found);toggle('.ws-proof',exit&&f.paymentStatus==='rejected');toggle('.ws-exit-facts',exit&&found);toggle('#wsValidate',link&&!!f.paidEnd&&!!f.iqamaEnd&&f.paidEnd!==f.iqamaEnd);
 const needNic=link&&f.validate&&f.validate!=='error'&&f.validate!=='180'&&f.paidEnd!==f.iqamaEnd&&!(f.validate==='periods'&&f.debt==='found');
 toggle('#wsNIC',!!needNic);toggle('.ws-span',!f.paidStart&&(rawMissing.includes('span')||!!f.span));toggle('.ws-sheet',rawMissing.includes('sheetDuplicate')||!!f.sheetDuplicate);
 toggle('#wsNICManual',!value('nicJson').trim()||!!nic.error||Object.keys(nic.values||{}).length<3);
 const v=nic.values||{};
 by('wsNICPreview').innerHTML=Object.keys(v).length?'<div class="ws-nic-values">'+(v.nicStart?'<div><small>البداية</small><strong dir="ltr">'+safe(C.printDate(v.nicStart))+'</strong></div>':'')+(v.nicEnd?'<div><small>النهاية</small><strong dir="ltr">'+safe(C.printDate(v.nicEnd))+'</strong></div>':'')+(v.nicDuration?'<div><small>المدة</small><strong>'+safe(v.nicDuration)+' أشهر</strong></div>':'')+'</div>':'';
 // Only reveal extra sections when their contents can change the decision.
 for(const key of rawMissing.map(focusKey)){
  if(key==='description')continue;
  const el=by('ws_'+key);if(el&&!el.closest('.ws-hidden')){const d=el.closest('details');if(d)d.open=true;}
 }
 if(r.showExemption||f.exemptionComplaint==='yes')by('wsExemptionExtra').open=true;
 // Invalid input is never used; unrelated errors do not hide the preliminary diagnosis.
 const visibleErrors=errors.filter(k=>!by('ws_'+k).closest('.ws-hidden')&&(!by('ws_'+k).closest('details')||by('ws_'+k).closest('details').open));
 const missing=[...new Set(rawMissing.map(focusKey).filter(k=>schema[k]&&!by('ws_'+k).closest('.ws-hidden')))];
 if(visibleErrors.length){r={...r,kind:r.kind==='ready'||r.kind==='candidate'?'review':r.kind,reply:null,candidateReply:null,workNotes:null,description:r.description+' صححي الحقول ذات التاريخ أو القيمة غير الصالحة قبل الاعتماد.'};}
 finalResult=r;lastRoute=r.route||r.legacy||'';
 root.querySelectorAll('.ws-row').forEach(row=>row.classList.toggle('ws-pending',missing.includes(row.dataset.row)));
 const active=controls.some(el=>getRaw(el).trim());
 if(!active){by('wsOutcome').innerHTML='<div class="ws-empty" aria-label="لا توجد نتيجة">—</div>';return;}
 const status={ready:'إفادة متاحة',candidate:'مطابقة أولية',need:'بيانات ناقصة',review:'مراجعة',check:'مراجعة'}[r.kind]||'النتيجة';
 const notes=[...(r.notes||[])];
 const measures=[];
 const measure=(label,g)=>{if(g)measures.push([label,g.months+' شهر و'+g.days+' يوم',g.totalDays+' يوم'])};
 if(f.paidStart&&f.paidEnd)measure('مدة الرخصة المدفوعة',W.calendarGap(f.paidStart,f.paidEnd));
 if(f.paidEnd&&f.iqamaEnd){const g=W.calendarGap(f.paidEnd,f.iqamaEnd);if(g){measure(g.totalDays===0?'الرخصة والإقامة':f.paidEnd>f.iqamaEnd?'الرخصة بعد الإقامة':'الإقامة بعد الرخصة',g);if(g.totalDays>0&&link)notes.push('الفرق مقربًا لأعلى لمضاعفات 3: '+g.roundedQuarter+' شهر.');}}
 if(f.paidEnd&&f.transferDate&&found){const g=W.calendarGap(f.paidEnd,f.transferDate);if(g)measure(f.transferDate>=f.paidEnd?'من انتهاء الرخصة إلى النقل':'الرخصة بعد النقل',g);}
 if(f.debtStart&&f.debtEnd)measure('فترة المديونية المدخلة',W.calendarGap(f.debtStart,f.debtEnd));
 if(f.debtCreated&&f.transferDate&&found)notes.push(f.debtCreated===f.transferDate?'إنشاء المديونية يطابق تاريخ النقل.':'إنشاء المديونية لا يطابق تاريخ النقل.');
 if(found&&f.debtMonths)measures.push(['مدة المديونية المسجلة',String(f.debtMonths)+' شهر','']);
 if(f.debtMonths&&f.debtAmount!=null)measures.push(['المعدل الشهري الفعلي',Number(f.debtAmount/f.debtMonths).toLocaleString('en-US',{maximumFractionDigits:2})+' ريال','ليس إثباتًا للسعر النظامي']);
 const metricsHtml=measures.length?'<dl class="ws-metrics">'+measures.map(([l,v,d])=>'<div><dt>'+safe(l)+'</dt><dd>'+safe(v)+(d?'<small>'+safe(d)+'</small>':'')+'</dd></div>').join('')+'</dl>':'';
 const notesHtml=notes.length?'<ul class="ws-notes">'+[...new Set(notes)].map(n=>'<li>'+safe(n)+'</li>').join('')+'</ul>':'';
 const missingHtml=missing.length?'<div class="ws-next"><strong>المطلوب</strong><span>'+missing.map(k=>safe(schema[k].label)).join(' · ')+'</span></div>':'';
 const text=r.kind==='ready'?r.reply:r.kind==='candidate'?r.candidateReply:r.workNotes||null;
 by('wsOutcome').innerHTML='<div class="ws-result-top"><span class="ws-status '+safe(r.kind)+'">'+status+'</span>'+(r.rule?'<span class="ws-rule" dir="ltr">'+safe(r.rule)+'</span>':'')+'</div><h3>'+safe(r.title)+'</h3><p>'+safe(r.description)+'</p>'+metricsHtml+notesHtml+missingHtml+(r.next?'<div class="ws-next-action">'+safe(r.next)+'</div>':'')+
 (text?'<div class="ws-reply"><div class="ws-reply-head"><h4>'+(r.workNotes?'Work Notes':r.kind==='candidate'?'الإفادة للمراجعة':'الإفادة')+'</h4><button type="button" class="ws-copy" id="wsCopy">'+(r.workNotes?'نسخ Work Notes':'نسخ')+'</button></div><pre>'+safe(text)+'</pre></div>':r.kind==='ready'?'<p>النص المعتمد غير متوفر لهذا المسار.</p>':'');
 if(by('wsCopy'))by('wsCopy').onclick=async()=>{const t=finalResult?.kind==='ready'?finalResult.reply:finalResult?.kind==='candidate'?finalResult.candidateReply:finalResult?.workNotes||null;if(!t)return;try{await navigator.clipboard.writeText(t);by('wsCopy').textContent='تم النسخ'}catch{by('wsCopy').textContent='تعذر النسخ'}};

}
function clearKeys(keys){for(const k of keys){const el=by('ws_'+k);if(!el)continue;if(el.matches('.ws-radio'))el.querySelectorAll('input').forEach(i=>i.checked=false);else el.value=''}}
form.addEventListener('input',e=>{
 const el=e.target.closest('[data-fact]');if(!el)return;const k=el.dataset.fact,v=getRaw(el);
 if(k==='debt'){
  if(v!=='found')clearKeys(['debtMonths','debtCreated','debtAmount','debtParty','claimSource','debtPeriod','backend','coverage','periodVerified','debtType','wafideen','wafideenRange','wafideenAmount','paymentStatus','paymentProof']);
  if(v!=='zero')clearKeys(['zeroLinked','transferQuarter','transferQuarterStart']);
  
 }
 if(k==='quarterStatus'&&v==='none')clearKeys(['quarterDate','otherQuarterDate']);
 if((k==='quarterDate'||k==='otherQuarterDate')&&v&&value('quarterStatus')==='none')clearKeys(['quarterStatus']);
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
form.onsubmit=e=>{e.preventDefault();update()};
by('wsReset').onclick=()=>{if(controls.some(el=>getRaw(el))&&!window.confirm('تذكرة جديدة؟ سيتم مسح البيانات الحالية.'))return;form.reset();root.querySelectorAll('details').forEach(d=>d.open=false);delete by('wsTransferDetails').dataset.userClosed;update();by('ws_intentOverride').focus()};
const oldJump=by('jumpResult')?.onclick;
if(by('jumpResult'))by('jumpResult').onclick=()=>{document.querySelector('[data-tab="analysis"]').click();if(analysis.classList.contains('workspace-active')){by('wsResult').scrollIntoView({block:'nearest'});by('wsResult').focus({preventScroll:true})}else oldJump?.()};
back();
})();

