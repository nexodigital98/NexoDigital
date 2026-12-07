/**
 * formulario.js — Pre-Cita NexoDigital, compatible con los formularios originales.
 * Conserva radio buttons, select, precarga data-qid, webhook, WhatsApp y Calendly.
 */
(function(){
'use strict';
const raw=window.NEXUS_FORM_CONFIG;if(!raw||!Array.isArray(raw.preguntas))return;
const escape=value=>String(value==null?'':value).slice(0,1000).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function safeHttps(value){try{const url=new URL(String(value||''));return url.protocol==='https:'?url.href:''}catch{return ''}}
const cfg={
 titulo:escape(raw.titulo||'Antes de tu cita'),subtitulo:escape(raw.subtitulo||'Cuéntanos un poco para aprovechar mejor tu tiempo.'),
 boton:escape(raw.boton||'Agendar mi cita'),negocio:escape(raw.negocio||'NexoDigital'),
 whatsapp:String(raw.whatsapp||'').replace(/\D/g,'').slice(0,15),calendly:safeHttps(raw.calendly),webhook:safeHttps(raw.webhook),
 preguntas:raw.preguntas.slice(0,20).filter(q=>q&&typeof q==='object').map(q=>({
  label:escape(q.label||'Información'),tipo:['text','tel','email','textarea','radio','select'].includes(q.tipo)?q.tipo:'text',
  placeholder:escape(q.placeholder||''),required:q.required===true,emoji:escape(q.emoji||'•'),
  opciones:Array.isArray(q.opciones)?q.opciones.slice(0,12).map(escape):[]
 }))
};
if(!cfg.preguntas.length)return;
const style=document.createElement('style');
style.textContent='#nexus-form-overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,.78);backdrop-filter:blur(8px);z-index:999998;align-items:center;justify-content:center;padding:20px}#nexus-form-overlay.active{display:flex}#nexus-form-box{background:rgba(10,18,35,.98);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:30px;max-width:480px;width:100%;max-height:90vh;overflow-y:auto;color:#fff;position:relative;box-shadow:0 20px 60px #0009}#nexus-form-box h2{font-size:22px;margin:0 32px 5px 0;font-weight:700}#nexus-form-box .nf-subtitle{font-size:13px;color:#aaa;margin:0 0 22px}.nf-group{margin-bottom:17px}.nf-group label{display:block;font-size:13px;color:#ccc;margin-bottom:6px;font-weight:500}.nf-group input,.nf-group textarea,.nf-group select{width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);color:#fff;padding:10px 14px;border-radius:8px;font:14px system-ui;outline:none;box-sizing:border-box}.nf-group input:focus,.nf-group textarea:focus,.nf-group select:focus{border-color:var(--sl-gold,#D4AF37)}.nf-group select option{background:#0a1223}.nf-group textarea{resize:vertical;min-height:80px}.nf-radio-group{display:flex;gap:9px;flex-wrap:wrap}.nf-radio-btn{flex:1;min-width:80px;padding:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.15);border-radius:8px;text-align:center;cursor:pointer;font-size:13px;color:#ccc;user-select:none}.nf-radio-btn.active{background:rgba(212,175,55,.15);border-color:var(--sl-gold,#D4AF37);color:#fff}#nexus-form-submit{width:100%;background:var(--sl-gold,#D4AF37);color:#000;border:0;padding:14px;border-radius:8px;font-weight:700;font-size:15px;cursor:pointer;margin-top:10px}#nexus-form-submit:disabled{opacity:.55;cursor:not-allowed}.nf-close{position:absolute;top:12px;right:16px;font-size:23px;cursor:pointer;color:#aaa;background:none;border:0}.nf-success{text-align:center;padding:20px 0}.nf-success-mark{font-size:46px;color:#00c853;margin-bottom:12px}.nf-success h3{font-size:20px;margin:0 0 10px}.nf-success p{color:#aaa;font-size:14px}.nf-error{color:#fecaca;font-size:12px;margin:9px 0}';
document.head.appendChild(style);
const overlay=document.createElement('div');overlay.id='nexus-form-overlay';
const fields=cfg.preguntas.map((q,index)=>{
 const label='<label for="nf-q-'+index+'">'+q.label+(q.required?' *':'')+'</label>';
 if(q.tipo==='textarea')return '<div class="nf-group">'+label+'<textarea id="nf-q-'+index+'" maxlength="1000" placeholder="'+q.placeholder+'"></textarea></div>';
 if(q.tipo==='radio'){const options=q.opciones.map(value=>'<button type="button" class="nf-radio-btn" data-qid="'+index+'" data-val="'+value+'">'+value+'</button>').join('');return '<div class="nf-group">'+label+'<div class="nf-radio-group">'+options+'</div><input type="hidden" id="nf-q-'+index+'"></div>'}
 if(q.tipo==='select'){const options=q.opciones.map(value=>'<option value="'+value+'">'+value+'</option>').join('');return '<div class="nf-group">'+label+'<select id="nf-q-'+index+'"><option value="">-- Selecciona --</option>'+options+'</select></div>'}
 return '<div class="nf-group">'+label+'<input type="'+q.tipo+'" id="nf-q-'+index+'" maxlength="300" placeholder="'+q.placeholder+'" '+(q.required?'required':'')+'></div>';
}).join('');
overlay.innerHTML='<div id="nexus-form-box" role="dialog" aria-modal="true"><button class="nf-close" id="nf-close-btn" type="button" aria-label="Cerrar">×</button><h2>'+cfg.titulo+'</h2><p class="nf-subtitle">'+cfg.subtitulo+'</p><div id="nf-form-content">'+fields+'<p id="nf-error" class="nf-error" aria-live="polite"></p><button id="nexus-form-submit" type="button">'+cfg.boton+'</button></div></div>';
document.body.appendChild(overlay);
function closeForm(){overlay.classList.remove('active')}
function openForm(){overlay.classList.add('active')}
document.getElementById('nf-close-btn').addEventListener('click',closeForm);
overlay.addEventListener('click',event=>{if(event.target===overlay)closeForm()});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeForm()});
overlay.querySelectorAll('.nf-radio-btn').forEach(button=>button.addEventListener('click',()=>{
 const id=button.getAttribute('data-qid');overlay.querySelectorAll('.nf-radio-btn[data-qid="'+id+'"]').forEach(item=>item.classList.remove('active'));
 button.classList.add('active');const input=document.getElementById('nf-q-'+id);if(input)input.value=button.getAttribute('data-val')||'';
}));
document.querySelectorAll('[data-nexus-form="open"]').forEach(button=>button.addEventListener('click',event=>{event.preventDefault();openForm()}));
document.querySelectorAll('[data-qid][data-val]').forEach(button=>button.addEventListener('click',()=>{
 const id=button.getAttribute('data-qid'),value=button.getAttribute('data-val'),input=document.getElementById('nf-q-'+id);
 if(input){input.value=value;overlay.querySelectorAll('.nf-radio-btn[data-qid="'+id+'"]').forEach(item=>item.classList.toggle('active',item.getAttribute('data-val')===value))}
}));
document.getElementById('nexus-form-submit').addEventListener('click',async()=>{
 const button=document.getElementById('nexus-form-submit'),errorBox=document.getElementById('nf-error'),values={};let valid=true;
 cfg.preguntas.forEach((question,index)=>{
  const input=document.getElementById('nf-q-'+index),value=input?input.value.trim():'';
  if(question.required&&!value){valid=false;if(input)input.style.borderColor='#ff3366'}else if(input)input.style.borderColor='';
  if(question.tipo==='email'&&value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))valid=false;
  values[question.label]=value||'—';
 });
 if(!valid){errorBox.textContent='Completa los campos obligatorios y revisa el correo.';return}
 if(!navigator.onLine){errorBox.textContent='No hay conexión. No se ha enviado la solicitud; inténtalo cuando vuelvas a conectarte.';return}
 button.disabled=true;button.textContent='Enviando…';
 const message='📋 NUEVA PRE-CITA — '+cfg.negocio+'\n'+cfg.preguntas.map(question=>(question.emoji||'•')+' '+question.label+': '+values[question.label]).join('\n')+'\nAgendando cita…';
 let webhookSent=false;
 if(cfg.webhook){try{const response=await fetch(cfg.webhook,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({negocio:cfg.negocio,datos:values,mensaje:message}),credentials:'omit',referrerPolicy:'no-referrer'});webhookSent=response.ok}catch(error){console.warn('Nexo form: webhook no disponible.',error)}}
 const waUrl=cfg.whatsapp?'https://wa.me/'+cfg.whatsapp+'?text='+encodeURIComponent(message):'';
 const content=document.getElementById('nf-form-content');content.replaceChildren();
 const success=document.createElement('div');success.className='nf-success';
 const mark=document.createElement('div');mark.className='nf-success-mark';mark.textContent='✓';
 const title=document.createElement('h3');title.textContent=webhookSent?'¡Solicitud recibida!':'¡Datos listos!';
 const description=document.createElement('p');description.textContent=waUrl?'Enviaremos el resumen por WhatsApp para continuar con tu atención.':cfg.calendly?'Abre el enlace de agenda para elegir un horario.':'Gracias. El negocio revisará tu solicitud por su canal configurado.';
 success.append(mark,title,description);content.append(success);
 setTimeout(()=>{closeForm();if(cfg.calendly)window.open(cfg.calendly,'_blank','noopener,noreferrer');if(waUrl)window.open(waUrl,'_blank','noopener,noreferrer')},1000);
});
})();