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

- Planta de 10×8 tiles, 80 m² (decidido na fase 1, com os cômodos; antes era uma sala só de 6×8). O tamanho e as paredes de fora não mudam; as paredes de dentro, os vãos e a entrada mudam na reforma (ver Paredes livres, abaixo). Esta é a planta do começo. Cômodos: quarto 16 m², banheiro 6 m², área de serviço 8 m², cozinha 12 m² e sala 38 m² (com o corredorzinho do quarto e do banheiro). A linha de cima é a da parede do fundo da direita (y = 0) e a coluna da esquerda é a da parede do fundo da esquerda (x = 0):

  ```
  Q Q Q Q B B A A A A
  Q Q Q Q B B A A A A
  Q Q Q Q B B C C C C
  Q Q Q Q S S C C C C
  S S S S S S C C C C
  S S S S S S S S S S
  S S S S S S S S S S
  S S S S S S S S S S
  ```

  Q quarto, B banheiro, A área de serviço, C cozinha, S sala.

- Paredes livres (decidido depois de montar a casa inteira; antes a planta era fixa): na reforma, o jogador levanta e derruba as paredes de dentro, borda a borda (arrastando o dedo pelas linhas entre os tiles), abre e fecha vãos de porta nelas e muda a entrada de lugar. A entrada é uma só, num vão de uma parede de fora. A obra é paga, como piso e parede: preço por metro (o trecho de 1 tile), derrubar custa menos que levantar, soma no orçamento e paga ao concluir. Cômodo é o que fica entre paredes; por enquanto não tem tipo (quarto, banheiro...). O tipo volta quando o inquilino precisar (fase 2). Os nomes da planta do começo só descrevem ela. Em partes: a planta virou dado (paredes e vãos guardados borda a borda); depois levantar e derrubar paredes; depois os vãos e a entrada (tudo feito). A obra: a reforma ganhou a aba Obra, ao lado de Piso e Parede, com Levantar ($ 150 por metro), Derrubar ($ 50 por metro), Vão ($ 100 por vão aberto ou fechado: toque numa parede de dentro) e Entrada ($ 200: toque numa parede de fora leva o vão da entrada para lá, abrindo um e fechando o outro), preços provisórios. A porta da entrada antiga e a janela no lugar da nova voltam para o inventário; o vão novo fica sem porta até o jogador pôr uma. O avatar chega pela entrada nova. Nela, as paredes de dentro ficam baixas e linhas finas no chão mostram onde dá para levantar; um dedo arrasta pelas linhas (dois movem a câmera). Derrubar leva o vão junto, e a pintura da parede derrubada se perde sem contar como removida. Desfazer no mesmo rascunho não custa. Cômodo sem caminho até a entrada fica vermelho e a reforma não conclui até abrir. Móvel no caminho da obra (parede no meio dele, quadro ou porta em parede derrubada) volta para o inventário ao concluir; a barra avisa quantos.
- Ligações: quarto e banheiro abrem por um vão de porta para um corredorzinho da sala (os tiles 4,3 e 5,3); a área de serviço abre para a cozinha; a cozinha é americana, aberta para a sala na frente (sem parede), com parede do lado do corredor. O avatar só passa de um cômodo para o outro pelos vãos ou pela frente da cozinha.
- Tamanho (decidido depois de testar com todos os móveis ★★★★★): a primeira planta, de 8×7, recebia um de cada móvel, mas apertado. O quarto ficava sem chão livre, e a cozinha e a sala ficavam sem parede inteira, porque os vãos cortavam os trechos no meio. Na de 10×8, os vãos ficam nas pontas das paredes, e cada cômodo sobra com chão livre: quarto 8 de 16, banheiro 3 de 6, área 6 de 8, cozinha 6 de 12, sala 28 de 38. A cozinha ganhou a parede do lado do corredor, para a pia e o fogão.
- Paredes de dentro (decidido com os cômodos): a casa inteira fica na tela. As paredes de dentro são altas como as de fora e abaixam sozinhas (viram um rodapé) quando tampam o cômodo onde o avatar está. Mexendo num móvel e na reforma do piso e da obra, todas ficam baixas; com um quadro selecionado, as que tampam o cômodo dele. Tinha um botão em cima do jogo, "Baixar paredes", que deixava todas baixas; saiu depois das paredes livres, porque o destaque do cômodo basta. Na reforma da parede, tocar no chão de um cômodo baixa as paredes na frente dele, para pintar as de trás. Destacar o cômodo (decidido depois de montar a casa inteira): com as paredes altas, o cômodo em foco fica em destaque. Baixam todas as paredes de dentro que tampam ele na tela, mesmo as de outro cômodo na frente (antes só baixavam as do próprio cômodo, e a parede da área com a cozinha escondia o avatar no banheiro). Os outros cômodos ficam mais escuros, com as paredes altas, para ver portas e quadros. Móvel de outro cômodo que tampa o cômodo em foco quase some (15%) e não pega toque, como a parede (no quarto, o rack com a TV da sala). Na reforma ou mexendo num móvel, nada escurece. Para o destaque, cômodo é o que fica entre paredes: a sala e a cozinha americana, sem parede entre elas, são um cômodo só (ficam claras juntas, e a pia não some vista da sala). E parede do meio do mesmo cômodo nunca tampa ele: a da cozinha com o corredor baixa com a sala e a cozinha em foco.
- Da parede de dentro só aparece o lado virado para a câmera: é ele que leva quadro e acabamento. Quadro em parede baixa some até ela subir. Móvel do chão não fica em cima de parede nem atravessa vão.
- Espessura das paredes (decidido depois das janelas): só no desenho. A parede continua na linha entre os tiles, então móveis, quadros, portas, janelas e o caminho do avatar não mudam; a grossura cresce para trás. As de fora têm 1/4 de tile (uns 25 cm), para fora da casa; as de dentro, 1/8 (uns 12 cm), para o cômodo de trás. Aparecem o topo (liso, no reboco claro, em qualquer acabamento), as pontas que ficam soltas e o batente dos vãos; na entrada, também a soleira. A parede baixa tem o topo dela, mais baixo.
- Portas e janelas (decidido com os cômodos): móveis da loja, em 5 níveis, que vão para o inventário e se põem na parede como o quadro. A porta só cabe num vão da planta (sem porta, o vão fica aberto); a janela só nas paredes de fora.
- Entrada (decidido com as portas): a kitnet tem um vão na parede de fora da esquerda, que dá na sala (tile 0,5). Ele é um vão como os outros, então leva porta. Pela abertura aparece o corredor escuro. O avatar chega por ela: começa no vão, com a porta aberta, e dá um passo para dentro.
- Portas (decidido com as portas): uma por vão. Abrem sozinhas quando o avatar vai passar pelo vão e fecham depois que ele se afasta (a folha gira para o lado da câmera). Tocar na porta da entrada é tocar no piso. Tocar na porta de uma parede de dentro, ou no vão sem porta (o buraco, a verga, os lados ou o rodapé da parede baixa), leva o avatar para o outro cômodo: ele atravessa e para no tile da porta do lado de lá (decidido depois das paredes livres: com muitos móveis era difícil achar um pedaço de chão do outro cômodo para tocar). Se o avatar está num terceiro cômodo, ou os dois lados são do mesmo, vai para o lado de lá do vão (o mais longe pelo caminho). Com um móvel no caminho, avisa. O toque longo pega a porta. Arrastar leva a porta para o vão livre mais perto; Girar só avisa que ela fica no vão. Guardada e colocada de novo, vai para um vão livre; se todos têm porta, avisa. Na parede baixa a porta some, como o quadro. A porta só muda o desenho: aberta ou fechada, o avatar passa igual.
- Janelas (decidido com as janelas): vão nas duas paredes de fora do fundo, em trecho sem vão (não na entrada), e dividem a parede com o quadro e o relógio: um item por trecho. A ★ e a ★★ ocupam 1 trecho; da ★★★ à ★★★★★, 2. Arrastar leva para a parede de fora mais perto; Girar leva para a outra parede de fora (no canto, a do lado; senão, o espelho do outro lado da casa), e se lá não cabe avisa. Guardada e colocada de novo, vai para uma parede de fora livre; se não tem, avisa. Pelo vidro aparece a rua (céu, nuvens, prédios ao longe e uma árvore), sempre o mesmo desenho. Por enquanto é só decoração: não muda luz nem ventilação. Na kitnet, a cozinha não encosta nas paredes de fora do fundo, então não leva janela.

## Móveis

- Cada móvel tem um tipo (cama, fogão, geladeira...) e um nível de qualidade. Quanto melhor, mais valoriza o aluguel.
- Qualidade (decidido na fase 1): de 1 a 5 estrelas. Cada nível é um item próprio do catálogo, com arte própria. Quanto mais estrelas, mais camadas e conforto.
- Catálogo (decidido na fase 1): cada item tem
  - **nome**: genérico, para a busca. "Fogão" acha todos os fogões, do fogareiro ao de indução;
  - **descrição**: o nome detalhado, que diz o que o item tem e justifica o status. Por exemplo "Fogão inox de 5 bocas, grade de ferro, boca tripla chama, tampa de vidro e forno grande";
  - **categoria**: Móveis e utensílios, Máquinas e equipamentos, Equipamentos de informática, Veículos ou Estrutura predial;
  - **status**: de 1 a 5 estrelas;
  - **local**: Sala de estar, Cozinha, Quarto, Banheiro, Área de serviço ou Área externa (Área de serviço entrou com a máquina de lavar);
  - **fabricante**.
- Loja e inventário (decidido na fase 1): a **loja** é o catálogo, com foto, preço e botão de comprar. O **inventário** são os móveis do jogador, na sala ou guardados; dali ele coloca na sala ou vende.
- Busca e filtros (loja e inventário): a busca olha nome, descrição, categoria e local, sem ligar para acento, maiúscula, hífen ou plural ("microondas" acha "micro-ondas", "ventiladores" acha "ventilador", "girassol" acha "girassóis"). Palavra de até 2 letras ("ar", "tv") só conta no começo de uma palavra (decidido com as janelas): "ar de janela" acha os ares-condicionados de janela, não as janelas da Sala de estar. Os filtros são de tocar: nome, categoria, status e local (no inventário também "na sala" ou "guardados"). Dentro de um grupo vale qualquer opção marcada; entre grupos, todas. A foto de cada item é o desenho de frente, na mesma escala para todos. Na loja (decidido com as portas), o item cujo nome é a busca vem primeiro, depois os que têm a busca no nome e por fim o resto, na ordem do catálogo.
- Fabricantes e regiões (decidido na fase 1): o fabricante N faz os itens da região N, cada um em 5 níveis. As estrelas valem dentro da região do fabricante: um fogão 5 estrelas do fabricante 1 é 0 estrela na região 2. Cada fabricante tem arte própria, mas é a descrição que mostra por que um item é melhor que outro.
- Fabricante 1 (região 1, Vila das Kitnets):
  - Camas (Móveis e utensílios, Quarto; todas de solteiro): colchão velho no chão (★), cama simples de estrado baixo (★★), cama de madeira com cabeceira (★★★), cama box (★★★★), cama box de couro (★★★★★).
  - Guarda-roupas (Móveis e utensílios, Quarto; 2 tiles de largura e 1 de fundo, portas viradas para a frente; de costas aparece o fundo do móvel): de TNT com armação de cano (★), de MDP branco de 2 portas (★★), de madeira com 3 portas e 2 gavetas (★★★), de portas de correr com espelho (★★★★), de madeira maciça escura com 4 portas, gaveteiro e maleiro (★★★★★).
  - Cômodas (Móveis e utensílios, Quarto; 1 tile, gavetas viradas para a frente, com tampo livre para um abajur e outros itens pequenos; de costas aparece o fundo do móvel): gaveteiro de plástico colorido com uma gaveta emperrada (★), de MDP branca com 3 gavetas (★★), de pinus com toalhinha de crochê (★★★), laqueada cinza com pés palito (★★★★), de madeira maciça entalhada com tampo de mármore e espelho (★★★★★).
  - Mesas de cabeceira (Móveis e utensílios, Quarto; 1 tile, menor que a cômoda, com tampo livre para um abajur; de costas aparece o fundo do móvel): caixote de feira virado de lado com um livro dentro (★), de MDP branca com gaveta e nicho (★★), de pinus com toalhinha de crochê (★★★), laqueada cinza com pés palito (★★★★), de madeira maciça com tampo de mármore (★★★★★). Da ★★ à ★★★★★, cada uma combina com a cômoda do mesmo nível.
  - Abajures (Móveis e utensílios, Quarto; 1 tile, item pequeno: vai no chão ou em cima de um tampo; redondos, então só têm desenho de frente e giram em 2 posições): velho de cúpula torta e fio com fita isolante (★), de base de cerâmica branca (★★), de madeira torneada com cúpula de linho (★★★), luminária de LED cilíndrica (★★★★), de cristal com base dourada (★★★★★).
  - Porta-retratos (Móveis e utensílios, Quarto; 1 tile, item pequeno: vai no chão ou em cima de um tampo; foto virada para a frente, de costas aparece o fundo com o pezinho): foto 10×15 numa moldura de plástico com o vidro rachado (★), de madeira clara com a família na praia (★★), duplo de madeira escura, aberto como um livro (★★★), digital de 7 polegadas (★★★★), de prata trabalhada com foto de casamento em preto e branco (★★★★★).
  - Ventiladores (Máquinas e equipamentos, Quarto; 1 tile, no chão, com a grade redonda virada para a frente; de costas aparece o motor atrás da grade): de mesa velho num banquinho de plástico, com a grade amarrada com arame (★), de coluna branco de 6 pás (★★), de coluna preto oscilante com pás transparentes (★★★), de coluna retrô verde-menta com grade cromada (★★★★), sem pás, de anel, com purificador (★★★★★).
  - Tapetes (Móveis e utensílios, Sala de estar; 2 tiles de largura e 3 de fundo, na camada do piso; planos e simétricos, então só têm desenho de frente e giram em 2 posições): de retalhos desbotado com mancha de café (★), felpudo cinza (★★), geométrico de losangos bege e terracota (★★★), de sisal com borda de couro (★★★★), persa de seda com medalhão dourado e franjas (★★★★★).
  - Plantas (Móveis e utensílios, Sala de estar; 1 tile, item pequeno: vai no chão ou em cima de um tampo; só têm desenho de frente e giram em 2 posições): espada-de-são-jorge numa lata de leite em pó (★), samambaia num vaso de plástico com pratinho (★★), costela-de-adão num vaso de barro (★★★), suculentas num vaso quadrado de cimento (★★★★), orquídea branca num cachepô de cerâmica esmaltada (★★★★★).
  - Vasos de flores (Móveis e utensílios, Sala de estar; 1 tile, item pequeno: vai no chão ou em cima de um tampo; redondos, então só têm desenho de frente e giram em 2 posições): garrafa PET cortada com flores de plástico desbotadas (★), pote de vidro com margaridas (★★), jarra de barro com girassóis (★★★), vaso alto de cerâmica branca com copos-de-leite (★★★★), vaso de porcelana pintada à mão com buquê de rosas vermelhas (★★★★★).
  - Livros (Móveis e utensílios, Sala de estar; 1 tile, item pequeno: vai no chão ou em cima de um tampo; lombadas viradas para a frente, de costas aparece o lado das páginas): revistas velhas e gibis amarrados com barbante (★), pilha de livros didáticos usados (★★), livros de pé de cores variadas entre apoios de madeira (★★★), coleção de capa dura entre apoios de metal (★★★★), enciclopédia de couro com filetes dourados entre apoios de mármore (★★★★★).
  - Quadros (Móveis e utensílios, Sala de estar; na camada da parede, nas duas paredes do fundo; o ★ e o ★★ ocupam 1 tile de parede, do ★★★ ao ★★★★★ ocupam 2; planos, então só têm desenho de frente e o Girar troca de parede): pôster de show desbotado preso com fita crepe (★), quadro de feira com cachoeira e moldura de plástico dourado (★★), tela grande abstrata sem moldura (★★★), três telas lado a lado com o pôr do sol na praia (★★★★), pintura a óleo de paisagem com moldura dourada trabalhada e luz de galeria (★★★★★).
  - Relógios (Móveis e utensílios, Sala de estar; na camada da parede, 1 tile de parede; só têm desenho de frente e o Girar troca de parede; marcam 10h10): de plástico de brinde do mercadinho, com propaganda no mostrador (★), redondo de madeira com marcas grandes nas horas (★★), cuco de madeira entalhada com passarinho, pêndulo e pinhas (★★★), de sol com raios de metal dourado, estilo anos 60 (★★★★), de pêndulo antigo de madeira nobre, com porta de vidro e pêndulo dourado (★★★★★).
  - Ares-condicionados (Máquinas e equipamentos, Quarto; 1 tile, sempre no chão (feitos antes da camada da parede; um split de parede pode entrar depois); de costas aparece a serpentina ou a grade de trás): ar de janela velho num caixote com pote de sorvete pegando a água (★), ar de janela branco num suporte de ferro (★★), portátil com rodinhas e mangueira de saída (★★★), de torre branco (★★★★), de torre preto com LED azul (★★★★★).
  - Geladeiras (Máquinas e equipamentos, Cozinha; 1 tile, portas viradas para a frente): frigobar velho (★), geladeira simples de 1 porta (★★), duplex (★★★), inverse inox (★★★★), side by side (★★★★★).
  - Fogões (Máquinas e equipamentos, Cozinha; 1 tile, forno e botões virados para a frente): fogareiro de 2 bocas num caixote, com o botijão do lado (★), fogão simples (★★), com tampa de vidro (★★★), inox de 5 bocas (★★★★), de indução (★★★★★).
  - Micro-ondas (Máquinas e equipamentos, Cozinha; 1 tile, porta virada para a frente; de costas aparece o fundo; do ★ ao ★★★★ é item pequeno, no chão ou em cima de um tampo como o balcão; o ★★★★★ é a torre quente, um móvel só, no chão): velho e amarelado com a porta presa com fita (★), branco de 20 litros (★★), de inox espelhado (★★★), preto com grill, esquentando um prato (★★★★), torre quente com micro-ondas e forno elétrico de embutir (★★★★★).
  - Balcões (Móveis e utensílios, Cozinha; 1 tile, com tampo para o micro-ondas e outros itens pequenos; de costas aparece o fundo do móvel): banquinho de plástico fazendo as vezes de balcão (★), mesinha de apoio com toalha xadrez (★★), de madeira com gaveta e 2 portas (★★★), cinza com nichos e pratos guardados (★★★★), de madeira escura com tampo de quartzo (★★★★★).
  - Fruteiras (Móveis e utensílios, Cozinha; 1 tile, item pequeno: vai no chão ou em cima de um tampo; redondas, então só têm desenho de frente e giram em 2 posições): bacia de plástico com bananas passadas (★), cesta de arame com laranjas e banana (★★), de madeira com maçãs, banana e uvas (★★★), de metal de dois andares (★★★★), de cristal com pé, com abacaxi, uvas e manga (★★★★★).
  - Mesas (Móveis e utensílios, Cozinha; 1 tile, simétricas: giram em 2 posições, sem desenho de costas; com tampo livre para itens pequenos): de plástico de bar (★), de fórmica (★★), de madeira de pinus com toalhinha de crochê (★★★), de vidro com base de aço (★★★★), de madeira maciça escura com caminho de mesa (★★★★★).
  - Cadeiras (Móveis e utensílios, Cozinha; 1 tile, assento virado para a frente): conjunto com a mesa do mesmo nível. De plástico de bar (★), de ferro com vinil vermelho (★★), de madeira com encosto de ripas (★★★), estofada cinza (★★★★), de madeira escura com couro caramelo (★★★★★).
  - Sofás (Móveis e utensílios, Sala de estar; 2 lugares, 2 tiles de largura e 1 de fundo, assento virado para a frente; de costas aparece o encosto): de courino velho descascando (★), de tecido verde com encosto fixo (★★), de tecido azul com almofadas soltas (★★★), retrátil e reclinável em suede cinza (★★★★), de couro caramelo com base de madeira maciça (★★★★★).
  - Televisões (Máquinas e equipamentos, Sala de estar; item pequeno: no chão ou em cima de um tampo, como o rack; as de tubo e a de 32" ocupam 1 tile, as de 50" e 65" ocupam 2 de largura; tela virada para a frente; de costas aparece o fundo da TV): de tubo de 14" chiando, com antena de palha de aço (★), de tubo de 29" de tela plana (★★), LCD de 32" no pé (★★★), smart TV de 50" nos pés com barra de som (★★★★), OLED de 65" num pedestal com barra de som (★★★★★). Buscar "TV" ou "televisão" acha as 5.
  - Racks (Móveis e utensílios, Sala de estar; 2 tiles de largura e 1 de fundo, com tampo para a TV e outros itens pequenos; de costas aparece o fundo do móvel): tábua apoiada em tijolos (★), de MDP com vãos e DVD (★★), baixo de madeira com 2 portas e pés (★★★), branco com nichos, videogame e filmes (★★★★), painel de madeira ripada com rack suspenso e fita de LED (★★★★★).
  - Estantes (Móveis e utensílios, Sala de estar; 2 tiles de largura e 1 de fundo, altas e rasas, prateleiras abertas para a frente; de costas aparece o fundo, ou a armação nas que não têm fundo): de aço enferrujada com caixas de papelão (★), de MDP amadeirada com livros e porta-retrato (★★), de nichos branca com cestos coloridos (★★★), industrial de ferro preto e madeira com discos de vinil (★★★★), de madeira maciça com portas de vidro, luz de LED e livros encadernados (★★★★★).
  - Portas (Estrutura predial, Sala de estar; na camada da parede, só nos vãos; 1 tile de parede; a folha abre em 5 desenhos): de compensado descascada, com trinco de ferrolho e marcas de chute (★, $ 120), lisa de madeira pintada de branco, com maçaneta redonda (★★, $ 300), de madeira almofadada envernizada, com maçaneta de alavanca (★★★, $ 650), de madeira maciça com faixa de vidro canelado e fechadura dourada (★★★★, $ 1.400), de madeira nobre ripada, com puxador comprido de inox e fechadura digital (★★★★★, $ 3.200). Buscar "porta" mostra as portas primeiro e depois o que tem "porta" no nome ou na descrição (porta-retrato, guarda-roupa de portas).
  - Janelas (Estrutura predial, Sala de estar; na camada da parede, só nas paredes de fora; ★ e ★★ ocupam 1 tile de parede, as outras 2): basculante de ferro enferrujado, com um vidro quebrado tampado com papelão (★, $ 150), de madeira de duas folhas, com vidros quadriculados e tramela (★★, $ 350), de alumínio de correr, com duas folhas de vidro e grade de ferro (★★★, $ 800), de correr com veneziana branca e cortina de linho (★★★★, $ 1.800), ampla de madeira nobre, com bandeira, vidro inteiriço e cortina de linho (★★★★★, $ 4.000).
  - Pias de cozinha (Estrutura predial, Cozinha; bancada de 2 tiles de largura e 1 de fundo, gabinete virado para a frente; de costas aparecem os canos de PVC): de mármore sintético rachada com cortina de pano embaixo (★), de inox com gabinete de aço (★★), de granito cinza com gabinete de madeira e escorredor (★★★), de granito preto com torneira gourmet (★★★★), de quartzo branco com cuba dupla e gabinete de madeira maciça (★★★★★).
  - Máquinas de lavar (Máquinas e equipamentos, Área de serviço; 1 tile, porta ou painel virado para a frente; de costas aparecem as mangueiras): tanquinho de plástico com tampa rachada (★), lavadora branca de abertura em cima (★★), lavadora com tampa de vidro e painel digital (★★★), lava e seca de abertura frontal cinza grafite (★★★★), torre de lavadora e secadora em inox (★★★★★).
  - Tanques (Estrutura predial, Área de serviço; 1 tile, encostado na parede, com a torneira na parede; em cima, a cuba atrás e o esfregador de frisos na frente; de costas aparece a coluna ou o fundo do gabinete, com o cano): de cimento rachado com balde embaixo (★), de plástico branco com coluna (★★), de mármore sintético bege com gabinete de aço (★★★), de inox com gabinete grafite e torneira alta (★★★★), bancada de quartzo com ducha extensível preta e cesto de roupa embutido (★★★★★).
  - Banheiro (Estrutura predial, Banheiro; tudo de 1 tile, encostado na parede do fundo; de costas aparece a caixa, a parede ou o cano):
    - Vasos sanitários: sem tampa com caixa de descarga alta e cordinha (★), branco com caixa acoplada (★★), duplo acionamento com capa felpuda e tapete (★★★), compacto com ducha higiênica (★★★★), suspenso com caixa embutida na parede de pedra (★★★★★).
    - Pias do banheiro (lavatórios): presa na parede com sifão aparente (★), com coluna (★★), gabinete de MDF branco (★★★), gabinete suspenso com granito preto e cuba de apoio (★★★★), bancada de madeira maciça com cuba de mármore (★★★★★).
    - Chuveiros (com a parede de azulejo e o piso do box): elétrico com fiação exposta (★), elétrico com cortina de plástico (★★), box de vidro e 4 temperaturas (★★★), a gás com ducha redonda e nicho (★★★★), ducha de teto, parede de pedra e deck de madeira (★★★★★). O vidro do box é transparente: só aparecem o perfil e os reflexos.
  - A pia da cozinha se chama "Pia da cozinha" e a do banheiro "Pia do banheiro": buscar "pia" acha as duas.
  - As descrições completas ficam no catálogo (`packages/shared/src/furniture.ts`).
- Visual dourado ou "de luxo" de verdade fica para móveis raros, no futuro. Os de 5 estrelas comuns são confortáveis, não ostensivos.
- Layout livre numa grade isométrica, como no Habbo.
- Cada móvel ocupa N×M tiles e bloqueia o caminho do avatar.
- Camada da parede (decidido na fase 1, com o quadro; o relógio também fica nela): o quadro fica pendurado numa das duas paredes do fundo, a da direita (os tiles com y = 0) ou a da esquerda (os com x = 0). Guarda x, y e direção como os outros móveis: a direção 0 é a parede da direita e a 1 a da esquerda. Um quadro por tile de parede em cada parede (no canto cabe um em cada); os largos ocupam 2. Não conta para o piso: o avatar anda embaixo, e um móvel do chão fica na frente do quadro, desenhado por cima dele. Não sobe num tampo nem serve de base. Arrastar leva o quadro pela parede, e passar do canto leva para a outra; Girar troca de parede (o tile 3 da direita vira o 3 da esquerda), e se lá não couber avisa. Com os cômodos (decidido junto), o quadro também vai nas paredes de dentro, no lado virado para a câmera; Girar tenta primeiro a outra parede do mesmo canto e depois a do outro lado da casa. Selecionado, a faixa da parede atrás dele fica destacada. A altura em que ele fica pendurado já vem na arte.
- Pisos e paredes (decidido na fase 1): não são móveis. A sala nova tem piso de cimento queimado (liso, sem juntas: nada de piso quadriculado) e parede de reboco cru com alguns tijolos à mostra onde o reboco caiu. A reforma é um modo à parte: a casa aparece sem os móveis, o jogador escolhe um piso ou uma parede e toca nos tiles ou trechos de parede, ou arrasta o dedo por eles como um pincel (a câmera mexe com dois dedos), vendo o orçamento somar. Concluir paga tudo de uma vez; Cancelar desfaz sem custo. Tipos: piso comum, piso de banheiro, parede comum e parede de banheiro, cada um de ★ a ★★★★★. O piso tem preço por m² (1 tile = 1 m²); a parede, por trecho de 1 tile de largura. Depois de concluída a reforma, piso e parede não voltam para o inventário nem são reaproveitados: só dá para remover (numa nova reforma), o que volta ao cimento ou ao reboco sem devolver dinheiro. Na tela (decidido com os pisos e as paredes): o botão Reforma fica ao lado da Loja e do Inventário. Na reforma, a barra de baixo mostra Piso ou Parede e Comum ou Banheiro, as amostras do Remover e dos 5 níveis com o preço (por m² ou por metro), a descrição do escolhido, o orçamento (m² de piso, metros de parede, removidos, e o custo, em vermelho se o dinheiro não dá), e Cancelar e Concluir. Trocar entre Piso e Parede solta o que estava escolhido. A parede é pintada trecho por trecho: tocar na parede ou arrastar o dedo ao longo dela. As paredes de dentro também (o lado de frente; o trecho com vão é pintado em volta do vão). Com um acabamento escolhido, encostar fora do piso (ou fora das paredes, na aba da parede) move a câmera. Sem piso escolhido, um dedo move a câmera; com um piso escolhido, um dedo pinta, e encostar o segundo dedo desfaz a pincelada em andamento e vira pinça. Pôr de novo o piso que o tile já tinha não custa.
- Camada do piso (decidido na fase 1, com o tapete): o tapete fica no piso. O avatar anda por cima, e outros móveis (sofá, mesa, cadeira) ficam em cima dele; um tapete não fica em cima de outro. Ele é desenhado embaixo de tudo, até do destaque de seleção. Tocar no tapete é tocar no piso (o avatar anda); o toque longo pega o tapete, e selecionado ele só ganha o contorno dos tiles, para continuar à vista.
- Em cima de um tampo (decidido na fase 1, com o abajur): alguns móveis têm tampo (a mesa de cabeceira, a cômoda, a mesa, o rack e o balcão) e alguns itens são pequenos (o abajur, a planta, o porta-retrato, o vaso de flores, os livros, a fruteira, a TV e o micro-ondas, menos a torre quente). O item pequeno fica no chão ou em cima de um tampo, um por tile do tampo, e só um andar (nada em cima de um item que já está em cima). Arrastar o item pequeno por cima do móvel encaixa ele no tampo; arrastar para fora devolve ao chão. Mover, girar, guardar ou vender o móvel de baixo leva junto o que está em cima (vender guarda o de cima no inventário). O que está em cima não bloqueia mais nada no piso. Os móveis que tinham objetos desenhados em cima foram separados: a cabeceira e o abajur, a TV e o rack, o micro-ondas e o balcão; a cômoda e a mesa perderam os objetos de cima (porta-retrato, livros, perfume, vaso, fruteira). O que é pano ou fica no fundo (toalhinha, caminho de mesa, espelho) continua desenhado junto. Um nível pode ser diferente do tipo: ocupar outros tiles (as TVs pequenas ocupam 1 tile, as grandes 2, então num rack cabem uma TV pequena e um abajur) ou não subir num tampo (a torre quente). Tamanho: os objetos de decoração ficam em escala com os móveis, menores que o abajur (o porta-retrato tem uns 8 a 11 px de altura na arte, o vaso de flores uns 13), mesmo que a foto ou a flor fique com poucos pixels.
- Mexer (decidido na fase 1): tocar e segurar um móvel pega ele; arrastar mostra o piso verde (cabe) ou vermelho (não cabe); soltar num lugar que não cabe devolve o móvel. Com ele selecionado: Girar, Guardar e Pronto. Móveis guardados voltam pela lista "Móveis".
- Um móvel não pode ficar em cima do avatar.
- Girar (decidido na fase 1): 4 posições, 90° por vez: frente, frente girada, costas e costas girada. Cada móvel tem dois desenhos no mesmo arquivo, frente e costas (de costas, o lado de trás fica virado para a câmera: a cabeceira da cama, a serpentina da geladeira). As posições giradas são esses desenhos espelhados e trocam os eixos (uma cama 1×2 vira 2×1). Se a próxima posição não cabe, o Girar pula para a seguinte. Móvel sem desenho de costas (por exemplo, simétrico) fica só com 2 posições.

## Avatar

- Decidido com o avatar (depois das paredes livres): mesmo pixel dos móveis (uns 28 px de altura na arte, numa imagem de 15×34, com folga em cima para cabelo volumoso e chapéu), 4 direções (de frente e de costas desenhados, espelhados para o outro lado), dois corpos (homem e mulher) e roupas grátis por enquanto. Roupa paga, ou da loja premium, fica para depois.
- O visual é: corpo, tom de pele, cabelo (estilo e cor), parte de cima, parte de baixo, pés e os acessórios (chapéu, óculos, brinco, colar e relógio), cada peça com o modelo e a cor. Hoje: 6 tons de pele (na tela só "Tom 1" a "Tom 6"); cabelo careca, raspado, curto, coque, rabo de cavalo, longo e black, em preto, castanho, loiro, ruivo, grisalho e rosa; em cima camiseta, regata e manga longa; embaixo calça, bermuda e saia; nos pés tênis, bota e descalço; chapéu: nenhum, boné, gorro (de lã, com a barra canelada) e chapéu de aba; óculos: nenhum, óculos (um aro redondo em volta de cada olho, o olho aparece) e escuros (lente de 2 linhas com o aro em cima); brinco: nenhum, brinco (um ponto), gota e argola, no lóbulo da orelha, do lado da cabeça; colar: nenhum, corrente e pingente (a corrente sai dos lados do pescoço e desce em V; o pingente pendura no meio, com brilho; de costas, uma linha na nuca, que o cabelo longo cobre); relógio (no pulso do braço de perto, acompanha o andar); roupa e acessórios em 12 cores. Os acessórios combinam entre si (dá para usar todos de uma vez). Redesenhados a pedido do dono: os primeiros óculos eram só uma listra, o brinco ficava na bochecha e o colar era um V pintado na camisa. Qualquer peça serve nos dois corpos. Com chapéu, o cabelo de cima fica dentro dele (o coque e o black não furam o chapéu) e o de baixo sai por baixo da aba.
- Tela de visual (decidida com ela): botão "Visual" na barra de baixo, ao lado da Reforma. Abre um painel com a prévia do avatar (o botão Girar mostra as 4 direções) e as abas Corpo, Cabelo, Cima, Baixo, Pés e Acessórios (dentro dela, uma fileira escolhe chapéu, óculos, brinco, colar ou relógio; o chapéu saiu da aba própria para caber tudo no celular). Cada estilo e peça tem uma miniatura do próprio avatar vestindo ela; as cores são bolinhas. Muda na hora, sem confirmar (é grátis), e fica salvo no navegador. Na fase 3 vai para o servidor, com o jogador.
- Andando, o avatar vira para o lado do passo e troca de pose a cada 130 ms. Parado, fica virado para onde andou por último. O andar é humano, em 4 quadros (decidido depois da tela de visual, a pedido do dono: o primeiro andar só dobrava os joelhos, e o segundo só abria e fechava as pernas num V): contato (uma perna à frente com o calcanhar no chão, a outra atrás só com a ponta), passagem (a de trás passa com o pé levantado e a outra sustenta), contato com as pernas trocadas e a outra passagem. Os dois braços vão ao contrário das pernas no contato e ficam junto do corpo na passagem (no começo só o braço de perto balançava): o que vai para trás some atrás do tronco, o outro aparece mais. No contato o corpo desce 1 px. Na vista 3/4, a perna que vai à frente cruza na frente da outra (X) quando é a de perto da câmera, e as pernas abrem (V) quando é a de longe. A perna gira no quadril, não no joelho (também a pedido do dono): a coxa já sai inclinada logo abaixo da cintura; no contato a perna é quase uma reta, e na passagem a coxa vai à frente e a canela volta. O passo é curto e a perna inclinada não afina (ganha 1 px onde muda de coluna), para não parecer perna de pau. Os pés são isométricos: os dois apontam para onde o avatar olha (antes abriam para os lados, como pé de bailarina), e o de longe fica 1 px mais alto. De costas, o pé é reto, sem calcanhar para trás (parecia dedos atrás). Os braços passam do quadril: a mão chega ao alto da coxa (antes parava na cintura; até o meio da coxa ficou comprido demais). A mão do braço de longe fica 1 px mais alta que a do de perto, como o pé (na mesma linha, ele parecia maior). O tronco ficou 1 coluna mais fino na frente (dava impressão de barriga): o quadril passa das pernas 1 px de cada lado.
- Em partes: o avatar em pixel art (feito); a tela de visual (feita); chapéus e acessórios (feitos); sentar na cadeira e no sofá; deitar na cama.

## Economia

- **Moeda do jogo** (nome provisório: moedas): ganha jogando. Não pode ser negociada, e os móveis comprados com ela também não.
- **Moeda premium** (nome provisório: chaves): só com dinheiro real. Pode ser negociada entre jogadores, assim como os móveis comprados com ela.
- Móveis premium dão rendimento acima de 100% no imóvel.
- Sem renda offline (tendência). O tempo do jogo só passa com o jogador online.
- Compra e venda de móveis (decidido na fase 1): compra pelo preço da loja; o móvel entra no inventário, guardado. Vende de volta para a loja pela **metade do que pagou** (arredondado para baixo), da sala ou dos guardados, com um segundo toque para confirmar.
- Dinheiro do começo: **$ 100.000**, provisório, só para testar a loja.
- Dinheiro infinito (decidido para testar a casa completa, provisório): com `?dinheiro=infinito` no link, o dinheiro fica sempre em $ 999.999.999; `?dinheiro=normal` volta ao dinheiro de verdade. Sai quando a economia for para o servidor.
- Preços provisórios do fabricante 1 (moeda do jogo):
  - Cama: $ 80, $ 300, $ 600, $ 1.400, $ 2.800.
  - Geladeira: $ 200, $ 900, $ 1.900, $ 3.800, $ 7.000.
  - Fogão: $ 70, $ 400, $ 900, $ 1.800, $ 3.900.
  - Micro-ondas: $ 30, $ 250, $ 550, $ 1.100, $ 4.500 (do ★ ao ★★★★ sem o móvel embaixo, que virou o balcão).
  - Balcão: $ 10, $ 100, $ 250, $ 400, $ 1.200.
  - Guarda-roupa: $ 120, $ 450, $ 1.100, $ 2.400, $ 4.800.
  - Cômoda: $ 50, $ 250, $ 550, $ 1.250, $ 3.100 (sem os objetos de cima).
  - Mesa de cabeceira: $ 25, $ 120, $ 300, $ 700, $ 1.600 (sem os objetos de cima, que viraram itens).
  - Abajur: $ 15, $ 60, $ 150, $ 350, $ 1.200.
  - Planta: $ 10, $ 40, $ 120, $ 250, $ 600.
  - Porta-retrato: $ 5, $ 30, $ 90, $ 300, $ 800.
  - Vaso de flores: $ 5, $ 35, $ 100, $ 280, $ 700.
  - Livros: $ 5, $ 25, $ 80, $ 220, $ 900.
  - Fruteira: $ 10, $ 40, $ 110, $ 260, $ 650.
  - Quadro: $ 5, $ 40, $ 150, $ 400, $ 1.500.
  - Relógio: $ 10, $ 50, $ 180, $ 420, $ 1.300.
  - Ventilador: $ 30, $ 150, $ 300, $ 700, $ 2.800.
  - Tapete: $ 40, $ 200, $ 450, $ 1.100, $ 4.000.
  - Ar-condicionado: $ 100, $ 700, $ 1.600, $ 3.500, $ 8.000.
  - Sofá: $ 150, $ 700, $ 1.500, $ 3.200, $ 6.500.
  - Televisão: $ 40, $ 250, $ 750, $ 2.300, $ 5.500 (sem o móvel embaixo, que virou o rack).
  - Rack: $ 20, $ 150, $ 350, $ 700, $ 2.000.
  - Estante: $ 50, $ 300, $ 700, $ 1.600, $ 4.200.
  - Pia da cozinha: $ 100, $ 600, $ 1.300, $ 2.800, $ 5.500.
  - Máquina de lavar: $ 150, $ 1.100, $ 2.000, $ 3.500, $ 8.000.
  - Tanque: $ 60, $ 300, $ 700, $ 1.500, $ 3.200.
  - Vaso sanitário: $ 80, $ 350, $ 700, $ 1.500, $ 3.500.
  - Pia do banheiro: $ 60, $ 250, $ 600, $ 1.400, $ 3.000.
  - Chuveiro: $ 40, $ 250, $ 900, $ 2.200, $ 5.000.
  - Mesa: $ 60, $ 250, $ 500, $ 1.150, $ 2.300 (sem os objetos de cima).
  - Cadeira: $ 25, $ 90, $ 180, $ 450, $ 900.
- Pisos da reforma, por m² (fabricante 1):
  - Piso: $ 10 (caquinho vermelho), $ 25 (cerâmica bege), $ 60 (laminado), $ 120 (porcelanato), $ 250 (taco).
  - Piso de banheiro: $ 12 (cerâmica branca), $ 30 (antiderrapante), $ 70 (pastilhas de vidro), $ 140 (ladrilho hidráulico), $ 300 (mármore).
- Paredes da reforma, por metro (um trecho da largura de um tile):
  - Parede: $ 15 (pintura branca), $ 40 (grafiato pêssego), $ 90 (papel listrado), $ 180 (tijolinho aparente), $ 350 (lambri e parede verde).
  - Parede de banheiro: $ 20 (azulejo até a meia altura), $ 45 (azulejo até o teto), $ 100 (azulejo metrô), $ 200 (pastilhas verdes), $ 400 (mármore).

## Questões em aberto

- **[ABERTO]** Renda offline: confirmar que não terá.
- **[ABERTO]** O bônus dos móveis premium respeita o teto da região?
- **[ABERTO]** Caminho gratuito, mesmo lento, para o jogador free participar do mercado (evento ou conquista que dá um item negociável).
- **[ABERTO]** Escassez dos itens premium (edições limitadas ou sazonais), senão o mercado não tem preço.
- **[ABERTO]** Antifraude: prazo antes de poder negociar itens recém-comprados (estorno de cartão).
- **[ABERTO]** Rankings: evitar ranking de "maior império" para o pay-to-win não pesar.
- **[ABERTO]** Orientação no celular: retrato (provisório) ou paisagem.
- **[ABERTO]** Nome do jogo e das moedas.
- **[ABERTO]** Balanço dos preços com o aluguel e o dinheiro do começo (os valores de agora são para testar).
- **[ABERTO]** Nomes dos fabricantes (por enquanto "Fabricante 1").
- **[ABERTO]** Como aparece um item de um fabricante de região mais alta numa região mais baixa (o fabricante 2 na região 1): 5 estrelas, "5+" ou outra marca.
- Moderação do chat (filtro, denúncia, bloqueio) desde a primeira versão online.

## Arte

- Arte própria, sem pacotes prontos: tudo tem que combinar (decidido na fase 1).
- Padrão: cada tile tem **32×16 px**. Um móvel ocupa N×M tiles e tem uma altura em px; o tamanho da imagem sai disso.
- Paleta fixa (provisória, 33 cores, em `apps/client/src/art/palette.ts`; as 9 últimas, tons quentes de cimento, reboco e tijolo, entraram com o piso e a parede padrão). A gente ajusta junto.
- Luz sempre do mesmo lado e o mesmo contorno em tudo (decidido na fase 1, com as camas): topo mais claro, lado esquerdo médio, lado direito mais escuro; contorno escuro de 1 px em volta e onde uma peça encosta em outra.
- Fluxo (decidido na fase 1): o Claude gera a arte por código (`tools/arte`), no estilo aprovado, e o dono aprova pela prévia. O editor de móveis (com a importação de imagem) saiu do jogo depois das paredes livres: os ajustes também são por código.

## Referência visual

Mockup de rascunho (não é o design final) num canvas privado do dono do projeto: https://claude.ai/artifact/4W7cuAxfPfjFgr13C5t815
Telas: vila isométrica com balões dos inquilinos e celular do jogo; editor de móveis com teto da região; mapa de regiões.
