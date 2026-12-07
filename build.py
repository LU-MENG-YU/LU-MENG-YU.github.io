from pathlib import Path
import json, html, shutil, argparse, re
from migrate_legacy import migrate, DEST, FILES
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'dist'
parser=argparse.ArgumentParser();parser.add_argument('--preview-only',action='store_true');parser.add_argument('--online',action='store_true');args=parser.parse_args()
items=[]
for p in sorted((ROOT/'content').rglob('entry.json')):
    d=json.loads(p.read_text(encoding='utf-8'));d['path']=p.parent.relative_to(ROOT/'content').as_posix();d['id']=d['path']
    if d.get('draft',False) and not args.preview_only:continue
    if d['type']!=d['path'].split('/')[0]:raise ValueError(f'Type/path mismatch: {p}')
    for key in ('file','read'):
        if d.get(key):
            target=(p.parent/d[key]).resolve()
            if not target.is_relative_to(p.parent.resolve()) or not target.is_file():raise ValueError(f'Invalid {key} in {p}')
    items.append(d)
items.sort(key=lambda x:(x.get('order',99),x['title']))
template=(ROOT/'template.html').read_text(encoding='utf-8')
def render(base='',selected='',preview=False):
    data=json.dumps(items,ensure_ascii=False).replace('</','<\\/')
    item=next((x for x in items if x['id']==selected),None)
    return template.replace('__DATA__',data).replace('__BASE__',json.dumps(base)).replace('__SELECTED__',json.dumps(selected)).replace('__PREVIEW__','true' if preview else 'false').replace('__TITLE__',html.escape((item['title']+' — ' if item else '')+'Kyle / Things')).replace('__DESC__',html.escape(item['description'] if item else '一些有用、無用，以及意外有趣的東西。',quote=True))
(ROOT/'preview.html').write_text(render(preview=True),encoding='utf-8')
if args.preview_only:print(f'Preview built ({len(items)} entries).');raise SystemExit
migrate(args.online)
if OUT.exists():shutil.rmtree(OUT)
OUT.mkdir();(OUT/'index.html').write_text(render(),encoding='utf-8');(OUT/'.nojekyll').touch()
for d in items:
    target=OUT/d['path'];target.mkdir(parents=True,exist_ok=True);(target/'index.html').write_text(render('../'*len(Path(d['path']).parts),d['id']),encoding='utf-8')
    source=ROOT/'content'/d['path']
    # Publish only explicitly declared attachments; never accidentally copy private files.
    for key in ('file','read'):
        if not d.get(key):continue
        p=source/d[key];dest=target/d[key];dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dest)
shutil.copytree(DEST,OUT/'legacy'/'original')
# Keep old URL paths functional; redirect HTML but retain old static resources.
for name in FILES:
    if name=='index.html':continue
    dest=OUT/name
    if name.endswith('.html'):
        href='legacy/original/'+name;dest.write_text(f'<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta http-equiv="refresh" content="0; url={href}"><title>作品已移動</title><a href="{href}">開啟原版作品</a></html>',encoding='utf-8')
    else:shutil.copy2(DEST/name,dest)
(OUT/'404.html').write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>找不到頁面</title><p>找不到這個頁面。<a href="/">返回首頁</a></p></html>',encoding='utf-8')
shutil.copytree(
    ROOT / 'Lab_Timer' / 'dist',
    OUT / 'Lab_Timer',
    dirs_exist_ok=True
)
print(f'Built {len(items)} entries with original archive.')
