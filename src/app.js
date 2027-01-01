import { DISCOVERY_KEY, readDiscovery, completedDiscovery } from './discovery.js';
import { evaluateCommon, evaluateResult, evaluateDimensions, quizPath, isAnswered } from './logic/engine.js';
import { STORAGE_KEY, createSession, validateSession, reconcile, migrateSession } from './logic/session.js';

const root = document.querySelector('#app');
let autoNextTimer, discovery = null;
function rememberCompletion() {
  const completed = completedDiscovery(session, questions, rules);
  if (!completed) return;
  discovery = completed;
  try { localStorage.setItem(DISCOVERY_KEY, JSON.stringify(discovery)); } catch {}
}
function lockedGallery() {
  return `<main id="main" class="empty-result wrap"><div class="empty-card"><h1 tabindex="-1">${esc(C.gallery.lockedTitle)}</h1><p>${esc(C.gallery.lockedBody)}</p>${button(session && !session.complete && !expired ? C.home.resume : C.home.start, 'start', { class: 'full-width' })}</div></main>`;
}
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const fmt = (str, values) => str.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
const icon = (name, size = 18) => {
  if (name === 'github') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"/></svg>`;
  }
  if (name === 'weibo') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.1 19.6c-4.3.4-8-1.5-8.2-4.3-.3-2.8 3-5.4 7.3-5.8 4.3-.4 8 1.5 8.2 4.3.3 2.8-3 5.4-7.3 5.8Zm9.6-9.5c-.4-.1-.6-.2-.4-.7.4-1 .5-1.9 0-2.5-.8-1-2.9-.9-5.3 0 0 0-.8.3-.6-.3.4-1.2.3-2.2-.3-2.8-1.3-1.3-4.8.1-7.8 3.1C3 9.2 1.7 11.6 1.7 13.7c0 3.9 5 6.3 9.9 6.3 6.4 0 10.7-3.7 10.7-6.7 0-1.8-1.5-2.8-2.6-3.2Zm-8.8 7.5c-2.6.3-4.9-.9-5.1-2.6-.2-1.7 1.8-3.4 4.4-3.7 2.6-.3 4.9.9 5.1 2.6.2 1.7-1.8 3.4-4.4 3.7Zm-1-4.7c-1.2.1-2.3.9-2.4 1.9-.1 1 .8 1.7 2 1.6 1.2-.1 2.3-.9 2.4-1.9.1-1-.8-1.7-2-1.6Zm-.6 1.9c-.3 0-.6-.2-.5-.5 0-.3.3-.5.6-.5.3 0 .6.2.5.5 0 .3-.3.5-.6.5Zm7.8-10.1c1.6.4 2.7 1.6 2.9 3.1.1.5.5.8 1 .7.5-.1.8-.5.7-1-.3-2.3-2-4.1-4.3-4.6-.5-.1-1 .2-1.1.7-.1.5.2 1 .8 1.1Zm-.4 2.3c.7.2 1.3.8 1.4 1.5.1.4.4.7.9.6.4-.1.7-.5.6-.9-.2-1.3-1.2-2.4-2.5-2.7-.4-.1-.9.2-1 .6-.1.4.2.8.6.9Z"/></svg>`;
  }
  const paths = {
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', back:'<path d="m14 5-7 7 7 7"/>', plus:'<path d="M12 5v14M5 12h14"/>', check:'<path d="m5 12 4 4L19 6"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>', share:'<path d="M12 16V3m-5 5 5-5 5 5M5 12v9h14v-9"/>', close:'<path d="m6 6 12 12M6 18 18 6"/>', search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>', ball:'<circle cx="12" cy="12" r="9"/><path d="m12 7 5 4-2 6H9l-2-6 5-4ZM12 7V3M7 11l-4-1m6 7-3 3m9-3 3 3m-1-9 4-1"/>', lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>'
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.arrow}</svg>`;
};
let C, questions, personas, rules, dimCopy, dimRules, session, saveAvailable = true, expired = false;
let galleryFilter = 'all', gallerySearch = '', toastTimer, imageExport, advancing = false;
const byId = id => personas.find(p => p.id === id);
function resolvePersona(id, variantKey = null) {
  const base = byId(id);
  if (!base) return null;
  const name = variantKey && base.displayNames && Object.hasOwn(base.displayNames, variantKey)
    ? base.displayNames[variantKey]
    : base.name;
  if (name === base.name) return base;
  return {
    ...base,
    name,
    description: base.description.map(t => t.replaceAll(base.name, name))
  };
}
const accent = p => /^#[0-9a-f]{6}$/i.test(p.accent) ? p.accent : '#365b7a';
const imagePath = p => /^assets\/characters\/[a-z0-9_.-]+\.(png|webp|jpg|svg)$/i.test(p.image || '') ? `/${p.image}` : null;
const PRELOAD_CONCURRENCY = 2, PRELOAD_TIMEOUT_MS = 12000;
let preloadStarted = false, preloadPaused = false, preloadInFlight = 0, preloadResumeTimer, preloadQueue = [];
const preloadedUrls = new Set(), preloadActive = new Set();
function initPreloadQueue() {
  if (preloadStarted || !personas?.length) return;
  if (navigator.connection?.saveData) return;
  preloadStarted = true;
  const seen = new Set();
  for (const p of personas) {
    const src = imagePath(p);
    if (src && !seen.has(src) && !preloadedUrls.has(src)) { seen.add(src); preloadQueue.push(src); }
  }
}
function pumpPreload() {
  while (!preloadPaused && preloadInFlight < PRELOAD_CONCURRENCY && preloadQueue.length) {
    const src = preloadQueue.shift();
    if (!src || preloadedUrls.has(src)) continue;
    preloadInFlight++;
    const img = new Image();
    img.decoding = 'async';
    let settled = false;
    const entry = {
      cancel() {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        preloadActive.delete(entry);
        img.onload = img.onerror = null;
        img.src = '';
        preloadInFlight = Math.max(0, preloadInFlight - 1);
        if (!preloadedUrls.has(src)) preloadQueue.unshift(src);
      }
    };
    const done = ok => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      preloadActive.delete(entry);
      img.onload = img.onerror = null;
      if (ok) preloadedUrls.add(src);
      else img.src = '';
      preloadInFlight = Math.max(0, preloadInFlight - 1);
      if (!preloadPaused && preloadQueue.length) setTimeout(pumpPreload, 80);
    };
    const timer = setTimeout(() => done(false), PRELOAD_TIMEOUT_MS);
    preloadActive.add(entry);
    img.onload = () => done(true);
    img.onerror = () => done(false);
    img.src = src;
  }
}
function startPreload() {
  clearTimeout(preloadResumeTimer);
  initPreloadQueue();
  if (!preloadStarted || !preloadQueue.length) return;
  preloadPaused = false;
  pumpPreload();
}
function pausePreload() {
  clearTimeout(preloadResumeTimer);
  preloadPaused = true;
  for (const entry of [...preloadActive]) entry.cancel();
}
function resumePreloadAfterHero() {
  if (!preloadStarted || !preloadQueue.length) return;
  const schedule = () => {
    clearTimeout(preloadResumeTimer);
    preloadResumeTimer = setTimeout(() => {
      if (['result', 'personality', 'share'].includes(route()[0])) { preloadPaused = false; pumpPreload(); }
    }, 1500);
  };
  const hero = root.querySelector('img.hero-portrait');
  if (!hero || hero.complete) schedule();
  else { hero.addEventListener('load', schedule, { once: true }); hero.addEventListener('error', schedule, { once: true }); }
}
function portrait(p, className = '') {
  const src = imagePath(p);
  const cls = className ? `portrait ${className}` : 'portrait';
  return src ? `<img class="${cls}" src="${esc(src)}" alt="${esc(fmt(C.gallery.imageAlt, { name:p.name }))}" ${className === 'hero-portrait' ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" width="800" height="800">` : `<div class="portrait-placeholder ${className}"><span class="empty-shirt" aria-hidden="true">${icon('plus', 22)}</span><span>${esc(C.gallery.artPending)}</span></div>`;
}
function toast(text) {
  const el = document.querySelector('#toast'); el.textContent = text; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 4200);
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(session)); saveAvailable = true; }
  catch { saveAvailable = false; }
}
function staticShareRoute() {
  const match = location.pathname.match(/^\/s\/([^/]+)(?:\/([^/]+))?\/?$/);
  if (!match) return null;
  try {
    const id = decodeURIComponent(match[1]);
    const variant = match[2] ? decodeURIComponent(match[2]) : undefined;
    return variant ? ['share', id, variant] : ['share', id];
  } catch { return null; }
}
function route() {
  if (!location.hash || location.hash === '#') {
    const shared = staticShareRoute();
    if (shared) return shared;
  }
  let parts; try { parts = decodeURIComponent(location.hash.slice(1) || '/').split('/').filter(Boolean); } catch { return ['']; }
  return parts;
}
function navigate(hash) {
  const target = hash.startsWith('#') ? hash : `#${hash}`;
  if (location.pathname.startsWith('/s/')) {
    history.replaceState(null, '', `/${target}`);
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
    return;
  }
  if (location.hash === target) render(); else location.hash = target;
}
function button(label, action, options = {}) {
  return `<button class="button ${options.secondary ? 'secondary' : ''} ${options.class || ''}" data-action="${action}" ${options.id ? `data-id="${esc(options.id)}"` : ''} ${options.variant ? `data-variant="${esc(options.variant)}"` : ''} ${options.disabled ? 'disabled' : ''}>${options.iconBefore ? icon(options.iconBefore, 17) : ''}${esc(label)}${options.icon ? icon(options.icon, 17) : ''}</button>`;
}
function header(page) {
  const links = C.brand?.links;
  const socials = !page && links
    ? `<div class="header-socials">${links.github?.url ? `<a class="header-social" href="${esc(links.github.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(links.github.label)}" title="${esc(links.github.label)}">${icon('github', 18)}</a>` : ''}${links.weibo?.url ? `<a class="header-social" href="${esc(links.weibo.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(links.weibo.label)}" title="${esc(links.weibo.label)}">${icon('weibo', 19)}</a>` : ''}</div>`
    : '';
  return `<header class="site-header"><div class="wrap site-header__inner"><a class="brand" href="#/" aria-label="${esc(C.brand.name)} ${esc(C.nav.home)}">${icon('ball', 22)}<span>${esc(C.brand.name)}</span></a><div class="site-header__right"><nav aria-label="${esc(C.brand.name)}"><a href="#/" ${!page ? 'aria-current="page"' : ''}>${esc(C.nav.home)}</a>${discovery ? `<a href="#/gallery" ${page === 'gallery' || page === 'personality' ? 'aria-current="page"' : ''}>${esc(C.nav.gallery)}</a>` : ''}</nav>${socials}</div></div></header>`;
}
function footer() {
  return `<footer class="site-footer wrap"><span>${esc(C.brand.copyright)}</span></footer>`;
}
function personalityFace(p, heading = 'h3', showLabel = false, portraitClass = '') {
  return `<div class="personality-face" data-persona="${esc(p.id)}">${showLabel ? `<p class="personality-face__label">${esc(C.gallery.typeLabel)}</p>` : ''}<${heading} class="personality-face__name" ${heading==='h1'?'tabindex="-1"':''}>${esc(p.name)}</${heading}><span class="personality-face__code">${esc(p.code)}</span><div class="personality-face__art">${portrait(p, portraitClass)}</div><p class="personality-face__quote">“${esc(p.quote)}”</p></div>`;
}
function card(p) {
  return `<a class="personality-card" href="#/personality/${esc(p.id)}" style="--character:${accent(p)}">${personalityFace(p)}</a>`;
}
function home() {
  const featured = [...new Set([...(discovery?.ids || []), ...C.home.featuredIds])].map(byId).filter(Boolean).slice(0, 3);
  const dims = dimCopy?.dimensions || C.home.model.dimensions;
  const mysteryBlock = discovery
    ? `<div class="unlocked-preview">${featured.map(p => `<a class="mini-persona" href="#/personality/${esc(p.id)}" style="--character:${accent(p)}">${portrait(p)}<span>${esc(p.name)}</span></a>`).join('')}</div><div class="cover-unlock-row"><span class="cover-unlock-note">${esc(C.home.unlockedNote)}</span><a class="inline-link" href="#/gallery">${esc(C.home.featuredAll)}</a></div>`
    : `<div class="mystery-slots" aria-hidden="true">${[0, 1, 2].map(() => `<div class="mystery-slot"><span class="mystery-slot__icon">${icon('lock', 18)}</span><span class="mystery-slot__bars"><span></span><span></span></span></div>`).join('')}</div><p class="cover-unlock-note">${esc(C.home.unlockNote)}</p>`;
  return `<main id="main" class="home-page wrap"><div class="home-stack"><section class="cover-card"><span class="cover-badge">${esc(C.home.badge)}</span><h1 class="cover-title" tabindex="-1">${esc(C.home.title)}</h1><p class="cover-intro">${esc(C.home.intro)}</p>${mysteryBlock}<div class="cover-actions">${button(session && !session.complete && !expired ? C.home.resume : C.home.start, 'start', { class: 'full-width' })}${discovery && session?.complete && !expired ? `<a class="cover-sublink" href="#/result">${esc(C.home.viewResult)}</a>` : ''}</div><p class="cover-meta">${esc(C.home.meta)}</p></section><section class="model-card"><h2 class="model-card__title">${esc(C.home.model.title)}</h2><div class="model-grid">${dims.map(d => `<div class="model-chip"><span class="model-chip__code">${esc(d.code)}</span><span class="model-chip__name">${esc(d.name)}</span></div>`).join('')}</div></section></div></main>`;
}
function galleryGrid() {
  const filtered = personas.filter(p => `${p.code} ${p.name} ${Object.values(p.displayNames || {}).join(' ')}`.toLowerCase().includes(gallerySearch.toLowerCase().trim()));
  return { html:filtered.length ? filtered.map(p=>card(p)).join('') : `<div class="empty-state"><p>${esc(C.gallery.empty)}</p>${button(C.gallery.clearSearch,'clear-search',{secondary:true})}</div>`, count:fmt(C.gallery.count,{count:filtered.length}) };
}
function gallery() {
  if (!discovery) return lockedGallery();
  const grid = galleryGrid();
  return `<main id="main" class="gallery-page wrap"><div class="gallery-heading"><h1 tabindex="-1">${esc(C.gallery.title)}</h1><p>${esc(C.gallery.intro)}</p></div><div class="gallery-tools"><div class="filter-tabs" role="group" aria-label="${esc(C.nav.gallery)}"><button data-action="filter" data-id="all" aria-pressed="true">${esc(C.gallery.all)}</button></div><label class="search-field">${icon('search',17)}<input type="search" id="gallery-search" aria-label="${esc(C.gallery.search)}" placeholder="${esc(C.gallery.search)}" value="${esc(gallerySearch)}"></label></div><p class="gallery-count" id="gallery-count" aria-live="polite">${esc(grid.count)}</p><div class="gallery-grid" id="gallery-grid">${grid.html}</div></main>`;
}
function detail(id, shared = false, variant = null) {
  const p = resolvePersona(id, shared ? variant : null);
  if (!p) return gallery();
  return `<main id="main" class="detail-page wrap"><a class="back-link" href="${!shared && discovery ? '#/gallery' : '#/'}">${icon('back',16)}${esc(!shared && discovery ? C.gallery.back : C.gallery.backHome)}</a><div class="detail-layout" style="--character:${accent(p)}"><div class="detail-art">${personalityFace(p,'h1',shared,'hero-portrait')}</div><article class="detail-copy"><div class="description">${p.description.length ? p.description.map(t=>`<p>${esc(t)}</p>`).join('') : `<p>${esc(C.gallery.shortPending)}</p>`}</div><div class="detail-actions">${button(C.gallery.test,'start')}${!shared && discovery ? button(C.gallery.preview,'sample',{id:p.id,secondary:true}) : ''}</div></article></div></main>`;
}
function quiz() {
  if (!session || expired) { setTimeout(()=>navigate('/'),0); return ''; }
  const path = reconcile(session,rules);
  const q = questions.find(q=>q.id===path[session.cursor]);
  const value = session.answers[q.id], answered=isAnswered(session.answers,q.id);
  const done = path.filter(id=>isAnswered(session.answers,id)).length;
  const total = path.length;
  let options;
  if (q.type === 'scale') options = C.quiz.scale.map((text,i)=>({id:i,text}));
  else options = session.optionOrder[q.id].map(id=>q.options.find(o=>o.id===id));
  const selected = id => q.type === 'multi' ? Array.isArray(value)&&value.includes(id) : answered && value===id;
  const hint = q.type === 'multi' ? C.quiz.multiHint : '';
  const isLast = session.cursor===path.length-1;
  return `<main id="main" class="quiz-page wrap"><div class="quiz-shell"><div class="quiz-bar"><a class="back-link" href="#/">${icon('back',16)}${esc(C.quiz.exit)}</a><div class="quiz-bar__right"><span class="quiz-counter">${String(session.cursor+1).padStart(2,'0')} <span class="muted">/ ${total}</span></span><button class="quiet-button" data-action="restart">${esc(C.quiz.restart)}</button></div></div><div class="progress-track" role="progressbar" aria-label="${esc(C.quiz.title)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><span style="width:${Math.max(2, done/total*100)}%"></span></div><section class="quiz-card"><h1 class="question-title" tabindex="-1">${esc(q.text)}</h1>${hint ? `<p class="question-hint">${esc(hint)}</p>` : ''}<div class="options" role="${q.type==='multi'?'group':'radiogroup'}" aria-label="${esc(q.text)}">${options.map((o,i)=>`<button class="option ${selected(o.id)?'selected':''}" data-option="${esc(o.id)}" data-question="${q.id}" tabindex="${q.type==='multi'||o.id===(value===null||value===undefined?options[0].id:value)?0:-1}" role="${q.type==='multi'?'checkbox':'radio'}" aria-checked="${selected(o.id)}"><span class="option-letter">${q.type==='scale'?String(i+1).padStart(2,'0'):String.fromCharCode(65+i)}</span><span class="option-text">${esc(o.text)}</span><span class="option-indicator">${selected(o.id)?icon('check',14):''}</span></button>`).join('')}</div></section><div class="quiz-bottom">${button(C.quiz.previous,'previous',{secondary:true,iconBefore:'back',disabled:session.cursor===0})}${button(isLast?C.quiz.finish:C.quiz.next,'next',{icon:'arrow',disabled:advancing||!answered||(q.type==='multi'&&!value?.length)})}</div><p class="quiz-save-hint">${esc(saveAvailable?C.quiz.saved:C.quiz.unsaved)}</p></div></main>`;
}
function radarSvg(items, copyByCode, ariaLabel) {
  const cx = 230, cy = 180, r = 104, n = items.length;
  const angle = i => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i, ratio) => [cx + Math.cos(angle(i)) * r * ratio, cy + Math.sin(angle(i)) * r * ratio];
  const poly = ratios => ratios.map((ratio, i) => pt(i, ratio).map(v => v.toFixed(1)).join(',')).join(' ');
  const rings = [0.25, 0.5, 0.75, 1].map(ratio =>
    `<polygon class="radar-ring" points="${poly(items.map(() => ratio))}"/>`
  ).join('');
  const axes = items.map((_, i) => {
    const [x, y] = pt(i, 1);
    return `<line class="radar-axis" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
  }).join('');
  const dataPoints = poly(items.map(d => d.score / 100));
  const dots = items.map((d, i) => {
    const [x, y] = pt(i, d.score / 100);
    return `<circle class="radar-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2"/>`;
  }).join('');
  const labels = items.map((d, i) => {
    const a = angle(i);
    const cos = Math.cos(a), sin = Math.sin(a);
    const lx = cx + cos * (r + 26);
    const ly = cy + sin * (r + 22);
    const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
    const dyName = sin < -0.8 ? -8 : sin > 0.8 ? 10 : -2;
    const info = copyByCode[d.code];
    return `<g class="radar-label" text-anchor="${anchor}"><text class="radar-label__name" x="${lx.toFixed(1)}" y="${(ly + dyName).toFixed(1)}">${esc(d.code)} ${esc(info?.name || '')}</text><text class="radar-label__score" x="${lx.toFixed(1)}" y="${(ly + dyName + 16).toFixed(1)}">${esc(d.tier)} · ${d.score}${esc(dimCopy.ui.scoreUnit)}</text></g>`;
  }).join('');
  return `<svg class="radar-svg" viewBox="0 0 460 360" role="img" aria-label="${esc(ariaLabel)}">${rings}${axes}<polygon class="radar-area" points="${dataPoints}"/>${dots}${labels}</svg>`;
}
function dimensionSection(report, answers, persona) {
  if (!dimCopy || !dimRules || !answers) return '';
  const profile = evaluateDimensions(answers, dimRules);
  const copyByCode = Object.fromEntries(dimCopy.dimensions.map(d => [d.code, d]));
  const ui = dimCopy.ui;
  const topInfo = profile.top ? copyByCode[profile.top.code] : null;
  const topLabel = profile.top ? `${profile.top.code} ${topInfo?.name || ''}` : '—';
  const matchText = report.hardTriggered ? ui.statMatchTrigger : `${report.matchPercent}%`;
  const pillText = report.hardTriggered
    ? fmt(ui.pillTrigger, { highCount: profile.highCount, total: profile.total })
    : fmt(ui.pillRegular, { match: report.matchPercent, highCount: profile.highCount, total: profile.total });
  const cards = profile.items.map(d => {
    const info = copyByCode[d.code];
    const tierInfo = info?.tiers?.[d.tier] || { tag: '', description: '' };
    return `<article class="dim-card"><div class="dim-card__head"><div class="dim-card__title"><h3><span class="dim-card__code">${esc(d.code)}</span> ${esc(info?.name || d.code)}</h3>${tierInfo.tag ? `<span class="dim-card__tag">${esc(tierInfo.tag)}</span>` : ''}</div><span class="dim-card__score" data-tier="${esc(d.tier)}">${esc(d.tier)} / ${d.score}${esc(ui.scoreUnit)}</span></div><p class="dim-card__desc">${esc(tierInfo.description)}</p></article>`;
  }).join('');
  return `<section class="dim-section" style="--character:${accent(persona)}"><div class="dim-header"><h2>${esc(ui.sectionTitle)}</h2><span class="dim-pill">${esc(pillText)}</span></div><div class="dim-stats"><div class="dim-stat"><span class="dim-stat__label">${esc(ui.statMatchLabel)}</span><strong class="dim-stat__value">${esc(matchText)}</strong></div><div class="dim-stat"><span class="dim-stat__label">${esc(ui.statHighLabel)}</span><strong class="dim-stat__value">${profile.highCount}/${profile.total}</strong></div><div class="dim-stat"><span class="dim-stat__label">${esc(ui.statTopLabel)}</span><strong class="dim-stat__value">${esc(topLabel)}</strong></div></div><div class="dim-radar-wrap">${radarSvg(profile.items, copyByCode, ui.radarAriaLabel)}</div><div class="dim-details"><h3 class="dim-details__title">${esc(ui.detailTitle)}</h3><div class="dim-list">${cards}</div></div></section>`;
}
function result(sampleId) {
  const sample = Boolean(sampleId);
  if (sampleId && !byId(sampleId)) return gallery();
  if (!sample && (!session || !session.complete || expired)) return `<main id="main" class="empty-result wrap"><div class="empty-card"><h1 tabindex="-1">${esc(C.result.noResult)}</h1>${button(C.result.begin,'start',{class:'full-width'})}</div></main>`;
  const report = sample ? { status:'clear', primary:sampleId, missing:[], candidates:[] } : evaluateResult(session.answers, rules);
  const variant = !sample && report.displayNameKey && report.displayNameKey !== rules.flow.expert.defaultNameKey ? report.displayNameKey : null;
  const p = resolvePersona(report.primary, !sample ? report.displayNameKey : null);
  const dimsHtml = !sample && p ? dimensionSection(report, session.answers, p) : '';
  return `<main id="main" class="result-page wrap">${sample ? `<div class="result-heading"><span class="result-status">${esc(C.result.sample)}</span></div>` : ''}<div class="result-layout" style="--character:${accent(p)}"><section class="result-poster">${personalityFace(p,'h1',!sample,'hero-portrait')}</section><div class="result-copy"><div class="description result-description">${p.description.length ? p.description.map(t=>`<p>${esc(t)}</p>`).join('') : `<p>${esc(C.gallery.shortPending)}</p>`}</div><div class="result-actions">${button(C.result.save,'save-image',{id:p.id,iconBefore:'download',class:'full-width'})}${button(C.result.share,'share-link',{id:p.id,variant,secondary:true,iconBefore:'share',class:'full-width'})}</div><div class="result-bottom-actions">${button(C.result.retake,'restart',{secondary:true})}${discovery ? `<a class="inline-link" href="#/gallery">${esc(C.result.others)}</a>` : ''}</div></div></div>${dimsHtml}</main>`;
}
function render({ focus=true }={}) {
  clearTimeout(autoNextTimer);
  const [page,id,variant]=route();
  if (page==='result'||page==='personality'||page==='share'||page==='gallery') pausePreload();
  const prerendered = root.dataset.prerendered;
  const canReuseHome = prerendered === 'home' && !page && !discovery && (!session || session.complete || expired);
  const canReuseShare = prerendered === 'share' && page === 'share' && !discovery
    && root.dataset.prerenderedId === (id || '') && (root.dataset.prerenderedVariant || '') === (variant || '');
  delete root.dataset.prerendered;
  delete root.dataset.prerenderedId;
  delete root.dataset.prerenderedVariant;
  if (!canReuseHome && !canReuseShare) {
    const content=page==='gallery'?gallery():page==='personality'?detail(id,false):page==='share'?detail(id,true,variant):page==='quiz'?quiz():page==='result'?result(id):home();
    root.innerHTML=header(page)+content+footer();
  }
  document.documentElement.classList.remove('route-pending');
  if (page==='quiz') startPreload();
  else if (page==='result'||page==='personality'||page==='share') resumePreloadAfterHero();
  const pageTitle = page==='gallery' ? C.nav.gallery
    : page==='quiz' ? C.nav.start
    : page==='personality' && byId(id) ? byId(id).name
    : page==='share' && byId(id) ? resolvePersona(id, variant).name
    : page==='result' ? (id && byId(id) ? byId(id).name : (!id && session?.complete && !expired ? (() => { const r = evaluateResult(session.answers, rules); return resolvePersona(r.primary, r.displayNameKey)?.name || C.home.title; })() : C.home.title))
    : C.home.title;
  document.title=`${C.brand.name} · ${pageTitle}`;
  if (focus) requestAnimationFrame(()=>{document.querySelector('main h1')?.focus({preventScroll:true});});
}
async function confirmAction(kind) {
  const d=document.querySelector('#confirm-dialog');
  const restart=kind==='restart';
  d.innerHTML=`<form method="dialog"><h2>${esc(restart?C.quiz.restartTitle:C.quiz.quitTitle)}</h2><p>${esc(restart?C.quiz.restartBody:C.quiz.quitBody)}</p><div class="dialog-actions"><button class="button secondary full-width" value="cancel" autofocus>${esc(C.quiz.cancel)}</button><button class="button full-width" value="confirm">${esc(restart?C.quiz.confirmRestart:C.quiz.confirmQuit)}</button></div></form>`;
  d.setAttribute('aria-label',restart?C.quiz.restartTitle:C.quiz.quitTitle); d.showModal();
  return new Promise(resolve=>d.addEventListener('close',()=>resolve(d.returnValue==='confirm'),{once:true}));
}
function newSession() { session=createSession(questions,rules);expired=false;save();navigate('/quiz'); }
async function exportImage(id) {
  const source=byId(id); if(!source)return;
  const sample=Boolean(route()[1]);
  const report=!sample&&session?evaluateResult(session.answers,rules):null;
  const p=resolvePersona(id, !sample ? report?.displayNameKey : null);
  const btn=document.querySelector('[data-action="save-image"]');
  if(btn?.disabled)return;
  if(btn){btn.disabled=true;btn.setAttribute('aria-busy','true');btn.textContent=C.result.saving;}
  try {
    if(imageExport?.url?.startsWith('blob:'))URL.revokeObjectURL(imageExport.url);
    const { makeShareImage } = await import('./share.js');
    const imgSrc=imagePath(p);
    const heroImg=document.querySelector('.result-poster img.portrait');
    const loadedImg=imgSrc && heroImg && heroImg.complete && heroImg.naturalWidth > 0 && new URL(heroImg.getAttribute('src') || '', document.baseURI).href === new URL(imgSrc, document.baseURI).href ? heroImg : null;
    imageExport=await makeShareImage({...p,accent:accent(p),image:imgSrc,loadedImg},C.share,sample);
    const inAppWebView=/MicroMessenger|Douban|Weibo|QQ\/|MQQBrowser.*TBS|DingTalk|AlipayClient|xiaohongshu|RedBook|BytedanceWebview/i.test(navigator.userAgent);
    const canNativeShare = (() => {
      if (inAppWebView || !imageExport.blob) return false;
      try {
        return Boolean(navigator.canShare && navigator.canShare({ files: [new File([imageExport.blob], imageExport.filename, { type: 'image/png' })] }));
      } catch { return false; }
    })();
    const hintText = inAppWebView ? '长按下方图片即可保存到相册（当前内置浏览器不支持直接点击下载）。' : C.share.hint;
    const actionsHtml = inAppWebView
      ? `<button class="button secondary full-width" data-action="close-image">${esc(C.common.close)}</button>`
      : `<a class="button" href="${imageExport.url}" download="${imageExport.filename}">${icon('download',17)}${esc(C.share.download)}</a>${canNativeShare?button(C.share.native,'native-share',{secondary:true,iconBefore:'share'}):''}`;
    const d=document.querySelector('#image-dialog');d.scrollTop=0;
    d.innerHTML=`<div class="image-dialog-top"><p>${esc(hintText)}</p><button class="icon-button" data-action="close-image" aria-label="${esc(C.share.close)}">${icon('close',18)}</button></div><img src="${imageExport.dataUrl}" alt="${esc(p.name)} ${esc(C.result.save)}"><div class="image-dialog-actions">${actionsHtml}</div>`;
    d.setAttribute('aria-label',C.result.save);d.showModal();
  } catch {toast(C.share.error);}
  finally {if(btn){btn.disabled=false;btn.removeAttribute('aria-busy');btn.innerHTML=icon('download',17)+esc(C.result.save);}}
}
async function handleAction(action,id,variant) {
  clearTimeout(autoNextTimer);
  if(action==='start') {
    if(session&&!session.complete&&!expired)navigate('/quiz'); else newSession();
  } else if(action==='restart'||action==='quit') {
    if(session && Object.keys(session.answers).length && !await confirmAction(action))return;
    if(action==='restart')newSession();else{session=null;try{localStorage.removeItem(STORAGE_KEY);}catch{}navigate('/');}
  } else if(action==='next'&&!advancing&&session) {
    const path=reconcile(session,rules);if(!isAnswered(session.answers,path[session.cursor]))return;
    advancing=true;setTimeout(()=>{advancing=false;const next=document.querySelector('[data-action="next"]');if(next&&session){const current=reconcile(session,rules)[session.cursor];next.disabled=!isAnswered(session.answers,current);}},260);
    const unanswered=path.findIndex((q,i)=>i<=session.cursor&&!isAnswered(session.answers,q));
    if(unanswered>=0)session.cursor=unanswered;
    else if(session.cursor===path.length-1) {session.complete=true;save();rememberCompletion();navigate('/result');return;}
    else session.cursor++;
    save();render();window.scrollTo({top:0,behavior:'auto'});
  } else if(action==='previous'&&session) {session.cursor=Math.max(0,session.cursor-1);session.complete=false;save();render();window.scrollTo({top:0,behavior:'auto'});
  } else if(action==='filter') {galleryFilter=id;const grid=galleryGrid();document.querySelector('#gallery-grid').innerHTML=grid.html;document.querySelector('#gallery-count').textContent=grid.count;document.querySelectorAll('[data-action="filter"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===id)));
  } else if(action==='clear-search'){gallerySearch='';const input=document.querySelector('#gallery-search');if(input)input.value='';const grid=galleryGrid();document.querySelector('#gallery-grid').innerHTML=grid.html;document.querySelector('#gallery-count').textContent=grid.count;input?.focus();
  } else if(action==='sample')navigate(`/result/${id}`);
  else if(action==='save-image')await exportImage(id);
  else if(action==='close-image')document.querySelector('#image-dialog').close();
  else if(action==='native-share'&&imageExport){try{await navigator.share({files:[new File([imageExport.blob],imageExport.filename,{type:'image/png'})],title:C.brand.name});}catch(error){if(error.name!=='AbortError')toast(C.share.error);}}
  else if(action==='share-link') {
    const isLocal = ['localhost','127.0.0.1'].includes(location.hostname);
    const useStaticShare = document.querySelector('meta[name="fbti-share-mode"]')?.content === 'static' && location.protocol !== 'file:';
    let url;
    if (useStaticShare) {
      const sharePath = variant ? `/s/${encodeURIComponent(id)}/${encodeURIComponent(variant)}` : `/s/${encodeURIComponent(id)}`;
      url = new URL(sharePath, location.origin);
    } else {
      const basePath = location.pathname.startsWith('/s/') ? '/' : location.pathname;
      url = new URL(basePath, location.origin);
      url.hash = variant ? `/share/${encodeURIComponent(id)}/${encodeURIComponent(variant)}` : `/share/${encodeURIComponent(id)}`;
    }
    try {await navigator.clipboard.writeText(url.href);toast(isLocal?C.result.shareLocal:C.result.shared);}
    catch {const d=document.querySelector('#confirm-dialog');d.innerHTML=`<form method="dialog"><h2>${esc(C.share.copyFailed)}</h2><input class="copy-url" value="${esc(url.href)}" readonly aria-label="${esc(C.result.share)}"><button class="button full-width" value="close">${esc(C.common.close)}</button></form>`;d.showModal();d.querySelector('input').select();}
  }
}
function selectOption(option, { autoAdvance = true } = {}) {
  const q=questions.find(q=>q.id===option.dataset.question);
  const id=q.type==='scale'?Number(option.dataset.option):option.dataset.option;
  if(q.type==='multi'){
    let values=Array.isArray(session.answers[q.id])?[...session.answers[q.id]]:[];
    if(rules.flow.league.exclusive.includes(id))values=values.includes(id)?[]:[id];
    else {values=values.filter(v=>!rules.flow.league.exclusive.includes(v));values=values.includes(id)?values.filter(v=>v!==id):[...values,id];}
    if(values.length)session.answers[q.id]=values;else delete session.answers[q.id];
  }else session.answers[q.id]=id;
  session.complete=false;reconcile(session,rules);save();render({focus:false});
  document.querySelector(`[data-option="${id}"]`)?.focus({preventScroll:true});
  if(autoAdvance&&q.type!=='multi'){const activeSession=session;const cursor=session.cursor;autoNextTimer=setTimeout(()=>{if(session===activeSession&&session.cursor===cursor&&route()[0]==='quiz')handleAction('next').catch(()=>toast(C.common.error));},280);}
}
document.addEventListener('click',event=>{
  if(event.target.closest('.skip-link')){event.preventDefault();const main=document.querySelector('main');if(main){main.tabIndex=-1;main.focus({preventScroll:true});main.scrollIntoView({block:'start'});}return;}
  const hashLink=event.target.closest('a[href^="#/"]');
  if(hashLink&&location.pathname.startsWith('/s/')){event.preventDefault();navigate(hashLink.getAttribute('href').slice(1));return;}
  const option=event.target.closest('[data-option]');
  if(option&&session){selectOption(option,{autoAdvance:true});return;}
  const target=event.target.closest('[data-action]');if(target&&!target.disabled)handleAction(target.dataset.action,target.dataset.id,target.dataset.variant).catch(()=>toast(C.common.error));
});
document.addEventListener('keydown',event=>{
  const option=event.target.closest('[role="radio"][data-option]');if(!option)return;
  if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft','Home','End'].includes(event.key)){
    event.preventDefault();const options=[...document.querySelectorAll('[role="radio"][data-option]')];let i=options.indexOf(option);
    if(event.key==='Home')i=0;else if(event.key==='End')i=options.length-1;else i=(i+(event.key==='ArrowDown'||event.key==='ArrowRight'?1:-1)+options.length)%options.length;
    if(session)selectOption(options[i],{autoAdvance:false});
  }
});
document.addEventListener('input',event=>{if(event.target.id==='gallery-search'){gallerySearch=event.target.value;const grid=galleryGrid();document.querySelector('#gallery-grid').innerHTML=grid.html;document.querySelector('#gallery-count').textContent=grid.count;}});
window.addEventListener('hashchange',()=>{render();window.scrollTo({top:0,behavior:'auto'});});
window.addEventListener('storage',event=>{if(!C)return;if(event.key===DISCOVERY_KEY){discovery=readDiscovery(event.newValue);render({focus:false});return;}if(event.key!==STORAGE_KEY)return;try{const incoming=event.newValue?JSON.parse(event.newValue):null;if(incoming&&!validateSession(incoming,questions,rules)){expired=true;toast(C.quiz.expired);return;}session=incoming;expired=false;rememberCompletion();render({focus:false});toast(C.quiz.synced);}catch{toast(C.quiz.badProgress);}});
async function fetchJson(path, { retries = 2, cache = 'default' } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const r = await fetch(path, { cache });
      if (!r.ok) {
        if (r.status >= 500 || r.status === 429) throw new Error(`HTTP ${r.status}: ${path}`);
        throw Object.assign(new Error(`HTTP ${r.status}: ${path}`), { noRetry: true });
      }
      return await r.json();
    } catch (err) {
      lastError = err;
      if (err?.noRetry || attempt === retries) break;
      await new Promise(resolve => setTimeout(resolve, attempt === 0 ? 350 : 900));
    }
  }
  throw lastError;
}

try {
  const bundlePath = document.querySelector('meta[name="fbti-bundle"]')?.content;
  if (bundlePath) {
    const bundle = await fetchJson(bundlePath, { cache: 'default' });
    C = bundle.site;
    questions = bundle.questions.questions;
    personas = bundle.personalities.personalities;
    rules = bundle.rules;
    dimCopy = bundle.dimensions;
    dimRules = bundle.dimensionRules;
  } else {
    const load = path => fetchJson(path, { cache: 'no-cache' });
    const [copy,qs,ps,r,dc,dr]=await Promise.all([load('/content/site.json'),load('/content/questions.json'),load('/content/personalities.json'),load('/src/logic/rules.json'),load('/content/dimensions.json'),load('/src/logic/dimension-rules.json')]);
    C=copy;questions=qs.questions;personas=ps.personalities;rules=r;dimCopy=dc;dimRules=dr;
  }
  document.querySelector('.skip-link').textContent=C.nav.skip;
  try {const raw=localStorage.getItem(STORAGE_KEY);if(raw){const saved=migrateSession(JSON.parse(raw),questions,rules);if(validateSession(saved,questions,rules)){session=saved;save();}else expired=true;}}catch{saveAvailable=false;}
  try { discovery=readDiscovery(localStorage.getItem(DISCOVERY_KEY)); } catch {}
  if (!expired) rememberCompletion();
  render({focus:location.hash.length>1});if(expired)toast(C.quiz.expired);
} catch {
  document.documentElement.classList.remove('route-pending');
  const hint = location.protocol === 'file:'
    ? '请通过本地预览服务打开页面，不要直接双击 index.html。'
    : '网络连接异常或页面资料加载失败，请稍后刷新重试。';
  root.innerHTML=`<main class="empty-result wrap"><div class="empty-card"><h1>页面资料暂时无法加载</h1><p>${hint}</p><button class="button full-width" id="reload">重新加载</button></div></main>`;
  document.querySelector('#reload').addEventListener('click',()=>location.reload());
}
