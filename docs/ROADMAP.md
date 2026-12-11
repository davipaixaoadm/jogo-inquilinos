# Roadmap

Princípio: cada fase termina com algo jogável no celular.

## Fase 0: fundação

- Monorepo com npm workspaces e TypeScript; lint e formatação.
- Escolher Phaser ou PixiJS com um protótipo rápido: sala isométrica 4×4, tocar para andar.
- Cloudflare Pages com preview por branch.
- Preencher a seção "Comandos" do `CLAUDE.md`.

## Fase 1: uma kitnet, single-player, sem servidor

- Sala isométrica com câmera (arrastar e pinça).
- Avatar anda por toque (pathfinding em grade).
- Primeiro móvel: cama (colocar, girar, mover, guardar). Depois os outros, um por vez.
- Arte: pacote pronto (itch.io) só para o protótipo.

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

Fase 0.
