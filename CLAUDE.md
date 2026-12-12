# Jogo de inquilinos (nome provisório)

Jogo 2D em pixel art isométrica que roda no navegador (launcher depois). Mistura **Rent Please** (gestão de inquilinos e império imobiliário) com **Habbo** (salas, avatares, móveis e liberdade para montar o layout). Online, com duas moedas.

## Como trabalhamos

- Dev solo (experiência em React e Firebase), desenvolvendo com IA. Responda sempre em **português do Brasil**.
- As sessões rodam na nuvem (Claude Code on the web) e são usadas tanto pelo celular quanto pelo computador. Mensagens curtas e fáceis de ler no celular.
- **Incremental.** Nada de design definitivo de primeira. Construímos peça por peça ("móvel por móvel"): uma mecânica ou um móvel por vez, sempre testável, em PRs pequenos.
- O Claude mescla o próprio PR quando a parte está pronta: `npm run check` passando, teste no navegador feito e o build da Cloudflare com sucesso. Depois reinicia o branch a partir do main para a próxima parte.
- Antes de decisões grandes (biblioteca, modelo de dados, protocolo), proponha 2 ou 3 opções curtas e espere o ok.
- Quando uma decisão for tomada, registre em `docs/GDD.md` ou `docs/ARQUITETURA.md`.

## Prioridade: mobile first

- Alvo principal: celular em retrato (referência 390×844). Desktop se adapta depois.
- Toque: tocar no piso para andar, arrastar para mover a câmera, pinça para zoom, toque longo para pegar e mover um móvel.
- Alvos de toque com no mínimo 44 px. Interface em painéis que sobem de baixo (bottom sheet). O "celular do proprietário" do jogo é o painel principal.
- Nada que dependa de hover ou teclado. Teste sempre em viewport de celular.

## Regras que não mudam

- Tudo em planos gratuitos **sem cartão de crédito**: Cloudflare (Workers com arquivos estáticos, Durable Objects) e Firebase Auth (plano Spark). Não sugira serviços que exigem cartão.
- O servidor é a autoridade da economia. O cliente nunca decide dinheiro, aluguel ou compra.
- Sem loop ou tick no servidor. Tudo acontece por evento (ver `docs/ARQUITETURA.md`).
- Grave no banco só eventos de economia e o layout dos móveis, nunca cada passo do avatar.

## Documentos

- `docs/GDD.md`: regras do jogo, decisões de design e questões em aberto
- `docs/ARQUITETURA.md`: stack, limites do plano grátis, regras do servidor
- `docs/ROADMAP.md`: fases e próximo passo

## Comandos

Node 22 (ver `.node-version`). Tudo roda na raiz do repositório:

- `npm install`: instala todos os pacotes (npm workspaces).
- `npm run dev`: cliente em modo dev (Vite, aberto na rede local). O editor de móveis fica em `/editor.html`.
- `npm run build`: build do cliente em `apps/client/dist`. `npm run preview` serve o build.
- `npm test`: testes (Vitest). `npm run test:watch` para modo contínuo.
- `npm run typecheck`: TypeScript em todos os pacotes.
- `npm run lint`: ESLint. `npm run format`: Prettier (`format:check` só confere).
- `npm run check`: lint, formatação, tipos e testes. Rode antes de cada commit.
- `python3 tools/arte/camas.py` (ou `geladeiras.py`, `fogoes.py`, `mesas.py`, `guarda_roupas.py`, `sofas.py`, `pias.py`, `banheiro.py`, `tvs.py`, `comodas.py`, `cabeceiras.py`, `lavadoras.py`, `micro_ondas.py`, `estantes.py`, `tanques.py`, `ar_condicionado.py`, `tapetes.py`, `ventiladores.py`, `abajures.py`, `racks.py`, `balcoes.py`, `plantas.py`, `porta_retratos.py`, `vasos_flores.py`, `fruteiras.py`, `livros.py`, `quadros.py`, `relogios.py`, `portas.py`, `janelas.py`, `superficies.py` para pisos e paredes): regenera a arte de uma categoria de móveis (arte dos móveis é gerada por código, ver `docs/ARQUITETURA.md`).
- Servidor local: ainda não existe. Entra na fase 3, com `wrangler dev`.

Para testar no navegador da sessão: `npm run build`, `npm run preview` e Playwright com viewport de celular.
