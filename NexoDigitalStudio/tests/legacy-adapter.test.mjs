import test from "node:test";
import assert from "node:assert/strict";
import {createProfile} from "../core.mjs";
import {applyLegacyPreset} from "../legacy-adapter.mjs";
test("importa identidad, servicios y redes de una plantilla antigua",()=>{
 const profile=createProfile("Abogado");
 const migrated=applyLegacyPreset(profile,{
  tema:{color_primario:"#123456"},
  textos:{card_name:"Estudio Rivera",card_slogan:"Abogados asociados",hero_title:"Defensa profesional",hero_desc:"Asesoría cercana."},
  redes:{whatsapp:"593999111222"},
  serv1_name:"Derecho civil",serv1_desc:"Asesoría y representación.",
  secciones:["sec-servicios","sec-faq","sec-ubicacion"]
 });
 assert.equal(migrated.name,"Estudio Rivera");
 assert.equal(migrated.role,"Abogados asociados");
 assert.equal(migrated.color,"#123456");
 assert.equal(migrated.whatsapp,"593999111222");
 const services=migrated.sections.find(x=>x.type==="services");
 assert.ok(services.items.some(x=>x.includes("Derecho civil")));
 assert.ok(migrated.sections.some(x=>x.type==="faq"));
 assert.ok(migrated.sections.some(x=>x.type==="location"));
});
test("limpia datos importados sin interpretar HTML",()=>{
 const migrated=applyLegacyPreset(createProfile("general"),{textos:{card_name:"<script>alert(1)</script>",hero_title:"Perfil"}})
 assert.equal(migrated.name,"<script>alert(1)</script>");
 assert.equal(migrated.sections.find(x=>x.type==="hero").title,"Perfil");
});
test("rechaza payloads inválidos",()=>assert.throws(()=>applyLegacyPreset(createProfile(),null)));
