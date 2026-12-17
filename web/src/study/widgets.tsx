import { useEffect, useState } from 'preact/hooks';
import { title, catalog, topicTasks } from './model';
import type { Task, Data } from './model';

const lines={
    home:'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z',
    library:'M4 3v18M9 3v18m5-17 6 16',
    review:'M4 11a8 8 0 1 1 2 7M4 5v6h6M12 8v5l3 2',
    tests:'M8 4H4v17h16V4h-4M8 3h8v4H8zM8 14l3 3 5-6',
    stats:'M4 20V10m8 10V4m8 16v-7',
    account:'M5 21a7 7 0 0 1 14 0M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
    star:'M6 4h12v17l-6-4-6 4z',
    arrow:'M4 12h16m-7-7 7 7-7 7',
    check:'M4 12l5 5L20 6',
};
export function Icon({id}:{id:keyof typeof lines}){
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={lines[id]}/></svg>;
}
export function Bar({n,total}:{n:number;total:number}){
    return <div class="track"><div style={{width:Math.min(100,n/total*100)+'%'}}/></div>;
}
export function FileLink({file}:{file:Task['file']}){
    return file?<a class="filelink" download={file.name} href={file.url}>↓ Скачать {file.name}</a>:null;
}
export function Steps({rows}:{rows:string[][]}){
    return <ol>{rows.map(([label,formula,note])=><li><b>{label}</b><p>{formula}</p>{note&&<small>{note}</small>}</li>)}</ol>;
}
export function Theory({n}:{n:number}){
    const t=catalog[n];
    const sections=t.cheatSections??[{title:title(n),steps:t.cheat??[]}];
    return <>{sections.map(s=><details open={sections.length===1}><summary>{s.title}</summary><Steps rows={s.steps}/></details>)}</>;
}
export function Lessons({n}:{n:number}){
    const t=catalog[n];
    return <>{t.workedExamples?.map(x=><details><summary>{x.title}</summary><p>{x.text}</p><Steps rows={x.solution}/><b>Ответ: {x.answer}</b></details>)}
        {t.lessons.map(x=><details><summary>{x.title}</summary><p>{x.prompt}</p><FileLink file={x.file}/><Steps rows={x.steps}/></details>)}</>;
}
export function TaskLink({t,d,caption,flow='topic'}:{t:Task;d:Data;caption?:string;flow?:string}){
    return <a class="taskline" href={'#task/'+t.id+'/'+flow}><span class={'badge c'+t.topic%4}>{String(t.topic).padStart(2,'0')}</span>
        <div><strong>{t.title}</strong><small>{caption??t.type}{t.file?' · Файл':''}</small></div>
        {d.status[t.id]?.error?<em>Ошибка</em>:d.solved.includes(t.id)?<span class="green"><Icon id="check"/></span>:<Icon id="arrow"/>}</a>;
}
export function duration(seconds:number) {
    return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
export function Timer(){
    const [left,setLeft]=useState(1500);
    const [end,setEnd]=useState(0);
    useEffect(()=>{
        if(!end)return;
        const id=setInterval(()=>{
            const remaining=Math.max(0,Math.ceil((end-Date.now())/1000));
            setLeft(remaining);
            if(!remaining)setEnd(0);
        },500);
        return ()=>clearInterval(id);
    },[end]);
    return <button class="timer" onClick={()=>setEnd(end?0:Date.now()+(left||1500)*1000)}><Icon id="clock"/>{duration(left)} <span>{end?'Пауза':left===0?'Заново':'Старт'}</span></button>;
}
export function Practice({t,d,save,submit,busy,next,flow}:{flow:string;t:Task;d:Data;save:()=>void;submit:(answer:string)=>Promise<boolean|undefined>;busy:boolean;next?:Task}){
    const [answer,setAnswer]=useState('');
    const [result,setResult]=useState<boolean>();
    const [panel,setPanel]=useState('Черновик');
    const tasks=topicTasks(t.topic);
    const count=tasks.filter(x=>d.solved.includes(x.id)).length;
    const mark=d.marks.includes(t.id);
    const back=flow==='review'?'#review':flow==='plan'?'#home':'#topic/'+t.topic;
    const backText=flow==='review'?'Повторение':flow==='plan'?'План на сегодня':title(t.topic);
    const forward=flow==='review'?'Следующее повторение':flow==='plan'?'Дальше по плану':'Следующая задача темы';
    return <>
        <a class="crumb" href={back}>← {backText}</a>
        <div class="split hierarchy">
            <section class="box statement solve">
                <div class="spread"><span class="tag">№ {t.topic} · {t.type}</span>
                    <button class={mark?'green':''} aria-pressed={mark} title="Сохранить в избранное" onClick={()=>{
                        d.marks=mark?d.marks.filter(x=>x!==t.id):[...d.marks,t.id];save();
                    }}><Icon id="star"/>{mark?'Сохранено':'Сохранить'}</button>
                </div>
                <h1>{t.title}</h1><p class="prompt">{t.text}</p><FileLink file={t.file}/>
                {!result&&<form onSubmit={async e=>{e.preventDefault();if(!busy&&answer.trim())setResult(await submit(answer))}}>
                    <label for="response">Ваш ответ</label>
                    <div class="inputrow"><input id="response" disabled={busy} required maxLength={160} inputMode={/^\d+$/.test(t.answer)?'numeric':'text'} value={answer}
                        placeholder={/\s/.test(t.answer)?'Значения через пробел':'Введите ответ'} onInput={e=>{setAnswer(e.currentTarget.value);setResult(undefined)}}/>
                        <button class="primary" disabled={busy}>Проверить <Icon id="check"/></button></div>
                </form>}
                {result!==undefined&&<div role="status" class={'notice '+(result?'green':'amber')}>{result?'Верно! Ответ: '+answer+'.':'Пока неверно. Проверьте ход решения или откройте подсказку.'}</div>}
                {result&&<a class="primary" href={next?'#task/'+next.id+'/'+flow:back}>
                    {next?forward:flow==='review'?'К итогам повторения':flow==='plan'?'К плану дня':'К списку задач'} <Icon id="arrow"/></a>}
                <details><summary>Подсказка</summary><p>{t.solution[0][0]}</p></details>
                <details><summary>Показать решение</summary><Steps rows={t.solution}/><strong>Ответ: {t.answer}</strong></details>
            </section>
            <aside class="toolshelf">
                <div class="pills">{['Черновик','Теория','Разборы'].map(v=><button aria-pressed={panel===v} onClick={()=>setPanel(v)}>{v}</button>)}</div>
                {panel==='Черновик'?<textarea rows={6} placeholder="Записи к задаче сохраняются на этом устройстве…" value={d.notes[t.id]??''}
                    onInput={e=>{d.notes[t.id]=e.currentTarget.value;save()}}/>:panel==='Теория'?<Theory n={t.topic}/>:<Lessons n={t.topic}/>}
                <details><summary>Задачи темы · {count}/{tasks.length}</summary>
                <div class="spread"><b>Задача {tasks.indexOf(t)+1} из {tasks.length}</b><small>Решено: {count}/{tasks.length}</small></div>
                <Bar n={count} total={tasks.length}/>
                <div class="gridnums">{tasks.map((v,j)=><a aria-current={v===t?'page':undefined} class={d.solved.includes(v.id)?'solved':''} href={'#task/'+v.id+'/topic'}>{j+1}</a>)}</div>
                <a href={'#topic/'+t.topic}>Открыть тему →</a></details>
            </aside>
        </div>
    </>;
}
