import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,"../..");
const excluded=new Set(["ModelosTarjetas","NexoDigitalStudio","api","data","img","docs","tests","dist","netlify","scripts","supabase"]);
const dirs=fs.readdirSync(root,{withFileTypes:true}).filter(x=>x.isDirectory()&&!excluded.has(x.name)&&!x.name.startsWith("."));
const results=[];
for(const dir of dirs){
 const folder=path.join(root,dir.name),required=["index.html","style.css","script.js","sw.js","manifest.json","data/content.json"];
 const missing=required.filter(file=>!fs.existsSync(path.join(folder,file)));
 let manifestError="",contentError="";
 try{
  const raw=fs.readFileSync(path.join(folder,"manifest.json"),"utf8").replace(/^\uFEFF/,"");
  JSON.parse(raw);
 }catch(error){manifestError=error.message}
 try{
  const raw=fs.readFileSync(path.join(folder,"data/content.json"),"utf8").replace(/^\uFEFF/,"");
  const data=JSON.parse(raw);if(!data||typeof data!=="object")throw new Error("content.json no es un objeto");
 }catch(error){contentError=error.message}
 results.push({name:dir.name,missing,manifestError,contentError});
}
const failing=results.filter(x=>x.missing.length||x.manifestError||x.contentError);
console.log(JSON.stringify({templates:results.length,passing:results.length-failing.length,failing},null,2));
if(results.length!==40){console.error("La auditoría esperaba 40 carpetas de plantillas y encontró "+results.length);process.exitCode=1}
if(failing.length)process.exitCode=1;
