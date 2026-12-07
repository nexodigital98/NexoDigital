import test from "node:test";
import assert from "node:assert/strict";
import {buildOfflineHtml,escapeHtml} from "../exporter.mjs";
import {createProfile,defaultBlock} from "../core.mjs";
test("escapa HTML",()=>assert.equal(escapeHtml("<script a=\"b\">&'"),"&lt;script a=&quot;b&quot;&gt;&amp;&#39;"));
test("exporta contenido, imágenes, QR y estilos imprimibles",()=>{const p=createProfile();p.name="Negocio de prueba";p.logo="data:image/webp;base64,UklGRg==";p.gallery=[{id:"img1",name:"Local",src:"data:image/webp;base64,UklGRg=="}];p.sections.push(defaultBlock("gallery"));const out=buildOfflineHtml(p,{web:"data:image/png;base64,abc",contact:"data:image/png;base64,def"});assert.match(out.html,/Negocio de prueba/);assert.match(out.html,/data:image\/webp;base64/);assert.match(out.html,/data:image\/png;base64/);assert.match(out.html,/90mm/);assert.match(out.html,/Imprimir ficha A4/);assert.match(out.html,/Tarjeta digital/)});
test("no inserta etiquetas ejecutables desde datos",()=>{const p=createProfile();p.name="<img src=x onerror=alert(1)>";const out=buildOfflineHtml(p);assert.doesNotMatch(out.html,/<img src=x onerror/);assert.match(out.html,/&lt;img src=x onerror=alert\(1\)&gt;/)});
test("omite imágenes remotas de la copia offline y avisa",()=>{const p=createProfile();p.cover="https://example.com/cover.jpg";const out=buildOfflineHtml(p);assert.match(out.html,/no se incorporaron/);assert.doesNotMatch(out.html,/background-image:[^}]*example\.com/)});
