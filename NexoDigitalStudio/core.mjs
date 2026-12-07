export const SCHEMA_VERSION=2;
export const DESIGNS=[{id:"modern",label:"Moderno"},{id:"corporate",label:"Corporativo"},{id:"editorial",label:"Editorial"}];
export const MAX_BLOCKS=24, MAX_GALLERY=12, MAX_IMAGE_BYTES=4*1024*1024, MAX_PROFILE_BYTES=20*1024*1024;
export const TEMPLATES=[
{id:"general",label:"Profesional general",group:"Profesionales",color:"#0f766e",role:"Profesional independiente"},
{id:"Abogado",label:"Abogado / Estudio jurídico",group:"Profesionales",color:"#a78338",role:"Abogado"},
{id:"Dentista",label:"Odontología",group:"Salud",color:"#168c9b",role:"Odontólogo"},
{id:"DoctoresEspecialistas",label:"Médico especialista",group:"Salud",color:"#168c9b",role:"Médico especialista"},
{id:"PsicologoTerapeuta",label:"Psicología",group:"Salud",color:"#7b68a6",role:"Psicólogo"},
{id:"Nutricionista",label:"Nutrición",group:"Salud",color:"#6b9666",role:"Nutricionista"},
{id:"Veterinaria",label:"Veterinaria",group:"Salud",color:"#6b9666",role:"Veterinario"},
{id:"EnfermerasCuidados",label:"Enfermería y cuidados",group:"Salud",color:"#b66c88",role:"Profesional de enfermería"},
{id:"Quiropractico",label:"Quiropráctica",group:"Salud",color:"#548b9a",role:"Quiropráctico"},
{id:"SpaDermocosmiatra",label:"Spa / Dermocosmiatría",group:"Belleza y bienestar",color:"#a55d91",role:"Especialista en cuidado de la piel"},
{id:"PeluqueriaSalonBelleza",label:"Peluquería y belleza",group:"Belleza y bienestar",color:"#b66c88",role:"Estilista profesional"},
{id:"EstudioYoga",label:"Yoga y bienestar",group:"Belleza y bienestar",color:"#7b68a6",role:"Instructor de yoga"},
{id:"GimnasioEntrenador",label:"Gimnasio / Entrenador",group:"Belleza y bienestar",color:"#bc713d",role:"Entrenador personal"},
{id:"AcademiaIdiomas",label:"Academia de idiomas",group:"Educación",color:"#397bb0",role:"Centro de formación"},
{id:"EscuelaManejo",label:"Escuela de manejo",group:"Educación",color:"#397bb0",role:"Escuela de conducción"},
{id:"DanielaBohorquezArquitecta",label:"Arquitectura",group:"Profesionales",color:"#8a8c94",role:"Arquitecto"},
{id:"AgenteInmobiliario",label:"Bienes raíces",group:"Negocios",color:"#548b78",role:"Asesor inmobiliario"},
{id:"AgenciaDeSeguros",label:"Seguros",group:"Negocios",color:"#397bb0",role:"Asesor de seguros"},
{id:"AsesorFinanciero",label:"Asesoría financiera",group:"Profesionales",color:"#548b78",role:"Asesor financiero"},
{id:"Economista",label:"Economía y consultoría",group:"Profesionales",color:"#397bb0",role:"Economista"},
{id:"ConsultorEmpresarial",label:"Consultoría empresarial",group:"Profesionales",color:"#397bb0",role:"Consultor empresarial"},
{id:"OntanedaAuditors",label:"Auditoría y contabilidad",group:"Negocios",color:"#397bb0",role:"Auditor"},
{id:"Tecont",label:"Servicios tecnológicos",group:"Tecnología",color:"#0f8f9d",role:"Consultor tecnológico"},
{id:"AgenciaMarketing",label:"Agencia de marketing",group:"Negocios",color:"#ae3e67",role:"Agencia de marketing"},
{id:"AgenciaViajes",label:"Agencia de viajes",group:"Negocios",color:"#4c8c85",role:"Agencia de viajes"},
{id:"Restaurante",label:"Restaurante",group:"Comercio y servicios",color:"#bb713d",role:"Restaurante"},
{id:"DELIFROZEN",label:"Alimentos y productos",group:"Comercio y servicios",color:"#397c9a",role:"Tienda de alimentos"},
{id:"FrigorificoBuffet",label:"Frigorífico / Buffet",group:"Comercio y servicios",color:"#a54f44",role:"Buffet y catering"},
{id:"FotografoBodas",label:"Fotografía",group:"Creativos",color:"#a78338",role:"Fotógrafo"},
{id:"Influencer",label:"Creador de contenido",group:"Creativos",color:"#a65e43",role:"Creador de contenido"},
{id:"OrganizadorEventos",label:"Organización de eventos",group:"Comercio y servicios",color:"#a78338",role:"Organizador de eventos"},
{id:"Carpintero",label:"Carpintería",group:"Oficios",color:"#9b633d",role:"Carpintero"},
{id:"MecanicaAutomotriz",label:"Mecánica automotriz",group:"Oficios",color:"#697989",role:"Mecánico automotriz"},
{id:"TallerMotos",label:"Taller de motos",group:"Oficios",color:"#a54f44",role:"Técnico de motos"},
{id:"AiresAcondicionados",label:"Aire acondicionado",group:"Oficios",color:"#397c9a",role:"Técnico de climatización"},
{id:"CamarasSeguridad",label:"Cámaras y seguridad",group:"Tecnología",color:"#a54f44",role:"Instalador de seguridad"},
{id:"TecnicoComputadoras",label:"Soporte informático",group:"Tecnología",color:"#397bb0",role:"Técnico informático"},
{id:"ReparacionCelulares",label:"Reparación de celulares",group:"Tecnología",color:"#397bb0",role:"Técnico de celulares"},
{id:"LimpiezaHogar",label:"Limpieza profesional",group:"Oficios",color:"#548b85",role:"Servicio de limpieza"},
{id:"Nineras",label:"Cuidado infantil",group:"Servicios",color:"#b66c88",role:"Cuidador infantil"},
{id:"AutoraSordociega",label:"Marca personal / Autor",group:"Creativos",color:"#7b68a6",role:"Autora"}
];
export const BLOCK_TYPES=[
{type:"hero",label:"Presentación",description:"Introducción del negocio."},
{type:"services",label:"Servicios",description:"Servicios y especialidades."},
{type:"about",label:"Sobre mí / Nosotros",description:"Historia y propuesta de valor."},
{type:"gallery",label:"Galería",description:"Fotografías y trabajos."},
{type:"catalog",label:"Catálogo",description:"Productos y paquetes."},
{type:"testimonials",label:"Testimonios",description:"Opiniones autorizadas."},
{type:"hours",label:"Horarios",description:"Días y horas de atención."},
{type:"location",label:"Ubicación",description:"Dirección y mapas."},
{type:"faq",label:"Preguntas frecuentes",description:"Respuestas a preguntas comunes."},
{type:"contact",label:"Contacto",description:"Canales de contacto."}
];
const STARTER=[
{type:"hero",title:"Te damos la bienvenida",text:"Presenta aquí qué haces y cómo ayudas a tus clientes.",items:[]},
{type:"services",title:"Servicios",text:"Conoce lo que podemos hacer por ti.",items:["Servicio principal","Asesoría personalizada","Atención profesional"]},
{type:"about",title:"Sobre nosotros",text:"Cuenta brevemente tu experiencia, valores y aquello que hace diferente a tu negocio.",items:[]},
{type:"contact",title:"Conversemos",text:"Estamos listos para atenderte. Escríbenos por el canal que prefieras.",items:[]}
];
export function createId(prefix="b"){
 const random=globalThis.crypto&&typeof globalThis.crypto.randomUUID==="function"?globalThis.crypto.randomUUID().slice(0,8):Math.random().toString(36).slice(2,10);
 return prefix+"-"+random;
}
export function cleanText(value,max=2000){
 return String(value==null?"":value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").trim().slice(0,max);
}
export function safeHttpUrl(value){
 const raw=cleanText(value,1000);if(!raw)return "";
 try{const url=new URL(raw);return url.protocol==="https:"||url.protocol==="http:"?url.href:""}catch{return ""}
}
export function slugify(value){
 return cleanText(value,100).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60)||"tarjeta";
}
export function defaultBlock(type){
 if(!BLOCK_TYPES.some(x=>x.type===type))throw new Error("Tipo de bloque no permitido.");
 const examples={
 hero:["Presentación","Escribe una presentación breve y atractiva.",[]],
 services:["Servicios","Estos son nuestros servicios.",["Servicio principal","Servicio adicional"]],
 about:["Sobre nosotros","Comparte tu experiencia y lo que te diferencia.",[]],
 gallery:["Galería","Una muestra de nuestro trabajo.",[]],
 catalog:["Catálogo","Productos y soluciones disponibles.",["Producto o paquete — descripción"]],
 testimonials:["Opiniones","Experiencias compartidas por nuestros clientes.",["Añade únicamente opiniones reales y autorizadas."]],
 hours:["Horarios de atención","Nuestro horario habitual.",["Lunes a viernes: 09:00–18:00","Sábado: 09:00–13:00"]],
 location:["Dónde estamos","Visítanos o consulta cómo llegar.",[]],
 faq:["Preguntas frecuentes","Respuestas a preguntas habituales.",["¿Cómo puedo solicitar información? — Escríbenos por WhatsApp."]],
 contact:["Contacto","Estamos listos para ayudarte.",[]]
 };
 const value=examples[type];return {id:createId(),type,visible:true,title:value[0],text:value[1],items:[...value[2]]};
}
export function createProfile(templateId="general"){
 const template=TEMPLATES.find(x=>x.id===templateId)||TEMPLATES[0];
 return {schemaVersion:SCHEMA_VERSION,id:createId("client"),templateId:template.id,name:"Mi negocio",role:template.role,design:"modern",facebook:"",instagram:"",tiktok:"",linkedin:"",tagline:"Una presentación profesional, clara y cercana.",publicUrl:"",phone:"",whatsapp:"",email:"",address:"",about:"Cuéntales a tus clientes qué haces y cómo puedes ayudarles.",color:template.color,logo:"",cover:"",gallery:[],sections:STARTER.map(x=>({id:createId(),type:x.type,visible:true,title:x.title,text:x.text,items:[...x.items]})),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
}
function normalizeImage(value){
 const raw=cleanText(value,MAX_IMAGE_BYTES*2);if(!raw)return "";
 if(/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(raw))return raw;
 return safeHttpUrl(raw);
}
export function normalizeProfile(input){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new Error("El proyecto debe ser un objeto JSON.");
 const base=createProfile(TEMPLATES.some(x=>x.id===input.templateId)?input.templateId:"general");
 ["name","role","tagline","publicUrl","phone","whatsapp","email","address","about","facebook","instagram","tiktok","linkedin"].forEach(key=>base[key]=cleanText(input[key],key==="about"?1600:1000));
 base.id=cleanText(input.id,80)||base.id;
 base.templateId=TEMPLATES.some(x=>x.id===input.templateId)?input.templateId:"general";
 base.design=DESIGNS.some(x=>x.id===input.design)?input.design:"modern";
 base.color=/^#[0-9a-f]{6}$/i.test(String(input.color||""))?input.color:base.color;
 base.logo=normalizeImage(input.logo);base.cover=normalizeImage(input.cover);
 base.gallery=Array.isArray(input.gallery)?input.gallery.slice(0,MAX_GALLERY).map(item=>({id:cleanText(item&&item.id,80)||createId("img"),name:cleanText(item&&item.name,100),src:normalizeImage(item&&item.src)})).filter(item=>item.src):[];
 if(!Array.isArray(input.sections))throw new Error("El proyecto no contiene una lista de secciones.");
 if(input.sections.length>MAX_BLOCKS)throw new Error("El proyecto supera el máximo de "+MAX_BLOCKS+" bloques.");
 const allowed=new Set(BLOCK_TYPES.map(x=>x.type));
 base.sections=input.sections.map(block=>{
  if(!block||typeof block!=="object"||!allowed.has(block.type))throw new Error("El proyecto contiene un bloque no válido.");
  return {id:cleanText(block.id,80)||createId(),type:block.type,visible:block.visible!==false,title:cleanText(block.title,100),text:cleanText(block.text,1600),items:Array.isArray(block.items)?block.items.slice(0,30).map(x=>cleanText(x,260)).filter(Boolean):[]};
 });
 base.createdAt=cleanText(input.createdAt,80)||base.createdAt;base.updatedAt=new Date().toISOString();
 if(new TextEncoder().encode(JSON.stringify(base)).byteLength>MAX_PROFILE_BYTES)throw new Error("El proyecto supera 20 MB. Reduce las imágenes.");
 return base;
}
export function validateProfile(profile){
 const errors=[],warnings=[];
 if(!cleanText(profile.name,100))errors.push("Falta el nombre del profesional o negocio.");
 if(!/^#[0-9a-f]{6}$/i.test(profile.color||""))errors.push("El color debe ser hexadecimal de seis caracteres.");
 if(profile.publicUrl&&(!safeHttpUrl(profile.publicUrl)||!/^https:\/\//i.test(profile.publicUrl)))errors.push("La URL pública debe comenzar por https://.");
 if(profile.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email))errors.push("El correo no tiene un formato válido.");
 for(const key of ["facebook","instagram","tiktok","linkedin"])if(profile[key]&&!safeHttpUrl(profile[key]))errors.push("El enlace "+key+" debe ser una URL HTTP o HTTPS válida.");
 if(profile.whatsapp&&!/^\d{7,15}$/.test(String(profile.whatsapp).replace(/\D/g,"")))errors.push("WhatsApp debe tener entre 7 y 15 dígitos con código de país.");
 if(!profile.publicUrl)warnings.push("Añade una URL pública HTTPS para generar el QR web.");
 if(!profile.phone&&!profile.whatsapp&&!profile.email)warnings.push("Añade al menos un canal de contacto.");
 if(!profile.sections.some(x=>x.visible))warnings.push("No hay secciones visibles en la miniweb.");
 if(!profile.gallery.length)warnings.push("La galería está vacía; puedes añadir fotografías de trabajos o productos.");
 return {valid:errors.length===0,errors,warnings};
}
export function toVCard(profile){
 const esc=value=>String(value||"").replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;");
 const fields=["BEGIN:VCARD","VERSION:3.0","FN:"+esc(profile.name),"TITLE:"+esc(profile.role)];
 if(profile.phone)fields.push("TEL;TYPE=CELL:"+esc(profile.phone));
 if(profile.email)fields.push("EMAIL;TYPE=INTERNET:"+esc(profile.email));
 if(profile.address)fields.push("ADR;TYPE=WORK:;;"+esc(profile.address)+";;;;");
 if(profile.publicUrl)fields.push("URL:"+safeHttpUrl(profile.publicUrl));
 fields.push("END:VCARD");return fields.join("\r\n");
}
export function utf8Bytes(value){return new TextEncoder().encode(String(value)).length}
export function profileForExport(profile){const copy=JSON.parse(JSON.stringify(profile));copy.schemaVersion=SCHEMA_VERSION;copy.updatedAt=new Date().toISOString();return copy}
