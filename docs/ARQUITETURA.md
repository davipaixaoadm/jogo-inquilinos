# Arquitetura (proposta)

## Visão geral

- **Cliente** (navegador, mobile first): Vite + React + TypeScript para a interface, por cima de um canvas com a cena isométrica. Motor da cena: Phaser 4 ou PixiJS 8, **decisão pendente** (protótipos prontos, ver "Motor da cena").
- **Hospedagem**: Cloudflare Pages. Cada branch gera uma URL de preview para testar no celular.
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

## Motor da cena (fase 0)

Os dois protótipos estão no cliente: sala 4×4, tocar no piso para andar. Os botões embaixo trocam o motor (ou `?motor=phaser` / `?motor=pixi` no link).

Regras, toque e câmera ficam **fora do motor** (`apps/client/src/game`). O motor só desenha, pela interface `SceneView` em `game/engines/types.ts`. Trocar de motor depois custa só esse arquivo.

Medido no build de dezembro de 2026:

|                   | Phaser 4.3                                  | PixiJS 8.23                                 |
| ----------------- | ------------------------------------------- | ------------------------------------------- |
| Download do motor | 1,55 MB (414 KB gzip)                       | ~450 KB (~130 KB gzip)                      |
| Tela retina       | precisa de ajuste (canvas maior com `zoom`) | nativo (`resolution` + `autoDensity`)       |
| Vem junto         | cenas, tweens, som, loader, física, tilemap | só renderização, loader e sprite sheets     |
| Falta             | —                                           | tweens e som (bibliotecas pequenas à parte) |

Os dois rodaram a 60 fps no Chromium em viewport de celular. Falta comparar num celular de verdade.

Recomendação: **PixiJS**. Baixa 3× menos no 4G, e a interface é React, então cenas, input e física do Phaser ficariam quase sem uso. **[ABERTO]** até o ok do dono do projeto.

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

- Cloudflare Pages ligado ao GitHub: preview por branch, produção na `main`. Configuração do projeto no painel:
  - Framework preset: nenhum. Diretório raiz: vazio (raiz do repositório).
  - Comando de build: `npm run build`. Diretório de saída: `apps/client/dist`.
  - A versão do Node vem do arquivo `.node-version`.
- Worker: integração Git da Cloudflare, para não guardar token na sessão. Alternativa: `wrangler deploy` com o token como segredo do ambiente.
