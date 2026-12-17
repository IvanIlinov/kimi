import { useEffect, useRef, useState } from 'preact/hooks';
import { createDemoSnapshot, mountStudyHome } from '../../demos/study-home/study.js';
import type { StudyService, StudySnapshot } from '../../demos/study-home/study.js';
import demoHtml from '../../demos/study-home/index.html?raw';
import demoStyles from '../../demos/study-home/study.css?inline';
import graphiteStyles from '../../demos/study-home/production-theme.css?inline';
import { api } from '../api/client';
import type { Arena, Profile, SelfData, Week } from '../api/types';
import { useBackButton } from '../lib/telegram';
import { normalizeName } from '../../../src/names';
import { Empty, Loading, Screen } from '../components/ui';

const template = demoHtml.slice(demoHtml.indexOf('<body>') + '<body>'.length, demoHtml.indexOf('</body>'));
const theme = demoStyles.replaceAll(':root', ':host') + graphiteStyles
    .replaceAll(':root[data-design="2"]', ':host')
    .replaceAll('[data-design="2"]', ':host');

const STATUS = { todo: 0, learning: 1, done: 2, reinforced: 3 };

function snapshot(person: Profile, self: SelfData): StudySnapshot {
    return {
        profile: {
            name: person.name,
            standing: person.standing,
            solved: self.tasksTotal,
            week: self.tasksWeek,
            exam: self.exam,
            examMax: self.limits.exam,
            weekGoal: self.limits.week,
            weekActivity: self.weekActivity,
        },
        statuses: self.topics.map(status => STATUS[status]),
    };
}

interface Props {
    personId: number | null;
    canEdit: boolean;
    canEditProfile: boolean;
    simulateEdits: boolean;
    onAdmin?: () => void;
    onExit?: () => void;
}

export function StagingStudyHome({ personId, canEdit, canEditProfile, simulateEdits, onAdmin, onExit }: Props) {
    const host = useRef<HTMLDivElement>(null);
    const mounted = useRef<ReturnType<typeof mountStudyHome>>();
    const actions = useRef({ onAdmin, onExit });
    actions.current = { onAdmin, onExit };
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [attempt, setAttempt] = useState(0);

    useBackButton(() => {
        if (!mounted.current?.back()) actions.current.onExit?.();
    });

    useEffect(() => {
        const container = host.current!;
        const shadow = container.shadowRoot ?? container.attachShadow({ mode: 'open' });
        let active = true;

        async function open() {
            setError('');
            setLoading(true);
            const [person, self, settings] = await (personId === null
                ? Promise.resolve([null, null, null] as const)
                : Promise.all([
                    api<Profile>('/api/profile/me'),
                    api<SelfData>('/api/self'),
                    api<{ name: string; start: string }>('/api/self/profile').catch(() => null),
                ]));
            if (!active) return;
            const data = person && self ? snapshot(person, self) : null;
            // Start the preview from the demo counters on every launch.
            const simulated = simulateEdits ? createDemoSnapshot() : null;
            if (simulated && data) simulated.profile.name = data.profile.name;
            const initial = simulated ?? data;
            const stylesheet = document.createElement('style');
            stylesheet.textContent = theme;
            const content = document.createElement('template');
            content.innerHTML = template;
            const settingsActions = document.createElement('div');
            settingsActions.className = 'study-account-actions';
            const controls = [
                ['Управление', actions.current.onAdmin],
                [canEditProfile ? 'Мой прогресс' : 'Вернуться в рейтинг', actions.current.onExit],
            ] as const;
            for (const [label, run] of controls) {
                if (!run) continue;
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'settings-save';
                button.textContent = label;
                button.addEventListener('click', run);
                settingsActions.append(button);
            }
            if (!person) {
                const text = document.createElement('p');
                text.textContent = actions.current.onAdmin ? 'Режим администратора' : 'Гостевой режим';
                settingsActions.prepend(text);
            }

            async function write(path: string, body?: object) {
                if (!person || !canEdit) throw new Error('Изменения недоступны');
                const next = await api<SelfData>(path, { method: 'POST', body });
                // The mutation already succeeded. A transient profile read must not ask the user to repeat it.
                const refreshed = await api<Profile>('/api/profile/me').catch(() => person!);
                return snapshot(refreshed, next);
            }

            const service: StudyService = {
                profile: initial ? { ...initial.profile, ...settings } : null,
                statuses: initial?.statuses,
                canEdit: canEdit || simulated !== null,
                canEditDays: canEditProfile || simulated !== null,
                canEditProfile: simulated !== null || (canEditProfile && settings !== null),
                async saveProfile(name, start) {
                    if (simulated) {
                        const profile = { name: normalizeName(name), start };
                        Object.assign(simulated.profile, profile);
                        return profile;
                    }
                    return api('/api/self/profile', { method: 'POST', body: { name, start } });
                },
                startAtRanking: personId === null && !actions.current.onAdmin,
                settingsActions,
                async ranking(period) {
                    if (period === 'week') {
                        const { rows } = await api<Week>('/api/week');
                        return rows.map(row => ({
                            id: row.id, name: row.name, current: row.id === personId,
                            week: row.tasks, goal: data?.profile.weekGoal,
                        }));
                    }
                    const { rows } = await api<Arena>('/api/arena?mode=global');
                    return rows.map(row => ({ id: row.id, name: row.name, current: row.id === personId, progress: row.pct }));
                },
                async player(id) {
                    const result = await api<Profile>(`/api/profile/${id}`);
                    return { studied: result.totals.topics, solved: result.totals.tasks, exam: result.totals.exam };
                },
                async addTasks(amount, day) {
                    if (!simulated) return write('/api/self/tasks', { amount, day });
                    const { profile } = simulated;
                    const activity = profile.weekActivity;
                    const index = day === undefined ? activity?.today : (day - (activity?.start ?? 0)) / 86_400_000;
                    if (day !== undefined && amount < 0 && (!activity || index === undefined || activity.days[index] <= 0)) {
                        throw new Error('За этот день нет задач для вычитания');
                    }
                    if (profile.solved + amount < 0) throw new Error('Всего задач не может стать меньше нуля');
                    profile.solved += amount;
                    profile.week += amount;
                    if (activity && index !== undefined) activity.days[index] += amount;
                    return simulated;
                },
                async setExam(value) {
                    if (!simulated) return write('/api/self/exam', { value });
                    simulated.profile.exam = value;
                    return simulated;
                },
                async cycleTopic(topic) {
                    if (!simulated) return write(`/api/self/topics/${topic}/cycle`);
                    simulated.statuses[topic - 1] = (simulated.statuses[topic - 1] + 1) % 4;
                    return simulated;
                },
            };

            shadow.replaceChildren(stylesheet, content.content);
            mounted.current = mountStudyHome(shadow, service);
            setLoading(false);
        }

        void open().catch((cause: Error) => {
            if (active) {
                shadow.replaceChildren();
                setError(cause.message);
                setLoading(false);
            }
        });

        return () => {
            active = false;
            mounted.current?.close();
            mounted.current = undefined;
            shadow.replaceChildren();
        };
    }, [personId, canEdit, canEditProfile, simulateEdits, attempt]);

    return (
        <>
            {(loading || error) && <Screen title="Арена">
                {error ? <><Empty text={error} /><button class="chip" onClick={() => setAttempt(attempt + 1)}>Повторить</button></> : <Loading />}
                {onExit && <button class="chip" onClick={onExit}>Вернуться в рейтинг</button>}
                {onAdmin && <button class="chip" onClick={onAdmin}>Управление</button>}
            </Screen>}
            <div ref={host} class="study-live" hidden={loading || !!error} />
        </>
    );
}
