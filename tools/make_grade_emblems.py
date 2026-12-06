"""
등급 문장(왕관 그림) 만들기 : python tools/make_grade_emblems.py

img/18885.png (계급 문장 14개가 한 장에 그려진 그림, 배경 있음)에서 문장을 하나씩 잘라
배경을 지우고 img/grades/e00.webp ~ e13.webp 로 저장합니다 (읽는 순서 : 윗줄 왼쪽부터 0 ~ 13).
게임의 등급은 js/config.js 의 GRADES 의 char 번호(0~13)로 자기 문장을 고릅니다.

배경 지우기 : 칸마다 둘레의 배경 색을 매끈한 면(2차식)으로 맞춘 뒤, 그 배경과 색이 많이 다른 곳을 문장으로 봅니다.
  둘레에서 이어지지 않은 안쪽 빈 곳은 메우고, 가장자리는 부드럽게 합니다.
"""
import os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'img', '18885.png')
OUT = os.path.join(HERE, '..', 'img', 'grades')

# 칸 나누기 (원본 1536×1024) : 줄마다 (위, 아래, [칸 경계 x ...])
ROWS = [
    (0, 330, [0, 320, 615, 925, 1230, 1536]),
    (330, 670, [0, 315, 620, 925, 1230, 1536]),
    (670, 1024, [0, 318, 640, 1065, 1536]),
]
CUT = 60  # 배경과 이만큼 넘게 다르면 문장 (0~441)
CUT_ONE = {0: 42}  # 배경과 색이 비슷한 칸만 따로 (0 브론즈 : 배경도 주황)
CLOSE = 17  # 문장 안의 틈(배경과 색이 비슷한 곳)을 메우는 크기 (홀수)


def fit_bg(arr):
    """둘레 띠의 색으로 2차식 면을 맞춰 칸 전체의 배경 색을 추정"""
    h, w, _ = arr.shape
    yy, xx = np.mgrid[0:h, 0:w]
    band = np.zeros((h, w), bool)
    b = 10
    band[:b, :] = band[-b:, :] = band[:, :b] = band[:, -b:] = True
    x = xx / w; y = yy / h
    feats = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1)
    A = feats[band]
    out = np.zeros_like(arr, dtype=float)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, arr[..., c][band], rcond=None)
        out[..., c] = feats @ coef
    return out


def fill_holes(mask):
    """둘레에서 이어진 빈 곳만 남기고 안쪽 구멍은 메움"""
    m = Image.fromarray((mask * 255).astype(np.uint8))
    w, h = m.size
    big = Image.new('L', (w + 2, h + 2), 0)
    big.paste(m, (1, 1))
    ImageDraw.floodfill(big, (0, 0), 128)
    outside = np.array(big)[1:-1, 1:-1] == 128
    return ~outside


def biggest(mask):
    """작은 부스러기 지우기 : 줄였다 넓히기"""
    m = Image.fromarray((mask * 255).astype(np.uint8))
    m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    return np.array(m) > 127


def cut(cell, limit=CUT):
    arr = np.asarray(cell.convert('RGB'), dtype=float)
    bg = fit_bg(arr)
    dist = np.sqrt(((arr - bg) ** 2).sum(-1))
    mask = biggest(dist > limit)
    # 틈 메우기 : 넓혔다가 줄이기 (고리 · 날개처럼 배경과 비슷한 색이 끊긴 곳)
    m = Image.fromarray((mask * 255).astype(np.uint8))
    pad = CLOSE * 2
    big = Image.new('L', (m.width + pad * 2, m.height + pad * 2), 0)
    big.paste(m, (pad, pad))
    big = big.filter(ImageFilter.MaxFilter(CLOSE)).filter(ImageFilter.MinFilter(CLOSE))
    mask = np.array(big.crop((pad, pad, pad + m.width, pad + m.height))) > 127
    mask = fill_holes(mask)
    a = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    im = cell.convert('RGBA')
    im.putalpha(a)
    l, t, r, b = a.point(lambda v: 255 if v > 40 else 0).getbbox()
    return im.crop((max(0, l - 2), max(0, t - 2), r + 2, b + 2))


def main():
    os.makedirs(OUT, exist_ok=True)
    src = Image.open(SRC)
    n = 0
    for top, bot, xs in ROWS:
        for i in range(len(xs) - 1):
            im = cut(src.crop((xs[i], top, xs[i + 1], bot)), CUT_ONE.get(n, CUT))
            side = 160
            s = side / max(im.size)
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
            p = os.path.join(OUT, 'e%02d.webp' % n)
            im.save(p, 'WEBP', quality=86, method=6)
            print('e%02d %dx%d %d KB' % (n, im.width, im.height, os.path.getsize(p) // 1024))
            n += 1


if __name__ == '__main__':
    main()
