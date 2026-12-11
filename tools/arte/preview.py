"""
Prévia dos móveis lado a lado, ampliados e no tamanho do jogo (precisa de Pillow).
Uso: python3 tools/arte/preview.py saida.png apps/client/src/furniture/cama-*.json
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from arte import rgb  # noqa: E402

SYM = '0123456789abcdefghijklmnopqrstuvwxyz'
FLOOR = [(201, 167, 124), (191, 155, 109)]
BG = (29, 36, 51)
files = sys.argv[2:]

def sprite_img(data):
    rows = data['rows']; W = len(rows[0]); R = len(rows)
    img = Image.new('RGBA', (W, R), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != '.':
                img.putpixel((x, y), rgb(SYM.index(c) + 1) + (255,))
    return img

def floor_img(data):
    w, d, h = data['footprint']['width'], data['footprint']['depth'], data['height']
    W = (w + d) * 16; R = (w + d) * 8 + h
    img = Image.new('RGBA', (W, R), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    P = lambda tx, ty: (d * 16 + (tx - ty) * 16, h + (tx + ty) * 8)
    for ty in range(d):
        for tx in range(w):
            dr.polygon([P(tx, ty), P(tx + 1, ty), P(tx + 1, ty + 1), P(tx, ty + 1)], fill=FLOOR[(tx + ty) % 2] + (255,))
    return img

datas = [json.load(open(f)) for f in files]
S = 5
maxR = max(len(d['rows']) for d in datas)
cellW, cellH = 48 * S + 30, maxR * S + 80
out = Image.new('RGB', (cellW * len(datas), cellH + 40 + maxR * 2 + 20), BG)
dr = ImageDraw.Draw(out)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except Exception:
    font = ImageFont.load_default()
for i, data in enumerate(datas):
    spr = sprite_img(data); fl = floor_img(data)
    base = Image.alpha_composite(fl, spr)
    big = base.resize((base.width * S, base.height * S), Image.NEAREST)
    x = i * cellW + 15
    y = 20 + (maxR - base.height) * S
    out.paste(big, (x, y), big)
    label = data['name']
    tw = dr.textlength(label, font=font)
    dr.text((i * cellW + (cellW - tw) / 2, maxR * S + 35), label, fill=(232, 184, 74), font=font)
    small = base.resize((base.width * 2, base.height * 2), Image.NEAREST)
    out.paste(small, (i * cellW + (cellW - small.width) // 2, cellH + 20 + (maxR - base.height) * 2), small)
out.save(sys.argv[1])
print(out.size)
