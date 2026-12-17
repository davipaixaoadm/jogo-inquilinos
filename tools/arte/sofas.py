"""
Sofás de 1 a 5 estrelas (itens sofa-f1-1 a sofa-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/sofas.py

Sofá de 2 lugares: 2 tiles de largura (x) e 1 de fundo (y). O encosto fica
atrás (y baixo) e o assento virado para a frente (face +y); de costas, o
encosto fica virado para a câmera. O avatar senta em cada um dos 2 lugares:
`a.seat` é a altura do assento em px (o topo da almofada, arredondado para cima)
e `a.sitter` é onde começa o lugar dele (x0, y0): o que fica fora dele, do lado
da câmera, tampa o avatar sentado (`frontCover`: o braço de perto; `backCover`:
o encosto e o braço de perto).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

Y0, Y1 = 0.10, 0.90  # fundo e frente do sofá
REST = 0.30  # frente do encosto
X0, X1 = 0.06, 1.94


def feet(a, h, c, s=0.08):
    """Quatro pés nos cantos."""
    for x in (X0 + 0.04, X1 - 0.04 - s):
        for y in (Y0 + 0.04, Y1 - 0.04 - s):
            a.box(x, x + s, y, y + s, 0, h, *c)


def frame(a, c, base, seat, arm, back, arm_w=0.14, arm_inset=0.0):
    """Estrutura: encosto atrás, base do assento e dois braços. Devolve o encosto."""
    rest = a.box(X0, X1, Y0, REST, base, back, *c)
    a.box(X0 + arm_w, X1 - arm_w, REST, Y1 - 0.02, base, seat, *c)
    for x0, x1 in ((X0, X0 + arm_w), (X1 - arm_w, X1)):
        a.box(x0, x1, Y0, Y1, base, arm, *c, inset=arm_inset)
    return rest


def seats(a, c, h0, h1, arm_w=0.14, y1=Y1, inset=0.02):
    """Duas almofadas de assento, lado a lado."""
    mid = 1.0
    return [a.box(x0, x1, REST, y1, h0, h1, *c, inset=inset)
            for x0, x1 in ((X0 + arm_w, mid), (mid, X1 - arm_w))]


def backs(a, c, h0, h1, arm_w=0.14, depth=0.16, inset=0.04):
    """Duas almofadas de encosto soltas, apoiadas no encosto."""
    return [a.box(x0, x1, REST - 0.02, REST + depth, h0, h1, *c, inset=inset)
            for x0, x1 in ((X0 + arm_w, 1.0), (1.0, X1 - arm_w))]


def estrela1(back=False):
    """Sofá velho de courino marrom: descascando, com espuma aparecendo e um
    assento afundado."""
    a = Art('sofa-f1-1', 2, 1, 14, back=back)
    a.seat = 8
    a.sitter = (X0 + 0.14, REST)  # entre os braços, na frente do encosto
    feet(a, 1, (2, 2, 2))
    c = (9, 8, 7)
    rest = frame(a, c, 1, 5.5, 10, 14)
    left, right = seats(a, c, 5.5, 8)[0], seats(a, c, 5.5, 6.8)[1]  # o da direita afundou
    a.spot((0.50, 0.62, 8), 2.2, 1.0, 11, left)  # courino descascado
    a.spot((0.13, 0.55, 10), 1.4, 0.8, 11)
    a.spot((1.86, 0.70, 10), 1.6, 0.8, 11)
    a.spot((1.40, 0.60, 6.8), 1.8, 0.9, 23, right)  # espuma no rasgo
    a.line((1.25, 0.58, 6.8), (1.55, 0.62, 6.8), 1, right)
    a.spot((0.70, REST, 12), 2.0, 1.2, 11, rest)
    a.spot((1.30, Y0, 8), 2.4, 1.6, 23, rest)  # rasgo atrás, com espuma
    a.line((1.10, Y0, 9), (1.50, Y0, 7), 1, rest)
    return a


def estrela2(back=False):
    """Sofá de 2 lugares em tecido verde: braços retos, encosto fixo, pés de
    plástico e uma almofada vermelha."""
    a = Art('sofa-f1-2', 2, 1, 15, back=back)
    a.seat = 9
    a.sitter = (X0 + 0.14, REST)
    feet(a, 2, (2, 2, 2), s=0.06)
    c = (18, 17, 16)
    rest = frame(a, c, 2, 6, 10.5, 14.5)
    seats(a, c, 6, 8.5)
    a.box(0.24, 0.52, 0.32, 0.46, 8.5, 12.5, 14, 13, 12, inset=0.04, over=1.5)  # almofada
    a.line((X0, Y0, 6), (X1, Y0, 6), 16, rest)  # costura (costas)
    return a


def estrela3(back=False):
    """Sofá de 2 lugares em tecido azul: almofadas de encosto soltas, braços
    arredondados e pés de madeira."""
    a = Art('sofa-f1-3', 2, 1, 16, back=back)
    a.seat = 9
    a.sitter = (X0 + 0.14, REST + 0.16)  # na frente das almofadas do encosto
    feet(a, 2.5, (10, 9, 8))
    c = (21, 20, 19)
    rest = frame(a, c, 2.5, 6.5, 11, 14, arm_inset=0.02)
    seats(a, c, 6.5, 9)
    backs(a, c, 9, 15.5)
    a.box(1.50, 1.78, 0.42, 0.56, 9, 12.5, 23, 22, 22, inset=0.04, over=1.5)  # almofada
    a.line((X0, Y0, 7), (X1, Y0, 7), 19, rest)  # costura (costas)
    return a


def estrela4(back=False):
    """Sofá retrátil e reclinável em suede cinza: assento fundo que corre para a
    frente, encosto alto com pillow top e braços largos."""
    a = Art('sofa-f1-4', 2, 1, 17, back=back)
    a.seat = 10
    a.sitter = (X0 + 0.20, REST + 0.20)
    a.box(X0 + 0.04, X1 - 0.04, Y0 + 0.04, Y1 - 0.04, 0, 1.5, 2, 2, 2)  # base
    c = (5, 4, 3)
    rest = frame(a, c, 1.5, 6.5, 10.5, 14.5, arm_w=0.20, arm_inset=0.02)
    for cushion in seats(a, c, 6.5, 9.2, arm_w=0.20, y1=0.97, inset=0.03):
        a.line((0.30, 0.74, 9.2), (1.70, 0.74, 9.2), 4, cushion)  # parte retrátil
    for cushion in backs(a, c, 9.2, 17, arm_w=0.20, depth=0.20):
        a.line((0.30, 0.48, 13), (1.70, 0.48, 13), 4, cushion)  # pillow top
    a.box(0.30, 0.58, 0.50, 0.64, 9.2, 12.8, 20, 19, 19, inset=0.04, over=1.5)  # almofada
    a.line((X0, Y0, 8), (X1, Y0, 8), 3, rest)  # costura (costas)
    return a


def estrela5(back=False):
    """Sofá de couro caramelo com base de madeira maciça escura, capitonê no
    encosto e uma manta vinho no braço."""
    a = Art('sofa-f1-5', 2, 1, 16, back=back)
    a.seat = 10
    a.sitter = (X0 + 0.14, REST)
    feet(a, 2, (8, 7, 7), s=0.10)
    a.box(X0, X1, Y0, Y1, 2, 3.5, 8, 7, 7)  # base de madeira
    c = (11, 10, 9)
    rest = frame(a, c, 3.5, 7, 11, 15.5)
    for x0, x1 in ((X0, X0 + 0.14), (X1 - 0.14, X1)):
        a.box(x0, x1, Y0, Y1, 11, 12, 8, 7, 7)  # braços com tampo de madeira
    for cushion in seats(a, c, 7, 9.5):
        a.line((0.25, 0.80, 9.5), (1.75, 0.80, 9.5), 10, cushion)  # vivo
    for h in (11, 13.5):  # capitonê
        for i in range(7):
            x = 0.32 + i * 0.227 + (0.11 if h == 13.5 else 0)
            if x < 1.74:
                a.dot((x, REST, h), 9, rest)
    a.box(1.76, 1.98, 0.38, 0.72, 8, 12.6, 13, 12, 12, inset=0.02, over=2)  # manta
    a.line((1.97, 0.40, 9), (1.97, 0.70, 9), 14)
    for h in (6, 10.5):  # costuras (costas)
        a.line((X0, Y0, h), (X1, Y0, h), 9, rest)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
