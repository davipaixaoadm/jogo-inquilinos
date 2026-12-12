# Arquitetura (proposta)

## Visão geral

- **Cliente** (navegador, mobile first): Vite + React + TypeScript para a interface, por cima de um canvas com a cena isométrica. Motor da cena: **PixiJS 8** (decidido na fase 0, ver "Motor da cena").
- **Hospedagem**: Cloudflare Workers servindo o cliente como arquivos estáticos (Workers Builds ligado ao GitHub). Cada branch gera uma URL de preview para testar no celular.
- **Login**: Firebase Auth no plano Spark (e-mail e Google). Sem login por SMS, que só existe no plano pago.
- **Servidor**: Cloudflare Workers + Durable Objects com SQLite.
  - `RoomDO`, um por imóvel: WebSocket com a API de hibernação. Cuida de presença, movimento, chat e móveis da sala.
  - `PlayerDO`, um por jogador: economia (aluguel, compras, inventário, inquilinos).
  - `MarketDO`: mercado de chaves e móveis premium, e crédito de pagamentos. Tudo num lugar só, com transação, para ninguém vender o mesmo item duas vezes.

## Regras do servidor

1. **Sem tick.** Movimento estilo Habbo: o cliente envia `move {x, y}`, a sala valida (tile livre e dentro da sala) e retransmite; cada cliente calcula o caminho e anima sozinho. Chat e mover móvel seguem o mesmo esquema.
2. **Aluguel preguiçoso.** O `PlayerDO` guarda o tempo jogado (entrada e saída de sessão) e calcula o rendimento quando o jogador age (cobrar, comprar), sem relógio rodando.
3. **Economia só no servidor.** O cliente mostra; o servidor decide.
4. **Persistência mínima.** Só eventos de economia e layout dos móveis. Movimento não vai para o banco. Chat no máximo com um log curto para moderação.
5. O Worker valida o token do Firebase (chaves públicas JWKS) antes de abrir o WebSocket.

## Limites do plano grátis (conferidos em dezembro de 2026)

Durable Objects, por dia (reinicia às 00:00 UTC):

- 100.000 requisições. Mensagens WebSocket recebidas contam 1/20 de requisição e as enviadas não contam: cerca de 2 milhões de mensagens recebidas por dia.
- 13.000 GB-s de duração. Cada objeto conta como 128 MB, o que dá umas 29 horas de sala acordada por dia. Com a API de hibernação, sala ociosa não conta.
- 5 milhões de linhas lidas, 100.000 linhas gravadas, 5 GB armazenados no total.
- Se estourar, as operações daquele tipo falham até o reinício. Não há cobrança.

Firebase Auth (Spark, com Identity Platform): 3.000 usuários ativos por dia.

Fontes: https://developers.cloudflare.com/durable-objects/platform/pricing/ e https://firebase.google.com/docs/auth/limits

## Motor da cena

**Decidido: PixiJS 8** (fase 0, dezembro de 2026).

Regras, toque e câmera ficam **fora do motor** (`apps/client/src/game`). O motor só desenha, pela interface `SceneView` em `game/engines/types.ts`. Trocar de motor depois custa só esse arquivo.

Por que não o Phaser 4: no protótipo (sala 4×4, tocar para andar), os dois rodaram a 60 fps, mas o Phaser baixava 414 KB gzip contra ~130 KB do PixiJS, e precisava de ajuste para ficar nítido em tela retina. Como a interface é React, cenas, input e física do Phaser ficariam quase sem uso. Tweens e som entram depois com bibliotecas pequenas à parte.

## Toque e câmera

- Os gestos ficam em `apps/client/src/game/gestures.ts`, fora do motor: toque curto (até 10 px e 600 ms) anda, um dedo arrasta a câmera, dois dedos fazem pinça. No computador, mouse arrasta e a roda dá zoom.
- Toque longo (450 ms parado) num móvel pega ele: daí o dedo arrasta o móvel, não a câmera, e outros dedos são ignorados até soltar. Com um móvel selecionado, encostar nele já arrasta. O toque acerta pelo pixel pintado da arte (com 2 px de folga), não pelo retângulo da imagem. O tapete fica numa camada do motor entre o piso e o destaque, sempre atrás dos objetos e do avatar; tocar nele conta como tocar no piso, e só o toque longo pega ele. Os quadros das paredes de fora ficam noutra camada, entre o piso e o tapete: atrás de tudo que fica no chão, e o toque só pega o quadro se não tiver móvel na frente. Os das paredes de dentro vão na ordem com os objetos, logo depois do último trecho de parede deles. Uma parede de dentro na frente tampa o toque (`hitsWall`, fora do buraco do vão). Arrastando, conta o ponto do quadro na parede (`wallSpot`, o meio da borda de trás do tile): `wallTarget` procura, em todos os tiles e nas duas direções, o lugar onde todos os tiles do quadro têm parede (sem vão) e cujo ponto fica mais perto do dedo. Assim, no canto, o quadro não troca de parede com um arrasto curto.
- Zoom entre 0,75× e 3× do zoom que enquadra a sala inteira.
- O centro da tela nunca sai de cima do piso, então a sala não some.
- Enquanto o jogador não mexe na câmera, ela sempre enquadra a sala inteira. Depois que ele mexe, mudar o tamanho da tela (girar o celular, barra do navegador) mantém o ponto do centro e o zoom.

## Movimento do avatar

- Pathfinding A* em `packages/shared/src/path.ts`, em 8 direções como no Habbo. Além do "posso pisar aqui?", recebe "posso passar deste tile para o vizinho?" (`canStep`, as paredes da planta); a diagonal exige os dois caminhos em L livres, então o avatar não corta a quina de um vão. A diagonal custa √2 na busca, mas cada passo leva o mesmo tempo na animação.
- A diagonal só vale se os dois tiles do lado estiverem livres: o avatar não corta quina.
- O caminho recebe uma função "posso pisar aqui?" e não conhece móveis nem sala. No jogo, ela recusa tiles fora da sala e tiles ocupados por móveis (`blockedTiles`: os tapetes e o que está em cima de um tampo não contam).
- Tocar num tile bloqueado ou sem caminho não faz nada.

## Móveis no jogo

- Catálogo em `packages/shared/src/furniture.ts`, porque o servidor vai precisar dele para validar. Cada item tem nome (genérico), descrição, categoria, estrelas, local, fabricante, preço e tiles ocupados (os campos estão no GDD, seção Móveis). Cada fabricante e nível é um item próprio, com id `<tipo>-f<fabricante>-<estrelas>` (`cama-f1-1` a `cama-f1-5`). A busca (`matchesSearch`) fica lá também. Cada item diz quantas direções tem (`directions`: 4 com desenho de costas, senão 2) e a camada (`layer`: `object`, o normal, `floor`, o tapete, ou `wall`, o quadro). E se tem tampo (`hasTop`) ou é pequeno para ir em cima de um (`fitsOnTop`). Os tiles (`footprint`) e o `fitsOnTop` são do tipo, mas um nível pode ter os seus (as TVs de 1 tile, a torre quente que não sobe num tampo). Lá também ficam as regras: direções 0 a 3 (frente, frente girada, costas, costas girada), as ímpares trocam os eixos, tiles ocupados.
- Economia em `packages/shared/src/economy.ts`, também funções puras: `buyFurniture` (desconta o preço e guarda o móvel), `sellFurniture` (metade do que pagou, da sala ou dos guardados) e `sanitizeWallet`. A carteira é `{ money, paid }`: o dinheiro e quanto o jogador pagou em cada móvel (pelo id do móvel). O preço pago fica na carteira, não no layout, porque é dado de economia. **Provisório:** por enquanto a carteira fica no navegador (`localStorage`, chave `inquilinos:carteira`), só para testar a loja. Na fase 3 o servidor (`PlayerDO`) passa a ser a autoridade, com as mesmas funções, e grava compra e venda como eventos de economia. Carteira sem salvo começa com o dinheiro do começo, e móvel sem preço pago conta o preço da loja.
- Interface da loja e do inventário em `apps/client/src/ui` (`ShopSheet`, `InventorySheet`, `FilterBar`). A lógica dos filtros fica separada, em `filters.ts`, com testes. A foto do item é o desenho de frente convertido em imagem uma vez (`ItemPhoto`).
- Móvel colocado: `{ id, type, x, y, direction }`. `x, y` é o tile de trás (menor x e menor y). É isto que vai para o banco (fase 3).
- Planta (`packages/shared/src/room.ts`, decidido com os cômodos): `Room` tem largura, profundidade, o cômodo de cada tile (`areas`), os vãos (`openings`) e as bordas abertas (`open`). Toda parede é uma borda (`Edge`): a borda de trás de um tile, na direção 0 (do lado y − 1, como a parede de fora da direita) ou 1 (do lado x − 1, como a da esquerda); a câmera vê a parede do lado do tile. `edgeKind` diz se a borda é parede, vão ou nada: as do fundo da casa são parede; entre cômodos diferentes é parede, menos as abertas (nada) e os vãos. `createPlan` monta a planta de um desenho em letras e confere tudo; `KITNET` é a kitnet de 8×7. `wallEdges` lista as paredes (as de fora primeiro) e `behindEdge` dá o tile que a parede tampa.
- Corte das paredes de dentro (`controller.ts`, `focusArea`): o cômodo em foco é o do avatar (posição arredondada), o do quadro selecionado, o tocado na aba da parede da reforma, ou todos (mexendo num móvel, na reforma do piso ou com o botão). Toda parede de dentro cujo tile de trás é do cômodo em foco fica baixa. O controller confere o foco a cada quadro e redesenha quando muda.
- Layout da sala: `{ placed, stored }` (colocados e guardados), em `packages/shared/src/layout.ts`. Mudanças são funções puras que devolvem um layout novo ou `null` se não pode: `putFurniture` (colocar, mover ou girar), `storeFurniture`. Também `canPlace` (só barra móveis da mesma camada: objeto em cima de tapete pode, tapete em cima de tapete não; o da parede só vai onde a borda de trás do tile, na direção dele, é parede, e só barra outro da mesma direção; o do chão não fica em cima de parede nem de vão), `wallTurns` (para onde o Girar leva um quadro: a outra parede do mesmo tile, depois o espelho do outro lado), `blockedTiles`, `findFreeSpot` e `sanitizeLayout` (arruma um layout salvo ou vindo de fora). O servidor vai usar as mesmas regras; o protocolo em si fica para a fase 3.
- Em cima de um tampo: o item guarda `on`, o id do móvel embaixo; `x` e `y` continuam sendo o tile da sala, dentro dos tiles do móvel. `canPlace` confere a regra (o de baixo tem tampo e está no chão, o item é pequeno e não tem nada em cima, um por tile). `withMoved` troca um móvel e leva junto o que está em cima: anda junto e, se girou, gira junto (direções se combinam como bits: 1 troca os eixos, 2 vira de costas). `storeFurniture` e `sellFurniture` guardam o de cima. `sanitizeLayout` lê primeiro os do chão. A altura do tampo é só desenho: fica no JSON da arte (`surface`, em px da arte), e o cliente sobe o desenho do item com ela. No cliente, o item de cima é desenhado logo depois do móvel de baixo (fora da ordem com os outros); ao arrastar, `dropTarget` acha o tampo embaixo do dedo; o destaque dele sobe junto, só com o contorno, por cima dos móveis.
- Por enquanto o layout fica no navegador (`localStorage`, com versão), salvo a cada mudança. Layout de versão antiga é migrado ao carregar (o tipo `cama` virou a cama de 3 estrelas, e `cama-3` virou `cama-f1-3` quando os ids ganharam o fabricante). A primeira vez começa só com a cama de 3 estrelas na sala; o resto se compra na loja. O cliente ainda recusa lugar em cima do avatar (regra só do cliente, porque o servidor não guarda posição do avatar).
- A arte de cada item é um arquivo no formato do editor em `apps/client/src/furniture/<id>.json` e entra no build: `rows` é o desenho de frente e `backRows` (opcional, mesmo tamanho) o de costas. Um teste confere se todo item do catálogo tem arte com os mesmos tiles, e o desenho de costas quando gira nas 4 direções. O editor edita os dois desenhos.
- Arte gerada por código em `tools/arte` (Python, só biblioteca padrão): `arte.py` monta caixas isométricas no padrão do jogo e grava o JSON; um script por categoria (`camas.py`, `geladeiras.py`, `fogoes.py`, `mesas.py` com mesas e cadeiras, `guarda_roupas.py`, `sofas.py`, `pias.py`, `banheiro.py` com vaso, pia do banheiro e chuveiro, `tvs.py`, `comodas.py`, `cabeceiras.py`, `lavadoras.py`, `micro_ondas.py`, `estantes.py`, `tanques.py`, `ar_condicionado.py`, `tapetes.py`, `ventiladores.py`, `abajures.py`, `racks.py`, `balcoes.py`, `plantas.py`, `porta_retratos.py`, `vasos_flores.py`, `fruteiras.py`, `livros.py`, `quadros.py`, `relogios.py`; `superficies.py` faz as texturas de piso e parede, ver abaixo). Móvel simétrico (a mesa) sai só de frente (`build(..., with_back=False)`) e no catálogo tem `directions: 2`. Cada móvel é um modelo 3D só, que sai de frente e de costas (girado 180°): em cada pixel fica a superfície mais perto da câmera, o contorno sai onde uma peça fica na frente de outra, e detalhes escondidos não aparecem. Tecidos usam `over` para cair por cima da borda. Peças redondas de pé (a grade do ventilador) usam `disc_y` e `ring_y`, um disco e um anel no plano y; `poly_y` e `poly_x` fazem um polígono chato num desses planos. Folhagem (as plantas) é desenhada em 2D, pixel por pixel, e colada de pé virada para a câmera com `stamp`: a profundidade sobe linha por linha, então o vaso na frente cobre a base das folhas. Desenho numa face (a foto do porta-retrato) é pintado pixel a pixel por uma função de (u, v), para caber certinho dentro da borda. Vaso redondo de flores é torneado em 2D (`vasos_flores.py`): fatias em elipse de 2:1 empilhadas, com luz à esquerda e sombra à direita; as flores só aparecem acima da boca do vaso, e o grupo de flores ganha um contorno por fora, para sobrar cor dentro de flores tão pequenas. A fruteira (`fruteiras.py`) usa o mesmo vaso torneado como tigela, com as frutas no lugar das flores. Peça com menos de 2 px (um livro, uma revista) viraria só contorno: os livros são uma caixa só por pilha ou fileira, e cada livro é pintado nas faces dela. Móvel com tampo diz a altura dele em `a.surface`. O quadro (`quadros.py`) é desenhado colado na borda de trás do tile (o plano y = 0), já na altura em que fica pendurado (a parede tem 36 px na arte), e sai só de frente: o mesmo desenho serve nas duas paredes, espelhado pelo motor. Coisa redonda na parede (o mostrador do relógio, em `relogios.py`) não é um disco no plano da parede: com tão poucos pixels viraria um ovo deitado. É desenhada em 2D (`dial`), uma elipse em pé levemente inclinada para o lado da parede, com contorno, aro e ponteiros de um pixel por passo, e colada com `stamp` um pouco à frente (na mesma linha de visão), para ficar por cima das peças do próprio relógio. `preview.py` mostra os 4 ângulos (precisa de Pillow). Rodar da raiz: `python3 tools/arte/camas.py`. A frente do móvel (pé da cama, portas da geladeira, forno do fogão) é a face +y.
- A arte (32×16 por tile) aparece em 2× no mundo do jogo (64×32 por tile), sem borrar. Nas direções 1 e 3, a imagem espelha em volta do canto de trás do piso.
- Piso e paredes (`apps/client/src/game/surfaces.ts`): não são sprites de móvel. As texturas (`apps/client/src/surfaces/<nome>.json`, formato `inquilinos-superficie`, geradas por `tools/arte/superficies.py`) são cheias, sem transparente. Piso: o retângulo 32×16 de um tile, em algumas variações; o jogo sorteia uma por tile pela posição (`tileHash`), sempre a mesma. Parede: uma faixa de 36 px de altura medida ao longo da parede, sem a inclinação; cada trecho de 1 tile usa as 16 colunas da posição dele, então um desenho grande (os tijolos à mostra) atravessa os trechos, e a parede da esquerda começa no meio da faixa. O jogo monta uma imagem do piso e uma de cada parede na resolução da arte: cada pixel vai para o tile (ou trecho) que contém o centro dele, então os losangos se encaixam sem buraco nem sobreposição. Quem diz a textura de cada tile e trecho é uma função (`SurfaceChoice`). Um desenho maior que um tile (o caquinho, o laminado, as pastilhas, o mármore) tem `period` P: o arquivo traz P × P variações, uma por tile de um bloco de P × P, e cada tile usa a da posição dele no bloco (`variantIndex`), então o desenho continua de um tile para o outro sem emenda. O motor mostra as imagens em 2× (`setSurfaces`), com a parede da esquerda mais escura (tint). As paredes de dentro são trechos soltos (`wallPiece`): uma imagem de 16 × (altura + 8) por trecho, com o desenho da faixa na posição dele (igual à parede de fora no mesmo lugar), alta (36 px) ou baixa (`LOW_WALL`, 6 px), e com o buraco do vão (`DOOR_GAP`: 10 px no meio, 27 de altura). O motor põe cada trecho na camada dos objetos (`setWalls`), com o contorno, e o controller guarda os trechos já montados por borda, textura e altura. Atrás delas, um fundo liso na cor média de cada uma fecha as frestas entre os degraus dos pixels nas bordas; por cima, uma sombra no pé das paredes e o contorno delas (`shapes.ts`).
- Reforma (`packages/shared/src/finishes.ts`): pisos e paredes ficam fora do layout dos móveis, em dois mapas (`RoomFinishes`): tile (`"x,y"`) → id do piso, e trecho de parede (`"x,y,d"`, a borda de trás do tile na direção d, `edgeKey`; as chaves antigas `"lado:índice"` viram bordas ao carregar) → id da parede. O que está fora dos mapas é o cimento ou o reboco. O id é o nome da textura. O toque na parede acha o trecho pelo ponto (`wallAtPoint` no controller: as de dentro da frente para trás, depois as de fora, com `hitsWall`), e o controller pinta piso ou parede conforme a ferramenta (`RenovationTool`: o tipo e o id, ou null no id para tirar). A reforma é um rascunho no cliente (`controller.ts`): pintar só muda o rascunho e remonta as imagens do piso e das paredes; Concluir chama `renovate`, que cobra `renovationEstimate` (o preço de cada tile e trecho que ganhou um acabamento diferente do que tinha) e devolve null se o dinheiro não dá. Na fase 3 o servidor recebe o rascunho e faz a mesma conta. Por enquanto fica no navegador (`finishStorage.ts`, chave `inquilinos:kitnet:acabamentos`), à parte dos móveis. Na reforma, os móveis e o avatar somem (`setFurniture([])`, `setAvatarVisible`). Gesto de pincel: `onPress` devolve `'paint'`; o dedo vai para `onDrag` como no arrastar de móvel, mas um segundo dedo chama `onDragEnd(null)` (o controller volta o rascunho para o começo da pincelada) e vira pinça. A pincelada anda em passos de 8 px de mundo entre um ponto e outro, para o arrastar rápido não pular tiles.
- Ordem de desenho (`apps/client/src/game/depth.ts`): cada objeto é uma caixa no piso; quem fica todo antes no eixo x ou no y está atrás. A ordem sai de comparar as caixas duas a duas, porque um número só (x + y) erra com móveis compridos. Recalcula quando o avatar anda. Cada trecho de parede de dentro entra como uma caixa sem espessura na borda dele (`wallBox`); móvel não atravessa parede, então nunca fica dos dois lados. O item de um tampo vai logo depois do móvel, e o quadro de parede de dentro logo depois do último trecho dele.

## Editor de móveis

- Página própria (`apps/client/editor.html`, código em `apps/client/src/editor`), no mesmo app e no mesmo deploy do jogo: `/editor.html`.
- Desenho em canvas 2D, sem PixiJS. Um dedo desenha, dois dedos arrastam e fazem pinça; encostar o segundo dedo desfaz o traço que tinha começado. Ferramentas: lápis, borracha, balde, conta-gotas e mão.
- O padrão de arte e o formato do arquivo ficam em `apps/client/src/art`, para o jogo e o editor usarem o mesmo.
- Arquivo do móvel: JSON legível (`format: "inquilinos-movel"`, versão 1), com tiles ocupados, altura, id da paleta e uma linha de texto por linha de pixels (`.` transparente, `0`–`9` e `a`–`z` são as cores da paleta). `rows` é a frente e `backRows` (opcional) as costas.
- Frente e costas: o editor guarda os dois desenhos, do mesmo tamanho, e o botão Frente/Costas (em cima do desenho, fora da área de traço) escolhe qual aparece. Mudar o tamanho, renomear e começar do zero valem para os dois. O desfazer guarda os dois lados e volta para o lado da mudança. Costas em branco não vão para o arquivo (o móvel fica com 2 posições no jogo); dá para começar as costas copiando a frente, e apagar as costas.
- O canto de trás do piso do móvel é o ponto de encaixe no tile do jogo.
- Importar imagem de base (código em `importImage.ts`, sem DOM, com testes): a imagem é reduzida a no máximo 512 px; o fundo é a cor mediana das bordas e some até uma tolerância ajustável; cada cor vira a mais próxima da paleta (distância no espaço Oklab); o móvel achado é encaixado na largura da imagem do móvel, com a base no pé; cada pixel do móvel pega a cor que mais aparece no pedaço da imagem que cai nele (transparente se menos da metade for móvel). Dá para mudar o tamanho, mover de 1 em 1 px, espelhar e mudar a tolerância antes de usar. Usar entra no desfazer.
- Sem servidor ainda: o editor guarda um rascunho no navegador e exporta o arquivo. O dono manda o arquivo na conversa e ele entra no repositório.

## Convenções de código

- Nomes no código em inglês. Comentários, textos da interface e documentos em português.
- TypeScript 6.0 (não o 7): o typescript-eslint ainda não suporta o 7.
- Lint com ESLint (typescript-eslint e regras de hooks do React), formatação com Prettier, testes com Vitest.
- `packages/shared` é importado direto do código TypeScript, sem etapa de build.

## Estrutura do repositório

```
apps/client      Vite + React + TS + motor da cena
apps/server      Worker + Durable Objects (wrangler), a partir da fase 3
packages/shared  tipos, protocolo de mensagens e regras do jogo usadas no cliente e no servidor
docs/
```

## Deploy

- Worker `jogo-inquilinos` com integração Git da Cloudflare (Workers Builds): produção na `main`, preview em cada branch e PR. Sem token guardado na sessão.
- O Worker só serve os arquivos de `apps/client/dist` (configuração em `wrangler.jsonc`, na raiz). Pedidos de arquivos estáticos não contam no limite de requisições do plano grátis.
- No painel: comando de build `npm run build`, comando de deploy `npx wrangler deploy`, diretório raiz `/`. Nas outras branches o painel roda `npx wrangler preview`, que exige o bloco `previews` no `wrangler.jsonc` (pode ficar vazio). A versão do Node vem do arquivo `.node-version`.
- O nome em `wrangler.jsonc` tem que ser igual ao nome do Worker no painel.
- Os links `*.workers.dev` dependem de `workers_dev` e `preview_urls` no `wrangler.jsonc`. Essas opções só passam a valer depois de um deploy da `main`.
- Na fase 3, o servidor (Durable Objects) entra num Worker próprio em `apps/server`.
