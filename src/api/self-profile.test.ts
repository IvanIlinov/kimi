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
