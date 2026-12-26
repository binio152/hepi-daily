export type User={id:string;username:string};
export const moods=['none','great','good','okay','low','difficult'] as const;
export type Mood=typeof moods[number];
export const moodLabels:Record<Mood,string>={none:'Chưa chọn',great:'Tuyệt vời',good:'Vui vẻ',okay:'Bình thường',low:'Hơi buồn',difficult:'Khó khăn'};
export type Attachment={id:string;name:string;mime:string;size:number;url:string};
export type Entry={id:string;date:string;title:string;content:string;mood:Mood;labels:string[];attachments:Attachment[];trashedAt:string|null;createdAt:string;updatedAt:string;revision:number};
export type EntryPatch=Partial<Pick<Entry,'title'|'content'|'mood'|'labels'|'trashedAt'>>;
export type EntryInput=Pick<Entry,'date'|'title'|'content'|'mood'|'labels'>;
export type EntryPayload={entries:Entry[]};
export type Backup={format:'hepi-daily-backup';version:1;exportedAt:string;entries:Entry[];attachments:{id:string;entryId:string;name:string;mime:string;size:number;data:string}[]};
export const fold=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/gi,'d').toLowerCase().trim();
export function localDate(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
export const parseDate=(value:string)=>{const [y,m,d]=value.split('-').map(Number);return new Date(y,m-1,d,12)};
export const dateLabel=(value:string,options:Intl.DateTimeFormatOptions={day:'numeric',month:'long',year:'numeric'})=>new Intl.DateTimeFormat('vi-VN',options).format(parseDate(value));
export function monthCells(month:string){const first=parseDate(month+'-01'),offset=(first.getDay()+6)%7,count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();return Array.from({length:Math.ceil((offset+count)/7)*7},(_,i)=>i<offset||i>=offset+count?null:localDate(new Date(first.getFullYear(),first.getMonth(),i-offset+1,12)))}
export function shiftMonth(month:string,delta:number){const d=parseDate(month+'-01');d.setMonth(d.getMonth()+delta);return localDate(d).slice(0,7)}
export const entryTitle=(entry:Entry)=>entry.title.trim()||entry.content.trim().split('\n')[0].slice(0,80)||'Chưa có tiêu đề';
export function filterEntries(entries:Entry[],query:string,from:string,to:string,label:string,trash=false){const q=fold(query);return entries.filter(entry=>Boolean(entry.trashedAt)===trash&&(!from||entry.date>=from)&&(!to||entry.date<=to)&&(!label||entry.labels.includes(label))&&(!q||fold([entry.title,entry.content,...entry.labels].join(' ')).includes(q))).sort((a,b)=>b.date.localeCompare(a.date))}
