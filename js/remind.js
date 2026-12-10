/*
 * 게임 알림 : 하루 두 번 (낮 12시 30분 · 저녁 8시) "스도쿠 한 판 하자냥" 알림
 *
 * 웹 푸시를 씁니다.
 *   - 설정에서 '게임 알림'을 켜면 이 휴대폰의 알림 주소를 Firestore push/{uid} 에 적어 둡니다 (로그인 필요).
 *   - 정해진 시각에 GitHub Actions 가 tools/push/send.mjs 로 알림을 보내고, sw.js 의 'push' 가 띄웁니다.
 *   - 그날 이미 앱을 연 사람에게는 보내지 않습니다 : 앱을 열면 '오늘 열었음'(day)과 출석(att · streak)을 적어 둠.
 *     같은 내용이면 다시 쓰지 않음 (Firestore 쓰기 한도 아끼기, 보통 하루 1~2번)
 *   - 안드로이드 (플레이 스토어 앱 · 크롬)에서 됩니다. 아이폰 · 설치하지 않은 창은 안 될 수 있음.
 */
(function (root) {
  var S = (root.SUDOKU = root.SUDOKU || {});
  var C = S.Config || {};
  var OLD_TAG = 'daily-remind'; // 예전 '하루 한 번' 방식 (크롬이 깨워 주던 것) : 지웁니다
  var SENT_KEY = 'sudoku-push-sent'; // 마지막으로 Firestore 에 적은 내용 (같으면 다시 안 씀)
  var getData = function () { return null; };

  function supported() {
    return 'Notification' in root && 'serviceWorker' in navigator && 'PushManager' in root && !!C.PUSH_KEY;
  }

  function reg() {
    if (!('serviceWorker' in navigator)) return Promise.reject(new Error('no-sw'));
    return navigator.serviceWorker.ready;
  }

  /* VAPID 공개 키 (base64url 글자) → 바이트 */
  function keyBytes(b64) {
    var pad = '='.repeat((4 - (b64.length % 4)) % 4);
    var raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  /* 알림 주소를 받습니다 (이미 있으면 그것) */
  function subscribe() {
    return reg().then(function (r) {
      return r.pushManager.getSubscription().then(function (sub) {
        return sub || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(C.PUSH_KEY) });
      });
    });
  }

  /* 예전 방식(하루 한 번 깨우기) 등록을 지웁니다 */
  function dropOld() {
    reg().then(function (r) {
      if (r.periodicSync) return r.periodicSync.unregister(OLD_TAG);
    }).catch(function () {});
  }

  /* Firestore 에 적기 : 알림 주소 · 오늘 열었음 · 출석. 같은 내용이면 건너뜀. force : 무조건 */
  function sync(force) {
    if (!supported() || !S.Settings || !S.Settings.get('remind')) return Promise.resolve();
    if (Notification.permission !== 'granted') return Promise.resolve();
    var u = S.Account && S.Account.user();
    if (!u) return Promise.resolve();
    var data = getData();
    // 계정을 지우는 중이거나, 지금 기록이 이 계정 것이 아님(계정 기록과 합치기 전) : 다음에
    if (S.Account.deleting() || !data || data.owner !== u.uid) return Promise.resolve();
    var today = S.Progress.dateKey();
    var att = data && data.attend ? data.attend.last || '' : '';
    var streak = data && data.attend ? Math.max(0, Math.min(1000000, data.attend.streak | 0)) : 0;
    return subscribe().then(function (sub) {
      var json = JSON.stringify(sub);
      var sign = u.uid + '|' + today + '|' + att + '|' + streak + '|' + json;
      try { if (!force && localStorage.getItem(SENT_KEY) === sign) return; } catch (e) { /* 저장 공간을 못 쓰면 그냥 씀 */ }
      return S.Account.firebase().then(function (fb) {
        return fb.db.collection('push').doc(u.uid).set({ sub: json, day: today, att: att, streak: streak, at: fb.stamp() });
      }).then(function () {
        try { localStorage.setItem(SENT_KEY, sign); } catch (e) { /* 위와 같음 */ }
      });
    }).catch(function () { /* 인터넷이 안 되면 다음에 다시 */ });
  }

  /* 켜기 : 알림 허락 → 알림 주소 → Firestore. 결과 { ok, why } */
  function enable() {
    if (!supported()) return Promise.resolve({ ok: false, why: 'unsupported' });
    if (!(S.Account && S.Account.user())) return Promise.resolve({ ok: false, why: 'login' });
    return Promise.resolve(Notification.permission === 'granted' ? 'granted' : Notification.requestPermission())
      .then(function (perm) {
        if (perm !== 'granted') return { ok: false, why: 'denied' };
        return subscribe().then(function () {
          dropOld();
          return sync(true).then(function () { return { ok: true }; });
        }, function () {
          return { ok: false, why: 'install' };
        });
      });
  }

  /* 끄기 : 알림 주소를 버리고 Firestore 에서도 지웁니다 */
  function disable() {
    try { localStorage.removeItem(SENT_KEY); } catch (e) { /* 위와 같음 */ }
    var u = S.Account && S.Account.user();
    var gone = u ? S.Account.firebase().then(function (fb) {
      return fb.db.collection('push').doc(u.uid).delete();
    }).catch(function () {}) : Promise.resolve();
    if (!supported()) return gone;
    return Promise.all([gone, reg().then(function (r) {
      return r.pushManager.getSubscription().then(function (sub) { if (sub) return sub.unsubscribe(); });
    }).catch(function () {})]);
  }

  /* 앱을 켤 때. dataFn : 지금 기록(출석)을 돌려주는 함수 */
  function start(dataFn) {
    if (typeof dataFn === 'function') getData = dataFn;
    touch();
    dropOld();
    // 로그인이 되살아나면 적기 (켜 둔 사람만)
    if (S.Account && S.Account.onChange) {
      // synced : 계정 기록과 합친 뒤 (그 전에는 적지 않음)
      S.Account.onChange(function (status) { if (status === 'in' || status === 'synced') sync(); });
    }
  }

  /* 오늘 열었음 · 출석이 바뀌었으면 적습니다 (홈을 그릴 때 · 화면이 다시 보일 때 부름. 같으면 아무것도 안 함) */
  function touch() {
    sync();
  }

  S.Remind = { supported: supported, enable: enable, disable: disable, start: start, touch: touch, sync: sync };
})(typeof window !== 'undefined' ? window : globalThis);
