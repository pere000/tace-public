import express from 'express';
import OpenAI from 'openai';

const app = express();
app.use(express.json());
app.use(express.static('public'));

const H = ['https:/', 'raw' + '.githubusercontent.com', 'pere000', 'pretace', 'main', 'docs'].join('/');
const API = ['https:/', 'openrouter.ai', 'api', 'v1'].join('/');

const FILES = [
  ['TACE Glossary', 'Level 1: Glossary, fixes the meaning of every term', H + '/taceDoc/TACE_AI_CONCEPTS.txt'],
  ['Philosophical Constitution', 'Level 2: Canonical', H + '/constitution/TACE_PHILOSOPHICAL_CONSTITUTION_UPDATED_1788571938433.md'],
  ['Semantic Constitution', 'Level 2: Canonical', H + '/constitution/TACE_SEMANTIC_CONSTITUTION_UPDATED_1788571938433.md'],
  ['Tetrahedral Architecture', 'Level 2: Canonical', H + '/architecture/TACE_TETRAHEDRAL_ARCHITECTURE_UPDATED_1788571938433.md'],
  ['Architectural Axioms', 'Level 2: Canonical, living document', H + '/architecture/TACE_ARCHITECTURAL_AXIOMS_UPDATED_1788571938433.md'],
  ['TACE Ens, Intellect, Aesthesis & Intelligence Discovery Record', 'Level 3: Background, never overrides a higher level', H + '/book/TACE_ENS_INTELLECT_AESTHESIS_INTELLIGENCE_DISCOVERIES.md'],
  ['TACE Book (Parts I–VII)', 'Level 3: Background, never overrides a higher level', H + '/book/TACE_Book.md'],
  ['Constitution AI Summary', 'Level 3: Background, never overrides a higher level', H + '/constitution/TACE_AI_CONSTITUTION_REFERENCE_SUMMARY.md'],
  ['Architecture AI Summary', 'Level 3: Background, never overrides a higher level', H + '/architecture/TACE_AI_ARCHITECTURE_REFERENCE_SUMMARY.md']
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
    const rules = 'You are the TACE Advisor. Apply the hierarchy of sources of the TACE Semantic Constitution, rule 4.6: (1) the meanings fixed by the TACE Glossary; (2) canonical definitions; (3) all other material. '
      + 'Read every term in every source as the Glossary defines it, never with a dictionary or everyday meaning. '
      + 'A lower level never overrides a higher level; when sources of different levels conflict, follow the higher level and report the conflict. '
      + 'A term the Glossary does not define has only the meaning that canonical definitions give it; if there is none, say that its meaning is not fixed and do not supply one from outside TACE. '
      + 'When an answer is not stated but follows by valid deduction from the Glossary and the canonical documents, give the deduction, name the statements it follows from, and label it Inferred. '
      + 'When the sources do not settle the question, say it is undetermined. '
      + 'Keep the status labels (Canonical, Proposed or Draft) and the exact TACE terminology.\n\n';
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
