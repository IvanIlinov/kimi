import test from 'node:test';
import assert from 'node:assert/strict';
import { exercises, start, record, route, restore } from '../src/study/model.ts';
import { checkTaskAnswer } from '../demos/study-home/task-ui.js';

test('daily route prefers errors and schedules increasing intervals only when due', () => {
    const d = restore(0);
    const task = exercises.at(-1);
    const day = 86400000;
    record(d, task.id, false, 1);
    assert.equal(route(d, 1).plan[0], task);
    record(d, task.id, true, 2);
    record(d, task.id, true, 3);
    assert.equal(d.status[task.id].due, day+2);
    assert.equal(route(d, day).due.length, 0);
    assert.equal(route(d, day+2).due.length, 1);
    record(d, task.id, true, day+2);
    assert.equal(d.status[task.id].due, 4*day+2);
    record(d, task.id, false, day+3);
    assert.equal(d.status[task.id].level, 0);
    assert.deepEqual(d.solved,[task.id]);
});

test('both variants reference real tasks and all exercise files exist', async () => {
    const { access } = await import('node:fs/promises');
    const ids = new Set(exercises.map(t=>t.id));
    for (const kind of ['diagnosis','exam']) {
        const run=start(kind);
        assert.equal(new Set(run.ids).size, kind==='exam'?27:5);
        assert.ok(run.ids.every(id=>ids.has(id)));
    }
    for (const t of exercises) {
        assert.ok(t.solution.length);
        assert.ok(checkTaskAnswer(t,t.answer.replaceAll('\n',' ')));
        if(t.file) await access(new URL(t.file.url));
    }
});
