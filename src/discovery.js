// Local viewing progress, independent of scoring and editable copy.
import { validateSession } from './logic/session.js';
import { evaluateResult } from './logic/engine.js';
export const DISCOVERY_KEY = 'fbti.discovery.v1';
export function readDiscovery(raw) {
  try {
    const value = JSON.parse(raw);
    return value?.version === 1 && Number.isFinite(value.completedAt) && value.completedAt > 0
      && Array.isArray(value.ids) && value.ids.every(id => typeof id === 'string') ? value : null;
  } catch { return null; }
}
export function completedDiscovery(session, questions, rules, now = Date.now()) {
  if (!session?.complete || !validateSession(session, questions, rules)) return null;
  const result = evaluateResult(session.answers, rules);
  const ids = result.primary ? [result.primary] : result.status === 'mixed' ? result.mixed.map(p => p.id) : [];
  return { version: 1, completedAt: now, ids: [...new Set(ids)].slice(0, 3) };
}
