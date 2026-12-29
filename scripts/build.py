#!/usr/bin/env python3
"""Validate editable JSON then copy browser-only files. Never publishes anything."""
import json,shutil,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
for p in [*root.glob('content/*.json'),root/'src/logic/rules.json',root/'src/logic/dimension-rules.json']:
 try: json.loads(p.read_text())
 except Exception as error: raise SystemExit(f'JSON 格式错误：{p.relative_to(root)}\n{error}')
qs=json.loads((root/'content/questions.json').read_text())['questions']
ps=json.loads((root/'content/personalities.json').read_text())['personalities']
rules=json.loads((root/'src/logic/rules.json').read_text())
dim_copy=json.loads((root/'content/dimensions.json').read_text())
dim_rules=json.loads((root/'src/logic/dimension-rules.json').read_text())
assert len({q['id'] for q in qs})==len(qs),'重复题目 ID'
flow=rules['flow']
required=set(flow['common']+[flow['gate']]+[flow[k]['question'] for k in ['hidden','solo','expert','league','clubCount']])
assert set(q['id'] for q in qs)==required,'题库 ID 与规则流程不一致，请同步题库与业务规则'
question_map={q['id']:q for q in qs}
for qid in rules['scale']:
 assert question_map[qid]['type']=='scale',f'量表类型与规则不一致：{qid}'
for qid,options in rules['choice'].items():
 assert question_map[qid]['type']=='single',f'选择题类型与规则不一致：{qid}'
 assert set(options)=={o['id'] for o in question_map[qid]['options']},f'选项 ID 与计分规则不一致：{qid}'
for branch in ['solo','expert']:
 qid=flow[branch]['question'];mapping=flow[branch].get('map',flow[branch].get('nameKeys'))
 assert set(mapping).issubset({o['id'] for o in question_map[qid]['options']}),f'分支选项 ID 不一致：{qid}'
assert len({p['id'] for p in ps})==len(ps),'重复人格 ID'
assert set(rules['types']).issubset({p['id'] for p in ps}),'缺少人格映射'
dim_copy_map={d['code']:d for d in dim_copy['dimensions']}
assert set(dim_rules['order'])==set(dim_rules['dimensions'])==set(dim_copy_map),'维度规则与文案库代号不一致'
tier_codes={t['code'] for t in dim_rules['tiers']}
for code,cfg in dim_rules['dimensions'].items():
 assert tier_codes.issubset(set(dim_copy_map[code]['tiers'])),f'维度缺少等级文案：{code}'
 for qid in cfg.get('scale',{}):assert qid in question_map and question_map[qid]['type']=='scale',f'维度量表题不存在：{code}.{qid}'
 for qid,opts in cfg.get('choice',{}).items():
  assert qid in question_map and question_map[qid]['type']=='single',f'维度单选题不存在：{code}.{qid}'
  assert set(opts).issubset({o['id'] for o in question_map[qid]['options']}),f'维度选项不存在：{code}.{qid}'
for q in qs:
 assert q['text'] and q['type'] in ['scale','single','multi'],f'题目配置错误：{q["id"]}'
 assert len({o['id'] for o in q['options']})==len(q['options']),f'重复选项 ID：{q["id"]}'
 assert all(o['text'] for o in q['options']),f'空白选项：{q["id"]}'
for p in ps:
 assert re.fullmatch(r'#[0-9a-fA-F]{6}',p['accent']),f'颜色格式错误：{p["id"]}'
 if p['image']:
  assert re.fullmatch(r'assets/characters/[a-z0-9_.-]+\.(png|webp|jpg|svg)',p['image'],re.I),f'图片请放在 assets/characters：{p["id"]}'
  assert (root/p['image']).is_file(),f'图片不存在：{p["image"]}'
out=root/'dist'
if out.exists():shutil.rmtree(out)
out.mkdir()
shutil.copy2(root/'index.html',out/'index.html')
if (root/'_headers').is_file():shutil.copy2(root/'_headers',out/'_headers')
for folder in ['src','styles','assets']:
 shutil.copytree(root/folder,out/folder,ignore=shutil.ignore_patterns('.DS_Store'))
(out/'content').mkdir()
for p in root.glob('content/*.json'):shutil.copy2(p,out/'content'/p.name)
print(f'构建成功：{out}\n{len(qs)} 道题，{len(ps)} 个人格条目。未执行发布。')
