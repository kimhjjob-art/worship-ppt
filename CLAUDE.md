# 유치1부 예배 PPT 만들기 — AI 작업 안내

이 폴더는 유치1부 주일예배 PPT를 자동으로 만드는 웹페이지입니다. 예배 순서마다 담당자·가사·본문을 입력하면 브라우저 안에서 .pptx 파일을 만들어 내려받습니다. 서버나 빌드 도구 없이 HTML 파일 하나(`src/index.html`)에 화면·기능이 모두 들어 있습니다.

사용자는 한국어로 소통합니다. 답변과 화면 문구는 모두 한국어로 쓰세요.

## 폴더 구성

- `src/index.html` — 화면·기능 전체(CSS + HTML + JS 한 파일). **고칠 곳은 거의 항상 여기입니다.**
- `src/assets/` — 기존 PPT 틀에서 뽑은 배경 그림, 로고, 음원
  - `bg_section.png` 순서 제목 장 배경, `bg_frame.png` 점선 틀(성경·광고), `bg_sermon.png` 초록 틀(설교)
  - `logo.png` 가사 장 오른쪽 위 로고, `opening.jpg` 시작 화면, `offering_intro.jpg` 헌금 표지
  - `video_*.jpg` 영상 슬라이드 표지(첫 화면), `song_word.mp3` 말씀 찬양, `song_offering.mp3` 헌금 찬양
  - `videos/*.mp4` 고정 영상 4개(etiquette, creed, lord, wordman). 각 32MB 이하로 줄여 둔 것
- `vendor/` — PptxGenJS 3.12.0, JSZip 3.10.1 (배포용 파일에 넣을 때만 사용. 페이지는 CDN에서 불러옴)
- `tools/build_dist.py` — 배포용 단일 HTML 만들기
- `dist/` — 배포용 결과물(자동 생성, 직접 고치지 않음)

## 실행·확인

- 미리보기: `python3 -m http.server 8765 --directory src` 후 http://localhost:8765 (VS Code 작업 "미리보기 서버 켜기")
  - `file://`로 직접 열면 assets를 fetch하지 못하니 반드시 서버로 여세요.
- 배포용 파일: `python3 tools/build_dist.py` → `dist/유치부 예배 PPT 만들기.html` (그림·음원·라이브러리를 base64로 넣은 약 9MB 단일 파일, 인터넷 없이 동작)
- 고친 뒤에는 PPT를 실제로 만들어서 슬라이드 수·모양을 확인하세요. 미리보기와 PPT는 같은 슬라이드 모델에서 나오므로 둘 다 맞아야 합니다.

## 코드 구조 (src/index.html 의 script)

1. **상태 `S`** — `localStorage['worship-ppt-v2']`에 자동 저장
   - `S.date`, `S.settings`(폰트 `tFont`, `lyricLines` 4, `bibleLines` 5, `endLines` 9, `wordSong`, `monthText`, `monthRef`)
   - `S.steps[]` — 예배 순서. 각 항목 `{type,label,on,person,text,ref,title,link,opt:{},fold,songs?,endSongs?,extras?}`
2. **`TYPES`** — 순서 종류 정의: `intro, praise, prayer, creed, bible, sermon, offering, lord, wordman, notice, custom`
   - `fields` = 입력칸, `opts` = 켜고 끄는 고정 슬라이드(체크 버튼)
   - `WEEKLY` = "새 주 시작"에서 비우는 칸
3. **입력 화면** — `renderSteps()`(순서 카드), `renderSets()`(설정), `meta()`(장수·요약·완료 표시 갱신)
   - 입력은 `$('steps')`의 input/click/change 이벤트 위임으로 처리. `data-k`(순서 칸), `data-s`(찬양 곡), `data-es`(마무리 찬양), `data-xc`(추가 슬라이드), `data-o`(고정 슬라이드 켜기)
4. **슬라이드 모델 `build()`** — 모든 슬라이드를 `{bg, els:[...], note?, si}` 배열로 만듦. **단위는 인치(16:9, W=13.333, H=7.5)**
   - `els` 종류: `text`(T 함수), `rect`, `img`, `pic`(사용자 이미지), `vid`(영상), `audio`
   - 위치·크기·글자 크기는 원본 PPT(2026-11-22) 좌표를 그대로 옮긴 값. 바꿀 때 이 숫자를 고치면 됨
   - 도우미: `sec()` 순서 제목 장, `video(slot)` 고정 영상 장, `extraSlides()` 광고·설교의 이미지/영상 장, `chunks()` 빈 줄·최대 줄 수로 나누기, `keepChunks()` 빈 줄을 간격으로 유지(마무리 찬양), `songParts()` 가사 첫 줄이 제목이면 제목 장 생략
5. **미리보기 `renderPreview()`** — `build()` 결과를 CSS로 그림. 글자 크기는 `cq(pt)`(컨테이너 너비 기준)
6. **PPT 만들기 `makePptx()`** — PptxGenJS로 생성 → JSZip으로 후처리
   - 음원: `videoFile` 태그를 `audioFile`로 고침
   - 영상: 먼저 작은 자리표시(`VIDKEY:...`)로 넣은 뒤 zip 안에서 실제 Blob으로 교체(큰 영상도 빠름). `.mov`면 Content-Type 추가
   - 폰트는 모든 장 `S.settings.tFont`(기본 "카페24 동동")
7. **고정 영상** — `FIX`(4개 자리), 사용자가 고른 영상은 IndexedDB(`worship-ppt-videos`)에 저장(`FIXV`). 고른 게 없으면 온라인 페이지에서는 `assets/videos/*.mp4`를 자동 사용(`HAS_DEF`), 배포용 파일에서는 "영상 넣기" 표시
8. **찬양 텍스트 파일** — 곡 칸에 .txt를 끌어다 놓거나 고르면 `loadFiles()`→`applySong()`→`parseSong()`. UTF-8/EUC-KR 자동 판별, 파일 이름이 곡 제목(앞 번호 제거), URL 줄은 링크
9. **저장** — `$('make')` 클릭 → claude.ai 안에서는 `claude.use('downloads')`, 그 밖(로컬·배포용)에서는 `<a download>`

## 웹 앱(PWA) · 찬양 기록 공유 (2026-12-19~)

- **주소**: https://kimhjjob-art.github.io/worship-ppt/ (저장소 github.com/kimhjjob-art/worship-ppt, 공개)
  - `gh-pages` 브랜치 = `src/` 폴더. 고친 뒤 커밋하고 `sh tools/deploy.sh`로 다시 올림
  - 영상 4개 포함
- **설치형 앱**
  - `src/manifest.json`, `src/sw.js`(오프라인 저장)
  - 그림·음원을 바꾸면 `sw.js`의 `VER`를 올릴 것. 화면(index.html)은 인터넷이 되면 항상 새로 받음
  - 서비스 워커는 https·localhost에서만 켜짐. 배포용 단일 HTML(`WORSHIP_ASSETS`)에서는 꺼짐
- **찬양 기록 공유**: 구글 시트 + Apps Script 웹 앱(`apps-script/Code.gs`, 설치 순서 `apps-script/설치방법.md`)
  - 페이지의 `SYNC_URL` 상수 = 웹 앱 주소(…/exec). 각 브라우저는 `localStorage['worship-sync']`에 `{code, by}`(교회 코드·이름)를 저장
  - 공유되는 것은 `LIB`(곡 가사·링크, 주차 기록)뿐. PPT 탭 입력(`S`)은 각자 브라우저에만 남음
  - 동기화 규칙
    - 곡·주차마다 마지막으로 맞춘 내용의 지문을 `LIB.sh`에 기억해 두고, 달라진 항목에만 `at`(수정 시각)을 찍음
    - 시트와 비교해 `at`이 더 나중인 쪽이 남음. 지운 항목은 `LIB.tomb` → 시트에 `del` 표시로 남김
    - `saveLib()`가 1.5초 뒤 `syncNow()`를 예약함. 탭으로 돌아올 때나 2분마다도 맞춤
  - 계정 이전
    - 시트 사본을 만들고 다시 배포한 뒤 `SYNC_URL`만 바꿈
    - GitHub 계정을 바꾸면 주소가 바뀌므로 옛 주소에 안내 페이지를 남길 것

## 지켜야 할 것

- 슬라이드 디자인은 사용자의 기존 "예수님을 따라가요" 틀을 따른 것. 사용자가 요청하지 않으면 배경·위치·폰트를 바꾸지 마세요.
- 사용자에게서 온 값은 화면에 넣을 때 반드시 `esc()`로 이스케이프.
- 스크립트 오류 하나로 페이지 전체가 멈추니, 고친 뒤 브라우저 콘솔 오류를 확인하세요.
- 우리말성경 본문은 저작권이 있어 페이지에 넣거나 자동 생성하지 않습니다(사용자가 붙여넣는 방식 유지).
- localStorage 키(`worship-ppt-v2`)나 상태 구조를 바꾸면 기존 사용자의 입력이 사라질 수 있으니, 바꿀 때는 옛 데이터를 옮기는 코드를 함께 넣으세요.

## 아직 남은 아이디어 (사용자와 논의됨, 미구현)

- 성경 봉독·월 말씀송: 두란노 앱에서 복사한 본문을 붙여넣으면 절 번호·소제목을 지우고 장절을 자동 인식
- 성경 칸에도 텍스트 파일 끌어다 놓기
- 여러 선생님이 PPT 탭 입력까지 함께 쓰는 공유 방식 (찬양 기록은 2026-12-19 공유 완료)
