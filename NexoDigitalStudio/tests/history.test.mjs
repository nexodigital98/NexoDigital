import test from "node:test";
import assert from "node:assert/strict";
import {createHistory} from "../history.mjs";
test("deshace y rehace estados sin mutar snapshots anteriores",()=>{
 const first={name:"A",sections:[1]},history=createHistory(first,10);
 history.push({name:"B",sections:[1,2]});
 history.push({name:"C",sections:[1,2,3]});
 assert.equal(history.canUndo(),true);
 assert.equal(history.undo().name,"B");
 assert.equal(history.undo().name,"A");
 assert.equal(history.canUndo(),false);
 assert.equal(history.redo().name,"B");
 assert.equal(history.redo().name,"C");
 assert.equal(history.canRedo(),false);
});
test("descarta la rama redo al editar después de undo",()=>{
 const h=createHistory({n:1},10);h.push({n:2});h.push({n:3});h.undo();h.push({n:4});
 assert.equal(h.canRedo(),false);assert.equal(h.undo().n,2);
});
test("respeta el límite de historial y resetea al cambiar de proyecto",()=>{
 const h=createHistory({n:0},3);h.push({n:1});h.push({n:2});h.push({n:3});
 assert.equal(h.size,3);assert.equal(h.undo().n,2);h.reset({n:99});assert.equal(h.canUndo(),false);assert.equal(h.canRedo(),false);
});
