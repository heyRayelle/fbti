#!/usr/bin/env python3
"""Validate editable JSON and build optimized static dist/ for Cloudflare Workers Assets. Never publishes anything."""
from __future__ import annotations
import argparse
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
from pathlib import Path
from urllib.parse import quote

SITE_ORIGIN = 'https://www.fbti24.com'

ICONS = {
    'github': lambda size=18: (
        f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
        '<path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 '
        '0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466'
        '-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647'
        '.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446'
        '-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909'
        '-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848'
        '-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688'
        '.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"/></svg>'
    ),
    'weibo': lambda size=19: (
        f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
        '<path d="M10.1 19.6c-4.3.4-8-1.5-8.2-4.3-.3-2.8 3-5.4 7.3-5.8 4.3-.4 8 1.5 8.2 4.3.3 2.8-3 5.4-7.3 '
        '5.8Zm9.6-9.5c-.4-.1-.6-.2-.4-.7.4-1 .5-1.9 0-2.5-.8-1-2.9-.9-5.3 0 0 0-.8.3-.6-.3.4-1.2.3-2.2-.3'
        '-2.8-1.3-1.3-4.8.1-7.8 3.1C3 9.2 1.7 11.6 1.7 13.7c0 3.9 5 6.3 9.9 6.3 6.4 0 10.7-3.7 10.7-6.7 0'
        '-1.8-1.5-2.8-2.6-3.2Zm-8.8 7.5c-2.6.3-4.9-.9-5.1-2.6-.2-1.7 1.8-3.4 4.4-3.7 2.6-.3 4.9.9 5.1 2.6.2 '
        '1.7-1.8 3.4-4.4 3.7Zm-1-4.7c-1.2.1-2.3.9-2.4 1.9-.1 1 .8 1.7 2 1.6 1.2-.1 2.3-.9 2.4-1.9.1-1-.8'
        '-1.7-2-1.6Zm-.6 1.9c-.3 0-.6-.2-.5-.5 0-.3.3-.5.6-.5.3 0 .6.2.5.5 0 .3-.3.5-.6.5Zm7.8-10.1c1.6.4 '
        '2.7 1.6 2.9 3.1.1.5.5.8 1 .7.5-.1.8-.5.7-1-.3-2.3-2-4.1-4.3-4.6-.5-.1-1 .2-1.1.7-.1.5.2 1 .8 '
        '1.1Zm-.4 2.3c.7.2 1.3.8 1.4 1.5.1.4.4.7.9.6.4-.1.7-.5.6-.9-.2-1.3-1.2-2.4-2.5-2.7-.4-.1-.9.2-1 '
        '.6-.1.4.2.8.6.9Z"/></svg>'
    ),
    'ball': lambda size=22: (
        f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<circle cx="12" cy="12" r="9"/><path d="m12 7 5 4-2 6H9l-2-6 5-4ZM12 7V3M7 11l-4-1m6 7-3 3m9-3 3 3m-1-9 4-1"/></svg>'
    ),
    'lock': lambda size=18: (
        f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>'
    ),
    'back': lambda size=16: (
        f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<path d="m14 5-7 7 7 7"/></svg>'
    ),
    'plus': lambda size=22: (
        f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<path d="M12 5v14M5 12h14"/></svg>'
    ),
}


def esc(value) -> str:
    return html.escape('' if value is None else str(value), quote=True)


def minify_css(css: str) -> str:
    # Conservative CSS minifier: preserves calc() operators, media queries, and quoted strings.
    out = []
    i, n = 0, len(css)
    while i < n:
        ch = css[i]
        if ch in ('"', "'"):
            quote_ch = ch
            j = i + 1
            while j < n:
                if css[j] == '\\':
                    j += 2
                    continue
                if css[j] == quote_ch:
                    j += 1
                    break
                j += 1
            out.append(css[i:j])
            i = j
        elif css[i:i + 2] == '/*':
            end = css.find('*/', i + 2)
            i = n if end == -1 else end + 2
        else:
            start = i
            while i < n and css[i] not in ('"', "'") and css[i:i + 2] != '/*':
                i += 1
            chunk = re.sub(r'\s+', ' ', css[start:i])
            chunk = re.sub(r'\s*([{};,])\s*', r'\1', chunk)
            chunk = re.sub(r':\s+', ':', chunk)
            chunk = chunk.replace(';}', '}')
            out.append(chunk)
    return ''.join(out).strip()


def bundle_entry_js(root: Path) -> str:
    """Bundle engine.js + session.js + discovery.js + app.js into one ES module.
    share.js remains a separate lazy chunk loaded via dynamic import('./share.js')."""
    import_re = re.compile(r'^\s*import\s+[^;\n]+?\s+from\s+[\'"]\.[^\'"]+[\'"];?\s*$', re.M)
    export_re = re.compile(r'^export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)', re.M)

    parts = []
    for rel in ['src/logic/engine.js', 'src/logic/session.js', 'src/discovery.js']:
        src = (root / rel).read_text(encoding='utf-8')
        src = import_re.sub('', src)
        src = export_re.sub('', src).strip()
        parts.append(f'// --- {rel} ---\n{src}')

    app_src = (root / 'src/app.js').read_text(encoding='utf-8')
    app_src = import_re.sub('', app_src).strip()
    parts.append(f'// --- src/app.js ---\n{app_src}')
    return '\n\n'.join(parts) + '\n'


def render_header(site: dict, page: str = '') -> str:
    brand = site['brand']
    links = brand.get('links') or {}
    socials = ''
    if not page and links:
        gh = links.get('github') or {}
        wb = links.get('weibo') or {}
        gh_html = (
            f'<a class="header-social" href="{esc(gh["url"])}" target="_blank" rel="noopener noreferrer" '
            f'aria-label="{esc(gh["label"])}" title="{esc(gh["label"])}">{ICONS["github"](18)}</a>'
        ) if gh.get('url') else ''
        wb_html = (
            f'<a class="header-social" href="{esc(wb["url"])}" target="_blank" rel="noopener noreferrer" '
            f'aria-label="{esc(wb["label"])}" title="{esc(wb["label"])}">{ICONS["weibo"](19)}</a>'
        ) if wb.get('url') else ''
        socials = f'<div class="header-socials">{gh_html}{wb_html}</div>'
    current = ' aria-current="page"' if not page else ''
    return (
        f'<header class="site-header"><div class="wrap site-header__inner">'
        f'<a class="brand" href="#/" aria-label="{esc(brand["name"])} {esc(site["nav"]["home"])}">'
        f'{ICONS["ball"](22)}<span>{esc(brand["name"])}</span></a>'
        f'<div class="site-header__right"><nav aria-label="{esc(brand["name"])}">'
        f'<a href="#/"{current}>{esc(site["nav"]["home"])}</a></nav>{socials}</div>'
        f'</div></header>'
    )


def render_footer(site: dict) -> str:
    return f'<footer class="site-footer wrap"><span>{esc(site["brand"]["copyright"])}</span></footer>'


def render_home_html(site: dict, dim_copy: dict) -> str:
    home = site['home']
    dims = dim_copy.get('dimensions') or home['model']['dimensions']
    slots = ''.join(
        f'<div class="mystery-slot"><span class="mystery-slot__icon">{ICONS["lock"](18)}</span>'
        '<span class="mystery-slot__bars"><span></span><span></span></span></div>'
        for _ in range(3)
    )
    chips = ''.join(
        f'<div class="model-chip"><span class="model-chip__code">{esc(d["code"])}</span>'
        f'<span class="model-chip__name">{esc(d["name"])}</span></div>'
        for d in dims
    )
    main = (
        '<main id="main" class="home-page wrap"><div class="home-stack">'
        f'<section class="cover-card">'
        f'<span class="cover-badge">{esc(home["badge"])}</span>'
        f'<h1 class="cover-title" tabindex="-1">{esc(home["title"])}</h1>'
        f'<p class="cover-intro">{esc(home["intro"])}</p>'
        f'<div class="mystery-slots" aria-hidden="true">{slots}</div>'
        f'<p class="cover-unlock-note">{esc(home["unlockNote"])}</p>'
        f'<div class="cover-actions"><button class="button  full-width" data-action="start">{esc(home["start"])}</button></div>'
        f'<p class="cover-meta">{esc(home["meta"])}</p>'
        '</section>'
        f'<section class="model-card">'
        f'<h2 class="model-card__title">{esc(home["model"]["title"])}</h2>'
        f'<div class="model-grid">{chips}</div>'
        '</section>'
        '</div></main>'
    )
    return render_header(site, '') + main + render_footer(site)


def render_share_html(site: dict, persona: dict, name: str, description: list[str]) -> str:
    gallery = site['gallery']
    accent = persona['accent'] if re.fullmatch(r'#[0-9a-fA-F]{6}', persona.get('accent', '')) else '#365b7a'
    img = persona.get('image') or ''
    if re.fullmatch(r'assets/characters/[a-z0-9_.-]+\.(png|webp|jpg|svg)', img, re.I):
        alt = gallery['imageAlt'].replace('{name}', name)
        portrait_html = (
            f'<img class="portrait hero-portrait" src="/{esc(img)}" alt="{esc(alt)}" '
            'fetchpriority="high" decoding="async" width="800" height="800">'
        )
    else:
        portrait_html = (
            f'<div class="portrait-placeholder hero-portrait"><span class="empty-shirt" aria-hidden="true">'
            f'{ICONS["plus"](22)}</span><span>{esc(gallery["artPending"])}</span></div>'
        )
    desc_html = (
        ''.join(f'<p>{esc(t)}</p>' for t in description)
        if description
        else f'<p>{esc(gallery["shortPending"])}</p>'
    )
    face = (
        f'<div class="personality-face" data-persona="{esc(persona["id"])}">'
        f'<p class="personality-face__label">{esc(gallery["typeLabel"])}</p>'
        f'<h1 class="personality-face__name" tabindex="-1">{esc(name)}</h1>'
        f'<span class="personality-face__code">{esc(persona["code"])}</span>'
        f'<div class="personality-face__art">{portrait_html}</div>'
        f'<p class="personality-face__quote">“{esc(persona["quote"])}”</p>'
        '</div>'
    )
    main = (
        '<main id="main" class="detail-page wrap">'
        f'<a class="back-link" href="#/">{ICONS["back"](16)}{esc(gallery["backHome"])}</a>'
        f'<div class="detail-layout" style="--character:{accent}">'
        f'<div class="detail-art">{face}</div>'
        f'<article class="detail-copy"><div class="description">{desc_html}</div>'
        f'<div class="detail-actions"><button class="button  " data-action="start">{esc(gallery["test"])}</button></div>'
        '</article></div></main>'
    )
    return render_header(site, 'share') + main + render_footer(site)


def build_html_document(
    template: str,
    *,
    inline_css: str,
    bundle_url: str,
    app_url: str,
    prerender_attr: str,
    prerender_html: str,
    has_favicon_ico: bool,
    has_apple_icon: bool,
    static_share: bool,
    extra_head_tags: list[str] | None = None,
    title: str | None = None,
    description: str | None = None,
    canonical: str | None = None,
    anti_flash: bool = True,
) -> str:
    doc = template
    if title is not None:
        doc = re.sub(r'<title>.*?</title>', f'<title>{esc(title)}</title>', doc, count=1, flags=re.S)
        doc = re.sub(r'(<meta property="og:title" content=")[^"]*(">)', rf'\g<1>{esc(title)}\g<2>', doc, count=1)
        doc = re.sub(r'(<meta name="twitter:title" content=")[^"]*(">)', rf'\g<1>{esc(title)}\g<2>', doc, count=1)
    if description is not None:
        doc = re.sub(r'(<meta name="description" content=")[^"]*(">)', rf'\g<1>{esc(description)}\g<2>', doc, count=1)
        doc = re.sub(r'(<meta property="og:description" content=")[^"]*(">)', rf'\g<1>{esc(description)}\g<2>', doc, count=1)
        doc = re.sub(r'(<meta name="twitter:description" content=")[^"]*(">)', rf'\g<1>{esc(description)}\g<2>', doc, count=1)
    if canonical is not None:
        doc = re.sub(r'(<link rel="canonical" href=")[^"]*(">)', rf'\g<1>{esc(canonical)}\g<2>', doc, count=1)
        doc = re.sub(r'(<meta property="og:url" content=")[^"]*(">)', rf'\g<1>{esc(canonical)}\g<2>', doc, count=1)

    icon_lines = ['    <link rel="icon" href="/assets/favicon.svg?v=2" type="image/svg+xml">']
    if has_favicon_ico:
        icon_lines.append('    <link rel="icon" href="/favicon.ico" sizes="32x32">')
    if has_apple_icon:
        icon_lines.append('    <link rel="apple-touch-icon" href="/apple-touch-icon.png">')

    head_inject = [
        *icon_lines,
        f'    <meta name="fbti-bundle" content="{bundle_url}">',
    ]
    if static_share:
        head_inject.append('    <meta name="fbti-share-mode" content="static">')
    head_inject.extend([
        f'    <link rel="preload" href="{bundle_url}" as="fetch" crossorigin>',
        f'    <link rel="modulepreload" href="{app_url}">',
    ])
    if extra_head_tags:
        head_inject.extend(f'    {tag}' for tag in extra_head_tags)
    head_inject.append(f'    <style>{inline_css}</style>')
    head_inject.append(f'    <script type="module" src="{app_url}"></script>')

    doc = re.sub(
        r'\s*<link rel="icon"[^>]*>\s*'
        r'<link rel="stylesheet" href="styles/tokens\.css">\s*'
        r'<link rel="stylesheet" href="styles/main\.css">\s*'
        r'<link rel="stylesheet" href="styles/personality\.css">\s*'
        r'<script type="module" src="src/app\.js"></script>',
        '\n' + '\n'.join(head_inject),
        doc,
        count=1,
    )

    anti_flash_snippet = (
        "    <script>if(location.hash&&location.hash!=='#/'&&location.hash!=='#')"
        "document.documentElement.classList.add('route-pending');</script>\n"
    ) if anti_flash else ''
    doc = re.sub(
        r'    <div id="app">.*?</div>',
        lambda _: f'{anti_flash_snippet}    <div id="app" {prerender_attr}>{prerender_html}</div>',
        doc,
        count=1,
        flags=re.S,
    )
    return doc


def write_aux_files(out: Path) -> None:
    (out / 'robots.txt').write_text(
        f'User-agent: *\nAllow: /\n\nSitemap: {SITE_ORIGIN}/sitemap.xml\n',
        encoding='utf-8',
    )
    (out / 'sitemap.xml').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        '  <url>\n'
        f'    <loc>{SITE_ORIGIN}/</loc>\n'
        '    <changefreq>weekly</changefreq>\n'
        '    <priority>1.0</priority>\n'
        '  </url>\n'
        '</urlset>\n',
        encoding='utf-8',
    )
    (out / '404.html').write_text(
        '<!doctype html>\n'
        '<html lang="zh-CN">\n'
        '  <head>\n'
        '    <meta charset="UTF-8">\n'
        '    <meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '    <meta name="theme-color" content="#F4F5F8">\n'
        '    <meta name="robots" content="noindex">\n'
        '    <title>页面未找到 · FBTI</title>\n'
        '    <link rel="icon" href="/assets/favicon.svg?v=2" type="image/svg+xml">\n'
        '    <style>\n'
        '      *{box-sizing:border-box}\n'
        '      body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:#f4f5f8;color:#181a1f;font:15px/1.65 "PingFang SC",-apple-system,BlinkMacSystemFont,"Helvetica Neue","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased}\n'
        '      .card{width:100%;max-width:420px;padding:32px 26px;background:#fff;border:1px solid #e4e7ee;border-radius:18px;box-shadow:0 2px 10px #181a1f06;text-align:center}\n'
        '      .badge{display:inline-block;padding:4px 12px;border-radius:999px;background:#edf3f8;border:1px solid #d4e0ea;color:#365b7a;font:700 13px/1.4 "SF Pro Display","Helvetica Neue",Arial,sans-serif}\n'
        '      h1{margin:16px 0 0;font-size:22px;font-weight:750;line-height:1.35}\n'
        '      p{margin:8px 0 0;font-size:14px;color:#646b75}\n'
        '      a{display:inline-flex;align-items:center;justify-content:center;width:100%;min-height:46px;margin-top:22px;padding:12px 20px;border-radius:12px;background:#365b7a;color:#fff;font-size:15px;font-weight:600;text-decoration:none}\n'
        '      a:hover{background:#294760}\n'
        '    </style>\n'
        '  </head>\n'
        '  <body>\n'
        '    <main class="card">\n'
        '      <span class="badge">404</span>\n'
        '      <h1>这页已经踢飞出界了</h1>\n'
        '      <p>你要找的页面不存在，不如回首页解锁你的看球人格。</p>\n'
        '      <a href="/">回到 FBTI 首页</a>\n'
        '    </main>\n'
        '  </body>\n'
        '</html>\n',
        encoding='utf-8',
    )


def main() -> None:
    parser = argparse.ArgumentParser(description='Build FBTI static site into dist/.')
    parser.add_argument(
        '--static-share',
        action='store_true',
        default=os.environ.get('FBTI_STATIC_SHARE', '').lower() in ('1', 'true', 'yes'),
        help='Also prerender static /s/<id>/ share pages with hero portrait preloads and OG metadata.',
    )
    args = parser.parse_args()

    root = Path(__file__).resolve().parents[1]
    for p in [*root.glob('content/*.json'), root / 'src/logic/rules.json', root / 'src/logic/dimension-rules.json']:
        try:
            json.loads(p.read_text(encoding='utf-8'))
        except Exception as error:
            raise SystemExit(f'JSON 格式错误：{p.relative_to(root)}\n{error}')

    site = json.loads((root / 'content/site.json').read_text(encoding='utf-8'))
    questions_doc = json.loads((root / 'content/questions.json').read_text(encoding='utf-8'))
    personalities_doc = json.loads((root / 'content/personalities.json').read_text(encoding='utf-8'))
    rules = json.loads((root / 'src/logic/rules.json').read_text(encoding='utf-8'))
    dim_copy = json.loads((root / 'content/dimensions.json').read_text(encoding='utf-8'))
    dim_rules = json.loads((root / 'src/logic/dimension-rules.json').read_text(encoding='utf-8'))

    qs = questions_doc['questions']
    ps = personalities_doc['personalities']

    assert len({q['id'] for q in qs}) == len(qs), '重复题目 ID'
    flow = rules['flow']
    required = set(flow['common'] + [flow['gate']] + [flow[k]['question'] for k in ['hidden', 'solo', 'expert', 'league', 'clubCount']])
    assert set(q['id'] for q in qs) == required, '题库 ID 与规则流程不一致，请同步题库与业务规则'
    question_map = {q['id']: q for q in qs}
    for qid in rules['scale']:
        assert question_map[qid]['type'] == 'scale', f'量表类型与规则不一致：{qid}'
    for qid, options in rules['choice'].items():
        assert question_map[qid]['type'] == 'single', f'选择题类型与规则不一致：{qid}'
        assert set(options) == {o['id'] for o in question_map[qid]['options']}, f'选项 ID 与计分规则不一致：{qid}'
    for branch in ['solo', 'expert']:
        qid = flow[branch]['question']
        mapping = flow[branch].get('map', flow[branch].get('nameKeys'))
        assert set(mapping).issubset({o['id'] for o in question_map[qid]['options']}), f'分支选项 ID 不一致：{qid}'
    assert len({p['id'] for p in ps}) == len(ps), '重复人格 ID'
    assert set(rules['types']).issubset({p['id'] for p in ps}), '缺少人格映射'
    dim_copy_map = {d['code']: d for d in dim_copy['dimensions']}
    assert set(dim_rules['order']) == set(dim_rules['dimensions']) == set(dim_copy_map), '维度规则与文案库代号不一致'
    tier_codes = {t['code'] for t in dim_rules['tiers']}
    for code, cfg in dim_rules['dimensions'].items():
        assert tier_codes.issubset(set(dim_copy_map[code]['tiers'])), f'维度缺少等级文案：{code}'
        for qid in cfg.get('scale', {}):
            assert qid in question_map and question_map[qid]['type'] == 'scale', f'维度量表题不存在：{code}.{qid}'
        for qid, opts in cfg.get('choice', {}).items():
            assert qid in question_map and question_map[qid]['type'] == 'single', f'维度单选题不存在：{code}.{qid}'
            assert set(opts).issubset({o['id'] for o in question_map[qid]['options']}), f'维度选项不存在：{code}.{qid}'
    for q in qs:
        assert q['text'] and q['type'] in ['scale', 'single', 'multi'], f'题目配置错误：{q["id"]}'
        assert len({o['id'] for o in q['options']}) == len(q['options']), f'重复选项 ID：{q["id"]}'
        assert all(o['text'] for o in q['options']), f'空白选项：{q["id"]}'
    for p in ps:
        assert re.fullmatch(r'#[0-9a-fA-F]{6}', p['accent']), f'颜色格式错误：{p["id"]}'
        if p['image']:
            assert re.fullmatch(r'assets/characters/[a-z0-9_.-]+\.(png|webp|jpg|svg)', p['image'], re.I), f'图片请放在 assets/characters：{p["id"]}'
            assert (root / p['image']).is_file(), f'图片不存在：{p["image"]}'

    # 1. Build versioned immutable assets: merged data.json + bundled entry JS + lazy share.js
    bundle_payload = {
        'site': site,
        'questions': questions_doc,
        'personalities': personalities_doc,
        'rules': rules,
        'dimensions': dim_copy,
        'dimensionRules': dim_rules,
    }
    data_json_bytes = json.dumps(bundle_payload, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    bundled_app_bytes = bundle_entry_js(root).encode('utf-8')
    share_js_bytes = (root / 'src/share.js').read_bytes()

    hasher = hashlib.sha256()
    hasher.update(data_json_bytes)
    hasher.update(bundled_app_bytes)
    hasher.update(share_js_bytes)
    version = hasher.hexdigest()[:10]

    bundle_url = f'/v/{version}/data.json'
    app_url = f'/v/{version}/src/app.js'

    # 2. Inline & minify CSS (tokens + main + personality + route-pending anti-flash rule)
    raw_css = '\n'.join([
        (root / 'styles/tokens.css').read_text(encoding='utf-8'),
        (root / 'styles/main.css').read_text(encoding='utf-8'),
        '.route-pending #app { visibility: hidden; }',
        (root / 'styles/personality.css').read_text(encoding='utf-8'),
    ])
    inline_css = minify_css(raw_css)

    # 3. Prepare dist/
    out = root / 'dist'
    if out.exists():
        shutil.rmtree(out)
    out.mkdir()

    for folder in ['src', 'styles', 'assets']:
        shutil.copytree(root / folder, out / folder, ignore=shutil.ignore_patterns('.DS_Store'))
    (out / 'content').mkdir()
    for p in root.glob('content/*.json'):
        shutil.copy2(p, out / 'content' / p.name)

    has_favicon_ico = (root / 'assets/favicon.ico').is_file()
    has_apple_icon = (root / 'assets/apple-touch-icon.png').is_file()
    if has_favicon_ico:
        shutil.copy2(root / 'assets/favicon.ico', out / 'favicon.ico')
    if has_apple_icon:
        shutil.copy2(root / 'assets/apple-touch-icon.png', out / 'apple-touch-icon.png')

    v_src_dir = out / 'v' / version / 'src'
    v_src_dir.mkdir(parents=True)
    (out / 'v' / version / 'data.json').write_bytes(data_json_bytes)
    bundled_app_path = v_src_dir / 'app.js'
    bundled_app_path.write_bytes(bundled_app_bytes)
    bundled_share_path = v_src_dir / 'share.js'
    bundled_share_path.write_bytes(share_js_bytes)

    if shutil.which('node'):
        for js_file in (bundled_app_path, bundled_share_path):
            subprocess.run(['node', '--check', str(js_file)], check=True)

    # 4. Write prerendered dist/index.html
    template = (root / 'index.html').read_text(encoding='utf-8')
    home_html = render_home_html(site, dim_copy)
    index_doc = build_html_document(
        template,
        inline_css=inline_css,
        bundle_url=bundle_url,
        app_url=app_url,
        prerender_attr='data-prerendered="home"',
        prerender_html=home_html,
        has_favicon_ico=has_favicon_ico,
        has_apple_icon=has_apple_icon,
        static_share=args.static_share,
    )
    (out / 'index.html').write_text(index_doc, encoding='utf-8')

    # 5. Optional static /s/<id>/ (and variant) share pages
    share_header_blocks = []
    share_page_count = 0
    if args.static_share:
        for p in ps:
            variants = [(None, p['name'])]
            for vk, vn in (p.get('displayNames') or {}).items():
                variants.append((vk, vn))
            for variant_key, display_name in variants:
                desc = (
                    [t.replace(p['name'], display_name) for t in p['description']]
                    if display_name != p['name']
                    else p['description']
                )
                share_body = render_share_html(site, p, display_name, desc)
                extra_tags = []
                img = p.get('image') or ''
                if img:
                    extra_tags.append(f'<link rel="preload" href="/{esc(img)}" as="image" fetchpriority="high">')
                url_path = (
                    f'/s/{quote(p["id"], safe="")}/{quote(variant_key, safe="")}'
                    if variant_key
                    else f'/s/{quote(p["id"], safe="")}'
                )
                fs_dir = (out / 's' / p['id'] / variant_key) if variant_key else (out / 's' / p['id'])
                fs_dir.mkdir(parents=True, exist_ok=True)
                prerender_attr = (
                    f'data-prerendered="share" data-prerendered-id="{esc(p["id"])}" '
                    f'data-prerendered-variant="{esc(variant_key or "")}"'
                )
                share_doc = build_html_document(
                    template,
                    inline_css=inline_css,
                    bundle_url=bundle_url,
                    app_url=app_url,
                    prerender_attr=prerender_attr,
                    prerender_html=share_body,
                    has_favicon_ico=has_favicon_ico,
                    has_apple_icon=has_apple_icon,
                    static_share=True,
                    extra_head_tags=extra_tags,
                    title=f'{site["brand"]["name"]} · {display_name}',
                    description=f'{display_name}（{p["code"]}）：“{p["quote"]}” — {site["brand"]["name"]} 原创足球球迷人格测试。',
                    canonical=f'{SITE_ORIGIN}{url_path}',
                    anti_flash=False,
                )
                (fs_dir / 'index.html').write_text(share_doc, encoding='utf-8')
                share_page_count += 1
                links = [f'  Link: <{bundle_url}>; rel=preload; as=fetch; crossorigin']
                if img:
                    links.insert(0, f'  Link: </{img}>; rel=preload; as=image')
                share_header_blocks.append(f'{url_path}\n' + '\n'.join(links))
                share_header_blocks.append(f'{url_path}/\n' + '\n'.join(links))

    # 6. Write dist/_headers with Cloudflare Early Hints Link headers
    base_headers = (root / '_headers').read_text(encoding='utf-8').rstrip() if (root / '_headers').is_file() else ''
    early_hints_block = (
        f'/\n'
        f'  Link: <{bundle_url}>; rel=preload; as=fetch; crossorigin\n'
        f'  Link: <{app_url}>; rel=modulepreload\n\n'
        f'/index.html\n'
        f'  Link: <{bundle_url}>; rel=preload; as=fetch; crossorigin\n'
        f'  Link: <{app_url}>; rel=modulepreload'
    )
    header_sections = [s for s in [base_headers, early_hints_block, *share_header_blocks] if s]
    (out / '_headers').write_text('\n\n'.join(header_sections) + '\n', encoding='utf-8')

    write_aux_files(out)

    extra_msg = f'，静态分享页 {share_page_count} 个' if args.static_share else ''
    print(f'构建成功：{out}（版本 {version}）\n{len(qs)} 道题，{len(ps)} 个人格条目{extra_msg}。未执行发布。')


if __name__ == '__main__':
    main()
