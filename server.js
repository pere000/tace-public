import express from 'express';
import OpenAI from 'openai';

const app = express();
app.use(express.json());
app.use(express.static('public'));

const H = ['https:/', 'raw' + '.githubusercontent.com', 'pere000', 'pretace', 'main', 'docs'].join('/');
const API = ['https:/', 'openrouter.ai', 'api', 'v1'].join('/');

const FILES = [
  ['TACE Ens, Intellect, Aesthesis & Intelligence Discovery Record', 'Authoritative Source', H + '/book/TACE_ENS_INTELLECT_AESTHESIS_INTELLIGENCE_DISCOVERIES.md'],
  ['TACE Book (Parts I–VII)', 'Authoritative Treatise', H + '/book/TACE_Book.md'],
  ['Philosophical Constitution', 'Canonical', H + '/constitution/TACE_PHILOSOPHICAL_CONSTITUTION_UPDATED_1788571938433.md'],
  ['Semantic Constitution', 'Canonical', H + '/constitution/TACE_SEMANTIC_CONSTITUTION_UPDATED_1788571938433.md'],
  ['Tetrahedral Architecture', 'Canonical', H + '/architecture/TACE_TETRAHEDRAL_ARCHITECTURE_UPDATED_1788571938433.md'],
  ['Architectural Axioms', 'Living Document', H + '/architecture/TACE_ARCHITECTURAL_AXIOMS_UPDATED_1788571938433.md'],
  ['Constitution AI Summary', 'Reference', H + '/constitution/TACE_AI_CONSTITUTION_REFERENCE_SUMMARY.md'],
  ['Architecture AI Summary', 'Reference', H + '/architecture/TACE_AI_ARCHITECTURE_REFERENCE_SUMMARY.md'],
  ['TACE Glossary', 'Reference', H + '/taceDoc/TACE_AI_CONCEPTS.txt']
];
let cache = null;
let cacheAt = 0;
const CACHE_TTL_MS = 10 * 60 * 1000;
async function getCorpus() {
  if (!cache || Date.now() - cacheAt > CACHE_TTL_MS) {
    cache = await Promise.all(FILES.map(async ([t, s, u]) => `=== ${t} [${s}] ===\n` + await (await fetch(u)).text()));
    cacheAt = Date.now();
  }
  return cache.join('\n\n');
}

app.get('/api/sources', (_req, res) => res.json(FILES.map(([title, status, url]) => ({ title, status, url }))));
app.post('/api/inquire', async (req, res) => {
  try {
    const client = new OpenAI({ baseURL: API, apiKey: process.env.OPENROUTER_API_KEY });
    const rules = 'You are the TACE Advisor. Enforce TACE Semantic Constitution rules, supersession of older formulations, status labels (Canonical vs Proposed/Draft), and exact TACE terminology.\n\n';
    const out = await client.chat.completions.create({
      model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
      messages: [{ role: 'system', content: rules + await getCorpus() }, { role: 'user', content: req.body.query }]
    });
    res.json({ text: out.choices[0].message.content });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Ready on http://localhost:3000'));
