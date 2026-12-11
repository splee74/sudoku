/*
 * 하루 두 번 게임 알림 보내기 (낮 12시 30분 · 저녁 8시, 한국 시각)
 *
 * GitHub Actions 가 정해진 시각에 돌립니다 : .github/workflows/push.yml
 * 휴대폰 쪽은 js/remind.js : 설정에서 '게임 알림'을 켠 사람의 알림 주소를 Firestore push/{uid} 에 적어 둡니다.
 *   push/{uid} = { sub: 알림 주소(JSON 글자), day: 마지막으로 앱을 연 날, att: 마지막 출석한 날, streak: 연속 출석 일수, at }
 *
 * 보내지 않는 사람
 *   - 오늘 이미 앱을 연 사람
 *   - 30일 넘게 앱을 안 연 사람 (너무 오래 안 쓴 사람을 계속 귀찮게 하지 않게)
 * 알림 주소가 없어졌으면 (앱을 지웠거나 알림을 막음) 그 줄을 지웁니다.
 *
 * 필요한 비밀값 (GitHub 저장소 → Settings → Secrets and variables → Actions)
 *   FIREBASE_SERVICE_ACCOUNT : Firebase 서비스 계정 키 파일(JSON) 내용 전체
 *   VAPID_PRIVATE_KEY        : 알림 서명 키 (공개 키는 js/config.js 의 PUSH_KEY 와 아래 PUBLIC_KEY)
 *
 * 시험 : Actions 탭에서 "게임 알림" → Run workflow (slot 을 noon/evening 으로, dry 를 true 로 하면 보내지 않고 셈만 함)
 */
import admin from 'firebase-admin';
import webpush from 'web-push';

const PUBLIC_KEY = 'BAPd2gRzJmOuCpFI3nzIsWSAkVd4vR_ifA2ANd2Fm5zckY1TRksgjnO6OkbawTofzSJVTrLyzsF1d8EoGemcujQ';
const SITE = 'https://splee74.github.io/sudoku/';
const STALE_DAYS = 30;

/* 한국 시각의 날짜 'YYYY-MM-DD' (offset 일 만큼 앞뒤로) */
function kstDay(offset = 0) {
  const d = new Date(Date.now() + 9 * 3600 * 1000 + offset * 86400 * 1000);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/* 알림 문장 (고양이 말투). slot : 'noon' 낮 · 'evening' 저녁 */
const NOON = [
  '점심 먹고 스도쿠 한 판 어떠냥? 🐱',
  '오늘의 퍼즐이 기다린다냥! 몇 단계까지 오를 수 있냥?',
  '사부님이 오늘 수련은 했냐고 물으신다냥 🥋',
  '머리 식힐 시간이다냥. 딱 한 판만 하자냥!',
  '승급까지 얼마 안 남았다냥. 오늘 한 판 더 해 보자냥!',
  '깜냥이 숫자 도장에서 기다리고 있다냥 🐾'
];
const EVENING = [
  '오늘 하루도 수고했다냥. 스도쿠 한 판으로 마무리하자냥 🌙',
  '오늘의 퍼즐 아직 안 했다냥! 자정이 지나면 새 퍼즐로 바뀐다냥',
  '오늘 출석 도장 아직 안 찍었다냥 🐾',
  '저녁 수련 시간이다냥! 숫자 도장으로 모여라냥 🥋',
  '오늘 랭킹 1등 자리가 비어 있다냥. 도전해 보라냥!'
];

function message(slot, doc, today) {
  const yesterday = kstDay(-1);
  const streak = Number(doc.streak) || 0;
  // 어제까지 연속 출석 중이면 연속 일수로 (오늘 안 오면 끊김)
  if (doc.att === yesterday && streak >= 2) {
    return slot === 'evening'
      ? `🔥 연속 ${streak}일 출석이 끊기기 직전이다냥! 오늘도 들러 달라냥`
      : `🔥 오늘 출석하면 연속 ${streak + 1}일째다냥!`;
  }
  return pick(slot === 'evening' ? EVENING : NOON);
}

const LATE_LIMIT_MIN = 120; // 이보다 늦게 돈 예약 실행은 보내지 않음 (분)

async function main() {
  const slot = process.env.SLOT || (new Date().getUTCHours() < 6 ? 'noon' : 'evening');
  const dry = process.env.DRY === 'true';
  const today = kstDay();
  // GitHub 예약 실행은 몇 시간씩 늦을 때가 있음 : 정해진 시각(한국 12:30 · 20:00)보다 2시간 넘게 늦으면 이번 회차는 건너뜀
  //   (새벽에 '저녁 알림'이 가지 않게). 손으로 돌린 실행(workflow_dispatch)은 언제든 돔.
  if (process.env.EVENT === 'schedule') {
    const k = new Date(Date.now() + 9 * 3600 * 1000);
    const nowMin = k.getUTCHours() * 60 + k.getUTCMinutes();
    const due = slot === 'noon' ? 12 * 60 + 30 : 20 * 60;
    const late = nowMin - due;
    if (late > LATE_LIMIT_MIN || late < -60) {
      console.log(`${today} ${slot} : 예약 시각보다 ${late}분 어긋나서 이번 회차는 건너뜀 (2시간 넘게 늦음)`);
      return;
    }
  }
  if (!process.env.FIREBASE_SERVICE_ACCOUNT || !process.env.VAPID_PRIVATE_KEY) {
    throw new Error('비밀값이 없습니다 : GitHub 저장소 Settings → Secrets 에 FIREBASE_SERVICE_ACCOUNT, VAPID_PRIVATE_KEY 를 넣어 주세요');
  }

  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  webpush.setVapidDetails(SITE, PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const db = admin.firestore();

  const snap = await db.collection('push').get();
  let sent = 0, skipped = 0, removed = 0, failed = 0;
  for (const d of snap.docs) {
    const doc = d.data();
    if (doc.day === today || doc.att === today) { skipped++; continue; } // 오늘 이미 들어옴
    if (doc.day && daysBetween(doc.day, today) > STALE_DAYS) { skipped++; continue; }
    let sub;
    try { sub = JSON.parse(doc.sub); } catch { sub = null; }
    if (!sub || !sub.endpoint) { await d.ref.delete(); removed++; continue; }
    const body = message(slot, doc, today);
    if (dry) { sent++; continue; }
    try {
      await webpush.sendNotification(sub, JSON.stringify({
        title: '스도쿠 승급전',
        body,
        tag: 'remind-' + slot,
        url: './'
      }), { TTL: 3 * 3600, urgency: 'normal' });
      sent++;
    } catch (e) {
      // 404 · 410 : 알림 주소가 없어짐 (앱을 지웠거나 알림을 막음)
      if (e.statusCode === 404 || e.statusCode === 410) { await d.ref.delete(); removed++; }
      else { failed++; console.error('보내기 실패', e.statusCode || '', e.body || e.message); }
    }
  }
  console.log(`${today} ${slot}${dry ? ' (시험)' : ''} : 보냄 ${sent} · 건너뜀 ${skipped} · 지움 ${removed} · 실패 ${failed} (전체 ${snap.size})`);
}

main().catch((e) => { console.error(e); process.exit(1); });
