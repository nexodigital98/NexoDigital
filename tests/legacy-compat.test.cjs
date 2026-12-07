'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const cms=fs.readFileSync(path.join(__dirname,'..','nexus-cms.js'),'utf8');
const form=fs.readFileSync(path.join(__dirname,'..','formulario.js'),'utf8');
test('CMS conserva compatibilidad con las plantillas heredadas',()=>{
 assert.doesNotThrow(()=>new vm.Script(cms));
 for(const name of ['applyTema','applyTextos','applyImagenes','applyRedes','applySections'])assert.ok(cms.includes('function '+name+'('),name+' debe existir');
 for(const field of ['card_initials','hero_title_highlight','hero_title_end','stat1_num','stat2_num','data-cms-href','data-cms-iframe'])assert.ok(cms.includes(field),field+' debe seguir soportado');
 assert.ok(cms.includes('event.source!==window.parent'));
 assert.ok(cms.includes('event.origin!==location.origin'));
});
test('formulario conserva radio, select, precarga, webhook, WhatsApp y Calendly',()=>{
 assert.doesNotThrow(()=>new vm.Script(form));
 for(const token of ['data-nexus-form="open"','data-qid','data-val','nf-radio-btn','cfg.webhook','cfg.whatsapp','cfg.calendly','nf-q-'])assert.ok(form.includes(token),token+' debe seguir soportado');
});
test('los datos del formulario se escapan y el webhook no envía credenciales',()=>{
 assert.ok(form.includes('const escape=value=>'));
 assert.ok(form.includes("credentials:'omit'"));
 assert.ok(form.includes('safeHttps(raw.webhook)'));
});
