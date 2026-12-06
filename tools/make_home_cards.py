"""
홈 화면 카드 그림 만들기 : python tools/make_home_cards.py

img/ui01.png (오늘의 퍼즐 · 내 등급 카드 두 장이 나란히 그려진 투명 그림)을 카드 한 장씩 잘라
img/home/card-daily.webp · card-grade.webp 로 저장합니다.

  - 단추에 그려진 글씨("플레이 ▶", "승급 미션 ▶")는 지웁니다.
    단추 글은 게임이 상황에 맞게 올립니다 (플레이 / 2단계 도전 / 등급 고르기 …, js/ui.js 의 renderHome)
  - 날짜 · 등급 왕관 · 등급 이름 · 승급 미션 글도 게임이 그 위에 올립니다 (css/screens.css 의 "홈 카드")
  - 내 등급 카드는 등급마다 색을 바꾼 그림 card-grade-0 ~ 9.webp 도 만듭니다
    (보라색 부분만 js/config.js 의 등급 색으로 다시 칠함. 금색 테두리 · 월계수 · 글씨 · 맨 위 보석은 그대로)
"""
import re
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from make_cat_skin import clean  # noqa: E402

SRC = os.path.join(HERE, '..', 'img', 'ui01.png')
OUT = os.path.join(HERE, '..', 'img', 'home')
SPLIT = 758          # 두 카드가 맞닿는 자리 (원본 1535×1024)
TOP, BOTTOM = 0, 1024
# 지울 단추 글씨 자리 (원본 좌표) : 단추 안쪽만, 줄마다 좌우 색을 이어 칠함
LABELS = [(250, 762, 625, 852), (925, 762, 1352, 852)]
WIDTH = 420          # 저장 너비 (화면에서 카드 한 장은 180px 안팎 → 2배 남짓)


def erase(a, x0, y0, x1, y1):
    """가로로 이어 칠하기 : 줄마다 왼쪽 끝 색 → 오른쪽 끝 색 (단추의 위아래 색 변화는 그대로 남음)"""
    lef = a[y0:y1, x0 - 6:x0].mean(1)
    rig = a[y0:y1, x1:x1 + 6].mean(1)
    t = np.linspace(0, 1, x1 - x0)[None, :, None]
    a[y0:y1, x0:x1] = lef[:, None] * (1 - t) + rig[:, None] * t


def grade_colors():
    """js/config.js 의 GRADES 에서 등급 색 (순서대로)"""
    text = open(os.path.join(HERE, '..', 'js', 'config.js'), encoding='utf-8').read()
    block = text[text.index('GRADES: ['):]
    block = block[:block.index(']')]
    return re.findall(r"color: '#([0-9a-fA-F]{6})'", block)


def hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn + 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
    return h, d / (mx + 1e-6), mx


def from_hsv(h, s, v):
    i = np.floor(h * 6) % 6; f = h * 6 - np.floor(h * 6)
    p = v * (1 - s); q = v * (1 - f * s); t = v * (1 - (1 - f) * s)
    choose = lambda *xs: np.select([i == k for k in range(6)], xs)
    return np.stack([choose(v, q, p, p, t, v), choose(t, v, v, q, p, p), choose(p, p, t, v, v, q)], -1)


REF_S, REF_V = 0.88, 0.60   # 카드 보라색의 가운데 값 (재 본 값)


def recolor(card, hexcolor):
    """보라색(색상 245~325도, 채도 0.3 넘음)만 등급 색으로 : 색상은 바꾸고, 채도 · 밝기는 등급 색 비율만큼"""
    a = np.asarray(card).astype(float) / 255
    rgb = a[..., :3]
    h, s, v = hsv(rgb)
    deg = h * 360
    w = np.clip((s - 0.2) / 0.15, 0, 1) * np.clip(1 - np.maximum(0, np.abs(deg - 285) - 35) / 12, 0, 1)
    H, W = w.shape
    # 맨 위 보석 (카드 가운데 위)은 그대로
    w[: int(H * 0.17), int(W * 0.40): int(W * 0.60)] = 0
    t = np.array([int(hexcolor[i:i + 2], 16) for i in (0, 2, 4)]) / 255
    th, ts, tv = [x.item() for x in hsv(t[None, None])]
    ns = np.clip(s * min(1.2, ts / REF_S), 0, 1)
    nv = np.clip(v * max(0.42, tv) / REF_V * 0.9, 0, 1)
    new = from_hsv(np.full_like(h, th), ns, nv)
    out = a.copy()
    out[..., :3] = rgb * (1 - w[..., None]) + new * w[..., None]
    return Image.fromarray((out * 255).clip(0, 255).astype(np.uint8))


def main():
    os.makedirs(OUT, exist_ok=True)
    im = clean(Image.open(SRC))
    a = np.asarray(im).astype(float)
    filled = a.copy()
    for box in LABELS:
        erase(filled, *box)
    # 칠한 곳만 살짝 흐리게 해서 이음매를 감춤
    out = Image.fromarray(filled.clip(0, 255).astype(np.uint8))
    soft = out.filter(ImageFilter.GaussianBlur(3))
    mask = Image.new('L', out.size, 0)
    d = ImageDraw.Draw(mask)
    for x0, y0, x1, y1 in LABELS:
        d.rectangle((x0 - 2, y0 - 2, x1 + 2, y1 + 2), 255)
    out = Image.composite(soft, out, mask.filter(ImageFilter.GaussianBlur(3)))

    for name, box in (('card-daily', (0, TOP, SPLIT, BOTTOM)), ('card-grade', (SPLIT, TOP, im.width, BOTTOM))):
        card = out.crop(box)
        card = card.crop(card.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
        card = card.resize((WIDTH, round(card.height * WIDTH / card.width)), Image.LANCZOS)
        p = os.path.join(OUT, name + '.webp')
        card.save(p, 'WEBP', quality=86, method=6)
        print('%-11s %dx%d %d KB' % (name, card.width, card.height, os.path.getsize(p) // 1024))
        if name == 'card-grade':
            for i, c in enumerate(grade_colors()):
                q = os.path.join(OUT, 'card-grade-%d.webp' % i)
                recolor(card, c).save(q, 'WEBP', quality=86, method=6)
                print('  card-grade-%d #%s %d KB' % (i, c, os.path.getsize(q) // 1024))


if __name__ == '__main__':
    main()
