# Arquitetura (proposta)

## Visão geral

- **Cliente** (navegador, mobile first): Vite + React + TypeScript para a interface, por cima de um canvas com a cena isométrica. Motor da cena: Phaser 3 (recomendado) ou PixiJS, **decidir na fase 0** com um protótipo.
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

## Estrutura do repositório (proposta)

```
apps/client      Vite + React + TS + motor da cena
apps/server      Worker + Durable Objects (wrangler)
packages/shared  tipos, protocolo de mensagens e regras do jogo usadas no cliente e no servidor
docs/
```

## Deploy

- Cloudflare Pages ligado ao GitHub: preview por branch, produção na `main`.
- Worker: integração Git da Cloudflare, para não guardar token na sessão. Alternativa: `wrangler deploy` com o token como segredo do ambiente.
