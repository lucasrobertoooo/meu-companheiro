/* A ponte: a página é a mesma do computador; aqui ela conversa pelo repositório privado, com o token guardado no aparelho.
   Só textContent. Nenhum dado pessoal neste arquivo. */
'use strict';
window.__cel = 1;
const CK = { cfg: 'companheiro.sync.cfg', fila: 'companheiro_fila_eventos', ult: 'quadro.ultimo', pend: 'quadro.pendentes', abri: 'quadro.abri' };
const P = { espera: {}, primeiro: [], q: null, etag: null, ate: 0, t: 0, indo: 0, drena: 0, erro: '', foi: {}, junta: 0 };
const lerL = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const poeL = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const lista = k => { const v = lerL(k, []); return Array.isArray(v) ? v : []; };
const cfgC = () => { const c = lerL(CK.cfg, null); return c && c.repo && c.pat ? c : null; };
const uid = () => crypto.randomUUID ? crypto.randomUUID() : 'e-' + Date.now() + '-' + Math.random().toString(16).slice(2);
const diaC = t => { const d = new Date((t || Date.now()) - 144e5), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const API = window.__api || 'https://api.github.com';
function api(cam, o = {}) {
  const c = cfgC(), ac = new AbortController(), t = setTimeout(() => ac.abort(), 20000);
  return fetch(`${API}/repos/${c.repo}/contents/${cam}`, { cache: 'no-store', signal: ac.signal, ...o, headers: { Authorization: `Bearer ${c.pat}`, Accept: 'application/vnd.github.raw+json', ...(o.headers || {}) } }).finally(() => clearTimeout(t));
}

/* ---------- ida: a mesma fila do app antigo, guardada antes de enviar ---------- */
/* 403 tambem e limite de uso do GitHub: esse passa sozinho */
const semAcesso = r => r.status === 401 || r.status === 403 && !r.headers.get('retry-after') && r.headers.get('x-ratelimit-remaining') !== '0';
async function manda1(e) {
  const r = await api(`inbox/${e.id}.json`, { method: 'PUT', headers: { Accept: 'application/vnd.github+json' }, body: JSON.stringify({ message: 'evt ' + e.type, content: btoa(unescape(encodeURIComponent(JSON.stringify(e)))), branch: 'main' }) });
  if (r.ok || r.status === 422) return 1;
  if (semAcesso(r)) { P.erro = 'token'; return 0; } if (r.status === 403) return 0;
  if (r.status >= 400 && r.status < 500 && ![404, 408, 409, 429].includes(r.status)) return -1;
  return 0;
}
async function drena() {
  if (P.drena || !cfgC()) return; P.drena = 1; let volta = 0;
  try {
    for (let e; (e = lista(CK.fila)[0]);) {
      let r = 0; try { r = await manda1(e); } catch (x) { r = 0; }
      if (!r) { volta = 1; break; }
      poeL(CK.fila, lista(CK.fila).filter(x => x.id !== e.id)); P.ate = Date.now() + 9e4; if (P.erro === 'token') P.erro = '';
      if (r < 0) { tiraPend(e.n); fim(e.n, { resp: { q: 'a', t: 'Esse pedido não foi aceito. Nada foi alterado.' } }); }
    }
  } finally { P.drena = 0; faixa(); ritmo(); }
  if (volta && navigator.onLine !== false && P.erro !== 'token') setTimeout(drena, 4000);
}
function evento(o) { const id = uid(), e = { ...o, id, ts: Math.floor(Date.now() / 1000), seq: Date.now(), date: diaC(), source: 'mobile', v: 1 }; const f = lista(CK.fila); if (f.length >= 200) return null; f.push(e); return poeL(CK.fila, f) ? e : null; }
const tiraPend = n => poeL(CK.pend, lista(CK.pend).filter(x => x.n !== n));
function pedido(p, pn, tipo) {
  const n = 'c-' + uid(), limpo = {}; for (const k of ['op', 'txt', 'atos', 'id', 'ctx', 'novo', 'rotulo', 'conversa']) if (p[k] !== undefined) limpo[k] = p[k];
  const e = evento({ type: 'quadro.pedido', n, em: Date.now(), p: limpo }); if (!e) return null;
  poeL(CK.pend, [...lista(CK.pend), { n, p: limpo, at: Date.now(), tipo }].slice(-80)); P.espera[n] = { pn, tipo, at: Date.now() }; P.ate = Date.now() + 9e4; drena().then(() => setTimeout(puxa, 2500)); ritmo(); return n;
}

/* ---------- volta ---------- */
async function puxa() {
  if (P.indo) return; if (!cfgC()) { faixa(); return; } P.indo = 1;
  try {
    const r = await api('quadro.json?ref=quadro', { headers: P.etag ? { 'If-None-Match': P.etag } : {} });
    if (semAcesso(r)) P.erro = 'token'; else if (r.status === 404) P.erro = 'vazio';
    else if (r.ok) { const q = JSON.parse(await r.text()); if (q && q.tela && q.tela.un) { P.etag = r.headers.get('ETag'); P.erro = ''; chegou(q); poeL(CK.ult, q); } }
    else if (r.status === 304) P.erro = '';
  } catch (e) { if (!P.erro) P.erro = 'rede'; }
  P.indo = 0; vence(); faixa(); ritmo(); if (!P.erro && lista(CK.fila).length) drena();
}
function ritmo() { clearTimeout(P.t); if (document.hidden) return; P.t = setTimeout(puxa, Date.now() < P.ate ? 3000 : 25000); }
/* o Mac nao respondeu a tempo: solta a pagina; o pedido continua guardado e a resposta ainda entra */
function vence() { for (const [n, e] of Object.entries(P.espera)) if (e.tipo === 'espera' && Date.now() - e.at > 9e4) { delete P.espera[n]; const x = lista(CK.pend).find(y => y.n === n), op = x && x.p.op; if (op === 'organiza' || op === 'rascunha') { tiraPend(n); falhou(e.pn); } else if (op === 'comida') { tiraPend(n); solta(e.pn, { semComida: 1 }); } else { const z = espera[e.pn]; delete espera[e.pn]; if (z) { S.mudo = null; aviso2(macLonge() ? 'Guardei. Quando o Mac acordar, eu cuido.' : 'Guardei. A resposta aparece aqui quando o Mac terminar.'); } } } }
const solta = (pn, o) => { if (espera[pn]) window.__rx({ ...(P.q ? monta() : T || {}), ok: true, ...o, n: pn }); };
const aviso2 = t => { S.dz = { t }; if (S.view === 'conv') S.mudo = t; desenha(); };
function chegou(q) {
  const velho = P.q; P.q = q; const rs = q.respostas || {}, prontos = [];
  for (const x of lista(CK.pend)) { const r = rs[x.n]; if (r && r.fim) { prontos.push([x, r]); tiraPend(x.n); } else if (r && P.espera[x.n]) { P.espera[x.n].at = Date.now(); P.ate = Date.now() + 9e4; } else if (Date.now() - x.at > 14 * 864e5) tiraPend(x.n); }
  for (const pn of P.primeiro.splice(0)) solta(pn, {});
  if (velho && T) mostra(); else if (!T) { T = monta(); desenha(); }
  for (const [x, r] of prontos) fim(x.n, r);
  const meio = Object.entries(rs).some(([n, r]) => !r.fim && P.espera[n]); if (meio && S.view === 'conv') { S.mudo = 'Pensando…'; desenha(); }
}
/* nao redesenha por cima de quem esta escrevendo: o teclado do telefone fecharia */
const escrevendo = () => { const a = document.activeElement; return a && /^(TEXTAREA|INPUT)$/.test(a.tagName) && (a.value || a !== inp); };
function mostra() { T = monta(); if (escrevendo()) P.junta = 1; else desenha(); }
document.addEventListener('focusout', () => setTimeout(() => { if (P.junta && !escrevendo()) { P.junta = 0; desenha(); } }, 60));
function fim(n, r) {
  const e = P.espera[n]; delete P.espera[n]; const o = { resp: r.resp, ctx: r.ctx, abre: r.abre, fecha: r.fecha, desfeito: r.desfeito, org: r.org, rasc: r.rasc, semComida: r.semComida };
  T = P.q ? monta() : T; if (!e) { desenha(); return; }
  if (e.tipo === 'espera') { solta(e.pn, o); return; }
  const p = r.resp || {}, l = p.recs || [], a = l[0]; if (p.pend) { S.resp = p; if (r.ctx) S.ctx = r.ctx; }
  S.dz = l.length > 1 ? { l, t: p.t } : a && !p.t ? { t: a.txt, id: a.pode && a.id } : p.t ? { t: (a ? a.txt + ' ' : '') + p.t, id: a && a.pode && a.id } : null;
  if (escrevendo()) P.junta = 1; else desenha(); clearTimeout(S.dzT); S.dzT = setTimeout(() => { S.dz = null; if (!escrevendo()) desenha(); }, 9000);
}

/* ---------- a tela do Mac, com o que ainda nao foi confirmado por cima ---------- */
const fora1 = (l, f) => { const i = l.findIndex(f); return i < 0 ? null : l.splice(i, 1)[0]; };
function monta() {
  const q = P.q, t = JSON.parse(JSON.stringify(q.tela)), u = t.un, semV = o => !(o && (o.faz === 'trecho'));
  for (const v of Object.values(t.vs || {})) { delete v.clipe; delete v.clipe2; delete v.audio; v.b = (v.b || []).filter(semV); }
  (t.log || []).forEach(m => { if (m.ops) m.ops = m.ops.filter(semV); }); t.ts = Date.now(); t.dia = diaL();
  if (diaC(q.pub * 1000) !== diaC()) {   /* o Mac ainda nao acordou hoje: o corpo de ontem nao vale */
    u.corpo.forEach(c => { c.p = 0; c.s = c.k === 'agua' ? '0,0' + (c.s.match(/ de .*/) || [''])[0] : 'hoje'; const k = { rem: 'remedio', pel: 'pelvico', tre: 'treino' }[c.k]; if (k) c.a = { k, a: { done: true } }; if (c.k === 'pel') c.s = '0 de 2'; }); u.habitos.forEach(h => { h.f = false; }); u.livros.forEach(b => { b.hoje = false; });
    u.comida = undefined; u.fecho = null; u.fechado = false; u.leve = false; u.davez = null; u.descanso = false; u.voz = 'O Mac ainda não acordou hoje. O que você tocar fica guardado.';
  }
  /* manha ou noite pela hora do aparelho: a tela pode ter vindo antes */
  const pl = u.corpo.find(c => c.k === 'pele'), h = new Date().getHours(), tr = h >= 4 && h < 15 ? 'am' : 'pm'; if (pl && !window.__teste && (pl.a.a.r !== tr || pl.s === 'hoje')) { pl.p = 0; pl.a = { k: 'pele', a: { r: tr, done: true } }; pl.s = tr === 'am' ? 'manhã' : 'noite'; }
  for (const x of lista(CK.pend)) { if ((q.respostas || {})[x.n]?.fim) continue; if (x.p.op === 'fala') t.log.push({ q: 'e', t: x.p.txt, ts: x.at }); else if (x.p.op === 'ato' && x.tipo === 'toque') for (const a of x.p.atos || []) try { aplica(t, a, x.at); } catch (e) {} }
  return t;
}
function some(t, id) { const u = t.un; for (const [pid, l] of Object.entries(u.tarefas || {})) if (fora1(l, x => x.id === id)) { const p = u.projs.find(y => y.id === pid); if (p && p.ab) p.ab--; } if (u.agora && u.agora.id === id) { u.agora = null; u.voz = 'Feito. A próxima chega já.'; } if (u.fecho) { u.fecho.ops = u.fecho.ops.filter(o => o.id !== id); if (u.fecho.am && u.fecho.am.id === id) u.fecho.am = u.fecho.ops[0] || null; } }
function aplica(t, a, at) {
  const u = t.un, hoje = diaC(at) === diaC();
  if (a.t === 'mac') for (const { k, a: x = {} } of a.c || []) {
    if (['agua', 'remedio', 'pelvico', 'treino', 'pele'].includes(k)) { const c = hoje && u.corpo.find(z => z.a.k === k); if (!c) continue;
      if (k === 'agua') { const m = c.s.match(/^([\d,]+) de ([\d,]+)/); if (m) { const f = s => parseFloat(s.replace(',', '.')), n = f(m[1]) + .7; c.p = Math.min(1, n / f(m[2])); c.s = n.toFixed(1).replace('.', ',') + ' de ' + m[2] + ' L'; } }
      else if (k === 'pelvico') { const m = c.s.match(/^(\d+) de (\d+)/); if (m && +m[1] < +m[2]) { c.p = (+m[1] + 1) / m[2]; c.s = `${+m[1] + 1} de ${m[2]}`; } }
      else { if (k === 'pele' && x.r && c.a.a.r && x.r !== c.a.a.r) continue; const f = x.done !== false; c.p = f ? 1 : 0; c.s = f ? 'feito' : 'hoje'; c.a.a.done = !f; } }
    else if (k === 'habito') { const h = hoje && u.habitos.find(z => z.id === x.id); if (h) h.f = x.done !== false; }
    else if (k === 'conta') fora1(u.contas, z => z.id === x.id); else if (k === 'notafora') fora1(u.notas, z => z.id === x.id); else if (k === 'ouvi') fora1(u.musicas, z => z.id === x.id); else if (k === 'gastofora' && u.gastos) fora1(u.gastos.l, z => z.id === x.id);
    else if (k === 'notamais') { const z = u.notas.find(y => y.id === x.id); if (z) z.corpo = (z.corpo || z.t) + '\n' + x.txt; } else if (k === 'pagina') { const b = u.livros.find(z => z.id === x.id); if (b) { b.at = x.p; b.hoje = hoje; } } else if (k === 'li') { const b = u.livros.find(z => z.id === x.id); if (b) b.hoje = hoje; } else if (k === 'silencio') u.quieto = !!x.on; }
  else if (a.t === 'tarefafeita' || a.t === 'tguarda' || a.t === 'tdata' && a.d) some(t, a.id);
  else if (a.t === 'lembfeito' || a.t === 'lembadia') fora1(t.lemb, z => z.id === a.id);
  else if (a.t === 'estado' && hoje) u.leve = a.m === 'leve'; else if (a.t === 'fechadia' && hoje) { u.fechado = true; u.fecho = null; u.voz = 'Dia fechado.'; }
  else if (a.t === 'amanhae' && u.fecho) { const o = u.fecho.ops.find(z => z.id === a.id); if (o) u.fecho.am = o; }
  else if (a.t === 'dieta' && u.comida) for (const c of a.acoes || []) { if (c.tipo === 'plano') { const r = u.comida.refs.find(z => z.k === c.k); if (r && (c.quem || []).includes('L') && !r.f) { r.f = true; u.comida.p += r.p; } if (r && (c.quem || []).includes('P')) r.pri = true; } else if (c.tipo === 'comprou') fora1(u.comida.compras, z => z.id === c.id && z.m === c.m); }
}

/* ---------- o que a pagina pede ---------- */
const macLonge = () => !P.q || Date.now() / 1000 - P.q.pub > 7200;
const dm = (n, b) => { const d = new Date(b || Date.now()); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function abreTela(x) { if (x === 'cardapio') { const l = P.q && P.q.links && P.q.links.cardapio; if (/^https:\/\//.test(l || '')) window.open(l, '_blank', 'noopener'); } else location.href = './antigo.html' + (x === 'financeiro' ? '#fin' : ''); }
function procura(t) {
  const lp = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), w = lp(t).trim(), u = U(), o = []; if (w.length < 2) return o; const tem = (...a) => a.some(s => lp(s).includes(w));
  for (const p of u.projs) for (const x of u.tarefas[p.id] || []) if (tem(x.t)) o.push({ t: x.t, k: p.n, tarefa: x.id });
  T.lemb.forEach(x => tem(x.txt) && o.push({ t: x.txt, k: 'lembrete' })); u.notas.forEach(x => tem(x.t, x.corpo) && o.push({ t: x.t, k: 'nota', ir: 'not', nota: x.id }));
  [...u.livros, ...u.quero].forEach(x => tem(x.t, x.au) && o.push({ t: x.t, k: 'livro', ir: 'lei' })); u.contas.forEach(x => tem(x.t) && o.push({ t: x.t, k: 'conta', ir: 'din' })); u.musicas.forEach(x => tem(x.t, x.a) && o.push({ t: x.t, k: 'música', ir: 'hab' }));
  for (const [v, x] of Object.entries(T.vs)) if (tem(x.n)) o.push({ t: x.n, k: 'vídeo', v }); return o;
}
function pede1(pn, p) {
  if (espera[pn]) clearTimeout(espera[pn].tm); const ja = o => setTimeout(() => solta(pn, o), 0), diz = t => setTimeout(() => { S.mudo = t; desenha(); }, 0);
  if (p.op === 'tela') { if (P.q) { ja({}); if (Date.now() - (P.vi || 0) > 3000) { P.vi = Date.now(); puxa(); } } else { P.primeiro.push(pn); puxa(); } return; }
  if (p.op === 'busca') { setTimeout(() => window.__rx({ ok: true, n: pn, busca: procura(p.q), q: p.q }), 0); return; }
  if (!cfgC() || !P.q) { setTimeout(() => { delete espera[pn]; FT.length = 0; S.pc = S.po = 0; faixa(); desenha(); }, 0); return; }
  if (p.op === 'comida') { const c = U().comida, velha = !c || Date.now() - (c.ts || 0) > 18e5; if (c) { if (velha && Date.now() - (P.com || 0) > 6e5) { P.com = Date.now(); pedido(p, null, 'mudo'); } ja({}); } else if (!pedido(p, pn, 'espera')) ja({ semComida: 1 }); return; }
  const a = (p.atos || [])[0] || {}, c = a.t === 'mac' && (a.c || [])[0] || {};
  if (p.op === 'ato' && c.k === 'abre') { ja({ resp: {} }); abreTela((c.a || {}).x); return; }
  if (p.op === 'ato' && !('conversa' in p)) {
    if (a.t === 'tdata' && !a.d) { const s = new Date().getDay(), sx = (5 - s + 7) % 7 || 7; ja({ resp: { t: 'Pra quando?', pend: { ops: [['Amanhã', 1], sx > 1 ? ['Sexta', sx] : null, ['Segunda', (8 - s) % 7 || 7]].filter(Boolean).filter((o, i, l) => l.findIndex(z => z[1] === o[1]) === i).map(([t, n]) => ({ t, atos: [{ t: 'tdata', id: a.id, d: dm(n) }] })) } } }); return; }
    const n = pedido(p, pn, 'toque'); if (!n) { ja({ resp: { t: 'Não coube no aparelho. Nada foi alterado.' } }); return; }
    ja({ resp: { recs: [{ txt: navigator.onLine === false ? 'Guardado. Vai quando tiver internet.' : macLonge() ? c.k === 'agua' ? 'Guardado. A água só soma se o Mac acordar até as 4h.' : 'Guardado. O Mac anota quando acordar.' : 'Mandei pro Mac.' }] } }); return; }
  if (!pedido(p, pn, 'espera')) { setTimeout(() => { delete espera[pn]; aviso2('Não coube no aparelho. Nada foi alterado.'); }, 0); return; }
  if (p.op === 'fala' || p.op === 'ato') diz(macLonge() || navigator.onLine === false ? 'Guardei. Quando o Mac acordar, eu cuido.' : 'Mandei. Já respondo.'); else if (p.op === 'desfazer') setTimeout(() => { if (S.view === 'conv') S.mudo = 'Desfazendo…'; else S.dz = { t: 'Desfazendo…' }; desenha(); }, 0);
}
window.__fora = m => {
  if (m.t === 'node') pede1(m.n, m.p); else if (m.t === 'copia') { try { navigator.clipboard.writeText(m.txt).catch(() => {}); } catch (e) {} } else if (m.t === 'link' && /^https:\/\//.test(m.url || '')) window.open(m.url, '_blank', 'noopener'); else if (m.t === 'hub') location.href = './antigo.html';
};

/* ---------- capas: ficam no repositorio privado e no aparelho ---------- */
const NADA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
window.__img = n => { if (P.foi[n]) return P.foi[n]; if (/^[\w-]+\.webp$/.test(n) && P.foi[n] === undefined && cfgC()) { P.foi[n] = ''; buscaImg(n); } return NADA; };
async function buscaImg(n) { try { const c = await caches.open('quadro-midia'), k = '/quadro-midia/' + n; let r = await c.match(k); if (!r) { const g = await api(`midia/${n}?ref=quadro`); if (!g.ok) throw 0; r = new Response(await g.blob(), { headers: { 'Content-Type': 'image/webp' } }); await c.put(k, r.clone()); } P.foi[n] = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'image/webp' })); if (!escrevendo()) desenha(); else P.junta = 1; } catch (e) { setTimeout(() => { delete P.foi[n]; }, 6e4); } }

/* ---------- uma linha no topo, so quando importa ---------- */
function faixa() {
  const f = document.getElementById('faixa'); if (!f) return; const n = lista(CK.fila).length, h = P.q && new Date(P.q.pub * 1000), hr = h && `${diaC(h) === diaC() ? '' : 'de ' + h.toLocaleDateString('pt-BR', { day: 'numeric', month: 'numeric' }) + ', '}${h.getHours()}h${String(h.getMinutes()).padStart(2, '0')}`; let t = '', b = '';
  if (!cfgC()) { t = 'Falta conectar este aparelho.'; b = 'Conectar'; } else if (P.erro === 'token') { t = 'O código de acesso não vale mais. O que você tocou está guardado.'; b = 'Reconectar'; }
  else if (!P.q) t = P.erro === 'rede' ? 'Sem internet agora.' : P.erro === 'vazio' ? 'O Mac ainda não mandou a tela. Ele manda quando estiver ligado.' : 'Buscando a tela do Mac…';
  else if (P.erro === 'rede' || navigator.onLine === false) t = n ? `Sem internet. ${n === 1 ? 'Um toque guardado' : n + ' toques guardados'}.` : `Sem internet. Tela ${hr}.`; else if (macLonge()) t = `Tela ${hr}. O Mac está longe, eu guardo o que você tocar.`;
  f.textContent = t; f.hidden = !t; if (b) { const a = document.createElement('a'); a.href = './antigo.html'; a.textContent = b; f.append(' ', a); }
}
