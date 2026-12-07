const DB_NAME="nexodigital-studio",DB_VERSION=1,STORE="profiles",LOCAL_PREFIX="nexodigital:profile:";
function openDb(){
 return new Promise((resolve,reject)=>{
  if(!("indexedDB" in globalThis))return reject(new Error("IndexedDB no está disponible."));
  const request=indexedDB.open(DB_NAME,DB_VERSION);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:"id"})};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error("No se pudo abrir el almacenamiento local."));
 });
}
async function transaction(mode,action){
 const db=await openDb();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let request;
  try{request=action(store)}catch(error){db.close();reject(error);return}
  tx.oncomplete=()=>{db.close();resolve(request?request.result:undefined)};
  tx.onerror=()=>{db.close();reject(tx.error||new Error("Error de almacenamiento."))};
  tx.onabort=()=>{db.close();reject(tx.error||new Error("Operación cancelada."))};
 });
}
function fallbackSave(profile){try{localStorage.setItem(LOCAL_PREFIX+profile.id,JSON.stringify(profile))}catch{throw new Error("No hay espacio local suficiente. Reduce el tamaño de las imágenes.")}}
export async function saveProfile(profile){try{await transaction("readwrite",store=>store.put(profile))}catch{fallbackSave(profile)}return profile}
export async function getProfile(id){try{const value=await transaction("readonly",store=>store.get(id));if(value)return value}catch{}try{return JSON.parse(localStorage.getItem(LOCAL_PREFIX+id)||"null")}catch{return null}}
export async function listProfiles(){
 try{
  const stored=await transaction("readonly",store=>store.getAll());
  const extras=Object.keys(localStorage).filter(key=>key.startsWith(LOCAL_PREFIX)).map(key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}).filter(Boolean);
  const map=new Map([...stored,...extras].map(profile=>[profile.id,profile]));
  return [...map.values()].sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
 }catch{
  return Object.keys(localStorage).filter(key=>key.startsWith(LOCAL_PREFIX)).map(key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}).filter(Boolean).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
 }
}
export async function deleteProfile(id){try{await transaction("readwrite",store=>store.delete(id))}catch{}localStorage.removeItem(LOCAL_PREFIX+id)}
