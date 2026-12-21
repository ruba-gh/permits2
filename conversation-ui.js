/* Conversation-first presentation. Existing analysis engine and all reference tabs are unchanged. */
(()=>{
'use strict';
const analysis=document.getElementById('analysis'),engine=window.L2Conversation,knowledge=window.KNOWLEDGE;
if(!analysis||!engine||!knowledge)return;
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const root=document.createElement('section');root.id='conversationApp';root.className='conversation-app';
root.innerHTML='<div class="conversation-head"><div><span class="conversation-eyebrow">تحليل التذاكر</span><h2>قولي لي وش طلع معك</h2><p>وصف الشكوى ونتائج الكويريات، بأي ترتيب. نحدد الحالة ونشيك الناقص فقط.</p></div><div class="conversation-head-actions"><button type="button" class="sub" id="convLegacy">التحليل التفصيلي</button><button type="button" class="sub" id="convReset">تذكرة جديدة</button></div></div><div class="conversation-layout"><div class="conversation-thread-wrap"><div id="convThread" class="conversation-thread" aria-live="polite"></div><form id="convForm" class="conversation-form"><label for="convText">وش قال العميل؟ وش طلع في الكويريات؟</label><textarea id="convText" rows="3" autocomplete="off" placeholder="مثال: وجود رخصة عمل متأخرة والإقامة سارية. ما فيه مديونية ولا رخص عمل، نقلت من عمالة منزلية إلى منشأة..."></textarea><div class="conversation-compose-actions"><small>Ctrl/⌘ + Enter للتحليل</small><button type="submit" class="primary">حللي البيانات ←</button></div></form></div><div class="conversation-sidebar"><h3>المعلومات اللي تأكدنا منها</h3><div id="convFacts"><p>تظهر هنا بالتدريج، بدون إدخال البيانات مرتين.</p></div><details id="convEdit"><summary>تعديل أو إضافة بيانات مباشرة</summary><div id="convEditFields"></div><button type="button" class="sub" id="convSaveFacts">تحديث التحليل</button></details><p class="conversation-privacy">المحادثة في هذه الصفحة فقط. لا تلصقي أرقام الإقامة أو بيانات العملاء الشخصية.</p></div></div>';
const legacyBack=document.createElement('div');legacyBack.id='convBackHolder';legacyBack.className='hidden';legacyBack.innerHTML='<button id="convBack" type="button" class="sub">← الرجوع للمحادثة السريعة</button>';
analysis.prepend(legacyBack);analysis.prepend(root);
analysis.classList.add('conversation-active');document.body.classList.add('conversation-screen');
const by=id=>document.getElementById(id);
const log=[],state={facts:{},seen:false};
const fields=engine.labels;
function legacy(route){
 analysis.classList.remove('conversation-active');document.body.classList.remove('conversation-screen');root.classList.add('hidden');legacyBack.classList.remove('hidden');
 if(route){const sel=by('category');if(sel){sel.value=route;sel.dispatchEvent(new Event('change',{bubbles:true}))}}
 window.scrollTo?.({top:0,behavior:'smooth'});
}
function back(){analysis.classList.add('conversation-active');document.body.classList.add('conversation-screen');root.classList.remove('hidden');legacyBack.classList.add('hidden')}
by('convLegacy').onclick=()=>legacy();by('convBack').onclick=back;
function fresh(){log.length=0;state.facts={};state.seen=false;by('convText').value='';back();present();by('convText').focus()}
by('convReset').onclick=()=>{if(state.seen&&!window.confirm('تذكرة جديدة؟ سيتم مسح المحادثة الحالية من الصفحة.'))return;fresh()};
function describeFact(k,v){
 if(v==null||v==='')return '';
 if(['claimAmount','debtAmount','calcAmount'].includes(k))return Number(v).toLocaleString('en-US')+' ريال';
 if(['transferDate','calcDate','paidEnd','quarterDate','iqamaEnd'].includes(k))return engine.printDate(v);
 const values={domestic:'عمالة منزلية → منشأة',normal:'منشأة → منشأة',other:'نوع مختلف',destination:'المنشأة الجديدة',source:'المنشأة السابقة',yes:'نعم',no:'لا',none:'لا بيانات',found:'سجل موجود',paid:'رخصة مدفوعة',unknown:'غير متحقق',IN:'هندية',YE:'يمنية'};
 return values[v]||v;
}
function renderFacts(){
 const f=state.facts,keys=Object.keys(fields).filter(k=>f[k]!==undefined&&f[k]!=='');
 by('convFacts').innerHTML=keys.length?keys.map(k=>'<div class="conv-fact"><span>'+safe(fields[k])+'</span><strong>'+safe(describeFact(k,f[k]))+'</strong></div>').join(''):'<p>تظهر هنا نتائج الكويريات بعد إدخالها.</p>';
 const all=['transferType','transferDate','party','debt','wp','runaway','ownership','claimAmount','debtAmount','calcAmount','calcDate','paidEnd','quarterDate','iqamaEnd'];
 by('convEditFields').innerHTML=all.map(k=>{
 const q=engine.question[k],value=f[k]??'';
 if(q?.choices)return '<label>'+safe(fields[k])+'<select data-fact="'+k+'"><option value="">غير مدخل</option>'+q.choices.map(([v,label])=>'<option value="'+safe(v)+'" '+(value===v?'selected':'')+'>'+safe(label)+'</option>').join('')+'</select></label>';
 return '<label>'+safe(fields[k])+'<input data-fact="'+k+'" type="text" value="'+safe(['transferDate','calcDate','paidEnd','quarterDate','iqamaEnd'].includes(k)?engine.printDate(value):value)+'" placeholder="'+(['transferDate','calcDate','paidEnd','quarterDate','iqamaEnd'].includes(k)?'DD-MM-YYYY':'')+'"></label>'
 }).join('');
}
by('convSaveFacts').onclick=()=>{
 const next={...state.facts};const errors=[];
 by('convEditFields').querySelectorAll('[data-fact]').forEach(el=>{
 let v=el.value.trim(),k=el.dataset.fact;if(!v){delete next[k];return}
 if(['transferDate','calcDate','paidEnd','quarterDate','iqamaEnd'].includes(k)){v=engine.dateValue(v);if(!v){errors.push(fields[k]);return}}
 if(['claimAmount','calcAmount'].includes(k)){const m=engine.money(v);if(m===null){errors.push(fields[k]);return}v=m}
 next[k]=v
 });
 if(errors.length){window.alert('صححي قيمة: '+errors.join('، '));return}
 state.facts=next;state.seen=true;log.push({role:'user',text:'عدلت بيانات الحالة من لوحة المعلومات.'});reply();by('convEdit').open=false
};
function quick(questionKey){
 const q=engine.question[questionKey];if(!q)return '';
 if(q.choices)return '<div class="conv-quick" data-question="'+safe(questionKey)+'">'+q.choices.map(([v,t])=>'<button type="button" class="conv-option" data-answer="'+safe(v)+'">'+safe(t)+'</button>').join('')+'</div>';
 return '<form class="conv-answer-form" data-question="'+safe(questionKey)+'"><input aria-label="'+safe(q.label)+'" placeholder="'+(q.input==='date'?'DD-MM-YYYY':'المبلغ بالأرقام')+'" inputmode="'+(q.input==='date'?'numeric':'decimal')+'"><button class="sub" type="submit">اعتماد</button><small class="conv-field-error" role="alert"></small></form>'
}
function message(m,isLast){
 if(m.role==='user')return '<article class="conv-bubble conv-user"><div class="conv-role">أنتِ</div><div class="conv-text">'+safe(m.text)+'</div></article>';
 const a=m.value,flag=a.kind==='ready'?'نتيجة قابلة للاستخدام':a.kind==='review'?'يلزم تحقق':'التحقق التالي';
 return '<article class="conv-bubble conv-assistant"><div class="conv-role">المساعد المحلي · '+flag+'</div><h3>'+safe(a.title)+'</h3><p>'+safe(a.description)+'</p>'+
 (a.next?'<div class="conv-next">'+safe(a.next)+'</div>':'')+
 (a.reply?'<div class="conv-approved"><strong>الإفادة</strong><pre>'+safe(a.reply)+'</pre><button class="sub conv-copy" type="button">نسخ الإفادة</button></div>':'')+
 (isLast&&a.ask?quick(a.ask):'')+
 (isLast&&a.switchTo?'<button class="sub conv-switch" type="button" data-intent="'+safe(a.switchTo)+'">فحص كمتأخرات بدل المديونية</button>':'')+
 (isLast&&a.legacy?'<button type="button" class="sub conv-detail" data-route="'+safe(a.legacy)+'">فتح المسار التفصيلي لهذه الحالة</button>':'')+
 '</article>'
}
function present(){
 renderFacts();
 by('convThread').innerHTML=log.length?log.map((m,i)=>message(m,i===log.length-1)).join(''):'<article class="conv-bubble conv-assistant"><div class="conv-role">مساعد التذاكر</div><h3>ابدئي بشكوى العميل</h3><p>مثل شغلنا اليوم: تكتبين وصفه، ثم تقولين «كويري المديونية ما طلع، الرخص ما طلعت، النقل من عمالة منزلية لمنشأة». بعرض لك الاستنتاج والشيء اللي ناقص فقط.</p></article>';
 by('convThread').querySelectorAll('.conv-option').forEach(button=>button.onclick=()=>{
 const key=button.closest('[data-question]').dataset.question,value=button.dataset.answer;
 if(value==='unknown'){log.push({role:'user',text:fields[key]+': غير متحقق'});log.push({role:'assistant',value:{kind:'review',title:'نحتاج نتيجة مؤكدة',description:'ما نقدر نبني إجراء على نتيجة لم يتم التحقق منها.',next:engine.question[key].label,ask:key}});present();return}
 state.facts[key]=value;state.seen=true;log.push({role:'user',text:fields[key]+': '+describeFact(key,value)});reply()
 });
 by('convThread').querySelectorAll('.conv-answer-form').forEach(form=>form.onsubmit=e=>{
 e.preventDefault();const key=form.dataset.question,raw=form.querySelector('input').value.trim();let value=raw;
 if(engine.question[key]?.input==='date')value=engine.dateValue(raw);
 else if(engine.question[key]?.input==='number')value=engine.money(raw);
 if(!raw||value===null||value===''){form.querySelector('small').textContent='اكتبي قيمة صحيحة ('+(engine.question[key]?.input==='date'?'DD-MM-YYYY':'رقم')+').';return}
 state.facts[key]=value;state.seen=true;log.push({role:'user',text:fields[key]+': '+describeFact(key,value)});reply()
 });
 by('convThread').querySelectorAll('.conv-switch').forEach(b=>b.onclick=()=>{state.facts.intent=b.dataset.intent;log.push({role:'user',text:'خلينا نفحص المطالبة كمتأخرات.'});reply()});
 by('convThread').querySelectorAll('.conv-detail').forEach(b=>b.onclick=()=>legacy(b.dataset.route));
 by('convThread').querySelectorAll('.conv-copy').forEach(b=>b.onclick=async()=>{
 const article=b.closest('.conv-assistant');const idx=[...by('convThread').children].indexOf(article),a=log[idx]?.value;if(!a?.reply)return;
 try{await navigator.clipboard.writeText(a.reply);b.textContent='تم النسخ'}catch{b.textContent='تعذر النسخ؛ حددي النص من الأعلى'}
 });
 by('convThread').scrollTop=by('convThread').scrollHeight
}
function reply(){const outcome=engine.diagnose(state.facts,knowledge.templates);log.push({role:'assistant',value:outcome});present()}
by('convForm').onsubmit=e=>{
 e.preventDefault();const raw=by('convText').value.trim();if(!raw)return;
 state.facts=engine.extract(raw,state.facts);state.facts.description=state.facts.description||raw;state.seen=true;
 log.push({role:'user',text:raw});by('convText').value='';reply()
};
by('convText').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();by('convForm').requestSubmit()}});
present();
})();