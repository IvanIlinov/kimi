import {useState} from 'preact/hooks';
import {exercises,day,date,route,topics,title,topicTasks,byId} from './model';
import type {Data} from './model';
import {Icon,Bar,TaskLink,Lessons,Theory} from './widgets';

function Week({d}:{d:Data}){
    const days=Array.from({length:7},(_,i)=>{
        const cur=new Date();cur.setDate(cur.getDate()-6+i);
        const count=new Set(d.log.filter(a=>a.ok&&day(a.at)===cur.toDateString()).map(a=>a.id)).size;
        return {cur,count};
    });
    const max=Math.max(d.goal,...days.map(x=>x.count));
    return <div class="week">{days.map(({cur,count})=><div title={date(+cur)+' · '+count}>
        <small>{count}</small><div><i style={{height:count/max*100+'%'}}/></div><small>{cur.toLocaleDateString('ru-RU',{weekday:'short'})}</small></div>)}</div>;
}

export function Today({d}:{d:Data}){
    const now=Date.now();
    const {plan,due}=route(d,now);
    const solved=new Set(d.log.filter(a=>a.ok&&day(a.at)===day(now)).map(a=>a.id)).size;
    const next=plan[0];
    const left=Math.max(0,d.goal-solved);
    const list=plan.slice(0,Math.min(5,left||3));
    const pct=Math.min(100,Math.round(solved/d.goal*100));
    return <>
        <div class="heading spread"><h1>План на сегодня</h1><a href="#account">Настроить цель →</a></div>
        <div class="split">
        <section class="box route">
            <div class="spread"><h2>{left?'Маршрут дня':'Цель выполнена'}</h2><small>{due.length} к повторению</small></div>
            {list.length?list.map((t,i)=><TaskLink t={t} d={d} caption={(due.includes(t)?'Повторение':i===0?'Начать здесь':'Практика')+' · '+title(t.topic)}/>):<p>Все задачи решены. Возвращайтесь к следующему повторению.</p>}
            {next?<a class="primary" href={'#task/'+next.id}>{left?d.log.length?'Продолжить':'Начать занятие':'Ещё одна задача'} <Icon id="arrow"/></a>:<a href="#review">Расписание повторений →</a>}
        </section>
        <div class="stack">
            <section class="box"><div class="goal"><div class="ring" style={{background:'conic-gradient(#bcf584 '+pct+'%, #303841 0)'}}><b>{pct}%</b></div>
                <div><small>Дневная цель</small><h2>{solved} из {d.goal} задач</h2><small>Разные задачи за день</small></div></div>
                <Week d={d}/><a href="#stats">Весь прогресс →</a></section>
            <section class="box callout"><div class="tag">{d.run?'Идёт работа':!d.reports.length?'Рекомендуем':'Самопроверка'}</div>
            <h2>{d.run?'Вернуться к работе':!d.reports.length?'Проверить свой уровень':'Пробный вариант'}</h2>
            <p>{d.run?'Таймер продолжает идти.':!d.reports.length?'5 задач за 15 минут. Ошибки помогут выбрать следующие задания.':'Проверьте себя на всех 27 номерах.'}</p>
            <a href="#tests">{d.run?'Продолжить':'К проверке знаний'} →</a></section>
        </div></div>
        <div class="spread sectiontitle"><h2>Интерактивные тренажёры</h2></div>
        <div class="split">{[['focus','Python','Трассировка цикла'],['notebook','Логика','Таблицы истинности']].map(([id,k,v])=>
            <a class="box taskline" href={'/lab/'+id+'.html'} target="_blank" rel="noopener"><span class="badge c1">{id==='focus'?'{ }':'∧'}</span><div><strong>{v}</strong><small>{k} · Отдельная практика без зачёта</small></div>↗</a>)}</div>
    </>;
}
export function Library({d}:{d:Data}){
    const [q,setQ]=useState('');
    const [filter,setFilter]=useState('Все');
    const text=q.trim().toLowerCase().replace(/^№/,'');
    const items=exercises.filter(t=>(/^\d+$/.test(text)?String(t.topic)===text:[title(t.topic),t.title,t.type].join(' ').toLowerCase().includes(text))
        &&(filter==='Все'||(filter==='С файлами'?t.file:filter==='Избранное'?d.marks.includes(t.id):!d.solved.includes(t.id))));
    return <><div class="heading spread"><h1>Банк заданий</h1><small>Найдено: {items.length} из {exercises.length}</small></div>
        <div class="spread filters"><input type="search" aria-label="Поиск задач" placeholder="Номер, тема или название" value={q} onInput={e=>setQ(e.currentTarget.value)}/>
            <div class="pills">{['Все','Не решены','С файлами','Избранное'].map(x=><button aria-pressed={x===filter} onClick={()=>setFilter(x)}>{x}</button>)}</div></div>
        {!items.length?<p>{filter==='Избранное'?'Нажмите «Сохранить» в задаче, чтобы вернуться к ней здесь.':'По этому запросу задач нет.'}</p>:
        filter!=='Все'||text?<section class="box">{items.map(t=><TaskLink d={d} t={t}/>)}</section>:
        <div class="catalog">{topics.map(n=>{
            const tasks=topicTasks(n),count=tasks.filter(t=>d.solved.includes(t.id)).length;
            return <a class="box" href={'#topic/'+n}><div class="spread"><span class={'badge c'+n%4}>{String(n).padStart(2,'0')}</span>
                <small>{count}/{tasks.length} решено</small></div><h3>{title(n)}</h3><Bar n={count} total={tasks.length}/></a>;
        })}</div>}</>;
}
export function Topic({n,d}:{n:number;d:Data}){
    const [tab,setTab]=useState('Практика');
    return <><div class="heading spread"><h1>№{n} · {title(n)}</h1><a href="#library">Все темы →</a></div>
        <div class="pills">{['Практика','Теория','Разборы'].map(v=><button aria-pressed={tab===v} onClick={()=>setTab(v)}>{v}</button>)}</div>
        <section class="box">{tab==='Практика'?topicTasks(n).map(t=><TaskLink t={t} d={d}/>):tab==='Теория'?<Theory n={n}/>:<Lessons n={n}/>}</section></>;
}
export function Review({d}:{d:Data}){
    const now=Date.now();
    const {due}=route(d,now);
    const later=exercises.filter(t=>d.status[t.id]?.due>now).sort((a,b)=>d.status[a.id].due-d.status[b.id].due);
    return <><h1>Повторение</h1><div class="split"><section class="box"><h2>На очереди · {due.length}</h2>
        {due.length?<><a class="primary" href={'#task/'+due[0].id}>Начать повторение <Icon id="arrow"/></a>
        {due.map(t=><TaskLink d={d} t={t}/>)}</>:<><p>Сейчас повторять нечего. Ошибки и пропуски появятся здесь сразу после проверки.</p><a href="#library">Выбрать тему →</a></>}
        </section><section class="box"><h2>Следующие повторения</h2><p>После верного ответа возвращаем задачу через 1, 3, 7, 14 и 30 дней. Если ошиблись, интервал начинается заново.</p>
        {later.map(t=><TaskLink t={t} d={d} caption={date(d.status[t.id].due)+' · '+title(t.topic)}/>)}</section></div></>;
}
export function Stats({d}:{d:Data}){
    const hits=d.log.filter(a=>a.ok).length;
    return <><h1>Мой прогресс</h1><div class="catalog">
        {[['Решено в банке',d.solved.length+' / '+exercises.length],['Точность',d.log.length?Math.round(100*hits/d.log.length)+'%':'—'],['Дней занятий',new Set(d.log.map(a=>day(a.at))).size]].map(([label,v])=>
            <section class="box"><small>{label}</small><h2>{v}</h2></section>)}</div>
        <p>Точность учитывает все проверенные ответы и пропуски в работах на этом устройстве. В банке каждая решённая задача считается один раз.</p>
        <div class="split"><section class="box"><h2>Последние 7 дней</h2><Week d={d}/>
            <h3>Темы с ошибками</h3>{route(d,Date.now()).due.filter(t=>d.status[t.id].error).map(t=><TaskLink d={d} t={t}/>)}
            {!Object.values(d.status).some(s=>s.error)&&<p>Нет неразобранных ошибок.</p>}</section>
        <section class="box"><h2>Последние попытки</h2>{d.log.length?d.log.slice(-10).reverse().map(a=>{
            const t=byId.get(a.id);return t&&<a class="taskline" href={'#task/'+a.id}><div>{t.title}<small>{date(a.at)} · №{t.topic}</small></div><span class={a.ok?'green':'amber'}>{a.ok?'Верно':'Ошибка'}</span></a>;
        }):<p>Решите первую задачу, чтобы увидеть статистику.</p>}</section></div></>;
}
