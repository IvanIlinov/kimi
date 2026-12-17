import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
const { db } = await import('../db.ts');
const { studyCode, studyRequest } = await import('./study.ts');

test('login is single-use, solves count once, and logout ends access', () => {
    db.exec("INSERT INTO users (id,tg_id,name) VALUES (1,111,'Test')");
    const code = studyCode(1);
    const login = () => studyRequest('/api/study/login', '', { code });
    const data = login();
    assert.ok('token' in data && data.token);
    assert.throws(login);
    const header = 'Bearer ' + data.token;
    const answer = (value: string) => studyRequest('/api/study/answer', header, { n: 0, answer: value });
    assert.equal(answer('0').correct, false);
    assert.deepEqual(answer('3').solved, [0]);
    assert.deepEqual(answer('3').solved, [0]);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM task_log').get()?.n, 1);
    studyRequest('/api/study/logout', header, {});
    assert.throws(() => answer('3'));
});

test('all topics share the catalog, batches are validated before writes and retry safely', async () => {
    const { exercises } = await import('../../web/demos/study-home/catalog.js');
    assert.equal(new Set(exercises.map(t => t.id)).size, exercises.length);
    const entries = exercises.filter(t => t.exam).map(t => ({ taskId: t.id, answer: t.answer }));
    assert.equal(entries.length, 27);
    db.exec("INSERT INTO users (id,tg_id,name) VALUES (2,222,'Other')");
    const login = studyRequest('/api/study/login', '', { code: studyCode(2) });
    const h = 'Bearer ' + login.token;
    const post = (entries: unknown[]) => studyRequest('/api/study/answer', h, { entries });
    assert.throws(() => post([entries[0], {}]));
    assert.deepEqual(studyRequest('/api/study/state', h, {}).completed, []);
    assert.equal(post(entries).completed?.length, 27);
    assert.equal(post(entries).completed?.length, 27);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM task_log WHERE user_id=2').get()?.n, 27);
});
