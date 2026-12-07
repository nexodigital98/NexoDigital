/**
 * NexoBuilder — generador estático de clientes con validación y salida atómica.
 * Código heredado NEXUS-: Base64 JSON con claves n, s, c, w, cal y t.
 */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const readline=require('node:readline');
const crypto=require('node:crypto');
const ROOT=__dirname;
const ALLOWED_TEMPLATES=new Set([
'Abogado','AcademiaIdiomas','AgenciaDeSeguros','AgenciaMarketing','AgenciaViajes','AgenteInmobiliario','AiresAcondicionados','AsesorFinanciero','AutoraSordociega','CamarasSeguridad','Carpintero','ConsultorEmpresarial','DELIFROZEN','DanielaBohorquezArquitecta','Dentista','DoctoresEspecialistas','Economista','EnfermerasCuidados','EscuelaManejo','EstudioYoga','FotografoBodas','FrigorificoBuffet','GimnasioEntrenador','Influencer','LimpiezaHogar','MecanicaAutomotriz','Nineras','Nutricionista','OntanedaAuditors','OrganizadorEventos','PeluqueriaSalonBelleza','PsicologoTerapeuta','Quiropractico','ReparacionCelulares','Restaurante','SpaDermocosmiatra','TallerMotos','TecnicoComputadoras','Tecont','Veterinaria'
]);
const CORE_ASSETS=['./index.html','./style.css','./script.js','./nexus-cms.js','./formulario.js','./data/content.json','./manifest.json'];
const MAX_CODE_BYTES=32*1024,MAX_PRECACHE_BYTES=45*1024*1024,MAX_ASSET_BYTES=8*1024*1024;
function cleanText(value,label,max,required=false){
 if(typeof value!=='string')throw new Error(label+' debe ser texto.');
 const text=value.replace(/[\u0000-\u001f\u007f]/g,'').trim();
 if(required&&!text)throw new Error(label+' es obligatorio.');
 if(text.length>max)throw new Error(label+' supera '+max+' caracteres.');
 return text;
}
function cleanHttpsUrl(value,label){
 const text=cleanText(value,label,500);if(!text)return '';
 let url;try{url=new URL(text)}catch{throw new Error(label+' no es una URL válida.')}
 if(url.protocol!=='https:')throw new Error(label+' debe utilizar HTTPS.');
 return url.href;
}
function safeResolveWithin(base,...parts){
 const root=path.resolve(base),resolved=path.resolve(root,...parts),relative=path.relative(root,resolved);
 if(!relative||relative==='.'||relative.startsWith('..')||path.isAbsolute(relative))throw new Error('Ruta fuera del directorio permitido.');
 return resolved;
}
function slugify(value){
 const result=cleanText(value,'Nombre de cliente',80,true).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9 -]/g,'').trim().replace(/\s+/g,'_').toUpperCase();
 if(!result)throw new Error('El nombre de cliente no genera una carpeta válida.');
 return result.slice(0,60);
}
function parseCode(code){
 const input=String(code||'').trim();
 if(Buffer.byteLength(input,'utf8')>MAX_CODE_BYTES)throw new Error('El código supera el tamaño permitido.');
 if(!input.startsWith('NEXUS-'))throw new Error('El código debe iniciar con NEXUS-.');
 const encoded=input.slice(6);
 if(!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw new Error('El segmento Base64 no es válido.');
 const decoded=Buffer.from(encoded,'base64');
 if(!decoded.length||decoded.toString('base64').replace(/=+$/,'')!==encoded.replace(/=+$/,''))throw new Error('El código Base64 está incompleto o corrupto.');
 let config;try{config=JSON.parse(decoded.toString('utf8'))}catch{throw new Error('El contenido del código no es JSON válido.')}
 if(!config||typeof config!=='object'||Array.isArray(config))throw new Error('La configuración debe ser un objeto JSON.');
 const result={
  n:cleanText(config.n,'Nombre',80,true),
  s:cleanText(config.s||'Presentación profesional','Descripción',180),
  c:cleanText(config.c||'#0F766E','Color',7),
  w:cleanText(config.w||'','WhatsApp',24).replace(/\D/g,''),
  cal:cleanHttpsUrl(config.cal||'','Calendly'),
  t:cleanText(config.t,'Plantilla',80,true)
 };
 if(!/^#[0-9a-f]{6}$/i.test(result.c))throw new Error('El color debe tener formato hexadecimal #RRGGBB.');
 if(result.w&&(result.w.length<7||result.w.length>15))throw new Error('WhatsApp debe contener de 7 a 15 dígitos e incluir el código de país.');
 if(!ALLOWED_TEMPLATES.has(result.t))throw new Error('La plantilla solicitada no está autorizada.');
 return result;
}
function deepMerge(base,override){
 const result={...base};
 for(const [key,value] of Object.entries(override||{})){
  if(value&&typeof value==='object'&&!Array.isArray(value))result[key]=deepMerge(base&&base[key]&&typeof base[key]==='object'?base[key]:{},value);
  else result[key]=value;
 }
 return result;
}
function walkFiles(folder,prefix=''){
 const output=[];
 for(const entry of fs.readdirSync(folder,{withFileTypes:true})){
  if(['admin','.git','node_modules'].includes(entry.name)||entry.name.startsWith('.'))continue;
  const absolute=path.join(folder,entry.name),relative=prefix?prefix+'/'+entry.name:entry.name;
  if(entry.isSymbolicLink())continue;
  if(entry.isDirectory())output.push(...walkFiles(absolute,relative));
  else if(entry.isFile())output.push({path:relative.replace(/\\/g,'/'),size:fs.statSync(absolute).size});
 }
 return output;
}
function setConfigAssignment(html,key,value){
 const expression=new RegExp('window\\.NEXUS_FORM_CONFIG\\.'+key+'\\s*=\\s*[^;\\r\\n]*;','g');
 const replacement='window.NEXUS_FORM_CONFIG.'+key+' = '+JSON.stringify(value)+';';
 return expression.test(html)?html.replace(expression,replacement):html;
}
function patchHtml(file,config){
 let html=fs.readFileSync(file,'utf8');
 html=html.replace(/<script\s+src=["']\.\.\/nexus-cms\.js["']\s*><\/script>/gi,'<script src="./nexus-cms.js"></script>');
 html=html.replace(/<script\s+src=["']\.\.\/formulario\.js["']\s*><\/script>/gi,'<script src="./formulario.js"></script>');
 if(!/src=["']\.\/nexus-cms\.js["']/i.test(html))html=html.replace(/<\/body>/i,'<script src="./nexus-cms.js"></script>\n</body>');
 if(!/src=["']\.\/formulario\.js["']/i.test(html))html=html.replace(/<\/body>/i,'<script src="./formulario.js"></script>\n</body>');
 if(html.includes('window.NEXUS_FORM_CONFIG')){html=setConfigAssignment(html,'whatsapp',config.w);html=setConfigAssignment(html,'calendly',config.cal)}
 if(!/serviceWorker\.register\(/.test(html))html=html.replace(/<\/body>/i,'<script>if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js").catch(function(error){console.warn("Nexo offline:",error)})})}</script>\n</body>');
 fs.writeFileSync(file,html,'utf8');
}
function buildOfflineManifest(siteFolder){
 const files=walkFiles(siteFolder).filter(item=>/\.(html|css|js|json|webmanifest|png|jpe?g|webp|svg|ico|woff2?|ttf|otf|pdf)$/i.test(item.path));
 const selected=[],skipped=[];let total=0;
 for(const file of files){if(file.size>MAX_ASSET_BYTES||total+file.size>MAX_PRECACHE_BYTES){skipped.push(file.path);continue}selected.push('./'+file.path);total+=file.size}
 const required=CORE_ASSETS.filter(asset=>fs.existsSync(path.join(siteFolder,asset.replace(/^\.\//,''))));
 const missing=CORE_ASSETS.filter(asset=>!required.includes(asset));
 if(missing.length)throw new Error('Faltan recursos obligatorios para offline: '+missing.join(', '));
 const manifest={version:'offline-v3',generatedAt:new Date().toISOString(),estimatedBytes:total,assets:[...new Set(['./','./offline-assets.json',...required,...selected])],required,skipped};
 fs.writeFileSync(path.join(siteFolder,'offline-assets.json'),JSON.stringify(manifest,null,2),'utf8');
 return manifest;
}
function serviceWorkerSource(slug,version){
 const prefix='nexo-client-'+slug.toLowerCase()+'-';
 const lines=[
 'const PREFIX='+JSON.stringify(prefix)+';',
 'const VERSION='+JSON.stringify(version)+';',
 'const CACHE=PREFIX+VERSION;',
 'const SCOPE=self.registration.scope;',
 'async function loadManifest(){const response=await fetch(new URL("./offline-assets.json",SCOPE),{cache:"no-store"});if(!response.ok)throw new Error("No se pudo leer offline-assets.json");return response.json()}',
 'self.addEventListener("install",event=>event.waitUntil((async()=>{',
 ' const manifest=await loadManifest();',
 ' const cache=await caches.open(CACHE);',
 ' await cache.addAll([...manifest.required,"./offline-assets.json"]);',
 ' const optional=manifest.assets.filter(asset=>!manifest.required.includes(asset)&&asset!=="./offline-assets.json");',
 ' await Promise.allSettled(optional.map(asset=>cache.add(asset)));',
 ' await self.skipWaiting();',
 '})()));',
 'self.addEventListener("activate",event=>event.waitUntil((async()=>{',
 ' const keys=await caches.keys();',
 ' await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));',
 ' await self.clients.claim();',
 '})()));',
 'self.addEventListener("fetch",event=>{',
 ' const request=event.request;if(request.method!=="GET")return;',
 ' const url=new URL(request.url),scopeUrl=new URL(SCOPE);',
 ' if(url.origin!==scopeUrl.origin||!url.pathname.startsWith(scopeUrl.pathname))return;',
 ' if(request.mode==="navigate"){event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const fresh=await fetch(request);if(fresh.ok)await cache.put(request,fresh.clone());return fresh}catch(error){return await cache.match(request)||await cache.match(new URL("./index.html",SCOPE))||Response.error()}})());return}',
 ' event.respondWith((async()=>{const cache=await caches.open(CACHE),cached=await cache.match(request);if(cached)return cached;try{const fresh=await fetch(request);if(fresh.ok&&fresh.type==="basic")await cache.put(request,fresh.clone());return fresh}catch(error){return cached||Response.error()}})());',
 '});'
 ];
 return lines.join('\n')+'\n';
}
function createClient(code,options={}){
 const config=parseCode(code),sourceFolder=safeResolveWithin(ROOT,config.t);
 if(!fs.existsSync(sourceFolder)||!fs.statSync(sourceFolder).isDirectory())throw new Error('No existe la plantilla autorizada.');
 const destination=safeResolveWithin(ROOT,'CLIENTE_'+slugify(config.n));
 if(fs.existsSync(destination))throw new Error('Ya existe una carpeta para este cliente. Se canceló sin sobrescribir datos.');
 const stagingRoot=fs.mkdtempSync(path.join(ROOT,'.nexo-stage-')),stagingSite=path.join(stagingRoot,'site');
 try{
  fs.cpSync(sourceFolder,stagingSite,{recursive:true,errorOnExist:true,force:false,filter:source=>{const name=path.basename(source);return !['admin','.git','node_modules'].includes(name)&&!name.startsWith('.')}});
  for(const filename of ['nexus-cms.js','formulario.js']){
   const shared=safeResolveWithin(ROOT,filename);if(!fs.existsSync(shared))throw new Error('No se encuentra el motor compartido '+filename+'.');
   fs.copyFileSync(shared,path.join(stagingSite,filename));
  }
  const index=path.join(stagingSite,'index.html');if(!fs.existsSync(index))throw new Error('La plantilla no contiene index.html.');
  const contentFile=path.join(stagingSite,'data','content.json');fs.mkdirSync(path.dirname(contentFile),{recursive:true});
  let existing={};if(fs.existsSync(contentFile)){try{existing=JSON.parse(fs.readFileSync(contentFile,'utf8'))}catch{throw new Error('data/content.json de la plantilla no contiene JSON válido.')}}
  const content=deepMerge(existing,{schemaVersion:2,tema:{color_primario:config.c,color_card:config.c,color_web:config.c},textos:{card_name:config.n,card_slogan:config.s,empresa_nombre:config.n},redes:{whatsapp:config.w}});
  fs.writeFileSync(contentFile,JSON.stringify(content,null,2),'utf8');
  patchHtml(index,config);
  const manifestFile=path.join(stagingSite,'manifest.json');
  if(fs.existsSync(manifestFile)){let manifest;try{manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'))}catch{throw new Error('manifest.json de la plantilla no es válido.')}manifest.name=config.n;manifest.short_name=config.n.slice(0,24);manifest.description=config.s;manifest.start_url='./index.html';manifest.scope='./';fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2),'utf8')}
  const offline=buildOfflineManifest(stagingSite),version=crypto.createHash('sha256').update(JSON.stringify(offline)).digest('hex').slice(0,10);
  fs.writeFileSync(path.join(stagingSite,'sw.js'),serviceWorkerSource(slugify(config.n),version),'utf8');
  fs.writeFileSync(path.join(stagingSite,'ENTREGA.txt'),'NexoDigital — entrega del cliente\n\n1. Publicar esta carpeta en un hosting HTTPS.\n2. Abrir la web una vez online para almacenar recursos locales.\n3. Compartir el QR web y el QR de contacto vCard.\n4. Guardar también el HTML autónomo para consulta offline desde archivos.\n5. WhatsApp, mapas, redes y enlaces externos requieren internet.\n6. offline-assets.json y sw.js precargan recursos locales dentro del límite indicado.\n','utf8');
  fs.renameSync(stagingSite,destination);
  if(options.onCreated)options.onCreated(destination,offline);
  return {destination,config,offline};
 }finally{fs.rmSync(stagingRoot,{recursive:true,force:true})}
}
function main(){
 const rl=readline.createInterface({input:process.stdin,output:process.stdout});console.log('NEXODIGITAL — GENERADOR DE CLIENTES');
 rl.question('Código NEXUS-: ',input=>{rl.close();try{const result=createClient(input);console.log('Sitio creado: '+path.relative(ROOT,result.destination));console.log('Recursos precargados: '+result.offline.assets.length+' · Bytes aproximados: '+result.offline.estimatedBytes);if(result.offline.skipped.length)console.warn('Recursos no precargados por límite de tamaño: '+result.offline.skipped.join(', '));console.log('Revisa contenido, QR y enlaces antes de publicar.')}catch(error){console.error('ERROR: '+error.message);process.exitCode=1}});
}
if(require.main===module)main();
module.exports={ALLOWED_TEMPLATES,parseCode,safeResolveWithin,slugify,deepMerge,buildOfflineManifest,serviceWorkerSource,createClient};
