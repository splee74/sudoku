"""
홈 화면 카드 그림 만들기 : python tools/make_home_cards.py

img/ui01.png (오늘의 퍼즐 · 내 등급 카드 두 장이 나란히 그려진 투명 그림)을 카드 한 장씩 잘라
img/home/card-daily.webp · card-grade.webp 로 저장합니다.

  - 단추에 그려진 글씨("플레이 ▶", "승급 미션 ▶")는 지웁니다.
    단추 글은 게임이 상황에 맞게 올립니다 (플레이 / 2단계 도전 / 등급 고르기 …, js/ui.js 의 renderHome)
  - 날짜 · 등급 왕관 · 등급 이름 · 승급 미션 글도 게임이 그 위에 올립니다 (css/screens.css 의 "홈 카드")
"""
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


if __name__ == '__main__':
    main()
