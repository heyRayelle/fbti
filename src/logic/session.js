import { quizPath, isAnswered, validScale } from './engine.js';
export const STORAGE_KEY = 'fbti.session.v1';

export function shuffle(items, random = () => globalThis.crypto?.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 : Math.random()) {
  const array = [...items];
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

export function buildCommonOrder(rules, random) {
  const opening = (rules.flow.opening || []).filter(id => rules.flow.common.includes(id));
  const openSet = new Set(opening);
  const remScale = shuffle(rules.flow.common.filter(id => rules.scale[id] && !openSet.has(id)), random);
  const remChoice = shuffle(rules.flow.common.filter(id => rules.choice[id] && !openSet.has(id)), random);
  const body = [];
  let si = 0, ci = 0;
  // 2 judgment questions + 1 scenario question interleaved for snappy pacing
  while (si < remScale.length || ci < remChoice.length) {
    if (si < remScale.length) body.push(remScale[si++]);
    if (si < remScale.length) body.push(remScale[si++]);
    if (ci < remChoice.length) body.push(remChoice[ci++]);
  }
  return [...opening, ...body];
}

export function contentSignature(questions, rules) {
  // Only structure and rules invalidate saved answers; wording and styles never do.
  const value = JSON.stringify([questions.map(q => [q.id, q.type, q.options.map(o => o.id)]), rules]);
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${rules.version}-${(hash >>> 0).toString(16)}`;
}

export function createSession(questions, rules, random) {
  const fixed = new Set(rules.flow.fixedOptionOrder || []);
  const optionOrder = Object.fromEntries(
    questions.map(q => [
      q.id,
      q.type === 'multi' || fixed.has(q.id)
        ? q.options.map(o => o.id)
        : shuffle(q.options.map(o => o.id), random)
    ])
  );
  return {
    version: 1,
    signature: contentSignature(questions, rules),
    order: buildCommonOrder(rules, random),
    optionOrder,
    answers: {},
    cursor: 0,
    complete: false,
    started: Date.now()
  };
}

export function validateSession(state, questions, rules) {
  if (!state || state.version !== 1 || state.signature !== contentSignature(questions, rules)) return false;
  if (!Array.isArray(state.order) || state.order.length !== rules.flow.common.length
    || new Set(state.order).size !== rules.flow.common.length
    || !rules.flow.common.every(q => state.order.includes(q))) return false;
  if (!state.answers || typeof state.answers !== 'object' || Array.isArray(state.answers)
    || !Number.isInteger(state.cursor) || state.cursor < 0 || typeof state.complete !== 'boolean') return false;
  if (!state.optionOrder || typeof state.optionOrder !== 'object') return false;
  for (const q of questions) {
    const order = state.optionOrder[q.id];
    if (!Array.isArray(order) || order.length !== q.options.length
      || new Set(order).size !== order.length
      || !q.options.every(o => order.includes(o.id))) return false;
  }
  for (const [id, a] of Object.entries(state.answers)) {
    const q = questions.find(q => q.id === id);
    if (!q) return false;
    if (a === null) return false;
    if (q.type === 'scale' && !validScale(a, rules)) return false;
    if (q.type === 'single' && !q.options.some(o => o.id === a)) return false;
    if (q.type === 'multi' && (!Array.isArray(a) || !a.length
      || new Set(a).size !== a.length
      || !a.every(v => q.options.some(o => o.id === v))
      || (a.length > 1 && a.some(v => rules.flow.league.exclusive.includes(v))))) return false;
  }
  const path = quizPath(state.order, state.answers, rules);
  if (state.cursor >= path.length || (state.complete && !path.every(q => isAnswered(state.answers, q)))) return false;
  return true;
}

export function reconcile(state, rules) {
  const path = quizPath(state.order, state.answers, rules);
  for (const id of Object.keys(state.answers)) {
    if (!path.includes(id)) delete state.answers[id];
  }
  state.cursor = Math.min(state.cursor, path.length - 1);
  return path;
}

export function migrateSession(state, questions, rules) {
  if (!state) return state;
  if (!validateSession({ ...state, complete: false }, questions, rules)) return state;
  const updated = structuredClone(state);
  const path = reconcile(updated, rules);
  const missing = path.findIndex(id => !isAnswered(updated.answers, id));
  if (missing >= 0) {
    updated.complete = false;
    updated.cursor = Math.min(updated.cursor, missing);
  }
  return updated;
}
