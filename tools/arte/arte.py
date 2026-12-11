"""
Gerador de arte dos móveis por código: caixas isométricas no padrão do jogo
(32×16 px por tile, paleta "provisoria", contorno escuro de 1 px). Gera o mesmo
arquivo JSON do editor de móveis. Só biblioteca padrão do Python.

Luz: topo mais claro, face +y (esquerda na tela) média, face +x (direita) escura.
Ordem importa: desenhe de trás para frente (o que vem depois cobre o de antes e
ganha contorno onde encosta no que está atrás).
"""
import json

PAL = ['#1a1c2c','#3b3f52','#5d6378','#8b93a8','#c2c8d6','#f4f4f4','#4a2f23','#6e4532','#94623f','#b98552','#dcae73','#6d1f2a','#a8323a','#d95b4f','#f29e86','#2f5e3a','#4f8a4a','#8cc46a','#24406e','#3d6fb6','#7fb0e8','#e8b84a','#f7e09a','#f2c5a0']
SYM = '0123456789abcdefghijklmnopqrstuvwxyz'
OUTLINE = 1


def inside(poly, px, py):
    sign = 0
    for i in range(len(poly)):
        (ax, ay), (bx, by) = poly[i], poly[(i + 1) % len(poly)]
        c = (bx - ax) * (py - ay) - (by - ay) * (px - ax)
        if abs(c) < 1e-9:
            continue
        s = 1 if c > 0 else -1
        if sign == 0:
            sign = s
        elif s != sign:
            return False
    return sign != 0


class Art:
    def __init__(self, name, w, d, height):
        self.name, self.w, self.d, self.h = name, w, d, height
        self.W = (w + d) * 16
        self.R = (w + d) * 8 + height
        self.color = [[0] * self.W for _ in range(self.R)]
        self.owner = [[-1] * self.W for _ in range(self.R)]
        self.outlined = [[False] * self.W for _ in range(self.R)]
        self.n = 0
        self.no_outline = set()

    def proj(self, tx, ty, h):
        return (self.d * 16 + (tx - ty) * 16, self.h + (tx + ty) * 8 - h)

    def fill(self, poly3, c, idx):
        poly = [self.proj(*p) for p in poly3]
        xs = [p[0] for p in poly]
        ys = [p[1] for p in poly]
        for py in range(max(0, int(min(ys)) - 1), min(self.R, int(max(ys)) + 2)):
            for px in range(max(0, int(min(xs)) - 1), min(self.W, int(max(xs)) + 2)):
                if inside(poly, px + 0.5, py + 0.5):
                    self.color[py][px] = c
                    self.owner[py][px] = idx

    def box(self, x0, x1, y0, y1, h0, h1, top, left, right, inset=0.0, outline=True):
        """Caixa (ou tronco, com `inset` no topo). left = face +y, right = face +x."""
        i = self.n
        self.n += 1
        if not outline:
            self.no_outline.add(i)
        a, b, c_, e = x0 + inset, x1 - inset, y0 + inset, y1 - inset
        # fundos (normalmente escondidos), depois frente e topo
        self.fill([(x0, y0, h0), (x0, y1, h0), (a, e, h1), (a, c_, h1)], left, i)
        self.fill([(x0, y0, h0), (x1, y0, h0), (b, c_, h1), (a, c_, h1)], right, i)
        self.fill([(x1, y0, h0), (x1, y1, h0), (b, e, h1), (b, c_, h1)], right, i)
        self.fill([(x0, y1, h0), (x1, y1, h0), (b, e, h1), (a, e, h1)], left, i)
        self.fill([(a, c_, h1), (b, c_, h1), (b, e, h1), (a, e, h1)], top, i)
        return i

    def outline(self):
        out = [row[:] for row in self.color]
        for py in range(self.R):
            for px in range(self.W):
                o = self.owner[py][px]
                if o < 0 or o in self.no_outline:
                    continue
                for nx, ny in ((px + 1, py), (px - 1, py), (px, py + 1), (px, py - 1)):
                    n = self.owner[ny][nx] if 0 <= nx < self.W and 0 <= ny < self.R else -1
                    if n < o:
                        out[py][px] = OUTLINE
                        self.outlined[py][px] = True
                        break
        self.color = out

    def dot(self, p3, c, only=None):
        x, y = self.proj(*p3)
        self.pixel(int(x), int(y), c, only)

    def pixel(self, x, y, c, only=None):
        if not (0 <= x < self.W and 0 <= y < self.R):
            return
        if only is not None and self.owner[y][x] not in (only if isinstance(only, (list, tuple, set)) else [only]):
            return
        if self.outlined[y][x]:
            return
        self.color[y][x] = c

    def spot(self, p3, rx, ry, c, only=None):
        """Mancha (elipse em px da tela) em volta de um ponto 3D."""
        cx, cy = self.proj(*p3)
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                    self.pixel(x, y, c, only)

    def line(self, a3, b3, c, only=None):
        (x0, y0), (x1, y1) = self.proj(*a3), self.proj(*b3)
        n = int(max(abs(x1 - x0), abs(y1 - y0))) * 2 + 1
        seen = set()
        for k in range(n + 1):
            t = k / n
            x = int(x0 + (x1 - x0) * t)
            y = int(y0 + (y1 - y0) * t)
            if (x, y) not in seen:
                seen.add((x, y))
                self.pixel(x, y, c, only)

    def file(self):
        rows = [''.join('.' if c == 0 else SYM[c - 1] for c in row) for row in self.color]
        return {'format': 'inquilinos-movel', 'version': 1, 'name': self.name,
                'footprint': {'width': self.w, 'depth': self.d}, 'height': self.h,
                'palette': 'provisoria', 'rows': rows}

    def save(self, path):
        open(path, 'w').write(json.dumps(self.file(), indent=2, ensure_ascii=False) + '\n')


def rgb(c):
    h = PAL[c - 1]
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
