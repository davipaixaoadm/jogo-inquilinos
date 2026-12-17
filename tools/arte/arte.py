"""
Gerador de arte dos móveis por código: caixas isométricas no padrão do jogo
(32×16 px por tile, paleta "provisoria", contorno escuro de 1 px). Gera o mesmo
arquivo JSON do editor de móveis. Só biblioteca padrão do Python.

Luz: topo mais claro, face +y (esquerda na tela) média, face +x (direita) escura.

Cada móvel é um modelo 3D (caixas e detalhes) e sai em duas vistas: de frente
(como foi modelado) e de costas (`back=True`, o mesmo modelo girado 180°).
Não importa a ordem das caixas: cada pixel fica com a superfície mais perto da
câmera (a mais alta na linha de visão), e o contorno sai onde uma peça fica na
frente de outra. Detalhes (`dot`, `line`, `spot`) só aparecem se o ponto estiver
visível, então um detalhe das costas some na vista de frente e vice-versa.
"""
import json
import math
import os

PAL = ['#1a1c2c','#3b3f52','#5d6378','#8b93a8','#c2c8d6','#f4f4f4','#4a2f23','#6e4532','#94623f','#b98552','#dcae73','#6d1f2a','#a8323a','#d95b4f','#f29e86','#2f5e3a','#4f8a4a','#8cc46a','#24406e','#3d6fb6','#7fb0e8','#e8b84a','#f7e09a','#f2c5a0','#5f5a53','#7d776e','#958f84','#dcd3c2','#c9bea9','#a99b84','#7d3525','#a04b31','#c06843']
SYM = '0123456789abcdefghijklmnopqrstuvwxyz'
OUTLINE = 1
FAR = float('-inf')
TIE = 1e-6
# Folga (em px de altura) para um detalhe contar como visível na superfície.
SEEN = 1.0
# Deitado: o meio da cabeça fica esta altura (px) acima do topo do travesseiro
# (ela afunda um pouco nele) e esta distância (tiles) antes do pescoço, onde a
# coberta começa: o queixo entra embaixo dela, colado nos ombros.
HEAD_LIFT = 3
HEAD_GAP = 0.16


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


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


class Art:
    def __init__(self, name, w, d, height, back=False):
        self.name, self.w, self.d, self.h = name, w, d, height
        self.back = back
        # Altura do tampo em px inteiros, se itens pequenos vão em cima (vai no JSON).
        self.surface = None
        # Altura do assento em px inteiros, se o avatar senta nele (vai no JSON).
        self.seat = None
        # Assento: onde começa o lugar do avatar sentado no modelo, (x0, y0); ele
        # vai até w - x0 em x. O que fica fora disso e acima do assento, do lado
        # da câmera, tampa o avatar sentado (`cover_rows`).
        self.sitter = None
        # Cama: (x, y, topo) do meio do travesseiro, o y do pescoço (onde a
        # coberta começa) e o y onde o travesseiro começa (`lie_cover`, `lie_head`).
        self.lie = None
        self.W = (w + d) * 16
        self.R = (w + d) * 8 + height
        self.color = [[0] * self.W for _ in range(self.R)]
        self.owner = [[-1] * self.W for _ in range(self.R)]
        # Altura da superfície visível em cada pixel: na linha de visão de um
        # pixel, quanto mais alto o ponto, mais perto da câmera.
        self.depth = [[FAR] * self.W for _ in range(self.R)]
        self.outlined = [[False] * self.W for _ in range(self.R)]
        self.n = 0
        self.no_outline = set()
        self.covers = set()  # (a, b): a caixa a fica na frente da b em algum pixel

    def tr(self, p3):
        """Ponto do modelo na vista pedida: de costas é o modelo girado 180°."""
        x, y, h = p3
        return (self.w - x, self.d - y, h) if self.back else (x, y, h)

    def proj(self, tx, ty, h):
        return (self.d * 16 + (tx - ty) * 16, self.h + (tx + ty) * 8 - h)

    def fill(self, poly3, c, idx, over=0.0):
        a = poly3[0]
        n = None
        for i in range(1, len(poly3) - 1):
            n = cross(sub(poly3[i], a), sub(poly3[i + 1], a))
            if any(abs(v) > 1e-9 for v in n):
                break
        if n is None:
            return
        k = n[0] / 16 + n[1] / 16 + n[2]
        if abs(k) < 1e-9:
            return  # face de lado para a câmera: vira uma linha, não pinta
        cst = n[0] * a[0] + n[1] * a[1] + n[2] * a[2]
        poly = [self.proj(*p) for p in poly3]
        xs = [p[0] for p in poly]
        ys = [p[1] for p in poly]
        for py in range(max(0, int(min(ys)) - 1), min(self.R, int(max(ys)) + 2)):
            for px in range(max(0, int(min(xs)) - 1), min(self.W, int(max(xs)) + 2)):
                if not inside(poly, px + 0.5, py + 0.5):
                    continue
                u = (px + 0.5 - self.d * 16) / 16  # x - y
                v = (py + 0.5 - self.h) / 8  # x + y - h/8
                h = (cst - n[0] * (u + v) / 2 - n[1] * (v - u) / 2) / k
                self.put(px, py, h, c, idx, over)

    def put(self, px, py, h, c, idx, over=0.0):
        cur, o = self.depth[py][px], self.owner[py][px]
        if o == idx:
            if h < cur:
                return
        elif h > cur + TIE or (over and h >= cur - over):
            if o >= 0:
                self.covers.add((idx, o))
        elif h < cur - TIE:
            self.covers.add((o, idx))
            return
        # empate (mesmo plano): fica a peça feita depois
        self.color[py][px] = c
        self.owner[py][px] = idx
        self.depth[py][px] = max(h, cur) if o == idx else h

    def box(self, x0, x1, y0, y1, h0, h1, top, left, right, inset=0.0, outline=True, over=0.0):
        """Caixa (ou tronco, com `inset` no topo). left = face +y, right = face +x.

        `over` é para tecidos (coberta, manta, almofada): a peça cobre o que
        está até `over` px atrás dela, como se caísse por cima da borda.
        """
        i = self.n
        self.n += 1
        if not outline:
            self.no_outline.add(i)
        (x0, y0, _), (x1, y1, _) = self.tr((x0, y0, 0)), self.tr((x1, y1, 0))
        x0, x1 = min(x0, x1), max(x0, x1)
        y0, y1 = min(y0, y1), max(y0, y1)
        a, b, c_, e = x0 + inset, x1 - inset, y0 + inset, y1 - inset
        # fundos (escondidos atrás da própria caixa): não cobrem nada por `over`
        self.fill([(x0, y0, h0), (x0, y1, h0), (a, e, h1), (a, c_, h1)], left, i)
        self.fill([(x0, y0, h0), (x1, y0, h0), (b, c_, h1), (a, c_, h1)], right, i)
        self.fill([(x1, y0, h0), (x1, y1, h0), (b, e, h1), (b, c_, h1)], right, i, over)
        self.fill([(x0, y1, h0), (x1, y1, h0), (b, e, h1), (a, e, h1)], left, i, over)
        self.fill([(a, c_, h1), (b, c_, h1), (b, e, h1), (a, e, h1)], top, i, over)
        return i

    def disc_y(self, cx, y, ch, rx, rh, c, n=40, outline=True):
        """Disco no plano y (de frente para a face +y): centro (cx, ch), raio
        rx em tiles e rh em px. É uma peça como a caixa, com contorno."""
        i = self.n
        self.n += 1
        if not outline:
            self.no_outline.add(i)
        poly = [self.tr((cx + rx * math.cos(2 * math.pi * k / n), y,
                         ch + rh * math.sin(2 * math.pi * k / n))) for k in range(n)]
        self.fill(poly, c, i)
        return i

    def ring_y(self, cx, y, ch, rx, rh, inner, c, n=40):
        """Anel no plano y: como o disco, com um furo de `inner` (0 a 1) do raio."""
        i = self.n
        self.n += 1
        for k in range(n):
            t0, t1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            quad = [(cx + f * rx * math.cos(t), y, ch + f * rh * math.sin(t))
                    for f, t in ((1, t0), (1, t1), (inner, t1), (inner, t0))]
            self.fill([self.tr(p) for p in quad], c, i)
        return i

    def poly_y(self, pts, y, c, outline=True):
        """Polígono no plano y (de frente para a face +y), com pontos (x, h):
        uma folha, uma placa. É uma peça como a caixa, com contorno."""
        i = self.n
        self.n += 1
        if not outline:
            self.no_outline.add(i)
        self.fill([self.tr((x, y, h)) for x, h in pts], c, i)
        return i

    def poly_x(self, pts, x, c, outline=True):
        """Polígono no plano x (de frente para a face +x), com pontos (y, h)."""
        i = self.n
        self.n += 1
        if not outline:
            self.no_outline.add(i)
        self.fill([self.tr((x, y, h)) for y, h in pts], c, i)
        return i

    def stamp(self, p3, grid, ax, ay, outline=False):
        """Desenho 2D (`grid`: linhas de índices da paleta, 0 é vazio) numa
        placa em pé de frente para a câmera: o pixel (ax, ay) do desenho cai
        no ponto 3D `p3`. Para o que é difícil de montar com caixas (folhagem).
        Com `outline=False` o desenho já traz o próprio contorno."""
        i = self.n
        self.n += 1
        if not outline:
            self.no_outline.add(i)
        px0, py0 = self.proj(*self.tr(p3))
        px0, py0 = int(px0), int(py0)
        for row, line in enumerate(grid):
            for col, c in enumerate(line):
                x, y = px0 + col - ax, py0 + row - ay
                if c and 0 <= x < self.W and 0 <= y < self.R:
                    self.put(x, y, p3[2] + (ay - row), c, i)
        return i

    def in_front(self, o, n):
        a, b = (o, n) in self.covers, (n, o) in self.covers
        if a != b:
            return a
        return o > n  # sem sobreposição (ou dos dois jeitos): a feita depois

    def outline(self):
        out = [row[:] for row in self.color]
        for py in range(self.R):
            for px in range(self.W):
                o = self.owner[py][px]
                if o < 0 or o in self.no_outline:
                    continue
                for nx, ny in ((px + 1, py), (px - 1, py), (px, py + 1), (px, py - 1)):
                    n = self.owner[ny][nx] if 0 <= nx < self.W and 0 <= ny < self.R else -1
                    if n != o and (n < 0 or self.in_front(o, n)):
                        out[py][px] = OUTLINE
                        self.outlined[py][px] = True
                        break
        self.color = out

    def seen(self, p3, x, y):
        return 0 <= x < self.W and 0 <= y < self.R and p3[2] >= self.depth[y][x] - SEEN

    def dot(self, p3, c, only=None):
        p = self.tr(p3)
        x, y = self.proj(*p)
        x, y = int(x), int(y)
        if self.seen(p, x, y):
            self.pixel(x, y, c, only)

    def pixel(self, x, y, c, only=None):
        if not (0 <= x < self.W and 0 <= y < self.R):
            return
        if only is not None and self.owner[y][x] not in (only if isinstance(only, (list, tuple, set)) else [only]):
            return
        if self.outlined[y][x]:
            return
        self.color[y][x] = c

    def spot(self, p3, rx, ry, c, only=None):
        """Mancha (elipse em px da tela) em volta de um ponto 3D visível."""
        p = self.tr(p3)
        cx, cy = self.proj(*p)
        if not self.seen(p, int(cx), int(cy)):
            return
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                    self.pixel(x, y, c, only)

    def line(self, a3, b3, c, only=None):
        a, b = self.tr(a3), self.tr(b3)
        (x0, y0), (x1, y1) = self.proj(*a), self.proj(*b)
        n = int(max(abs(x1 - x0), abs(y1 - y0))) * 2 + 1
        seen = set()
        for k in range(n + 1):
            t = k / n
            x = int(x0 + (x1 - x0) * t)
            y = int(y0 + (y1 - y0) * t)
            p = tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
            if (x, y) not in seen and self.seen(p, x, y):
                seen.add((x, y))
                self.pixel(x, y, c, only)

    def rect_y(self, x0, x1, y, h0, h1, c, only=None):
        """Retângulo pintado no plano y (frente ou costas), de x0 a x1 e h0 a h1."""
        h = h0
        while h <= h1:
            self.line((x0, y, h), (x1, y, h), c, only)
            h += 0.5

    def rect_x(self, x, y0, y1, h0, h1, c, only=None):
        """Retângulo pintado no plano x (lado), de y0 a y1 e h0 a h1."""
        h = h0
        while h <= h1:
            self.line((x, y0, h), (x, y1, h), c, only)
            h += 0.5

    def rect_top(self, x0, x1, y0, y1, h, c, only=None):
        """Retângulo pintado no plano de cima (altura h), de x0 a x1 e y0 a y1."""
        y = y0
        while y <= y1 + 1e-9:
            self.line((x0, y, h), (x1, y, h), c, only)
            y += 0.02

    def drape(self, idx, x0, x1, y0, y1, h0, bump, top, left, right):
        """Relevo no topo da peça `idx` (a coberta por cima de quem está deitado):
        no retângulo x0..x1, y0..y1 do modelo, a superfície sobe a h0 + bump(x, y).
        É a mesma peça, sem contorno por dentro: só a inclinação muda o tom,
        como nas faces da caixa (virada para +x, `right`; para +y, `left`)."""
        lift = max(bump(x0 + (x1 - x0) * i / 20, y0 + (y1 - y0) * j / 40)
                   for i in range(21) for j in range(41)) + 1
        for py in range(self.R):
            for px in range(self.W):
                u = (px + 0.5 - self.d * 16) / 16  # x - y
                v = (py + 0.5 - self.h) / 8  # x + y - h/8
                hit = None
                h = h0 + lift
                while h >= h0 - 1e-9:  # de cima (mais perto da câmera) para baixo
                    s = v + h / 8
                    x, y, _ = self.tr(((u + s) / 2, (s - u) / 2, h))
                    if x0 <= x <= x1 and y0 <= y <= y1 and h <= h0 + bump(x, y):
                        hit = (x, y, h0 + bump(x, y))
                        break
                    h -= 0.05
                if hit is None:
                    continue
                x, y, hh = hit
                e = 0.02
                # inclinação em px de altura por px de chão (1 tile ~ 17 px)
                gx = (bump(x + e, y) - bump(x - e, y)) / (2 * e) / 17
                gy = (bump(x, y + e) - bump(x, y - e)) / (2 * e) / 17
                if self.back:  # de costas, +x e +y do modelo viram -x e -y
                    gx, gy = -gx, -gy
                nx, ny = -gx, -gy  # a normal (-gx, -gy, 1), sem a altura
                c = top if max(nx, ny) < 0.5 else right if nx > ny else left
                self.put(px, py, hh, c, idx)

    def lie_cover(self):
        """Cama com alguém deitado: o que fica na frente da cabeça (vai por cima
        dela). De frente, a coberta, do pescoço para o pé; de costas, a
        cabeceira (antes do travesseiro) acima do travesseiro."""
        x0, y0, top, neck, pillow = self.lie
        rows = []
        for py in range(self.R):
            row = []
            for px in range(self.W):
                c, h = self.color[py][px], self.depth[py][px]
                keep = False
                if c:
                    u = (px + 0.5 - self.d * 16) / 16
                    s = (py + 0.5 - self.h) / 8 + h / 8
                    x, y, _ = self.tr(((u + s) / 2, (s - u) / 2, h))
                    keep = y < pillow - TIE and h > top - 1 if self.back else y > neck + TIE
                row.append(SYM[c - 1] if keep else '.')
            rows.append(''.join(row))
        return rows

    def lie_head(self):
        """Onde vai o meio da cabeça de quem deita (em px do desenho): no
        travesseiro, colada no pescoço."""
        x0, _, top, neck, _ = self.lie
        x, y = self.proj(*self.tr((x0, neck - HEAD_GAP, top + HEAD_LIFT)))
        return {'x': round(x, 2), 'y': round(y, 2)}

    def rows(self):
        return [''.join('.' if c == 0 else SYM[c - 1] for c in row) for row in self.color]

    def cover_rows(self):
        """Assento: só o que fica na frente do avatar sentado, acima do assento.
        De frente, o braço de perto (x depois do lugar dele); de costas, o
        encosto (y antes do lugar dele) e o braço de perto (x antes). O jogo
        desenha o móvel, o avatar e isto por cima dele. Cada pixel volta ao
        ponto 3D da superfície que aparece nele (a altura é `depth`) e daí ao
        modelo. None se não sobra nada (a cadeira sem braço, de frente)."""
        x0, y0 = self.sitter

        def in_front(x, y):
            if self.back:
                return x < x0 - TIE or y < y0 - TIE
            return x > self.w - x0 + TIE

        rows = []
        for py in range(self.R):
            row = []
            for px in range(self.W):
                c, h = self.color[py][px], self.depth[py][px]
                keep = False
                if c and h > self.seat:
                    u = (px + 0.5 - self.d * 16) / 16  # x - y
                    s = (py + 0.5 - self.h) / 8 + h / 8  # x + y
                    x, y, _ = self.tr(((u + s) / 2, (s - u) / 2, h))
                    keep = in_front(x, y)
                row.append(SYM[c - 1] if keep else '.')
            rows.append(''.join(row))
        return rows if any(c != '.' for row in rows for c in row) else None

    def file(self, back=None):
        """JSON do editor; `back` é a vista de costas do mesmo modelo (opcional)."""
        data = {'format': 'inquilinos-movel', 'version': 1, 'name': self.name,
                'footprint': {'width': self.w, 'depth': self.d}, 'height': self.h,
                'palette': 'provisoria', 'rows': self.rows()}
        if self.surface is not None:
            data['surface'] = int(round(self.surface))
        if self.seat is not None:
            data['seat'] = int(self.seat)
        cover = self.sitter is not None and self.cover_rows()
        if cover:
            data['frontCover'] = cover
        if back is not None:
            data['backRows'] = back.rows()
            cover = back.sitter is not None and back.cover_rows()
            if cover:
                data['backCover'] = cover
        return data

    def save(self, path, back=None):
        open(path, 'w').write(json.dumps(self.file(back), indent=2, ensure_ascii=False) + '\n')


def build(model, out_dir, with_back=True):
    """Gera frente e costas de um modelo (função `model(back)`) e grava <nome>.json.

    Móvel simétrico (`with_back=False`) sai só de frente: no jogo, gira em 2 posições.
    """
    front = model(False)
    front.outline()
    back = None
    if with_back:
        back = model(True)
        back.outline()
    front.save(os.path.join(out_dir, f'{front.name}.json'), back)
    print(f'{front.name}.json')


def rgb(c):
    h = PAL[c - 1]
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
