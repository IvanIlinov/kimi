import { useState,useEffect } from 'preact/hooks';
import { byId,date,start,title } from './model';
import type {Data,Report,Run} from './model';
import {FileLink,duration,Steps,Icon} from './widgets';

const modes={diagnosis:'Входная диагностика',exam:'Пробный вариант'};
export function Results({report,d}:{report:Report;d:Data}){
    const mistakes=report.ids.filter(id=>!report.right.includes(id));
    const retry=mistakes.find(id=>d.status[id]?.error);
    const sorted=[...mistakes,...report.right];
    return <><div class="spread heading"><h1>Разбор работы</h1><a href="#tests">Все работы →</a></div>
        <div class="split hierarchy">
            <section class="box"><h2>{modes[report.kind]}</h2><h2 class="score">{report.right.length} из {report.ids.length} верно</h2><small>{date(report.date)}</small>
                <p>{retry?'Начните с задания №'+byId.get(retry)?.topic+'. Ошибки и пропуски уже в очереди повторения.':mistakes.length?'Все ошибки этой работы уже разобраны.':'Все ответы верны. Продолжайте по плану.'}</p>
                <a class="primary" href={retry?'#task/'+retry+'/review':'#home'}>{retry?'Исправить ошибку':'К плану дня'} <Icon id="arrow"/></a>
            </section>
            <section class="box"><h2>Ответы и решения</h2>{sorted.map(id=>{
                const t=byId.get(id);
                return t&&<details><summary><span class={report.right.includes(id)?'green':'amber'}>{report.right.includes(id)?'✓':report.answers[id]?.trim()?'×':'Пропуск'} №{t.topic}</span> · {t.title}</summary>
                    <p>{t.text}</p><FileLink file={t.file}/><p>Ваш ответ: {report.answers[id]?.trim()||'Пропуск'} · Верный: {t.answer}</p>
                    <Steps rows={t.solution}/><a href={'#task/'+id}>Решить ещё раз →</a></details>;
            })}</section>
        </div></>;
}
export function Tests({d,save,busy,finish}:{d:Data;save:()=>void;busy:boolean;finish:()=>void}){
    const run=d.run;
    const [now,setNow]=useState(Date.now);
    const [confirm,setConfirm]=useState(false);
    useEffect(()=>{
        const first=d.reports.length===0?'diagnosis':'exam';
    const choices:Run['kind'][]=[first,first==='exam'?'diagnosis':'exam'];
    if(!run)return;
        const id=setInterval(()=>setNow(Date.now()),1000);
        return ()=>clearInterval(id);
    },[run]);
    const first=d.reports.length===0?'diagnosis':'exam';
    const choices:Run['kind'][]=[first,first==='exam'?'diagnosis':'exam'];
    if(!run)return <><h1>Проверка знаний</h1><div class="split hierarchy">
        {choices.map(kind=><section class="box">
            <div class="tag">{kind==='exam'?'27 задач · 235 минут':'5 задач · 15 минут'}</div>
            <h2>{modes[kind]}</h2><p>{kind==='exam'?'По одной задаче каждого номера. Понадобятся файлы и рабочие программы.':'Короткий срез по номерам 2, 5, 8, 11 и 14 для настройки плана.'}</p>
            <button class={kind===first?'primary':'secondary'} onClick={()=>{d.run=start(kind);setNow(Date.now());save()}}>Начать <Icon id="arrow"/></button>
        </section>)}</div>
        <p>Таймер идёт и после выхода. При повторном прохождении задания остаются теми же.</p>
        <div class="box"><h2>История работ</h2>{!d.reports.length&&<p>Здесь появятся результаты и разборы ваших работ.</p>}
            {d.reports.map(r=><a class="taskline" href={'#result/'+r.date}><div>{modes[r.kind]} · {date(r.date)}</div>{r.right.length} / {r.ids.length} <Icon id="arrow"/></a>)}</div>
        </>;
    const t=byId.get(run.ids[run.pos])!;
    const seconds=Math.max(0,Math.ceil((run.end-now)/1000));
    const filled=run.ids.filter(id=>run.answers[id]?.trim()).length;
    const update=(s:string)=>{if(Date.now()<run.end){run.answers[t.id]=s;save()}};
    return <><div class="heading spread"><h1>{modes[run.kind]}</h1><b class={seconds<60?'amber':'green'}>{seconds?duration(seconds):'Время вышло'}</b></div>
        <div class="split hierarchy"><section class="box statement solve">
        <span class="tag">№{t.topic} · {title(t.topic)}</span><h2>{t.title}</h2><p class="prompt">{t.text}</p><FileLink file={t.file}/>
        <label for="examanswer">Ваш ответ</label>
        <textarea id="examanswer" rows={2} placeholder="Несколько значений вводите через пробел" disabled={!seconds||busy} value={run.answers[t.id]??''} maxLength={160} onInput={e=>update(e.currentTarget.value)}/>
        <div class="spread"><button disabled={!run.pos||busy} onClick={()=>{run.pos--;save()}}>← Назад</button>
        {seconds>0&&!confirm&&run.pos<run.ids.length-1&&<button class="primary" disabled={busy} onClick={()=>{run.pos++;save()}}>Далее →</button>}</div></section>
        <section class="box"><h2>Ответы · {filled}/{run.ids.length}</h2>
        <div class="gridnums">{run.ids.map((id,j)=><button class={run.answers[id]?.trim()?'solved':''} aria-current={j===run.pos?'step':undefined} onClick={()=>{run.pos=j;setConfirm(false);save();document.querySelector('.surface')?.scrollTo(0,0)}}>{j+1}</button>)}</div>
        <p>Ответы сохраняются на этом устройстве. После окончания времени изменения закрываются.</p>
        {confirm||!seconds?<><p>Пропущено: {run.ids.length-filled}. Завершить работу?</p><div class="pills"><button class="primary" disabled={busy} onClick={finish}>Завершить и проверить</button>
        {!!seconds&&<button disabled={busy} onClick={()=>setConfirm(false)}>Отмена</button>}</div></>:<button class={run.pos===run.ids.length-1?'primary':'secondary'} onClick={()=>setConfirm(true)}>Сдать работу</button>}</section></div></>;
}
