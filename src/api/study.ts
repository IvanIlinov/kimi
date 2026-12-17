import { exercises } from '../../web/demos/study-home/catalog.js';
import { checkTaskAnswer } from '../../web/demos/study-home/task-ui.js';
import { randomBytes } from 'node:crypto';
import { db } from '../db.ts';
import { addTasks } from '../write.ts';
import { HttpError } from './errors.ts';
import { topic11Practice } from '../../web/demos/study-home/topic-11-practice.js';

// Staging only. A browser credential is valid solely for the learning workspace.
// One code and one browser session per student. Restart invalidates both.
type Ticket = { id: number; until: number };
const codes = new Map<string, Ticket>();
const sessions = new Map<string, Ticket>();

function issue(pool: Map<string, Ticket>, id: number, minutes: number, bytes: number) {
    for (const [key, ticket] of pool) {
        if (ticket.id === id || ticket.until <= Date.now()) pool.delete(key);
    }
    const token = randomBytes(bytes).toString('hex');
    pool.set(token, { id, until: Date.now() + minutes * 60000 });
    return token;
}

export const studyCode = (id: number) => issue(codes, id, 5, 10);

function student(id: number) {
    const row = db.prepare('SELECT name,tg_id FROM users WHERE id=? AND removed=0').get(id);
    if (!row) throw new HttpError(403, 'Участник недоступен');
    return { name: String(row.name), tgId: Number(row.tg_id) };
}

const prefix = (id: number) => `study11:v1:${id}:`;
function summary(id: number) {
    const keys = new Set(db.prepare('SELECT key FROM meta WHERE key GLOB ?')
        .all(prefix(id) + '*').map(row => row.key));
    return {
        studentId: id,
        solved: topic11Practice.flatMap((task, n) => keys.has(prefix(id) + task.id) ? [n] : []),
        completed: exercises.filter(task => keys.has(prefix(id) + task.id)).map(task => task.id),
    };
}

type StudyResponse = Partial<ReturnType<typeof summary>> & { name?: string; token?: string; ok?: boolean; correct?: boolean; results?: boolean[] };

export function studyRequest(path: string, header: string, body: unknown): StudyResponse {
    const data = (body ?? {}) as Record<string, unknown>;
    if (path === '/api/study/login') {
        const code = String(data.code).trim().toLowerCase();
        const ticket = codes.get(code);
        if (!ticket || ticket.until <= Date.now()) throw new HttpError(401, 'Получите новый код через /site');
        codes.delete(code);
        return { name: student(ticket.id).name, ...summary(ticket.id), token: issue(sessions, ticket.id, 720, 32) };
    }
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const session = sessions.get(token);
    if (!session || session.until <= Date.now()) throw new HttpError(401, 'Сессия истекла. Введите новый код /site');
    if (path === '/api/study/logout') {
        sessions.delete(token);
        return { ok: true };
    }
    const { id } = session;
    const { name, tgId } = student(id);
    if (path === '/api/study/state') return { name, ...summary(id) };
    const entries = Array.isArray(data.entries) ? data.entries : [data];
    if (!entries.length || entries.length > 27) throw new HttpError(400, 'Неверное число ответов');
    const checked = entries.map((entry: unknown) => {
        if (!entry || typeof entry !== 'object') throw new HttpError(400, 'Неверный формат');
        const { taskId, n, answer } = entry as Record<string, unknown>;
        const task = typeof taskId === 'string' ? exercises.find(t => t.id === taskId)
            : typeof n === 'number' && Number.isInteger(n) ? topic11Practice[n] : undefined;
        if (!task || typeof answer !== 'string' || answer.length > 160)
            throw new HttpError(400, 'Проверьте номер задачи и ответ');
        return { task, correct: checkTaskAnswer(task, answer) };
    });
    db.exec('SAVEPOINT study_answer');
    try {
        for (const { task, correct } of checked) {
            if (!correct) continue;
            const result = db.prepare('INSERT OR IGNORE INTO meta(key,value) VALUES (?,?)')
                .run(prefix(id) + task.id, String(Date.now()));
            if (result.changes) addTasks(id, 1, 'bot', tgId);
        }
        db.exec('RELEASE study_answer');
    } catch (error) {
        db.exec('ROLLBACK TO study_answer; RELEASE study_answer');
        throw error;
    }
    return { name, ...summary(id), correct: checked[0].correct, results: checked.map(c => c.correct) };
}
