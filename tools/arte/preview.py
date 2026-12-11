"""
Prévia dos móveis nos 4 ângulos (precisa de Pillow): uma linha por arquivo;
colunas frente, frente girada, costas e costas girada (girada é o desenho
espelhado, como no jogo). Sem desenho de costas, mostra só as duas primeiras.
Uso: python3 tools/arte/preview.py saida.png apps/client/src/furniture/cama-*.json
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from arte import SYM, rgb  # noqa: E402

FLOOR = [(201, 167, 124), (191, 155, 109)]
BG = (29, 36, 51)
GOLD = (232, 184, 74)
S = 4  # ampliação
TITLES = ['frente', 'frente girada', 'costas', 'costas girada']


def render(data, rows):
    """Desenho em cima do piso dos tiles que ele ocupa."""
    w, d, h = data['footprint']['width'], data['footprint']['depth'], data['height']
    W, R = len(rows[0]), len(rows)
    img = Image.new('RGBA', (W, R), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    P = lambda tx, ty: (d * 16 + (tx - ty) * 16, h + (tx + ty) * 8)
    for ty in range(d):
        for tx in range(w):
            dr.polygon([P(tx, ty), P(tx + 1, ty), P(tx + 1, ty + 1), P(tx, ty + 1)],
                       fill=FLOOR[(tx + ty) % 2] + (255,))
    spr = Image.new('RGBA', (W, R), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != '.':
                spr.putpixel((x, y), rgb(SYM.index(c) + 1) + (255,))
    return Image.alpha_composite(img, spr)


def main(out_path, files):
    lines = []
    for f in files:
        data = json.load(open(f))
        cells = []
        for rows in (data['rows'], data.get('backRows')):
            if rows:
                img = render(data, rows)
                cells += [img, img.transpose(Image.FLIP_LEFT_RIGHT)]
        lines.append((data['name'], cells))
    cw = max(max(c.width for _, cells in lines for c in cells) * S + 24, 170)
    ch = max(c.height for _, cells in lines for c in cells) * S + 40
    head = 44
    out = Image.new('RGB', (cw * 4, head + ch * len(lines)), BG)
    dr = ImageDraw.Draw(out)
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
        small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 18)
    except Exception:
        font = small = ImageFont.load_default()
    for j, t in enumerate(TITLES):
        tw = dr.textlength(t, font=font)
        dr.text((j * cw + (cw - tw) / 2, 10), t, fill=GOLD, font=font)
    for i, (name, cells) in enumerate(lines):
        y0 = head + i * ch
        dr.text((8, y0 + 4), name, fill=GOLD, font=small)
        for j, c in enumerate(cells):
            big = c.resize((c.width * S, c.height * S), Image.NEAREST)
            out.paste(big, (j * cw + (cw - big.width) // 2, y0 + ch - big.height - 8), big)
    out.save(out_path)
    print(out.size)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
