/*
 * 업적 배지 목록.
 * 한 판이 끝날 때마다 아래 조건을 살펴보고, 새로 조건을 채운 배지를 줍니다.
 * 받은 배지는 "내 기록" 창에서 볼 수 있습니다.
 *
 *   tier : 받기 어려운 정도 (bronze 쉬움, silver 보통, gold 어려움, diamond 아주 어려움, legend 최고) — 아래 TIERS
 *   id   : 프로그램 안에서 쓰는 이름 (한 번 정하면 바꾸지 마세요. 받은 기록이 이 이름을 씁니다)
 *   icon : 배지 그림 (이모지 한 글자)
 *   name : 배지 이름
 *   desc : 받는 방법
 *   test : 받을 수 있으면 true (d 는 내 기록, js/progress.js 참고)
 *
 * 새 배지를 추가하려면 목록에 같은 모양으로 한 줄을 더 넣으면 됩니다.
 */
(function (root) {
  var S = (root.SUDOKU = root.SUDOKU || {});
  var C = S.Config;

  /* 등급 이름으로 등급 순서 찾기 (등급 목록이 바뀌어도 맞게) */
  function gradeAt(id) {
    for (var i = 0; i < C.GRADES.length; i++) if (C.GRADES[i].id === id) return i;
    return C.GRADES.length - 1;
  }
  function gradeName(id) {
    return C.GRADES[gradeAt(id)].name;
  }

  /* 등급 이름 → 승급 배지 하나 만들기 */
  function gradeBadge(tier, gid, icon) {
    return {
      tier: tier, id: 'grade-' + gid, icon: icon, name: gradeName(gid) + ' 승급',
      desc: '승급전으로 ' + gradeName(gid) + ' 등급까지 올라가라냥',
      test: function (d) { return d.stats.maxPromoted >= gradeAt(gid); }
    };
  }
  /* 모든 등급에서 한 번도 안 틀리고 한 판씩 */
  function perfectEveryGrade(d) {
    for (var i = 0; i < C.GRADES.length; i++) {
      var gs = d.gradeStats[C.GRADES[i].id];
      if (!gs || !(gs.perfect >= 1)) return false;
    }
    return true;
  }
  function attendBest(d) {
    return (d.attend && d.attend.best) || 0;
  }
  function fast9(sec) {
    return function (d) { return d.stats.best9 > 0 && d.stats.best9 <= sec; };
  }
  /* 모두 출석한 날 수 */
  function attendTotal(d) {
    return (d.attend && d.attend.total) || 0;
  }
  /* 오늘의 퍼즐 계단을 하루에 가장 높이 오른 단계 */
  function stairsBest(n) {
    return function (d) { return (d.daily.bestStairs || 0) >= n; };
  }
  /* 달력 왕관 : 한 달에 받은 가장 좋은 왕관 (1 동 · 2 은 · 3 금) */
  function crownAtLeast(level) {
    return function (d) {
      var c = d.daily.crowns || {};
      for (var k in c) if (c[k] >= level) return true;
      return false;
    };
  }
  /* 모든 등급에서 한 판씩 깨기 */
  function wonEveryGrade(d) {
    for (var i = 0; i < C.GRADES.length; i++) {
      var gs = d.gradeStats[C.GRADES[i].id];
      if (!gs || !(gs.won >= 1)) return false;
    }
    return true;
  }

  /*
   * 받기 어려운 정도. 배지 화면에서 이 순서대로 묶어 보여 줍니다.
   *   id : 배지의 tier 에 쓰는 이름,  name : 화면 이름,  hint : 덧붙이는 말,  color : 묶음 색
   */
  var TIERS = [
    { id: 'bronze', name: '브론즈', hint: '쉬움', icon: '🥉', color: '#b8743a' },
    { id: 'silver', name: '실버', hint: '보통', icon: '🥈', color: '#8a96a3' },
    { id: 'gold', name: '골드', hint: '어려움', icon: '🥇', color: '#d4a017' },
    { id: 'diamond', name: '다이아', hint: '아주 어려움', icon: '💎', color: '#3fa7d6' },
    { id: 'legend', name: '전설', hint: '최고 난이도', icon: '🌈', color: '#a259d9' }
  ];

  var LIST = [
    // ---------- 브론즈 : 쉬움 ----------
    { tier: 'bronze', id: 'first-win', icon: '🌱', name: '첫걸음', desc: '처음으로 한 판을 깨라냥', test: function (d) { return d.totalWins >= 1; } },
    { tier: 'bronze', id: 'first-promo', icon: '⬆️', name: '첫 승급', desc: '승급전에서 처음으로 한 단계 올라가라냥', test: function (d) { return d.stats.maxPromoted >= 1; } },
    { tier: 'bronze', id: 'perfect', icon: '✨', name: '무결점', desc: '한 번도 안 틀리고 한 판을 깨라냥', test: function (d) { return d.stats.perfectWins >= 1; } },
    { tier: 'bronze', id: 'games-10', icon: '🎮', name: '단골손님', desc: '모두 10판을 해 보라냥 (성공·실패 모두)', test: function (d) { return d.totalGames >= 10; } },
    { tier: 'bronze', id: 'wins-10', icon: '🎯', name: '10판 성공', desc: '모두 10판을 깨라냥', test: function (d) { return d.totalWins >= 10; } },
    { tier: 'bronze', id: 'hint-1', icon: '💡', name: '도움 받기', desc: '처음으로 힌트를 써 보라냥', test: function (d) { return d.stats.hintsUsed >= 1; } },
    { tier: 'bronze', id: 'score-1k', icon: '🪙', name: '동전 모으기', desc: '모은 점수가 1천 점을 넘으면 된다냥', test: function (d) { return d.totalScore >= 1000; } },
    { tier: 'bronze', id: 'daily-1', icon: '📅', name: '오늘의 도전', desc: '오늘의 퍼즐을 처음으로 풀어라냥', test: function (d) { return d.daily.total >= 1; } },
    { tier: 'bronze', id: 'attend-3', icon: '👋', name: '또 왔다냥', desc: '3일 연속으로 출석하라냥', test: function (d) { return attendBest(d) >= 3; } },
    gradeBadge('bronze', 'jungsu', '🎓'),
    { tier: 'bronze', id: 'streak-3', icon: '🎈', name: '3연승', desc: '실패 없이 3판을 연달아 깨라냥', test: function (d) { return d.stats.bestWinStreak >= 3; } },
    { tier: 'bronze', id: 'stairs-3', icon: '🪜', name: '계단 오르기', desc: '오늘의 퍼즐 계단을 하루에 3단계 올라라냥', test: stairsBest(3) },
    { tier: 'bronze', id: 'attend-total-10', icon: '📝', name: '출석 도장 10개', desc: '모두 10일 출석하라냥 (이어지지 않아도 된다냥)', test: function (d) { return attendTotal(d) >= 10; } },

    // ---------- 실버 : 보통 ----------
    { tier: 'silver', id: 'first-9', icon: '🧩', name: '큰 판 도전', desc: '9×9 판을 처음으로 깨라냥', test: function (d) { return d.stats.wins9 >= 1; } },
    gradeBadge('silver', 'gosu', '🥋'),
    { tier: 'silver', id: 'wins-50', icon: '🏅', name: '50판 성공', desc: '모두 50판을 깨라냥', test: function (d) { return d.totalWins >= 50; } },
    { tier: 'silver', id: 'streak-5', icon: '🔥', name: '5연승', desc: '실패 없이 5판을 연달아 깨라냥', test: function (d) { return d.stats.bestWinStreak >= 5; } },
    { tier: 'silver', id: 'no-hint-10', icon: '🧠', name: '혼자 힘으로', desc: '힌트 없이 10판을 깨라냥', test: function (d) { return d.stats.noHintWins >= 10; } },
    { tier: 'silver', id: 'perfect-5', icon: '🎖️', name: '꼼꼼이', desc: '한 번도 안 틀리고 5판을 깨라냥', test: function (d) { return d.stats.perfectWins >= 5; } },
    { tier: 'silver', id: 'wins9-10', icon: '🔟', name: '9×9 단골', desc: '9×9 판을 10번 깨라냥', test: function (d) { return d.stats.wins9 >= 10; } },
    { tier: 'silver', id: 'fast-9-10m', icon: '⏱️', name: '날쌘손', desc: '9×9 판을 10분 안에 깨라냥', test: fast9(600) },
    { tier: 'silver', id: 'score-10k', icon: '💵', name: '점수 모으기', desc: '모은 점수가 1만 점을 넘으면 된다냥', test: function (d) { return d.totalScore >= 10000; } },
    { tier: 'silver', id: 'daily-7', icon: '🗓️', name: '일주일 개근', desc: '오늘의 퍼즐을 7일 연속으로 풀어라냥', test: function (d) { return d.daily.bestStreak >= 7; } },
    { tier: 'silver', id: 'attend-7', icon: '📌', name: '출석 일주일', desc: '7일 연속으로 출석하라냥', test: function (d) { return attendBest(d) >= 7; } },
    { tier: 'silver', id: 'play-1h', icon: '⌛', name: '푹 빠졌다냥', desc: '게임한 시간이 모두 1시간을 넘으면 된다냥', test: function (d) { return d.stats.playSec >= 3600; } },
    { tier: 'silver', id: 'wins-100', icon: '💯', name: '100판 성공', desc: '모두 100판을 깨라냥', test: function (d) { return d.totalWins >= 100; } },
    { tier: 'silver', id: 'games-100', icon: '🕹️', name: '100판 도전', desc: '모두 100판을 해 보라냥 (성공·실패 모두)', test: function (d) { return d.totalGames >= 100; } },
    { tier: 'silver', id: 'crown-bronze', icon: '🎀', name: '동 왕관', desc: '한 달에 오늘의 퍼즐을 10일 풀어 동 왕관을 받아라냥', test: crownAtLeast(1) },
    { tier: 'silver', id: 'daily-fast-5m', icon: '🐈', name: '오늘의 날쌘냥', desc: '오늘의 퍼즐을 5분 안에 깨라냥 (시간 단축권을 안 쓴 판)', test: function (d) { return d.daily.bestFast > 0 && d.daily.bestFast <= 300; } },
    { tier: 'silver', id: 'attend-total-30', icon: '🗂️', name: '출석 도장 30개', desc: '모두 30일 출석하라냥 (이어지지 않아도 된다냥)', test: function (d) { return attendTotal(d) >= 30; } },

    // ---------- 골드 : 어려움 ----------
    gradeBadge('gold', 'hero', '🦸'),
    gradeBadge('gold', 'jijon', '🐉'),
    { tier: 'gold', id: 'perfect-10', icon: '👑', name: '완벽주의자', desc: '한 번도 안 틀리고 10판을 깨라냥', test: function (d) { return d.stats.perfectWins >= 10; } },
    { tier: 'gold', id: 'streak-20', icon: '☄️', name: '20연승', desc: '실패 없이 20판을 연달아 깨라냥', test: function (d) { return d.stats.bestWinStreak >= 20; } },
    { tier: 'gold', id: 'no-hint-50', icon: '🦉', name: '척척박사', desc: '힌트 없이 50판을 깨라냥', test: function (d) { return d.stats.noHintWins >= 50; } },
    { tier: 'gold', id: 'wins-200', icon: '🏆', name: '200판 성공', desc: '모두 200판을 깨라냥', test: function (d) { return d.totalWins >= 200; } },
    { tier: 'gold', id: 'wins9-50', icon: '🗿', name: '9×9 장인', desc: '9×9 판을 50번 깨라냥', test: function (d) { return d.stats.wins9 >= 50; } },
    { tier: 'gold', id: 'fast-9', icon: '⚡', name: '번개손', desc: '9×9 판을 5분 안에 깨라냥', test: fast9(300) },
    { tier: 'gold', id: 'score-100k', icon: '💰', name: '점수 부자', desc: '모은 점수가 10만 점을 넘으면 된다냥', test: function (d) { return d.totalScore >= 100000; } },
    { tier: 'gold', id: 'daily-30', icon: '📆', name: '한 달 개근', desc: '오늘의 퍼즐을 30일 연속으로 풀어라냥', test: function (d) { return d.daily.bestStreak >= 30; } },
    { tier: 'gold', id: 'attend-30', icon: '🏠', name: '출석 한 달', desc: '30일 연속으로 출석하라냥', test: function (d) { return attendBest(d) >= 30; } },
    { tier: 'gold', id: 'rank-week', icon: '🐾', name: '부지런냥', desc: '주간 랭킹에서 상위 10% 안에 들어라냥', test: function (d) { return !!(d.rank && d.rank.tops >= 1); } },
    { tier: 'gold', id: 'play-10h', icon: '🕰️', name: '스도쿠 사랑', desc: '게임한 시간이 모두 10시간을 넘으면 된다냥', test: function (d) { return d.stats.playSec >= 36000; } },
    { tier: 'gold', id: 'every-grade', icon: '🗺️', name: '모든 등급 여행', desc: '모든 등급에서 한 판씩 깨라냥', test: wonEveryGrade },
    { tier: 'gold', id: 'stairs-10', icon: '🏔️', name: '계단 정상', desc: '오늘의 퍼즐 계단을 하루에 10단계 올라라냥', test: stairsBest(10) },
    { tier: 'gold', id: 'crown-gold', icon: '🤴', name: '금 왕관', desc: '한 달에 오늘의 퍼즐을 30일 풀어 금 왕관을 받아라냥', test: crownAtLeast(3) },
    { tier: 'gold', id: 'daily-total-100', icon: '📚', name: '오늘의 퍼즐 100번', desc: '오늘의 퍼즐을 모두 100번 풀어라냥', test: function (d) { return d.daily.total >= 100; } },
    { tier: 'gold', id: 'no-hint-100', icon: '🔍', name: '스스로 척척', desc: '힌트 없이 100판을 깨라냥', test: function (d) { return d.stats.noHintWins >= 100; } },

    // ---------- 다이아 : 아주 어려움 ----------
    gradeBadge('diamond', 'choin', '🦾'),
    gradeBadge('diamond', 'daewang', '🏯'),
    { tier: 'diamond', id: 'perfect-50', icon: '💠', name: '실수 없는 손', desc: '한 번도 안 틀리고 50판을 깨라냥', test: function (d) { return d.stats.perfectWins >= 50; } },
    { tier: 'diamond', id: 'streak-50', icon: '🌋', name: '50연승', desc: '실패 없이 50판을 연달아 깨라냥', test: function (d) { return d.stats.bestWinStreak >= 50; } },
    { tier: 'diamond', id: 'wins-500', icon: '🎗️', name: '500판 성공', desc: '모두 500판을 깨라냥', test: function (d) { return d.totalWins >= 500; } },
    { tier: 'diamond', id: 'fast-9-3m', icon: '🚀', name: '로켓손', desc: '9×9 판을 3분 안에 깨라냥', test: fast9(180) },
    { tier: 'diamond', id: 'score-1m', icon: '🏦', name: '점수 재벌', desc: '모은 점수가 100만 점을 넘으면 된다냥', test: function (d) { return d.totalScore >= 1000000; } },
    { tier: 'diamond', id: 'daily-100', icon: '🌙', name: '백일 개근', desc: '오늘의 퍼즐을 100일 연속으로 풀어라냥', test: function (d) { return d.daily.bestStreak >= 100; } },
    gradeBadge('diamond', 'paewang', '⚔️'),
    { tier: 'diamond', id: 'perfect-100', icon: '🔷', name: '흠 없는 백 판', desc: '한 번도 안 틀리고 100판을 깨라냥', test: function (d) { return d.stats.perfectWins >= 100; } },
    { tier: 'diamond', id: 'play-50h', icon: '🧭', name: '스도쿠 여행자', desc: '게임한 시간이 모두 50시간을 넘으면 된다냥', test: function (d) { return d.stats.playSec >= 180000; } },
    { tier: 'diamond', id: 'attend-100', icon: '🎑', name: '출석 백 일', desc: '100일 연속으로 출석하라냥', test: function (d) { return attendBest(d) >= 100; } },
    { tier: 'diamond', id: 'stairs-20', icon: '🌠', name: '하늘 계단', desc: '오늘의 퍼즐 계단을 하루에 20단계 올라라냥', test: stairsBest(20) },

    // ---------- 전설 : 최고 난이도 ----------
    { tier: 'legend', id: 'grade-top', icon: '🌟', name: C.GRADES[C.GRADES.length - 1].name + ' 승급', desc: '승급전으로 가장 높은 등급까지 올라가라냥', test: function (d) { return d.stats.maxPromoted >= C.GRADES.length - 1; } },
    { tier: 'legend', id: 'perfect-all', icon: '🌈', name: '모든 등급 정복', desc: '모든 등급에서 한 번도 안 틀리고 한 판씩 깨라냥', test: perfectEveryGrade },
    { tier: 'legend', id: 'wins-1000', icon: '🏛️', name: '천 판의 전설', desc: '모두 1000판을 깨라냥', test: function (d) { return d.totalWins >= 1000; } },
    { tier: 'legend', id: 'fast-9-2m', icon: '⚜️', name: '신의 손', desc: '9×9 판을 2분 안에 깨라냥', test: fast9(120) },
    { tier: 'legend', id: 'rank-month', icon: '😼', name: '이달의 왕냥이', desc: '월간 랭킹에서 1~3위에 들어라냥 (랭킹에 👑 가 붙는다냥)', test: function (d) { return !!(d.rank && d.rank.crowns >= 1); } },
    { tier: 'legend', id: 'daily-365', icon: '☀️', name: '일 년 개근', desc: '오늘의 퍼즐을 365일 연속으로 풀어라냥', test: function (d) { return d.daily.bestStreak >= 365; } },
    { tier: 'legend', id: 'story-end', icon: '📖', name: '숫자 도장의 전설', desc: '이야기를 엔딩까지 보라냥 (신 등급에서 한 판을 깨면 나온다냥)', test: function (d) { return !!(d.story && d.story.seen && d.story.seen[10]); } },
    { tier: 'legend', id: 'attend-365', icon: '🎆', name: '출석 일 년', desc: '365일 연속으로 출석하라냥', test: function (d) { return attendBest(d) >= 365; } },
    { tier: 'legend', id: 'score-10m', icon: '💎', name: '점수의 신', desc: '모은 점수가 1000만 점을 넘으면 된다냥', test: function (d) { return d.totalScore >= 10000000; } }
  ];

  /* 배지의 어려운 정도 정보 */
  function tierOf(b) {
    for (var i = 0; i < TIERS.length; i++) if (TIERS[i].id === b.tier) return TIERS[i];
    return TIERS[0];
  }

  /*
   * 새로 받은 배지를 찾아 기록에 넣습니다.
   * 반환 : 이번에 새로 받은 배지 목록
   */
  function check(data, dateKey) {
    var got = [];
    for (var i = 0; i < LIST.length; i++) {
      var b = LIST[i];
      if (data.badges[b.id]) continue;
      var ok = false;
      try {
        ok = !!b.test(data);
      } catch (e) {
        ok = false;
      }
      if (ok) {
        data.badges[b.id] = dateKey || S.Progress.dateKey();
        got.push(b);
      }
    }
    return got;
  }

  function count(data) {
    var n = 0;
    for (var i = 0; i < LIST.length; i++) if (data.badges[LIST[i].id]) n++;
    return n;
  }

  S.Badges = { LIST: LIST, TIERS: TIERS, tierOf: tierOf, check: check, count: count };
})(typeof window !== 'undefined' ? window : globalThis);
