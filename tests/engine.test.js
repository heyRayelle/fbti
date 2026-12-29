import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateCommon, evaluateResult, evaluateDimensions, quizPath, isAnswered } from '../src/logic/engine.js';
import { createSession, validateSession, contentSignature, shuffle, reconcile, buildCommonOrder } from '../src/logic/session.js';

const rules = JSON.parse(readFileSync(new URL('../src/logic/rules.json', import.meta.url)));
const dimRules = JSON.parse(readFileSync(new URL('../src/logic/dimension-rules.json', import.meta.url)));
const dimCopy = JSON.parse(readFileSync(new URL('../content/dimensions.json', import.meta.url)));
const questions = JSON.parse(readFileSync(new URL('../content/questions.json', import.meta.url))).questions;
const people = JSON.parse(readFileSync(new URL('../content/personalities.json', import.meta.url))).personalities;
const common = rules.flow.common;

const neutralBase = () => ({
  ...Object.fromEntries(Object.keys(rules.scale).map(id => [id, 1])),
  C01: 'D', C02: 'B', C03: 'B', C04: 'A', C05: 'A', C06: 'A',
  C07: 'A', C08: 'A', C09: 'A', C10: 'A', C11: 'A', C12: 'A',
  S01: ['epl'],
  S02: 'A',
  S03: 'C'
});

function idealFor(target) {
  const answers = { S01: ['epl'], S02: target === 'LABU-BU' ? 'B' : target === 'SOLO' ? 'D' : 'A', S03: 'C' };
  for (const [id, mapping] of Object.entries(rules.scale)) {
    let best = 1, bestW = -1;
    for (const key of ['0', '1', '2']) {
      const w = mapping[key]?.[target] || 0;
      if (w > bestW) { bestW = w; best = Number(key); }
    }
    answers[id] = best;
  }
  for (const [id, options] of Object.entries(rules.choice)) {
    if (id === 'S02') continue;
    let best = 'A', bestW = -1;
    for (const [opt, weights] of Object.entries(options)) {
      const w = weights[target] || 0;
      if (w > bestW) { bestW = w; best = opt; }
    }
    answers[id] = best;
  }
  return answers;
}

test('43 unique question IDs; all options match rules and all 24 personas exist', () => {
  assert.equal(questions.length, 43);
  assert.equal(new Set(questions.map(q => q.id)).size, 43);
  for (const [id, options] of Object.entries(rules.choice)) {
    assert.deepEqual(Object.keys(options), questions.find(q => q.id === id).options.map(o => o.id));
  }
  assert.equal(people.length, 24);
  for (const id of [...rules.types, 'LESE', 'WOLF', 'GOAT-R', 'GOAT-M']) {
    assert.ok(people.some(p => p.id === id), id);
  }
  const dddd = people.find(p => p.id === 'DDDD');
  assert.equal(dddd.name, '懂王');
  assert.deepEqual(dddd.displayNames, { sister: '懂姐', brother: '懂哥', expert: '懂王' });
});

test('every regular persona is cleanly recovered by its ideal answer profile', () => {
  for (const target of rules.types) {
    const ans = idealFor(target);
    if (target === 'SOLO') ans.C01 = 'C'; // keep base SOLO without GOAT override
    const res = evaluateResult(ans, rules);
    assert.equal(res.status, 'clear');
    assert.equal(res.primary, target, `expected ${target}, got ${res.primary}`);
    assert.equal(res.secondary, null);
    assert.equal(res.regular, null);
    assert.equal(res.additional, null);
  }
});

test('always returns exactly one clear personality with no mixed or none fallback', () => {
  const res = evaluateResult(neutralBase(), rules);
  assert.equal(res.status, 'clear');
  assert.ok(rules.types.includes(res.primary));
  assert.equal(res.secondary, null);
  assert.deepEqual(res.mixed, []);
});

test('WOLF triggers unconditionally whenever only CSL is selected, superseding everything', () => {
  const a = { ...idealFor('WTF'), S01: ['csl'], S02: 'C', S03: 'A', S04: 'D' };
  const res = evaluateResult(a, rules);
  assert.equal(res.primary, 'WOLF');
  assert.equal(res.secondary, null);
  // Multi-league including CSL does NOT trigger WOLF
  const b = { ...idealFor('BOSS'), S01: ['csl', 'epl'], S02: 'A', S03: 'C' };
  assert.equal(evaluateResult(b, rules).primary, 'BOSS');
});

test('LESE triggers on real-money betting + chasing losses, superseding LABU-BU and regular types', () => {
  const chasing = { ...idealFor('BOSS'), S01: ['epl'], S02: 'C', S03: 'A', S04: 'C' };
  assert.equal(evaluateResult(chasing, rules).primary, 'LESE');
  const stopped = { ...idealFor('BOSS'), S01: ['epl'], S02: 'A', S03: 'A', S04: 'A' };
  assert.equal(evaluateResult(stopped, rules).primary, 'BOSS');
});

test('NPC hard gate triggers when watching none + no favorite club', () => {
  const a = { ...idealFor('BOSS'), S01: ['none'], S02: 'E', S03: 'C' };
  assert.equal(evaluateResult(a, rules).primary, 'NPC');
});

test('LABU-BU triggers unconditionally on 3+ clubs, and soft path requires S02=B plus >=3 strong hits', () => {
  const multi = { ...idealFor('WTF'), S01: ['epl', 'laliga', 'seriea'], S02: 'C', S03: 'C' };
  assert.equal(evaluateResult(multi, rules).primary, 'LABU-BU');
  // Watching 3 leagues with 1 favorite club does NOT force LABU-BU
  const loyalMultiLeague = { ...idealFor('CULT'), S01: ['epl', 'laliga', 'seriea'], S02: 'A', S03: 'C' };
  assert.equal(evaluateResult(loyalMultiLeague, rules).primary, 'CULT');
  // Guardrail blocks LABU-BU for S02=A (single club), D (player fan), E (no club)
  for (const s02 of ['A', 'D', 'E']) {
    const blocked = { ...idealFor('LABU-BU'), S02: s02 };
    assert.notEqual(evaluateResult(blocked, rules).primary, 'LABU-BU', `S02=${s02} must block LABU-BU`);
  }
  // S02=B with fewer than 3 strong LABU-BU hits is blocked
  const weakTwoClub = { ...neutralBase(), S02: 'B', J14: 2, J26: 0 };
  assert.notEqual(evaluateResult(weakTwoClub, rules).primary, 'LABU-BU');
  // S02=B with >=3 strong LABU-BU hits still resolves cleanly to LABU-BU
  assert.equal(evaluateResult(idealFor('LABU-BU'), rules).primary, 'LABU-BU');
});

test('SOLO branches cleanly to GOAT-R / GOAT-M / SOLO via C01 without affecting other types', () => {
  const soloA = { ...idealFor('SOLO'), C01: 'A' };
  const soloB = { ...idealFor('SOLO'), C01: 'B' };
  const soloD = { ...idealFor('SOLO'), C01: 'D' };
  assert.equal(evaluateResult(soloA, rules).primary, 'GOAT-R');
  assert.equal(evaluateResult(soloB, rules).primary, 'GOAT-M');
  assert.equal(evaluateResult(soloD, rules).primary, 'SOLO');
  // C01=A does not turn BOSS into GOAT-R
  const bossA = { ...idealFor('BOSS'), C01: 'A' };
  assert.equal(evaluateResult(bossA, rules).primary, 'BOSS');
});

test('DDDD unlocks S05 Easter egg and sets sister/brother/expert display name key', () => {
  const d = idealFor('DDDD');
  const path = quizPath(common, d, rules);
  assert.deepEqual(path.slice(-4), ['S01', 'S02', 'S03', 'S05']);
  assert.equal(evaluateResult({ ...d, S05: 'A' }, rules).displayNameKey, 'sister');
  assert.equal(evaluateResult({ ...d, S05: 'B' }, rules).displayNameKey, 'brother');
  assert.equal(evaluateResult({ ...d, S05: 'C' }, rules).displayNameKey, 'expert');
  // Longest reachable path: 38 common + S01 + S02 + S03 + S04(A) + S05 = 43
  const longest = quizPath(common, { ...d, S03: 'A', S04: 'A' }, rules);
  assert.equal(longest.length, 43);
  // If WOLF overrides DDDD, S05 is NOT shown
  assert.ok(!quizPath(common, { ...d, S01: ['csl'] }, rules).includes('S05'));
});

test('opening hooks lead every session; middle questions shuffle; fixed branch options stay ordered', () => {
  const s1 = createSession(questions, rules);
  const s2 = createSession(questions, rules);
  assert.deepEqual(s1.order.slice(0, 3), ['J01', 'C01', 'J08']);
  assert.equal(s1.order.length, 38);
  assert.deepEqual(new Set(s1.order), new Set(common));
  assert.notDeepEqual(s1.order, s2.order);
  assert.deepEqual(s1.optionOrder.S02, ['A', 'B', 'C', 'D', 'E']);
  assert.deepEqual(s1.optionOrder.S05, ['A', 'B', 'C']);
  assert.equal(validateSession(structuredClone(s1), questions, rules), true);
  assert.deepEqual(shuffle(['A', 'B', 'C'], () => 0), ['B', 'C', 'A']);
  assert.equal(buildCommonOrder(rules, () => 0).length, 38);
});

test('reconcile removes stale branch answers when upstream answers change', () => {
  const state = createSession(questions, rules);
  state.answers = { ...idealFor('DDDD'), S03: 'A', S04: 'A', S05: 'A' };
  state.answers.S03 = 'C';
  reconcile(state, rules);
  assert.ok(!Object.hasOwn(state.answers, 'S04'));
  assert.ok(Object.hasOwn(state.answers, 'S05'));
  state.answers.S01 = ['csl'];
  reconcile(state, rules);
  assert.ok(!Object.hasOwn(state.answers, 'S05'));
});

test('wording changes do not invalidate session; rule or option changes do', () => {
  const copy = structuredClone(questions);
  copy[0].text = '修改文案';
  assert.equal(contentSignature(copy, rules), contentSignature(questions, rules));
  copy[0].id = 'NEW';
  assert.notEqual(contentSignature(copy, rules), contentSignature(questions, rules));
});

test('invalid saves and malformed answers are rejected', () => {
  const s = createSession(questions, rules);
  for (const mutate of [
    x => x.order.push('J01'),
    x => { x.answers.J01 = 3; },
    x => { x.answers.J01 = null; },
    x => { x.answers.C01 = 'Z'; },
    x => { x.answers.S01 = ['csl', 'none']; },
    x => { x.cursor = -1; },
    x => { x.complete = true; },
    x => { x.optionOrder.C01 = ['A', 'A', 'B', 'C']; }
  ]) {
    const b = structuredClone(s);
    mutate(b);
    assert.equal(validateSession(b, questions, rules), false);
  }
  assert.equal(isAnswered({ J01: 0 }, 'J01'), true);
  assert.equal(isAnswered({ J01: null }, 'J01'), false);
  assert.equal(evaluateCommon({}, rules).missing.length, 38);
});

test('six-dimension profile evaluates cleanly, matches copy library, and differentiates archetypes', () => {
  assert.deepEqual(dimRules.order, dimCopy.dimensions.map(d => d.code));
  const cultDims = evaluateDimensions(idealFor('CULT'), dimRules);
  const yumyDims = evaluateDimensions(idealFor('YUMY'), dimRules);
  const wtfDims = evaluateDimensions(idealFor('WTF'), dimRules);
  const byCode = p => Object.fromEntries(p.items.map(x => [x.code, x]));
  assert.equal(cultDims.total, 6);
  assert.ok(byCode(cultDims).Si.score >= 76 && byCode(cultDims).Si.tier === 'S');
  assert.ok(byCode(yumyDims).Se.score >= 76 && byCode(yumyDims).Se.tier === 'S');
  assert.ok(byCode(wtfDims).Te.score >= 76 && byCode(wtfDims).Te.tier === 'S');
  assert.ok(byCode(yumyDims).Ti.tier === 'L');
});
