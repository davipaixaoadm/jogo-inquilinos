# GDD: documento de design (vivo)

Rascunho. Itens marcados **[ABERTO]** ainda não foram decididos.

## Conceito

Pixel art 2D isométrica. A liberdade do Habbo (andar, decorar, receber visitas) com o mundo de negócios do Rent Please (inquilinos, manutenção, aluguel, expansão do império).

## Jogadores e mundo

- Todos os jogadores são proprietários. Os inquilinos são NPCs.
- Cada jogador tem os próprios imóveis. Os outros jogadores só visitam (entrar, andar, conversar, ver a decoração).
- O jogador mora na mesma vizinhança dos inquilinos.
- O jogo segue uma história: começa numa vila de kitnets para solteiros e cresce até virar um império.

## Ciclo principal

1. O jogador recebe a própria casa e dinheiro para comprar o imóvel ao lado e os móveis básicos.
2. Anuncia o imóvel e escolhe entre candidatos (oferta, pontualidade, barulho, cuidado com os móveis).
3. Pelo celular do jogo, acompanha demandas e opiniões dos inquilinos.
4. Faz manutenção, cobra o aluguel e melhora os móveis.
5. Com o tempo, contrata técnicos e cobradores que automatizam esse trabalho.
6. Expande para outras regiões: terrenos melhores, custos maiores, inquilinos que pagam mais.

No começo é trabalhoso; vai ficando satisfatório com a automação. Cuidado com o fim de jogo "só vendo o dinheiro subir": cada região nova precisa trazer problemas novos, não só números maiores.

## Regiões e teto do aluguel

- Cada região tem um **teto de aluguel**. Valorizar o imóvel acima dele não atrai inquilinos daquela região.
- Cada região tem a própria loja de móveis (estoque local).
- O valor de uma região não sobe: crescer é dominar várias regiões.
- Valores provisórios do mockup: Vila das Kitnets $ 520, Bairro Operário $ 900, Centro $ 1.800, Orla $ 4.000.

## Kitnet (primeiro imóvel)

- 6×8 tiles (decidido na fase 1). O tamanho fica num parâmetro só (`apps/client/src/game/controller.ts`) e pode mudar.

## Móveis

- Cada móvel tem um tipo (cama, fogão, geladeira...) e um nível de qualidade. Quanto melhor, mais valoriza o aluguel.
- Qualidade (decidido na fase 1): de 1 a 5 estrelas. Cada nível é um item próprio do catálogo, com arte própria (por exemplo `cama-1` a `cama-5`). Quanto mais estrelas, mais camadas e conforto. As camas (todas de solteiro): Colchão de solteiro velho (★), Cama de solteiro simples (★★), Cama de solteiro (★★★), Cama box de solteiro (★★★★), Cama box de solteiro de couro (★★★★★). O nome sempre diz o tamanho. As geladeiras (1 tile, portas viradas para a frente): Frigobar velho (★), Geladeira simples (★★), Geladeira duplex (★★★), Geladeira inverse inox (★★★★), Geladeira side by side (★★★★★). Os fogões (1 tile, forno e botões virados para a frente): Fogareiro de 2 bocas, em cima de um caixote com o botijão do lado (★), Fogão simples (★★), Fogão com tampa de vidro (★★★), Fogão inox de 5 bocas (★★★★), Fogão de indução (★★★★★).
- Visual dourado ou "de luxo" de verdade fica para móveis raros, no futuro. Os de 5 estrelas comuns são confortáveis, não ostensivos.
- Layout livre numa grade isométrica, como no Habbo.
- Cada móvel ocupa N×M tiles e bloqueia o caminho do avatar.
- Mexer (decidido na fase 1): tocar e segurar um móvel pega ele; arrastar mostra o piso verde (cabe) ou vermelho (não cabe); soltar num lugar que não cabe devolve o móvel. Com ele selecionado: Girar, Guardar e Pronto. Móveis guardados voltam pela lista "Móveis".
- Um móvel não pode ficar em cima do avatar.
- Girar (decidido na fase 1): 4 posições, 90° por vez: frente, frente girada, costas e costas girada. Cada móvel tem dois desenhos no mesmo arquivo, frente e costas (de costas, o lado de trás fica virado para a câmera: a cabeceira da cama, a serpentina da geladeira). As posições giradas são esses desenhos espelhados e trocam os eixos (uma cama 1×2 vira 2×1). Se a próxima posição não cabe, o Girar pula para a seguinte. Móvel sem desenho de costas (por exemplo, simétrico) fica só com 2 posições.

## Economia

- **Moeda do jogo** (nome provisório: moedas): ganha jogando. Não pode ser negociada, e os móveis comprados com ela também não.
- **Moeda premium** (nome provisório: chaves): só com dinheiro real. Pode ser negociada entre jogadores, assim como os móveis comprados com ela.
- Móveis premium dão rendimento acima de 100% no imóvel.
- Sem renda offline (tendência). O tempo do jogo só passa com o jogador online.

## Questões em aberto

- **[ABERTO]** Renda offline: confirmar que não terá.
- **[ABERTO]** O bônus dos móveis premium respeita o teto da região?
- **[ABERTO]** Caminho gratuito, mesmo lento, para o jogador free participar do mercado (evento ou conquista que dá um item negociável).
- **[ABERTO]** Escassez dos itens premium (edições limitadas ou sazonais), senão o mercado não tem preço.
- **[ABERTO]** Antifraude: prazo antes de poder negociar itens recém-comprados (estorno de cartão).
- **[ABERTO]** Rankings: evitar ranking de "maior império" para o pay-to-win não pesar.
- **[ABERTO]** Orientação no celular: retrato (provisório) ou paisagem.
- **[ABERTO]** Nome do jogo e das moedas.
- Moderação do chat (filtro, denúncia, bloqueio) desde a primeira versão online.

## Arte

- Arte própria, sem pacotes prontos: tudo tem que combinar (decidido na fase 1).
- Padrão: cada tile tem **32×16 px**. Um móvel ocupa N×M tiles e tem uma altura em px; o tamanho da imagem sai disso.
- Paleta fixa (provisória, 24 cores, em `apps/client/src/art/palette.ts`). A gente ajusta junto.
- Luz sempre do mesmo lado e o mesmo contorno em tudo (decidido na fase 1, com as camas): topo mais claro, lado esquerdo médio, lado direito mais escuro; contorno escuro de 1 px em volta e onde uma peça encosta em outra.
- Fluxo (decidido na fase 1): o Claude gera a arte por código (`tools/arte`), no estilo aprovado, e o dono aprova pela prévia. O editor de móveis e a importação de imagem continuam valendo para ajustes à mão.

## Referência visual

Mockup de rascunho (não é o design final) num canvas privado do dono do projeto: https://claude.ai/artifact/4W7cuAxfPfjFgr13C5t815
Telas: vila isométrica com balões dos inquilinos e celular do jogo; editor de móveis com teto da região; mapa de regiões.
