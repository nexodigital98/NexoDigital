import {escapeHtml} from "./site-utils.mjs";
import {safeHttpUrl} from "./core.mjs";
export function renderProfileContent(profile){
 return profile.sections.filter(block=>block.visible).map(block=>{
  const title=escapeHtml(block.title);
  const text=block.text?'<p class="section-copy">'+escapeHtml(block.text)+'</p>':"";
  const items=block.items.length?(block.type==="testimonials"?'<div class="quote-grid">'+block.items.map(x=>'<blockquote class="quote-card">'+escapeHtml(x)+'</blockquote>').join("")+'</div>':'<ul class="content-list">'+block.items.map(x=>'<li>'+escapeHtml(x)+'</li>').join("")+'</ul>'):"";
  let extra="";
  if(block.type==="gallery"&&profile.gallery.length)extra='<div class="gallery-grid">'+profile.gallery.map(item=>'<figure>'+(item.src?'<img src="'+escapeHtml(item.src)+'" alt="'+escapeHtml(item.name||profile.name)+'">':"")+(item.name?'<figcaption>'+escapeHtml(item.name)+'</figcaption>':"")+'</figure>').join("")+'</div>';
  if(block.type==="location"&&profile.address){const map="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(profile.address);extra+='<p>'+escapeHtml(profile.address)+'</p><a href="'+safeHttpUrl(map)+'">Ver ubicación en mapas</a>'}
  if(block.type==="contact"){const wa=String(profile.whatsapp||profile.phone||"").replace(/\D/g,"");extra+='<div class="contact-actions">'+(wa?'<a href="https://wa.me/'+wa+'">WhatsApp</a>':"")+(profile.phone?'<a href="tel:'+escapeHtml(profile.phone.replace(/[^+\d]/g,""))+'">Llamar</a>':"")+(profile.email?'<a href="mailto:'+escapeHtml(profile.email)+'">Correo</a>':"")+'</div>'}
  return '<section class="site-section block-'+block.type+'"><h2>'+title+'</h2>'+text+items+extra+'</section>';
 }).join("");
}
