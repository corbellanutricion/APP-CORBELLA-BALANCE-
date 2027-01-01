// Comidas del paciente: qué le toca en Hoy, qué registró, cambiar un alimento, armar su plato y la lista de súper.
// node pruebas/nutricion.js [texto]
// Base INVENTADA, nunca toca Supabase.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

// La Comida de Jorge (p6) con dos platillos y sus porciones. El pollo con arroz suma 554 kcal.
const preparar = p => p.evaluate(() => {
  const poner = (id, d) => { const f = __T.foods.find(x => x.id === id); f ? Object.assign(f, d) : __T.foods.push({ id, base_unit: 'g', household_measure: null, household_measure_g: null, usda_fdc_id: null, ...d }); };
  poner('f0', { portion_g: 30 });
  poner('f2', { name: 'Arroz blanco', portion_g: 50, household_measure: '⅓ taza' });
  poner('f3', { portion_g: 30, household_measure: '1 pieza', household_measure_g: 30 });
  poner('f4', { portion_g: 30, household_measure: '⅓ pieza' });
  poner('sal', { name: 'Sal', category: 'otro', kcal: 0, protein: 0, carbs: 0, fat: 0, portion_g: 1 });
  poner('pan', { name: 'Pan integral', category: 'carbohidrato', kcal: 250, protein: 10, carbs: 43, fat: 3, portion_g: 30, household_measure: '1 rebanada', household_measure_g: 30 });
  poner('granola', { name: 'Granola', category: 'carbohidrato', kcal: 490, protein: 11, carbs: 62, fat: 22, portion_g: 40 });
  const m = __T.plan_meals.find(x => x.patient_id === 'p6' && x.name === 'Comida').id;
  const arroz = __T.menu_items.filter(i => i.menu_id === 'm1');
  arroz[0].qty = 120; arroz[1].qty = 200; arroz[2].qty = 60;
  __T.menu_items.push({ id: 'mi_sal', menu_id: 'm1', food_id: 'sal', qty: 5, sort: 3 });
  __T.plan_meal_options.push({ id: 'po_2', plan_meal_id: m, menu_id: 'm2', scale: 1, custom_items: null });
  [['proteina', 4], ['carbohidrato', 4], ['grasa', 2]].forEach(([group_name, portions]) => __T.plan_meal_equivalences.push({ plan_meal_id: m, group_name, portions }));
  __T.nutrition_logs = __T.nutrition_logs.filter(l => l.patient_id !== 'p6');
  return m;
});
const abrirNutricion = async p => {
  await p.getByRole('button', { name: 'Nutrición', exact: true }).click();
  await p.getByText('Plan nutricional').waitFor();
};
const irAHoy = async p => { await p.getByRole('button', { name: 'Hoy', exact: true }).click(); await hoy(p).waitFor(); };
const salirYVolver = async p => { await irAHoy(p); await abrirNutricion(p); };
// La tarjeta de comida de la pantalla Hoy, y lo que dice
const hoy = p => p.locator('main .cb-card').filter({ hasText: /Llevas \d de \d comidas?/ });
const hoyDice = async (p, ...textos) => { for (const t of textos) await hoy(p).getByText(t, { exact: true }).waitFor().catch(async () => igual(await textoDe(hoy(p)), t, 'la tarjeta de Hoy')); };
const enHoy = (p, nombre) => hoy(p).getByRole('button', { name: nombre, exact: true });
const fondo = b => b.evaluate(n => getComputedStyle(n).backgroundColor);
const ROJO = 'rgb(200, 16, 46)';
// La lista de súper: renglones como "Arroz blanco 1.4 kg"
const abrirSuper = async p => { await p.getByRole('button', { name: 'Lista de súper' }).click(); await p.getByText('¿Para cuántos días?').waitFor(); };
const compras = async p => (await p.locator('label:has(input[type=checkbox])').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim());
const cabeza = p => p.getByRole('button', { name: /^Comida, 14:30/ });
const tarjeta = p => cabeza(p).locator('../..');
const dice = async (p, texto) => { await p.waitForFunction(t => [...document.querySelectorAll('button[aria-expanded]')].some(b => b.innerText.replace(/\s+/g, ' ').trim() === t), texto).catch(async () => igual((await cabeza(p).innerText()).replace(/\s+/g, ' ').trim(), texto, 'la tarjeta')); };
const marcar = p => p.getByRole('checkbox', { name: 'Marcar Comida como comido' });
const registros = p => p.evaluate(() => __T.nutrition_logs.filter(l => l.patient_id === 'p6').map(l => [l.meal_name, l.menu_id, l.kcal]));
const registrada = p => p.getByText('Comida, 14:30, registrada').waitFor();
const platillo = (p, nombre) => tarjeta(p).getByRole('radio', { name: nombre, exact: true }); // los de su plan, para elegir
const ver = async (p, nombre) => { if (await cabeza(p).getAttribute('aria-expanded') === 'false') await cabeza(p).click(); await platillo(p, nombre).click(); };
const cambiar = async (p, uno, otro) => { await tarjeta(p).getByRole('button', { name: new RegExp('^Cambiar ' + uno) }).click(); await p.getByRole('button', { name: new RegExp('^' + otro) }).click(); };
const textoDe = async l => (await l.innerText()).replace(/\s+/g, ' ').trim();
const lista = p => p.getByText(/^Tu plan dice/).locator('..'); // la ventana para cambiar un alimento
const calorias = (p, n) => tarjeta(p).getByText(n + ' kcal', { exact: true }).waitFor();
// Vitaminas INVENTADAS: 10 de cada una por 100 g, así la cuenta sale a mano. El día trae 1,100 g y 5 g de sal: 110.5 de cada una.
const conVitaminas = (...sin) => `() => __T.foods.forEach(f => { f.micros = ${JSON.stringify(sin)}.includes(f.id) ? null : Object.fromEntries(CB_MICROS.map(x => [x.k, 10])); })`;
const vitaminas = async p => { const b = p.getByRole('button', { name: 'Vitaminas y minerales', exact: true }); if (await b.getAttribute('aria-expanded') === 'false') await b.click(); return b.locator('..'); };
// El coach edita el plan de Jorge: la tarjeta con el aviso y la tabla
const editarPlan = async (abrir, ...sin) => {
  const { p } = await abrir({ coach: '#/clientes/p6/seguimiento', antes: conVitaminas(...sin) }), t = p.getByText('Micronutrientes (promedio de las opciones de cada comida)');
  await p.getByRole('tab', { name: 'Nutrición', exact: true }).first().click();
  await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click();
  await t.click();
  return t.locator('../..');
};
// Un grupo de esa lista: { titulo: ["Vitamina C 110 de 90 mg", ...] }
const grupoDe = async (p, titulo) => { const t = (await vitaminas(p)).getByText(titulo, { exact: true }); return await t.count() ? t.locator('..').evaluate(n => [...n.lastElementChild.children].map(x => x.innerText.replace(/\s+/g, ' ').trim())) : []; };
const ARROZ = 'Comida, 14:30 Pollo con arroz', TACOS = 'Comida, 14:30 Tacos de pollo';

const pruebas = {
  async 'la tarjeta dice la opción que registró, aunque salga y vuelva'(abrir) {
    const { p } = await abrir();
    await dice(p, ARROZ);
    await ver(p, 'Tacos de pollo');
    await dice(p, TACOS);
    await marcar(p).click();
    await registrada(p);
    await salirYVolver(p);
    await registrada(p);
    await dice(p, 'Comida, 14:30, registrada Tacos de pollo');
    igual(await marcar(p).getAttribute('aria-checked'), 'true', 'la marca');
    igual(await registros(p), [['Comida', 'm2', 652]], 'lo guardado');
  },

  async 'desde otro teléfono también sale lo que registró, y su propio plato con sus calorías'(abrir) {
    const { p, comida } = await abrir({ antes: id => __T.nutrition_logs.push({ id: 'nl_x', patient_id: 'p6', coach_id: 'c', date: CB.TODAY, meal_name: 'Comida', plan_meal_id: id, menu_id: null, kcal: 611, protein: 40, carbs: 60, fat: 20 }) });
    await dice(p, 'Comida, 14:30, registrada Tu propio plato');
    await cabeza(p).click();
    await calorias(p, 611);
    await p.getByRole('button', { name: 'Volver a los platillos de tu plan' }).click();
    await dice(p, ARROZ);
    await tarjeta(p).getByText('Ya registraste tu propio plato. Si marcas este platillo, lo reemplaza.').waitFor();
    await cabeza(p).click(); // al recogerla vuelve a decir lo que registró
    await dice(p, 'Comida, 14:30, registrada Tu propio plato');
    await marcar(p).click();
    await p.waitForFunction(id => !__T.nutrition_logs.some(l => l.plan_meal_id === id && l.patient_id === 'p6'), comida);
  },

  async 'marcar otra opción reemplaza la que ya estaba, no suma dos'(abrir) {
    const { p } = await abrir();
    await marcar(p).click();
    await registrada(p);
    await ver(p, 'Tacos de pollo');
    igual(await marcar(p).getAttribute('aria-checked'), 'false', 'viendo otra opción, la marca');
    await tarjeta(p).getByText('Ya registraste Pollo con arroz. Si marcas este platillo, lo reemplaza.').waitFor();
    await marcar(p).click();
    await registrada(p);
    igual(await registros(p), [['Comida', 'm2', 652]], 'lo guardado');
  },

  async 'un registro sin comida de plan se corrige, no se duplica'(abrir) { // pasa cuando el coach vuelve a guardar el plan
    const { p, comida } = await abrir({ antes: () => __T.nutrition_logs.push({ id: 'nl_x', patient_id: 'p6', coach_id: 'c', date: CB.TODAY, meal_name: 'Comida', plan_meal_id: null, menu_id: 'm1', kcal: 554, protein: 1, carbs: 1, fat: 1 }) });
    await dice(p, 'Comida, 14:30, registrada Pollo con arroz');
    await ver(p, 'Tacos de pollo');
    await marcar(p).click();
    await dice(p, 'Comida, 14:30, registrada Tacos de pollo');
    igual(await p.evaluate(() => __T.nutrition_logs.filter(l => l.patient_id === 'p6').map(l => [l.id, l.plan_meal_id, l.menu_id, l.kcal])), [['nl_x', comida, 'm2', 652]], 'lo guardado');
  },

  async 'si el coach quitó el platillo que registró, la tarjeta lo sigue diciendo'(abrir) {
    const { p } = await abrir({ antes: id => __T.nutrition_logs.push({ id: 'nl_x', patient_id: 'p6', coach_id: 'c', date: CB.TODAY, meal_name: 'Comida', plan_meal_id: id, menu_id: 'm0', kcal: 410, protein: 30, carbs: 30, fat: 15 }) });
    await dice(p, 'Comida, 14:30, registrada Huevos con nopales');
    await cabeza(p).click();
    await calorias(p, 410);
    await p.getByRole('button', { name: 'Volver a los platillos de tu plan' }).click();
    await dice(p, ARROZ);
  },

  async 'el mismo menú dos veces: dice la cantidad que registró'(abrir) {
    const { p } = await abrir({ antes: id => {
      __T.plan_meal_options.find(o => o.id === 'po_2').menu_id = 'm1'; __T.plan_meal_options.find(o => o.id === 'po_2').scale = 1.5;
      __T.nutrition_logs.push({ id: 'nl_x', patient_id: 'p6', coach_id: 'c', date: CB.TODAY, meal_name: 'Comida', plan_meal_id: id, menu_id: 'm1', kcal: 831, protein: 1, carbs: 1, fat: 1 });
    } });
    await registrada(p);
    await cabeza(p).click();
    igual(await platillo(p, 'Pollo con arroz, 831 kcal').getAttribute('aria-checked'), 'true', 'la segunda');
    igual(await platillo(p, 'Pollo con arroz, 554 kcal').getAttribute('aria-checked'), 'false', 'la primera');
    await calorias(p, 831);
  },

  async 'el nombre que el coach le pone a un platillo se guarda y lo ve el paciente'(abrir) {
    const { p } = await abrir({ coach: '#/clientes/p6/seguimiento' });
    await p.getByRole('tab', { name: 'Nutrición', exact: true }).first().click();
    const ajustar = async () => { await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click(); await p.getByTitle('Ajustar este menú').nth(1).click(); return p.getByText(/Nombre para este paciente/).locator('..').locator('input'); };
    await (await ajustar()).fill('Pollo de la abuela');
    await p.getByRole('button', { name: 'Aplicar a esta comida' }).click();
    await p.getByRole('button', { name: 'Guardar y activar' }).click();
    const fila = () => p.evaluate(() => { const m = __T.plan_meals.filter(x => x.patient_id === 'p6' && x.name === 'Comida').pop(); return __T.plan_meal_options.find(o => o.plan_meal_id === m.id && o.menu_id === 'm1').custom_items; });
    await p.waitForFunction(() => __T.plan_meal_options.some(o => (o.custom_items || []).some(c => c.customName)));
    const guardado = await fila();
    igual(guardado.map(c => [c.foodId, +c.qty]), [['f0', 120], ['f2', 200], ['f4', 60], ['sal', 5]], 'los alimentos no cambian');
    igual(guardado.map(c => c.customName || null), ['Pollo de la abuela', null, null, null], 'el nombre');
    await p.waitForTimeout(300);
    igual(await (await ajustar()).inputValue(), 'Pollo de la abuela', 'al volver a editar');
    igual(await p.evaluate(async () => { const o = (await CBS.getActiveNutritionPlan('p6')).meals[1].options[0]; return [o.customName, o.customItems.some(c => 'customName' in c)]; }), ['Pollo de la abuela', false], 'lo que lee el paciente');
  },

  async 'el paciente ve el nombre del coach, con un plan de antes o con uno nuevo'(abrir) {
    const { p } = await abrir({ antes: () => { const o = __T.plan_meal_options.find(x => x.menu_id === 'm1' && x.patient_id === 'p6' || x.plan_meal_id === __T.plan_meals.find(m => m.patient_id === 'p6' && m.name === 'Comida').id); o.custom_items = [{ foodId: 'f0', qty: 120, customName: 'Pollo de la abuela' }, { foodId: 'f2', qty: 200 }]; } });
    await dice(p, 'Comida, 14:30 Pollo de la abuela');
    await p.getByRole('button', { name: 'Lista de súper' }).click();
    await p.getByRole('button', { name: 'Elegir opciones' }).click();
    await p.getByText('Pollo de la abuela', { exact: false }).last().waitFor();
  },

  async 'cambiar un alimento: opciones que valen lo mismo, y se registra lo que comió'(abrir) {
    const { p } = await abrir();
    await calorias(p, 554);
    igual(await p.getByText('Toca el alimento y cámbialo por otro que vale lo mismo.').count(), 1, 'la pista sale una vez, no en cada comida');
    igual([await tarjeta(p).getByRole('button', { name: /^Cambiar Sal/ }).count(), await tarjeta(p).getByText('Sal', { exact: true }).count()], [0, 1], 'la sal se ve y no se cambia');
    await tarjeta(p).getByRole('button', { name: 'Cambiar Arroz blanco, 1⅓ tazas, 200 g' }).click();
    await lista(p).getByText('Tu plan dice 1⅓ tazas (200 g). Cualquiera de estos vale lo mismo. El cambio es solo por hoy.').waitFor();
    await lista(p).getByRole('button', { name: /^Tortilla/ }).waitFor();
    // 4 porciones: ni el arroz que se cambia, ni la granola, que le sube 520 kcal al platillo
    igual((await lista(p).getByRole('button').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()).filter(t => / g$/.test(t)), ['Pan integral 4 rebanadas 120 g', 'Tortilla de maíz 4 piezas 120 g'], 'la lista corta');
    await lista(p).getByRole('button', { name: 'Ver más alimentos' }).click();
    igual(await textoDe(lista(p).getByRole('button', { name: /^Granola/ })), 'Granola 520 kcal más que tu plan 160 g', 'los que no dejan igual el platillo lo dicen');
    await lista(p).getByRole('button', { name: /^Tortilla/ }).click();
    await calorias(p, 556);
    igual(await textoDe(tarjeta(p).getByRole('button', { name: /^Cambiar Tortilla/ })), 'Tortilla de maíz En lugar de Arroz blanco 4 piezas 120 g', 'el renglón');
    await tarjeta(p).getByText('Mañana regresa el platillo de tu plan.').waitFor();
    await marcar(p).click();
    await registrada(p);
    igual(await registros(p), [['Comida', 'm1', 556]], 'lo guardado');
    await salirYVolver(p);
    await registrada(p);
    await cabeza(p).click();
    await tarjeta(p).getByText('En lugar de Arroz blanco').waitFor();
  },

  async 'un cambio de ayer ya no sale hoy'(abrir) {
    const ayer = id => JSON.stringify({ fecha: CB.addDays(CB.TODAY, -1), sel: { [id]: 'm2' }, cambios: { [id]: { m1: { f2: 'f3' } } } });
    const { p } = await abrir({ antes: `id => localStorage.setItem('cb_cambios_p6', (${ayer})(id))` });
    await calorias(p, 554);
    await dice(p, ARROZ);
    igual(await tarjeta(p).getByText('En lugar de').count(), 0, 'cambios');
  },

  async 'cambiar en una comida ya registrada corrige el registro; regresar también'(abrir) {
    const { p } = await abrir();
    await marcar(p).click();
    await registrada(p);
    await cabeza(p).click();
    await cambiar(p, 'Arroz', 'Pan integral');
    await calorias(p, 594);
    igual(await registros(p), [['Comida', 'm1', 594]], 'con pan');
    await tarjeta(p).getByRole('button', { name: /^Cambiar Pan integral/ }).click();
    await p.getByRole('button', { name: /^Regresar a Arroz blanco/ }).click();
    await calorias(p, 554);
    igual(await registros(p), [['Comida', 'm1', 554]], 'de regreso');
  },

  async 'si el registro no se corrige, la tarjeta no dice otra cosa'(abrir) {
    const { p } = await abrir();
    await marcar(p).click();
    await registrada(p);
    await cabeza(p).click();
    await p.evaluate(() => { window.__log = CBS.logMeal; CBS.logMeal = async () => ({ error: 'permiso' }); });
    await cambiar(p, 'Arroz', 'Pan integral');
    await tarjeta(p).getByRole('alert').getByText('No se pudo guardar.').waitFor();
    await tarjeta(p).getByRole('button', { name: /^Cambiar Arroz blanco/ }).waitFor();
    await calorias(p, 554);
    igual(await registros(p), [['Comida', 'm1', 554]], 'lo guardado');
  },

  async 'cuando ninguno deja iguales las calorías, lo dice'(abrir) {
    const { p } = await abrir({ antes: () => { __T.foods = __T.foods.filter(f => f.id !== 'f3' && f.id !== 'pan'); } });
    await tarjeta(p).getByRole('button', { name: /^Cambiar Arroz/ }).click();
    await p.getByText(/Los otros alimentos cambian las calorías de este platillo/).waitFor();
    await p.getByRole('button', { name: 'Ver más alimentos' }).click();
    await p.getByRole('button', { name: /^Granola 520 kcal más que tu plan/ }).waitFor();
  },

  async 'armar otro plato va en lugar del platillo, y la lista del súper lo sigue'(abrir) {
    const { p, comida } = await abrir();
    await p.getByRole('button', { name: 'Prefiero armar otro plato' }).click();
    await dice(p, 'Comida, 14:30 Tu propio plato');
    igual(await tarjeta(p).getByText('Arroz blanco').count(), 0, 'ya no sale el platillo');
    await marcar(p).click();
    await tarjeta(p).getByRole('alert').getByText('Elige primero los alimentos de tu plato.').waitFor();
    igual(await registros(p), [], 'sin alimentos no registra');
    await p.getByRole('button', { name: 'Elige tu alimento' }).nth(1).click();
    await p.getByRole('button', { name: /^Pan integral/ }).click();
    igual(await tarjeta(p).getByRole('alert').count(), 0, 'el aviso se quita');
    await p.getByRole('button', { name: 'Lista de súper' }).click();
    await p.getByText('Pan integral').last().waitFor();
    await p.getByRole('button', { name: 'Cerrar', exact: true }).last().click();
    await marcar(p).click();
    await registrada(p);
    igual(await registros(p), [['Comida', null, 300]], 'lo guardado');
    await salirYVolver(p);
    await dice(p, 'Comida, 14:30, registrada Tu propio plato');
    igual(await p.evaluate(() => JSON.parse(localStorage.getItem('cb_mymenu_p6'))), { [comida + '_carbohidrato_rows']: [{ f: 'pan', p: 4 }] }, 'su plato');
  },

  async '"+ Agregar otro alimento" siempre está a la vista y reparte las porciones'(abrir) {
    const { p } = await abrir();
    await p.getByRole('button', { name: 'Prefiero armar otro plato' }).click();
    const agregar = p.getByRole('button', { name: '+ Agregar otro alimento' });
    igual(await agregar.count(), 3, 'uno por grupo');
    const porciones = () => p.getByLabel('Porciones').evaluateAll(e => e.map(x => x.value));
    igual(await porciones(), ['4', '4', '2'], 'al abrir');
    await agregar.nth(1).click();
    igual(await porciones(), ['4', '2', '2', '2'], 'se reparten');
    await p.getByRole('button', { name: 'Quitar alimento' }).last().click();
    igual(await porciones(), ['4', '4', '2'], 'al quitarlo regresan');
    await p.getByLabel('Porciones').nth(1).fill('1.5');
    await agregar.nth(1).click();
    igual(await porciones(), ['4', '1.5', '2.5', '2'], 'toma las que faltan');
  },

  async 'una comida sin platillo conserva sus equivalentes, y la marca guarda lo que armó'(abrir) {
    const { p } = await abrir({ antes: id => { __T.plan_meal_options = __T.plan_meal_options.filter(o => o.plan_meal_id !== id); } });
    await dice(p, 'Comida, 14:30 Arma tu comida con equivalentes');
    await p.getByText('Equivalentes', { exact: true }).waitFor();
    await p.getByText('Arma tu menú con tus equivalentes').click();
    await p.getByRole('button', { name: 'Elige tu alimento' }).nth(1).click();
    await p.getByRole('button', { name: /^Pan integral/ }).click();
    await marcar(p).click();
    await registrada(p);
    igual(await registros(p), [['Comida', null, 300]], 'lo guardado');
  },
};

// ── Pantalla Hoy ──
Object.assign(pruebas, {
  async 'Hoy enseña el platillo que sigue, y "Ya la comí" guarda lo que tenía elegido'(abrir) {
    const { p } = await abrir({ hora: '13:00:00' });
    await ver(p, 'Tacos de pollo');
    await irAHoy(p);
    await hoyDice(p, 'Te toca: Comida, 14:30', 'Tacos de pollo', 'Llevas 0 de 3 comidas', 'Te falta marcar: Desayuno');
    igual(await fondo(enHoy(p, 'Ya la comí')) === ROJO, false, 'con entrenamiento pendiente, el rojo es el de entrenar');
    await enHoy(p, 'Ya la comí').click();
    await hoyDice(p, 'Registraste Tacos de pollo.', 'Te toca: Cena, 20:30', 'Llevas 1 de 3 comidas');
    igual(await registros(p), [['Comida', 'm2', 652]], 'lo guardado');
    await enHoy(p, 'Deshacer').click();
    await hoyDice(p, 'Te toca: Comida, 14:30', 'Llevas 0 de 3 comidas');
    igual([await registros(p), await enHoy(p, 'Deshacer').count()], [[], 0], 'se quitó');
    await enHoy(p, 'Ya la comí').click();
    await hoyDice(p, 'Llevas 1 de 3 comidas');
    await abrirNutricion(p);
    await dice(p, 'Comida, 14:30, registrada Tacos de pollo');
  },

  async 'en Hoy también cuenta el alimento que cambió'(abrir) {
    const { p } = await abrir({ hora: '13:00:00' });
    await cambiar(p, 'Arroz', 'Tortilla');
    await calorias(p, 556);
    await irAHoy(p);
    await hoyDice(p, 'Con Tortilla de maíz en lugar de Arroz blanco.');
    await enHoy(p, 'Ya la comí').click();
    await hoyDice(p, 'Llevas 1 de 3 comidas');
    igual(await registros(p), [['Comida', 'm1', 556]], 'lo guardado');
  },

  async '"Ver cantidades" y "Te falta marcar" abren Nutrición en esa comida'(abrir) {
    const { p, comida } = await abrir({ hora: '13:00:00', enHoy: true });
    const arriba = id => p.waitForFunction(x => { const t = document.getElementById('cb-comida-' + x); return t && Math.abs(t.getBoundingClientRect().top - 82) < 40; }, id);
    await enHoy(p, 'Ver cantidades').click();
    await arriba(comida);
    await irAHoy(p);
    await enHoy(p, 'Te falta marcar: Desayuno').click();
    await p.getByText('Plan nutricional').waitFor();
    igual(await p.evaluate(() => scrollY < 700), true, 'llega al desayuno');
  },

  async 'al marcar todo dice "Listo por hoy", y sin entrenamiento su botón es el rojo'(abrir) {
    const { p } = await abrir({ hora: '07:30:00', base: `__T.programs = __T.programs.filter(x => x.patient_id !== 'p6');`, enHoy: true });
    igual(await fondo(enHoy(p, 'Ya la comí')), ROJO, 'el botón');
    for (const n of [1, 2, 3]) { await enHoy(p, 'Ya la comí').click(); await hoyDice(p, `Llevas ${n} de 3 comidas`); }
    await hoyDice(p, 'Listo por hoy', 'Ya registraste tus 3 comidas del día.');
    igual(await enHoy(p, 'Ya la comí').count(), 0, 'ya no hay nada que marcar');
  },

  async 'sin señal: se marca, se ve en las dos pantallas, se puede deshacer y se manda sola una vez'(abrir) {
    const { p, ctx } = await abrir({ hora: '13:00:00', enHoy: true });
    const fila = () => p.evaluate(() => JSON.parse(localStorage.getItem('cb_pending_meal_logs') || '[]').map(x => x.mealName));
    await ctx.setOffline(true);
    await enHoy(p, 'Ya la comí').click();
    await hoyDice(p, 'Registraste Pollo con arroz. Se enviará sola cuando tengas señal.', 'Llevas 1 de 3 comidas');
    igual([await registros(p), await fila()], [[], ['Comida']], 'queda en el teléfono');
    await enHoy(p, 'Deshacer').click();
    await hoyDice(p, 'Llevas 0 de 3 comidas');
    igual(await fila(), [], 'al deshacer sale de la fila');
    await enHoy(p, 'Ya la comí').click();
    await hoyDice(p, 'Llevas 1 de 3 comidas');
    await abrirNutricion(p);
    await dice(p, 'Comida, 14:30, registrada Pollo con arroz');
    await ctx.setOffline(false);
    await p.waitForFunction(() => __T.nutrition_logs.some(l => l.patient_id === 'p6'));
    await salirYVolver(p);
    await dice(p, 'Comida, 14:30, registrada Pollo con arroz');
    igual([await registros(p), await fila()], [[['Comida', 'm1', 554]], []], 'se mandó una vez');
  },

  async 'Hoy con una comida sin platillo, y con un plan sin comidas'(abrir) {
    const quitar = `id => { __T.plan_meal_options = __T.plan_meal_options.filter(o => o.plan_meal_id !== id); }`;
    const { p, comida } = await abrir({ hora: '13:00:00', antes: quitar, enHoy: true });
    await hoyDice(p, 'Te toca: Comida, 14:30', 'Arma tu comida con equivalentes');
    igual([await enHoy(p, 'Armar mi comida').count(), await enHoy(p, 'Ya la comí').count()], [1, 0], 'se arma en Nutrición');
    await p.evaluate(id => { __T.plan_meal_equivalences = __T.plan_meal_equivalences.filter(x => x.plan_meal_id !== id); }, comida);
    await abrirNutricion(p); await irAHoy(p);
    await hoyDice(p, 'Sin menú asignado', 'Tu coach aún no asigna un menú para esta comida.');
    // Si ninguna comida trae platillo ni equivalentes, o el plan no trae comidas, quedan los números del día
    for (const quitar of [() => { const suyas = __T.plan_meals.filter(m => m.patient_id === 'p6').map(m => m.id); ['plan_meal_options', 'plan_meal_equivalences'].forEach(t => { __T[t] = __T[t].filter(x => !suyas.includes(x.plan_meal_id)); }); }, () => { __T.plan_meals = __T.plan_meals.filter(m => m.patient_id !== 'p6'); }]) {
      await p.evaluate(quitar);
      await abrirNutricion(p);
      await p.getByRole('button', { name: 'Hoy', exact: true }).click();
      await p.getByText('de 2400 kcal', { exact: true }).waitFor();
      igual([await hoy(p).count(), await p.getByText('Sin menú asignado').count()], [0, 0], 'solo los números');
    }
  },

  async 'qué comida toca según la hora, aunque el coach escriba el horario a su manera'(abrir) {
    const { p } = await abrir();
    const toca = (comidas, hora, marcadas = []) => p.evaluate(([c, h, x]) => {
      const meals = c.map(([name, time], id) => ({ id, name, time })), [a, b] = h.split(':');
      const r = cbComidaQueToca(meals, m => x.includes(m.name), a * 60 + +b);
      return [r.toca && r.toca.name, r.atras.map(m => m.name).join()];
    }, [comidas, hora, marcadas]);
    const tres = [['Desayuno', '08:00'], ['Comida', '14:30'], ['Cena', '20:30']];
    for (const [hora, marcadas, esperado] of [
      ['06:00', [], ['Desayuno', '']], ['11:10', [], ['Desayuno', '']], ['11:20', [], ['Comida', 'Desayuno']], ['23:50', [], ['Cena', 'Desayuno,Comida']],
      ['08:10', ['Desayuno'], ['Comida', '']], ['15:00', ['Comida'], ['Cena', 'Desayuno']], ['21:00', ['Desayuno', 'Cena'], [null, 'Comida']], ['21:00', ['Desayuno', 'Comida', 'Cena'], [null, '']]
    ]) igual(await toca(tres, hora, marcadas), esperado, hora + ' con ' + marcadas);
    igual(await toca([['Comida', '2:30 pm'], ['Cena', '8:30'], ['Desayuno', '8'], ['Colación', '11 am']], '10:30', ['Desayuno']), ['Colación', ''], 'en desorden y a su manera');
    igual(await toca([['Desayuno', ''], ['Comida', '14:30'], ['Cena', '']], '15:00', ['Comida']), ['Cena', 'Desayuno'], 'sin horario');
  }
});

// ── Lista de súper ──
Object.assign(pruebas, {
  async 'la lista de súper multiplica por los días, en piezas lo que se compra por pieza'(abrir) {
    const { p } = await abrir({ antes: id => { __T.plan_meal_options = __T.plan_meal_options.filter(o => o.plan_meal_id === id); __T.foods.find(f => f.id === 'f2').name = 'Arroz blanco cocido'; } });
    await cambiar(p, 'Arroz', 'Pan integral');
    await abrirSuper(p);
    const arroz = async () => (await compras(p)).filter(t => /^(Arroz|Pan|Aguacate)/.test(t));
    await p.getByText('Lo que cambiaste hoy cuenta solo un día.', { exact: false }).waitFor();
    await p.getByText('No incluye Desayuno, Cena: ahí todavía no eliges tus alimentos.').waitFor();
    igual(await arroz(), ['Arroz blanco cocido 1.2 kg ya cocido', 'Pan integral 4 rebanadas 120 g', 'Aguacate 5 piezas 420 g'], '7 días, con el cambio de hoy');
    await p.getByRole('button', { name: '3 días' }).click();
    igual(await arroz(), ['Arroz blanco cocido 400 g ya cocido', 'Pan integral 4 rebanadas 120 g', 'Aguacate 2 piezas 180 g'], '3 días');
    await p.getByRole('button', { name: '1 día' }).click();
    igual(await arroz(), ['Pan integral 4 rebanadas 120 g', 'Aguacate 1 pieza 60 g'], '1 día');
  },

  async 'al elegir varios platillos la lista reparte los días, y todo sigue igual al volver a abrirla'(abrir) {
    const { p } = await abrir();
    await abrirSuper(p);
    await p.getByRole('button', { name: 'Elegir opciones' }).click();
    const comida = p.getByRole('group', { name: 'Comida' });
    const platillos = async () => (await comida.getByRole('checkbox').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim());
    igual(await platillos(), ['Pollo con arroz 7 días', 'Tacos de pollo'], 'empieza con el que tiene elegido');
    await comida.getByRole('checkbox', { name: /Tacos/ }).click();
    igual(await platillos(), ['Pollo con arroz 4 días', 'Tacos de pollo 3 días'], 'se reparten');
    const arroz = p.locator('label', { hasText: 'Arroz blanco' });
    igual(await textoDe(arroz), 'Arroz blanco 800 g', '4 días de arroz');
    await arroz.click();
    await p.getByText(/^1 de \d+ en el carrito$/).waitFor();
    await p.getByRole('button', { name: 'Cerrar', exact: true }).last().click();
    await salirYVolver(p);
    await abrirSuper(p);
    igual([await platillos(), await arroz.locator('input').isChecked()], [['Pollo con arroz 4 días', 'Tacos de pollo 3 días'], true], 'al volver a abrirla');
    await p.getByRole('button', { name: 'Desmarcar todo' }).click();
    igual(await arroz.locator('input').isChecked(), false, 'desmarcar');
  },

  async 'cuánto comprar de cada cosa'(abrir) {
    const { p } = await abrir();
    const cuanto = (f, g) => p.evaluate(([f, g]) => { const x = cbCantidadSuper({ id: 'x', base_unit: 'g', ...f }, g); return [x.cuanto, x.peso]; }, [f, g]);
    for (const [f, g, esperado] of [
      [{ category: 'proteina', household_measure: '1 pieza', household_measure_g: 50 }, 700, ['14 piezas', '700 g']],
      [{ category: 'proteina', household_measure: '2 piezas', household_measure_g: 60 }, 420, ['14 piezas', '420 g']],
      [{ category: 'proteina', portion_g: 30, household_measure: '1 lata', household_measure_g: 100 }, 175, ['2 latas', '175 g']],
      [{ category: 'proteina', portion_g: 30, household_measure: '1 lata', household_measure_g: 100 }, 205, ['2 latas', '205 g']],
      [{ category: 'grasa', portion_g: 30, household_measure: '⅓ pieza' }, 30, ['1 pieza', '30 g']],
      [{ category: 'grasa', household_measure: '10 piezas', household_measure_g: 10 }, 105, ['105 g', null]],
      [{ category: 'fruta', household_measure: '1 taza (12 piezas)', household_measure_g: 165 }, 1155, ['1.2 kg', null]],
      [{ category: 'fruta', household_measure: '1 pieza mediana (130 g)', household_measure_g: 130 }, 910, ['7 piezas medianas', '910 g']],
      [{ category: 'carbohidrato', household_measure: '2 tostadas', household_measure_g: 20 }, 280, ['28 tostadas', '280 g']],
      [{ category: 'lacteo', base_unit: 'ml', household_measure: '1 taza', household_measure_g: 240 }, 1680, ['1.7 L', null]],
      [{ category: 'grasa' }, 8, ['8 g', null]]
    ]) igual(await cuanto(f, g), esperado, g + ' de ' + f.household_measure);
  },

  async 'los platillos para elegir salen por su nombre'(abrir) {
    const { p } = await abrir({ antes: id => { const o = __T.plan_meal_options.find(x => x.plan_meal_id === id && x.menu_id === 'm1'); o.custom_items = __T.menu_items.filter(i => i.menu_id === 'm1').map((i, j) => ({ foodId: i.food_id, qty: i.qty, ...(j ? {} : { customName: 'Pollo de la abuela' }) })); } });
    const elegir = tarjeta(p).getByRole('radiogroup', { name: 'Platillo para Comida' }).getByRole('radio');
    await dice(p, 'Comida, 14:30 Pollo de la abuela');
    igual(await Promise.all([0, 1].map(async i => [await textoDe(elegir.nth(i)), await elegir.nth(i).getAttribute('aria-checked')])), [['Pollo de la abuela', 'true'], ['Tacos de pollo', 'false']], 'los dos platillos');
    igual(await p.getByText(/Opción \d/).count(), 0, '"Opción 1"');
    igual(await p.getByRole('radio').count(), 2, 'una comida con un solo platillo no pone a elegir');
    await elegir.nth(1).click();
    await dice(p, TACOS);
    igual(await elegir.nth(1).getAttribute('aria-checked'), 'true', 'el que tocó');
  },

  async 'crudo o cocido: manda el nombre, y si no lo dice, sus números'(abrir) {
    const { p } = await abrir({ antes: () => { Object.assign(__T.foods.find(f => f.id === 'f0'), { name: 'Pechuga de pavo', kcal: 135 }); __T.foods.find(f => f.id === 'f2').name = 'Arroz blanco cocido'; } });
    await salirYVolver(p);
    igual(await textoDe(tarjeta(p).getByRole('button', { name: 'Cambiar Pechuga de pavo, 120 g. Pésala ya cocida' })), 'Pechuga de pavo Pésala ya cocida 120 g', 'el pavo');
    igual(await textoDe(tarjeta(p).getByRole('button', { name: /^Cambiar Arroz/ })), 'Arroz blanco cocido Mídelo ya cocido 1⅓ tazas 200 g', 'el arroz');
    const como = (name, category, kcal, medida) => p.evaluate(([f, m]) => cbComoPesar(f, m), [{ name, category, kcal }, medida || null]);
    for (const [f, esperado] of [
      [['Salmón Crudo', 'proteina', 208], 'Pésalo crudo'], [['Mejillones', 'Proteína', 86], 'Pésalos crudos'], [['Lentejas cocidas', 'carbohidrato', 116, '½ taza'], 'Mídelas ya cocidas'],
      [['Pechuga de pollo asada', 'proteina', 165], 'Pésala ya asada'], [['Frijoles secos cocidos', 'carbohidrato', 127], 'Pésalos ya cocidos'], [['Pasta, seca', 'carbohidrato', 371], 'Pésala seca'],
      // el nombre manda sobre los números, y si el coach cambió las calorías ya no se supone nada
      [['Arrachera', 'proteina', 198], 'Pésala ya cocida'], [['Arrachera cruda', 'proteina', 164], 'Pésala cruda'], [['Arrachera', 'proteina', 164], null],
      // por pieza no se pesa; en verdura y fruta casi no cambia; lo que no se sabe no se dice
      [['Huevo cocido', 'proteina', 155, '2 piezas'], null], [['Espinaca cruda', 'verdura', 23], null], [['Manzana cruda', 'fruta', 52], null], [['Chuleta de pavo', 'proteina', 135], null], [['Tostada de maíz horneada', 'carbohidrato', 380], null]
    ]) igual(await como(...f), esperado, f.join(', '));
  },

  async 'vitaminas: con todos los datos dice qué cubre y qué no'(abrir) {
    const { p } = await abrir({ antes: conVitaminas() });
    await salirYVolver(p);
    await (await vitaminas(p)).getByText('Tu plan de hoy cubre 13 de 20').waitFor();
    igual((await grupoDe(p, 'Cubiertos')).slice(0, 2), ['Vitamina C 111 de 90 mg', 'Vitamina D 111 de 15 mcg'], 'cubiertos');
    igual(await grupoDe(p, 'Casi llegan'), ['Vitamina K 111 de 120 mcg'], 'casi');
    igual((await grupoDe(p, 'Abajo de lo recomendado')).map(t => t.replace(/ [\d,]+ de .*/, '')), ['Vitamina A', 'Folato', 'Calcio', 'Magnesio', 'Fósforo', 'Potasio'], 'abajo');
    igual(await grupoDe(p, 'Faltan datos'), [], 'sin datos');
    igual(await grupoDe(p, 'Otros'), ['Sodio 111 de máximo 2,300 mg', 'Azúcar 111 g', 'Colesterol 111 mg', 'Grasa saturada 111 g'], 'otros');
  },

  async 'vitaminas: un alimento sin datos no cuenta como cero'(abrir) {
    const { p } = await abrir({ antes: conVitaminas('f0', 'sal') }); // el pollo son 240 g: quedan 86 seguros
    await salirYVolver(p);
    const caja = await vitaminas(p);
    await caja.getByText('Tu plan de hoy cubre 12 de 20').waitFor();
    igual([await grupoDe(p, 'Casi llegan'), await grupoDe(p, 'Abajo de lo recomendado')], [[], []], 'no dice que falte nada');
    igual((await grupoDe(p, 'Faltan datos')).slice(0, 3), ['Vitamina A al menos 86 de 900 mcg', 'Vitamina C al menos 86 de 90 mg', 'Vitamina K al menos 86 de 120 mcg'], 'lo que no se sabe');
    await caja.getByText('No tenemos todo de: Pechuga de pollo, Sal. Tu plan puede traer más de lo que dice aquí.').waitFor(); // la sal, solo por el sodio
    igual((await grupoDe(p, 'Otros'))[0], 'Sodio al menos 86 de máximo 2,300 mg', 'el sodio');
  },

  async 'vitaminas: un aceite sin datos solo deja en duda las que van en la grasa'(abrir) {
    const { p } = await abrir({ antes: `() => { (${conVitaminas('f4')})(); Object.assign(__T.foods.find(f => f.id === 'f4'), { name: 'Aceite de oliva', fat: 100 }); }` }); // 60 y 120 g: quedan 92
    await salirYVolver(p);
    await (await vitaminas(p)).getByText('Tu plan de hoy cubre 13 de 20').waitFor();
    igual((await grupoDe(p, 'Faltan datos')).map(t => t.split(' al menos')[0]), ['Vitamina A', 'Vitamina K'], 'en duda');
    igual((await grupoDe(p, 'Abajo de lo recomendado'))[0], 'Folato 93 de 400 mcg', 'los minerales y las del grupo B sí se saben');
  },

  async 'vitaminas: cuenta lo que cambió hoy, y con una comida vacía no dice que falte'(abrir) {
    const { p } = await abrir({ antes: `id => { (${conVitaminas()})(); const cena = __T.plan_meals.find(m => m.patient_id === 'p6' && m.name === 'Cena').id; __T.plan_meal_options = __T.plan_meal_options.filter(o => o.plan_meal_id !== cena); }` });
    await salirYVolver(p);
    const caja = await vitaminas(p);
    await caja.getByText('Todavía no hay alimentos en: Cena. Tu plan puede traer más de lo que dice aquí.').waitFor();
    igual((await grupoDe(p, 'Faltan datos'))[0], 'Vitamina A al menos 75 de 900 mcg', '740 g y la sal');
    igual(await grupoDe(p, 'Abajo de lo recomendado'), [], 'no acusa');
    await cambiar(p, 'Arroz', 'Tortilla'); // 200 g de arroz por 120 g de tortilla, que en la lista viene sin estos datos
    await caja.getByText('Vitamina A', { exact: false }).locator('visible=true').first().waitFor();
    await p.waitForFunction(() => /al menos 67 de 900 mcg/.test(document.body.innerText)).catch(async () => igual((await grupoDe(p, 'Faltan datos'))[0], 'Vitamina A al menos 67 de 900 mcg', 'con la tortilla'));
  },

  async 'el editor de un alimento: cómo lo pesa su paciente y sus micronutrientes'(abrir) {
    const { p } = await abrir({ coach: '#/clientes', antes: () => { Object.assign(__T.foods.find(f => f.id === 'f0'), { name: 'Pechuga de pavo', kcal: 135, micros: { vitamin_a_mcg: 9, iron_mg: 1.04 } }); } });
    await p.getByText('Catálogos', { exact: true }).locator('..').getByText('Nutrición', { exact: true }).click();
    await p.getByText(/^Alimentos \(/).click();
    await p.getByPlaceholder(/Buscar alimento/).fill('de pavo');
    await p.getByRole('button', { name: 'Editar', exact: true }).first().click();
    await p.getByText('Tu paciente lee “Pésala ya cocida”. Para cambiarlo, escribe crudo o cocido en el nombre.').waitFor();
    await p.getByLabel('Nombre', { exact: true }).fill('Pechuga de pavo cruda');
    await p.getByText('Tu paciente lee “Pésala cruda”.', { exact: false }).waitFor();
    await p.getByText('Micronutrientes (por 100 g)').click();
    const dato = async n => textoDe(p.getByText(n, { exact: true }).locator('..'));
    igual([await dato('Vitamina A'), await dato('Hierro'), await dato('Calcio')], ['Vitamina A 9 mcg', 'Hierro 1.04 mg', 'Calcio sin datos'], 'los suyos');
  },

  async 'micronutrientes del coach: lo que no se sabe no lo da por faltante'(abrir) {
    const caja = await editarPlan(abrir, 'f0');
    await caja.getByText('Quizá falten 6 nutrientes importantes', { exact: true }).waitFor();
    await caja.getByText('No se sabe: estos alimentos no traen todos sus datos y el plan puede tener más. Pechuga de pollo.', { exact: true }).waitFor();
    await caja.getByText(/^Calcio \(al menos 9% de la meta\) — agrega: /).waitFor(); // el consejo de qué agregar se queda
    igual(await caja.getByText(/^Faltan? \d/).count(), 0, 'no asegura que falten');
    igual(await textoDe(caja.getByText('Vitamina A', { exact: true }).last().locator('..')), 'Vitamina A al menos 85.25 mcg meta 900 mcg · 9% o más', 'el renglón');
  },

  async 'micronutrientes del coach: con todos los datos sí dice qué falta'(abrir) {
    const caja = await editarPlan(abrir);
    await caja.getByText('Faltan 6 nutrientes importantes', { exact: true }).waitFor();
    await caja.getByText(/^Calcio \(11% de la meta\) — agrega: /).waitFor();
    igual([await caja.getByText(/Quizá|No se sabe|al menos/).count(), await textoDe(caja.getByText('Vitamina A', { exact: true }).last().locator('..'))], [0, 'Vitamina A 109.25 mcg meta 900 mcg · 12%'], 'sin dudas');
  }
});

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
      // `base`: cambios a la base inventada antes de que la app la lea; `antes`: los que caben después
      await f(async ({ antes, base, coach, hora, enHoy } = {}) => {
        ctx = await nav.newContext({ viewport: coach ? { width: 1366, height: 900 } : { width: 390, height: 844 }, serviceWorkers: 'block' });
        ctx.setDefaultTimeout(15000);
        if (base) await ctx.route('**/supabase.js', async r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'base-simulada.js'), 'utf8') + '\n' + base }));
        if (hora) await ctx.clock.install({ time: new Date('2027-01-05T' + hora) });
        p = await ctx.newPage();
        p.on('pageerror', e => errores.push(e.message));
        p.on('dialog', d => d.accept());
        await p.goto('http://localhost:' + srv.address().port + '/' + (coach || '?as=p6'));
        await p.waitForFunction(() => window.__T && window.CBS && !document.querySelector('#root .boot'));
        const comida = await preparar(p);
        if (antes) await p.evaluate(`(${antes})(${JSON.stringify(comida)})`);
        if (!coach) await abrirNutricion(p);
        if (enHoy) await irAHoy(p); // al volver a entrar lee lo que se acaba de preparar
        return { p, comida, ctx };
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
