// Equivalentes del paciente y del coach: node pruebas/equivalentes.js [texto] — base INVENTADA, nunca toca Supabase.
// Los importados de USDA traen en portion_g el peso de su medida casera (1 taza), no 1 equivalente: la app lo calcula.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

// Alimentos del coach (f…) y de USDA (usda…), y porciones en la Comida de Jorge (p6) y el Desayuno de Mariana (p1)
const preparar = p => p.evaluate(() => {
  const poner = (id, d) => { const f = __T.foods.find(x => x.id === id); f ? Object.assign(f, d) : __T.foods.push({ id, base_unit: 'g', household_measure: null, household_measure_g: null, usda_fdc_id: null, ...d }); };
  poner('f0', { portion_g: 30 });
  poner('f1', { portion_g: 50, household_measure: '1 pieza', household_measure_g: 50 });
  poner('f2', { name: 'Arroz Blanco Cocido', portion_g: 50, household_measure: '⅓ taza' });
  poner('f3', { portion_g: 30, household_measure: '1 pieza', household_measure_g: 30 });
  poner('f20', { name: 'Atún en Agua', category: 'proteina', kcal: 116, protein: 26, carbs: 0, fat: 1, portion_g: 30, household_measure: '1 lata', household_measure_g: 100 });
  const usda = (n, name, category, kcal, protein, carbs, fat, medida, g) => poner('usda' + n, { name, category, kcal, protein, carbs, fat, portion_g: g, household_measure: medida, household_measure_g: g, usda_fdc_id: n });
  usda(168930, 'Arroz blanco de grano corto cocido', 'carbohidrato', 130, 2.4, 28.7, .2, 'taza', 186);
  usda(169698, 'Almidón de maíz', 'carbohidrato', 381, .3, 91.3, .1, 'taza', 128);
  usda(169999, 'Arroz blanco cocido', 'carbohidrato', 130, 2.7, 28.2, .3, 'taza', 158);
  usda(170000, 'Croissant', 'carbohidrato', 406, 8.2, 45.8, 21, 'pieza', 57);
  usda(170001, 'Alimento para bebé, arroz', 'carbohidrato', 62, .5, 15, .1, 'taza', 240);
  usda(171205, 'Carne de res guisada', 'proteina', 191, 33, 0, 6, 'onza', 85);
  usda(168322, 'Tocino', 'proteina', 548, 35.7, 1.4, 43.3, 'rebanada', 8.1);
  usda(171265, 'Leche entera', 'lacteo', 61, 3.2, 4.8, 3.3, 'taza', 244);
  const comida = (quien, cual) => __T.plan_meals.find(m => m.patient_id === quien && m.name === cual).id;
  const deJorge = comida('p6', 'Comida');
  [[deJorge, 'carbohidrato', 8], [deJorge, 'proteina', 3], [deJorge, 'lacteo', 1], [comida('p1', 'Desayuno'), 'carbohidrato', 8]].forEach(([plan_meal_id, group_name, portions]) => __T.plan_meal_equivalences.push({ plan_meal_id, group_name, portions }));
  __T.nutrition_logs = __T.nutrition_logs.filter(l => l.patient_id !== 'p6');
  // Sin platillo: la lista de equivalentes solo sale en las comidas que no traen uno (las otras, en pruebas/nutricion.js)
  __T.plan_meal_options = __T.plan_meal_options.filter(o => o.plan_meal_id !== deJorge);
  return deJorge;
});
const abrirNutricion = async p => {
  await p.getByRole('button', { name: 'Nutrición', exact: true }).click();
  await p.getByText('Plan nutricional').waitFor();
};
const grupo = (p, nombre) => p.getByRole('button', { name: new RegExp('^' + nombre + ' · ') });
const filas = (p, nombre) => grupo(p, nombre).evaluate(e => [...e.nextElementSibling.querySelectorAll('span > span:first-child')].map(x => x.parentElement.parentElement).map(x => x.innerText.replace(/\s+/g, ' ').trim()));
const verMas = p => p.getByRole('button', { name: 'Ver más alimentos' }).click();

const pruebas = {
  async 'la lista abre con los alimentos del coach y la cantidad se entiende'(abrir) {
    const { p } = await abrir();
    await abrirNutricion(p);
    await grupo(p, 'Carbohidrato').click();
    await p.getByText('Elige uno. Ya son tus 8 porciones.').waitFor();
    igual(await filas(p, 'Carbohidrato'), ['Arroz Blanco Cocido 2⅔ tazas 400 g', 'Tortilla de maíz 8 piezas 240 g'], 'carbohidratos');
    await grupo(p, 'Proteína').click();
    // 3 equivalentes de atún son 90 g: casi una lata, no tres.
    igual(await filas(p, 'Proteína'), ['Atún en Agua 1 lata 90 g', 'Huevo 3 piezas 150 g', 'Pechuga de pollo 90 g'], 'proteínas');
  },

  async '"Ver más" trae los de USDA con su porción corregida, y solo los que equivalen'(abrir) {
    const { p } = await abrir();
    await abrirNutricion(p);
    await grupo(p, 'Carbohidrato').click();
    await verMas(p);
    await p.getByText('Almidón de maíz').waitFor();
    // Ni croissant (pasa de calorías), ni comida de bebé, ni el arroz que ya está entre los del coach.
    igual((await filas(p, 'Carbohidrato')).slice(2), ['Almidón de maíz 130 g', 'Arroz blanco de grano corto cocido 2¼ tazas 420 g'], 'importados');
    await p.getByPlaceholder('Buscar alimento').fill('ARROZ cocido');
    igual((await filas(p, 'Carbohidrato')).slice(2), ['Arroz Blanco Cocido 2⅔ tazas 400 g', 'Arroz blanco de grano corto cocido 2¼ tazas 420 g'], 'búsqueda');
    await p.getByPlaceholder('Buscar alimento').fill('croissant');
    await p.getByText('No hay alimentos con ese nombre en este grupo.').waitFor();
  },

  async 'con muchos alimentos salen 30, y "Ver más" despliega todos conforme baja'(abrir) {
    const { p } = await abrir();
    await p.evaluate(() => {
      const base = { category: 'carbohidrato', kcal: 350, protein: 8, carbs: 75, fat: 1, base_unit: 'g', household_measure: null, household_measure_g: null };
      for (let i = 0; i < 40; i++) __T.foods.push({ ...base, id: 'mio' + i, name: 'Cereal mío ' + String(i).padStart(2, '0'), portion_g: 20, usda_fdc_id: null });
      for (let i = 0; i < 1100; i++) __T.foods.push({ ...base, id: 'usda5' + i, name: 'Importado ' + String(i).padStart(4, '0'), portion_g: 30, usda_fdc_id: 500000 + i });
    });
    await abrirNutricion(p);
    await grupo(p, 'Carbohidrato').click();
    await p.getByText('Cereal mío 00').waitFor();
    const primeras = await filas(p, 'Carbohidrato');
    igual(primeras.length, 30, 'primeras opciones');
    // Los que usa en sus menús entran aunque por abecedario no les tocara.
    igual(primeras.filter(t => /Tortilla|Arroz/.test(t)).length, 2, 'los que más usa');
    await verMas(p);
    await p.getByText('Importado 0000').waitFor();
    for (let i = 0; i < 40 && !await p.getByText('Importado 1099').count(); i++) { await p.mouse.move(195, 500); await p.mouse.wheel(0, 20000); await p.waitForTimeout(60); }
    igual((await filas(p, 'Carbohidrato')).length, 2 + 40 + 1100 + 2, 'todas');
  },

  async 'un grupo donde el coach no tiene alimentos también abre con 30, los de nombre más corto'(abrir) {
    const { p } = await abrir();
    await p.evaluate(() => {
      const base = { category: 'lacteo', kcal: 50, protein: 5, carbs: 6, fat: .5, base_unit: 'g', household_measure: 'taza', household_measure_g: 245, portion_g: 245 };
      for (let i = 0; i < 90; i++) __T.foods.push({ ...base, id: 'usda6' + i, name: (i % 3 ? 'Bebida láctea con sabor, fortificada ' : 'Yogur ') + String(i).padStart(2, '0'), usda_fdc_id: 600000 + i });
    });
    await abrirNutricion(p);
    await grupo(p, 'Lácteo').click();
    await p.getByText('Yogur 00').waitFor();
    const primeras = await filas(p, 'Lácteo');
    igual([primeras.length, primeras.every(t => /^Yogur/.test(t))], [30, true], 'primeras opciones');
    await verMas(p);
    await p.getByPlaceholder('Buscar alimento').fill('sabor 89');
    await p.getByText('Bebida láctea con sabor, fortificada 89').waitFor();
  },

  async 'si no cargan los demás se avisa y se puede reintentar; un grupo vacío lo dice'(abrir) {
    const { p } = await abrir();
    await p.evaluate(() => { window.__buena = CBS._foodsQuery; CBS._foodsQuery = async () => ({ data: [], error: 'sin conexión' }); });
    await abrirNutricion(p);
    await grupo(p, 'Carbohidrato').click();
    await verMas(p);
    await p.getByText('No se pudieron cargar más alimentos.').waitFor();
    await p.evaluate(() => { CBS._foodsQuery = window.__buena; });
    await p.getByRole('button', { name: 'Reintentar' }).click();
    await p.getByText('Almidón de maíz').waitFor();
    await grupo(p, 'Lácteo').click();
    await p.getByText('Pregúntale a tu coach qué opciones usar en este grupo.').waitFor(); // solo hay leche entera, que no equivale
  },

  async 'lo elegido antes con un alimento de USDA se conserva y ahora cuenta con su cantidad correcta'(abrir) {
    const { p, comida } = await abrir({ guardado: id => ({ [id + '_carbohidrato_rows']: [{ f: 'usda168930', p: 5 }, { f: 'f2', p: 3 }] }) });
    await abrirNutricion(p);
    await p.getByText('Arma tu menú con tus equivalentes').click();
    await p.getByText('8/8 porc.').waitFor();
    await p.getByRole('button', { name: 'Arroz blanco de grano corto cocido 1⅓ tazas (260 g) Mídelo ya cocido' }).waitFor();
    igual(await p.getByText('533 kcal').count(), 1, 'total: 260 g de uno y 150 g de otro');
    const guardado = await p.evaluate(() => JSON.parse(localStorage.getItem('cb_mymenu_p6')));
    igual(guardado[comida + '_carbohidrato_rows'], [{ f: 'usda168930', p: 5 }, { f: 'f2', p: 3 }], 'lo guardado');
  },

  async '"Arma tu menú" elige con la misma lista y registra lo que enseña'(abrir) {
    const { p, comida } = await abrir();
    await abrirNutricion(p);
    await p.getByText('Arma tu menú con tus equivalentes').click();
    await p.getByRole('button', { name: 'Elige tu alimento' }).first().click();
    await verMas(p);
    await p.getByPlaceholder('Buscar alimento').fill('almidon');
    await p.getByRole('button', { name: /^Almidón de maíz/ }).click();
    await p.getByRole('button', { name: 'Almidón de maíz 130 g' }).waitFor();
    await p.getByRole('button', { name: 'Registrar esta comida' }).click();
    await p.getByText('Comida, 14:30, registrada').waitFor(); // la tarjeta se cierra ya registrada
    const log = await p.evaluate(id => __T.nutrition_logs.find(l => l.plan_meal_id === id && l.patient_id === 'p6'), comida);
    igual(Math.round(log.kcal), 495, 'kcal de 130 g de almidón');
    igual(await p.evaluate(() => JSON.parse(localStorage.getItem('cb_mymenu_p6'))), { [comida + '_carbohidrato_rows']: [{ f: 'usda169698', p: 8 }] }, 'lo guardado');
  },

  async 'un importado en un menú enseña sus gramos, no "1¾ × onza"'(abrir) {
    const { p } = await abrir({ antes: () => { __T.plan_meal_options.push({ plan_meal_id: __T.plan_meals.find(m => m.patient_id === 'p6' && m.name === 'Comida').id, menu_id: 'm1', scale: 1, custom_items: null }); __T.menu_items.filter(i => i.menu_id === 'm1').forEach((i, n) => { if (!n) { i.food_id = 'usda171205'; i.qty = 150; } }); } });
    await abrirNutricion(p);
    const renglon = p.getByRole('button', { name: /^Cambiar Carne de res guisada/ });
    igual((await renglon.innerText()).replace(/\s+/g, ' ').trim(), 'Carne de res guisada Pésala ya guisada 150 g', 'renglón del menú');
  },

  async 'coach: "Ajustar" propone los gramos correctos de un importado'(abrir) {
    const { p } = await abrir({ coach: '#/clientes/p1/seguimiento' });
    await p.getByRole('tab', { name: 'Nutrición', exact: true }).first().click();
    await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click();
    await p.getByTitle('Ajustar este menú').first().click();
    await p.getByText('Aplicar a esta comida').waitFor();
    await p.getByPlaceholder(/^Buscar…/).last().fill('grano corto');
    await p.waitForFunction(() => [...document.querySelectorAll('option')].some(o => /grano corto/.test(o.text)));
    await p.locator('select').filter({ hasText: /agregar cualquier alimento/ }).selectOption('usda168930');
    await p.getByText('Arroz blanco de grano corto cocido', { exact: true }).waitFor();
    igual((await p.locator('input.cb-sin-flechas').evaluateAll(e => e.map(x => x.value))).includes('420'), true, '8 porciones = 420 g (antes 1490)');
  },

  async 'coach: la porción que escribe en un importado se respeta'(abrir) {
    const { p } = await abrir({ coach: '#/clientes' });
    await p.getByText('Catálogos', { exact: true }).locator('..').getByText('Nutrición', { exact: true }).click();
    await p.getByText(/^Alimentos \(/).click();
    await p.getByPlaceholder(/Buscar alimento/).fill('grano corto');
    await p.getByRole('button', { name: 'Editar', exact: true }).first().click();
    await p.getByText('Viene de USDA: la app usa 50 g.').waitFor();
    const fila = () => p.evaluate(() => { const f = __T.foods.find(x => x.id === 'usda168930'); return [f.portion_g, f.household_measure, f.household_measure_g, JSON.stringify(cbCantidadEquivalente(f, 2))]; });
    await p.getByRole('button', { name: 'Guardar', exact: true }).click();
    await p.getByText('Editar alimento').waitFor({ state: 'detached' });
    igual(await fila(), [186, 'taza', 186, '{"g":105,"unidad":"g","medida":"½ taza"}'], 'guardar sin tocarla no la cambia');
    await p.getByRole('button', { name: 'Editar', exact: true }).first().click();
    await p.getByPlaceholder('50', { exact: true }).fill('60');
    await p.getByPlaceholder(/½ taza/).fill('⅓ taza');
    await p.getByRole('button', { name: 'Guardar', exact: true }).click();
    await p.getByText('Editar alimento').waitFor({ state: 'detached' });
    igual(await fila(), [60, '⅓ taza', 186, '{"g":120,"unidad":"g","medida":"⅔ taza"}'], 'la suya');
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
    const errores = []; let ctx, p;
    try {
      await f(async ({ guardado, antes, coach } = {}) => {
        ctx = await nav.newContext({ viewport: coach ? { width: 1366, height: 900 } : { width: 390, height: 844 }, serviceWorkers: 'block' });
        ctx.setDefaultTimeout(15000);
        p = await ctx.newPage();
        p.on('pageerror', e => errores.push(e.message));
        p.on('dialog', d => d.accept());
        await p.goto('http://localhost:' + srv.address().port + '/' + (coach || '?as=p6'));
        await p.waitForFunction(() => window.__T && window.CBS && !document.querySelector('#root .boot'));
        const comida = await preparar(p);
        if (antes) await p.evaluate(antes);
        if (guardado) await p.evaluate(g => localStorage.setItem('cb_mymenu_p6', JSON.stringify(g)), guardado(comida));
        return { p, comida };
      });
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      console.log('BIEN  ' + nombre);
    } catch (e) { malas++; console.log('MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ')); if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-' + nombre.slice(0, 20).replace(/\W/g, '_') + '.png' }).catch(() => {}); }
    if (ctx) await ctx.close();
  }));
  await nav.close(); srv.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
