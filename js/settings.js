/*
 * 환경설정 : 켜고 끄는 항목들.
 * 설정 화면은 아래 ITEMS 목록을 보고 자동으로 만들어집니다.
 * 항목을 추가하려면 ITEMS에 한 줄을 넣으면 됩니다.
 * (설정은 "기록 지우기"를 해도 지워지지 않게 따로 저장합니다.)
 */
(function (root) {
  var S = (root.SUDOKU = root.SUDOKU || {});
  var KEY = 'sudoku-settings-v1';

  /*
   *   key   : 프로그램 안에서 쓰는 이름 (바꾸지 마세요)
   *   group : 설정 화면에서 묶이는 제목
   *   title : 항목 이름
   *   desc  : 항목 설명
   *   on    : 처음 상태 (true = 켜짐)
   */
  var ITEMS = [
    { key: 'highlightSame', group: '강조 표시', title: '같은 숫자 강조', desc: '숫자를 누르면 판에 있는 같은 숫자를 모두 표시한다냥', on: true },
    { key: 'highlightArea', group: '강조 표시', title: '줄·상자 강조', desc: '고른 칸과 같은 가로줄, 세로줄, 상자를 연하게 표시한다냥', on: true },
    { key: 'highlightDup', group: '강조 표시', title: '겹치는 숫자 표시', desc: '틀린 숫자와 겹치는 숫자가 어디 있는지 빨갛게 알려 준다냥', on: true },

    { key: 'unitEffect', group: '효과', title: '줄·상자 완성 효과', desc: '한 줄이나 상자 하나를 다 채우면 둘레가 빛나고 반짝이가 튄다냥', on: true },
    { key: 'wrongEffect', group: '효과', title: '틀림·실패 효과', desc: '틀리면 판이 흔들리고 겹치는 숫자가 깜박인다냥', on: true },
    { key: 'winEffect', group: '효과', title: '판 완성 효과', desc: '한 판을 깨면 판 전체가 반짝이고 색종이가 떨어진다냥', on: true },
    { key: 'hero', group: '효과', title: '캐릭터 표시', desc: '판 위에 내 등급 캐릭터가 나와 맞히고 틀릴 때마다 표정이 바뀐다냥 (끄면 판이 조금 커진다냥)', on: true },
    { key: 'cheer', group: '효과', title: '응원 메시지', desc: '절반을 채웠을 때, 거의 다 왔을 때 캐릭터가 응원해 준다냥', on: true },

    { key: 'music', group: '소리와 진동', title: '배경 음악', desc: '모든 화면에서 배경 음악이 흘러나온다냥', on: true },
    { key: 'sound', group: '소리와 진동', title: '효과음', desc: '숫자를 넣거나 버튼을 누를 때 소리가 난다냥', on: true },
    { key: 'vibrate', group: '소리와 진동', title: '틀렸을 때 진동', desc: '틀린 숫자를 넣으면 휴대폰이 짧게 떨린다냥', on: true },
    { key: 'tapVibrate', group: '소리와 진동', title: '누를 때 진동', desc: '숫자와 도구 단추를 누를 때 휴대폰이 아주 짧게 톡 떨린다냥', on: true },

    { key: 'showScore', group: '편의 기능', title: '점수 표시', desc: '게임 중에 점수와, 맞힐 때 올라가는 점수를 보여 준다냥', on: true },
    { key: 'showTimer', group: '편의 기능', title: '시간 표시', desc: '게임 중에 걸린 시간을 보여 준다냥', on: true },
    { key: 'confirmAsk', group: '편의 기능', title: '한 번 더 묻기', desc: '새 게임 · 승급전으로 돌아가기 · 아이템 쓰기 전에 "정말 할 거냥?" 창을 띄운다냥 (하던 판이 실패로 기록될 때는 꺼도 늘 물어본다냥)', on: true },
    { key: 'autoNotes', group: '편의 기능', title: '메모 자동 정리', desc: '숫자를 넣으면 같은 줄·상자의 메모에서 그 숫자를 지운다냥', on: true },

    { key: 'remind', group: '알림', title: '매일 알림', desc: '하루 한 번 "오늘의 스도쿠가 기다린다냥" 알림을 보내 준다냥 (휴대폰에 설치한 앱에서 된다냥, 그날 이미 했으면 안 보냄)', on: false }
  ];

  var values = {};

  function load() {
    var saved = {};
    try {
      var raw = S.Storage.get(KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (e) {
      saved = {};
    }
    for (var i = 0; i < ITEMS.length; i++) {
      var k = ITEMS[i].key;
      values[k] = typeof saved[k] === 'boolean' ? saved[k] : ITEMS[i].on;
    }
    // 고른 스킨 (목록은 skins.js)
    values.skin = typeof saved.skin === 'string' ? saved.skin : 'default';
    // 화면 밝기 : 'auto' 휴대폰 따라가기 · 'light' 밝게 · 'dark' 어둡게
    //   처음은 '밝게' (휴대폰 절전 모드가 화면을 어둡게 바꿔도 게임은 그대로 밝게).
    //   예전(themeV 없음)에는 처음 값이 'auto' 여서 대부분 저절로 'auto' 였으니 한 번 '밝게'로 옮깁니다.
    //   그 뒤에 직접 '휴대폰 따라가기'를 고르면 그대로 둠 (index.html 의 첫 스크립트도 같은 규칙)
    values.theme = THEMES.indexOf(saved.theme) >= 0 ? saved.theme : 'light';
    if (saved.themeV !== 2 && values.theme === 'auto') values.theme = 'light';
    values.themeV = 2;
    // 판의 글씨 크기 : 's' 작게 · 'm' 보통 · 'l' 크게
    values.fontSize = FONTS.indexOf(saved.fontSize) >= 0 ? saved.fontSize : 'm';
    // 처음 하는 사람을 위한 따라 하기를 끝냈거나 건너뛰었는지
    values.tutorialDone = saved.tutorialDone === true;
  }

  var THEMES = ['auto', 'light', 'dark'];
  var FONTS = ['s', 'm', 'l'];

  /* 판의 글씨 크기를 저장하고 화면에 입힙니다 (<html data-font="s|m|l">, 글씨 크기는 css/style.css 의 --cell-fs) */
  function setFont(id) {
    if (FONTS.indexOf(id) >= 0) {
      values.fontSize = id;
      store();
    }
    if (typeof document !== 'undefined') document.documentElement.setAttribute('data-font', values.fontSize || 'm');
  }

  function setTheme(id) {
    if (THEMES.indexOf(id) < 0) return;
    values.theme = id;
    store();
  }

  function store() {
    try {
      S.Storage.set(KEY, JSON.stringify(values));
    } catch (e) {
      /* 저장 실패는 조용히 넘어갑니다 */
    }
  }

  function setSkin(id) {
    values.skin = String(id);
    store();
  }

  function get(key) {
    return values[key];
  }

  function set(key, value) {
    values[key] = !!value;
    store();
  }

  load();

  S.Settings = { ITEMS: ITEMS, get: get, set: set, setSkin: setSkin, setTheme: setTheme, setFont: setFont, load: load };
})(typeof window !== 'undefined' ? window : globalThis);
