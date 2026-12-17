import { catalog, exercises } from '../../demos/study-home/catalog.js';
import type { Task } from '../../demos/study-home/catalog.js';
export { exercises, catalog };
export type { Task };

export type Run = {kind: 'diagnosis' | 'exam'; ids:string[]; answers:Record<string,string>; end:number; pos:number};
export type Report = Run & { date:number; right:string[] };
export type Status = { at:number; due:number; level:number; error:boolean };
export type Data = {
    solved:string[]; marks:string[]; notes:Record<string,string>; status:Record<string,Status>;
    log:{id:string; at:number; ok:boolean}[]; goal:number; last?:string; reports:Report[]; run?:Run;
};
export const byId = new Map(exercises.map(t=>[t.id,t]));
export const topics = Object.keys(catalog).map(Number);
export const topicTasks = (n:number)=>exercises.filter(t=>t.topic===n);
export const title = (n:number)=>n===11?'Информационный объём':catalog[n].title;
export const date = (time:number)=>new Date(time).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
export const day = (time:number)=>new Date(time).toDateString();
export const key = (account:number)=>'kimi.web.v2.'+account;
export function restore(account:number):Data {
    const data:Data={ solved:[], marks:[], notes:{}, status:{}, log:[], goal:5, reports:[] };
    try {
        const previous=localStorage.getItem(key(account));
        if(previous)return JSON.parse(previous);
        if(!account){
            const old=JSON.parse(localStorage.getItem('kimi.practice.11.v1')||'[]');
            data.solved=topicTasks(11).filter(t=>old.includes(t.id)).map(t=>t.id);
        }
    } catch { /* Continue without storage in private mode. */ }
    return data;
}
export function record(data:Data,id:string,ok:boolean,at:number) {
    const prev=data.status[id];
    // An early repeat cannot advance the interval or postpone a scheduled review.
    if(!ok || !prev || prev.error || prev.due<=at) {
        const level=ok ? Math.min((prev?.level??0)+1,5):0;
        data.status[id]={at,level,error:!ok,due:at+[0,1,3,7,14,30][level]*86400000};
    }
    if(ok&&!data.solved.includes(id))data.solved.push(id);
    data.log.push({id,at,ok});
}
export function route(data:Data,now:number) {
    const due=exercises.filter(t=>data.status[t.id]?.due<=now)
        .sort((a,b)=>Number(data.status[b.id].error)-Number(data.status[a.id].error)||data.status[a.id].due-data.status[b.id].due);
    const weak=new Set(due.map(t=>t.topic));
    const fresh=exercises.filter(t=>!data.solved.includes(t.id)&&!data.status[t.id]);
    fresh.sort((a,b)=>Number(weak.has(b.topic))-Number(weak.has(a.topic))||
        Number(b.id===data.last)-Number(a.id===data.last)||Number(a.exam)-Number(b.exam)||
        topicTasks(a.topic).indexOf(a)-topicTasks(b.topic).indexOf(b));
    return { due, fresh, plan:[...due,...fresh] };
}
export function start(kind:Run['kind']):Run {
    const full=kind==='exam';
    const tasks=full?exercises.filter(t=>t.exam):[2,5,8,11,14].map(n=>topicTasks(n)[0]);
    return {kind,ids:tasks.map(t=>t.id),answers:{},pos:0,end:Date.now()+(full?235:15)*60000};
}
