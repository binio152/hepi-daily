import test from 'node:test';
import assert from 'node:assert/strict';
import {EntryStore} from '../src/entry-store.ts';
import {ApiError} from '../src/api.ts';
import {localDate,monthCells,shiftMonth,filterEntries,type Entry,type EntryPatch} from '../src/model.ts';
const base:Entry={id:'synthetic',date:'2026-12-27',title:'',content:'',mood:'none',labels:[],attachments:[],trashedAt:null,createdAt:'2026-12-27T00:00:00.000Z',updatedAt:'2026-12-27T00:00:00.000Z',revision:1};
test('local calendar cells and leap years; search folds Vietnamese accents',()=>{
 assert.equal(localDate(new Date(2026,11,27,23)),'2026-12-27');
 assert.equal(monthCells('2024-02').filter(Boolean).length,29);
 assert.equal(monthCells('2025-02').filter(Boolean).length,28);
 assert.equal(monthCells('2026-12').filter(Boolean).length,31);
 assert.equal(shiftMonth('2026-12',1),'2027-01');assert.equal(shiftMonth('2026-01',-1),'2025-12');
 assert.equal(filterEntries([{...base,title:'Ngày đầu',labels:['Học tập']}],'ngay dau','','','Học tập').length,1);
 assert.equal(filterEntries([{...base,trashedAt:'2026-12-28T00:00:00Z'}],'','','','').length,0);
});
test('autosave serializes updates and preserves edits during flight',async()=>{
 let current={...base};const calls:number[]=[];let release:()=>void=()=>{};
 const wait=new Promise<void>(resolve=>{release=resolve});
 const store=new EntryStore({load:async()=>({entries:[current]}),update:async(_id:string,patch:EntryPatch,rev:number)=>{
  calls.push(rev);if(calls.length===1)await wait;assert.equal(rev,current.revision);current={...current,...patch,revision:rev+1};return {entry:current};
 }},1);
 store.reset({entries:[current]});store.edit(base.id,{title:'first'},true);await Promise.resolve();store.edit(base.id,{content:'second'});release();assert.equal(await store.flushAll(),true);
 assert.deepEqual(calls,[1,2]);assert.equal(store.entry(base.id)?.content,'second');assert.equal(store.getSnapshot().unsaved,false);
});
test('network failure retains draft, conflict allows latest plus explicit overwrite; account reset ignores old response',async()=>{
 let current={...base};let error:ApiError|null=new ApiError(0,'network','offline');
 const store=new EntryStore({load:async()=>({entries:[current]}),update:async(_id,patch,rev)=>{if(error)throw error;if(rev!==current.revision)throw new ApiError(409,'revision_conflict','conflict');current={...current,...patch,revision:rev+1};return {entry:current}}});
 store.reset({entries:[base]});store.edit(base.id,{content:'draft'},true);assert.equal(await store.flushAll(),false);assert.equal(store.entry(base.id)?.content,'draft');assert.equal(store.getSnapshot().status[base.id].state,'error');
 error=null;assert.equal(await store.retry(base.id,'retry'),true);assert.equal(current.content,'draft');
 current={...current,title:'server title',revision:current.revision+1};store.edit(base.id,{content:'my changes'},true);assert.equal(await store.flushAll(),false);assert.equal(store.getSnapshot().status[base.id].state,'conflict');assert.equal(await store.retry(base.id,'overwrite'),true);assert.equal(current.title,'server title');assert.equal(current.content,'my changes');
 let release:()=>void=()=>{};const wait=new Promise<void>(r=>{release=r});
 const delayed=new EntryStore({load:async()=>({entries:[base]}),update:async()=>{await wait;return{entry:{...base,revision:2,title:'old user'}}}});
 delayed.reset({entries:[base]});delayed.edit(base.id,{title:'old draft'},true);const flight=delayed.flushAll();delayed.reset({entries:[{...base,id:'other'}]});release();await flight;assert.deepEqual(delayed.getSnapshot().entries.map(e=>e.id),['other']);
});
