# Painel de Implantações

Dashboard para acompanhar um portfólio de projetos de implantação: KPIs do período com comparação mês a mês, evolução dos projetos ativos, previsão de entregas, cronograma (Gantt) por responsável, calendário de Go Live e cartões de cada projeto com status de prazo.

Nasceu como ferramenta interna, lendo os projetos de um board do monday.com. Esta versão roda por padrão com **dados fictícios** gerados no navegador. Empresas, pessoas e plataformas são inventadas, e as datas são relativas a hoje, então o painel sempre parece atual.

![Visão geral do painel](docs/screenshot.png)

## Stack

React 19 · TypeScript · Vite · TanStack Query · Chart.js · Vitest · Node.js e Express (proxy do monday.com)

## Destaques

- **Regras de negócio isoladas e testadas:** KPIs, filtros de período, Gantt, calendário e agrupamentos ficam em `src/lib` como funções puras, cobertas por 134 testes.
- **Duas fontes de dados, a mesma interface:** `demo` (padrão) gera um portfólio fictício determinístico; `monday` busca os itens do board via GraphQL, com paginação e busca em lotes das tarefas de Go Live.
- **Token fora do navegador:** no modo `monday`, um proxy local guarda o token, expõe só as três operações usadas pelo painel e recusa chamadas de outras origens.

| Cronograma | Calendário de Go Live |
| --- | --- |
| ![Cronograma por implantador](docs/cronograma.png) | ![Calendário de Go Live](docs/calendario.png) |

## Rodando localmente

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`, com os dados fictícios.

| Comando | Faz |
| --- | --- |
| `npm test` | Testes unitários (Vitest) |
| `npm run lint` | Lint (oxlint) |
| `npm run build` | Verificação de tipos e build de produção |

## Usando com um board do monday.com

1. No `monday-proxy/`, copie o `.env.example` para `.env` e preencha `MONDAY_TOKEN` e `BOARD_ID`. Depois rode `npm install` e `npm start`.
2. Na raiz, crie um `.env.local` com:

   ```env
   VITE_DATA_SOURCE=monday
   # Opcional: link dos cartões para o item no monday ({id} vira o id do item)
   VITE_MONDAY_ITEM_URL=https://suaconta.monday.com/boards/123/pulses/{id}
   ```

3. Rode `npm run dev`.

Os ids das colunas do board estão em `src/lib/api.ts` e `monday-proxy/server.js`. Ajuste-os para o seu board.

## Estrutura

```text
src/lib/          regras de negócio (funções puras) e os testes delas
src/lib/demoData  gerador do portfólio fictício
src/lib/api.ts    leitura do monday.com via proxy
src/components/   gráficos, cartões, Gantt e calendário
monday-proxy/     servidor local que guarda o token do monday.com
```
