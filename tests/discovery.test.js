import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDiscovery, completedDiscovery } from '../src/discovery.js';
import { createSession, reconcile } from '../src/logic/session.js';
const rules = JSON.parse(readFileSync(new URL('../src/logic/rules.json', import.meta.url)));
const questions = JSON.parse(readFileSync(new URL('../content/questions.json', import.meta.url))).questions;

const finished = () => {
  const session = createSession(questions, rules);
  session.answers = {
    ...Object.fromEntries(Object.keys(rules.scale).map(id => [id, 1])),
    C01: 'D', C02: 'B', C03: 'B', C04: 'A', C05: 'A', C06: 'A',
    C07: 'A', C08: 'A', C09: 'A', C10: 'A', C11: 'A', C12: 'A',
    S01: ['csl'],
    S02: 'A',
    S03: 'C'
  };
  session.cursor = reconcile(session, rules).length - 1;
  session.complete = true;
  return session;
};

test('only a validated completed quiz unlocks the gallery and records the single winning persona', () => {
  const s = finished();
  assert.equal(completedDiscovery(null, questions, rules), null);
  assert.equal(completedDiscovery({ ...s, complete: false }, questions, rules), null);
  assert.equal(completedDiscovery({ ...s, signature: 'invalid' }, questions, rules), null);
  const missing = structuredClone(s);
  delete missing.answers.J01;
  assert.equal(completedDiscovery(missing, questions, rules), null);
  assert.deepEqual(completedDiscovery(s, questions, rules, 100), { version: 1, completedAt: 100, ids: ['WOLF'] });
});

test('unlock record survives a new attempt independently of session state', () => {
  const record = completedDiscovery(finished(), questions, rules, 100);
  assert.deepEqual(readDiscovery(JSON.stringify(record)), record);
  assert.equal(completedDiscovery(createSession(questions, rules), questions, rules), null);
  for (const raw of [null, 'bad', '{}', '{"version":1,"completedAt":0,"ids":[]}', '{"version":1,"completedAt":1,"ids":[null]}']) {
    assert.equal(readDiscovery(raw), null);
  }
});
