"""Deterministic crops of reviewed originals; never redraw or sharpen reference art.

Requires the local read-only review manifest as argv[1]. Original source bytes
are verified before cropping. The selected completed frame is curated, not
inferred from brightness or the last frame of a sheet.
"""
import hashlib, json, sys
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw

root = Path(__file__).resolve().parents[1]
manifest = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
first = {7,15,28,29,31,32,34,38,48,55,58,59,62,67,86,87,93,102,103,112,114,119,122}
later = {8:5,9:4,18:2,20:3,21:7,22:6,41:5,45:4,47:2,61:3,63:3,88:3,90:2,105:4,111:3,116:3,120:3,128:2,134:4,138:4,143:3,152:2}
manual_y = {18:(720,1330),33:(700,1300),68:(720,1260),77:(350,650),86:(1500,2300),93:(420,760),109:(490,1010),111:(2110,3220),122:(1400,1900),147:(420,750),148:(580,950),152:(460,800)}
out = root/'public/reference-boards-v477'
out.mkdir(parents=True, exist_ok=True)
registry=[]
qa=[]
for r in manifest:
    source=Path(r['path'])
    assert hashlib.sha256(source.read_bytes()).hexdigest()==r['sha256'], source
    im=Image.open(source).convert('RGB')
    w,h=im.size
    k=later.get(r['index'],1 if r['index'] in first else 2)-1
    end=k+1 if r['index']==47 else k
    bands=r['bands']
    # Include whitespace around the selected frame, without taking its neighbours.
    top=max(0,bands[k][0]-round(w*.18))
    if k: top=max(top,(bands[k-1][1]+bands[k][0])//2)
    bottom=min(h,bands[end][1]+round(w*.10))
    if end<len(bands)-1: bottom=min(bottom,(bands[end][1]+bands[end+1][0])//2)
    if r['index'] in manual_y: top,bottom=manual_y[r['index']]
    crop=(0,top,w,bottom)
    whole=im.crop(crop)
    # Top: complete selected frame. Bottom: two overlapping native-pixel crops.
    # No shrinking of the entire long source sheet occurs anywhere in this path.
    board=Image.new('RGB',(2400,2000),'white')
    draw=ImageDraw.Draw(board)
    draw.text((35,20),f"{r['source_ids'][0]} / COMPLETE DESIGN",fill='black')
    p=ImageOps.contain(whole,(2340,1250),Image.Resampling.LANCZOS)
    board.paste(p,((2400-p.width)//2,65+(1250-p.height)//2))
    detail_boxes=[(round(w*.10),round(whole.height*.28),round(w*.55),round(whole.height*.90)),
                  (round(w*.45),round(whole.height*.28),round(w*.90),round(whole.height*.90))]
    for j,box in enumerate(detail_boxes):
        detail=whole.crop(box)
        p=ImageOps.contain(detail,(1140,590),Image.Resampling.LANCZOS)
        x=30+j*1200
        draw.text((x,1340),f"DETAIL {j+1} / SAME DESIGN",fill='black')
        board.paste(p,(x+(1140-p.width)//2,1380+(590-p.height)//2))
    name=r['sha256']+'.jpg'
    board.save(out/name,quality=80,subsampling=2,optimize=True)
    registry.append(dict(sourceIds=r['source_ids'],sha256=r['sha256'],url='/reference-boards-v477/'+name,
        sourceSize=[w,h],crop=list(crop),detailCrops=[list(box) for box in detail_boxes],frame=k+1,throughFrame=end+1,size=[2400,2000],
        boardSha256=hashlib.sha256((out/name).read_bytes()).hexdigest()))
    thumb=ImageOps.contain(whole,(390,220))
    tile=Image.new('RGB',(400,250),'white');tile.paste(thumb,((400-thumb.width)//2,25))
    ImageDraw.Draw(tile).text((5,4),str(r['index'])+' '+r['source_ids'][0],fill='black')
    qa.append(tile)
(root/'lib/reference-boards-v477.json').write_text(json.dumps(registry,ensure_ascii=False,indent=2),encoding='utf-8')
for start in range(0,len(qa),24):
    sheet=Image.new('RGB',(1600,1500),'#dddddd')
    for j,tile in enumerate(qa[start:start+24]):sheet.paste(tile,((j%4)*400,(j//4)*250))
    sheet.save(Path(sys.argv[1]).parent/f'board-qa-{start+1}.jpg')
print(json.dumps({'boards':len(registry),'bytes':sum(p.stat().st_size for p in out.glob('*.jpg'))}))
