import {useMemo,useState,type ReactNode} from 'react';
import {Icon} from './icons.tsx';
import {attachmentPath} from './images.ts';
import {dateLabel,localDate,shiftMonth,moodLabels,type Entry,type Mood} from './model.ts';
import {getGalleryItems,summarizeStats,type GalleryItem,type StatsPeriod} from './stats.ts';

type StatsViewProps={entries:readonly Entry[];renderMood:(mood:Mood,size?:number)=>ReactNode};
type PhotosViewProps={entries:readonly Entry[];onOpenEntry:(entry:Entry)=>void};
const periodOptions:ReadonlyArray<{id:StatsPeriod;label:string}>=[
 {id:'month',label:'Tháng'},{id:'year',label:'Năm'},{id:'all',label:'Tất cả'},
];
const countFormat=new Intl.NumberFormat('vi-VN');
const percentFormat=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
const monthLabel=(month:string)=>{const text=dateLabel(month+'-01',{month:'long',year:'numeric'});return text.charAt(0).toLocaleUpperCase('vi-VN')+text.slice(1)};

export function StatsView({entries,renderMood}:StatsViewProps){
 const now=localDate(),currentMonth=now.slice(0,7);
 const [period,setPeriod]=useState<StatsPeriod>('month'),[anchor,setAnchor]=useState(currentMonth);
 const stats=useMemo(()=>summarizeStats(entries,period,anchor),[entries,period,anchor]);
 const step=period==='year'?12:1;
 const periodText=period==='month'?monthLabel(anchor):period==='year'?'Năm '+anchor.slice(0,4):'Tất cả thời gian';
 const current=period==='year'?anchor.slice(0,4)===currentMonth.slice(0,4):anchor===currentMonth;
 function movePeriod(delta:number){
  const shifted=shiftMonth(anchor,delta*step);
  if(/^\d{4}-\d{2}$/.test(shifted))setAnchor(shifted);
 }
 return <div className="daily-stats feature-page">
  <div className="page-heading"><h1>Thống kê</h1></div>
  <section className="paper stats-period" aria-label="Khoảng thời gian thống kê">
   <div className="stats-period-options" role="group" aria-label="Khoảng thời gian">
    {periodOptions.map(option=><button type="button" key={option.id} aria-pressed={period===option.id} onClick={()=>setPeriod(option.id)}>{option.label}</button>)}
   </div>
   {period!=='all'?<div className="stats-period-navigation">
    <button type="button" className="icon-button" aria-label={period==='month'?'Tháng trước':'Năm trước'} title={period==='month'?'Tháng trước':'Năm trước'} onClick={()=>movePeriod(-1)}><Icon name="arrowLeft" width={20}/></button>
    <strong aria-live="polite">{periodText}</strong>
    <button type="button" className="icon-button" aria-label={period==='month'?'Tháng sau':'Năm sau'} title={period==='month'?'Tháng sau':'Năm sau'} onClick={()=>movePeriod(1)}><Icon name="arrowRight" width={20}/></button>
    {!current&&<button type="button" className="stats-return text-button" onClick={()=>setAnchor(currentMonth)}>Về {period==='month'?'tháng':'năm'} này</button>}
   </div>:<p className="stats-period-all" aria-live="polite">{periodText}</p>}
  </section>
  <div className="stats-overview" aria-label="Tổng quan nhật ký">
   <section className="paper stats-metric">
    <span className="stats-metric-icon"><Icon name="calendar" width={23} height={23}/></span>
    <strong>{countFormat.format(stats.days)}</strong><h2>Ngày ghi nhật ký</h2>
   </section>
   <section className="paper stats-metric">
    <span className="stats-metric-icon"><Icon name="image" width={23} height={23}/></span>
    <strong>{countFormat.format(stats.imageCount)}</strong><h2>Ảnh đã lưu</h2>
   </section>
   <section className="paper stats-favorite">
    <h2>Cảm xúc xuất hiện nhiều nhất</h2>
    {stats.mostFrequent.length?<><ul className="stats-favorite-list">
     {stats.mostFrequent.map(mood=><li key={mood}>{renderMood(mood,35)}<span><strong>{moodLabels[mood]}</strong><small>{countFormat.format(stats.highest)} ngày</small></span></li>)}
    </ul>{stats.mostFrequent.length>1&&<p className="muted stats-tie">Các cảm xúc này có cùng số ngày.</p>}</>:<p className="stats-neutral muted">Chưa có cảm xúc nào trong khoảng này.</p>}
   </section>
  </div>
  {stats.days>0?<section className="paper stats-distribution" aria-labelledby="mood-distribution-heading">
    <div className="stats-distribution-heading"><h2 id="mood-distribution-heading">Tần suất cảm xúc</h2><p className="muted">{countFormat.format(stats.moodDays)}/{countFormat.format(stats.days)} ngày có chọn cảm xúc</p></div>
    <ul className="stats-bars">
      {stats.distribution.map(row=><li className="stats-bar-row" key={row.mood}>
        <span className="stats-bar-label">{renderMood(row.mood,24)}<span>{moodLabels[row.mood]}</span></span>
        <span className="stats-bar-value">{countFormat.format(row.count)} ngày <small>({percentFormat.format(row.percent)}%)</small></span>
        <div className="stats-bar-track" aria-hidden="true"><span className={row.mood==='none'?'stats-bar-none':''} style={{width:row.percent+'%'}}/></div>
      </li>)}
    </ul>
    <p className="stats-footnote muted">Tỷ lệ được tính trên các ngày có nhật ký trong khoảng đã chọn.</p>
  </section>:<section className="paper stats-empty"><span className="stats-empty-icon"><Icon name="calendar" width={36} height={36}/></span><h2>Chưa có ngày nào</h2><p className="muted">Những ngày bạn ghi nhật ký sẽ xuất hiện ở đây.</p></section>}
 </div>
}

const GALLERY_BATCH=48;
function PhotoTile({item,onOpenEntry}:{item:GalleryItem;onOpenEntry:(entry:Entry)=>void}){
 const {entry,attachment,src:privateSrc}=item;
 const src=attachmentPath(privateSrc);
 const [failed,setFailed]=useState(false);
 const label=dateLabel(entry.date);
 return <button type="button" className="gallery-photo paper" data-entry-card={entry.id} onClick={()=>onOpenEntry(entry)} aria-label={'Mở nhật ký '+label+' · '+attachment.name}>
  <span className="gallery-thumbnail">
   {!failed&&src?<img src={src} alt="" loading="lazy" decoding="async" onError={()=>setFailed(true)}/>:<span className="gallery-image-failed"><Icon name="image" width={32} height={32}/><small>Không tải được ảnh</small></span>}
  </span>
  <span className="gallery-photo-date">{dateLabel(entry.date,{day:'numeric',month:'short',year:'numeric'})}<Icon name="arrowRight" width={15} height={15}/></span>
 </button>
}
export function PhotosView({entries,onOpenEntry}:PhotosViewProps){
 const items=useMemo(()=>getGalleryItems(entries),[entries]);
 const [limit,setLimit]=useState(GALLERY_BATCH);
 const visible=items.slice(0,limit);
 const groups=new Map<string,GalleryItem[]>();
 for(const item of visible){
  const month=item.entry.date.slice(0,7);
  const group=groups.get(month);
  if(group)group.push(item);else groups.set(month,[item]);
 }
 return <div className="daily-gallery feature-page">
  <div className="page-heading"><h1>Ảnh</h1><span className="gallery-count">{countFormat.format(items.length)} ảnh</span></div>
  {items.length?<>
   {[...groups].map(([month,group])=><section className="gallery-month" key={month} aria-label={monthLabel(month)}>
    <h2>{monthLabel(month)}</h2>
    <div className="gallery-grid">{group.map(item=><PhotoTile key={item.entry.id+'-'+item.attachment.id} item={item} onOpenEntry={onOpenEntry}/>)}</div>
   </section>)}
   {items.length>limit&&<button type="button" className="secondary gallery-more" onClick={()=>setLimit(n=>n+GALLERY_BATCH)}>Xem thêm ảnh <Icon name="chevronDown" width={18} height={18}/></button>}
  </>:<section className="paper stats-empty gallery-empty"><span className="stats-empty-icon"><Icon name="image" width={40} height={40}/></span><h2>Chưa có ảnh nào</h2><p className="muted">Ảnh đính kèm trong nhật ký sẽ xuất hiện ở đây.</p></section>}
 </div>
}
