import {Orbit} from './Orbit';
import {useState} from 'preact/hooks';
import {exercises,day,date,route,topics,title,topicTasks,byId} from './model';
import type {Data} from './model';
import {Icon,Bar,TaskLink,Lessons,Theory,TopicBadge} from './widgets';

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
    const complete=!left||!next;
    const list=plan.slice(1,Math.min(5,left));
    const review=due.length>0;
    return <>
        <div class="spread heading"><h1>План на сегодня</h1>
            <a class="quiet" aria-label="Настроить дневную цель" href="#account"><Icon id="tune"/>Настроить</a></div>
        <section class="lead">
            <Orbit goal={d.goal} solved={solved}/>
            <div class="leadcopy">
                <div class="tag"><span class="beacon"/>{complete?'Итоги дня':review?'Повторение':d.last===next.id?'Продолжаем':'Практика'}
                    {!complete&&<span class="subject">№{next.topic} · {title(next.topic)}</span>}
                </div>
                <h2>{complete?(!left?'Дневная цель достигнута':'Все задачи решены'):next.title}</h2>
                <p>{complete?'Посмотрите, какие темы уже освоены и что стоит повторить.':review?
                    (d.status[next.id].error?'Попробуйте ещё раз. Если понадобится помощь, под задачей есть разбор.':'Пора закрепить материал. Вспомните решение без подсказки.'):
                    next.type}</p>
                <a class="primary" href={complete?'#stats':'#task/'+next.id+'/plan'}>
                    {complete?'Посмотреть прогресс':review?'Повторить задачу':d.last===next.id?'Продолжить решение':'Решить задачу'} <Icon id="arrow"/>
                </a>
            </div>
        </section>
        <div class="split under">
            <section>
                <h2>{complete?'Дополнительная практика':list.length?'Дальше по плану':'После занятия'}</h2>
                {complete&&next?<TaskLink t={next} d={d} flow="plan"/>:list.length?list.map(t=>
                    <TaskLink t={t} d={d} flow="plan" caption={(due.includes(t)?'Повторение':'Практика')+' · '+title(t.topic)}/>):
                    <a class="taskline" href="#review">Посмотреть расписание повторений →</a>}
            </section>
            <section class="goalcard">
                <a href="#stats" class="daily">
                    <div class="goalring" style={{'--arc':Math.min(solved/d.goal,1)*360+'deg'}}><Icon id={solved>=d.goal?'check':'target'}/></div>
                    <div><small>Дневная цель</small><strong>{solved} <span>/ {d.goal} задач</span></strong></div>
                    <Icon id="arrow"/>
                </a>
                <a class="taskline" href="#tests"><span class="miniicon"><Icon id="tests"/></span><div><strong>{d.reports.length?'Пробный вариант':'Входная диагностика'}</strong>
                    <small>{d.reports.length?'27 заданий · 235 минут':'5 задач · 15 минут'}</small></div><Icon id="arrow"/></a>
                <details><summary>Интерактивные тренажёры</summary>
                    {[['focus','Трассировка цикла'],['notebook','Таблицы истинности']].map(([id,v])=>
                        <a class="taskline" href={'/lab/'+id+'.html'} target="_blank" rel="noopener"><div>{v}<small>Без зачёта в дневную цель</small></div>↗</a>)}
                </details>
            </section>
        </div>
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
        <div class="catalog bank">{topics.map(n=>{
            const tasks=topicTasks(n),count=tasks.filter(t=>d.solved.includes(t.id)).length;
            return <a class="box" href={'#topic/'+n}><div class="spread"><TopicBadge n={n}/>
                <small>{count}/{tasks.length} решено</small></div><h3>{title(n)}</h3><Bar n={count} total={tasks.length}/></a>;
        })}</div>}</>;
}
export function Topic({n,d}:{n:number;d:Data}){
    const [tab,setTab]=useState('Практика');
    const tasks=topicTasks(n);
    const next=tasks.find(t=>d.status[t.id]?.error)??tasks.find(t=>!d.solved.includes(t.id));
    return <><div class="heading spread"><h1>№{n} · {title(n)}</h1><a href="#library">Все темы →</a></div>
        <div class="pills">{['Практика','Теория','Разборы'].map(v=><button aria-pressed={tab===v} onClick={()=>setTab(v)}>{v}</button>)}</div>
        {tab==='Практика'&&next&&<section class="box spread pick">
            <div><small>{d.status[next.id]?.error?'Исправьте ошибку':'Следующая задача'}</small><h2>{next.title}</h2></div>
            <a class="primary" href={'#task/'+next.id+'/topic'}>Решить задачу <Icon id="arrow"/></a>
        </section>}
        <section class="box">{tab==='Практика'?tasks.filter(t=>t!==next).map(t=><TaskLink t={t} d={d}/>):tab==='Теория'?<Theory n={n}/>:<Lessons n={n}/>}</section></>;
}
export function Review({d}:{d:Data}){
    const now=Date.now();
    const {due}=route(d,now);
    const later=exercises.filter(t=>d.status[t.id]?.due>now).sort((a,b)=>d.status[a.id].due-d.status[b.id].due);
    return <><h1>Повторение</h1><div class="split hierarchy"><section class="box"><h2>На очереди · {due.length}</h2>
        {due.length?<><a class="primary" href={'#task/'+due[0].id+'/review'}>Начать повторение <Icon id="arrow"/></a>
        {due.map(t=><TaskLink d={d} t={t} flow="review"/>)}</>:<><p>Сейчас повторять нечего. Ошибки и пропуски появятся здесь сразу после проверки.</p><a class="primary" href="#home">К плану дня →</a></>}
        </section><section class="box"><h2>Следующие повторения</h2><p>После верного ответа возвращаем задачу через 1, 3, 7, 14 и 30 дней. Если ошиблись, интервал начинается заново.</p>
        {later.map(t=><TaskLink t={t} d={d} caption={date(d.status[t.id].due)+' · '+title(t.topic)}/>)}</section></div></>;
}
export function Stats({d}:{d:Data}){
    const hits=d.log.filter(a=>a.ok).length;
    return <><h1>Мой прогресс</h1>
        <section class="box metrics"><div><h2>Задачи за 7 дней</h2><Week d={d}/></div>
        <div>
        {[['Решено в банке',d.solved.length+' / '+exercises.length],['Точность',d.log.length?Math.round(100*hits/d.log.length)+'%':'—'],['Дней занятий',new Set(d.log.map(a=>day(a.at))).size]].map(([label,v])=>
            <div class="spread kw-value"><small>{label}</small><b>{v}</b></div>)}
        <a class="primary" href={route(d,Date.now()).due.length?'#review':'#home'}>{route(d,Date.now()).due.length?'К повторению':'К плану дня'} <Icon id="arrow"/></a></div></section>
        <details><summary>Как считаются показатели</summary><p>Точность учитывает все проверенные ответы и пропуски в работах на этом устройстве. В банке каждая решённая задача считается один раз.</p></details>
        <div class="split under"><section><h2>Задачи с ошибками</h2>{route(d,Date.now()).due.filter(t=>d.status[t.id].error).map(t=><TaskLink d={d} t={t}/>)}
            {!Object.values(d.status).some(s=>s.error)&&<p>Нет неразобранных ошибок.</p>}</section>
        <section><h2>Последние попытки</h2>{d.log.length?d.log.slice(-10).reverse().map(a=>{
            const t=byId.get(a.id);return t&&<a class="taskline" href={'#task/'+a.id}><div>{t.title}<small>{date(a.at)} · №{t.topic}</small></div><span class={a.ok?'green':'amber'}>{a.ok?'Верно':'Ошибка'}</span></a>;
        }):<p>Решите первую задачу, чтобы увидеть статистику.</p>}</section></div></>;
}
