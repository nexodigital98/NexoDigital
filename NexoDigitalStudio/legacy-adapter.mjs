import {TEMPLATES,defaultBlock,cleanText,safeHttpUrl,MAX_BLOCKS} from "./core.mjs";

const SECTION_MAP={
 "sec-servicios":"services","sec-perfil":"about","sec-precios":"catalog",
 "sec-ubicacion":"location","sec-faq":"faq","sec-cta":"contact",
 "sec-testimonios":"testimonials","sec-galeria":"gallery","sec-equipo":"testimonials"
};
function first(source,keys,max=1600){
 for(const key of keys){
  const value=source&&source[key];
  if(typeof value==="string"&&value.trim())return cleanText(value,max);
 }
 return "";
}
function servicesFrom(source){
 const items=[];
 for(let i=1;i<=12;i++){
  const name=first(source,["serv"+i+"_name","serv"+i+"_titulo","servicio"+i,"servicio"+i+"_nombre"],180);
  const description=first(source,["serv"+i+"_desc","serv"+i+"_descripcion","servicio"+i+"_desc"],320);
  if(name||description)items.push([name,description].filter(Boolean).join(" — "));
 }
 return items;
}
function faqsFrom(source){
 const items=[];
 for(let i=1;i<=12;i++){
  const q=first(source,["faq"+i+"_q","pregunta"+i],180);
  const a=first(source,["faq"+i+"_a","respuesta"+i],260);
  if(q||a)items.push([q,a].filter(Boolean).join(" — "));
 }
 return items;
}
function block(type,overrides={}){
 const value=defaultBlock(type);
 return {...value,...overrides,id:value.id,type,visible:true};
}
export function applyLegacyPreset(profile,payload){
 if(!payload||typeof payload!=="object"||Array.isArray(payload))throw new Error("El JSON de la plantilla no tiene una estructura válida.");
 const nested=payload.textos&&typeof payload.textos==="object"?payload.textos:{};
 const source={...payload,...nested};
 const name=first(source,["card_name","empresa_nombre","business_name","nombre","name"],100);
 const role=first(source,["card_slogan","profesion","especialidad","cargo","role"],120);
 const tagline=first(source,["hero_title","hero_titulo","tagline","subtitulo"],180);
 const about=first(source,["hero_desc","hero_description","about_text","descripcion","description"],1600);
 const color=first(payload.tema,["color_primario","color_web","color_card"],7)||first(source,["color_primario","color"],7);
 const whatsapp=first(payload.redes,["whatsapp"],24)||first(source,["whatsapp","telefono_whatsapp"],24);
 const email=first(payload.redes,["email"],180)||first(source,["email","correo"],180);
 const facebook=first(payload.redes,["facebook"],500)||first(source,["facebook"],500);
 const instagram=first(payload.redes,["instagram"],500)||first(source,["instagram"],500);
 const tiktok=first(payload.redes,["tiktok"],500)||first(source,["tiktok"],500);
 const linkedin=first(payload.redes,["linkedin"],500)||first(source,["linkedin"],500);
 const phone=first(source,["telefono","phone","tel"],40);
 const address=first(source,["direccion","address","ubicacion"],240);
 const url=first(source,["website","sitio_web","publicUrl","url"],1000);
 if(name)profile.name=name;
 if(role)profile.role=role;
 if(tagline)profile.tagline=tagline;
 if(about)profile.about=about;
 if(/^#[0-9a-f]{6}$/i.test(color))profile.color=color;
 if(whatsapp)profile.whatsapp=whatsapp.replace(/\D/g,"").slice(0,18);
 if(email)profile.email=email;
 if(safeHttpUrl(facebook))profile.facebook=safeHttpUrl(facebook);
 if(safeHttpUrl(instagram))profile.instagram=safeHttpUrl(instagram);
 if(safeHttpUrl(tiktok))profile.tiktok=safeHttpUrl(tiktok);
 if(safeHttpUrl(linkedin))profile.linkedin=safeHttpUrl(linkedin);
 if(phone)profile.phone=phone;
 if(address)profile.address=address;
 if(safeHttpUrl(url))profile.publicUrl=safeHttpUrl(url);
 const imageSource=payload.imagenes&&typeof payload.imagenes==="object"?payload.imagenes:{};
 const cover=first(source,["hero_image","imagen_portada"],1000)||first(imageSource,["hero","cover","portada"],1000);
 if(cover&&(/^data:image\/(png|jpeg|webp);base64,/i.test(cover)||safeHttpUrl(cover)))profile.cover=cover;
 const logo=first(imageSource,["logo","logotipo"],1000);
 if(logo&&(/^data:image\/(png|jpeg|webp);base64,/i.test(logo)||safeHttpUrl(logo)))profile.logo=logo;
 const services=servicesFrom(source),faqs=faqsFrom(source);
 const mapped=Array.isArray(payload.secciones)?payload.secciones.map(id=>SECTION_MAP[id]).filter(Boolean):[];
 const types=[...new Set(["hero",...mapped,"services","about","contact"])].slice(0,MAX_BLOCKS);
 profile.sections=types.map(type=>{
  if(type==="hero")return block(type,{title:tagline||"Presentación",text:about||profile.tagline,items:[]});
  if(type==="services")return block(type,{title:first(source,["srv_titulo","servicios_titulo"],100)||"Servicios",text:first(source,["servicios_desc"],600),items:services.length?services:["Actualiza tus servicios en el editor."]});
  if(type==="about")return block(type,{title:first(source,["about_title","perfil_titulo"],100)||"Sobre nosotros",text:first(source,["about_text","perfil_desc"],1600)||profile.about,items:[]});
  if(type==="faq")return block(type,{title:"Preguntas frecuentes",text:"Respuestas a consultas habituales.",items:faqs});
  if(type==="contact")return block(type,{title:first(source,["cta_titulo"],100)||"Contacto",text:first(source,["cta_desc"],600)||"Estamos listos para atenderte.",items:[]});
  return block(type);
 });
 profile.updatedAt=new Date().toISOString();
 return profile;
}
export async function loadLegacyPreset(templateId){
 if(!TEMPLATES.some(template=>template.id===templateId&&templateId!=="general"))throw new Error("La plantilla no está en el catálogo permitido.");
 const url=new URL("../"+encodeURIComponent(templateId)+"/data/content.json",import.meta.url);
 const response=await fetch(url,{cache:"no-store"});
 if(!response.ok)throw new Error("No se encontró data/content.json para esta plantilla.");
 const payload=await response.json();
 return payload;
}
