"""
Avatar em pixel art (decidido com o avatar): no mesmo pixel dos móveis, uns 28 px
de altura (a imagem tem folga em cima para o cabelo volumoso e o chapéu), em 4 direções (frente e costas desenhadas, viradas para a direita; o
jogo espelha para a esquerda). Dois corpos: homem e mulher. Poses: parado, os
4 quadros do andar e sentado (o quadril vai no assento: `hips`).

O desenho não tem cor: cada pixel diz a região do corpo (cabeça, tronco, braço,
perna, pé). A roupa diz quais regiões cobre, e o jogo pinta cada região com a
cor da roupa que cobre ela, ou com a pele. Assim toda roupa serve nos dois
corpos e em todas as poses. Maiúscula é o tom médio, minúscula o escuro (o lado
da sombra); o tom claro sai sozinho na beirada esquerda da camisa (luz pela
esquerda). O contorno de fora também sai sozinho, depois de tudo pintado.

Regiões: F cabeça (pele), N pescoço, T tronco, U braço, A antebraço, H mão,
P quadril, L coxa, S canela, K pé. O contorno de dentro (entre o braço e o
tronco, entre as pernas) é O, e o olho é E.

O cabelo é uma camada por cima da cabeça (e, no cabelo comprido, outra atrás
do corpo), presa no canto do desenho da cabeça. O chapéu é outra camada, presa
no mesmo canto, por cima do cabelo, na cor de roupa escolhida; os óculos e o
brinco também. O colar é uma camada por corpo, embaixo do cabelo, e o relógio
cobre o pulso marcado no corpo (W).

Cada peça diz as regiões que cobre. A saia (`skirt`) também fecha o vão entre
as pernas, abre 1 px de cada lado nas duas últimas linhas e tem a barra no tom
escuro.

Deitado, o avatar é só a cabeça no travesseiro, de barriga para cima, olhando
para o teto (`lying`): um desenho por cabelo e vista, feito por um modelo 3D
simples da cabeça (ver `LYING`). O corpo fica na coberta da cama (camas.py).

Gera apps/client/src/avatar/avatar.json. Prévia (precisa de Pillow):
python3 tools/arte/avatar.py --previa saida.png
"""
import json
import math
import os
import sys

W, H = 15, 34
OUTLINE = '#1a1c2c'
EYE = '#1a1c2c'
# Pés: o ponto do desenho que fica no meio do tile (embaixo dos pés). Sentado,
# o ponto que fica no assento é o quadril (`hips`).
FEET = {'x': 7.5, 'y': 33}

HEAD = {
    'frente': """
.....FFFFF.....
....FFFFFFF....
...FFFFFFFFF...
...FFFFFFFFF...
...FFFFFFFFF...
...fFFFEFFEF...
...FFFFFFFFFF..
....FFFFFFFf...
.....fFFFFf....
""",
    'costas': """
.....FFFFF.....
....FFFFFFF....
...FFFFFFFFF...
...FFFFFFFFF...
...FFFFFFFFF...
...FFFFFFFFf...
...FFFFFFFFf...
....FFFFFFf....
.....FFFFf.....
""",
}

# Tronco e braços (do pescoço ao quadril), por corpo, vista e pose. A mão passa
# do quadril e chega ao alto da coxa (no começo parava na cintura; até o meio
# da coxa ficou comprido demais): as linhas depois do quadril são só as mãos,
# desenhadas por cima do topo das pernas. A mão do braço de longe termina 1 px
# acima da do braço de perto, como o pé de longe (terminando na mesma linha,
# ele parecia mais comprido). Andando, os dois braços balançam ao contrário das
# pernas, com a mão 1 px mais alta: o que vai para trás do corpo some atrás do
# tronco, e o que vai para o lado de fora aparece mais (de frente, o de longe
# vai à frente pela direita; de costas, vai para trás pela esquerda).
# Linhas do tronco (do pescoço ao quadril); as que passam disso são as mãos.
TORSO_H = 9
TORSO = {
    ('homem', 'frente', 'parado'): """
......nNNn.....
....UUTTTTu....
...UUOTTTTtu...
...UUOTTTTtu...
...AAOTTTTtu...
...AAOTTTTta...
...AAOTTTTta...
...AAOPPPPph...
...HHPPPPPph...
....h..........
""",
    ('homem', 'frente', 'passo1'): """
......nNNn.....
....UUTTTTu....
...UUOTTTTtu...
...UUOTTTTtu...
....AAOTTTt....
....AAOTTTt....
....AAOTTTt....
....HHOPPPp....
.....hPPPPp....
""",
    ('homem', 'frente', 'passo2'): """
......nNNn.....
....UUTTTTu....
...UUOTTTTtu...
...UUOTTTTtu...
..AAOTTTTTtu...
..AAOTTTTTtaa..
..AAOTTTTTthh..
..HHOPPPPPph...
...h.PPPPPp....
""",
    ('homem', 'costas', 'parado'): """
.....nNNn......
....uTTTTUU....
...utTTTTOUU...
...utTTTTOUU...
...utTTTTOAA...
...atTTTTOAA...
...atTTTTOAA...
...hpPPPPOAA...
...hpPPPPPHH...
..........h....
""",
    ('homem', 'costas', 'passo1'): """
.....nNNn......
....uTTTTUU....
...utTTTTOUU...
...utTTTTOUU...
....tTTTOAA....
....tTTTOAA....
....tTTTOAA....
....pPPPOHH....
....pPPPPh.....
""",
    ('homem', 'costas', 'passo2'): """
.....nNNn......
....uTTTTUU....
...utTTTTOUU...
...utTTTTOUU...
...utTTTTTOAA..
..aatTTTTTOAA..
..hhtTTTTTOAA..
...hpPPPPPOHH..
....pPPPPP.h...
""",
    ('mulher', 'frente', 'parado'): """
......nNn......
.....UTTTu.....
....UUOTTtu....
....UUOTTtu....
....AAOTtta....
....AAOTta.....
....AAOTTta....
...AAOPPPPph...
...HHPPPPPph...
....h..........
""",
    ('mulher', 'frente', 'passo1'): """
......nNn......
.....UTTTu.....
....UUOTTtu....
....UUOTTtu....
.....AAOTtt....
.....AAOtt.....
.....AAOTtt....
.....HHOPPp....
....PPhPPPp....
""",
    ('mulher', 'frente', 'passo2'): """
......nNn......
.....UTTTu.....
....UUOTTtu....
....UUOTTtu....
...AAOTTttaa...
...AAOTTttaa...
...AAOTTTthh...
..HHOPPPPPph...
...hPPPPPPp....
""",
    ('mulher', 'costas', 'parado'): """
......nNn......
....uTTTTU.....
...utTTTTOUU...
...utTTTTOUU...
...attTTTOAA...
....atTTTOAA...
...atTTTTOAA...
...hpPPPPOAA...
...hpPPPPPHH...
..........h....
""",
    ('mulher', 'costas', 'passo1'): """
......nNn......
....uTTTTU.....
...utTTTTOUU...
...utTTTTOUU...
....ttTTOAA....
.....tTTOAA....
....tTTTOAA....
...pPPPPOHH....
...pPPPPPh.....
""",
    ('mulher', 'costas', 'passo2'): """
......nNn......
....uTTTTU.....
...utTTTTOUU...
...utTTTTOUU...
..aattTTTTOAA..
..aattTTTTOAA..
..hhtTTTTTOAA..
...hpPPPPPOHH..
...pPPPPPPPh...
""",
}

# Pernas (da coxa ao pé), por vista e pose. O andar humano em 4 quadros:
# contato (uma perna à frente com o calcanhar no chão, a outra atrás só com a
# ponta), passagem (a de trás passa com o pé levantado, a outra sustenta),
# contato com as pernas trocadas e outra passagem. A perna gira no quadril: a
# coxa já sai inclinada na linha logo abaixo da cintura (no contato, a perna é
# quase uma reta inclinada; na passagem, a coxa vai à frente e a canela volta).
# O passo é curto (o pé sai uns 2 px de baixo do quadril) e, onde a perna muda
# de coluna, a linha tem 3 px, para a perna inclinada não afinar (ficava
# parecendo perna de pau). No contato, as pernas abertas têm 1 linha a menos (o
# corpo desce 1 px). A maiúscula é a perna de perto da câmera. De frente (indo
# para baixo e para a direita), a de perto é a da esquerda: quando ela vai à
# frente, cruza na frente da outra (X); quando fica atrás, as pernas abrem (V),
# com o pé de trás mais alto (mais longe). De costas, a de perto é a da
# direita, e é o contrário. Os pés ficam em isométrico, os dois apontando para
# onde o avatar olha (no começo cada um apontava para um lado, como pé de
# bailarina): de frente, a linha de baixo do pé anda 1 px para a direita (a
# ponta desce para a direita); de costas, o pé é reto, sem calcanhar para trás
# (parecia dedos atrás), e só passa 1 px da canela para a direita. O pé da
# perna de longe fica 1 linha mais alto.
LEGS = {
    ('frente', 'parado'): """
.....LLOll.....
.....LLOll.....
.....LLOll.....
.....SSOss.....
.....SSOss.....
.....SSOss.....
.....SSOkkk....
.....KKK.kkk...
......KKK......
""",
    # A de perto atrás (ponta no chão), a de longe à frente.
    ('frente', 'passo1'): """
.....LLOll.....
....LLL.lll....
....LL...ll....
....SS...ss....
...SSS...sss...
...SS.....ss...
...KKK....kkk..
...........kkk.
""",
    # A de longe sustenta; a de perto passa, com o pé levantado.
    ('frente', 'meio1'): """
.....LLOll.....
......LLll.....
......LLll.....
.....SSOss.....
.....SSOss.....
.....KKKss.....
......KKKs.....
........kkk....
.........kkk...
""",
    # A de perto à frente, cruzando na frente da de longe, que fica atrás.
    ('frente', 'passo2'): """
.....LLOll.....
......LLl......
......LLl......
......SS.......
......sSS......
.....ssSS......
.....kkKKK.....
........KKK....
""",
    # A de perto sustenta; a de longe passa, com o pé levantado.
    ('frente', 'meio2'): """
.....LLOll.....
.....LLO.ll....
.....LLO.ll....
.....SSOss.....
.....SSOss.....
.....SSOkkk....
.....SSO.kkk...
.....KKK.......
......KKK......
""",
    ('costas', 'parado'): """
.....llOLL.....
.....llOLL.....
.....llOLL.....
.....ssOSS.....
.....ssOSS.....
.....ssOSS.....
.....kkkSS.....
.....kkkKKK....
........KKK....
""",
    # A de perto à frente (mais longe, o pé mais alto), a de longe atrás.
    ('costas', 'passo1'): """
.....llOLL.....
....lll.LLL....
....ll...LL....
....ss...SS....
...sss...SSS...
...ss.....KKK..
...ss.....KKK..
...kkk.........
""",
    # A de perto sustenta; a de longe passa, com o pé levantado.
    ('costas', 'meio1'): """
.....llOLL.....
......llLL.....
......llLL.....
.....ssOSS.....
.....ssOSS.....
.....kkkSS.....
.....kkkSS.....
........KKK....
........KKK....
""",
    # A de longe à frente, cruzando atrás da de perto, que fica atrás.
    ('costas', 'passo2'): """
.....llOLL.....
......lLL......
......lLL......
.......SS......
......SSs......
......SS.kkk...
.....SS..kkk...
.....KKK.......
""",
    # A de longe sustenta; a de perto passa, com o pé levantado.
    ('costas', 'meio2'): """
.....llOLL.....
.....llO.LL....
.....llO.LL....
.....ssOSS.....
.....ssOSS.....
.....ssOKKK....
.....ssOKKK....
.....kkk.......
.....kkk.......
""",
}

# Sentado (na cadeira e no sofá): o tronco é o de parado e as pernas dobram no
# joelho. De frente, as coxas vêm para a frente (para baixo e para a direita, a
# de longe acima e à direita) e as canelas descem retas até o pé, que fica mais
# baixo que o tile (está à frente dele). De costas, as coxas vão para longe,
# escondidas atrás do quadril, que fica em cima do assento, e as canelas
# descem do outro lado dele, mais altas (mais longe). O jogo desenha as canelas
# (s, S, k, K) à parte, antes do assento (só a ponta aparece, embaixo dele), o
# resto depois, cada parte com o contorno dela, e o encosto por cima.
LEGS[('frente', 'sentado')] = """
.....LLLLOlll..
.....LLLLLLOl..
.......LLLLOs..
.........SSOs..
.........SSOs..
.........SSOs..
.........SSOkk.
.........KKKOk.
..........KKK..
"""
LEGS[('costas', 'sentado')] = """
....lllOLL.....
.....llOLL..SS.
.........ss.SS.
.........ss.SS.
.........ss.SS.
.........kk.KK.
............KK.
"""

VIEWS = ('frente', 'costas')
POSES = ('parado', 'passo1', 'meio1', 'passo2', 'meio2', 'sentado')
BODIES = ('homem', 'mulher')
# Canto de cima do desenho da cabeça, em px do avatar.
HEAD_AT = {'x': 0, 'y': 6}


def grid(text):
    rows = text.strip('\n').split('\n')
    assert all(len(r) == W for r in rows), [len(r) for r in rows]
    return rows


# Cabelo: R tom médio, r escuro. "front" vai por cima do corpo, "behind" (o
# comprido que cai nas costas) por baixo. A camada começa 4 px acima da cabeça
# (o black e o coque sobem); `top` diz em que linha da cabeça o desenho começa.
HAIR_AT = {'x': 0, 'y': -4}


def hair(text, top=-1):
    return '\n'.join(['.' * W] * (top - HAIR_AT['y']) + grid(text))


HAIR = {
    'careca': {'name': 'Careca', 'frente': {}, 'costas': {}},
    'raspado': {
        'name': 'Raspado',
        'frente': {'front': hair("""
.....RRRRR.....
....RRRRRRR....
...rRRRRRRRR...
...rRRRRRRR....
...rrR.........
...r...........
""", top=0)},
        'costas': {'front': hair("""
.....RRRRR.....
....RRRRRRR....
...RRRRRRRRr...
...RRRRRRRRr...
...RRRRRRRRr...
...RRRRRRRrr...
...rRRRRRRrr...
....rrrrrrr....
""", top=0)},
    },
    'curto': {
        'name': 'Curto',
        'frente': {'front': hair("""
....RRRRRR.....
...RRRRRRRR....
..RRRRRRRRRR...
..rRRRRRRRRRR..
..rRRRRRRRRrR..
..rRR..........
..rr...........
""")},
        'costas': {'front': hair("""
....RRRRRR.....
...RRRRRRRR....
..RRRRRRRRRR...
..RRRRRRRRRrr..
..RRRRRRRRRrr..
..RRRRRRRRrr...
..RRRRRRRRrr...
...RRRRRRrr....
....rrrrrr.....
""")},
    },
    'coque': {
        'name': 'Coque',
        'frente': {'front': hair("""
.....RRRr......
....RRRRRr.....
.....rrrr......
...RRRRRRRR....
..RRRRRRRRRR...
..rRRRRRRRRRR..
..rRRRRRRRRrR..
..rRR..........
..rr...........
""", top=-3)},
        'costas': {'front': hair("""
.....RRRr......
....RRRRRr.....
.....rrrr......
...RRRRRRRR....
..RRRRRRRRRR...
..RRRRRRRRRrr..
..RRRRRRRRRrr..
..RRRRRRRRrr...
..RRRRRRRRrr...
...RRRRRRrr....
....rrrrrr.....
""", top=-3)},
    },
    'rabo': {
        'name': 'Rabo de cavalo',
        'frente': {'front': hair("""
....RRRRRR.....
...RRRRRRRR....
..RRRRRRRRRR...
.rRRRRRRRRRRR..
.rrRRRRRRRRrR..
.rrRR..........
.rr............
.rr............
.rr............
..r............
""")},
        'costas': {'front': hair("""
....RRRRRR.....
...RRRRRRRR....
..RRRRRRRRRR...
..RRRRRRRRRrr..
..RRRRRRRRRrr..
..RRRRRRRRRrr..
..RRRRRRRRRr...
...RRRRRRRrr...
....rRRRRr.....
.....RRr.......
.....RRr.......
.....RRr.......
.....rr........
""")},
    },
    'longo': {
        'name': 'Longo',
        'frente': {
            'behind': hair("""
...............
...............
...............
...............
...............
...........rr..
...........rr..
...........rr..
..........rrr..
..........rrr..
..........rrr..
..........rrr..
...........rr..
"""),
            'front': hair("""
....RRRRRR.....
...RRRRRRRR....
..RRRRRRRRRR...
..rRRRRRRRRRR..
..rRRRRRRRRrR..
..rRR.......R..
..rRR..........
..rRR..........
..rRR..........
...RR..........
...rR..........
...r...........
"""),
        },
        'costas': {'front': hair("""
....RRRRRR.....
...RRRRRRRR....
..RRRRRRRRRR...
..RRRRRRRRRrr..
..RRRRRRRRRrr..
..RRRRRRRRRrr..
..RRRRRRRRRrr..
..RRRRRRRRRrr..
..RRRRRRRRRr...
...RRRRRRRrr...
...RRRRRRRrr...
...RRRRRRrr....
....rRRRrr.....
.....rrrr......
""")},
    },
    'black': {
        'name': 'Black',
        'frente': {'front': hair("""
.....RRRRR.....
...RRRRRRRRR...
..RRRRRRRRRRR..
.RRRRRRRRRRRRR.
.RRRRRRRRRRRRR.
.rRRRRRRRRRRRR.
.rRRRRRRRRRRRR.
.rRRR......RRr.
.rrRR.......r..
..rr...........
""", top=-3)},
        'costas': {'front': hair("""
.....RRRRR.....
...RRRRRRRRR...
..RRRRRRRRRRR..
.RRRRRRRRRRRRR.
.RRRRRRRRRRRRR.
.RRRRRRRRRRRRr.
.RRRRRRRRRRRrr.
.RRRRRRRRRRRrr.
.rRRRRRRRRRrr..
..rRRRRRRRrr...
...rrrrrrrr....
""", top=-3)},
    },
}

# Roupas: o nome, a parte do corpo (camada) e as regiões que cobrem.
GARMENTS = {
    'camiseta': {'name': 'Camiseta', 'slot': 'top', 'regions': 'TU'},
    'regata': {'name': 'Regata', 'slot': 'top', 'regions': 'T'},
    'manga-longa': {'name': 'Manga longa', 'slot': 'top', 'regions': 'TUA'},
    'calca': {'name': 'Calça', 'slot': 'bottom', 'regions': 'PLS'},
    'bermuda': {'name': 'Bermuda', 'slot': 'bottom', 'regions': 'PL'},
    'saia': {'name': 'Saia', 'slot': 'bottom', 'regions': 'PL', 'skirt': True},
    'tenis': {'name': 'Tênis', 'slot': 'shoes', 'regions': 'K'},
    'bota': {'name': 'Bota', 'slot': 'shoes', 'regions': 'SK'},
    'descalco': {'name': 'Descalço', 'slot': 'shoes', 'regions': ''},
}

# Acessórios em camada (chapéu, óculos e brinco): um desenho por vista, preso no
# mesmo canto do cabelo e pintado por cima dele, na cor escolhida. C tom médio,
# c escuro, X claro (luz pela esquerda) e O contorno de dentro (e a lente
# escura). Com chapéu, o cabelo some acima da linha `hairFrom` da camada (o
# coque e o black não furam o chapéu) e aparece dali para baixo, saindo por
# baixo da aba. O colar é uma camada por corpo (`bodies`), pintada antes do
# cabelo da frente (o cabelo longo cobre ele de costas). O relógio não tem
# camada: cobre o ponto W do corpo (ver `spots`).
def layer(slot, name, frente, costas, **extra):
    return {'name': name, 'slot': slot, 'regions': '', **extra,
            'views': {'frente': frente, 'costas': costas}}


def necklace(name, homem, mulher):
    """Um colar: de frente, o desenho de cada corpo; de costas, a linha na nuca."""
    return {'name': name, 'slot': 'necklace', 'regions': '', 'bodies': {
        'homem': {'frente': hair(homem, top=9), 'costas': hair("""
.....cCCc......
""", top=9)},
        'mulher': {'frente': hair(mulher, top=9), 'costas': hair("""
......cCc......
""", top=9)},
    }}


ACCESSORIES = {
    'sem-chapeu': {'name': 'Nenhum', 'slot': 'hat', 'regions': ''},
    'bone': layer('hat', 'Boné', hair("""
.....CCCC......
....XCCCCCc....
...XCCCCCCCc...
..XCCCCCCCCCc..
..ccccccccCCCC.
..........cccc.
""", top=-2), hair("""
.....CCCC......
....XCCCCCc....
...XCCCCCCCc...
..XCCCCCCCCCcc.
..cccOOOccccc..
""", top=-2), hairFrom=6),
    'gorro': layer('hat', 'Gorro', hair("""
.....CCCCC.....
....XCCCCCCc...
...XCCCCCCCCc..
..XCCCCCCCCCc..
..XCCCCCCCCCc..
..cCcCcCcCcCc..
..cCcCcCcCcCc..
""", top=-3), hair("""
.....CCCCC.....
....XCCCCCCc...
...XCCCCCCCCc..
..XCCCCCCCCCc..
..XCCCCCCCCCc..
..cCcCcCcCcCc..
..cCcCcCcCcCc..
""", top=-3), hairFrom=7),
    'chapeu': layer('hat', 'Chapéu', hair("""
.....CCCCC.....
....XCCCCCc....
....XCCCCCc....
....ccccccc....
.XCCCCCCCCCCCc.
..ccccccccccc..
""", top=-3), hair("""
.....CCCCC.....
....XCCCCCc....
....XCCCCCc....
....ccccccc....
.XCCCCCCCCCCCc.
..ccccccccccc..
""", top=-3), hairFrom=7),
    'sem-oculos': {'name': 'Nenhum', 'slot': 'glasses', 'regions': ''},
    # Os óculos: um aro em volta de cada olho (o olho aparece), a haste indo para
    # a orelha; os escuros têm a lente de 2 linhas e o aro em cima. De costas,
    # só a ponta da haste do lado.
    'oculos': layer('glasses', 'Óculos', hair("""
.......C..C....
....ccC.CC.C...
.......c..c....
""", top=4), hair("""
...........cC..
""", top=5)),
    'oculos-escuros': layer('glasses', 'Escuros', hair("""
......CC..CC...
....ccOOCCOO...
......OO..OO...
""", top=4), hair("""
...........cC..
""", top=5)),
    # O brinco fica no lóbulo da orelha, do lado da cabeça (não na bochecha): de
    # frente, atrás do rosto; de costas, na beirada da direita.
    'sem-brinco': {'name': 'Nenhum', 'slot': 'earrings', 'regions': ''},
    'brinco': layer('earrings', 'Brinco', hair("""
....X..........
""", top=6), hair("""
...........X...
""", top=6)),
    'brinco-gota': layer('earrings', 'Gota', hair("""
....X..........
....c..........
""", top=6), hair("""
...........X...
...........c...
""", top=6)),
    'argola': layer('earrings', 'Argola', hair("""
....C..........
...c.c.........
...c.c.........
....c..........
""", top=6), hair("""
...........C...
..........c.c..
..........c.c..
...........c...
""", top=6)),
    # O colar é uma camada por corpo (o pescoço e o peito mudam de largura),
    # embaixo do cabelo: a corrente sai dos lados do pescoço e desce em V; o
    # pingente pendura no meio, com brilho. De costas, uma linha na nuca.
    'sem-colar': {'name': 'Nenhum', 'slot': 'necklace', 'regions': ''},
    'corrente': necklace('Corrente', """
......C..c.....
......C..c.....
.......Cc......
""", """
......C.c......
......C.c......
.......C.......
"""),
    'colar-pingente': necklace('Pingente', """
......C..c.....
......C..c.....
.......Cc......
.......X.......
.......c.......
""", """
......C.c......
......C.c......
.......C.......
.......X.......
.......c.......
"""),
    'sem-relogio': {'name': 'Nenhum', 'slot': 'watch', 'regions': ''},
    'relogio': {'name': 'Relógio', 'slot': 'watch', 'regions': 'W'},
}


def ramp(name, light, mid, dark):
    return {'name': name, 'tones': [light, mid, dark]}


# Cores em 3 tons (claro, médio, escuro), na ordem em que aparecem na tela.
RAMPS = {
    'pele': {
        'tom1': ramp('Tom 1', '#fde9d8', '#f7d6bb', '#dcae8e'),
        'tom2': ramp('Tom 2', '#f9dcc0', '#f2c5a0', '#d49a78'),
        'tom3': ramp('Tom 3', '#eab88c', '#d79e6e', '#ad744c'),
        'tom4': ramp('Tom 4', '#c98c60', '#ac7048', '#81502f'),
        'tom5': ramp('Tom 5', '#8e5c3c', '#71462b', '#4f2f1c'),
        'tom6': ramp('Tom 6', '#6a4330', '#533324', '#3a2218'),
    },
    'cabelo': {
        'preto': ramp('Preto', '#4a4e66', '#30334a', '#22243a'),
        'castanho': ramp('Castanho', '#b98552', '#6e4532', '#4a2f23'),
        'loiro': ramp('Loiro', '#f7e3a1', '#e0b95a', '#ab8335'),
        'ruivo': ramp('Ruivo', '#f0a070', '#c8602e', '#8f3f1f'),
        'grisalho': ramp('Grisalho', '#eceef2', '#b9bcc6', '#868a96'),
        'rosa': ramp('Rosa', '#ffc2da', '#e8749f', '#b04c76'),
    },
    'roupa': {
        'branco': ramp('Branco', '#f4f4f4', '#c2c8d6', '#8b93a8'),
        'cinza': ramp('Cinza', '#b8bcc8', '#8a8f9e', '#5d6170'),
        'preto': ramp('Preto', '#62667c', '#3a3d50', '#26283a'),
        'jeans': ramp('Jeans', '#8399c4', '#4d6390', '#33446b'),
        'azul': ramp('Azul', '#7fb0e8', '#3d6fb6', '#24406e'),
        'vermelho': ramp('Vermelho', '#f29e86', '#d95b4f', '#a8323a'),
        'verde': ramp('Verde', '#9ad48a', '#4f9a52', '#2f6a3a'),
        'amarelo': ramp('Amarelo', '#ffe58a', '#f2c13d', '#b88a24'),
        'rosa': ramp('Rosa', '#ffc2d6', '#ec84a8', '#b8557c'),
        'roxo': ramp('Roxo', '#c3a2e8', '#8a5cc4', '#5b3a8a'),
        'bege': ramp('Bege', '#f0dfbf', '#d6bd8f', '#a88e62'),
        'marrom': ramp('Marrom', '#b08462', '#7d5438', '#563623'),
    },
}


def bob(view, pose):
    """Quanto o corpo desce na pose: as pernas abertas têm menos linhas."""
    return 9 - len(grid(LEGS[(view, pose)]))


def pose_rows(body, view, pose):
    rows = ['.' * W] * (HEAD_AT['y'] + bob(view, pose)) + grid(HEAD[view])
    # Na passagem, os braços ficam junto do corpo, como parado.
    torso = grid(TORSO.get((body, view, pose), TORSO[(body, view, 'parado')]))
    legs = grid(LEGS[(view, pose)])
    # As linhas do tronco depois do quadril são só as mãos, que descem até o
    # meio da coxa: vão por cima das primeiras linhas das pernas.
    for i, row in enumerate(torso[TORSO_H:]):
        legs[i] = ''.join(a if a != '.' else b for a, b in zip(row, legs[i]))
    rows += torso[:TORSO_H] + legs
    rows += ['.' * W] * (H - len(rows))
    assert len(rows) == H, (body, view, pose, len(rows))
    return spots(rows, view)


def spots(rows, view):
    """Marca o pulso (W) no corpo: o antebraço do braço de perto, logo acima da
    mão de perto (a do H maiúsculo). O relógio vai nele; sem relógio, W é
    antebraço."""
    rows = [list(r) for r in rows]
    hy = next(y for y, r in enumerate(rows) if 'H' in r)
    hx = [x for x, c in enumerate(rows[hy]) if c == 'H']
    wrist = [x for x in range(min(hx) - 1, max(hx) + 2) if rows[hy - 1][x] in 'Aa']
    assert wrist, rows
    for x in wrist:
        rows[hy - 1][x] = 'W' if rows[hy - 1][x] == 'A' else 'w'
    return [''.join(r) for r in rows]


def hips(view):
    """Sentado: o ponto do quadril que fica no meio do assento (em cima das pernas)."""
    return {'x': FEET['x'], 'y': FEET['y'] - len(grid(LEGS[(view, 'sentado')]))}


def garment(g):
    """A peça no arquivo: as camadas viram listas de linhas."""
    g = dict(g)
    if 'views' in g:
        g['views'] = {v: grid(t) for v, t in g['views'].items()}
    if 'bodies' in g:
        g['bodies'] = {b: {v: grid(t) for v, t in views.items()} for b, views in g['bodies'].items()}
    return g


# Deitado (ver docs/ARQUITETURA.md, "Deitar"): a cabeça de barriga para cima no
# travesseiro sai de um modelo 3D simples, desenhado pixel a pixel no
# isométrico dos móveis. Modelo em px (17 px por tile em x e em y): x de lado, y
# da cabeceira para os pés, h para cima, o meio da cabeça em (0, 0, 0). A cabeça
# é um elipsoide (meia largura, meia altura do topo ao queixo e meia espessura
# da nuca ao rosto), inclinado `tilt` graus com o queixo para o peito (o rosto
# olha para cima e um pouco para os pés) e virado `turn` graus para o lado da
# câmera, para os dois olhos caberem no rosto. O cabelo é outro volume em volta.
LYING = {'ax': 3.9, 'ay': 4.5, 'ah': 3.6, 'tilt': 35, 'turn': 30}
TILE_PX = 17
# O desenho antes de cortar, com o meio da cabeça no ponto `LYING_AT`.
LYING_SIZE = (30, 28)
LYING_AT = (15, 15)


def _lying_local(x, y, h):
    """Do modelo para a cabeça: (de lado, para o queixo, para o rosto)."""
    t, r = math.radians(LYING['tilt']), math.radians(LYING['turn'])
    yl, hl = y * math.cos(t) - h * math.sin(t), y * math.sin(t) + h * math.cos(t)
    return x * math.cos(r) - hl * math.sin(r), yl, x * math.sin(r) + hl * math.cos(r)


def _lying_world(xl, yl, hl):
    """Da cabeça para o modelo (o contrário de `_lying_local`)."""
    t, r = math.radians(LYING['tilt']), math.radians(LYING['turn'])
    x, hl = xl * math.cos(r) + hl * math.sin(r), -xl * math.sin(r) + hl * math.cos(r)
    return x, yl * math.cos(t) + hl * math.sin(t), -yl * math.sin(t) + hl * math.cos(t)


def _axes(scale=1.0):
    return tuple(LYING[k] * scale for k in ('ax', 'ay', 'ah'))


def _ellipsoid(p, center, axes):
    """Menor que 1 dentro do elipsoide (nas coordenadas da cabeça)."""
    return sum(((p[i] - center[i]) / axes[i]) ** 2 for i in range(3))


def _support(d):
    """Até onde a cabeça vai na direção d do modelo, a partir do meio."""
    v = _lying_local(*d)
    return math.sqrt(sum((a * c) ** 2 for a, c in zip(_axes(), v)))


def lying_place():
    """Onde vai o meio da cabeça deitada (`lie_head`, em arte.py): quantos tiles
    antes do pescoço (o queixo entra 1 px na coberta) e quantos px acima do topo
    do travesseiro (a nuca afunda 0,8 px nele)."""
    return (_support((0, 1, 0)) - 1) / TILE_PX, _support((0, 0, -1)) - 0.8


def _scalp(q):
    """O cabelo cobre o topo da cabeça (para a cabeceira) e a nuca, não o rosto."""
    _, yl, hl = q
    u, w = yl / LYING['ay'], hl / LYING['ah']
    return u < -0.32 + 0.6 * max(0.0, -w) or w < -0.5


def _lying_hair(style):
    """Os volumes do cabelo: cada um diz se o ponto (do modelo) é cabelo."""
    ax, ay, ah = _axes()

    def shell(scale, center=(0, -0.3, -0.2)):
        return lambda p, q: _ellipsoid(q, center, _axes(scale)) <= 1 and _scalp(q)

    def blob(center, axes):
        return lambda p, q: _ellipsoid(q, center, axes) <= 1

    def on_pillow(rx, ry, cy):
        """O cabelo comprido espalhado no travesseiro, em volta da nuca."""
        floor = -_support((0, 0, -1))
        return lambda p, q: (floor - 0.2 <= p[2] <= floor + 1.4 and p[1] < 1.0
                             and (p[0] / rx) ** 2 + ((p[1] - cy) / ry) ** 2 <= 1)

    return {
        'careca': [],
        'raspado': [shell(1.07)],
        'curto': [shell(1.2)],
        'coque': [shell(1.18), blob((0, -ay - 1.0, -1.0), (2.1, 1.9, 1.9))],
        'rabo': [shell(1.2), blob((0.9, -ay - 1.8, -ah + 0.6), (1.5, 2.8, 1.1))],
        'longo': [shell(1.2), on_pillow(ax * 1.9, ay * 1.5, -2.2)],
        'black': [lambda p, q: _ellipsoid(q, (0, -1.0, -0.6), (ax * 1.6, ay * 1.45, ah * 1.45)) <= 1
                  and _scalp(q)],
    }[style]


def _gradient(f, p, e=0.05):
    g = []
    for i in range(3):
        a, b = list(p), list(p)
        a[i] += e
        b[i] -= e
        g.append(f(a) - f(b))
    m = math.sqrt(sum(c * c for c in g)) or 1
    return [c / m for c in g]


def _lying_screen(p, back):
    """Do modelo para o pixel do desenho (de costas, o modelo gira 180°)."""
    x, y, h = p
    if back:
        x, y = -x, -y
    return (x - y) * 16 / TILE_PX + LYING_AT[0], (x + y) * 8 / TILE_PX - h + LYING_AT[1]


def _lying_draw(style, back):
    """A cabeça deitada num desenho de `LYING_SIZE`, em letras: F/f pele (médio
    e escuro), R/r cabelo, E o olho fechado (de frente)."""
    hair = _lying_hair(style)
    head = lambda p: _ellipsoid(_lying_local(*p), (0, 0, 0), _axes())
    # A sombra do cabelo vem de uma casca lisa em volta da cabeça.
    shell = lambda p: min(_ellipsoid(_lying_local(*p), (0, -0.3, -0.2), _axes(1.2)), 9)

    def hit(sx, sy, h):
        """O que o raio do pixel acha na altura h: cabelo, pele ou nada."""
        a, b = sx * TILE_PX / 16, (sy + h) * TILE_PX / 8
        x, y = (a + b) / 2, (b - a) / 2
        p = (-x, -y, h) if back else (x, y, h)
        q = _lying_local(*p)
        if any(f(p, q) for f in hair):
            return 'R', p
        if _ellipsoid(q, (0, 0, 0), _axes()) <= 1:
            return 'F', p
        return None

    w, hgt = LYING_SIZE
    rows = [['.'] * w for _ in range(hgt)]
    for py in range(hgt):
        for px in range(w):
            sx, sy = px + 0.5 - LYING_AT[0], py + 0.5 - LYING_AT[1]
            # De cima para baixo, em passos largos; no primeiro acerto, volta em passos finos.
            h = 12.0
            while h > -12 and not hit(sx, sy, h):
                h -= 0.2
            if h <= -12:
                continue
            h += 0.2
            while not hit(sx, sy, h):
                h -= 0.02
            kind, p = hit(sx, sy, h)
            n = _gradient(head if kind == 'F' else shell, p)
            if back:
                n[0], n[1] = -n[0], -n[1]
            # Luz pela esquerda e de cima: o lado direito e o de baixo ficam no tom escuro.
            dark = (n[0] > 0.5 and n[0] > n[1]) or n[2] < -0.3
            rows[py][px] = kind.lower() if dark else kind
    if not back:
        # Os olhos fechados: um traço de 2 px de cada lado, na superfície do rosto.
        for side in (-1, 1):
            xl, yl = side * 1.6, 0.3
            hl = LYING['ah'] * math.sqrt(1 - (xl / LYING['ax']) ** 2 - (yl / LYING['ay']) ** 2)
            sx, sy = _lying_screen(_lying_world(xl, yl, hl), back)
            for x in (math.floor(sx), math.floor(sx) + 1):
                if rows[math.floor(sy)][x] in 'Ff':
                    rows[math.floor(sy)][x] = 'E'
    return [''.join(r) for r in rows]


def lying_heads():
    """As cabeças deitadas de todos os cabelos, nas duas vistas, cortadas no
    mesmo retângulo (com 1 px de folga para o contorno), e o meio da cabeça nele."""
    art = {style: {view: _lying_draw(style, view == 'costas') for view in VIEWS} for style in HAIR}
    drawn = [(x, y) for views in art.values() for rows in views.values()
             for y, row in enumerate(rows) for x, c in enumerate(row) if c != '.']
    x0 = min(x for x, _ in drawn) - 1
    y0 = min(y for _, y in drawn) - 1
    x1 = max(x for x, _ in drawn) + 2
    y1 = max(y for _, y in drawn) + 2
    return {
        'center': {'x': LYING_AT[0] - x0, 'y': LYING_AT[1] - y0},
        'hair': {style: {view: [row[x0:x1] for row in rows[y0:y1]] for view, rows in views.items()}
                 for style, views in art.items()},
    }


def data():
    return {
        'format': 'inquilinos-avatar',
        'version': 1,
        'width': W,
        'height': H,
        'feet': FEET,
        'outline': OUTLINE,
        'eye': EYE,
        'poses': {
            body: {
                view: {
                    pose: {
                        'head': {'x': HEAD_AT['x'], 'y': HEAD_AT['y'] + bob(view, pose)},
                        'rows': pose_rows(body, view, pose),
                    }
                    for pose in POSES
                }
                for view in VIEWS
            }
            for body in BODIES
        },
        'hips': {view: hips(view) for view in VIEWS},
        'hairAt': HAIR_AT,
        'hair': {
            style: {
                'name': art['name'],
                'views': {
                    view: {layer: grid(text) for layer, text in art[view].items()}
                    for view in VIEWS
                },
            }
            for style, art in HAIR.items()
        },
        'garments': {gid: garment(g) for gid, g in {**GARMENTS, **ACCESSORIES}.items()},
        'ramps': RAMPS,
        'lying': lying_heads(),
    }


# Partes do visual, na ordem de pintar: a de depois ganha (a bota por cima da
# calça; o chapéu é a última camada).
SLOTS = ('top', 'bottom', 'shoes', 'necklace', 'watch', 'earrings', 'glasses', 'hat')
SKIN_REGIONS = 'FNH'
# Pontos dos acessórios no corpo: sem o acessório, são a região de baixo.
SPOTS = {'W': 'A'}


# Canelas e sapatos: sentado de costas, o jogo desenha esta parte à parte.
SHINS = 'sSkK'


def compose(d, look, view, pose, part=None):
    """O mesmo que o jogo faz (apps/client/src/avatar/compose.ts), para a prévia.
    Com `part` ('corpo' ou 'canelas'), só aquela parte, com o contorno dela."""
    p = d['poses'][look['body']][view][pose]
    rows = p['rows']
    mat = [[None] * W for _ in range(H)]
    tone = [[1] * W for _ in range(H)]
    owner = [[None] * W for _ in range(H)]
    cover = {}
    for slot in SLOTS:
        for r in d['garments'][look[slot]['id']]['regions']:
            if r not in SKIN_REGIONS:
                cover[r] = slot

    worn = {slot: d['garments'][look[slot]['id']] for slot in SLOTS}
    # Camadas: as do corpo (por corpo e vista) vão embaixo do cabelo da frente;
    # as da cabeça (por vista), por cima.
    body_layers = [(slot, g['bodies'][look['body']][view]) for slot, g in worn.items()
                   if 'bodies' in g]
    layers = [(slot, g['views'][view]) for slot, g in worn.items() if g.get('views', {}).get(view)]
    hair_from = max([worn[slot].get('hairFrom', 0) for slot, _ in layers], default=0)
    ox, oy = p['head']['x'] + d['hairAt']['x'], p['head']['y'] + d['hairAt']['y']

    def hair(layer):
        g = d['hair'][look['hair']]['views'][view].get(layer)
        if not g:
            return
        for y, row in enumerate(g):
            for x, c in enumerate(row):
                X, Y = ox + x, oy + y
                # Com chapéu, o cabelo de cima some (fica dentro dele).
                if c != '.' and 0 <= X < W and 0 <= Y < H and y >= hair_from:
                    mat[Y][X] = ('cabelo', look['hairColor'])
                    tone[Y][X] = 1 if c == 'R' else 2
                    owner[Y][X] = None

    hair('behind')
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c == '.':
                continue
            owner[y][x] = None
            if c in 'OE':
                mat[y][x] = c
                continue
            slot = cover.get(c.upper()) or cover.get(SPOTS.get(c.upper()))
            mat[y][x] = ('roupa', look[slot]['color']) if slot else ('pele', look['skin'])
            tone[y][x] = 1 if c.isupper() else 2
            owner[y][x] = slot
    for slot in SLOTS:
        if not d['garments'][look[slot]['id']].get('skirt'):
            continue
        # Saia: fecha o vão entre as pernas e abre 1 px de cada lado na barra.
        color = ('roupa', look[slot]['color'])
        spans = []
        for y in range(H):
            xs = [x for x in range(W) if owner[y][x] == slot]
            if not xs:
                continue
            spans.append((y, min(xs), max(xs)))
            for x in range(min(xs), max(xs) + 1):
                if mat[y][x] in (None, 'O'):
                    mat[y][x], tone[y][x], owner[y][x] = color, 1, slot
        # Abre nas duas últimas linhas; a barra fica no tom escuro.
        for i, (y, x0, x1) in enumerate(spans[-2:]):
            for x, t in ((x0 - 1, 1), (x1 + 1, 2)):
                if 0 <= x < W and mat[y][x] is None:
                    mat[y][x], tone[y][x], owner[y][x] = color, t, slot
            if i == len(spans[-2:]) - 1:
                for x in range(W):
                    if owner[y][x] == slot:
                        tone[y][x] = 2
    # Luz pela esquerda: o tom claro na beirada esquerda da parte de cima.
    for y in range(H):
        for x in range(W):
            if owner[y][x] == 'top' and tone[y][x] == 1 and (x == 0 or owner[y][x - 1] != 'top'):
                tone[y][x] = 0

    def paint_layers(layers):
        for slot, g in layers:
            for y, row in enumerate(g):
                for x, c in enumerate(row):
                    X, Y = ox + x, oy + y
                    if c != '.' and 0 <= X < W and 0 <= Y < H:
                        mat[Y][X] = 'O' if c == 'O' else ('roupa', look[slot]['color'])
                        tone[Y][X] = 'XCc'.index(c) if c != 'O' else 1
                        owner[Y][X] = None

    paint_layers(body_layers)
    hair('front')
    paint_layers(layers)
    if part:
        for y in range(H):
            for x in range(W):
                if (rows[y][x] in SHINS) != (part == 'canelas'):
                    mat[y][x] = None
    out = [[None] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            m = mat[y][x]
            if m is None:
                near = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                if any(0 <= X < W and 0 <= Y < H and mat[Y][X] not in (None, 'O') for X, Y in near):
                    out[y][x] = d['outline']
            elif m == 'O':
                out[y][x] = d['outline']
            elif m == 'E':
                out[y][x] = d['eye']
            else:
                out[y][x] = d['ramps'][m[0]][m[1]]['tones'][tone[y][x]]
    return out


def look(body, skin, hair, hair_color, top, bottom, shoes, **extras):
    """Um visual; os acessórios (hat=('bone', 'azul'), ...) são opcionais."""
    worn = lambda t: {'id': t[0], 'color': t[1]}
    none = {'hat': 'sem-chapeu', 'glasses': 'sem-oculos', 'earrings': 'sem-brinco',
            'necklace': 'sem-colar', 'watch': 'sem-relogio'}
    return {'body': body, 'skin': skin, 'hair': hair, 'hairColor': hair_color,
            'top': worn(top), 'bottom': worn(bottom), 'shoes': worn(shoes),
            **{slot: worn(extras.get(slot, (gid, 'amarelo'))) for slot, gid in none.items()}}


# Visuais da prévia: todas as peças, cabelos e acessórios aparecem em algum.
LOOKS = [
    look('homem', 'tom3', 'curto', 'castanho', ('camiseta', 'azul'), ('calca', 'jeans'),
         ('tenis', 'branco'), hat=('bone', 'vermelho'), watch=('relogio', 'preto')),
    look('mulher', 'tom4', 'longo', 'preto', ('regata', 'vermelho'), ('saia', 'preto'),
         ('tenis', 'branco'), hat=('chapeu', 'bege'), earrings=('argola', 'amarelo'),
         necklace=('colar-pingente', 'amarelo')),
    look('homem', 'tom5', 'black', 'preto', ('manga-longa', 'verde'), ('bermuda', 'bege'),
         ('bota', 'marrom'), hat=('gorro', 'amarelo'), glasses=('oculos-escuros', 'preto')),
    look('mulher', 'tom2', 'rabo', 'loiro', ('camiseta', 'rosa'), ('calca', 'branco'),
         ('descalco', 'branco'), glasses=('oculos', 'vermelho'), earrings=('brinco-gota', 'amarelo')),
    look('homem', 'tom1', 'raspado', 'ruivo', ('regata', 'cinza'), ('bermuda', 'azul'),
         ('tenis', 'preto'), necklace=('corrente', 'amarelo'), watch=('relogio', 'branco')),
    look('mulher', 'tom6', 'coque', 'grisalho', ('manga-longa', 'roxo'), ('saia', 'amarelo'),
         ('bota', 'preto'), earrings=('brinco', 'amarelo'), necklace=('corrente', 'branco')),
    look('mulher', 'tom3', 'black', 'rosa', ('camiseta', 'azul'), ('calca', 'azul'),
         ('tenis', 'vermelho')),
]


def preview(d, path, scale=6):
    from PIL import Image
    rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
    cells = []
    for look in LOOKS:
        row = []
        for view in VIEWS:
            for pose in POSES:
                row.append(compose(d, look, view, pose))
        cells.append(row)
    pad = 3
    img = Image.new('RGBA', (pad + len(cells[0]) * (W + pad), pad + len(cells) * (H + pad)),
                    (201, 167, 124, 255))
    for j, row in enumerate(cells):
        for i, px in enumerate(row):
            for y in range(H):
                for x in range(W):
                    if px[y][x]:
                        img.putpixel((pad + i * (W + pad) + x, pad + j * (H + pad) + y),
                                     rgb(px[y][x]) + (255,))
    img.resize((img.width * scale, img.height * scale), Image.NEAREST).save(path)


def dumps(value, indent=0, lead=0):
    """JSON no jeito do Prettier (largura 100): lista curta numa linha só.

    `lead` é quantos caracteres vêm antes do valor na linha dele."""
    pad = '  ' * indent
    if value == {} or value == []:
        return json.dumps(value)
    if isinstance(value, dict):
        items = []
        for k, v in value.items():
            key = f'{pad}  {json.dumps(k, ensure_ascii=False)}: '
            items.append(key + dumps(v, indent + 1, len(key)))
        return '{\n' + ',\n'.join(items) + f'\n{pad}}}'
    if isinstance(value, list):
        flat = '[' + ', '.join(json.dumps(v, ensure_ascii=False) for v in value) + ']'
        if all(not isinstance(v, (dict, list)) for v in value) and lead + len(flat) + 1 <= 100:
            return flat
        items = [f'{pad}  {dumps(v, indent + 1, len(pad) + 2)}' for v in value]
        return '[\n' + ',\n'.join(items) + f'\n{pad}]'
    return json.dumps(value, ensure_ascii=False)


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    d = data()
    out = os.path.join(root, 'apps', 'client', 'src', 'avatar', 'avatar.json')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w').write(dumps(d) + '\n')
    print('gravado', out)
    if len(sys.argv) > 2 and sys.argv[1] == '--previa':
        preview(d, sys.argv[2])
        print('prévia', sys.argv[2])
