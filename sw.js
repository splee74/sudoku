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
var CACHE = 'sudoku-files-v113';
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
  'img/home/card-grade.webp',
  'img/home/card-grade-0.webp',
  'img/home/card-grade-1.webp',
  'img/home/card-grade-2.webp',
  'img/home/card-grade-3.webp',
  'img/home/card-grade-4.webp',
  'img/home/card-grade-5.webp',
  'img/home/card-grade-6.webp',
  'img/home/card-grade-7.webp',
  'img/home/card-grade-8.webp',
  'img/home/card-grade-9.webp',
  'img/cat-skin/cat-paw.webp',
  'img/cat-skin/bt01.webp',
  'img/cat-skin/bt02.webp',
  'img/cat-skin/bt03.webp',
  'img/cat-skin/bt04.webp',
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

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(FILES);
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

/* ---------------- 매일 알림 (js/remind.js) ----------------
   크롬이 하루에 한 번쯤 깨워 주면, 오늘 앱을 안 열었고 오늘 알림도 안 보냈을 때만 알림을 띄웁니다.
   밤 10시 ~ 아침 8시에는 보내지 않습니다. */
function remindToday() {
  var d = new Date();
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}
function remindRead(cache, key) {
  return cache.match(key).then(function (r) { return r ? r.text() : ''; });
}
self.addEventListener('periodicsync', function (event) {
  if (event.tag !== 'daily-remind') return;
  event.waitUntil(
    caches.open('sudoku-meta').then(function (meta) {
      var today = remindToday(), hour = new Date().getHours();
      if (hour < 8 || hour >= 22) return;
      return Promise.all([remindRead(meta, 'remind-open'), remindRead(meta, 'remind-shown')]).then(function (v) {
        if (v[0] === today || v[1] === today) return;
        return self.registration.showNotification('스도쿠 승급전', {
          body: '오늘의 스도쿠가 기다린다냥 🐱',
          icon: 'icons/icon-192.png',
          badge: 'icons/icon-192.png',
          tag: 'daily-remind',
          data: { url: './' }
        }).then(function () {
          return meta.put('remind-shown', new Response(today));
        });
      });
    })
  );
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
