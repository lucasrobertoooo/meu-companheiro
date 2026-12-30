/* Gera index.html, quadro.css e quadro.js a partir da página do widget. Ninguém edita os três à mão.
   node _scripts/gerar-quadro.mjs [pagina.html] [--confere]   (confere: falha se estiverem velhos) */
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = process.argv.slice(2), O = arg.find(a => !a.startsWith('-')) || path.join(os.homedir(), '.hammerspoon/assistente/assistente.html');
const h = fs.readFileSync(O, 'utf8'), pega = (a, b) => { const i = h.indexOf(a) + a.length; return h.slice(i, h.indexOf(b, i)); };
const semC = s => s.replace(/^\s*\/\*[\s\S]*?\*\/\s*\n/gm, '');
const css = semC(pega('<style>', '</style>')).split('\n').filter(l => !/data-v=[a-z]/.test(l)).join('\n').replace(/^\/\*.*?\*\/$/gm, '');
const js = semC(pega('<script>', '</script>')), meio = pega('<body>', '<script>').replace(/<!--[\s\S]*?-->/g, '');
const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self' https://api.github.com; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer"><meta name="theme-color" content="#121214"><title>Companheiro</title>
<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icons/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Companheiro">
<link rel="stylesheet" href="./quadro.css"><link rel="stylesheet" href="./celular.css"></head><body>
<div id="faixa" role="status" hidden></div>${meio.trim().replace('<div id="c"></div>', '<div id="c"><p style="padding:80px 24px;color:#aaa29b">Abrindo… <a href="./antigo.html" style="color:#f39a70">abrir o app antigo</a></p></div>')}
<script src="./ponte.js"></script><script src="./quadro.js"></script><script src="./celular.js"></script></body></html>
`;
const le = f => fs.readFileSync(path.join(R, f), 'utf8'), V = createHash('sha256').update([html, css, js, le('ponte.js'), le('celular.js'), le('celular.css')].join('\0')).digest('hex').slice(0, 8);
const pag = html.replace(/(quadro\.css|celular\.css|ponte\.js|quadro\.js|celular\.js)"/g, `$1?v=${V}"`), sw = le('sw.js').replace(/const V = '\w*'/, `const V = '${V}'`);
let velho = 0; for (const [f, s] of [['index.html', pag], ['sw.js', sw], ['quadro.css', css], ['quadro.js', js]]) { const p = path.join(R, f); if (arg.includes('--confere')) { if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== s) { console.log('VELHO ' + f); velho = 1; } } else fs.writeFileSync(p, s); }
process.exit(velho);
