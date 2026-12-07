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
