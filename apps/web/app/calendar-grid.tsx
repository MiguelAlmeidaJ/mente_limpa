'use client';
import {useEffect,useState,useRef,type CSSProperties} from 'react';
export type GridEvent={id:string;title:string;startsAt:string;endsAt:string;allDay:boolean;groupId:string|null;group:{name:string}|null};
export type GridTask={id:string;title:string;dueAt:string|null;status:string};
const colors=['#477a69','#5676a6','#a56f38','#9262a1','#a45b67','#427e91'];
export function groupColor(id:string|null){if(!id)return 'var(--accent)';let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))>>>0;return colors[hash%colors.length];}
export function conflict(a:GridEvent,b:GridEvent){return a.id!==b.id&&!a.allDay&&!b.allDay&&Date.parse(a.startsAt)<Date.parse(b.endsAt)&&Date.parse(b.startsAt)<Date.parse(a.endsAt);}
const day=(d:Date)=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const next=(d:Date)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);
const fmt=(d:Date)=>d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const minute=(d:Date)=>d.getHours()*60+d.getMinutes()+d.getSeconds()/60;
const H=48;
function layout(events:GridEvent[],date:Date){
 const lo=day(date).getTime(),hi=next(date).getTime();
 const items=events.filter(e=>!e.allDay&&Date.parse(e.startsAt)<hi&&Date.parse(e.endsAt)>lo).map(e=>({...e,start:Date.parse(e.startsAt)<=lo?0:minute(new Date(e.startsAt)),end:Date.parse(e.endsAt)>=hi?1440:minute(new Date(e.endsAt)),lane:0,lanes:1})).sort((a,b)=>a.start-b.start||b.end-a.end);
 let cluster:typeof items=[],ends:number[]=[],maxEnd=-1;
 function flush(){for(const item of cluster)item.lanes=ends.length;cluster=[];ends=[];maxEnd=-1;}
 for(const item of items){item.end=Math.max(item.start+1,item.end);if(item.start>=maxEnd)flush();let lane=ends.findIndex(v=>v<=item.start);if(lane<0)lane=ends.length;ends[lane]=item.end;item.lane=lane;cluster.push(item);maxEnd=Math.max(maxEnd,item.end);}flush();return items;
}
export default function TimeGrid({days,events,tasks,onSlot,onEvent,onTask,disabled}:{days:Date[];events:GridEvent[];tasks:GridTask[];onSlot:(date:Date,hour:number)=>void;onEvent:(id:string,date:Date)=>void;onTask:()=>void;disabled:boolean}){
 const [now,setNow]=useState(()=>new Date());const scroll=useRef<HTMLDivElement>(null);
 useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(timer);},[]);
 useEffect(()=>{if(scroll.current)scroll.current.scrollTop=7*H;},[]);
 return <div className="time-grid-scroll" ref={scroll}><div className="time-grid" style={{'--days':days.length,'--hour':H+'px'} as CSSProperties}><div className="time-grid-head"><span>Horário</span>{days.map(d=><strong key={d.toISOString()} className={day(d).getTime()===day(now).getTime()?'time-today':''}>{d.toLocaleDateString('pt-BR',{weekday:'short',day:'numeric'})}</strong>)}</div><div className="all-day-grid"><span>Dia inteiro<br/>Prazos</span>{days.map(d=><div key={d.toISOString()}>{events.filter(e=>e.allDay&&Date.parse(e.startsAt)<next(d).getTime()&&Date.parse(e.endsAt)>day(d).getTime()).map(e=><button key={e.id} className="all-day-item" style={{'--event-color':groupColor(e.groupId)} as CSSProperties} onClick={()=>onEvent(e.id,d)}>{e.title}</button>)}{tasks.filter(t=>t.dueAt&&day(new Date(t.dueAt)).getTime()===day(d).getTime()).map(t=><button className="deadline-item" key={t.id} onClick={onTask}>✓ {t.title}</button>)}</div>)}</div><div className="time-grid-body"><div className="hour-labels">{Array.from({length:24},(_,h)=><span key={h}>{String(h).padStart(2,'0')}:00</span>)}</div>{days.map(d=><div className="hour-column" key={d.toISOString()}>{Array.from({length:24},(_,h)=><button type="button" key={h} className="hour-slot" disabled={disabled} aria-label={'Criar compromisso '+d.toLocaleDateString('pt-BR')+' às '+h+' horas'} onClick={()=>onSlot(d,h)}/>)}{layout(events,d).map(e=><button key={e.id} className="time-event" style={{top:e.start/60*H,height:Math.max(19,(e.end-e.start)/60*H),left:'calc('+e.lane/e.lanes*100+'% + 2px)',width:'calc('+100/e.lanes+'% - 4px)','--event-color':groupColor(e.groupId)} as CSSProperties} onClick={()=>onEvent(e.id,d)} title={e.title+' · '+fmt(new Date(e.startsAt))+'–'+fmt(new Date(e.endsAt))}><strong>{e.title}</strong><small>{fmt(new Date(e.startsAt))}–{fmt(new Date(e.endsAt))}</small>{events.some(other=>conflict(e,other))&&<small>Conflito de horário</small>}</button>)}{day(d).getTime()===day(now).getTime()&&<span className="now-line" style={{top:minute(now)/60*H}} aria-hidden/>}</div>)}</div></div></div>;
}
