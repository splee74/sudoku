/*
 * 인터넷 없이도 게임이 켜지게 해 주는 파일 (서비스 워커).
 *
 * 하는 일
 *   - 처음 열 때 게임 파일을 기기에 한 벌 저장해 둡니다.
 *   - 인터넷이 될 때는 언제나 새 파일을 받아 오고, 저장해 둔 것도 새것으로 바꿉니다.
 *     (그래서 게임을 고쳐서 올리면 따로 손댈 것 없이 바로 반영됩니다)
 *   - 인터넷이 안 될 때만 저장해 둔 파일로 게임을 켭니다.
 *
 * 새 파일(그림, js, css)을 추가했으면 아래 FILES 목록에도 한 줄 넣어 주세요.
 * 버전을 올릴 때는  python tools/bump_version.py  를 쓰면 CACHE, 화면 버전, index.html 의 ?v= 가 한 번에 바뀝니다.
 */
var CACHE = 'sudoku-files-v134';
var FILES = [
  './',
  'index.html',
  'privacy.html',
  'manifest.json',
  'icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'img/skin-wood.jpg',
  'img/gate-dojo.webp',
  'img/gate-cast.webp',
  'img/home-dojo.webp',
  'img/chars.webp',
  'img/story/c/hero_joy.webp',
  'img/story/c/hero_sad.webp',
  'img/story/c/master_joy.webp',
  'img/story/c/master_smile.webp',
  'img/title.webp',
  // 새 로고 · 밤 마당(홈 · 배지 · 랭킹) · 고양이 도장 스킨 그림 (tools/make_cat_skin.py)
  'img/cat-skin/logo.webp',
  'img/cat-skin/bg-night.webp',
  'img/cat-skin/bg.webp',
  'img/cat-skin/board.webp',
  'img/cat-skin/cat-body.webp',
  'img/cat-skin/cat-blink.webp',
  'img/cat-skin/cat-amz.webp',
  // 등급 왕관 (tools/make_grade_emblems.py) · 홈 카드 (tools/make_home_cards.py)
  'img/grades/g0.webp',
  'img/grades/g1.webp',
  'img/grades/g2.webp',
  'img/grades/g3.webp',
  'img/grades/g4.webp',
  'img/grades/g5.webp',
  'img/grades/g6.webp',
  'img/grades/g7.webp',
  'img/grades/g8.webp',
  'img/grades/g9.webp',
  'img/home/card-daily.webp',
  'img/cat-skin/cat-paw.webp',
  'img/cat-skin/bt01.webp',
  'img/cat-skin/bt02.webp',
  'img/cat-skin/bt03.webp',
  'img/cat-skin/bt04.webp',
  'img/cat-skin/bt05.webp',
  'img/cat-skin/board-basic.webp',
  'img/cat-skin/hud-basic.webp',
  'img/cat-skin/cat-face.webp',
  'img/cat-skin/nobt.webp',
  'img/cat-skin/imgbt01.webp',
  'img/cat-skin/imgbt02.webp',
  'img/cat-skin/imgbt03.webp',
  'audio/bgm01.mp3',
  'audio/bgm02.mp3',
  'audio/clear.mp3',
  'audio/failure.mp3',
  'img/btn-continue.webp',
  'img/btn-new.webp',
  'img/icons/refresh.webp',
  'img/icons/eraser.webp',
  'img/icons/pencil.webp',
  'img/icons/trophy.webp',
  'img/icons/star.webp',
  'img/icons/gear.webp',
  'img/icons/calendar.webp',
  'img/icons/house.webp',
  'img/icons/medal.webp',
  'img/icons/podium.webp',
  'img/icons/cat-face.webp',
  'img/icons/stopwatch.webp',
  'img/icons/sparkle.webp',
  'img/icons/cat-curious.webp',
  'img/icons/heart.webp',
  'img/icons/gift.webp',
  'css/style.css',
  'css/skins.css',
  'css/screens.css',
  'css/about.css',
  'css/dark.css',
  'css/fx.css',
  'css/story.css',
  'js/config.js',
  'js/engine.js',
  'js/game.js',
  'js/progress.js',
  'js/settings.js',
  'js/skins.js',
  'js/sound.js',
  'js/music.js',
  'js/effects.js',
  'js/badges.js',
  'js/shop.js',
  'js/account.js',
  'js/ranking.js',
  'js/tutorial.js',
  'js/story.js',
  'js/hero.js',
  'js/remind.js',
  'js/vendor/html-to-image.js',
  'js/ui.js'
];

/*
 * 더 저장해 둘 그림 : 처음 화면에는 안 나오지만 인터넷 없이 승급했을 때 나오는 것
 * (이야기 인물 · 배경, 아이템 · 미션 아이콘)
 */
var EXTRA = [
  'img/story/bg-village.webp',
  'img/story/bg-forest.webp',
  'img/story/bg-summit.webp',
  'img/story/c/hero_base.webp',
  'img/story/c/hero_determined.webp',
  'img/story/c/hero_surprise.webp',
  'img/story/c/king_angry.webp',
  'img/story/c/king_base.webp',
  'img/story/c/king_confused.webp',
  'img/story/c/king_smile.webp',
  'img/story/c/king_surprise.webp',
  'img/story/c/kkam_base.webp',
  'img/story/c/kkam_shout.webp',
  'img/story/c/kkam_side.webp',
  'img/story/c/kkam_sulky.webp',
  'img/story/c/kkam_think.webp',
  'img/story/c/master_base.webp',
  'img/story/c/master_calm.webp',
  'img/story/c/master_stern.webp',
  'img/story/c/trio_base.webp',
  'img/story/c/trio_laugh.webp',
  'img/story/c/trio_mixed.webp',
  'img/icons/bell.webp',
  'img/icons/cat-sudoku.webp',
  'img/icons/crown.webp',
  'img/icons/flag.webp',
  'img/icons/paw-pink.webp',
  'img/icons/paw.webp',
  'img/icons/target.webp'
];

/*
 * 꼭 필요한 파일(화면 · 코드 · 꾸밈 : html, js, css, json)은 하나라도 못 받으면 이번 설치를 멈춥니다
 * (반쪽짜리 새 버전이 예전 버전 파일과 섞이지 않게, 예전 버전이 그대로 계속 돌아감).
 * 그림 · 소리는 못 받아도 설치는 마치고, 나중에 인터넷이 될 때 받아 저장합니다.
 */
function isCore(f) {
  return f === './' || /\.(html|js|css|json)$/.test(f);
}
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(FILES.filter(isCore)).then(function () {
        var extra = FILES.filter(function (f) { return !isCore(f); }).concat(EXTRA);
        return Promise.all(extra.map(function (f) {
          return cache.add(f).catch(function () { /* 그림 · 소리 하나쯤은 없어도 됨 */ });
        }));
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  // 예전 이름으로 저장해 둔 묶음은 지웁니다
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(
        names.map(function (name) {
          return name !== CACHE ? caches.delete(name) : null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    // cache: 'no-cache' : 휴대폰 브라우저가 잠시 들고 있던 예전 파일 말고, 늘 서버에 새것인지 물어봅니다
    fetch(req, { cache: 'no-cache' })
      .then(function (res) {
        // 서버가 잠깐 고장(500번대) : 저장해 둔 것이 있으면 그것을 (없으면 서버 답 그대로)
        if (res && res.status >= 500) {
          return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || res; });
        }
        // 200 만 저장 (음악은 조각(206)으로 받아 와서 저장이 안 됨 → 위 FILES 로 미리 저장)
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(req, copy);
          });
        }
        return res;
      })
      .catch(function () {
        // 인터넷이 안 될 때 : 저장해 둔 파일. 주소 뒤에 ?... 가 붙어 있어도 찾습니다
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          // 화면을 여는 요청일 때만 게임 첫 화면으로 (그림·css 자리에 html 을 주면 깨져 보임)
          if (req.mode === 'navigate') return caches.match('index.html');
          return Response.error();
        });
      })
  );
});

/* ---------------- 게임 알림 (js/remind.js · tools/push/send.mjs) ----------------
   하루 두 번(낮 12시 반 · 저녁 8시) 서버(GitHub Actions)가 보낸 알림을 띄웁니다.
   보내는 쪽에서 그날 이미 들어온 사람은 빼고 보냅니다. */
self.addEventListener('push', function (event) {
  var msg = {};
  try { msg = event.data ? event.data.json() : {}; } catch (e) { msg = {}; }
  event.waitUntil(self.registration.showNotification(msg.title || '스도쿠 승급전', {
    body: msg.body || '오늘의 스도쿠가 기다린다냥 🐱',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag: msg.tag || 'remind',
    data: { url: msg.url || './' }
  }));
});
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ('focus' in list[i]) return list[i].focus();
      }
      return self.clients.openWindow('./');
    })
  );
});
