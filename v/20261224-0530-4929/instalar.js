// Guarda a versão no aparelho e troca pela nova quando houver. Se a pessoa ainda não tocou na tela, troca sozinha.
(async () => {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker, tinha = !!sw.controller, aviso = document.getElementById('novo'); let tocou = false, trocando = false, espera = null;
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { tocou = true; }, {once: true, capture: true});
  const trocar = () => espera?.postMessage('trocar');
  sw.addEventListener('controllerchange', () => { if (tinha && !trocando) { trocando = true; location.reload(); } });
  aviso.querySelector('button').onclick = trocar;
  const pronta = t => { espera = t; if (!sw.controller) return; if (!tocou || document.hidden) trocar(); else aviso.hidden = false; };
  try {
    const r = await sw.register('sw.js', {updateViaCache: 'none'});
    if (r.waiting) pronta(r.waiting);
    const vigiar = t => t?.addEventListener('statechange', () => { if (t.state === 'installed') pronta(t); });
    vigiar(r.installing); r.addEventListener('updatefound', () => vigiar(r.installing));
    let ultima = Date.now();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (espera && sw.controller) trocar(); } else if (Date.now() - ultima > 6e4) { ultima = Date.now(); r.update().catch(() => {}); } });
  } catch {}
})();
