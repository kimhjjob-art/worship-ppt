"""배포용 단일 HTML 만들기: python3 tools/build_dist.py
src/index.html + src/assets(그림·음원) + vendor(라이브러리)를 한 파일로 묶어 dist/에 저장합니다.
영상(src/assets/videos)은 너무 커서 넣지 않습니다 — 배포용 파일에서는 처음 한 번 영상을 직접 고릅니다."""
import base64,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=open(os.path.join(ROOT,'src','index.html'),encoding='utf-8').read()
A=os.path.join(ROOT,'src','assets')
mime={'png':'image/png','jpg':'image/jpeg','mp3':'audio/mp3'}
emb={f:f'data:{mime[f.rsplit(".",1)[-1]]};base64,'+base64.b64encode(open(os.path.join(A,f),'rb').read()).decode()
     for f in sorted(os.listdir(A)) if os.path.isfile(os.path.join(A,f)) and f.rsplit('.',1)[-1] in mime}
js='window.WORSHIP_ASSETS={'+','.join(f'"{k}":"{v}"' for k,v in emb.items())+'};'
pp=open(os.path.join(ROOT,'vendor','pptxgen.bundle.js'),encoding='utf-8').read()
jz=open(os.path.join(ROOT,'vendor','jszip.min.js'),encoding='utf-8').read()
src=src.replace("url('assets/opening.jpg')",f"url('{emb['opening.jpg']}')")
src=src.replace('<script src="https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js"></script>','<script>'+pp.replace('</script','<\\/script')+'</script>')
src=src.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>','<script>'+jz.replace('</script','<\\/script')+'</script>\n<script>'+js+'</script>')
# 찬양 기록 기본 곡 목록(song_seed.json)도 파일 안에 넣어요
seed=os.path.join(A,'song_seed.json')
OLD="const r=await fetch('assets/song_seed.json');if(!r.ok)return;mergeLib(await r.json(),false)"
if os.path.exists(seed) and OLD in src:
    sj=open(seed,encoding='utf-8').read().replace('</','<\\/')
    src=src.replace(OLD,"const sd=window.WORSHIP_SEED;if(!sd)return;mergeLib(sd,false)")
    src=src.replace('<script>window.WORSHIP_ASSETS=','<script>window.WORSHIP_SEED='+sj+';\nwindow.WORSHIP_ASSETS=',1)
assert 'cdn.jsdelivr' not in src and 'assets/opening' not in src, '라이브러리/배경 치환 실패 — index.html의 script 태그를 확인하세요'
os.makedirs(os.path.join(ROOT,'dist'),exist_ok=True)
out=os.path.join(ROOT,'dist','유치부 예배 PPT 만들기.html')
open(out,'w',encoding='utf-8').write(src)
print('만들었어요:',out,len(src)//1024,'KB')
