# Roadmap

Princípio: cada fase termina com algo jogável no celular.

## Fase 0: fundação (concluída)

- [x] Monorepo com npm workspaces e TypeScript; lint e formatação.
- [x] Protótipo: sala isométrica 4×4, tocar para andar.
- [x] Escolher o motor: PixiJS (ver `docs/ARQUITETURA.md`, "Motor da cena").
- [x] Deploy na Cloudflare com preview por branch (Worker com arquivos estáticos, ligado ao GitHub).
- [x] Preencher a seção "Comandos" do `CLAUDE.md`.

## Fase 1: uma kitnet, single-player, sem servidor

- [x] Câmera: arrastar para mover, pinça para zoom, sala sempre na tela.
- [x] Kitnet 6×8 e avatar andando por pathfinding (A*), desviando de tiles bloqueados.
- [x] Editor de móveis básico: tiles ocupados, altura, guia isométrica, lápis, borracha, balde, conta-gotas, paleta fixa, desfazer, exportar.
- [x] Editor: importar uma imagem de base (gerada por IA), reduzir e trocar pelas cores da paleta.
- [x] Primeiro móvel no jogo: cama provisória no quarto (uma girada), bloqueando o caminho e na ordem certa com o avatar.
- [x] Colocar, girar, mover e guardar móveis pelo toque; layout salvo no navegador.
- [x] Cama em 5 níveis (1 a 5 estrelas), arte gerada por código; estrelas na interface.
- [x] Geladeira em 5 níveis (do frigobar velho à side by side).
- [x] Móveis de costas: Girar com 4 posições (camas e geladeiras).
- [x] Editor de móveis: frente e costas.
- [x] Fogão em 5 níveis (do fogareiro no caixote ao fogão de indução), com frente e costas.
- [x] Catálogo organizado: nome, descrição, categoria, status, local e fabricante.
- [x] Loja (catálogo com foto e preço) e inventário; comprar e vender pela metade do preço; dinheiro de teste ($ 100.000, no navegador até a fase 3).
- [x] Mesa e cadeira em 5 níveis, em conjuntos (a mesa gira em 2 posições).
- [x] Guarda-roupa em 5 níveis (do TNT ao de madeira maciça), 2 tiles de largura.
- [x] Sofá de 2 lugares em 5 níveis (do courino descascando ao couro caramelo).
- [x] Pia da cozinha em 5 níveis (da cortina de pano ao quartzo), primeira da categoria Estrutura predial.
- [x] Banheiro em 5 níveis: vaso sanitário, pia do banheiro e chuveiro (do fio exposto ao box com ducha de teto).
- [x] Televisão em 5 níveis, com o móvel embaixo (da TV de tubo na tábua com tijolos à OLED no painel ripado).
- [x] Cômoda em 5 níveis (do gaveteiro de plástico à de madeira maciça com espelho).
- [x] Mesa de cabeceira em 5 níveis (do caixote de feira à de mármore com abajur de cristal), em conjunto com a cômoda.
- [x] Máquina de lavar em 5 níveis (do tanquinho à torre de lavadora e secadora), no novo local Área de serviço.
- [x] Micro-ondas em 5 níveis, com o móvel embaixo (do banquinho de plástico à torre quente).
- [x] Estante em 5 níveis, 2 tiles de largura (da estante de aço enferrujada à biblioteca com portas de vidro).
- [x] Tanque em 5 níveis, na Área de serviço com a máquina de lavar (do cimento rachado com balde à bancada de quartzo).
- [x] Ar-condicionado em 5 níveis, sempre no chão (do ar de janela no caixote à torre preta com LED).
- [x] Tapete em 5 níveis, 2×3 tiles, na nova camada do piso: o avatar anda por cima e os móveis ficam em cima (do retalho desbotado ao persa de seda).
- [x] Ventilador em 5 níveis (do ventilador de mesa no banquinho ao sem pás, de anel).
- [x] Itens em cima de um tampo: abajur em 5 níveis em cima da mesa de cabeceira (que perdeu os objetos desenhados juntos).
- [x] TV separada do rack: rack novo em 5 níveis, com tampo, e a TV vira item pequeno (as de tubo e a de 32" ocupam 1 tile).
- [x] Micro-ondas separado do balcão: balcão novo em 5 níveis, com tampo, e o micro-ondas ★ a ★★★★ vira item pequeno (a torre quente ★★★★★ continua um móvel só).
- [x] Cômoda sem os objetos de cima (porta-retrato, abajur, livros, perfume), com tampo; a toalhinha e o espelho ficam.
- [x] Mesa sem os objetos de cima (vaso e fruteira), com tampo.
- [x] Planta em 5 níveis, item pequeno para os tampos (da espada-de-são-jorge na lata à orquídea no cachepô).
- [x] Porta-retrato em 5 níveis, item pequeno (da moldura de plástico rachada à de prata com foto de casamento), na escala dos móveis (menor que o abajur).
- [x] Vaso de flores em 5 níveis, item pequeno (da garrafa PET com flores de plástico ao de porcelana com rosas).
- [x] Fruteira em 5 níveis, item pequeno (da bacia de plástico com bananas passadas à de cristal com abacaxi).
- [x] Livros em 5 níveis, item pequeno (das revistas amarradas com barbante à enciclopédia de couro).
- [x] Camada da parede e quadro em 5 níveis (do pôster com fita crepe à pintura a óleo com luz de galeria).
- [x] Relógio de parede em 5 níveis (do de plástico de brinde ao de pêndulo antigo).
- [x] Piso de cimento queimado e parede de reboco com tijolos à mostra como padrão, desenhados de texturas (sem o piso quadriculado).
- [x] Reforma: modo sem os móveis, pisos comum e de banheiro em 5 níveis, preço por m², paga ao concluir.
- [x] Reforma: paredes comum e de banheiro em 5 níveis, preço por metro de parede.
- [x] Kitnet com cômodos: planta fixa de 8×7 (quarto, banheiro, sala, cozinha americana e área de serviço), paredes de dentro que abaixam quando tampam o cômodo do avatar e botão para baixar todas.
- [x] Portas em 5 níveis, nos vãos da planta, que abrem sozinhas quando o avatar passa; porta de entrada na parede de fora (o avatar chega por ela).
- [x] Janelas em 5 níveis, nas paredes de fora, com a rua aparecendo pelo vidro.
- [x] Paredes com espessura (só no desenho): 1/4 de tile nas de fora e 1/8 nas de dentro, com topo, pontas e batente dos vãos.
- [x] Kitnet maior, de 10×8, para caber um de cada móvel ★★★★★ sem aperto (vãos nas pontas das paredes, corredorzinho para o quarto e o banheiro).
- [x] Destacar o cômodo do avatar: baixam todas as paredes que tampam ele na tela, os outros cômodos escurecem e os móveis deles que tampam somem.
- [x] Paredes livres na reforma (aba Obra, paga): levantar e derrubar paredes de dentro, abrir e fechar vãos, mudar a entrada de lugar.
- [x] Sem o editor de móveis (a arte é toda por código) e sem o botão "Baixar paredes" (o destaque do cômodo basta).
- [x] Tocar na porta (ou no vão) de uma parede de dentro leva o avatar para o outro cômodo, até o tile da porta.
- [x] Avatar em pixel art, no pixel dos móveis: homem e mulher, pele, cabelo e roupa básica, parado e andando nas 4 direções.
- [x] Tela de visual (grátis): corpo, pele, cabelo, parte de cima, parte de baixo e pés, com mais cabelos, peças e cores.
- [x] Chapéus: boné, gorro e chapéu de aba, em 12 cores, por cima do cabelo.
- [x] Acessórios: óculos (e escuros), brinco (e argola), colar e relógio, em 12 cores, numa aba Acessórios junto com o chapéu.
- [x] Sentar na cadeira e no sofá: tocar no assento leva o avatar até ele, virado para a frente do móvel.
- [x] Deitar na cama: tocar na cama leva o avatar até ela, e ele deita coberto, com a cabeça no travesseiro e o corpo marcado na coberta.
- [ ] Próximos móveis, um por vez, cada um em 5 níveis.
- [ ] Arte e descrições dos outros fabricantes (regiões 2 em diante).

## Fase 2: gestão local

- Inquilino NPC, aluguel por tempo jogado, demandas de manutenção.
- Celular do jogo: demandas, candidatos, opiniões.
- Teto da região e valorização pela qualidade dos móveis.

## Fase 3: online

- Firebase Auth e Worker validando o token.
- `RoomDO` com WebSocket e hibernação: visitas, presença, chat, movimento.
- `PlayerDO`: economia passa para o servidor.

## Fase 4: expansão e equipe

- Comprar o imóvel ao lado, segunda região, técnicos e cobradores.

## Fase 5: moeda premium e mercado

- Só depois que o jogo estiver divertido. Pagamento, `MarketDO`, antifraude.

## Próximo passo

Fase 1: próximos móveis, um por vez (a escolher).
