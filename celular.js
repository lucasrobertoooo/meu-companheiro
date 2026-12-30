/* Roda depois da página do computador: ajusta a janela para a tela do telefone e começa a buscar. */
'use strict';
{
  const d0 = desenha; let ant = '';
  window.mede = () => {};
  window.desenha = function () { if (S.view === 'cap') S.view = 'ini'; const v = S.view + S.modo + (S.nota || '') + (S.pid || ''), y = scrollY; d0(); if (v !== ant) { ant = v; scrollTo(0, S.view === 'conv' ? 1e6 : 0); } else scrollTo(0, S.view === 'conv' ? 1e6 : y); };
  S.meet = false; S.view = 'ini';
  const q = lerL(CK.ult, null); if (q && q.tela && q.tela.un) { P.q = q; T = monta(); if (!S.foco) S.foco = (T.linha || {}).v || T.ordem[0]; }
  desenha(); faixa();
  const acorda = () => { if (document.hidden) return; if (T && T.dia !== diaL()) mostra(); drena(); puxa(); const u = lerL(CK.abri, 0); if (cfgC() && Date.now() - u > 6e5 && navigator.onLine !== false) { poeL(CK.abri, Date.now()); evento({ type: 'quadro.abri' }); P.ate = Date.now() + 9e4; drena(); } try { navigator.clearAppBadge && navigator.clearAppBadge(); } catch (e) {} };
  document.addEventListener('visibilitychange', acorda); addEventListener('online', acorda); addEventListener('offline', faixa); acorda(); setInterval(() => { faixa(); vence(); }, 15000);
  /* assinatura de aviso trocada pelo sistema: sobe a nova */
  const assina = async () => { try { const c = await caches.open('push-pendente'), r = await c.match('/nova-assinatura'); if (!r || !cfgC()) return; const s = await r.json(), J = { headers: { Accept: 'application/vnd.github+json' } }, g = await api('push-subscription.json?ref=main', J), sha = g.ok ? (await g.json()).sha : undefined;
    const p = await api('push-subscription.json', { method: 'PUT', ...J, body: JSON.stringify({ message: 'push subscription', content: btoa(unescape(encodeURIComponent(JSON.stringify({ subscription: s, tz: 'America/Sao_Paulo', updated: diaC() }, null, 2)))), branch: 'main', sha }) }); if (p.ok) await c.delete('/nova-assinatura'); } catch (e) {} };
  assina(); if ('serviceWorker' in navigator) { navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.tipo === 'assinatura-nova') assina(); }); addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {})); }
}
