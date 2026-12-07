import {TEMPLATES,BLOCK_TYPES,createProfile,defaultBlock,normalizeProfile,validateProfile,createId,MAX_GALLERY,MAX_IMAGE_BYTES,MAX_PROFILE_BYTES,cleanText,toVCard,profileForExport} from "./core.mjs";
import {renderCard,renderMiniPage,renderPrintable} from "./render.mjs";
import {saveProfile,getProfile,listProfiles,deleteProfile} from "./store.mjs";
import {buildOfflineHtml,buildProjectJson,buildVCardFile} from "./exporter.mjs";
import {createHistory} from "./history.mjs";
import {loadLegacyPreset,applyLegacyPreset} from "./legacy-adapter.mjs";
import {saveCloudProject,loadCloudProject,rememberCloudProject} from "./cloud-client.mjs";
const $=id=>document.getElementById(id);
let profile=createProfile("general"),saveTimer=null,historyTimer=null,qrCodes={web:"",contact:""},dirty=false;
const history=createHistory(profile,60);
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
function option(value,label){const el=node("option","",label);el.value=value;return el}
function download(filename,blob){const url=URL.createObjectURL(blob),a=node("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function imageDataUrl(file){return new Promise((resolve,reject)=>{if(!file||!/^image\/(png|jpeg|webp)$/i.test(file.type))return reject(new Error("Selecciona una imagen PNG, JPG o WebP."));if(file.size>MAX_IMAGE_BYTES)return reject(new Error("La imagen supera 4 MB. Reduce su tamaño antes de subirla."));const url=URL.createObjectURL(file),image=new Image();image.onload=()=>{const ratio=Math.min(1,1600/Math.max(image.width,image.height)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);resolve(canvas.toDataURL("image/webp",0.8))};image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("No se pudo leer la imagen."))};image.src=url})}
function field(labelText,control){const wrap=node("label","field");wrap.append(node("span","field-label",labelText),control);return wrap}
function textInput(value,placeholder="",max=240){const input=node("input","field-control");input.value=value||"";input.placeholder=placeholder;input.maxLength=max;return input}
function textArea(value,placeholder="",rows=3,max=1600){const input=node("textarea","field-control");input.value=value||"";input.placeholder=placeholder;input.rows=rows;input.maxLength=max;return input}
function setStatus(text,state="saved"){$("saveStatus").textContent=text;$("saveStatus").dataset.state=state}
function showMessage(message,type="info"){const box=$("message");box.textContent=message;box.dataset.type=type;box.hidden=false;clearTimeout(showMessage.timer);showMessage.timer=setTimeout(()=>box.hidden=true,6000)}
function updateHistoryButtons(){$("undo").disabled=!history.canUndo();$("redo").disabled=!history.canRedo()}
function recordHistory(){clearTimeout(historyTimer);historyTimer=setTimeout(()=>{history.push(profile);updateHistoryButtons()},350)}
function markDirty(){dirty=true;setStatus("Cambios sin guardar","dirty");recordHistory();clearTimeout(saveTimer);saveTimer=setTimeout(saveCurrent,500)}
async function restoreHistory(direction){
 clearTimeout(historyTimer);
 const restored=direction==="undo"?history.undo():history.redo();
 if(!restored)return;
 profile=normalizeProfile(restored);dirty=true;populateFields();renderPreview();updateHistoryButtons();
 setStatus(direction==="undo"?"Cambio deshecho":"Cambio rehecho","dirty");
 await saveCurrent();
}
async function saveCurrent(){profile.updatedAt=new Date().toISOString();try{await saveProfile(profile);dirty=false;setStatus("Guardado en este dispositivo","saved");await refreshProfileList()}catch(error){setStatus("No se pudo guardar localmente","error");showMessage(error.message,"error")}}
async function refreshProfileList(){const profiles=await listProfiles(),select=$("profileSelect"),current=profile.id;select.replaceChildren(option("","Selecciona una tarjeta"));profiles.forEach(p=>select.append(option(p.id,[p.name||"Sin nombre",p.role||"Sin actividad"].join(" · "))));select.value=current}
function populateFields(){["name","role","tagline","publicUrl","phone","whatsapp","email","facebook","instagram","tiktok","linkedin","address","about"].forEach(key=>$(key).value=profile[key]||"");$("color").value=profile.color;$("template").value=profile.templateId;$("design").value=profile.design;$("logoName").textContent=profile.logo?"Logotipo cargado":"Sin logotipo";$("coverName").textContent=profile.cover?"Portada cargada":"Sin portada";$("galleryCount").textContent=profile.gallery.length+" / "+MAX_GALLERY+" fotografías";const legacy=$("legacyPreview");legacy.hidden=profile.templateId==="general";legacy.href="../"+encodeURIComponent(profile.templateId)+"/index.html"}
function renderPreview(){renderCard($("cardPreview"),profile);renderMiniPage($("pagePreview"),profile);updateQr();renderPrintable($("printPreview"),profile,qrCodes);updateValidation();renderBlocks();renderGalleryList()}
function renderAll(){populateFields();renderPreview()}
function generateQr(target,value){const wrap=$(target);wrap.replaceChildren();if(!value){wrap.append(node("p","qr-placeholder","Añade la información necesaria para generar este QR."));return ""}try{new QRCode(wrap,{text:value,width:240,height:240,correctLevel:QRCode.CorrectLevel.M});const canvas=wrap.querySelector("canvas");if(canvas)return canvas.toDataURL("image/png");const image=wrap.querySelector("img");return image?image.src:""}catch(error){wrap.append(node("p","qr-placeholder","No se pudo generar el código. Reduce los datos."));return ""}}
function buildVCardForQr(){const card=toVCard(profile);return new TextEncoder().encode(card).length<=700?card:""}
function updateQr(){const web=profile.publicUrl&&/^https:\/\//i.test(profile.publicUrl)?profile.publicUrl:"";qrCodes.web=generateQr("webQr",web);const contact=$("includeQrContact").checked?buildVCardForQr():"";qrCodes.contact=contact?generateQr("contactQr",contact):"";$("downloadWebQr").disabled=!qrCodes.web;$("downloadContactQr").disabled=!qrCodes.contact;$("qrWebNote").textContent=web?"Este QR abre la URL publicada; la primera visita necesita conexión.":"Añade una URL pública HTTPS.";$("qrContactNote").textContent=qrCodes.contact?"Guarda los datos de contacto; no incluye fotografías ni la miniweb.":"El vCard es largo o no hay datos suficientes. Descarga el archivo .vcf."}
function updateValidation(){const result=validateProfile(profile),remote=[profile.logo,profile.cover,...profile.gallery.map(x=>x.src)].some(x=>x&&!/^data:image\/(png|jpeg|webp);base64,/i.test(x));const errors=result.errors.length?"Errores: "+result.errors.join(" "):"Datos principales correctos.";const warnings=result.warnings.join(" ") +(remote?" Hay imágenes externas; no se incorporarán a la copia HTML offline.":"");$("validation").textContent=errors+(warnings?" Recomendaciones: "+warnings:"");$("validation").dataset.type=result.valid?"ok":"error";$("exportOffline").disabled=!result.valid;$("exportProject").disabled=!result.valid}
function renderGalleryList(){const list=$("galleryList");list.replaceChildren();profile.gallery.forEach((item,index)=>{const row=node("div","gallery-row"),image=node("img","gallery-thumb");image.src=item.src;image.alt=item.name||"Fotografía";const remove=node("button","tiny-button danger","Quitar");remove.type="button";remove.addEventListener("click",()=>{profile.gallery.splice(index,1);markDirty();renderPreview()});row.append(image,node("span","gallery-item-name",item.name||"Imagen"),remove);list.append(row)})}
function renderBlocks(){
 const list=$("blockList");list.replaceChildren();
 profile.sections.forEach((block,index)=>{
  const item=node("article","block-item");item.draggable=true;
  const head=node("div","block-head"),name=node("div","block-name"),type=BLOCK_TYPES.find(x=>x.type===block.type);
  name.append(node("strong","",type?type.label:block.type),node("small","",block.title||"Sin título"));
  const controls=node("div","block-controls"),visibility=node("button","tiny-button",block.visible?"Visible":"Oculto");visibility.type="button";visibility.setAttribute("aria-pressed",String(block.visible));visibility.addEventListener("click",()=>{block.visible=!block.visible;markDirty();renderPreview()});
  const up=node("button","tiny-button","↑");up.type="button";up.title="Subir bloque";up.disabled=index===0;up.addEventListener("click",()=>moveBlock(index,index-1));
  const down=node("button","tiny-button","↓");down.type="button";down.title="Bajar bloque";down.disabled=index===profile.sections.length-1;down.addEventListener("click",()=>moveBlock(index,index+1));
  controls.append(visibility,up,down);head.append(name,controls);item.append(head);
  const editor=node("div","block-edit"),titleInput=textInput(block.title,"Título de la sección",100);
  titleInput.addEventListener("input",()=>{block.title=titleInput.value;name.querySelector("small").textContent=block.title;markDirty();renderMiniPage($("pagePreview"),profile)});
  editor.append(field("Título",titleInput));
  const body=textArea(block.text,"Descripción o texto de la sección",2,1600);body.addEventListener("input",()=>{block.text=body.value;markDirty();renderMiniPage($("pagePreview"),profile)});editor.append(field("Texto",body));
  if(["services","catalog","testimonials","hours","faq"].includes(block.type)){const items=textArea(block.items.join("\n"),"Un elemento por línea",4,3000);items.addEventListener("input",()=>{block.items=items.value.split(/\r?\n/).map(x=>cleanText(x,260)).filter(Boolean).slice(0,30);markDirty();renderMiniPage($("pagePreview"),profile)});editor.append(field("Elementos (uno por línea)",items))}
  const foot=node("div","block-footer"),duplicate=node("button","tiny-button","Duplicar"),remove=node("button","tiny-button danger","Eliminar");duplicate.type=remove.type="button";
  duplicate.addEventListener("click",()=>{if(profile.sections.length>=24)return showMessage("Máximo 24 bloques.","error");const copy=JSON.parse(JSON.stringify(block));copy.id=createId();profile.sections.splice(index+1,0,copy);markDirty();renderPreview()});
  remove.addEventListener("click",()=>{if(!confirm("¿Eliminar esta sección?"))return;profile.sections.splice(index,1);markDirty();renderPreview()});
  foot.append(duplicate,remove);editor.append(foot);item.append(editor);
  item.addEventListener("dragstart",event=>{event.dataTransfer.setData("text/plain",String(index));event.dataTransfer.effectAllowed="move"});
  item.addEventListener("dragover",event=>{event.preventDefault();item.classList.add("drop-target")});
  item.addEventListener("dragleave",()=>item.classList.remove("drop-target"));
  item.addEventListener("drop",event=>{event.preventDefault();item.classList.remove("drop-target");moveBlock(Number(event.dataTransfer.getData("text/plain")),index)});
  list.append(item);
 });
}
function moveBlock(from,to){if(from<0||to<0||from>=profile.sections.length||to>=profile.sections.length||from===to)return;const [block]=profile.sections.splice(from,1);profile.sections.splice(to,0,block);markDirty();renderPreview()}
function addBlock(type){if(profile.sections.length>=24)return showMessage("Máximo 24 bloques.","error");profile.sections.push(defaultBlock(type));markDirty();renderPreview()}
async function handleImage(fieldName,event){const file=event.target.files[0];if(!file)return;try{profile[fieldName]=await imageDataUrl(file);$(fieldName==="logo"?"logoName":"coverName").textContent=file.name;markDirty();renderPreview()}catch(error){showMessage(error.message,"error")}event.target.value=""}
async function importProject(file){if(file.size>MAX_PROFILE_BYTES)throw new Error("El proyecto supera 20 MB.");const imported=normalizeProfile(JSON.parse(await file.text()));imported.id=createId("client");profile=imported;history.reset(profile);dirty=true;populateFields();renderPreview();updateHistoryButtons();await saveCurrent();showMessage("Proyecto importado y guardado en este dispositivo.","success")}
function wireFields(){["name","role","tagline","publicUrl","phone","whatsapp","email","facebook","instagram","tiktok","linkedin","address","about","color"].forEach(key=>$(key).addEventListener("input",()=>{profile[key]=$(key).value.trim();markDirty();renderPreview()}));$("design").addEventListener("change",()=>{profile.design=$("design").value;markDirty();renderPreview()});
 $("template").addEventListener("change",()=>{const template=TEMPLATES.find(x=>x.id===$("template").value);if(!template)return;profile.templateId=template.id;profile.role=template.role;profile.color=template.color;$("role").value=template.role;$("color").value=template.color;markDirty();renderPreview()});$("logoFile").addEventListener("change",e=>handleImage("logo",e));$("coverFile").addEventListener("change",e=>handleImage("cover",e));$("galleryFiles").addEventListener("change",async event=>{const files=[...event.target.files].slice(0,MAX_GALLERY-profile.gallery.length);try{for(const file of files)profile.gallery.push({id:createId("img"),name:file.name.replace(/\.[^.]+$/,"").slice(0,80),src:await imageDataUrl(file)});markDirty();renderPreview()}catch(error){showMessage(error.message,"error")}event.target.value=""})}
async function importLegacy(){
 if(profile.templateId==="general")return showMessage("Selecciona una de las 40 plantillas existentes.","error");
 try{const payload=await loadLegacyPreset(profile.templateId);profile=applyLegacyPreset(profile,payload);history.reset(profile);dirty=true;populateFields();renderPreview();updateHistoryButtons();await saveCurrent();showMessage("Contenido de la plantilla "+profile.templateId+" importado. Revisa datos y enlaces antes de publicar.","success")}
 catch(error){showMessage("No se pudo importar la plantilla: "+error.message,"error")}
}
async function newProfile(){if(dirty)await saveCurrent();profile=createProfile($("template").value||"general");history.reset(profile);dirty=true;populateFields();renderPreview();updateHistoryButtons();await saveCurrent()}
async function cloneProfile(){const clone=normalizeProfile(profile);clone.id=createId("client");clone.name=(clone.name||"Tarjeta")+" (copia)";clone.createdAt=new Date().toISOString();profile=clone;history.reset(profile);dirty=true;populateFields();renderPreview();updateHistoryButtons();await saveCurrent()}
async function removeProfile(){if(!confirm("¿Eliminar esta tarjeta guardada en este dispositivo?"))return;await deleteProfile(profile.id);profile=createProfile("general");history.reset(profile);dirty=true;populateFields();renderPreview();updateHistoryButtons();await saveCurrent()}
async function selectProfile(){if(dirty)await saveCurrent();const next=await getProfile($("profileSelect").value);if(next){profile=normalizeProfile(next);history.reset(profile);dirty=false;populateFields();renderPreview();updateHistoryButtons();setStatus("Proyecto cargado")}}
function downloadQr(key){const data=qrCodes[key];if(!data)return;fetch(data).then(r=>r.blob()).then(blob=>download("qr-"+key+"-"+profile.name+".png",blob)).catch(error=>showMessage(error.message,"error"))}
function print(mode){document.body.dataset.printMode=mode;window.print()}
function switchPreview(which){$("cardPreview").hidden=which!=="card";$("pagePreview").hidden=which!=="page";$("viewCard").classList.toggle("active",which==="card");$("viewPage").classList.toggle("active",which==="page")}
function setDevice(which){$("previewFrame").dataset.device=which;$("deviceMobile").classList.toggle("active",which==="mobile");$("deviceDesktop").classList.toggle("active",which==="desktop")}
async function init(){
 const groups=[...new Set(TEMPLATES.map(x=>x.group))];
 $("template").replaceChildren(...groups.map(group=>{const optgroup=document.createElement("optgroup");optgroup.label=group;TEMPLATES.filter(t=>t.group===group).forEach(t=>optgroup.append(option(t.id,t.label)));return optgroup}));
 BLOCK_TYPES.forEach(block=>$("blockType").append(option(block.type,block.label)));
 wireFields();
 $("newProfile").addEventListener("click",newProfile);$("cloneProfile").addEventListener("click",cloneProfile);$("cloudSave").addEventListener("click",async()=>{const button=$("cloudSave");button.disabled=true;setStatus("Sincronizando…","dirty");try{const item=await saveCloudProject(profile);setStatus("Sincronizado en la nube","saved");showMessage("Proyecto sincronizado. Ya aparece en el Panel SaaS con ID "+item.id,"success")}catch(error){setStatus("No se pudo sincronizar","error");showMessage(error.message+" Abre el Panel SaaS para configurar o iniciar sesión.","error")}finally{button.disabled=false}});$("deleteProfile").addEventListener("click",removeProfile);$("profileSelect").addEventListener("change",selectProfile);
 $("undo").addEventListener("click",()=>restoreHistory("undo"));$("redo").addEventListener("click",()=>restoreHistory("redo"));
 $("addBlock").addEventListener("click",()=>addBlock($("blockType").value));$("importLegacy").addEventListener("click",importLegacy);$("saveNow").addEventListener("click",saveCurrent);$("includeQrContact").addEventListener("change",()=>{updateQr();renderPrintable($("printPreview"),profile,qrCodes)});
 $("downloadVcard").addEventListener("click",()=>download("contacto-"+profile.name+".vcf",buildVCardFile(profile)));
 $("exportOffline").addEventListener("click",()=>{const result=validateProfile(profile);if(!result.valid)return showMessage(result.errors.join(" "),"error");const output=buildOfflineHtml(profile,qrCodes);download(output.filename,new Blob([output.html],{type:"text/html;charset=utf-8"}))});
 $("exportProject").addEventListener("click",()=>download("nexodigital-"+profile.name+".json",new Blob([buildProjectJson(profileForExport(profile))],{type:"application/json;charset=utf-8"})));
 $("importProject").addEventListener("change",async event=>{const file=event.target.files[0];if(file){try{await importProject(file)}catch(error){showMessage("No se pudo importar: "+error.message,"error")}event.target.value=""}});
 $("downloadWebQr").addEventListener("click",()=>downloadQr("web"));$("downloadContactQr").addEventListener("click",()=>downloadQr("contact"));$("printCard").addEventListener("click",()=>print("card"));$("printSheet").addEventListener("click",()=>print("sheet"));
 $("viewCard").addEventListener("click",()=>switchPreview("card"));$("viewPage").addEventListener("click",()=>switchPreview("page"));$("deviceMobile").addEventListener("click",()=>setDevice("mobile"));$("deviceDesktop").addEventListener("click",()=>setDevice("desktop"));
 const profiles=await listProfiles();if(profiles.length)profile=normalizeProfile(profiles[0]);else profile=createProfile("general");
 const cloudId=new URLSearchParams(location.search).get("cloudProject");if(cloudId){try{const remote=await loadCloudProject(cloudId);if(remote?.data){profile=normalizeProfile(remote.data);rememberCloudProject(profile.id,remote.id,remote.workspace_id);await saveProfile(profile);showMessage("Proyecto de la nube cargado y guardado en este dispositivo.","success");history.replaceState({}, "", location.pathname)}}catch(error){showMessage("No se pudo cargar el proyecto de la nube: "+error.message,"error")}}
 history.reset(profile);populateFields();await refreshProfileList();renderPreview();updateHistoryButtons();setStatus("Listo para editar");
}
window.addEventListener("afterprint",()=>delete document.body.dataset.printMode);
document.addEventListener("keydown",event=>{
 if(!(event.ctrlKey||event.metaKey)||event.altKey)return;
 const target=event.target;
 if(target&&(/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)||target.isContentEditable))return;
 const key=event.key.toLowerCase();
 if(key==="z"&&!event.shiftKey){event.preventDefault();restoreHistory("undo")}
 else if(key==="y"||(key==="z"&&event.shiftKey)){event.preventDefault();restoreHistory("redo")}
});
init().catch(error=>showMessage(error.message,"error"));
