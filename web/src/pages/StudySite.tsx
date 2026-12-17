import { useState } from 'preact/hooks';
import { topic11 } from '../../demos/study-home/topic-11.js';
import '../styles/study-site.css';

const { tasks, workedExamples, cheatSections } = topic11;
const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '') + '/api/study/';
const localKey = 'kimi.practice.11.v1';
type State = { name?: string; solved: number[]; correct?: boolean };
function local(): State {
    try {
        const ids = JSON.parse(localStorage.getItem(localKey) || '[]');
        if (Array.isArray(ids)) return { solved: tasks.flatMap((t, i) => ids.includes(t.id) ? [i] : []) };
    } catch { /* Storage may be disabled in a private browser. */ }
    return { solved: [] };
}
function next(solved: number[]) {
    return Math.max(0, tasks.findIndex((_, i) => !solved.includes(i)));
}
function Steps({ rows }: { rows: string[][] }) {
    return <ol>{rows.map(([question, formula, note]) => <li>
        <b>{question}</b><div>{formula}</div>{note && <small>{note}</small>}
    </li>)}</ol>;
}

export function StudySite() {
    const [state, setState] = useState(local);
    const [index, setIndex] = useState(() => next(state.solved));
    const [token, setToken] = useState('');
    const [login, setLogin] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [tab, setTab] = useState(0);
    const [answer, setAnswer] = useState('');
    const [correct, setCorrect] = useState<boolean>();
    const task = tasks[index];
    const total = state.solved.length;
    const complete = total === tasks.length;

    function choose(i: number) {
        setIndex(i);
        setTab(0);
        setAnswer('');
        setCorrect(undefined);
        setError('');
    }
    function reset() {
        const data = local();
        setToken('');
        setState(data);
        choose(next(data.solved));
    }
    async function request(action: string, body = {}) {
        const response = await fetch(base + action, {
            method: 'POST', signal: AbortSignal.timeout(12000),
            headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
            body: JSON.stringify(body),
        });
        const data = await response.json();
        if (!response.ok) {
            if (token && [401, 403].includes(response.status)) reset();
            throw new Error(data.error || 'Ошибка сервера');
        }
        return data;
    }
    async function run(fn: () => Promise<void>) {
        if (busy) return;
        setBusy(true);
        setError('');
        try { await fn(); }
        catch (e) { setError(e instanceof Error && e.name === 'Error' ? e.message : 'Нет связи с сервером. Попробуйте ещё раз.'); }
        finally { setBusy(false); }
    }
    async function check() {
        if (token) {
            const result: State = await request('answer', { n: index, answer });
            setState(result);
            setCorrect(result.correct);
        } else {
            const ok = answer.trim() === task.answer;
            setCorrect(ok);
            if (ok && !state.solved.includes(index)) {
                const solved = [...state.solved, index];
                setState({ solved });
                try { localStorage.setItem(localKey, JSON.stringify(solved.map(i => tasks[i].id))); }
                catch { setError('Браузер запретил сохранение. Результат доступен до закрытия страницы.'); }
            }
        }
    }

    return <div class="ks"><main>
        <header><strong><i>K</i> Kimi</strong><span>ЕГЭ · Информатика</span>
            <button disabled={busy} onClick={() => token ? run(async () => {
                try { await request('logout'); } finally { reset(); }
            }) : setLogin(!login)}>{token ? 'Выйти' : login ? 'Закрыть' : 'Войти'}</button>
        </header>
        {login && <form class="ks-login" onSubmit={e => {
            e.preventDefault();
            const code = String(new FormData(e.currentTarget).get('code'));
            void run(async () => {
                const result = await request('login', { code });
                setToken(result.token);
                setState(result);
                choose(next(result.solved));
                setLogin(false);
            });
        }}>
            <b>Синхронизация с Telegram</b>
            <p>Отправьте /site <a href="https://t.me/rin_progress_bot" target="_blank" rel="noopener noreferrer">тестовому боту</a> в личном чате. Код действует 5 минут. После обновления страницы нужно войти заново. Локальные решения хранятся отдельно.</p>
            <input name="code" aria-label="Одноразовый код" placeholder="Одноразовый код" required autoComplete="off" disabled={busy}/>
            <button class="ks-action" disabled={busy}>Подключить</button>
        </form>}
        {error && <p role="alert">{error}</p>}
        <section class="ks-hero"><b>ЗАДАНИЕ 11</b><h1>{topic11.title}</h1>
            <span>{tasks.length} задач · {workedExamples.length} примеров с разбором</span>
            <svg viewBox="0 0 240 120" aria-hidden="true">{[0,1].map(n =>
                <g transform={`translate(${n*86+26} 8) skewX(-12)`}>{['011','111','011','011','011','011','1111'].map((row,y) =>
                    row.split('').map((v,x) => v==='1' && <rect x={x*15} y={y*15} width="13" height="13" rx="3" opacity={1-y*.09}/>))}</g>)}</svg>
        </section>
        <div class="ks-columns">
            <section class="ks-work">
                <nav>{['Практика','Разборы','Шпаргалка'].map((title,i) =>
                    <button disabled={busy} aria-pressed={tab===i} onClick={() => setTab(i)}>{title}</button>)}</nav>
                {tab===0 ? <article key={index}>
                    <small>Задача {index+1} из {tasks.length}  ·  {task.type}</small>
                    <h2>{task.title}</h2><p>{task.text}</p>
                    <form onSubmit={e => { e.preventDefault(); void run(check); }}>
                        <input required inputMode="numeric" pattern="[0-9]+" aria-label="Ответ" placeholder="Ваш ответ" value={answer}
                            disabled={busy} onInput={e => { setAnswer(e.currentTarget.value); setCorrect(undefined); }}/>
                        <button class="ks-action" disabled={busy}>Проверить</button>
                    </form>
                    <div aria-live="polite">{correct !== undefined && <p class={correct ? 'ks-ok' : 'ks-warn'}>
                        {correct ? complete ? 'Верно! Решены все задачи.' : 'Верно! Задача решена.' : 'Пока неверно. Проверьте единицы и округление.'}
                    </p>}</div>
                    <details><summary>Показать решение</summary><Steps rows={task.solution}/><b>Ответ — {task.answer}</b></details>
                    <button class="ks-next" disabled={busy} onClick={() => choose(correct && !complete ? next(state.solved) : (index+1)%tasks.length)}>
                        {correct && !complete ? 'К нерешённой задаче' : index===tasks.length-1 ? 'К первой задаче' : 'Следующая задача'} →</button>
                </article> : tab===1 ? workedExamples.map(item => <details key={item.title}>
                    <summary>{item.title}</summary><p>{item.text}</p><Steps rows={item.solution}/><b>Ответ — {item.answer}</b>
                </details>) : cheatSections.map(section => <details key={section.title} open>
                    <summary>{section.title}</summary><Steps rows={section.steps}/></details>)}
            </section>
            <aside><b>{state.name || 'Мой прогресс'}</b><h2>{total} <small>из {tasks.length} решено</small></h2>
                <progress value={total} max={tasks.length}/>
                <div class="ks-grid">{tasks.map((t,i) => <button title={t.title} disabled={busy} aria-current={index===i && tab===0}
                    aria-label={`Задача ${i+1}${state.solved.includes(i) ? ', решена' : ''}`}
                    class={state.solved.includes(i) ? 'ks-done' : ''} onClick={() => choose(i)}>{i+1}</button>)}</div>
                <small>{token ? 'Результаты сохраняются в профиле Kimi. Повторное решение не увеличивает счётчик.' : 'Прогресс сохраняется в этом браузере. Войдите до начала практики, чтобы учитывать задачи в Telegram.'}</small>
            </aside>
        </div>
    </main></div>;
}
