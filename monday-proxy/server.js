import 'dotenv/config';
import express from 'express';

const PORT = process.env.PORT || 8787;
const MONDAY_TOKEN = process.env.MONDAY_TOKEN;
const BOARD_ID = process.env.BOARD_ID;

if (!MONDAY_TOKEN || !/^\d+$/.test(BOARD_ID || '')) {
  console.error('Erro: defina MONDAY_TOKEN e BOARD_ID (numérico) no arquivo .env (copie .env.example para .env).');
  process.exit(1);
}

// Colunas do board de portfólio — mesmas usadas pelo dashboard (src/lib/api.ts).
const COL_IDS = [
  'date_mkw4manf',   // abertura
  'date_mktytt4s',   // conclusao
  'color_mm0gbvra',  // status
  'color_mkts64f1',  // vendor
  'color_mm0fwkv1',  // migracao
  'color_mm0fb099',  // integracao
  'portfolio_project_rag',
  'color_mm3shrr1',  // tipo
  'numeric_mm267px0',// valor
  'formula_mm29jwwc',// valor hora
  'formula_mkzn45cc',// lead time
  'portfolio_project_owner',
  'multiple_person_mkzem90n', // gp
  'color_mm0g25yq',  // estagio
  'date_mm0fdj31',   // expectativa
  'date_mm0fdte6',   // previsao fim
  'date_mm0fn7xh',   // kickoff
  'numeric_mm4bes2z',// adiamentos
];

async function mondayGQL(query) {
  const res = await fetch('https://api.monday.com/v2', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': MONDAY_TOKEN,
      'API-Version': '2024-01',
    },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  const json = await res.json();
  if (json.errors) throw new Error(json.errors.map((e) => e.message).join(', '));
  return json.data;
}

function isValidIdList(ids) {
  return Array.isArray(ids) && ids.length > 0 && ids.length <= 50 &&
    ids.every((id) => /^\d+$/.test(String(id)));
}

const app = express();
app.use(express.json());

// Só aceita chamadas sem Origin (arquivo aberto via file://) ou vindas de localhost.
// Bloqueia sites externos que tentem chamar esse servidor pelo navegador do usuário.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const isLocalFile = !origin || origin === 'null';
  const isLocalhost = origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (!isLocalFile && !isLocalhost) {
    return res.status(403).json({ error: 'Origem não permitida' });
  }
  res.setHeader('Access-Control-Allow-Origin', origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Página de itens do board de portfólio (paginado)
app.get('/api/portfolio/items', async (req, res) => {
  const cursor = req.query.cursor || null;
  const colIdsGql = COL_IDS.map((id) => `"${id}"`).join(', ');
  const query = `{
    boards(ids: [${BOARD_ID}]) {
      items_page(limit: 100 ${cursor ? `, cursor: ${JSON.stringify(cursor)}` : ''}) {
        cursor
        items {
          id
          name
          updated_at
          updates(limit: 1) { id text_body created_at creator { name } }
          column_values(ids: [${colIdsGql}]) {
            id
            text
            ... on FormulaValue { display_value }
          }
        }
      }
    }
  }`;
  try {
    const data = await mondayGQL(query);
    const page = data?.boards?.[0]?.items_page;
    if (!page) throw new Error('Resposta inesperada do monday.com');
    res.json({ items: page.items, cursor: page.cursor });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Itens vinculados (board relation) usados para achar a tarefa de Go Live
app.post('/api/portfolio/linked-golive', async (req, res) => {
  const { ids } = req.body || {};
  if (!isValidIdList(ids)) return res.status(400).json({ error: 'ids inválido (máx. 50, só números)' });
  const query = `{ items(ids: [${ids.join(',')}]) { id name
    column_values(ids: ["portfolio_project_link"]) {
      ... on BoardRelationValue { linked_items { id name board { id } } } } } }`;
  try {
    const data = await mondayGQL(query);
    res.json({ items: data.items || [] });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Datas (timeline) das tarefas de Go Live encontradas
app.post('/api/portfolio/timeline', async (req, res) => {
  const { ids } = req.body || {};
  if (!isValidIdList(ids)) return res.status(400).json({ error: 'ids inválido (máx. 50, só números)' });
  const query = `{ items(ids: [${ids.join(',')}]) { id name
    column_values { id type text ... on TimelineValue { from to } } } }`;
  try {
    const data = await mondayGQL(query);
    res.json({ items: data.items || [] });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Proxy monday.com rodando em http://localhost:${PORT} (acessível só desta máquina)`);
});
