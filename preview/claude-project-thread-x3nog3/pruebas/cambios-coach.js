// Cambio rápido de alimentos del coach y lo que no le gusta a la persona: node pruebas/cambios-coach.js — base INVENTADA.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

// Verduras, camarón y seis menús más. El plan de Mariana (p1): jitomate en 4 platillos, pepino en 1.
const preparar = (p, dieteticos) => p.evaluate(dieteticos => {
  const f = (id, name, category, kcal, protein, carbs, fat, portion_g, mas) => __T.foods.push({ id, name, category, kcal, protein, carbs, fat, base_unit: 'g', portion_g, household_measure: null, household_measure_g: null, usda_fdc_id: null, ...mas });
  f('v1', 'Jitomate (tomate Rojo)', 'verdura', 18, .9, 3.9, .2, 110); f('v2', 'Pepino', 'verdura', 16, .7, 3.6, .1, 110); f('v3', 'Calabacita (zucchini)', 'verdura', 17, 1.2, 3.1, .3, 90, { household_measure: '1 pieza', household_measure_g: 90 }); f('v4', 'Zanahoria', 'verdura', 41, .9, 9.6, .2, 40);
  f('v5', 'Ajo', 'verdura', 149, 6.4, 33, .5, 12); f('q1', 'Atún en Agua', 'proteina', 116, 26, 0, 1, 30); f('q2', 'Camarón Crudo', 'proteina', 99, 24, 0, .3, 40, { household_measure: '1 taza', household_measure_g: 40 }); f('q3', 'Carnitas', 'proteina', 280, 24, 0, 20, 20);
  f('usda1', 'Jitomates, rojos, maduros, crudos', 'verdura', 18, .9, 3.9, .2, 180, { household_measure: 'taza', household_measure_g: 180, usda_fdc_id: 1 });
  const m = (id, name, slot, items) => { __T.menus.push({ id, name, slot, image_url: null, dish_type: null }); items.forEach(([food_id, qty], j) => __T.menu_items.push({ id: id + j, menu_id: id, food_id, qty, sort: j })); };
  m('n1', 'Ensalada de Atún con Jitomate', 'Cena', [['q1', 100], ['v1', 60], ['v2', 50], ['f4', 30]]); m('n2', 'Pollo con Arroz, Jitomate y Aguacate', 'Comida', [['f0', 120], ['f2', 150], ['v1', 100], ['f4', 50]]);
  m('n3', 'Huevos a la Mexicana', 'Desayuno', [['f1', 100], ['v1', 50], ['f3', 60]]); m('n4', 'Tacos de Camarón', 'Cena', [['q2', 120], ['f3', 90], ['v3', 50]]);
  m('n5', 'Vaso de Jitomate', 'Colación', [['v1', 200]]); m('n6', 'Pollo con Calabacita', 'Comida', [['f0', 120], ['v3', 100], ['f2', 100]]);
  const comida = nombre => __T.plan_meals.find(x => x.patient_id === 'p1' && x.name === nombre).id;
  const opcion = (nombre, menu_id, mas) => __T.plan_meal_options.push({ id: 'x' + menu_id, plan_meal_id: comida(nombre), menu_id, scale: 1, custom_items: null, ...mas });
  opcion('Desayuno', 'n3'); opcion('Comida', 'n2', { scale: 1.1 }); opcion('Cena', 'n1', { custom_items: [{ foodId: 'q1', qty: 90 }, { foodId: 'v1', qty: 60, customName: 'x' }, { foodId: 'v2', qty: 50 }, { foodId: 'f5', qty: 15 }] }); opcion('Cena', 'n4'); opcion('Cena', 'n5');
  delete __T.plan_meal_options.find(o => o.id === 'xn1').custom_items[1].customName;
  __T.clinical_records = __T.clinical_records.filter(r => r.patient_id !== 'p1');
  if (dieteticos) __T.clinical_records.push({ id: 'cr', patient_id: 'p1', dieteticos, clinicos: { cirugias_previas: 'Rodilla' } });
}, dieteticos);
const abrirPlan = async p => {
  await p.getByRole('tab', { name: 'Nutrición', exact: true }).first().click();
  await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
  await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click();
  await p.getByText('Toca un ingrediente para cambiarlo').waitFor();
};
// Los ingredientes de cada platillo, como se leen: { 'Huevos a la Mexicana': ['Huevo 100 g', …] }
const platillos = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('button[title="Ajustar este menú"]')].map(b => {
  const tarjeta = b.parentElement.parentElement;
  return [tarjeta.innerText.split('\n').find(t => /^Op\. /.test(t)).replace(/^Op\. \d+ · /, ''), [...tarjeta.querySelectorAll('button[title*="Cambiar "]')].map(x => (x.querySelector('svg') ? '! ' : '') + x.innerText.trim())];
})));
const ventana = p => p.getByText('Arrastra para mover').or(p.locator('[title="Arrastra para mover esta ventana"]')).last().locator('..');
const elegir = async (p, nombre) => { await ventana(p).getByRole('button', { name: nombre }).first().click(); };
const sugeridos = p => ventana(p).locator('button').evaluateAll(bs => bs.map(b => b.innerText.replace(/\n/g, ' | ')).filter(t => / (g|ml)$/.test(t)));
const guardado = (p, menu) => p.evaluate(menu => { const o = __T.plan_meal_options.filter(x => x.menu_id === menu && x.patient_id === 'p1').at(-1); return o && { scale: o.scale, items: o.custom_items }; }, menu);

const pruebas = {
  async 'lee lo que no le gusta como lo escriben'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    const r = await p.evaluate(() => {
      const nombres = ['Jitomate (tomate Rojo)', 'Tomate cherry', 'Tomate verde', 'Cebolla morada', 'Atún en Agua', 'Camarón Crudo', 'Pan Integral', 'Pan Blanco', 'Arroz integral cocido', 'Aguacate', 'Aceite de aguacate', 'Leche entera', 'Leche de almendras sin azúcar', 'Queso Panela', 'Lomo de cerdo', 'Carne Molida 95/5', 'Hígado de res', 'Brócoli', 'Papa Cocida', 'Papaya', 'Ejote (judía Verde)', 'Champiñones'];
      const no = texto => nombres.filter(n => cbEvitar('', texto).alimento(n)).map(n => n.split(' (')[0]);
      return [['Jitomate, cebolla cruda y pescado'], ['Ninguno'], ['como de todo'], ['De todo menos brócoli'], ['Pan integral'], ['Aguacate'], ['Leche, me cae mal'], ['Lácteos'], ['Pescado, pero el atún sí'], ['mariscos excepto camarón'], ['carne de puerco'], ['No me gusta el hígado ni las papas'],
        ['tomate verde'], ['Hongos (el brócoli solo cocido)'], ['nada verde'], ['las verduras en general']].map(([t]) => t + ' = ' + no(t).join(', '));
    });
    igual(r, ['Jitomate, cebolla cruda y pescado = Jitomate, Tomate cherry, Cebolla morada, Atún en Agua', 'Ninguno = ', 'como de todo = ', 'De todo menos brócoli = Brócoli', 'Pan integral = Pan Integral', 'Aguacate = Aguacate', 'Leche, me cae mal = Leche entera',
      'Lácteos = Leche entera, Queso Panela', 'Pescado, pero el atún sí = ', 'mariscos excepto camarón = ', 'carne de puerco = Lomo de cerdo', 'No me gusta el hígado ni las papas = Hígado de res, Papa Cocida', 'tomate verde = Tomate verde', 'Hongos (el brócoli solo cocido) = Brócoli, Champiñones', 'nada verde = ', 'las verduras en general = '], 'gustos');
    igual(await p.evaluate(() => ['', 'Ninguno', 'N/A', 'como de todo', 'las verduras en general'].map(t => cbEvitar('', t).hayGustos)), [false, false, false, false, true], 'cuándo hay algo que avisar');
  },

  async 'cuánto poner del nuevo: las mismas porciones, también en verdura'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    const r = await p.evaluate(() => { const f = id => __T.foods.find(x => x.id === id), g = (de, n, por) => cbGramosDeCambio(f(de), n, f(por));
      return { jitomatePorZanahoria: g('v1', 50, 'v4'), zanahoriaPorJitomate: g('v4', 50, 'v1'), jitomatePorAjo: g('v1', 60, 'v5'), jitomatePorImportado: g('v1', 110, 'usda1'), jitomatePorUnoSinPorcion: cbGramosDeCambio(f('v1'), 50, { ...f('f5'), portion_g: null }), atunPorCamaron: g('q1', 90, 'q2'), jitomatePorAguacate: g('v1', 60, 'f4'), arrozPorTortilla: g('f2', 120, 'f3') }; });
    igual(r, { jitomatePorZanahoria: 20, zanahoriaPorJitomate: 140, jitomatePorAjo: 7, jitomatePorImportado: 105, jitomatePorUnoSinPorcion: 55, atunPorCamaron: 120, jitomatePorAguacate: 30, arrozPorTortilla: 120 }, 'gramos');
  },

  async 'el nombre del platillo cambia solo cuando lo dice completo'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    igual(await p.evaluate(() => {
      const f = name => ({ id: name, foodId: name, name }), nuevo = (nombre, de, por, resto = []) => cbRenombrarPlatillo(nombre, f(de), f(por), [de, ...resto].map(n => ({ foodId: n, food: f(n) })));
      return [nuevo('Pasta con Pavo, Pollo y Jitomate', 'Jitomate (tomate Rojo)', 'Calabacita (zucchini)'), nuevo('Tacos de Pollo con Aguacate', 'Pechuga de Pollo sin Piel Cocida', 'Atún en Agua'), nuevo('Huevos a la Mexicana', 'Jitomate (tomate Rojo)', 'Pepino'),
        nuevo('Pollo Asado al Limón', 'Pechuga de Pollo sin Piel Cocida', 'Tilapia Cruda'), nuevo('Huevos con Jamón', 'Huevo Entero', 'Queso Panela', ['Claras de Huevo']), nuevo('Pollo con Arroz y Papa', 'Arroz Blanco Cocido', 'Papa Cocida'), nuevo('Sándwich de Pavo y Queso Panela', 'Queso Panela', 'Jamón de Pavo')];
    }), ['Pasta con Pavo, Pollo y Calabacita', 'Tacos de Atún con Aguacate', 'Huevos a la Mexicana', 'Tilapia al Limón', 'Huevos con Jamón', 'Pollo con Arroz y Papa', 'Sándwich de Pavo y Jamón de Pavo'], 'nombres');
  },

  async 'dos clics cambian el jitomate en todos sus platillos, y así se guarda'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { alimentos_no_le_gustan: 'Jitomate' });
    await abrirPlan(p);
    await p.getByText('No le gusta, según su expediente:').waitFor();
    igual((await platillos(p))['Huevos a la Mexicana'], ['Huevo 100 g', '! Jitomate 50 g', 'Tortilla de maíz 60 g'], 'ingredientes a la vista');
    await p.getByRole('button', { name: 'Cambiar Jitomate en 4 platillos' }).click();
    igual((await sugeridos(p)).filter(t => /^(Cala|Zana)/.test(t)).sort(), ['Calabacita (zucchini) | ½ a 1¾ piezas | 40 a 165 g', 'Zanahoria | 20 a 75 g'], 'medida casera, si la tiene, y gramos');
    await elegir(p, /^Calabacita/);
    await p.getByText('Cambié Jitomate por Calabacita en 4 platillos. Falta guardar el plan.').waitFor();
    await p.getByText('Ningún platillo de este plan lo lleva').waitFor();
    const ahora = await platillos(p);
    igual(Object.values(ahora).flat().filter(t => /Jitomate/.test(t)), [], 'ya nadie lleva jitomate');
    igual(ahora['Ensalada de Atún con Calabacita · personalizado'], ['Atún en Agua 90 g', 'Calabacita 50 g', 'Pepino 50 g', 'Nopales 15 g'], 'lo demás del platillo queda igual');
    await p.getByRole('button', { name: 'Guardar y activar' }).click();
    await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
    igual(await guardado(p, 'n1'), { scale: 1, items: [{ foodId: 'q1', qty: 90, customName: 'Ensalada de Atún con Calabacita' }, { foodId: 'v3', qty: 50 }, { foodId: 'v2', qty: 50 }, { foodId: 'f5', qty: 15 }] }, 'platillo que ya estaba ajustado');
    igual(await guardado(p, 'n2'), { scale: 1, items: [{ foodId: 'f0', qty: 130, customName: 'Pollo con Arroz, Calabacita y Aguacate' }, { foodId: 'f2', qty: 165 }, { foodId: 'v3', qty: 90 }, { foodId: 'f4', qty: 55 }] }, 'platillo con escala');
    igual(await guardado(p, 'n3'), { scale: 1, items: [{ foodId: 'f1', qty: 100 }, { foodId: 'v3', qty: 40 }, { foodId: 'f3', qty: 60 }] }, 'nombre que no lo dice');
    igual(await guardado(p, 'n4'), { scale: 1, items: null }, 'platillo que no lo lleva');
    igual(await p.evaluate(() => __T.menu_items.filter(i => i.food_id === 'v1').length), 4, 'los menús del catálogo no cambian');
  },

  async 'en uno solo, luego en los otros, y Deshacer lo regresa todo'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento');
    await abrirPlan(p);
    const antes = await platillos(p);
    igual(await p.getByText('No le gusta, según').count(), 0, 'aviso sin nada escrito');
    await p.getByRole('button', { name: 'Jitomate 50 g' }).click();
    igual(await ventana(p).getByRole('button', { name: 'Solo en este platillo' }).getAttribute('aria-pressed'), 'true', 'empieza en uno');
    await elegir(p, /^Pepino/);
    igual((await platillos(p))['Huevos a la Mexicana · personalizado'], ['Huevo 100 g', 'Pepino 50 g', 'Tortilla de maíz 60 g'], 'el que se tocó');
    await p.getByRole('button', { name: 'Cambiarlo también en los otros 3' }).click();
    await p.getByText('Cambié Jitomate por Pepino en 4 platillos').waitFor();
    const todos = await platillos(p);
    igual(todos['Ensalada de Atún con Jitomate · personalizado'], ['Atún en Agua 90 g', 'Pepino 110 g', 'Nopales 15 g'], 'el que ya llevaba pepino, sumado');
    await p.getByRole('button', { name: 'Deshacer' }).click();
    igual(await platillos(p), antes, 'todo como estaba');
    igual(await p.getByText('Falta guardar el plan').count(), 0, 'la barra se fue');
    // Si después movió otra cosa, ya no se ofrece deshacer: se llevaría también lo otro.
    await p.getByRole('button', { name: 'Jitomate 50 g' }).click(); await elegir(p, /^Pepino/);
    await p.getByRole('button', { name: '+ Añadir comida' }).click();
    igual(await p.getByRole('button', { name: 'Deshacer' }).count(), 0, 'deshacer tras otro cambio');
  },

  async 'no propone lo que no va con la persona; si lo busca, se lo dice'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { alergias_alimentarias: 'camarón', alimentos_no_le_gustan: 'Pepino y carnitas' });
    await abrirPlan(p);
    await p.getByRole('button', { name: 'Jitomate 50 g' }).click();
    igual((await sugeridos(p)).map(t => t.split(' | ')[0]).sort(), ['Ajo', 'Calabacita (zucchini)', 'Nopales', 'Zanahoria'], 'las verduras que sí le van');
    const buscar = ventana(p).getByLabel('Buscar otro alimento');
    await buscar.fill('pepi');
    igual(await sugeridos(p), ['Pepino | No le gusta | 50 g'], 'pepino buscado');
    await buscar.fill('cama');
    igual(await sugeridos(p), ['Camarón Crudo | Alergia · Proteína | ⅔ taza | 25 g'], 'camarón buscado');
    await buscar.fill('jito'); // el importado de USDA también se encuentra
    igual(await sugeridos(p), ['Jitomates, rojos, maduros, crudos | ¼ taza | 45 g'], 'importado');
    await buscar.fill('zzz'); await ventana(p).getByText('No encontré "zzz"').waitFor();
    await buscar.fill('zana'); await p.keyboard.press('Enter');
    igual((await platillos(p))['Huevos a la Mexicana · personalizado'], ['Huevo 100 g', 'Zanahoria 20 g', 'Tortilla de maíz 60 g'], 'Enter elige el primero');
    await p.getByRole('button', { name: 'Huevo 100 g' }).click(); await p.keyboard.press('Escape');
    igual(await p.getByText('Cambiar Huevo', { exact: false }).count(), 0, 'Escape cierra');
  },

  async 'anotar que no le gusta no borra nada del expediente'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { alergias_alimentarias: 'nuez', alimentos_no_le_gustan: 'Ninguno.', comidas_al_dia: '3' });
    await abrirPlan(p);
    await p.getByRole('button', { name: 'Jitomate 50 g' }).click(); await elegir(p, /^Zanahoria/);
    // Mientras el plan está abierto, la persona llena otra cosa en su celular.
    await p.evaluate(() => { const r = __T.clinical_records.find(x => x.patient_id === 'p1'); r.dieteticos = { ...r.dieteticos, alimentos_no_le_gustan: 'Hígado.', alimentos_le_gustan: 'Mango' }; });
    await p.getByRole('button', { name: 'Anotar que no le gusta' }).click();
    await p.getByText('Anotado en su expediente.').waitFor();
    igual(await p.evaluate(() => { const r = __T.clinical_records.filter(x => x.patient_id === 'p1'); return [r.length, r[0].dieteticos, r[0].clinicos]; }),
      [1, { alergias_alimentarias: 'nuez', alimentos_no_le_gustan: 'Hígado, Jitomate', comidas_al_dia: '3', alimentos_le_gustan: 'Mango' }, { cirugias_previas: 'Rodilla' }], 'expediente');
    await p.getByRole('button', { name: 'Cambiar Jitomate en 3 platillos' }).waitFor(); // desde ese momento ya avisa
  },

  async 'si el expediente no se puede leer, no escribe encima'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { alimentos_no_le_gustan: 'Hígado' });
    await abrirPlan(p);
    await p.getByRole('button', { name: 'Jitomate 50 g' }).click(); await elegir(p, /^Zanahoria/);
    await p.evaluate(() => { window.__avisos = []; window.alert = m => __avisos.push(m); __writes.length = 0; const Q = Object.getPrototypeOf(CB_SUPA.from('foods')), run = Q.run; Q.run = function () { return this.t === 'clinical_records' && this.op === 'select' ? { data: null, error: { message: 'Failed to fetch' } } : run.call(this); }; });
    await p.getByRole('button', { name: 'Anotar que no le gusta' }).click();
    await p.waitForFunction(() => __avisos.length);
    igual(await p.evaluate(() => [__avisos[0].slice(0, 38), __writes.length]), ['No se pudo anotar en su expediente. Re', 0], 'aviso, sin escribir');
  },

  async 'quitarlo nunca deja un platillo vacío'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { alimentos_no_le_gustan: 'jitomate' });
    await abrirPlan(p);
    await p.getByRole('button', { name: 'Cambiar Jitomate en 4 platillos' }).click();
    await ventana(p).getByRole('button', { name: 'Solo quitarlo' }).click();
    await p.getByText('Quité Jitomate de 3 platillos').waitFor();
    igual((await platillos(p))['Vaso de Jitomate'], ['! Jitomate 200 g'], 'el que solo lleva eso');
    igual(await p.getByRole('button', { name: /^Quitarlo también/ }).count(), 0, 'no insiste');
    await p.getByRole('button', { name: 'Jitomate 200 g' }).click();
    igual(await ventana(p).getByRole('button', { name: 'Solo quitarlo' }).count(), 0, 'sin botón de quitar');
  },

  async 'alergia: al cambiar el alimento se va el aviso; si lo dice el nombre, se queda'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { alergias_alimentarias: 'Camarón, huevo' });
    await p.evaluate(() => { __T.menus.find(m => m.id === 'n3').name = 'Omelette Mexicano'; });
    await abrirPlan(p);
    const aviso = p.getByRole('status').filter({ hasText: 'Alergias o intolerancias' });
    await aviso.getByText('• Cena · Opción 3 "Tacos de Camarón": Camarón Crudo').waitFor();
    await aviso.getByRole('button', { name: 'Cambiar Camarón en 1 platillo' }).click();
    await ventana(p).getByText('Tacos de Camarón, lleva 3 tazas, 120 g.').waitFor();
    await elegir(p, /^Atún/);
    await p.waitForFunction(() => !/Tacos de Camarón/.test(document.body.innerText));
    await aviso.getByRole('button', { name: 'Cambiar Huevo en 2 platillos' }).click();
    await elegir(p, /^Atún/);
    // "Omelette Mexicano" ya no lleva huevo, pero es lo que leería la persona: se queda hasta que él le cambie el nombre.
    await aviso.getByText('• Desayuno · Opción 2 "Omelette Mexicano": lo dice su nombre').waitFor();
    igual(Object.keys(await platillos(p))[0], 'Atún con nopales · personalizado', 'el que sí cambió de nombre');
    igual(await aviso.getByText('con nopales').count(), 0, 'ya no se avisa de ese');
  },

  async 'Ajustar: también se cambia ahí, y solo queda al darle Aplicar'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { alimentos_no_le_gustan: 'aguacate' });
    await abrirPlan(p);
    const antes = await platillos(p);
    await p.getByTitle('Ajustar este menú').nth(3).click(); // Pollo con Arroz, Jitomate y Aguacate
    await p.getByLabel('Cambiar Jitomate (tomate Rojo) por otro').click();
    await elegir(p, /^Zanahoria/);
    igual(await p.getByPlaceholder('Pollo con Arroz, Jitomate y Aguacate').inputValue(), 'Pollo con Arroz, Zanahoria y Aguacate', 'nombre en la ventana');
    igual(await platillos(p), antes, 'todavía no cambia el plan');
    igual((await p.locator('option').allInnerTexts()).filter(t => /no le gusta/.test(t)), [], 'el aguacate ya está puesto');
    p.once('dialog', d => d.accept());
    await p.getByText('Aplicar a esta comida').click();
    igual((await platillos(p))['Pollo con Arroz, Zanahoria y Aguacate · personalizado'], ['Pechuga de pollo 130 g', 'Arroz 165 g', 'Zanahoria 40 g', '! Aguacate 55 g'], 'aplicado');
  },

  async 'al generar menús, lo que no va con la persona queda al final'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { alergias_alimentarias: 'camarón', alimentos_no_le_gustan: 'jitomate' });
    await abrirPlan(p);
    await p.getByRole('button', { name: /^Generar menús/ }).click();
    await p.waitForTimeout(500);
    const orden = await p.evaluate(() => [...document.querySelectorAll('button[title="Ajustar este menú"]')].map(b => b.parentElement.innerText.split('\n').find(t => /^Op\. /.test(t))));
    igual(orden.map(t => t[4] + (/Camarón/.test(t) ? ' alergia' : /Jitomate|Mexicana/.test(t) ? ' no le gusta' : '')), ['1', '2', '3 no le gusta', '1', '2', '3 no le gusta', '1', '2 no le gusta', '3 alergia'], 'orden de las opciones');
  },

  async 'en el celular cabe todo'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { alimentos_no_le_gustan: 'Jitomate' });
    await abrirPlan(p);
    igual(await p.evaluate(() => document.documentElement.scrollWidth), 390, 'ancho de la página');
    await p.getByRole('button', { name: 'Cambiar Jitomate en 4 platillos' }).click();
    const caja = await ventana(p).boundingBox();
    if (caja.x < 0 || caja.x + caja.width > 390 || caja.y + caja.height > 844) throw new Error('la ventana se sale: ' + JSON.stringify(caja));
    await elegir(p, /^Zanahoria/);
    const barra = await p.getByText('Falta guardar el plan').boundingBox(), menu = await p.locator('nav').last().boundingBox();
    if (barra.y + barra.height > menu.y) throw new Error('la barra tapa el menú de abajo');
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
    const ctx = await nav.newContext({ viewport: /celular/.test(nombre) ? { width: 390, height: 844 } : { width: 1366, height: 860 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(15000);
    let p;
    try {
      await f(async (q, dieteticos) => {
        p = await ctx.newPage();
        p.on('pageerror', e => errores.push(e.message));
        p.on('dialog', d => d.accept().catch(() => {}));
        await p.goto('http://localhost:' + srv.address().port + '/' + q);
        await p.waitForFunction(() => window.__T && window.CBS && !document.querySelector('#root .boot'));
        await preparar(p, dieteticos);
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
