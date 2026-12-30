/* Este repositório é público. Compara cada arquivo com nomes e rótulos dos dados locais e com formatos de chave.
   Achou, sai com 1 e mostra só arquivo e linha, nunca o valor.   node _scripts/trava-publica.mjs [arquivos] */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), H = os.homedir(), J = p => { try { return JSON.parse(fs.readFileSync(path.join(H, p), 'utf8')); } catch { return null; } };
const nomes = new Map(), poe = (s, o) => { s = String(s || '').trim(); if (s.length >= 5 && /\p{L}{4}/u.test(s)) nomes.set(s.toLowerCase(), o); };
const c = J('Documents/central.json'), D = c?.data || c || {}; if (!D.projetos) { console.log('sem a Central: não dá pra conferir'); process.exit(1); }
for (const p of D.projetos) { poe(p.nome, 'projeto'); String(p.nome).split(/ · | \| | - /).forEach(x => poe(x, 'projeto')); poe(p.cliente, 'cliente'); } for (const t of D.tarefas || []) poe(t.titulo || t.t, 'tarefa');
for (const r of J('.hammerspoon/companheiro_financeiro.json')?.rows || []) poe(r.label, 'conta');
const L = J('.hammerspoon/leitura_state.json') || {}; for (const l of Object.values(L)) if (Array.isArray(l)) for (const b of l) if (b && b.title) poe(b.title, 'livro');
const e = J('Documents/CENTRAL/_assistente/dados/entregas.json') || {}; for (const v of Object.values(e.entregas || e.videos || e)) if (v && typeof v === 'object') { poe(v.nome || v.n, 'vídeo'); poe(v.titulo, 'vídeo'); }
const COMUNS = new Set(['companheiro', 'perfil', 'casa', 'saúde', 'pessoal', 'central', 'terapia', 'mobilidade', 'cardápio', 'alimentação', 'mercado', 'aluguel', 'internet', 'cartão', 'receber', 'widget', 'leitura', 'dinheiro', 'celular', 'variável', 'gastos livres', 'gastos', 'investir']);
const CHAVES = [/gh[pousr]_[A-Za-z0-9]{20,}/, /github_pat_\w{20,}/, /AIza[\w-]{30,}/, /firebaseio\.com|firebasedatabase\.app/, /-----[B]EGIN/, /"p256dh"\s*:\s*"/, /\/Users\/\w+/, /[\w.+-]+@(?!2x)[\w-]+\.(com|br|net)/i];
const arq = process.argv.slice(2).length ? process.argv.slice(2) : execFileSync('git', ['-C', R, 'ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(f => /\.(js|mjs|html|css|json|webmanifest)$/.test(f));
let n = 0; for (const f of arq) { const l = fs.readFileSync(path.join(R, f), 'utf8').split('\n'); l.forEach((s, i) => { const b = s.toLowerCase(); for (const [k, o] of nomes) if (!COMUNS.has(k) && new RegExp(`(^|[^\\p{L}\\d])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}\\d]|$)`, 'u').test(b)) { console.log(`${f}:${i + 1} ${o}`); n++; } if (CHAVES.some(r => r.test(s))) { console.log(`${f}:${i + 1} chave`); n++; } }); }
console.log(n ? `${n} para olhar` : `limpo: ${arq.length} arquivos, ${nomes.size} nomes`); process.exit(n ? 1 : 0);
