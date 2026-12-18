/* 유치부 예배 PPT — 오프라인용 서비스 워커
   화면(index.html)은 인터넷이 되면 항상 새 버전을 받고, 안 되면 저장해 둔 것을 써요.
   그림·음원·라이브러리·영상은 한 번 받으면 저장해 두고 씁니다. 공유 저장소(구글) 요청은 건드리지 않아요.
   그림·음원을 바꿨을 때는 VER 숫자를 올리세요. */
const VER = 'v1';
const SHELL = 'worship-shell-' + VER, FILES = 'worship-files-' + VER;
const PRE = ['./', 'index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png',
  'assets/bg_section.png', 'assets/bg_frame.png', 'assets/bg_sermon.png', 'assets/logo.png', 'assets/opening.jpg',
  'assets/offering_intro.jpg', 'assets/audio_icon.png', 'assets/song_seed.json',
  'assets/video_etiquette.jpg', 'assets/video_creed.jpg', 'assets/video_lord.jpg', 'assets/video_wordman.jpg',
  'assets/song_word.mp3', 'assets/song_offering.mp3',
  'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(PRE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== FILES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || /google\.com$|googleusercontent\.com$/.test(url.hostname)) return;
  if (req.headers.has('range')) return; // 영상 일부 요청은 그대로 통과
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(SHELL).then(x => x.put('index.html', c)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok && (url.origin === location.origin || /jsdelivr|cloudflare/.test(url.hostname))) {
      const c = r.clone(); caches.open(url.pathname.endsWith('.mp4') ? FILES : SHELL).then(x => x.put(req, c));
    }
    return r;
  })));
});
