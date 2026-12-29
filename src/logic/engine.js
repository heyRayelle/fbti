// v0.3 business rules live in rules.json. This module never reads display text.
export const isAnswered = (answers, id) => Object.hasOwn(answers, id) && answers[id] !== null && answers[id] !== undefined;
export const validScale = (value, rules) => Number.isInteger(value) && value >= 0 && value < (rules?.scaleValues ?? 3);

export function validCommonAnswer(id, value, rules) {
  if (rules.scale[id]) return validScale(value, rules);
  if (rules.choice[id]) return typeof value === 'string' && Object.hasOwn(rules.choice[id], value);
  return false;
}

export function wolfTriggered(answers, rules) {
  const league = answers[rules.flow.league.question];
  return Array.isArray(league) && league.length === 1 && league[0] === rules.flow.league.only;
}

export function hiddenTriggered(answers, rules) {
  const { gate, hidden } = rules.flow;
  return answers[gate] === hidden.when[gate] && hidden.trigger.includes(answers[hidden.question]);
}

export function npcGateTriggered(answers, rules) {
  const league = answers[rules.flow.league.question];
  const club = answers[rules.flow.clubCount.question];
  return Array.isArray(league) && league.length === 1 && league[0] === rules.flow.npcGate.league
    && club === rules.flow.npcGate.clubCount;
}

export function labubuTriggered(answers, rules) {
  return answers[rules.flow.clubCount.question] === rules.flow.clubCount.multiTrigger;
}

function maxPossibleScores(rules) {
  const maxByType = Object.fromEntries(rules.types.map(t => [t, 0]));
  for (const mapping of Object.values(rules.scale)) {
    for (const t of rules.types) {
      let m = 0;
      for (const weights of Object.values(mapping)) m = Math.max(m, weights[t] || 0);
      maxByType[t] += m;
    }
  }
  for (const options of Object.values(rules.choice)) {
    for (const t of rules.types) {
      let m = 0;
      for (const weights of Object.values(options)) m = Math.max(m, weights[t] || 0);
      maxByType[t] += m;
    }
  }
  return maxByType;
}

export function evaluateCommon(answers, rules) {
  const alpha = rules.smoothAlpha ?? 3;
  const maxByType = maxPossibleScores(rules);
  const missing = rules.flow.common.filter(id => !validCommonAnswer(id, answers[id], rules));
  const validCount = rules.flow.common.length - missing.length;
  const clubCfg = rules.flow.clubCount;
  const labubuSoftAllowed = answers[clubCfg.question] === (clubCfg.softAllow ?? 'B');
  const labubuMinStrong = clubCfg.softMinStrongHits ?? 3;

  const earned = Object.fromEntries(rules.types.map(t => [t, 0]));
  const scenarioHits = Object.fromEntries(rules.types.map(t => [t, 0]));
  const strongHits = Object.fromEntries(rules.types.map(t => [t, 0]));

  for (const [id, mapping] of Object.entries(rules.scale)) {
    const a = answers[id];
    if (!validScale(a, rules)) continue;
    const weights = mapping[String(a)] || {};
    for (const [t, w] of Object.entries(weights)) {
      if (!(t in earned)) continue;
      earned[t] += w;
      if (w >= 2) strongHits[t] += 1;
    }
  }

  for (const [id, options] of Object.entries(rules.choice)) {
    const a = answers[id];
    if (typeof a !== 'string' || !Object.hasOwn(options, a)) continue;
    const isScenario = rules.flow.common.includes(id);
    for (const [t, w] of Object.entries(options[a])) {
      if (!(t in earned)) continue;
      earned[t] += w;
      if (w >= 2) {
        strongHits[t] += 1;
        if (isScenario) scenarioHits[t] += 1;
      }
    }
  }

  const rankings = rules.types.map(id => {
    const max = maxByType[id];
    const score = max ? (earned[id] / (max + alpha)) * 100 : 0;
    const blocked = id === clubCfg.multiResult && (!labubuSoftAllowed || strongHits[id] < labubuMinStrong);
    return {
      id,
      score,
      earned: earned[id],
      max,
      scenarioHits: scenarioHits[id],
      strongHits: strongHits[id],
      blocked
    };
  }).sort((a, b) => {
    if (a.blocked !== b.blocked) return a.blocked ? 1 : -1;
    if (Math.abs(b.score - a.score) > 1e-9) return b.score - a.score;
    if (b.scenarioHits !== a.scenarioHits) return b.scenarioHits - a.scenarioHits;
    if (b.strongHits !== a.strongHits) return b.strongHits - a.strongHits;
    if (b.earned !== a.earned) return b.earned - a.earned;
    return a.id.localeCompare(b.id);
  });

  const primary = rankings[0]?.id ?? null;
  return {
    status: 'clear',
    primary,
    secondary: null,
    mixed: [],
    rankings,
    candidates: rankings,
    missing,
    blockers: [],
    validCount
  };
}

export function quizPath(order, answers, rules) {
  const flow = rules.flow;
  const path = [...order, flow.league.question, flow.clubCount.question, flow.gate];
  const needsHidden = answers[flow.gate] === flow.hidden.when[flow.gate];
  if (needsHidden) path.push(flow.hidden.question);

  const closingDone = isAnswered(answers, flow.league.question)
    && isAnswered(answers, flow.clubCount.question)
    && isAnswered(answers, flow.gate)
    && (!needsHidden || isAnswered(answers, flow.hidden.question));

  if (closingDone
    && !wolfTriggered(answers, rules)
    && !hiddenTriggered(answers, rules)
    && !npcGateTriggered(answers, rules)
    && !labubuTriggered(answers, rules)) {
    const common = evaluateCommon(answers, rules);
    if (common.primary === 'DDDD') path.push(flow.expert.question);
  }
  return path;
}

export function evaluateResult(answers, rules) {
  const common = evaluateCommon(answers, rules);
  const flow = rules.flow;
  const wolf = wolfTriggered(answers, rules);
  const hidden = hiddenTriggered(answers, rules);
  const npcGate = npcGateTriggered(answers, rules);
  const labubu = labubuTriggered(answers, rules);

  let primary = common.primary;
  let displayNameKey = null;

  // Priority waterfall:
  // 1. WOLF (unconditional if only CSL selected)
  // 2. LESE (real money bet + chasing losses)
  // 3. NPC (hard gate: doesn't watch football + no favorite club)
  // 4. LABU-BU (hard trigger: 3+ favorite clubs)
  // 5. Regular best-fit + SOLO/DDDD post-branches
  if (wolf) {
    primary = flow.league.result;
  } else if (hidden) {
    primary = flow.hidden.result;
  } else if (npcGate) {
    primary = flow.npcGate.result;
  } else if (labubu) {
    primary = flow.clubCount.multiResult;
  } else {
    if (primary === 'SOLO') {
      primary = flow.solo.map[answers[flow.solo.question]] || 'SOLO';
    } else if (primary === 'DDDD') {
      displayNameKey = flow.expert.nameKeys[answers[flow.expert.question]] || flow.expert.defaultNameKey;
    }
  }

  const hardTriggered = wolf || hidden || npcGate || labubu;
  const winnerScore = common.rankings[0]?.score ?? 0;
  const matchPercent = hardTriggered ? null : Math.min(99, Math.max(58, Math.round(winnerScore * 1.15 + 15)));

  return {
    ...common,
    status: 'clear',
    primary,
    displayNameKey,
    secondary: null,
    mixed: [],
    regular: null,
    additional: null,
    wolf,
    hidden,
    hardTriggered,
    matchPercent,
    hiddenUnknown: false
  };
}

export function evaluateDimensions(answers, dimRules) {
  const stretch = dimRules.stretch ?? 1.35;
  const [minClamp, maxClamp] = dimRules.clamp ?? [5, 99];
  const highMin = dimRules.highMin ?? 56;
  const items = dimRules.order.map(code => {
    const cfg = dimRules.dimensions[code];
    let raw = 0, lo = 0, hi = 0;
    for (const [qid, mapping] of Object.entries(cfg.scale || {})) {
      const vals = Object.values(mapping);
      lo += Math.min(...vals);
      hi += Math.max(...vals);
      const a = answers[qid];
      if (a !== null && a !== undefined) raw += mapping[String(a)] ?? 0;
    }
    for (const [qid, mapping] of Object.entries(cfg.choice || {})) {
      const vals = Object.values(mapping);
      lo += Math.min(...vals);
      hi += Math.max(...vals);
      const a = answers[qid];
      if (typeof a === 'string') raw += mapping[a] ?? 0;
    }
    const mid = (lo + hi) / 2;
    const half = (hi - lo) / 2 || 1;
    const norm = 50 + ((raw - mid) / half) * 50 * stretch;
    const score = Math.round(Math.max(minClamp, Math.min(maxClamp, norm)));
    const tier = (dimRules.tiers.find(t => score >= t.min) || dimRules.tiers[dimRules.tiers.length - 1]).code;
    return { code, score, tier, high: score >= highMin };
  });
  const top = [...items].sort((a, b) => b.score - a.score)[0] || null;
  const highCount = items.filter(d => d.high).length;
  return { items, top, highCount, total: items.length };
}
