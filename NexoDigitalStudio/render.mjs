import {safeHttpUrl} from "./core.mjs";
function make(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined&&text!==null)el.textContent=text;return el}
function safeLink(href,label,className){const url=safeHttpUrl(href);if(!url)return null;const a=make("a",className,label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
function sectionElement(profile,block){
 const section=make("section","site-section block-"+block.type);section.dataset.blockId=block.id;
 section.append(make("h2","section-title",block.title||"Sección"));
 if(block.text)section.append(make("p","section-copy",block.text));
 if(block.type==="gallery"){
  const grid=make("div","gallery-grid");
  profile.gallery.forEach(item=>{const figure=make("figure","gallery-item"),img=make("img","gallery-image");img.src=item.src;img.alt=item.name||profile.name;img.loading="lazy";figure.append(img);if(item.name)figure.append(make("figcaption","gallery-caption",item.name));grid.append(figure)});
  if(!profile.gallery.length)grid.append(make("p","empty-state","Añade fotografías en el panel de galería."));
  section.append(grid);
 }else if(block.items&&block.items.length){
  const list=make(block.type==="testimonials"?"div":"ul",block.type==="testimonials"?"quote-grid":"content-list");
  block.items.forEach(item=>list.append(make(block.type==="testimonials"?"blockquote":"li",block.type==="testimonials"?"quote-card":"",item)));
  section.append(list);
 }
 if(block.type==="location"&&profile.address){section.append(make("p","address-line",profile.address));const map=safeLink("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(profile.address),"Abrir ubicación en mapas","text-link");if(map)section.append(map)}
 if(block.type==="contact"){
  const actions=make("div","contact-actions"),wa=String(profile.whatsapp||profile.phone||"").replace(/\D/g,"");
  if(wa){const a=make("a","action-button action-primary","WhatsApp");a.href="https://wa.me/"+wa;actions.append(a)}
  if(profile.phone){const a=make("a","action-button","Llamar");a.href="tel:"+profile.phone.replace(/[^+\d]/g,"");actions.append(a)}
  if(profile.email){const a=make("a","action-button","Enviar correo");a.href="mailto:"+profile.email;actions.append(a)}
  [["facebook","Facebook"],["instagram","Instagram"],["tiktok","TikTok"],["linkedin","LinkedIn"]].forEach(([key,label])=>{const a=safeLink(profile[key],label,"action-button");if(a)actions.append(a)});
  section.append(actions);
 }
 return section;
}
export function renderCard(root,profile){
 root.replaceChildren();
 const card=make("article","business-card-preview design-"+profile.design);card.style.setProperty("--brand",profile.color);
 const top=make("div","card-cover");if(profile.cover)top.style.backgroundImage="url("+JSON.stringify(profile.cover)+")";
 const identity=make("div","card-identity");
 if(profile.logo){const image=make("img","card-avatar");image.src=profile.logo;image.alt="Logotipo de "+profile.name;identity.append(image)}
 else identity.append(make("div","card-avatar card-monogram",profile.name.split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase()));
 identity.append(make("h2","card-name",profile.name),make("p","card-role",profile.role));
 if(profile.tagline)identity.append(make("p","card-tagline",profile.tagline));
 const actions=make("div","card-actions"),wa=String(profile.whatsapp||"").replace(/\D/g,"");
 if(wa){const a=make("a","card-action action-primary","WhatsApp");a.href="https://wa.me/"+wa;actions.append(a)}
 if(profile.phone){const a=make("a","card-action","Llamar");a.href="tel:"+profile.phone.replace(/[^+\d]/g,"");actions.append(a)}
 if(profile.email){const a=make("a","card-action","Correo");a.href="mailto:"+profile.email;actions.append(a)}
 const socials=[["facebook","Facebook"],["instagram","Instagram"],["tiktok","TikTok"],["linkedin","LinkedIn"]];
 socials.forEach(([key,label])=>{const a=safeLink(profile[key],label,"card-action");if(a)actions.append(a)});
 card.append(top,identity,actions);root.append(card);return card;
}
export function renderMiniPage(root,profile){
 root.replaceChildren();
 const page=make("article","mini-page-preview design-"+profile.design);page.style.setProperty("--brand",profile.color);
 const mast=make("header","mini-hero");if(profile.cover)mast.style.backgroundImage="linear-gradient(90deg,rgba(5,15,27,.45),rgba(5,15,27,.12)),url("+JSON.stringify(profile.cover)+")";
 mast.append(make("p","mini-eyebrow","PRESENTACIÓN PROFESIONAL"),make("h1","mini-title",profile.name),make("p","mini-role",profile.role));
 if(profile.logo){const logo=make("img","mini-logo");logo.src=profile.logo;logo.alt="Logotipo de "+profile.name;mast.append(logo)}
 page.append(mast);if(profile.tagline)page.append(make("p","mini-tagline",profile.tagline));
 const main=make("main","mini-content");
 profile.sections.filter(block=>block.visible).forEach(block=>main.append(sectionElement(profile,block)));
 page.append(main,make("footer","mini-footer",profile.name+" · "+(profile.address||"Contacto profesional")));
 root.append(page);return page;
}
export function renderPrintable(root,profile,qrData={}){
 root.replaceChildren();
 const card=make("article","print-card"),identity=make("div","print-identity");
 if(profile.logo){const img=make("img","print-logo");img.src=profile.logo;img.alt="";identity.append(img)}
 const info=make("div","print-identity-copy");
 info.append(make("h1","print-name",profile.name),make("p","print-role",profile.role));
 if(profile.phone)info.append(make("p","print-contact",profile.phone));
 if(profile.email)info.append(make("p","print-contact",profile.email));
 identity.append(info);
 const codeRow=make("div","print-qr-row");
 [["web","Página web"],["contact","Contacto"]].forEach(([key,label])=>{if(!qrData[key])return;const box=make("div","print-qr-box"),img=make("img","print-qr");img.src=qrData[key];img.alt="QR "+label;box.append(img,make("small","",label));codeRow.append(box)});
 card.append(make("p","print-brand","NexoDigital · Tarjeta profesional"),identity,codeRow,make("p","print-url",profile.publicUrl));
 const sheet=make("article","print-sheet");
 sheet.append(make("p","print-brand","PRESENTACIÓN PROFESIONAL"),make("h1","",profile.name),make("h2","",profile.role),make("p","",profile.about));
 profile.sections.filter(x=>x.visible).forEach(block=>{const group=make("section","print-section");group.append(make("h3","",block.title));if(block.text)group.append(make("p","",block.text));if(block.items&&block.items.length){const ul=make("ul","");block.items.forEach(item=>ul.append(make("li","",item)));group.append(ul)}sheet.append(group)});
 sheet.append(codeRow.cloneNode(true));root.append(card,sheet);
}
