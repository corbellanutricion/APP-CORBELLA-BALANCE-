// Panel del coach con Biblioteca: node pruebas/biblioteca.js — base INVENTADA, nunca toca Supabase.
// Lo que estaba en Nutrición, Entrenamiento, Hábitos y Progreso sigue a la mano, y buscar o editar no borra nada.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const boton = (p, n) => p.getByRole('button', { name: n, exact: true });
const pestana = (p, n) => p.getByRole('tab', { name: n }).click();
const cuantos = (p, t) => p.evaluate(x => __T[x].length, t);
const TABLAS = ['menus', 'menu_items', 'foods', 'exercises', 'habits'];

const pruebas = {
  async 'los enlaces de antes abren su lugar nuevo'(abrir) {
    for (const [h, t] of [['nutricion', '+ Nuevo menú'], ['entrenamiento', '+ Nuevo ejercicio'], ['habitos', '+ Nuevo hábito'], ['progreso', 'Sesiones registradas']]) {
      const p = await abrir(h); await p.getByText(h === 'progreso' ? /^Sesiones( registradas)?$/ : t).first().waitFor();
    }
  },
  async 'cada catálogo crea y edita sin perder nada'(abrir) {
    const p = await abrir('biblioteca'), antes = {};
    for (const t of TABLAS) antes[t] = await cuantos(p, t);
    await p.getByText('Pollo con arroz').click(); await boton(p, 'Guardar menú').click(); await p.getByText('Guardar menú').waitFor({ state: 'detached' });
    await boton(p, '+ Nuevo menú').click(); await boton(p, 'Cancelar').click();
    await pestana(p, /^Alimentos/); await boton(p, '+ Nuevo alimento').click(); await p.getByLabel('Nombre', { exact: true }).fill('Chayote'); await boton(p, 'Guardar').click(); await p.getByText('Chayote', { exact: true }).waitFor();
    await pestana(p, /^Ejercicios/); await boton(p, '+ Nuevo ejercicio').click(); await p.getByLabel('Nombre', { exact: true }).fill('Zancada'); await p.getByLabel('Grupo muscular').locator('option').first().waitFor({ state: 'attached' }); await boton(p, 'Guardar').click(); await p.getByText('Zancada', { exact: true }).waitFor();
    await pestana(p, /^Hábitos/); await boton(p, '+ Nuevo hábito').click(); await p.getByLabel('Nombre', { exact: true }).fill('Estirar'); await boton(p, 'Guardar').click(); await p.getByText('Estirar', { exact: true }).waitFor();
    const despues = {}; for (const t of TABLAS) despues[t] = await cuantos(p, t);
    igual(despues, { menus: antes.menus, menu_items: antes.menu_items, foods: antes.foods + 1, exercises: antes.exercises + 1, habits: antes.habits + 1 }, 'lo guardado');
  },
  async 'un ejercicio nuevo se guarda con el músculo que se ve, aunque la lista de músculos cargue después'(abrir) {
    const p = await abrir('dashboard');
    await p.evaluate(() => { const lista = CBS.listMuscleGroups; CBS.listMuscleGroups = async () => { await new Promise(r => setTimeout(r, 600)); return lista.call(CBS); }; });
    await boton(p, 'Biblioteca').click(); await pestana(p, /^Ejercicios/); await boton(p, '+ Nuevo ejercicio').click();
    await p.getByLabel('Nombre', { exact: true }).fill('Zancada');
    const visto = p.getByLabel('Grupo muscular'); await visto.locator('option').first().waitFor({ state: 'attached' });
    const musculo = await visto.inputValue(); await boton(p, 'Guardar').click(); await p.getByText('Zancada', { exact: true }).waitFor();
    igual(await p.evaluate(() => __T.exercises.at(-1).muscle_group), musculo, 'músculo guardado');
  },
  async 'busca sin acentos, por ingrediente y en las otras pestañas'(abrir) {
    const p = await abrir('biblioteca'), b = p.getByRole('searchbox');
    await b.fill('maiz'); await p.getByText('Tacos de pollo').waitFor(); igual(await p.getByText('Papaya con huevo').count(), 0, 'sobra');
    await b.fill('sentadilla'); await p.getByText('No está en Menús, pero sí en:').waitFor(); await boton(p, 'Ejercicios (1)').click(); await p.getByText('Sentadilla', { exact: true }).waitFor();
    await b.fill(''); await p.getByText('Plancha', { exact: true }).waitFor();
  },
  async 'salen todos los ejercicios y todos los músculos'(abrir) {
    const p = await abrir('biblioteca/ejercicios'); await p.getByText('Plancha', { exact: true }).waitFor();
    for (const t of await p.evaluate(() => [...new Set(__T.exercises.flatMap(e => [e.name, e.muscle_group]))])) if (!await p.locator('main').getByText(t, { exact: true }).count()) throw new Error('falta ' + t);
  },
  async 'con 8,000 alimentos, escribir no se traba'(abrir) {
    const p = await abrir('dashboard');
    await p.evaluate(() => { for (let i = 0; i < 8000; i++) __T.foods.push({ ...__T.foods[0], id: 'u' + i, name: 'Importado número ' + i }); location.hash = '#/biblioteca'; });
    await boton(p, 'Biblioteca').click(); await p.getByRole('tab', { name: 'Alimentos 8007' }).waitFor();
    const ms = await p.evaluate(async () => { const i = document.querySelector('input[type=search]'), pon = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set, l = []; for (const t of ['p', 'po', 'pol', 'poll']) { const a = performance.now(); pon.call(i, t); i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r)); l.push(Math.round(performance.now() - a)); } return l; });
    console.log('      ms por letra: ' + ms.join(', ')); if (Math.max(...ms) > 400) throw new Error('tarda ' + ms);
  },
  async 'Configuración, Facturación y cerrar sesión siguen a la mano'(abrir) {
    const p = await abrir('dashboard'), cel = p.viewportSize().width < 900;
    if (cel) { await boton(p, 'Más').click(); await boton(p, 'Configuración').click(); } else await p.getByTitle('Tu cuenta y configuración').click();
    await p.getByText('Programas creados').waitFor(); await boton(p, 'Cerrar sesión').last().waitFor();
    if (cel) await boton(p, 'Más').click(); await boton(p, 'Facturación').click(); await p.getByText('Vencen pronto').waitFor();
  },
  async 'nada se sale de la pantalla'(abrir) {
    for (const h of ['dashboard', 'biblioteca', 'biblioteca/alimentos', 'biblioteca/ejercicios', 'biblioteca/habitos', 'seguimiento/adherencia']) { const p = await abrir(h); await p.waitForTimeout(500); igual(await p.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth)), 0, h); }
  },
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    fs.readFile(u === '/supabase.js' ? path.join(__dirname, 'base-simulada.js') : path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(); let malas = 0;
  for (const [donde, width, height] of [['laptop', 1366, 850], ['celular', 390, 844]]) await Promise.all(Object.entries(pruebas).filter(([n]) => !process.argv[2] || n.includes(process.argv[2])).map(async ([nombre, f]) => {
    const errores = [], ctx = await nav.newContext({ viewport: { width, height }, serviceWorkers: 'block' }); ctx.setDefaultTimeout(12000);
    try {
      await f(async ruta => {
        const p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message));
        await p.goto('http://localhost:' + srv.address().port + '/#/' + ruta); await p.waitForFunction(() => window.__T && document.querySelector('main')); return p;
      });
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      console.log(`BIEN  ${donde}: ${nombre}`);
    } catch (e) { malas++; console.log(`MAL   ${donde}: ${nombre}\n      ` + e.message.split('\n').slice(0, 5).join('\n      ')); }
    await ctx.close();
  }));
  await nav.close(); srv.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
