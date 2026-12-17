import {useEffect,useState} from 'preact/hooks';
import {checkTaskAnswer} from '../../demos/study-home/task-ui.js';
import {byId,key,record,restore,topicTasks,topics,day,route} from '../study/model';

import {Icon,Timer,Practice} from '../study/widgets';
import {Tests,Results} from '../study/exam';
import {Today,Library,Topic,Stats,Review} from '../study/screens';
import '../styles/workspace.css';

type Account={studentId:number; name:string; token:string; completed:string[]; results?:boolean[]};
const endpoint=(import.meta.env.VITE_API_URL??'').replace(/\/$/,'')+'/api/study/';
const nav=[['home','Сегодня'],['library','Задания'],['review','Повторение'],['tests','Пробники'],['stats','Прогресс'],['account','Профиль']] as const;
const sessionKey='kimi.study.session';
function storedToken(){
    try{return sessionStorage.getItem(sessionKey)||''}catch{return ''}
}
async function request(action:string,body:object,token=''):Promise<Account>{
    const res=await fetch(endpoint+action,{method:'POST',signal:AbortSignal.timeout(15000),headers:{
        'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})
    },body:JSON.stringify(body)});
    const data=await res.json();
    if(!res.ok)throw new Error(data.error||'Ошибка сервера');
    return data;
}
const errorText=(e:unknown)=>e instanceof Error&&e.name==='Error'?e.message:'Нет связи с сервером. Повторите попытку.';
function path(){return location.hash.slice(1)||'home'}
function go(dest:string){location.hash=dest}

function Logo(){
    return <a class="logo" href="#home" aria-label="Kimi · Сегодня">
            <svg viewBox="0 0 42 38" aria-hidden="true">
                <path d="M7 2H18L12 36H1Z M22 2H38L21 18 36 36H21L12 19Z"/>
            </svg>Kimi
        </a>;
}

export function StudySite(){
    const [page,setPage]=useState(path);
    const [account,setAccount]=useState<Account|null>(null);
    const [d,setData]=useState(()=>restore(0));
    const [error,setError]=useState('');
    const [warning,warn]=useState(false);
    const [busy,setBusy]=useState(false);
    const [loading,setLoading]=useState(()=>!!storedToken());
    const [name,id,source]=page.split('/');
    const flow=source==='review'||source==='plan'?source:'topic';
    const selected=({task:flow==='topic'?'library':flow==='plan'?'home':'review',topic:'library',result:'tests'} as Record<string,string>)[name]??name;
    const task=byId.get(id);
    const report=d.reports.find(r=>r.date===Number(id));
    function save(){
        try{localStorage.setItem(key(account?.studentId??0),JSON.stringify(d))}catch{warn(true)}
        setData({...d});
    }
    function enter(a:Account|null){
        try{
            if(a)sessionStorage.setItem(sessionKey,a.token);
            else sessionStorage.removeItem(sessionKey);
        }catch{warn(true)}
        const data=restore(a?.studentId??0);
        if(a)data.solved=a.completed;
        setAccount(a);setData(data);
    }
    useEffect(()=>{
        const token=storedToken();
        if(token)void request('state',{},token).then(a=>enter({...a,token})).catch(e=>{
            enter(null);setError(errorText(e));
        }).finally(()=>setLoading(false));
        function change(){setPage(path());document.querySelector('.surface')?.scrollTo(0,0)}
        window.addEventListener('hashchange',change);
        return ()=>window.removeEventListener('hashchange',change);
    },[]);
    useEffect(()=>{
        if(task&&name==='task'&&!loading){d.last=task.id;save()}
    },[page,loading,account]);
    async function perform<T,>(fn:()=>Promise<T>){
        if(busy)return;
        setBusy(true);setError('');
        try{return await fn()}catch(e){setError(errorText(e))}finally{setBusy(false)}
    }
    async function grade(entries:{taskId:string;answer:string}[]){
        const result=account?await request('answer',{entries},account.token):null;
        const answers=result?.results??entries.map(e=>checkTaskAnswer(byId.get(e.taskId)!,e.answer));
        if(result)d.solved=result.completed;
        entries.forEach((v,j)=>record(d,v.taskId,answers[j],Date.now()));
        return answers;
    }
    async function finish(){
        const run=d.run;
        if(!run)return;
        await perform(async()=>{
            const answers=await grade(run.ids.map(taskId=>({taskId,answer:run.answers[taskId]??''})));
            const date=Date.now();
            d.reports.unshift({...run,date,right:run.ids.filter((_,i)=>answers[i])});
            delete d.run;
            save();go('result/'+date);
        });
    }
    function profile(){
        return <><h1>Профиль</h1><div class="split hierarchy">
            <section class="box"><div class="tag">{account?'Ученик':'Локальный режим'}</div>
            <h2>{account?.name??'Занимайтесь без регистрации'}</h2>
            <p>{account?'Решённые задачи из банка учитываются в профиле Telegram.':'Сейчас прогресс хранится только в этом браузере. Для синхронизации отправьте /site в личный чат с '}
                {!account&&<a href="https://t.me/rin_progress_bot" target="_blank" rel="noopener noreferrer">тестовым ботом</a>}</p>
            {account?<button class="secondary" disabled={busy} onClick={()=>perform(async()=>{
                try{await request('logout',{},account.token)}finally{enter(null)}
            })}>Выйти из аккаунта</button>:<form onSubmit={e=>{
                e.preventDefault();const code=String(new FormData(e.currentTarget).get('code'));
                void perform(async()=>{enter(await request('login',{code}));go('home')});
            }}><label for="code">Одноразовый код ученика · 5 минут</label>
                <div class="inputrow"><input id="code" name="code" required autoComplete="off"/><button class="primary" disabled={busy}>Войти</button></div></form>}
            <details><summary>Где хранится прогресс?</summary><p>Локальные решения и профиль хранятся отдельно. Черновики, попытки, расписание повторений и история работ остаются в этом браузере для выбранного профиля.</p></details>
            </section>
            <section class="box"><h2>Дневная цель</h2><p>Сколько разных задач хотите решать за день?</p>
                <div class="pills">{[3,5,8,12,20].map(v=><button aria-pressed={v===d.goal} onClick={()=>{d.goal=v;save()}}>{v}</button>)}</div>
                <a href="#home">Открыть план →</a>
                <h3>Мои черновики</h3>{Object.entries(d.notes).filter(([id,text])=>text.trim()&&byId.has(id)).map(([id])=>
                <a class="taskline" href={'#task/'+id}>{byId.get(id)?.title} →</a>)}
                {!Object.values(d.notes).some(n=>n.trim())&&<p>Записи к задачам появятся здесь.</p>}
            </section></div></>;
    }
    function content(){
        if(loading)return <p>Открываем профиль…</p>;
        if(name==='account')return profile();
        if(name==='tests')return <Tests d={d} save={save} busy={busy} finish={finish}/>;

        if(d.run)return <section class="box"><h2>Работа ещё идёт</h2><p>До сдачи работы практика и разборы закрыты. Ответы сохранены, таймер продолжает идти.</p><a class="primary" href="#tests">Вернуться к работе</a></section>;
        if(name==='result'&&report)return <Results report={report} d={d}/>;
        if(name==='library')return <Library d={d}/>;
        if(name==='review')return <Review d={d}/>;
        if(name==='stats')return <Stats d={d}/>;
        if(name==='topic'&&topics.includes(Number(id)))return <Topic key={id} n={Number(id)} d={d}/>;
        if(name==='task'&&task){
            const now=Date.now();
            const {due,plan}=route(d,now);
            const today=new Set(d.log.filter(a=>a.ok&&day(a.at)===day(now)).map(a=>a.id));
            const list=topicTasks(task.topic);
            const offset=list.indexOf(task)+1;
            const queue=flow==='topic'?[...list.slice(offset),...list.slice(0,offset)].filter(t=>!d.solved.includes(t.id)||d.status[t.id]?.error)
                :flow==='review'?due:today.size>=d.goal?[]:plan;
            return <Practice key={page} flow={flow} t={task} d={d} save={save} busy={busy}
                next={queue.find(t=>t!==task)}
                submit={answer=>perform(async()=>{const [ok]=await grade([{taskId:id,answer}]);save();return ok})}/>;
        }
        return <Today d={d}/>;
    }
    const dateLabel=new Date().toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'long'});
    return <div class="kw">
    <header>
        <Logo/>
        <nav aria-label="Разделы">
            {nav.map(([dest,label])=><a href={'#'+dest} aria-current={selected===dest?'page':undefined}>
                <Icon id={dest}/><span>{label}</span>
            </a>)}
        </nav>
        <div class="course"><span class="beacon"/>ЕГЭ · Информатика</div>
    </header>
    <div class="surface">
        <div class="utility">
            <Logo/>
            <span class="todaydate">{dateLabel}</span>
            <div class="clockslot" hidden={!!d.run}><Timer/></div>
            <a class="identity" href="#account"><span>{account?.name??'Войти'}</span><Icon id="account"/></a>
        </div>
    <main class={'kw-'+name}>
        {warning&&<p role="alert">Браузер ограничил сохранение. Данные могут потеряться после закрытия.</p>}
        {error&&<div class="spread notice amber" role="alert">{error}<button onClick={()=>setError('')}>Закрыть</button></div>}
        {busy&&<small role="status">Обмен с сервером…</small>}
        {content()}
    </main></div></div>;
}
