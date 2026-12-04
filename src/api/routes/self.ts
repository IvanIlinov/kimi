import { renameUser } from '../../admin.ts';
import { STAGING_PREVIEW_ENABLED } from '../../config.ts';
import { recapPeriods } from '../../recap-periods.ts';
import { db } from '../../db.ts';
import { weekStartMs, weekTaskActivity } from '../../store.ts';
import { selfDto } from '../dto.ts';
import { loadRanked } from '../context.ts';
import type { Viewer } from '../context.ts';
import { HttpError } from '../errors.ts';
import type { Router } from '../router.ts';
import { nextStatus, statusOf } from '../../status.ts';
import { addTasks, setExam, setTopicStatus } from '../../write.ts';
import { syncTag } from '../../tags.ts';

// Свой участник: только тот, чей Telegram id пришёл в подписи
function me(viewer: Viewer) {
    const r = loadRanked().find((x) => x.person.id === viewer.personId);
    if (!r) throw new HttpError(403, 'Доступно только участникам рейтинга');
    return r;
}

const asObject = (body: unknown): Record<string, unknown> =>
    body && typeof body === 'object' ? (body as Record<string, unknown>) : {};

// Правила проверки живут в write.ts, их текст отдаём клиенту как есть
function guard<T>(fn: () => T): T {
    try {
        return fn();
    } catch (e) {
        throw new HttpError(400, e instanceof Error ? e.message : 'Ошибка');
    }
}

function claimRecap(kind: 'week' | 'season' | 'year', personId: number, end: number): boolean {
    const key = kind === 'week' ? 'weekly_recap_seen' : `${kind}_recap_seen`;
    return db.prepare(`
        INSERT INTO meta (key, value) VALUES (?, ?)
        ON CONFLICT (key) DO UPDATE SET value = excluded.value
        WHERE CAST(meta.value AS INTEGER) < CAST(excluded.value AS INTEGER)
    `).run(`${key}:${personId}`, String(end)).changes > 0;
}

export function registerSelf(router: Router): void {
    router.get('/api/self', ({ viewer }) => selfDto(me(viewer)));

    router.get('/api/self/profile', ({ viewer }) => {
        if (!STAGING_PREVIEW_ENABLED) throw new HttpError(404, 'Настройки профиля недоступны');
        const { person } = me(viewer);
        const row = db.prepare('SELECT value FROM meta WHERE key = ?')
            .get(`study_start:${person.id}`) as { value: string } | undefined;
        return { name: person.name, start: row?.value ?? '' };
    });

    router.post('/api/self/profile', ({ viewer, body }) => {
        if (!STAGING_PREVIEW_ENABLED) throw new HttpError(404, 'Настройки профиля недоступны');
        if (viewer.role !== 'student' || viewer.correctionActorTgId !== undefined) {
            throw new HttpError(403, 'Доступно только владельцу профиля');
        }
        const { person } = me(viewer);
        const { name, start } = asObject(body);
        if (typeof name !== 'string' || typeof start !== 'string') {
            throw new HttpError(400, 'Укажите имя и дату начала подготовки');
        }
        if (start) {
            const date = new Date(start);
            if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || start < '1900-01-01' ||
                !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== start) {
                throw new HttpError(400, 'Некорректная дата начала подготовки');
            }
        }
        guard(() => {
            db.exec('SAVEPOINT study_profile');
            try {
                renameUser(person.id, name);
                db.prepare(`
                    INSERT INTO meta (key, value) VALUES (?, ?)
                    ON CONFLICT (key) DO UPDATE SET value = excluded.value
                `).run(`study_start:${person.id}`, start);
                db.exec('RELEASE SAVEPOINT study_profile');
            } catch (error) {
                db.exec('ROLLBACK TO SAVEPOINT study_profile');
                db.exec('RELEASE SAVEPOINT study_profile');
                throw error;
            }
        });
        return { name: me(viewer).person.name, start };
    });

    router.post('/api/self/weekly-recap/open', ({ viewer, body }) => {
        if (viewer.role !== 'student' || viewer.personId === null) {
            throw new HttpError(403, 'Доступно только ученикам');
        }
        const end = weekStartMs(Date.now());
        if (asObject(body).end !== end) return { open: false };
        return { open: claimRecap('week', viewer.personId, end) };
    });

    router.post('/api/self/recaps/open', ({ viewer, body }) => {
        if (viewer.role !== 'student' || viewer.personId === null) {
            throw new HttpError(403, 'Доступно только ученикам');
        }
        const periods = recapPeriods(Date.now());
        const supplied = asObject(body);
        const { personId } = viewer;
        const longer = periods.year.end >= periods.season.end ? ['year', 'season'] as const : ['season', 'year'] as const;
        let open: 'year' | 'season' | 'week' | null = null;

        db.exec('BEGIN IMMEDIATE');
        try {
            for (const kind of [...longer, 'week'] as const) {
                const { end } = periods[kind];
                if (supplied[kind] !== end) continue;
                if (claimRecap(kind, personId, end)) open ??= kind;
            }
            db.exec('COMMIT');
        } catch (error) {
            db.exec('ROLLBACK');
            throw error;
        }
        return { open };
    });

    router.post('/api/self/tasks', ({ viewer, body }) => {
        const r = me(viewer);
        const { amount, day } = asObject(body);
        if (day === undefined) {
            guard(() => addTasks(r.person.id, Number(amount),
                viewer.correctionActorTgId === undefined ? 'bot' : 'admin', viewer.correctionActorTgId ?? viewer.tgId));
        } else {
            if (viewer.role !== 'student' || viewer.correctionActorTgId !== undefined) {
                throw new HttpError(403, 'Доступно только владельцу профиля');
            }
            if (typeof day !== 'number' || !Number.isSafeInteger(day) || (amount !== 1 && amount !== -1)) {
                throw new HttpError(400, 'Укажите дату и изменение на одну задачу');
            }
            const now = Date.now();
            const dayMs = 86_400_000;
            const start = weekStartMs(now);
            const index = (day - start) / dayMs;
            if (!Number.isInteger(index) || index < 0 || day > now) {
                throw new HttpError(400, 'Доступны прошедшие дни текущей недели');
            }
            if (amount < 0 && weekTaskActivity(r.person.id, now).days[index] <= 0) {
                throw new HttpError(400, 'За этот день нет задач для вычитания');
            }
            const at = now - day < dayMs ? now : day + dayMs / 2;
            guard(() => addTasks(r.person.id, amount, 'bot', viewer.tgId, at));
        }
        void syncTag(r.person.id);
        return selfDto(me(viewer));
    });

    router.post('/api/self/exam', ({ viewer, body }) => {
        const r = me(viewer);
        const value = asObject(body).value;
        guard(() => setExam(r.person.id, value === null ? null : Number(value),
            viewer.correctionActorTgId ?? viewer.tgId, viewer.correctionActorTgId !== undefined));
        void syncTag(r.person.id);
        return selfDto(me(viewer));
    });

    router.post('/api/self/topics/:n/cycle', ({ viewer, params }) => {
        const r = me(viewer);
        const n = Number(params.n);
        guard(() => setTopicStatus(r.person.id, n, nextStatus(statusOf(r.person, n)),
            viewer.correctionActorTgId ?? viewer.tgId, viewer.correctionActorTgId !== undefined));
        return selfDto(me(viewer));
    });
}
