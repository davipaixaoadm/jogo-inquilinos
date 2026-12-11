"""
Banheiro de 1 a 5 estrelas, fabricante 1: vaso sanitário (vaso-f1-*),
chuveiro (chuveiro-f1-*) e pia do banheiro (lavatorio-f1-*).
Rode da raiz do repositório: python3 tools/arte/banheiro.py

Tudo ocupa 1 tile e fica encostado no fundo (y baixo). A frente é a face +y:
o vaso com a caixa atrás, o chuveiro com a parede de azulejo atrás, a pia
com o gabinete ou a coluna. As costas mostram a caixa, a parede ou os canos.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

LOUCA = (6, 5, 4)  # louça branca
CROMO = (5, 4, 3)  # metal cromado


# Vaso sanitário ----------------------------------------------------------------

def bowl(a, c=LOUCA, y0=0.36, y1=0.88, h=7):
    """Vaso: uma peça só, estreita no pé e mais larga em cima (a bacia)."""
    return a.box(0.36, 0.64, y0 + 0.08, y1 - 0.06, 0, h, *c, inset=-0.08)


def lid(a, c, y0=0.38, y1=0.87, h=7, t=0.7, over=0.0):
    """Tampa fechada em cima da bacia."""
    return a.box(0.29, 0.71, y0, y1, h, h + t, *c, inset=0.02, over=over)


def tank(a, c=LOUCA, h0=4, h1=13):
    """Caixa acoplada atrás da bacia."""
    return a.box(0.26, 0.74, 0.14, 0.38, h0, h1, *c, inset=0.01)


def vaso1(back=False):
    """Vaso sem tampa, encardido, com caixa de descarga de plástico alta na
    parede, cano descendo e cordinha."""
    a = Art('vaso-f1-1', 1, 1, 28, back=back)
    b = bowl(a)
    a.spot((0.50, 0.64, 7), 2.6, 1.4, 2, b)  # buraco sem tampa
    a.spot((0.50, 0.64, 7), 1.4, 0.7, 19, b)  # água
    a.spot((0.34, 0.86, 5), 1.2, 1.0, 11, b)  # encardido
    a.box(0.47, 0.53, 0.20, 0.30, 4, 7, 6, 5, 4)  # saída para o cano
    a.box(0.47, 0.53, 0.08, 0.20, 6, 23, 6, 5, 4)  # cano até a caixa
    box = a.box(0.22, 0.78, 0.02, 0.24, 21, 27, 5, 4, 3)  # caixa de descarga
    a.spot((0.40, 0.24, 24), 1.4, 1.0, 11, box)
    a.line((0.72, 0.24, 21), (0.74, 0.28, 13), 2)  # cordinha
    a.dot((0.74, 0.28, 13), 1)
    return a


def vaso2(back=False):
    """Vaso branco simples com caixa acoplada e assento de plástico."""
    a = Art('vaso-f1-2', 1, 1, 14, back=back)
    bowl(a)
    lid(a, (6, 5, 4))
    t = tank(a)
    a.dot((0.50, 0.26, 13), 4, t)  # botão
    a.line((0.50, 0.14, 8), (0.50, 0.14, 2), 6, t)  # engate (costas)
    return a


def vaso3(back=False):
    """Vaso com caixa acoplada de duplo acionamento, capa felpuda azul na
    tampa e tapetinho combinando."""
    a = Art('vaso-f1-3', 1, 1, 14, back=back)
    rug = a.box(0.18, 0.82, 0.62, 0.98, 0, 0.5, 21, 20, 20, outline=False)
    for x in (0.22, 0.38, 0.54, 0.70):  # franja
        a.dot((x, 0.98, 0.5), 21, rug)
    bowl(a)
    lid(a, (21, 20, 19), t=1.0, over=1.5)
    t = tank(a)
    a.dot((0.44, 0.26, 13), 4, t)  # dois botões
    a.dot((0.56, 0.26, 13), 4, t)
    a.line((0.50, 0.14, 8), (0.50, 0.14, 2), 6, t)
    return a


def vaso4(back=False):
    """Vaso compacto de linhas retas, tampa soft close e ducha higiênica
    cromada ao lado."""
    a = Art('vaso-f1-4', 1, 1, 15, back=back)
    a.box(0.36, 0.64, 0.42, 0.80, 0, 7.2, *LOUCA, inset=-0.07)
    lid(a, (6, 6, 5), y0=0.36, y1=0.86, h=7.2, t=0.6)
    t = a.box(0.28, 0.72, 0.14, 0.34, 4.5, 12.5, *LOUCA)
    a.rect_top(0.44, 0.56, 0.20, 0.28, 12.5, 5, t)  # botão largo
    a.box(0.82, 0.88, 0.16, 0.22, 8, 10, *CROMO)  # registro da ducha
    a.box(0.83, 0.87, 0.22, 0.30, 9, 13.5, *CROMO)  # ducha no suporte
    a.line((0.85, 0.20, 8), (0.86, 0.34, 3), 4)  # mangueira
    a.line((0.86, 0.34, 3), (0.85, 0.28, 9), 4)
    a.line((0.50, 0.14, 8), (0.50, 0.14, 2), 6, t)
    return a


def vaso5(back=False):
    """Vaso suspenso com caixa embutida numa parede de pedra, placa de
    acionamento cromada e tampa soft close."""
    a = Art('vaso-f1-5', 1, 1, 18, back=back)
    wall = a.box(0.08, 0.92, 0.02, 0.16, 0, 17, 4, 3, 2)
    for h in (5.5, 11.5):  # juntas da pedra
        a.line((0.08, 0.16, h), (0.92, 0.16, h), 2, wall)
        a.line((0.08, 0.02, h), (0.92, 0.02, h), 2, wall)
    a.rect_y(0.40, 0.60, 0.16, 12.5, 15, 5, wall)  # placa de acionamento
    a.line((0.50, 0.16, 12.5), (0.50, 0.16, 15), 4, wall)
    a.box(0.32, 0.68, 0.16, 0.80, 3.5, 7.2, *LOUCA, inset=0.03)  # bacia suspensa
    lid(a, (6, 6, 5), y0=0.18, y1=0.79, h=7.2, t=0.6)
    return a


# Chuveiro ----------------------------------------------------------------------

def tile_wall(a, c=LOUCA, joint=4, h1=30, every=4):
    """Parede de azulejo atrás (y de 0 a 0.08), com as juntas na frente.
    A parede é fina: nas costas, as juntas vazariam pelo reboco."""
    w = a.box(0.02, 0.98, 0.00, 0.08, 0, h1, *c)
    if a.back:
        return w
    h = every
    while h < h1:
        a.line((0.02, 0.08, h), (0.98, 0.08, h), joint, w)
        h += every
    for x in (0.26, 0.50, 0.74):
        a.line((x, 0.08, 0.5), (x, 0.08, h1 - 0.5), joint, w)
    return w


def floor(a, c, h=0.6):
    """Piso do box, com o ralo."""
    f = a.box(0.02, 0.98, 0.08, 0.98, 0, h, *c)
    a.spot((0.50, 0.62, h), 1.4, 0.7, 2, f)
    return f


def electric_head(a, h=25, y=0.08):
    """Chuveiro elétrico de plástico branco, saindo da parede."""
    a.box(0.46, 0.54, y, y + 0.24, h + 0.8, h + 1.8, 6, 5, 4)  # braço
    head = a.box(0.34, 0.66, y + 0.16, y + 0.46, h - 3, h + 1.6, 6, 5, 4, inset=0.05)
    a.dot((0.40, y + 0.46, h - 1), 13, head)  # luz de ligado
    return head


def glass(a, h1=28, handle=None):
    """Box de vidro: a lateral (+x) inteira e a metade direita da frente (+y).
    O vidro é transparente: só aparecem o perfil de alumínio e os reflexos.
    Vai no fim do modelo, depois das peças que ficam atrás dele."""
    X, Y, D = 0.97, 0.95, 0.50
    for h in (0.6, h1):
        a.line((D, Y, h), (X, Y, h), 5)
        a.line((X, Y, h), (X, 0.08, h), 5)
    for x, y in ((D, Y), (X, Y), (X, 0.08)):
        a.line((x, y, 0.6), (x, y, h1), 5)
    a.line((0.66, Y, 6), (0.66, Y, h1 - 6), 21)  # reflexos
    a.line((0.74, Y, 10), (0.74, Y, h1 - 10), 6)
    a.line((X, 0.40, 6), (X, 0.40, h1 - 6), 21)
    a.line((X, 0.50, 10), (X, 0.50, h1 - 10), 6)
    if handle is not None:
        a.line((D + 0.03, Y, handle[0]), (D + 0.03, Y, handle[1]), 4)


def chuveiro1(back=False):
    """Chuveiro elétrico velho num cano aparente, com a fiação exposta,
    azulejo encardido e piso de cimento."""
    a = Art('chuveiro-f1-1', 1, 1, 30, back=back)
    w = tile_wall(a, c=(6, 5, 4))
    a.spot((0.30, 0.08, 6), 2.0, 1.4, 11, w)  # encardido
    a.spot((0.76, 0.08, 14), 1.6, 1.2, 9, w)  # ferrugem
    floor(a, (4, 3, 3))
    a.box(0.47, 0.53, 0.08, 0.12, 14, 26, 4, 3, 3)  # cano aparente
    head = electric_head(a)
    a.line((0.50, 0.30, 26.4), (0.46, 0.08, 29.5), 13, head)  # fios
    a.line((0.50, 0.30, 26.4), (0.54, 0.08, 29.5), 1, head)
    a.line((0.46, 0.08, 29.5), (0.46, 0.00, 29.5), 13)
    a.line((0.54, 0.08, 29.5), (0.54, 0.00, 29.5), 1)
    return a


def chuveiro2(back=False):
    """Chuveiro elétrico simples, azulejo branco e cortina de plástico
    estampada numa barra de alumínio."""
    a = Art('chuveiro-f1-2', 1, 1, 30, back=back)
    tile_wall(a)
    floor(a, (5, 4, 4))
    electric_head(a)
    a.box(0.02, 0.98, 0.92, 0.94, 28, 28.6, 5, 4, 3)  # barra
    curtain = a.box(0.04, 0.46, 0.91, 0.95, 1.5, 28, 23, 23, 22)
    for x in (0.14, 0.26, 0.38):  # pregas
        a.line((x, 0.95, 27), (x, 0.95, 2), 22, curtain)
    for x, h in ((0.10, 22), (0.30, 16), (0.20, 9), (0.40, 24), (0.36, 5)):
        a.dot((x, 0.95, h), 20, curtain)  # estampa
    return a


def chuveiro3(back=False):
    """Box de vidro com porta de correr aberta, chuveiro elétrico de 4
    temperaturas e piso antiderrapante."""
    a = Art('chuveiro-f1-3', 1, 1, 30, back=back)
    tile_wall(a)
    f = floor(a, (6, 5, 4))
    for x, y in ((0.20, 0.30), (0.40, 0.80), (0.75, 0.40), (0.30, 0.50), (0.80, 0.85)):
        a.dot((x, y, 0.6), 5, f)  # antiderrapante
    head = electric_head(a)
    a.dot((0.44, 0.40, 22.6), 20, head)  # seletor
    glass(a, handle=(12, 16))
    return a


def chuveiro4(back=False):
    """Box de vidro, chuveiro a gás com ducha redonda cromada, misturador e
    nicho com shampoo."""
    a = Art('chuveiro-f1-4', 1, 1, 30, back=back)
    w = tile_wall(a, c=(5, 4, 3), joint=3, every=6)
    floor(a, (6, 5, 4))
    a.box(0.47, 0.53, 0.08, 0.36, 26.4, 27.2, *CROMO)  # braço
    a.box(0.36, 0.64, 0.26, 0.50, 25.4, 26.4, *CROMO)  # ducha redonda
    a.box(0.46, 0.54, 0.08, 0.12, 13, 15, *CROMO)  # misturador
    a.rect_y(0.66, 0.90, 0.08, 15, 19.5, 2, w)  # nicho
    a.dot((0.72, 0.08, 16), 13, w)  # shampoo
    a.dot((0.80, 0.08, 16), 17, w)
    a.dot((0.72, 0.08, 17), 13, w)
    glass(a, handle=(9, 19))
    return a


def chuveiro5(back=False):
    """Box de vidro alto, ducha de teto quadrada tipo chuva, ducha de mão,
    parede de pedra escura e piso de madeira."""
    a = Art('chuveiro-f1-5', 1, 1, 31, back=back)
    w = a.box(0.02, 0.98, 0.00, 0.08, 0, 31, 3, 3, 2)  # parede de pedra
    for h in (8, 16, 24) if not a.back else ():
        a.line((0.02, 0.08, h), (0.98, 0.08, h), 2, w)
    floor(a, (10, 9, 8))
    for x in (0.25, 0.50, 0.75):  # ripas do deck
        a.line((x, 0.10, 0.6), (x, 0.96, 0.6), 9)
    a.box(0.47, 0.53, 0.08, 0.50, 29.4, 30, *CROMO)  # braço do teto
    a.box(0.47, 0.53, 0.44, 0.50, 28, 29.4, *CROMO)
    a.box(0.28, 0.72, 0.26, 0.70, 27.4, 28, 5, 4, 3)  # ducha quadrada
    a.line((0.80, 0.08, 10), (0.80, 0.08, 20), 5, w)  # barra da ducha de mão
    a.box(0.78, 0.82, 0.08, 0.12, 17, 19, *CROMO)
    a.box(0.46, 0.54, 0.08, 0.12, 12, 14, *CROMO)  # misturador
    glass(a, h1=30)
    return a


# Pia do banheiro ---------------------------------------------------------------

def sink_top(a, owner, h, x0=0.30, x1=0.70, y0=0.24, y1=0.54, inside=4, rim=None):
    """Cuba vista de cima, com o ralo."""
    if rim is not None:
        a.rect_top(x0 - 0.04, x1 + 0.04, y0 - 0.04, y1 + 0.04, h, rim, owner)
    a.rect_top(x0, x1, y0, y1, h, inside, owner)
    a.rect_top(x0, x1, y0, y0 + 0.04, h, 5, owner)
    a.dot(((x0 + x1) / 2, (y0 + y1) / 2 + 0.03, h), 2, owner)


def tap(a, c=CROMO, h0=13, h1=15.5, y=0.12, reach=0.14):
    """Torneira atrás da cuba."""
    a.box(0.46, 0.54, y - 0.03, y + 0.05, h0, h1, *c)
    a.box(0.47, 0.53, y, y + reach, h1 - 0.9, h1, *c)


def drain_pipe(a, x=0.50, y=0.36, h=10):
    """Sifão aparente: desce da cuba e volta para a parede."""
    for dx, c in ((0, 6), (0.03, 5)):
        a.line((x + dx, y, h), (x + dx, y, 4), c)
    a.line((x, y, 4), (x, 0.06, 4), 6)
    a.line((x, y, 3.6), (x, 0.06, 3.6), 5)


def lavatorio1(back=False):
    """Lavatório pequeno de louça sem coluna, preso na parede, com sifão
    aparente, torneira de plástico e uma lasca na borda."""
    a = Art('lavatorio-f1-1', 1, 1, 16, back=back)
    a.box(0.36, 0.64, 0.02, 0.08, 6, 13, 4, 3, 3)  # suporte na parede
    drain_pipe(a)
    b = a.box(0.22, 0.78, 0.08, 0.62, 10, 13, *LOUCA, inset=0.03)
    sink_top(a, b, 13, 0.32, 0.68, 0.22, 0.50)
    a.dot((0.72, 0.60, 13), 3, b)  # lasca
    a.spot((0.40, 0.62, 11.5), 1.2, 0.8, 4, b)  # encardido
    tap(a, c=(6, 5, 4), h1=15)
    return a


def lavatorio2(back=False):
    """Lavatório de louça com coluna e torneira de metal simples."""
    a = Art('lavatorio-f1-2', 1, 1, 16, back=back)
    a.box(0.40, 0.60, 0.16, 0.40, 0, 10.5, *LOUCA, inset=0.02)  # coluna
    b = a.box(0.20, 0.80, 0.08, 0.64, 10.5, 13, *LOUCA)
    sink_top(a, b, 13)
    tap(a)
    a.line((0.50, 0.16, 10), (0.50, 0.06, 4), 6)  # engate (costas)
    return a


def lavatorio3(back=False):
    """Gabinete de banheiro de MDF branco com 2 portas, cuba de louça
    embutida e torneira cromada."""
    a = Art('lavatorio-f1-3', 1, 1, 16, back=back)
    a.box(0.12, 0.88, 0.10, 0.68, 0, 1.2, 2, 2, 2)  # rodapé
    cab = a.box(0.10, 0.90, 0.08, 0.70, 1.2, 12, *LOUCA)
    a.line((0.50, 0.70, 1.8), (0.50, 0.70, 11.5), 3, cab)
    for x in (0.44, 0.56):
        a.line((x, 0.70, 8.5), (x, 0.70, 10.5), 2, cab)
    top = a.box(0.08, 0.92, 0.06, 0.72, 12, 13.2, 6, 6, 5)
    sink_top(a, top, 13.2, 0.28, 0.72, 0.24, 0.56)
    tap(a, h0=13.2)
    a.rect_y(0.20, 0.80, 0.08, 2, 11, 10, cab)  # fundo de eucatex (costas)
    return a


def lavatorio4(back=False):
    """Bancada de granito preto com cuba de apoio redonda, torneira alta e
    gabinete suspenso cinza."""
    a = Art('lavatorio-f1-4', 1, 1, 19, back=back)
    cab = a.box(0.08, 0.92, 0.06, 0.70, 5, 10, 5, 4, 3)  # gabinete suspenso
    a.line((0.10, 0.70, 9.6), (0.90, 0.70, 9.6), 2, cab)  # puxador perfil
    top = a.box(0.06, 0.94, 0.04, 0.72, 10, 11, 2, 3, 2)
    a.dot((0.20, 0.60, 11), 3, top)
    a.dot((0.80, 0.24, 11), 3, top)
    v = a.box(0.30, 0.70, 0.22, 0.62, 11, 13.8, *LOUCA, inset=0.04)  # cuba de apoio
    a.spot((0.50, 0.44, 13.8), 2.4, 1.2, 4, v)
    a.dot((0.50, 0.46, 13.8), 2, v)
    a.box(0.44, 0.56, 0.06, 0.16, 11, 18.5, *CROMO)  # torneira alta
    a.box(0.45, 0.55, 0.10, 0.34, 17.3, 18.5, *CROMO)
    a.line((0.50, 0.06, 10), (0.50, 0.06, 1), 6, cab)  # cano (costas)
    return a


def lavatorio5(back=False):
    """Bancada de madeira maciça escura com cuba de mármore esculpida,
    torneira alta escovada, toalha dobrada e um vasinho."""
    a = Art('lavatorio-f1-5', 1, 1, 19, back=back)
    a.box(0.08, 0.92, 0.08, 0.68, 0, 1.5, 7, 7, 7)  # rodapé
    cab = a.box(0.06, 0.94, 0.06, 0.70, 1.5, 11, 9, 8, 7)
    a.line((0.08, 0.70, 7.5), (0.92, 0.70, 7.5), 7, cab)  # gaveta
    a.line((0.50, 0.70, 2), (0.50, 0.70, 7.5), 7, cab)
    a.line((0.44, 0.70, 9.2), (0.56, 0.70, 9.2), 11, cab)  # puxadores de couro
    for x in (0.30, 0.70):
        a.line((x - 0.05, 0.70, 4.8), (x + 0.05, 0.70, 4.8), 11, cab)
    top = a.box(0.04, 0.96, 0.04, 0.72, 11, 13, 6, 6, 5)  # mármore
    a.line((0.10, 0.66, 13), (0.30, 0.50, 13), 5, top)  # veio
    sink_top(a, top, 13, 0.30, 0.66, 0.22, 0.52, inside=5)
    a.box(0.44, 0.56, 0.06, 0.16, 13, 18.5, *CROMO)  # torneira alta
    a.box(0.45, 0.55, 0.10, 0.32, 17.3, 18.5, *CROMO)
    a.box(0.72, 0.92, 0.40, 0.66, 13, 14.6, 21, 20, 19)  # toalha dobrada
    a.line((0.72, 0.66, 13.8), (0.92, 0.66, 13.8), 21)
    a.box(0.10, 0.20, 0.14, 0.24, 13, 14.5, 3, 2, 2)  # vasinho
    a.spot((0.15, 0.19, 16), 1.4, 1.2, 17)
    return a


if __name__ == '__main__':
    for model in (vaso1, vaso2, vaso3, vaso4, vaso5,
                  chuveiro1, chuveiro2, chuveiro3, chuveiro4, chuveiro5,
                  lavatorio1, lavatorio2, lavatorio3, lavatorio4, lavatorio5):
        build(model, OUT)
