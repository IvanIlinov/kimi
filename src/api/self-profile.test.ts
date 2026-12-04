import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import type { Viewer } from './context.ts';

const tempDir = mkdtempSync(join(tmpdir(), 'arena-self-profile-'));
process.env.DB_PATH = join(tempDir, 'test.db');
process.env.BOT_TOKEN = 'test-token';
process.env.ADMIN_IDS = '900001';
process.env.STAGING_PREVIEW_ENABLED = '1';

const { db } = await import('../db.ts');
const { addUser } = await import('../admin.ts');
const { registerSelf } = await import('./routes/self.ts');
const { Router } = await import('./router.ts');

after(() => {
    db.close();
    rmSync(tempDir, { recursive: true, force: true });
});

test('ученик меняет только своё имя и дату подготовки', () => {
    const id = addUser(700001, 'Иван');
    const otherId = addUser(700002, 'Анна');
    const student: Viewer = { role: 'student', tgId: 700001, firstName: 'Иван', personId: id };
    const guest: Viewer = { role: 'guest', tgId: 700003, firstName: 'Гость', personId: null };
    const router = new Router();
    registerSelf(router);

    function call(method: 'GET' | 'POST', viewer: Viewer, body: object = {}) {
        const match = router.match(method, '/api/self/profile');
        assert.ok(match);
        return match.handler({ viewer, params: match.params, query: new URLSearchParams(), body });
    }

    assert.deepEqual(call('GET', student), { name: 'Иван', start: '' });
    assert.throws(() => call('POST', guest, { name: 'Гость', start: '' }), { status: 403 });
    assert.throws(() => call('POST', { ...student, correctionActorTgId: 900001 }, { name: 'Новое имя', start: '' }), { status: 403 });
    assert.throws(() => call('POST', student, { name: 'Новое имя', start: '2026-02-30' }), { status: 400 });
    assert.throws(() => call('POST', student, { name: 'Анна', start: '2026-09-01' }), { status: 400 });
    assert.deepEqual(call('GET', student), { name: 'Иван', start: '' });
    assert.deepEqual(call('POST', student, { id: otherId, name: 'Новое имя', start: '2026-09-01' }),
        { name: 'Новое имя', start: '2026-09-01' });
    assert.deepEqual(call('GET', { ...student, tgId: 700002, personId: otherId }), { name: 'Анна', start: '' });
});

test('дневной график группирует подтверждённые задачи по московским дням текущей недели', async () => {
    const { weekTaskActivity } = await import('../store.ts');
    const id = addUser(700011, 'Ученик графика');
    const otherId = addUser(700012, 'Другой ученик графика');
    const add = db.prepare(`
        INSERT INTO task_log(user_id, amount, created_at, source, actor_tg_id, cancelled)
        VALUES (?, ?, ?, ?, ?, ?)
    `);
    const log = (day: string, amount: number, source = 'bot', actor: number | null = 700011, cancelled = 0) =>
        add.run(id, amount, Date.parse(day), source, actor, cancelled);
    log('2026-06-07T20:59:00Z', 8);
    log('2026-06-07T21:00:00Z', 4);
    log('2026-06-08T21:00:00Z', 6, 'group', null);
    log('2026-06-09T20:59:00Z', -1);
    log('2026-06-09T21:00:00Z', 2);
    log('2026-06-09T21:00:00Z', 8, 'admin');
    log('2026-06-09T21:00:00Z', 8, 'bot', 700012);
    log('2026-06-09T21:00:00Z', 8, 'bot', 700011, 1);
    log('2026-06-09T21:00:00Z', 51);
    log('2026-06-10T21:00:00Z', 7);
    add.run(otherId, 18, Date.parse('2026-06-08T19:00:00Z'), 'bot', 700012, 0);

    assert.deepEqual(weekTaskActivity(id, Date.parse('2026-06-10T10:00:00Z')), {
        days: [4, 5, 2, 0, 0, 0, 0],
        today: 2,
        start: Date.parse('2026-06-07T21:00:00Z'),
    });
});

test('дневная поправка меняет выбранный день и защищает границы недели', t => {
    const now = Date.parse('2026-06-10T10:00:00Z');
    const monday = Date.parse('2026-06-07T21:00:00Z');
    const day = 86_400_000;
    t.mock.method(Date, 'now', () => now);
    const id = addUser(700021, 'Дневной журнал');
    const student: Viewer = { role: 'student', tgId: 700021, firstName: 'Ученик', personId: id };
    const router = new Router();
    registerSelf(router);
    const match = router.match('POST', '/api/self/tasks');
    assert.ok(match);
    const call = (amount: number, date: number, viewer = student) => match.handler({
        viewer, body: { amount, day: date }, params: match.params, query: new URLSearchParams(),
    }) as { tasksTotal: number; tasksWeek: number; weekActivity: { days: number[] } };

    const added = call(1, monday);
    assert.deepEqual(added.weekActivity.days, [1, 0, 0, 0, 0, 0, 0]);
    assert.equal(added.tasksTotal, 1);
    assert.equal(added.tasksWeek, 1);
    assert.throws(() => call(-1, monday + day), { status: 400 });
    assert.throws(() => call(1, monday + 3 * day), { status: 400 });
    assert.throws(() => call(1, monday - day), { status: 400 });
    assert.throws(() => call(1, monday + 1), { status: 400 });
    assert.throws(() => call(1, monday, { ...student, correctionActorTgId: 900001 }), { status: 403 });
    assert.deepEqual(call(-1, monday).weekActivity.days, [0, 0, 0, 0, 0, 0, 0]);
});
