'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {parseCode,safeResolveWithin,slugify,deepMerge,serviceWorkerSource}=require('../NexusBuilder.js');
function code(value){return 'NEXUS-'+Buffer.from(JSON.stringify(value)).toString('base64')}
const base={n:'Cliente Demo',s:'Presentación profesional',c:'#0F766E',w:'593999000000',cal:'https://calendly.com/demo',t:'Abogado'};
test('parsea un código de plantilla permitido',()=>{const value=parseCode(code(base));assert.equal(value.n,'Cliente Demo');assert.equal(value.t,'Abogado');assert.equal(value.cal,'https://calendly.com/demo')});
test('rechaza Base64 inválido y datos corruptos',()=>{assert.throws(()=>parseCode('NEXUS-@@@'));assert.throws(()=>parseCode('NEXUS-'+Buffer.from('{').toString('base64')))});
test('rechaza plantillas fuera de allowlist',()=>assert.throws(()=>parseCode(code({...base,t:'../../etc'}))));
test('rechaza URLs no HTTPS',()=>assert.throws(()=>parseCode(code({...base,cal:'javascript:alert(1)'}))));
test('rechaza colores y WhatsApp inválidos',()=>{assert.throws(()=>parseCode(code({...base,c:'red'})));assert.throws(()=>parseCode(code({...base,w:'123'})))});
test('evita rutas fuera del directorio base',()=>{assert.throws(()=>safeResolveWithin('/tmp/nexo','../secret'));assert.equal(safeResolveWithin('/tmp/nexo','Abogado'),'/tmp/nexo/Abogado')});
test('crea slugs y fusiona datos sin perder subcampos',()=>{assert.equal(slugify('José & María'),'JOSE_MARIA');assert.deepEqual(deepMerge({tema:{a:1,b:2}},{tema:{b:3}}),{tema:{a:1,b:3}})});
test('separa la caché del Service Worker por cliente',()=>{const sw=serviceWorkerSource('cliente-a','v1');assert.match(sw,/nexo-client-cliente-a-/);assert.ok(sw.includes('cache.match(request)'));assert.match(sw,/PREFIX/)});

test('genera un cliente autónomo con recursos offline y sin sobrescribir',()=>{
 const fs=require('node:fs');
 const path=require('node:path');
 const {createClient}=require('../NexusBuilder.js');
 const config={n:'Nexo CI Test '+process.pid,s:'Tarjeta de prueba',c:'#0F766E',w:'593999000000',cal:'',t:'AgenciaMarketing'};
 const expected=path.join(__dirname,'..','CLIENTE_NEXO_CI_TEST_'+process.pid);
 fs.rmSync(expected,{recursive:true,force:true});
 try{
  const result=createClient(code(config));
  assert.equal(result.destination,expected);
  const siteFiles=['index.html','style.css','script.js','nexus-cms.js','formulario.js','sw.js','manifest.json','offline-assets.json','ENTREGA.txt'];
  for(const file of siteFiles)assert.ok(fs.existsSync(path.join(result.destination,file)),file+' debe existir');
  const html=fs.readFileSync(path.join(result.destination,'index.html'),'utf8');
  assert.ok(html.includes('src="./nexus-cms.js"'));
  assert.ok(!html.includes('src="../nexus-cms.js"'));
  const offline=JSON.parse(fs.readFileSync(path.join(result.destination,'offline-assets.json'),'utf8'));
  for(const asset of ['./index.html','./style.css','./script.js','./nexus-cms.js','./formulario.js','./data/content.json','./manifest.json','./sw.js'])assert.ok(offline.assets.includes(asset),asset+' debe estar en la lista offline');
  assert.ok(result.offline.estimatedBytes>0);
  assert.throws(()=>createClient(code(config)),/Ya existe una carpeta/);
 }finally{
  fs.rmSync(expected,{recursive:true,force:true});
 }
});
