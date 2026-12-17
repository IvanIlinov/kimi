import { useState,useEffect } from 'preact/hooks';
import { byId,date,start,title } from './model';
import type {Data,Report} from './model';
import {FileLink,duration,Steps,Icon} from './widgets';

const modes={diagnosis:'Входная диагностика',exam:'Пробный вариант'};
export function Results({report}:{report:Report}){
    return <><div class="spread heading"><h1>Разбор работы</h1><a href="#tests">Все работы →</a></div>
        <div class="split">
            <section class="box"><h2>{modes[report.kind]}</h2><p>{report.right.length} из {report.ids.length} верно · {date(report.date)}</p>
                <p>Проверьте пропуски и ошибки. Они добавлены в очередь повторения.</p>
                <a class="primary" href="#review">К повторению <Icon id="arrow"/></a>
            </section>
            <section class="box">{report.ids.map(id=>{
                const t=byId.get(id);
                return t&&<details><summary><span class={report.right.includes(id)?'green':'amber'}>{report.right.includes(id)?'✓':'×'} №{t.topic}</span> · {t.title}</summary>
                    <p>{t.text}</p><FileLink file={t.file}/><p>Ваш ответ: {report.answers[id]||'Пропуск'} · Верный: {t.answer}</p>
                    <Steps rows={t.solution}/><a href={'#task/'+id}>Решить ещё раз →</a></details>;
            })}</section>
        </div></>;
}
export function Tests({d,save,busy,finish}:{d:Data;save:()=>void;busy:boolean;finish:()=>void}){
    const run=d.run;
    const [now,setNow]=useState(Date.now);
    const [confirm,setConfirm]=useState(false);
    useEffect(()=>{
        if(!run)return;
        const id=setInterval(()=>setNow(Date.now()),1000);
        return ()=>clearInterval(id);
    },[run]);
    if(!run)return <><h1>Проверка знаний</h1><div class="split">
        {(['diagnosis','exam'] as const).map(kind=><section class="box">
            <div class="tag">{kind==='exam'?'27 задач · 235 минут':'5 задач · 15 минут'}</div>
            <h2>{modes[kind]}</h2><p>{kind==='exam'?'По одной задаче каждого номера. Понадобятся файлы и рабочие программы.':'Короткий срез по номерам 2, 5, 8, 11 и 14 для настройки плана.'}</p>
            <button class="primary" onClick={()=>{d.run=start(kind);save()}}>Начать <Icon id="arrow"/></button>
        </section>)}</div>
        <p>Авторские подборки из банка Kimi. При повторном прохождении задания те же. Таймер не останавливается при выходе. Каждый верный ответ даёт один зачёт внутри работы.</p>
        <div class="box"><h2>История работ</h2>{!d.reports.length&&<p>Здесь появятся результаты и разборы ваших работ.</p>}
            {d.reports.map(r=><a class="taskline" href={'#result/'+r.date}><div>{modes[r.kind]} · {date(r.date)}</div>{r.right.length} / {r.ids.length} <Icon id="arrow"/></a>)}</div>
        </>;
    const t=byId.get(run.ids[run.pos])!;
    const seconds=Math.max(0,Math.ceil((run.end-now)/1000));
    const filled=run.ids.filter(id=>run.answers[id]?.trim()).length;
    const update=(s:string)=>{if(Date.now()<run.end){run.answers[t.id]=s;save()}};
    return <><div class="heading spread"><h1>{modes[run.kind]}</h1><b class={seconds<60?'amber':'green'}>{seconds?duration(seconds):'Время вышло'}</b></div>
        <div class="split"><section class="box statement">
        <span class="tag">№{t.topic} · {title(t.topic)}</span><h2>{t.title}</h2><p class="prompt">{t.text}</p><FileLink file={t.file}/>
        <label for="examanswer">Ваш ответ</label>
        <textarea id="examanswer" rows={2} placeholder="Несколько значений вводите через пробел" disabled={!seconds||busy} value={run.answers[t.id]??''} maxLength={160} onInput={e=>update(e.currentTarget.value)}/>
        <div class="spread"><button disabled={!run.pos||busy} onClick={()=>{run.pos--;save()}}>← Назад</button>
        <button disabled={busy||run.pos===run.ids.length-1} onClick={()=>{run.pos++;save()}}>Далее →</button></div></section>
        <section class="box"><h2>Ответы · {filled}/{run.ids.length}</h2>
        <div class="gridnums">{run.ids.map((id,j)=><button class={run.answers[id]?.trim()?'solved':''} aria-current={j===run.pos?'step':undefined} onClick={()=>{run.pos=j;save()}}>{j+1}</button>)}</div>
        <p>Ответы сохраняются на этом устройстве. После окончания времени изменения закрываются.</p>
        {confirm||!seconds?<><p>Пропущено: {run.ids.length-filled}. Завершить работу?</p><div class="pills"><button class="primary" disabled={busy} onClick={finish}>Завершить и проверить</button>
        {!!seconds&&<button disabled={busy} onClick={()=>setConfirm(false)}>Отмена</button>}</div></>:<button class="primary" onClick={()=>setConfirm(true)}>Сдать работу</button>}</section></div></>;
}
