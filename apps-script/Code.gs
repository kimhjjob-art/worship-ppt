/**
 * 유치부 예배 PPT — 찬양 기록 공유 저장소 (구글 시트 + Apps Script)
 *
 * 이 코드는 구글 시트의 [확장 프로그램 > Apps Script]에 붙여넣어 씁니다.
 * 시트 탭 두 개를 자동으로 만들어요: songs(곡 가사), weeks(주차별 찬양 기록)
 *
 * 1) 아래 CODE를 선생님들끼리 나눌 "교회 코드"로 바꾸세요. (앱에서 처음 한 번 입력)
 * 2) [배포 > 새 배포 > 유형: 웹 앱] 실행 사용자 "나", 액세스 권한 "모든 사용자"로 배포
 * 3) 나온 웹 앱 URL을 앱의 SYNC_URL에 넣으면 끝
 *
 * 계정을 옮길 때: 새 계정에서 이 시트를 [파일 > 사본 만들기] → 같은 순서로 다시 배포 → SYNC_URL만 바꾸면 됩니다.
 */
const CODE = '여기에-교회-코드';

const SHEETS = {
  songs: ['key', 'title', 'link', 'lyrics', 'at', 'by', 'del'],
  weeks: ['date', 'songs', 'snap', 'at', 'by', 'del']
};
const MAX_CELL = 49000; // 구글 시트 한 칸 최대 50,000자
const str_ = v => v instanceof Date ? Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd') : String(v);
const isDel_ = v => v === true || String(v).toUpperCase() === 'TRUE';

function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange('A:Z').setNumberFormat('@'); // 모든 칸을 글자로: 날짜 자동 변환·'='로 시작하는 가사가 수식이 되는 것 방지
    sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function rows_(name) {
  const sh = sheet_(name), n = sh.getLastRow() - 1, cols = SHEETS[name];
  if (n < 1) return [];
  return sh.getRange(2, 1, n, cols.length).getValues().map((r, i) => {
    const o = { _row: i + 2 };
    cols.forEach((c, j) => { o[c] = r[j]; });
    return o;
  });
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function state_() {
  return {
    ok: true,
    songs: rows_('songs').map(r => ({ key: String(r.key), title: String(r.title), link: String(r.link), lyrics: String(r.lyrics), at: +r.at || 0, by: String(r.by), del: isDel_(r.del) })),
    weeks: rows_('weeks').map(r => {
      let songs = [], snap = null;
      try { songs = JSON.parse(r.songs || '[]'); } catch (e) {}
      try { snap = r.snap ? JSON.parse(r.snap) : null; } catch (e) {}
      return { date: str_(r.date), songs: songs, snap: snap, at: +r.at || 0, by: String(r.by), del: isDel_(r.del) };
    })
  };
}

function doGet(e) {
  if ((e.parameter.code || '') !== CODE) return out_({ ok: false, error: 'code' });
  return out_(state_());
}

/* body: {code, by, songs:[{key,title,link,lyrics,at,del}], weeks:[{date,songs,snap,at,del}]}
   같은 key/date는 at(수정 시각)이 더 나중인 쪽만 반영해요. */
function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'json' }); }
  if ((body.code || '') !== CODE) return out_({ ok: false, error: 'code' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let dropped = 0;
  try {
    const by = String(body.by || '').slice(0, 40);
    upsert_('songs', 'key', (body.songs || []).filter(s => s && s.key && !String(s.key).startsWith('_')).map(s => [
      String(s.key), String(s.title || ''), String(s.link || ''), String(s.lyrics || '').slice(0, MAX_CELL), String(+s.at || 0), by, s.del ? 'TRUE' : ''
    ]));
    upsert_('weeks', 'date', (body.weeks || []).filter(w => w && /^\d{4}-\d\d-\d\d$/.test(w.date || '')).map(w => {
      let snap = w.snap ? JSON.stringify(w.snap) : '';
      if (snap.length > MAX_CELL) { snap = ''; dropped++; }
      return [String(w.date), JSON.stringify(w.songs || []), snap, String(+w.at || 0), by, w.del ? 'TRUE' : ''];
    }));
  } finally {
    lock.releaseLock();
  }
  const st = state_();
  st.dropped = dropped;
  return out_(st);
}

function upsert_(name, keyCol, items) {
  if (!items.length) return;
  const sh = sheet_(name), cols = SHEETS[name], atIdx = cols.indexOf('at');
  const idx = {};
  rows_(name).forEach(r => { idx[str_(r[keyCol])] = r; });
  const append = [];
  items.forEach(v => {
    const cur = idx[v[0]];
    if (!cur) { append.push(v); idx[v[0]] = { at: v[atIdx] }; return; }
    if (+v[atIdx] > (+cur.at || 0)) sh.getRange(cur._row, 1, 1, cols.length).setValues([v]);
  });
  if (append.length) sh.getRange(sh.getLastRow() + 1, 1, append.length, cols.length).setValues(append);
}

/* 처음 한 번 실행: 시트 탭을 만들고 권한을 승인해요 */
function setup() {
  sheet_('songs');
  sheet_('weeks');
}
