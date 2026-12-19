/**
 * NEXUS CMS — compatible con las 40 plantillas originales.
 * Live preview + content.json + tema + textos especiales + imágenes + redes + secciones.
 * Todos los valores variables se validan antes de aplicarse al DOM.
 */
(function(){
'use strict';
const SECTION_IDS=new Set(['sec-faq','sec-precios','sec-servicios','sec-perfil','sec-ubicacion','sec-cta','sec-galeria','sec-catalogo','sec-equipo','sec-horarios','sec-testimonios']);
const SOCIALS=[{id:'whatsapp',icon:'fa-whatsapp'},{id:'facebook',icon:'fa-facebook-f'},{id:'instagram',icon:'fa-instagram'},{id:'tiktok',icon:'fa-tiktok'},{id:'linkedin',icon:'fa-linkedin-in'}];
function isObject(value){return value!==null&&typeof value==='object'&&!Array.isArray(value)}
function safeText(value,max=2000){return String(value==null?'':value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').slice(0,max)}
function validHex(value,fallback){return /^#[0-9a-f]{6}$/i.test(String(value||''))?value:fallback}
function safeUrl(value){try{const url=new URL(String(value||''),location.href);return ['https:','http:'].includes(url.protocol)?url.href:''}catch{return ''}}
function safeImage(value){const raw=String(value||'').trim();if(/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(raw)||/^blob:/i.test(raw))return raw;return safeUrl(raw)}
function cssImage(value){const url=safeImage(value);return url?'url('+JSON.stringify(url)+')':'none'}
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.source!==window.parent)return;
 if(!isObject(event.data)||event.data.type!=='nexus-preview'||!isObject(event.data.content))return;
 applyData(event.data.content);
});
document.addEventListener('DOMContentLoaded',async()=>{
 if(new URLSearchParams(location.search).get('nexoEmbed')==='1')return;
 try{const response=await fetch('data/content.json',{cache:'no-store'});if(!response.ok)return;const data=await response.json();if(isObject(data))applyData(data)}
 catch(error){console.warn('Nexo CMS: se usan los valores estáticos del HTML.',error)}
});
function applyData(data){
 if(!isObject(data))return;
 if(isObject(data.tema))applyTema(data.tema);
 if(isObject(data.textos))applyTextos(data.textos);
 if(isObject(data.imagenes))applyImagenes(data.imagenes);
 if(isObject(data.redes))applyRedes(data.redes);
 if(Array.isArray(data.secciones))applySections(data.secciones);
}
function applyTema(tema){
 const hexWeb=validHex(tema.color_web||tema.color_primario,'#00E5FF');
 const hexCard=validHex(tema.color_card||tema.color_primario,'#00E5FF');
 const rgbWeb=hexToRgb(hexWeb),rgbCard=hexToRgb(hexCard),textColor=getContrastColor(hexCard);
 document.getElementById('nexus-color-override')?.remove();
 const style=document.createElement('style');style.id='nexus-color-override';
 style.textContent=[
 ':root{--sl-gold:'+hexWeb+'!important;--sl-gold-dim:'+darken(hexWeb,20)+'!important;--sl-gold-glow:rgba('+rgbWeb+',.4)!important;--sl-cyan:'+hexWeb+'!important;--sl-purple:'+hexWeb+'!important;--sl-purple2:'+darken(hexWeb,20)+'!important;--sl-violet:'+hexWeb+'!important;--sl-violet-glow:rgba('+rgbWeb+',.35)!important}',
 '.sl-nav-cta{color:'+hexWeb+'!important;border-color:'+hexWeb+'!important}.sl-nav-cta:hover{background:'+hexWeb+'!important;color:#000!important}.sl-nav-links a:hover{color:'+hexWeb+'!important}.sl-glow-text{color:'+hexWeb+'!important;text-shadow:0 0 20px rgba('+rgbWeb+',.6)!important}',
 '[style*="var(--sl-gold)"],[style*="sl-gold"]{color:'+hexWeb+'!important}',
 '.fut-card-body{border-color:'+hexCard+'!important;box-shadow:0 0 18px rgba('+rgbCard+',.55),0 0 50px rgba('+rgbCard+',.22),inset 0 0 30px rgba('+rgbCard+',.07)!important}',
 '.card-corner:before,.card-corner:after{background:linear-gradient(135deg,'+hexCard+','+darken(hexCard,25)+')!important}',
 '.fut-name-banner{border-top:1px solid rgba('+rgbCard+',.85)!important;border-bottom:1px solid rgba('+rgbCard+',.85)!important;background:rgba('+rgbCard+',.10)!important}',
 '.fut-name-banner h2,.fut-name-banner h3,.card-name,[data-cms-text="card_nombre"],[data-cms-text="card_titulo"]{color:'+textColor+'!important;text-shadow:0 0 14px rgba('+rgbCard+',.75)!important}',
 '.card-slogan,[data-cms-text="card_slogan"]{color:'+textColor+'!important;opacity:.85!important}',
 '.fut-divider{background:linear-gradient(90deg,transparent,'+hexCard+',transparent)!important}',
 '.social-btn{border-color:rgba('+rgbCard+',.45)!important;color:'+hexCard+'!important}.social-btn:hover{background:rgba('+rgbCard+',.22)!important;border-color:'+hexCard+'!important;color:'+hexCard+'!important;box-shadow:0 5px 18px rgba('+rgbCard+',.45)!important}',
 '.btn-flip{border-color:rgba('+rgbCard+',.6)!important;color:'+hexCard+'!important;box-shadow:0 0 12px rgba('+rgbCard+',.2)!important}.btn-flip:hover{background:rgba('+rgbCard+',.18)!important;box-shadow:0 0 22px rgba('+rgbCard+',.55)!important}',
 '.bottom-rating-circle{background:linear-gradient(135deg,rgba('+rgbCard+',.30),rgba('+rgbCard+',.12))!important;border-color:rgba('+rgbCard+',.6)!important;color:'+hexCard+'!important}',
 '.shimmer-layer{background:linear-gradient(90deg,transparent 0%,rgba('+rgbCard+',.18) 50%,transparent 100%)!important}',
 '.card-gold2{background:'+hexCard+'!important}.btn-floating-card{border-color:'+hexCard+'!important;color:'+hexCard+'!important}.btn-floating-card:hover{background:'+hexCard+'!important;color:#000!important}'
 ].join('\n');
 document.head.appendChild(style);
 const screen=document.getElementById('card-screen');
 if(screen&&/^#[0-9a-f]{6}$/i.test(String(tema.card_bg_color||'')))screen.style.background=tema.card_bg_color;
 if(screen&&tema.card_bg_image){const image=cssImage(tema.card_bg_image);if(image!=='none'){screen.style.backgroundImage=image;screen.style.backgroundSize='cover';screen.style.backgroundPosition='center'}}
}
function applyTextos(textos){
 for(const [key,value] of Object.entries(textos)){
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(key)||value===null||value===undefined||value==='')continue;
  const text=safeText(value,2500);
  document.querySelectorAll('[data-cms-text="'+key+'"]').forEach(el=>{el.textContent=text});
  document.querySelectorAll('[data-cms-href="'+key+'"]').forEach(el=>{const url=safeUrl(value);if(url){el.href=url;el.rel='noopener noreferrer'}else el.removeAttribute('href')});
  document.querySelectorAll('[data-cms-iframe="'+key+'"]').forEach(el=>{el.src='https://maps.google.com/maps?q='+encodeURIComponent(text.slice(0,250))+'&t=&z=14&ie=UTF8&iwloc=&output=embed'});
 }
 if(textos.card_initials)document.querySelectorAll('[data-cms-text="card_initials"],.bottom-rating-circle').forEach(el=>{if(el.children.length===0)el.textContent=safeText(textos.card_initials,40)});
 ['empresa_nombre','hero_title','hero_title_highlight','hero_title_end','hero_desc','btn_cta','stat1_num','stat1_label','stat2_num','stat2_label'].forEach(key=>{
  if(textos[key]===undefined||textos[key]===null)return;
  document.querySelectorAll('[data-cms-text="'+key+'"]').forEach(el=>{el.textContent=safeText(textos[key],1000)});
 });
}
function applyImagenes(imagenes){
 const logo=safeImage(imagenes.logo),hero=safeImage(imagenes.hero_image);
 if(logo)document.querySelectorAll('[data-cms-img="logo"],.card-logo,.sl-logo-img').forEach(el=>{el.src=logo});
 if(hero)document.querySelectorAll('[data-cms-img="hero_image"],.sl-team-img').forEach(el=>{el.src=hero});
 const bg=safeImage(imagenes.card_bg),screen=document.getElementById('card-screen');
 if(bg&&screen){screen.style.backgroundImage=cssImage(bg);screen.style.backgroundSize='cover';screen.style.backgroundPosition='center'}
}
function socialUrl(id,value){
 const raw=String(value||'').trim();if(!raw)return '';
 if(id==='whatsapp'){if(/^https?:\/\//i.test(raw))return safeUrl(raw);const digits=raw.replace(/\D/g,'');return digits.length>=7&&digits.length<=15?'https://wa.me/'+digits:''}
 return safeUrl(raw);
}
function applyRedes(redes){
 const active=SOCIALS.map(item=>({id:item.id,icon:item.icon,url:socialUrl(item.id,redes[item.id])})).filter(item=>item.url);
 [['.card-socials','social-btn'],['.sl-footer-socials','footer-social-link']].forEach(([selector,className])=>{
  const box=document.querySelector(selector);if(!box)return;box.replaceChildren();
  active.forEach(item=>{const anchor=document.createElement('a'),icon=document.createElement('i');anchor.href=item.url;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.className=className;anchor.setAttribute('aria-label',item.id);icon.className='fab '+item.icon;anchor.appendChild(icon);box.appendChild(anchor)});
 });
 const wa=socialUrl('whatsapp',redes.whatsapp);
 if(wa)document.querySelectorAll('a[href*="wa.me"]').forEach(el=>{el.href=wa;el.target='_blank';el.rel='noopener noreferrer'});
}
function applySections(secciones){
 const landing=document.getElementById('landing-screen');if(!landing)return;
 const footer=landing.querySelector('footer,.sl-footer'),all=Array.from(landing.querySelectorAll('section[id^="sec-"]'));
 all.forEach(section=>{section.style.display='none'});
 const seen=new Set();
 secciones.forEach(id=>{if(typeof id!=='string'||!SECTION_IDS.has(id)||seen.has(id))return;seen.add(id);const section=all.find(item=>item.id===id);if(!section)return;section.style.display='';footer?landing.insertBefore(section,footer):landing.appendChild(section)});
}
function hexToRgb(hex){const match=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);return match?parseInt(match[1],16)+', '+parseInt(match[2],16)+', '+parseInt(match[3],16):'0, 229, 255'}
function darken(hex,amount){const match=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);if(!match)return '#000000';const d=x=>Math.max(0,Math.min(255,parseInt(x,16)-amount));return '#'+d(match[1]).toString(16).padStart(2,'0')+d(match[2]).toString(16).padStart(2,'0')+d(match[3]).toString(16).padStart(2,'0')}
function getContrastColor(hex){const match=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);if(!match)return '#ffffff';const r=parseInt(match[1],16),g=parseInt(match[2],16),b=parseInt(match[3],16),luminance=(.299*r+.587*g+.114*b)/255;return luminance>.55?'#000000':'#ffffff'}
})();