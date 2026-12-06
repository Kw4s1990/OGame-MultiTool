import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitize, parseForums, buildIssue } from '../tools/discord-triage.mjs';

test('parseForums rozpoznaje rodzaj', () => {
    assert.deepEqual(parseForums('1:bug, 2:idea'), [{ id: '1', kind: 'bug' }, { id: '2', kind: 'idea' }]);
});
test('sanitize wyłącza wzmianki @', () => {
    assert.ok(!/@(?!​)/.test(sanitize('hej @octocat')));
});
test('buildIssue: marker wątku, cytat, etykiety', () => {
    const i = buildIssue({ id: '99', name: 'Błąd P' }, { content: 'linia1\nlinia2 @x', author: { username: 'ktoś' }, attachments: [{ url: 'https://cdn/x.png' }] }, 'bug', '5');
    assert.ok(i.body.includes('discord-thread:99'));
    assert.ok(i.body.includes('> linia2'));
    assert.deepEqual(i.labels, ['discord', 'bug']);
    assert.equal(i.title, '[bug] Błąd P');
});
