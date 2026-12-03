import { useEffect, useRef, useState } from 'preact/hooks';
import { topic11 } from '../../demos/study-home/topic-11.js';
import type { FormulaStep, StudyTask } from '../../demos/study-home/topic-11.js';
import { NavIcon } from '../components/NavIcon';
import { Card, Screen } from '../components/ui';

const MATERIALS = [
    ['cheat', 'Шпаргалка'],
    ['lesson', 'Обучение'],
    ['practice', 'Практика'],
] as const;

const TYPES = [...new Set(topic11.tasks.map(task => task.type))];

function FormulaChain({ steps }: { steps: FormulaStep[] }) {
    return (
        <ol class="study-chain">
            {steps.map(([label, formula, explanation], index) => (
                <li key={index}>
                    <strong>{label}</strong>
                    <span>{formula}</span>
                    {explanation && <small>{explanation}</small>}
                </li>
            ))}
        </ol>
    );
}

function PracticeProblem({ task, onClose }: { task: StudyTask; onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [feedback, setFeedback] = useState('');

    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    return (
        <dialog class="study-dialog" ref={dialog} onClose={onClose} aria-labelledby="study-problem-title">
            <form method="dialog" class="study-close">
                <button class="chip" aria-label="Закрыть"><NavIcon name="x" /></button>
            </form>
            <h2 id="study-problem-title">{task.title}</h2>
            <p>{task.text}</p>
            {task.encoding && <p class="muted">{task.encoding}</p>}
            <form class="study-answer-form" onSubmit={event => {
                event.preventDefault();
                const value = String(new FormData(event.currentTarget).get('answer') ?? '').trim();
                setFeedback(/^\d+$/.test(value) && Number(value) === Number(task.answer)
                    ? 'Верно!'
                    : 'Пока неверно. Попробуй ещё раз.');
            }}>
                <label for="study-answer">Ответ</label>
                <input id="study-answer" name="answer" inputMode="numeric" />
                <button class="chip primary">Проверить</button>
                <output aria-live="polite">{feedback}</output>
            </form>
            <details class="study-disclosure"><summary>Показать ответ</summary><p>{task.answer}</p></details>
            <details class="study-disclosure"><summary>Показать решение</summary><FormulaChain steps={task.solution} /></details>
        </dialog>
    );
}

export function StudyTopicPage({ onBack }: { onBack: () => void }) {
    const [material, setMaterial] = useState<typeof MATERIALS[number][0]>('cheat');
    const [type, setType] = useState<string | null>(null);
    const [task, setTask] = useState<StudyTask | null>(null);

    return (
        <Screen hideTitle title={`№11. ${topic11.title}`} className="study-topic">
            <header>
                <button class="chip study-back" type="button" onClick={onBack}><NavIcon name="arrow-left" />Задания</button>
                <h1 class="display">№11. {topic11.title}</h1>
            </header>
            <div class="study-switcher" role="group" aria-label="Материалы задания">
                {MATERIALS.map(([id, label]) => (
                    <button class={`chip ${material === id ? 'primary' : ''}`} type="button" key={id}
                        aria-pressed={material === id} onClick={() => setMaterial(id)}>{label}</button>
                ))}
            </div>
            <div class="study-scroll" key={material} tabIndex={0} aria-label={MATERIALS.find(([id]) => id === material)?.[1]}>
                {material === 'cheat' && topic11.cheatSections.map(({ title, steps }) => (
                    <Card class="study-section" key={title}><h2>{title}</h2><FormulaChain steps={steps} /></Card>
                ))}
                {material === 'lesson' && (
                    <Card class="study-section">
                        {topic11.lessons.map(({ title, prompt, steps }, index) => (
                            <details class="study-disclosure" key={title} open={index === 0}>
                                <summary>{title}</summary><p>{prompt}</p><FormulaChain steps={steps} />
                            </details>
                        ))}
                        <h2>Разобранные задачи</h2>
                        {TYPES.map(group => (
                            <details class="study-disclosure" key={group}>
                                <summary>{group}</summary>
                                {topic11.workedExamples.filter(example => example.type === group).map(example => (
                                    <details class="study-disclosure" key={example.title}>
                                        <summary>{example.title}</summary>
                                        <p>{example.text}</p><FormulaChain steps={example.solution} />
                                        <p><strong>Ответ</strong> {example.answer}</p>
                                    </details>
                                ))}
                            </details>
                        ))}
                    </Card>
                )}
                {material === 'practice' && (
                    <Card class="study-section">
                        <div class="study-filters" role="group" aria-label="Тип задачи">
                            {[null, ...TYPES].map(group => (
                                <button class={`chip ${type === group ? 'primary' : ''}`} aria-pressed={type === group}
                                    type="button" key={group ?? 'all'} onClick={() => setType(group)}>{group ?? 'Все'}</button>
                            ))}
                        </div>
                        <ul class="study-task-list">
                            {topic11.tasks.filter(item => !type || item.type === type).map(item => (
                                <li key={item.title}>
                                    <button type="button" onClick={() => setTask(item)}>
                                        <strong>{item.title}</strong><small>{item.type}</small>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </Card>
                )}
            </div>
            {task && <PracticeProblem task={task} onClose={() => setTask(null)} />}
        </Screen>
    );
}
