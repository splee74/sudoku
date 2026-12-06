"""
고양이 도장 스킨 그림 만들기 : python tools/make_cat_skin.py

GPT 로 만든 원본 그림(img/ 바로 아래의 큰 png)을 정리해서 img/cat-skin/ 에 작은 webp 로 저장합니다.
  - 투명 그림 둘레에 흩어진 자잘한 색 점(투명 처리 찌꺼기)을 지우고, 그림 크기에 딱 맞게 자릅니다
  - 판 그림(board01.png)은 칸 81개가 화면의 숫자 칸과 정확히 겹치도록
    상자 단위로 늘이고 줄여서 정사각형으로 맞춥니다 (네 둘레 여백도 똑같이)

원본 파일 이름 (img/ 안)
  bg.png(.png)        배경            cat-body / cat-paw / cat-blink   판 위 고양이
  board01.png         스도쿠 판        bt01~bt04                        되돌리기 · 지우개 · 메모 · 힌트 단추
  wood01.png          단추 뒤 나무판    imgbt01~03                       분홍 · 주황 · 파랑 큰 단추
  nobt01.png          숫자 고르는 단추 (고양이 귀 키)
"""
import os
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', 'img')
OUT = os.path.join(ROOT, 'cat-skin')


def src(name):
    for n in (name + '.png', name + '.png.png'):
        p = os.path.join(ROOT, n)
        if os.path.exists(p):
            return p
    raise SystemExit('원본 그림이 없습니다 : img/' + name + '.png')


def clean(im):
    """흩어진 작은 점을 지운 투명 그림 (큰 덩어리와 그 둘레의 부드러운 가장자리만 남김)"""
    im = im.convert('RGBA')
    a = im.getchannel('A')
    solid = a.point(lambda v: 255 if v > 110 else 0)
    # 작은 점 지우기 (줄였다가 다시 넓히기) → 가장자리가 잘리지 않게 조금 더 넓힘
    keep = solid.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MaxFilter(7))
    keep = keep.filter(ImageFilter.GaussianBlur(2))
    a = ImageChops.multiply(a, keep)
    a = a.point(lambda v: 0 if v < 12 else v)
    im.putalpha(a)
    return im


def bbox(im, pad=4):
    l, t, r, b = im.getchannel('A').getbbox()
    w, h = im.size
    return (max(0, l - pad), max(0, t - pad), min(w, r + pad), min(h, b + pad))


def save(im, name, width, q=84):
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    p = os.path.join(OUT, name + '.webp')
    im.save(p, 'WEBP', quality=q, method=6)
    print('%-16s %4dx%-4d %4d KB' % (name, im.width, im.height, os.path.getsize(p) // 1024))
    return im


def warp(im, xs, ys, txs, tys):
    """칸 위치 맞추기 : 원본의 xs · ys 경계를 txs · tys 로 옮기며 구간마다 늘이고 줄입니다"""
    out = Image.new('RGBA', (txs[-1], tys[-1]))
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            piece = im.crop((xs[i], ys[j], xs[i + 1], ys[j + 1]))
            piece = piece.resize((txs[i + 1] - txs[i], tys[j + 1] - tys[j]), Image.LANCZOS)
            out.paste(piece, (txs[i], tys[j]))
    return out


def blink_eyes(body_path, blink_path):
    """몸 그림에 눈 감은 그림의 두 눈 자리만 덮은 그림 (원본 1254×1254 기준 눈 자리)"""
    body = Image.open(body_path).convert('RGBA')
    blink = Image.open(blink_path).convert('RGBA')
    mask = Image.new('L', body.size, 0)
    d = ImageDraw.Draw(mask)
    for cx, cy, rx, ry in ((645, 440, 130, 105), (950, 545, 100, 92)):  # 왼눈, 오른눈
        d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), 255)
    return Image.composite(blink, body, mask.filter(ImageFilter.GaussianBlur(14)))


def main():
    os.makedirs(OUT, exist_ok=True)

    # 배경 (투명 아님)
    save(Image.open(src('bg')).convert('RGB'), 'bg', 900, q=76)

    # 스도쿠 판 : 원본에서 잰 칸 경계 (상자 사이 틈의 가운데)
    #   가로 칸 109~1188, 세로 칸 123~1136 / 상자 사이 틈 가운데 x 470.5, 827 · y 468.5, 815
    board = clean(Image.open(src('board01')))
    W, H = board.size
    xs = [0, 109, 470, 827, 1188, W]
    ys = [0, 123, 468, 815, 1136, H]
    # 바깥 여백(파란 테두리 · 모서리 발바닥)은 원본 110 을 80 으로 눌러 칸을 크게 보이게 합니다
    # (60 까지 누르면 모서리 발바닥이 찌그러져 보임)
    M, B = 80, 360  # 바깥 여백, 상자 한 변 → 전체 80 + 360×3 + 80 = 1240 (정사각형)
    t = [0, M, M + B, M + 2 * B, M + 3 * B, M * 2 + 3 * B]
    save(warp(board, xs, ys, t, t), 'board', 900, q=86)

    # 고양이 : 눈 감은 그림은 옷 · 목도리 모양이 몸 그림과 달라서,
    # 몸 그림 위에 눈 감은 그림의 눈 부분만 (가장자리를 흐리게) 덮어 만듭니다.
    # 두 원본은 머리 자리가 같습니다 (눈 밖 머리 부분을 맞춰 보니 어긋남 0)
    body = clean(Image.open(src('cat-body')))
    blink = clean(blink_eyes(src('cat-body'), src('cat-blink')))
    box = bbox(body)
    print('cat box', box)
    save(body.crop(box), 'cat-body', 520)
    save(blink.crop(box), 'cat-blink', 520)
    # 스킨 고르는 단추에 쓰는 고양이 얼굴 (동그라미 안에 넣음, 투명 바탕)
    save(body.crop((330, 10, 1130, 810)), 'cat-face', 128, q=86)
    # 틀렸을 때 · 실패했을 때 깜짝 놀란 고양이 (cat-amz.png, 몸 그림과 같은 자리)
    amz = clean(Image.open(src('cat-amz')))
    save(amz.crop(bbox(amz)), 'cat-amz', 520)
    paw = clean(Image.open(src('cat-paw')))
    save(paw.crop(bbox(paw)), 'cat-paw', 260)

    # 단추들
    for n in ('bt01', 'bt02', 'bt03', 'bt04'):
        im = clean(Image.open(src(n)))
        save(im.crop(bbox(im)), n, 360)
    wood = clean(Image.open(src('wood01')))
    save(wood.crop(bbox(wood)), 'wood', 1000, q=80)
    # 틀림 · 점수 · 시간 막대 : 그림에 그려진 빨간 ○○○ 는 지우고(옆의 빈 곳을 늘려 덮음),
    # 게임이 그리는 동그라미(틀리면 채워짐)를 그 자리에 올립니다
    hub = clean(Image.open(src('hub-bar01')))
    hub = hub.crop(bbox(hub))
    hub.paste(hub.crop((575, 92, 655, 184)).resize((260, 92), Image.LANCZOS), (300, 92))
    save(hub, 'hud', 900)

    # 기본 게임(모든 스킨)의 막대 : 고양이 귀 없는 막대 (hud02.png). 빨간 ○○○ 는 위와 같이 덮음
    hud2 = clean(Image.open(src('hud02')))
    hud2 = hud2.crop(bbox(hud2))
    hud2.paste(hud2.crop((565, 72, 650, 172)).resize((275, 100), Image.LANCZOS), (290, 72))
    save(hud2, 'hud-basic', 900)

    # 기본 스킨의 9×9 판 : 모서리 발바닥 없는 판 (bgtable01.png). 고양이 판과 같은 방법으로 칸을 맞춤
    #   원본에서 잰 칸 경계 : 가로 칸 82~1167, 세로 칸 111~1168 / 상자 사이 틈 가운데 x 444, 804 · y 477, 828
    #   (바깥 경계는 첫 칸 · 끝 칸에서 칸 사이 틈의 반만큼 바깥)
    table = clean(Image.open(src('bgtable01')))
    W, H = table.size
    xs = [0, 71, 444, 804, 1178, W]
    ys = [0, 105, 477, 828, 1174, H]
    M, B = 70, 360  # 바깥 여백 70, 상자 한 변 360 → 전체 70 + 360×3 + 70 = 1220 (정사각형)
    t = [0, M, M + B, M + 2 * B, M + 3 * B, M * 2 + 3 * B]
    save(warp(table, xs, ys, t, t), 'board-basic', 900, q=86)

    # 맨 위 제목 글씨 (시작 화면 제목도 이 그림 : tools/make_gate_dojo.py)
    logo = clean(Image.open(src('logo01')))
    save(logo.crop(bbox(logo)), 'logo', 900)

    # 랭킹 화면 배경 (밤 마당)
    save(Image.open(src('bg01')).convert('RGB'), 'bg-night', 900, q=74)

    key = clean(Image.open(src('nobt01')))
    save(key.crop(bbox(key)), 'nobt', 220)
    for n in ('imgbt01', 'imgbt02', 'imgbt03'):
        im = clean(Image.open(src(n)))
        save(im.crop(bbox(im)), n, 760)


if __name__ == '__main__':
    main()
