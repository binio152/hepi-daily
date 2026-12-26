import {moods,type Entry,type Mood,type Attachment} from './model.ts';

export type StatsPeriod='month'|'year'|'all';
export type MoodCount={mood:Mood;count:number;percent:number};
export type GalleryItem={entry:Entry;attachment:Attachment;src:string};
export const selectedMoods=moods.filter((m):m is Exclude<Mood,'none'>=>m!=='none');

/** Journal dates are local civil dates, not UTC timestamps. */
function validDate(date:string){
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
 if(!match)return false;
 const [,year,month,day]=match.map(Number);
 if(year<1||month<1||month>12||day<1)return false;
 const leap=year%4===0&&(year%100!==0||year%400===0);
 const monthDays=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 return day<=monthDays[month-1];
}

/** Opening a new blank draft is not a completed journal day. */
export function isJournalDay(entry:Entry){
 return !entry.trashedAt&&validDate(entry.date)&&(
  Boolean(entry.title.trim()||entry.content.trim())||entry.mood!=='none'||
  entry.labels.some(label=>Boolean(label.trim()))||entry.attachments.length>0
 );
}
export function periodEntries(entries:readonly Entry[],period:StatsPeriod,anchor:string){
 const prefix=period==='month'?anchor.slice(0,7):period==='year'?anchor.slice(0,4):'';
 if(period==='month'&&!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(prefix))return [];
 if(period==='year'&&!/^\d{4}$/.test(prefix))return [];
 return entries.filter(entry=>isJournalDay(entry)&&(!prefix||entry.date.startsWith(prefix)));
}

/**
 * Server DTOs expose image attachments as /api/attachments/:id. Reject other
 * URL types (external hosts, data:, scripts, redirects, traversal and SVG).
 * The UI additionally calls the existing attachmentPath() origin verifier.
 */
export function privateImagePath(attachment:Attachment):string|undefined{
 if(!/^image\/(?:jpeg|jpg|png|webp|gif)$/i.test(attachment.mime))return undefined;
 return /^[a-zA-Z0-9_-]{1,128}$/.test(attachment.id)&&attachment.url==='/api/attachments/'+attachment.id?attachment.url:undefined;
}
export function getGalleryItems(entries:readonly Entry[]):GalleryItem[]{
 const sorted=entries.filter(e=>!e.trashedAt&&validDate(e.date)).slice().sort((a,b)=>
  b.date.localeCompare(a.date)||b.updatedAt.localeCompare(a.updatedAt)||a.id.localeCompare(b.id));
 return sorted.flatMap(entry=>entry.attachments.flatMap(attachment=>{
  const src=privateImagePath(attachment);
  return src?[{entry,attachment,src}]:[];
 }));
}

/**
 * One mood per unique civil day; if a malformed/imported snapshot contains
 * duplicate dates, use the last written entry deterministically. Ties remain
 * visible, in the ordinary mood order, rather than silently picking a winner.
 */
export function summarizeStats(entries:readonly Entry[],period:StatsPeriod,anchor:string){
 const scoped=periodEntries(entries,period,anchor);
 const perDate=new Map<string,Entry>();
 for(const entry of scoped){
  const current=perDate.get(entry.date);
  if(!current||entry.updatedAt>current.updatedAt||
     (entry.updatedAt===current.updatedAt&&entry.id>current.id))perDate.set(entry.date,entry);
 }
 const days=perDate.size;
 const counts=Object.fromEntries(moods.map(mood=>[mood,0])) as Record<Mood,number>;
 for(const entry of perDate.values()){
  const mood=moods.includes(entry.mood)?entry.mood:'none';
  counts[mood]++;
 }
 const moodDays=days-counts.none;
 const highest=Math.max(0,...selectedMoods.map(mood=>counts[mood]));
 const mostFrequent=highest>0?selectedMoods.filter(mood=>counts[mood]===highest):[];
 const distribution:MoodCount[]=[...selectedMoods,'none' as const].map(mood=>({
  mood,count:counts[mood],percent:days?counts[mood]/days*100:0,
 }));
 return {
  days,moodDays,noMoodDays:counts.none,imageCount:getGalleryItems(scoped).length,
  counts,mostFrequent,highest,distribution,
 };
}
