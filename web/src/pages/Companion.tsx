import { useApi } from '../api/useApi';
import type { SelfData } from '../api/types';
import '../styles/study-site.css';

export function Companion({ open }: { open: (rank: boolean) => void }) {
    const { data, error, reload } = useApi<SelfData>('/api/self');
    const url = location.origin + '/';
    return <div class="ks"><main style={{maxWidth:540}}>
        <header><strong><i>K</i> Kimi</strong><button onClick={reload}>Обновить</button></header>
        {error && <p role="alert">{error}</p>}
        {data ? <section class="ks-hero">
            <b>ЦЕЛЬ НЕДЕЛИ</b><h1>{data.tasksWeek} из {data.limits.week} задач</h1>
            <progress value={Math.max(0,data.tasksWeek)} max={data.limits.week}/>
            <p>{data.tasksWeek >= data.limits.week ? 'План выполнен!' : 'До цели осталось: ' + (data.limits.week-data.tasksWeek)}</p>
            <span>Всего задач: {data.tasksTotal} · Закреплено тем: {data.topics.filter(t => t==='reinforced').length}</span>
        </section> : !error && <p>Загружаем прогресс…</p>}
        <section><small>ПРАКТИКА · №11</small><h2>Информационный объём</h2>
            <p>На компьютере откройте <a href={url} target="_blank" rel="noopener noreferrer">{location.hostname}</a>. Отправьте боту /site и введите код на сайте до начала практики.</p>
            <button class="ks-action" onClick={() => open(true)}>Рейтинг группы</button>
            <button class="ks-next" onClick={() => open(false)}>Задания и настройки →</button>
        </section>
    </main></div>;
}
