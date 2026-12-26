import test from 'node:test';
import assert from 'node:assert/strict';
import type {Entry,Attachment} from '../src/model.ts';
import {getGalleryItems,isJournalDay,periodEntries,privateImagePath,summarizeStats} from '../src/stats.ts';

function attachment(id:string,mime='image/webp',url='/api/attachments/'+id):Attachment{
 return {id,mime,url,name:id+'.webp',size:100};
}
function entry(date:string,patch:Partial<Entry>={}):Entry{
 return {id:'day-'+date,date,title:'',content:'',mood:'none',labels:[],attachments:[],trashedAt:null,createdAt:'2024-02-01T12:00:00.000Z',updatedAt:'2024-02-01T12:00:00.000Z',revision:1,...patch}
}

test('only meaningful active days count, including mood-only or photo-only journaling',()=>{
 assert.equal(isJournalDay(entry('2024-02-01')),false);
 assert.equal(isJournalDay(entry('2024-02-01',{title:'   ',labels:[' ']})),false);
 assert(isJournalDay(entry('2024-02-01',{title:'One thought'})));
 assert(isJournalDay(entry('2024-02-01',{content:'Something today'})));
 assert(isJournalDay(entry('2024-02-01',{mood:'good'})));
 assert(isJournalDay(entry('2024-02-01',{attachments:[attachment('a')]})));
 assert(isJournalDay(entry('2024-02-01',{labels:['Study']})));
 assert(!isJournalDay(entry('2024-02-01',{content:'Deleted',trashedAt:'2024-02-02'})));
 assert(!isJournalDay(entry('2023-02-29',{title:'Invalid non-leap day'})));
 assert(isJournalDay(entry('2024-02-29',{title:'Leap day'})));
 assert(!isJournalDay(entry('1900-02-29',{title:'Non-leap century'})));
 assert(isJournalDay(entry('2000-02-29',{title:'Leap century'})));
 assert(!isJournalDay(entry('2024-04-31',{title:'Invalid April date'})));
});
test('month, year and lifetime ranges use civil dates; leap day and older years included correctly',()=>{
 const rows=[
  entry('2023-12-31',{mood:'great'}),
  entry('2024-01-31',{mood:'good'}),
  entry('2024-02-01',{title:'No chosen mood'}),
  entry('2024-02-29',{mood:'okay',attachments:[attachment('feb')]}),
  entry('2024-03-01',{mood:'low'}),
  entry('2024-03-02'),
  entry('2024-02-04',{mood:'difficult',trashedAt:'2024-02-05'}),
  entry('2025-02-01',{mood:'great'}),
 ];
 assert.deepEqual(periodEntries(rows,'month','2024-02').map(row=>row.date),['2024-02-01','2024-02-29']);
 assert.equal(periodEntries(rows,'year','2024-02').length,4);
 assert.equal(periodEntries(rows,'all','2024-02').length,6);
 assert.equal(periodEntries(rows,'month','bad').length,0);
 const stats=summarizeStats(rows,'month','2024-02');
 assert.equal(stats.days,2);assert.equal(stats.moodDays,1);assert.equal(stats.noMoodDays,1);assert.equal(stats.imageCount,1);
 assert.deepEqual(stats.mostFrequent,['okay']);assert.equal(stats.highest,1);
 assert.equal(stats.counts.okay,1);assert.equal(stats.counts.none,1);assert.equal(stats.counts.difficult,0);
 assert.deepEqual(stats.distribution.filter(x=>x.count).map(x=>[x.mood,x.count,x.percent]),[['okay',1,50],['none',1,50]]);
});
test('most frequent mood excludes unselected days, keeps all ties and avoids divide by zero',()=>{
 const rows=[
  entry('2024-02-01',{mood:'good'}),
  entry('2024-02-02',{mood:'great'}),
  entry('2024-02-03',{title:'Unselected 1'}),
  entry('2024-02-04',{title:'Unselected 2'}),
  entry('2024-02-05',{title:'Unselected 3'}),
 ];
 const stats=summarizeStats(rows,'all','2024-02');
 assert.deepEqual(stats.mostFrequent,['great','good']);assert.equal(stats.highest,1);
 assert.equal(stats.noMoodDays,3);assert.equal(stats.distribution.find(row=>row.mood==='none')?.percent,60);
 assert.equal(stats.distribution.reduce((n,row)=>n+row.count,0),stats.days);
 assert(Math.abs(stats.distribution.reduce((n,row)=>n+row.percent,0)-100)<1e-8);
 const empty=summarizeStats(rows,'month','2024-01');
 assert.equal(empty.days,0);assert.equal(empty.highest,0);assert.deepEqual(empty.mostFrequent,[]);
 assert(empty.distribution.every(row=>row.count===0&&row.percent===0));
 const none=summarizeStats(rows.slice(2),'all','2024-02');
 assert.equal(none.days,3);assert.equal(none.moodDays,0);assert.deepEqual(none.mostFrequent,[]);
});
test('duplicate local day counts once, uses most recent meaningful entry',()=>{
 const rows=[
  entry('2024-02-02',{id:'first',mood:'great',updatedAt:'2024-02-02T09:00:00.000Z'}),
  entry('2024-02-02',{id:'later',mood:'okay',updatedAt:'2024-02-02T10:00:00.000Z'}),
  entry('2024-02-02',{id:'draft',updatedAt:'2024-02-02T11:00:00.000Z'}),
 ];
 const stats=summarizeStats(rows,'month','2024-02');
 assert.equal(stats.days,1);assert.deepEqual(stats.mostFrequent,['okay']);
 assert.equal(stats.counts.great,0);
});
test('gallery includes only valid private image attachments, newest dates first, excludes trash',()=>{
 const rows=[
  entry('2024-01-31',{attachments:[attachment('jan')] }),
  entry('2024-03-01',{attachments:[attachment('mar-a','image/jpeg'),attachment('mar-b','image/png'),attachment('mar-gif','image/gif'),
    attachment('remote','image/png','https://example.org/api/attachments/remote'),
    attachment('relative','image/png','//evil.example/api/attachments/relative'),
    attachment('svg','image/svg+xml'),attachment('nonimage','text/plain'),
    attachment('bad','image/png','/api/attachments/../bad'),
    attachment('idMismatch','image/png','/api/attachments/other'),
    attachment('data','image/webp','data:image/webp;base64,abc')] }),
  entry('2024-02-01',{attachments:[attachment('feb')],trashedAt:'2024-02-02'}),
  entry('2024-02-29',{attachments:[attachment('leap')]}),
 ];
 assert.equal(privateImagePath(attachment('pic-01')), '/api/attachments/pic-01');
 const items=getGalleryItems(rows);
 assert.deepEqual(items.map(item=>[item.entry.date,item.attachment.id,item.src]),[
  ['2024-03-01','mar-a','/api/attachments/mar-a'],
  ['2024-03-01','mar-b','/api/attachments/mar-b'],
  ['2024-03-01','mar-gif','/api/attachments/mar-gif'],
  ['2024-02-29','leap','/api/attachments/leap'],
  ['2024-01-31','jan','/api/attachments/jan'],
 ]);
 assert.equal(summarizeStats(rows,'year','2024-01').imageCount,5);
 assert.equal(summarizeStats(rows,'month','2024-02').imageCount,1);
 assert.deepEqual(getGalleryItems([]),[]);
});
