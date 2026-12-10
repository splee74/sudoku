"""앱 아이콘 만들기 : icons/store-icon-512.png (금색 테두리 그림, 1254x1254) 하나로 모든 아이콘을 만듭니다.

    python tools/make_app_icon.py

- 테두리째 (바깥 검은 모서리는 투명하게) : icons/icon-512 · icon-192, 안드로이드 ic_launcher · splash
- 테두리 안쪽만 꽉 차게 (휴대폰이 스스로 모서리를 깎는 곳) : icons/apple-touch-icon · icon-maskable-512,
  store/store-icon-512 (플레이스토어 앱 아이콘), 안드로이드 ic_maskable · store_icon
- 안드로이드 폴더(../sudoku-android)가 있으면 그쪽 그림도 바꿉니다. 바꾼 뒤에는 앱을 다시 빌드해야 휴대폰 앱 아이콘이 바뀝니다.
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AND = os.path.join(os.path.dirname(ROOT), 'sudoku-android')
p = lambda *a: os.path.join(ROOT, *a)

src = Image.open(p('icons', 'store-icon-512.png')).convert('RGB')
N = src.width  # 1254

# 바깥 둥근 모서리(반지름 약 305) 밖의 검은 부분을 투명하게 : 4배로 그려 줄여서 가장자리를 부드럽게
K = 4
m = Image.new('L', (N * K, N * K), 0)
ImageDraw.Draw(m).rounded_rectangle((K, K, N * K - 1 - K, N * K - 1 - K), radius=305 * K, fill=255)
framed = src.copy()
framed.putalpha(m.resize((N, N), Image.LANCZOS))

# 테두리 안쪽 그림 : 안쪽 둥근 모서리(약 120 지점)까지 피해서 네모로 자름
C = 125
inner = src.crop((C, C, N - C, N - C))


def save(img, size, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(path, optimize=True)
    print('saved', os.path.relpath(path, os.path.dirname(ROOT)), size)


save(framed, 512, p('icons', 'icon-512.png'))
save(framed, 192, p('icons', 'icon-192.png'))
save(inner, 180, p('icons', 'apple-touch-icon.png'))
save(inner, 512, p('icons', 'icon-maskable-512.png'))
save(inner, 512, p('store', 'store-icon-512.png'))

if os.path.isdir(AND):
    res = os.path.join(AND, 'app', 'src', 'main', 'res')
    for d, s in [('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)]:
        save(framed, round(48 * s), os.path.join(res, 'mipmap-' + d, 'ic_launcher.png'))
        save(inner, round(82 * s), os.path.join(res, 'mipmap-' + d, 'ic_maskable.png'))
        save(framed, round(300 * s), os.path.join(res, 'drawable-' + d, 'splash.png'))
    save(inner, 512, os.path.join(AND, 'store_icon.png'))
