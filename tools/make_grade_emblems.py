"""
등급 왕관 그림 만들기 : python tools/make_grade_emblems.py

img/crown01.png (등급 왕관 10개가 두 줄로 그려진 투명 그림)에서 왕관을 하나씩 잘라
img/grades/g0.webp ~ g9.webp 로 저장합니다. 번호는 등급 순서 (0 하수 … 9 신, js/config.js 의 GRADES).

  - 투명 처리 찌꺼기(둘레에 흩어진 자잘한 색 점)는 지웁니다 (make_cat_skin.py 의 clean)
  - 줄마다 세로로 빈 곳을 찾아 왕관을 나눕니다
"""
import os
import sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from make_cat_skin import clean  # noqa: E402

SRC = os.path.join(HERE, '..', 'img', 'crown01.png')
OUT = os.path.join(HERE, '..', 'img', 'grades')
ROWS = [(90, 450), (450, 900)]  # 윗줄 · 아랫줄 (원본 1619×971)
SIDE = 256  # 저장 크기 (긴 변)


def runs(mask_1d, min_len):
    """True 가 이어지는 구간들 [(시작, 끝)]"""
    out, start = [], None
    for i, v in enumerate(list(mask_1d) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start >= min_len:
                out.append((start, i))
            start = None
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    im = clean(Image.open(SRC))
    a = np.array(im.getchannel('A')) > 60
    n = 0
    for top, bot in ROWS:
        band = a[top:bot]
        for x0, x1 in runs(band.sum(0) > 3, 120):
            sub = band[:, x0:x1]
            ys = np.where(sub.sum(1) > 3)[0]
            box = (max(0, x0 - 4), top + ys[0] - 4, x1 + 4, top + ys[-1] + 5)
            piece = im.crop(box)
            s = SIDE / max(piece.size)
            piece = piece.resize((round(piece.width * s), round(piece.height * s)), Image.LANCZOS)
            p = os.path.join(OUT, 'g%d.webp' % n)
            piece.save(p, 'WEBP', quality=88, method=6)
            print('g%d %s → %dx%d %d KB' % (n, box, piece.width, piece.height, os.path.getsize(p) // 1024))
            n += 1
    if n != 10:
        raise SystemExit('왕관이 10개가 아니라 %d개로 나뉘었습니다. ROWS 를 확인하세요' % n)


if __name__ == '__main__':
    main()
