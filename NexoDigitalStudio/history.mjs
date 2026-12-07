function clone(value){return JSON.parse(JSON.stringify(value))}
export function createHistory(initial,limit=60){
 let entries=[clone(initial)],cursor=0;
 const max=Math.max(2,Math.min(200,Number(limit)||60));
 return {
  push(value){
   const next=clone(value);
   if(JSON.stringify(entries[cursor])===JSON.stringify(next))return false;
   entries=entries.slice(0,cursor+1);entries.push(next);
   if(entries.length>max)entries.shift();
   cursor=entries.length-1;return true;
  },
  undo(){if(cursor<=0)return null;cursor-=1;return clone(entries[cursor])},
  redo(){if(cursor>=entries.length-1)return null;cursor+=1;return clone(entries[cursor])},
  reset(value){entries=[clone(value)];cursor=0},
  canUndo(){return cursor>0},
  canRedo(){return cursor<entries.length-1},
  get size(){return entries.length}
 };
}
