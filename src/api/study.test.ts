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
