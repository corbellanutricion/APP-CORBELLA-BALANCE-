// Equivalentes del paciente: node pruebas/equivalentes.js — base INVENTADA, nunca toca Supabase.
// Los importados de USDA traen en portion_g el peso de su medida casera (1 taza), no 1 equivalente.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

const preparar = p => p.evaluate(() => {
  const poner = (id, d) => { const f = __T.foods.find(x => x.id === id); f ? Object.assign(f, d) : __T.foods.push({ id, base_unit: 'g', household_measure: null, household_measure_g: null, usda_fdc_id: null, ...d }); };
  poner('f2', { name: 'Arroz Blanco Cocido', portion_g: 50, household_measure: '⅓ taza' });
  poner('f3', { portion_g: 30, household_measure: '1 pieza', household_measure_g: 30 });
  poner('f20', { name: 'Atún en Agua', category: 'proteina', kcal: 116, protein: 26, carbs: 0, fat: 1, portion_g: 30, household_measure: '1 lata', household_measure_g: 100 });
  const usda = (n, name, category, kcal, protein, carbs, fat, medida, g) => poner('usda' + n, { name, category, kcal, protein, carbs, fat, portion_g: g, household_measure: medida, household_measure_g: g, usda_fdc_id: n });
  usda(168930, 'Arroz blanco de grano corto cocido', 'carbohidrato', 130, 2.4, 28.7, .2, 'taza', 186);
  usda(169698, 'Almidón de maíz', 'carbohidrato', 381, .3, 91.3, .1, 'taza', 128);
  usda(171205, 'Carne de res guisada', 'proteina', 191, 33, 0, 6, 'onza', 85);
  usda(171265, 'Leche entera', 'lacteo', 61, 3.2, 4.8, 3.3, 'taza', 244);
  const comida = __T.plan_meals.find(m => m.patient_id === 'p6' && m.name === 'Comida').id;
  [['carbohidrato', 8], ['proteina', 3], ['lacteo', 1]].forEach(([group_name, portions]) => __T.plan_meal_equivalences.push({ plan_meal_id: comida, group_name, portions }));
  __T.nutrition_logs = __T.nutrition_logs.filter(l => l.patient_id !== 'p6');
  return comida;
});
const abrirNutricion = async p => {
  await p.getByRole('button', { name: 'Nutrición', exact: true }).click();
  await p.getByText('Equivalentes', { exact: true }).waitFor();
};
const grupo = (p, nombre) => p.getByText(new RegExp('^' + nombre + ' · '));
const filas = (p, nombre) => grupo(p, nombre).evaluate(e => { const lista = e.parentElement.nextElementSibling; return lista ? [...lista.children].map(x => x.innerText.replace(/\s+/g, ' ').trim()) : []; });

const pruebas = {
  async 'la lista solo enseña porciones confiables'(abrir) {
    const { p } = await abrir();
    await abrirNutricion(p);
    await grupo(p, 'Carbohidrato').click();
    igual(await filas(p, 'Carbohidrato'), ['Arroz Blanco Cocido 8 × ⅓ taza', 'Tortilla de maíz 8 × 1 pieza'], 'carbohidratos');
    await grupo(p, 'Proteína').click();
    // 3 equivalentes de atún son 90 g: casi una lata, no tres.
    igual((await filas(p, 'Proteína')).filter(t => /Atún|guisada/.test(t)), ['Atún en Agua 1 lata'], 'proteínas');
  },

  async 'un grupo sin opciones lo dice'(abrir) {
    const { p } = await abrir();
    await abrirNutricion(p);
    await grupo(p, 'Lácteo').click();
    await p.getByText('Pregúntale a tu coach qué opciones usar en este grupo.').waitFor();
  },

  async 'lo elegido antes con un alimento de USDA no se borra ni cuenta con su cantidad equivocada'(abrir) {
    const { p, comida } = await abrir(id => ({ [id + '_carbohidrato_rows']: [{ f: 'usda168930', p: 5 }, { f: 'f2', p: 3 }] }));
    await abrirNutricion(p);
    await p.getByText('Arma tu menú con tus equivalentes').click();
    await p.getByText('3/8 porc.').waitFor();
    await p.getByText('faltan 9 porc. por asignar').waitFor();
    igual(await p.getByText('195 kcal').count(), 1, 'total: solo 150 g de arroz');
    const guardado = await p.evaluate(() => JSON.parse(localStorage.getItem('cb_mymenu_p6')));
    igual(guardado[comida + '_carbohidrato_rows'], [{ f: 'usda168930', p: 5 }, { f: 'f2', p: 3 }], 'lo guardado');
  },
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    fs.readFile(u === '/supabase.js' ? path.join(__dirname, 'base-simulada.js') : path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(); let malas = 0;
  const elegidas = Object.entries(pruebas).filter(([n]) => !process.argv[2] || n.includes(process.argv[2]));
  await Promise.all(elegidas.map(async ([nombre, f]) => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(15000);
    let p;
    try {
      await f(async guardado => {
        p = await ctx.newPage();
        p.on('pageerror', e => errores.push(e.message));
        await p.goto('http://localhost:' + srv.address().port + '/?as=p6');
        await p.waitForFunction(() => window.__T && window.CBS && !document.querySelector('#root .boot'));
        const comida = await preparar(p);
        if (guardado) await p.evaluate(g => localStorage.setItem('cb_mymenu_p6', JSON.stringify(g)), guardado(comida));
        return { p, comida };
      });
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      console.log('BIEN  ' + nombre);
    } catch (e) { malas++; console.log('MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ')); if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-' + nombre.slice(0, 20).replace(/\W/g, '_') + '.png' }).catch(() => {}); }
    await ctx.close();
  }));
  await nav.close(); srv.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
