// Al tocar un aviso siempre se abre la app: node pruebas/avisos.js — usa el sw.js real y no manda nada.
const fs = require('fs'), path = require('path'), vm = require('vm');
const codigo = fs.readFileSync(path.join(process.env.RAIZ || path.join(__dirname, '..'), 'sw.js'), 'utf8');
// Simula el toque en un celular con la app cerrada o ya abierta y regresa la dirección que se abriría.
async function tocar(inicio, url, abierta) {
  const ev = {}, fue = [];
  const self = { location: new URL('sw.js', inicio), registration: { scope: inicio }, addEventListener: (n, f) => { ev[n] = f; }, clients: {
    matchAll: async () => abierta ? [{ focus() {}, navigate(u) { fue.push(u); } }] : [], openWindow: async u => { fue.push(u); } } };
  vm.runInNewContext(codigo, { self, URL, caches: {}, fetch() {}, Request, Response });
  let listo; ev.notificationclick({ notification: { close() {}, data: url === undefined ? undefined : { url } }, waitUntil: p => { listo = p; } }); await listo;
  return fue;
}
(async () => {
  let malas = 0;
  for (const inicio of ['https://corbellabalance.com/app/', 'https://corbellanutricion.github.io/APP-CORBELLA-BALANCE-/']) {
    const casos = [[undefined, inicio], ['/', inicio], ['/?ver=plan', inicio + '?ver=plan'], ['index.html#chat', inicio + 'index.html#chat'], [inicio + '?a=1', inicio + '?a=1'],
      ['https://otro.example/app/', inicio], ['//otro.example/', inicio + 'otro.example/'], ['../otra', inicio], ['javascript:0', inicio], ['https://', inicio], [{ raro: 1 }, inicio]];
    for (const [url, esperada] of casos) for (const abierta of [false, true]) {
      const fue = await tocar(inicio, url, abierta).catch(e => ['error: ' + e.message]);
      if (fue.length !== 1 || fue[0] !== esperada) { malas++; console.log('MAL', JSON.stringify(url), 'abrió', fue, 'y debía abrir', esperada); }
    }
  }
  console.log(malas ? malas + ' mal' : 'Bien: tocar un aviso siempre abre la app'); process.exit(malas ? 1 : 0);
})();
