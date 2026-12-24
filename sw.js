// Gerado por iphone/tela_cheia.py. Cada versão fica em um lugar só dela: ou entra inteira, ou não entra.
const VERSAO = '20261224-0623-f1b8', ARQUIVOS = ["icone-180.png", "icone-192.png", "icone-512.png", "manifest.webmanifest", "v/20261224-0623-f1b8/app.js", "v/20261224-0623-f1b8/dados/internacional.json", "v/20261224-0623-f1b8/dados/licitacoes-1.json", "v/20261224-0623-f1b8/dados/licitacoes-2.json", "v/20261224-0623-f1b8/dados/licitacoes-3.json", "v/20261224-0623-f1b8/dados/licitacoes-4.json", "v/20261224-0623-f1b8/dados/licitacoes-5.json", "v/20261224-0623-f1b8/dados/licitacoes-6.json", "v/20261224-0623-f1b8/dados/nacional.json", "v/20261224-0623-f1b8/dados/tabelas.json", "v/20261224-0623-f1b8/estilo.css", "v/20261224-0623-f1b8/instalar.js", "v/20261224-0623-f1b8/logo.svg", "v/20261224-0623-f1b8/site.css"], PREFIXO = 'fomento-' + new URL(registration.scope).pathname + '-', NOME = PREFIXO + VERSAO;
addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NOME);
  try {
    const pagina = await fetch('./', {cache: 'reload'});
    if (!pagina.ok || !(await pagina.clone().text()).includes(VERSAO)) throw Error('a página ainda é a antiga');
    await c.put('./', pagina);
    await c.addAll(ARQUIVOS.map(a => new Request(a, {cache: 'reload'})));
  } catch (x) { await caches.delete(NOME); throw x; }
})()));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith(PREFIXO) && n !== NOME) await caches.delete(n);
  await clients.claim();
})()));
addEventListener('message', e => { if (e.data === 'trocar') skipWaiting(); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  e.respondWith((async () => (await (await caches.open(NOME)).match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch: true})) || fetch(e.request))());
});
