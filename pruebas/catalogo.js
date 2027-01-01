// Catálogo de alimentos: node pruebas/catalogo.js — base INVENTADA, nunca toca Supabase.
// Simula los más de 8,000 alimentos reales y consultas lentas, colgadas o con error.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

// 8,000 importados + lo que la prueba pida que falle. __falla(consulta) → 'colgar' | 'error' | milisegundos
const preparar = p => p.evaluate(() => {
  const cats = ['proteina', 'carbohidrato', 'otro', 'fruta', 'verdura', 'grasa', 'lacteo', 'azucar'];
  for (let i = 0; i < 8000; i++) __T.foods.push({ id: 'usda' + (167000 + i), name: i % 40 ? 'Importado ' + String(i).padStart(4, '0') : 'Nombre repetido', category: cats[i % 8], kcal: 50 + i % 400, protein: i % 30, carbs: i % 60, fat: i % 20, base_unit: 'g', portion_g: i % 3 ? 80 : null, usda_fdc_id: 167000 + i, micros: { iron_mg: i % 9 } });
  // La cena de Jorge (p6) y el desayuno de Mariana (p1) llevan algo que no viene en la receta.
  const opcion = (pac, comida) => __T.plan_meal_options.find(o => o.plan_meal_id === __T.plan_meals.find(m => m.patient_id === pac && m.name === comida).id);
  opcion('p6', 'Cena').custom_items = [{ foodId: 'f0', qty: 100 }, { foodId: 'usda167001', qty: 200 }];
  opcion('p1', 'Desayuno').custom_items = [{ foodId: 'f1', qty: 100 }, { foodId: 'usda167001', qty: 200 }];
  window.__pet = []; window.__falla = () => 0;
  const Q = Object.getPrototypeOf(CB_SUPA.from('foods')), original = Q.then;
  Q.then = function (a, b) {
    if (this.t !== 'foods' || this.op !== 'select') return original.call(this, a, b);
    const q = { tipo: !this.f.length ? 'pagina' : this.r ? 'base' : 'ids', desde: this.r ? this.r[0] : null };
    __pet.push(q);
    const f = __falla(q);
    if (f === 'colgar') return new Promise(() => {}).then(a, b);
    return new Promise(r => setTimeout(r, f > 0 ? f : 10)).then(() => f === 'error' ? { data: null, error: { message: 'TypeError: Failed to fetch' } } : this.run()).then(a, b);
  };
  CBS._foodsLimite = 400;
});
// El paciente abre en Hoy, que también pide los alimentos de su plan y puede haberlo leído antes de `preparar`. Se sale y se vuelve a
// entrar: así siempre lee lo preparado, y al terminar no queda ninguna consulta en camino.
const abrirPaciente = async abrir => {
  const p = await abrir('?as=p6');
  await p.waitForFunction(() => /Llevas \d de \d/.test(document.body.innerText));
  await p.getByRole('button', { name: 'Progreso', exact: true }).click();
  await p.evaluate(() => { __pet.length = 0; });
  await p.getByRole('button', { name: 'Hoy', exact: true }).click();
  await p.waitForFunction(() => __pet.length && /Llevas \d de \d/.test(document.body.innerText));
  return p;
};
const abrirPlan = async p => {
  await p.getByRole('tab', { name: 'Nutrición', exact: true }).first().click();
  await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
  await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click(); // el 1.º es el de los datos del cliente
  await p.getByTitle('Ajustar este menú').first().waitFor();
};
const ajustar = async p => { await p.getByTitle('Ajustar este menú').first().click(); await p.getByText('Aplicar a esta comida').waitFor(); };
const selector = p => p.locator('select').filter({ hasText: /agregar cualquier alimento|Cargando catálogo|Catálogo sin cargar|Sin resultados/ });
const opciones = p => selector(p).locator('option').allInnerTexts();
const SUYOS = 7; // los de la base inventada; dos ya están en la comida que se ajusta

const pruebas = {
  async 'con USDA colgada, el coach ya puede usar sus alimentos y luego reintentar'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    await p.evaluate(() => { __falla = q => q.tipo === 'pagina' && q.desde === 3000 ? 'colgar' : 0; });
    await abrirPlan(p); await ajustar(p);
    await p.getByText('Los de la base USDA siguen cargando').waitFor();
    igual((await opciones(p)).length, 1 + SUYOS - 1, 'sus alimentos, sin el que ya está');
    await selector(p).selectOption('f6');
    await p.getByText('Papaya', { exact: true }).last().waitFor();
    await p.getByText('Faltan los de la base USDA').waitFor(); // se rinde y avisa: nunca espera sin fin
    igual(await p.evaluate(() => __pet.filter(q => q.desde === 3000).length), 2, 'intentos de la página colgada');
    await p.evaluate(() => { __falla = () => 0; });
    await p.getByRole('dialog').or(p.locator('body')).getByRole('button', { name: 'Reintentar' }).last().click();
    await p.getByPlaceholder('Buscar… (+7999 en base USDA)').fill('importado 0777');
    await p.waitForFunction(() => [...document.querySelectorAll('option')].some(o => /Importado 0777/.test(o.text)));
    igual((await opciones(p)).length, 2, 'encuentra uno de USDA');
    await p.getByPlaceholder('Buscar…').fill('zzz');
    igual(await opciones(p), ['Sin resultados para "zzz"'], 'sin resultados');
  },

  async 'sin respuesta de nada: avisa, y Reintentar lo recupera'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    await p.evaluate(() => { __falla = () => 'colgar'; });
    await abrirPlan(p);
    await p.getByText('No cargó 1 alimento de este plan').waitFor();
    await ajustar(p);
    await p.getByText('No se pudo cargar tu catálogo').waitFor();
    await p.getByText('Alimento sin cargar: sus calorías no están sumadas').waitFor();
    // Llegan los del plan pero no los de siempre: la lista no se hace pasar por tu catálogo.
    await p.evaluate(() => { __falla = q => q.tipo === 'ids' ? 0 : 'error'; });
    await p.getByRole('button', { name: 'Reintentar' }).last().click();
    await p.getByText('Importado 0001', { exact: true }).waitFor();
    await p.getByText('No se pudo cargar tu catálogo').waitFor();
    igual(await opciones(p), ['Catálogo sin cargar'], 'lista sin catálogo');
    await p.evaluate(() => { __falla = () => 0; });
    await p.getByRole('button', { name: 'Reintentar' }).last().click();
    await p.getByText('Importado 0001', { exact: true }).waitFor();
    igual(await p.getByText(/No cargó|No se pudo cargar|sin cargar/).count(), 0, 'avisos después de cargar');
  },

  async 'sin los alimentos del plan, el PDF pregunta y las alergias no se dan por revisadas'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    await p.evaluate(() => {
      __falla = () => 'error'; window.__avisos = [];
      window.confirm = m => { __avisos.push(m); return false; };
      window.open = () => { __avisos.push('PDF'); return { document: { write() {}, close() {} }, print() {} }; };
      CBS.getClinicalRecord = async () => ({ dieteticos: { alergias_alimentarias: 'cacahuate' } });
    });
    await abrirPlan(p);
    await p.getByText('No cargó 1 alimento de este plan').waitFor();
    await p.getByText('todavía no los comparo todos').waitFor();
    await p.getByRole('button', { name: 'PDF', exact: true }).click();
    await p.evaluate(() => { __falla = () => 0; });
    await p.getByRole('button', { name: 'Reintentar' }).first().click();
    await p.getByText('No encontré coincidencias').waitFor();
    await p.getByRole('button', { name: 'PDF', exact: true }).click();
    igual(await p.evaluate(() => __avisos.map(a => a.slice(0, 29))), ['Todavía no carga 1 alimento d', 'PDF'], 'avisos del PDF');
  },

  async 'con la lista en memoria abre de inmediato y toma lo que cambió en otro aparato'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    await p.evaluate(async () => {
      await CBS.loadFoods(); // copia completa ya guardada, con el dato viejo
      const i = __T.foods.findIndex(f => f.id === 'usda167001');
      __T.foods[i] = { ...__T.foods[i], name: 'Dato nuevo' };
      __T.foods.push({ ...__T.foods.find(f => f.id === 'f6'), id: 'f99', name: 'Capturado en otro aparato' });
      __falla = () => 1500; CBS._foodsLimite = 5000;
    });
    await abrirPlan(p); await ajustar(p);
    await p.getByText('Importado 0001', { exact: true }).waitFor({ timeout: 1000 }); // sin esperar a la base
    await p.getByPlaceholder('Buscar… (+7999 en base USDA)').waitFor();
    igual((await opciones(p)).filter(o => /Capturado en otro aparato/.test(o)).length, 1, 'el alimento nuevo');
    igual([await p.getByText('Dato nuevo', { exact: true }).count(), await p.getByText('Importado 0001', { exact: true }).count()], [1, 0], 'nombre nuevo y viejo');
  },

  async 'componer con IA un alimento nuevo no deja el catálogo cargando'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', 'Chilaquiles con crema');
    await p.evaluate(() => { CBS.composeMealFromDescription = async () => ({ matched: [{ foodId: 'f1', qty_g: 100 }], unmatched: [{ name: 'Crema nueva', qty_g: 50, kcal: 100, protein: 1, carbs: 2, fat: 10 }] }); });
    await abrirPlan(p);
    await p.waitForFunction(() => CBS._foods.all);
    await p.getByRole('button', { name: 'Componer con IA' }).first().click();
    await p.getByText(/Chilaquiles con crema/).first().waitFor();
    await ajustar(p);
    igual((await opciones(p)).filter(o => /Crema nueva/.test(o)).length, 1, 'el alimento nuevo en la lista');
    igual((await opciones(p))[0], '+ agregar cualquier alimento de tu catálogo…', 'lista lista');
  },

  async 'generar y regenerar menús no esperan al catálogo'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    await p.evaluate(() => { __falla = () => 'colgar'; CBS._foodsLimite = 60000; });
    await abrirPlan(p);
    const generar = p.getByRole('button', { name: /^Generar menús/ });
    await generar.click();
    await p.waitForTimeout(400);
    igual(await generar.isEnabled(), true, 'el botón quedó libre');
    igual(await p.getByTitle('Ajustar este menú').count() > 3, true, 'armó varias opciones');
  },

  async 'el catálogo completo llega entero, en orden, y se reutiliza'(abrir) {
    const p = await abrir('#/clientes');
    const r = await p.evaluate(async () => {
      const [a, b] = await Promise.all([CBS.loadFoods(), CBS.loadFoods()]); // dos pantallas a la vez
      const una = __pet.length, otra = (await CBS.listFoods()).length;
      const ids = new Set(a.data.map(f => f.id));
      const antes = __pet.length;
      await CBS.saveFood({ id: 'f1', name: 'Huevo', category: 'proteina', kcal: 150, protein: 13, carbs: 1, fat: 10 });
      const nuevo = (await CBS.loadFoods()).data.find(f => f.id === 'f1').kcal;
      return { total: ids.size, repetidos: a.data.length - ids.size, igual: a.data === b.data, una, otra, sinPedir: antes === una, ordenado: a.data.every((f, i) => !i || a.data[i - 1].name.localeCompare(f.name, 'es') <= 0), micros: a.data.filter(f => f.micros).length, nuevo };
    });
    igual(r, { total: 8007, repetidos: 0, igual: true, una: 9, otra: 8007, sinPedir: true, ordenado: true, micros: 8000, nuevo: 150 }, 'catálogo');
  },

  async 'las cantidades se leen completas en la computadora'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    await abrirPlan(p); await ajustar(p);
    await p.getByText('Importado 0001', { exact: true }).waitFor();
    const casilla = p.locator('input.cb-sin-flechas').first();
    for (const v of ['30', '100', '1000']) {
      await casilla.fill(v);
      const cabe = await casilla.evaluate(e => { const c = getComputedStyle(e), t = document.createElement('canvas').getContext('2d'); t.font = c.font; return e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - t.measureText(e.value).width; });
      if (cabe < 0) throw new Error(v + ' se corta por ' + -cabe + ' px');
    }
  },

  async 'el menú y la pestaña de menús no esperan a los 8,000'(abrir) {
    const p = await abrir('#/catalogo');
    await p.evaluate(() => { __falla = q => q.tipo === 'pagina' ? 'colgar' : 0; CBS._foodsLimite = 1500; });
    await p.getByRole('button', { name: 'Nutrición', exact: true }).first().click();
    await p.getByText('Pollo con arroz').first().click();
    await p.getByText('Guardar menú').waitFor();
    await p.getByRole('button', { name: 'Cancelar' }).click();
    await p.getByRole('button', { name: /^Alimentos/ }).or(p.getByRole('tab', { name: /^Alimentos/ })).first().click();
    await p.getByText('Aguacate').first().waitFor();
    await p.getByText('Faltan los de la base USDA').waitFor();
  },

  async 'al paciente le llega solo lo que faltó, sin tocar nada'(abrir) {
    const p = await abrirPaciente(abrir);
    await p.evaluate(() => { __pet.length = 0; __falla = () => 'error'; __T.nutrition_logs = __T.nutrition_logs.filter(l => l.patient_id !== 'p6'); });
    await p.getByRole('button', { name: 'Nutrición', exact: true }).click();
    await p.getByLabel('Marcar Cena como comido').waitFor();
    await p.waitForFunction(() => __pet.length === 2); // los dos intentos fallaron
    await p.getByText('Cargando…', { exact: true }).first().waitFor();
    await p.getByText('Calculando calorías…').waitFor(); // no enseña un total al que le falta algo
    await p.evaluate(() => { __falla = () => 0; });
    await p.getByText('Importado 0001', { exact: true }).waitFor();
    await p.getByText('267 kcal').waitFor();
    igual(await p.getByText('Cargando…', { exact: true }).count(), 0, 'siguen cargando');
  },

  async 'el paciente solo baja lo que su plan usa y registra las calorías completas'(abrir) {
    const p = await abrirPaciente(abrir);
    await p.evaluate(() => { __pet.length = 0; __falla = () => 'error'; __T.nutrition_logs = __T.nutrition_logs.filter(l => l.patient_id !== 'p6'); });
    await p.getByRole('button', { name: 'Nutrición', exact: true }).click();
    await p.getByText('Calculando calorías…').waitFor(); // el menú ya está; falta el alimento agregado
    await p.getByLabel('Marcar Cena como comido').click();
    await p.getByText('Tu menú todavía está cargando').waitFor(); // no registra de menos
    igual(await p.evaluate(() => __T.nutrition_logs.filter(l => l.patient_id === 'p6').length), 0, 'comidas registradas a medias');
    // Dos intentos al abrir y dos por el toque: que ninguno siga en camino, o el segundo toque ya registraría.
    await p.waitForFunction(() => __pet.length === 4);
    await p.evaluate(() => { __falla = () => 0; });
    await p.getByLabel('Marcar Cena como comido').click();
    await p.getByText('Importado 0001', { exact: true }).waitFor();
    await p.getByLabel('Marcar Cena como comido').click();
    await p.getByText(/Cena, .*registrada/).waitFor();
    // 100 g de pollo (165) + 200 g del agregado (51 por 100 g)
    igual(await p.evaluate(() => __T.nutrition_logs.at(-1).kcal), 165 + 102, 'calorías registradas');
    igual(await p.evaluate(() => [...new Set(__pet.map(q => q.tipo))]), ['ids'], 'consultas de alimentos del paciente');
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
    const paciente = /paciente/.test(nombre);
    const ctx = await nav.newContext({ viewport: paciente ? { width: 390, height: 844 } : { width: 1366, height: 860 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(15000);
    let p;
    try {
      await f(async (q, respuesta) => {
        p = await ctx.newPage();
        p.on('pageerror', e => errores.push(e.message));
        p.on('dialog', d => d.type() === 'prompt' ? d.accept(respuesta || '') : d.accept());
        await p.goto('http://localhost:' + srv.address().port + '/' + q);
        await p.waitForFunction(() => window.__T && window.CBS && !document.querySelector('#root .boot'));
        await preparar(p);
        return p;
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
