// Borrador del plan de nutrición: node pruebas/borrador-plan.js — base INVENTADA, nunca toca Supabase.
// Llena el editor con los números que el coach aceptó, no guarda nada solo, respeta las alergias y no propone números cuando no debe.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const cierto = (x, que) => { if (!x) throw new Error(que); };

// La copia del catálogo del coach que viene en la app (204 alimentos, 61 menús) y una paciente: Ana Beltrán (p5), 1989, 163 cm, solo nutrición.
const CATALOGO = `{ const T = __T, C = CB_CATALOG, EQ = { carbohidrato: ['carbs', 15], proteina: ['protein', 7], lacteo: ['protein', 9], grasa: ['fat', 5], verdura: ['carbs', 4], fruta: ['carbs', 15], azucar: ['carbs', 10] };
  const MED = { 'Huevo Entero': ['1 pieza', 50], 'Claras de Huevo': ['1 pieza', 30], 'Tortilla de Maíz': ['1 pieza', 30], 'Pan Blanco': ['1 rebanada', 30] }, GRUPO = { Fresa: 'fruta', Papaya: 'fruta', 'Espinaca Cruda': 'verdura', Miel: 'azucar' };
  T.foods = C.foods.map(f => { const category = GRUPO[f.name] || f.category, e = EQ[category], m = MED[f.name] || []; return { id: f.id, name: f.name, category, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, base_unit: 'g', portion_g: m[1] || (e && f[e[0]] > 0 ? Math.min(400, Math.round(e[1] / f[e[0]] * 20) * 5 || 5) : null), household_measure: m[0] || null, household_measure_g: m[1] || null, usda_fdc_id: null, micros: null }; });
  T.menus = C.menus.map(m => ({ id: m.id, name: m.name, slot: m.slot, image_url: null, dish_type: null })); T.menu_items = C.menus.flatMap(m => m.items.map((it, j) => ({ id: m.id + '_' + j, menu_id: m.id, food_id: it.foodId, qty: it.qty, sort: j })));
  T.nutrition_plans = T.nutrition_plans.filter(x => x.patient_id !== 'p5'); T.clinical_records = []; }`;
const ana = (ficha, { dieteticos = {}, clinicos = {} } = {}) => `Object.assign(__T.patients.find(x => x.id === 'p5'), ${JSON.stringify({ weight_kg: 68, ...ficha })}); __T.body_metrics = __T.body_metrics.filter(x => x.patient_id !== 'p5'); __T.clinical_records.push({ patient_id: 'p5', dieteticos: ${JSON.stringify(dieteticos)}, clinicos: ${JSON.stringify(clinicos)} });`;
const toca = (p, n) => p.getByRole('button', { name: n, exact: true }).click();
const nuevo = async p => { await toca(p, '+ Nuevo plan nutricional'); await p.getByText('Armar borrador', { exact: true }).first().waitFor(); };
const armar = async (p, objetivo) => { await toca(p, objetivo); await toca(p, 'Armar borrador'); await p.getByText('Qué revisar').waitFor(); };
const metas = async p => { const r = []; for (const n of ['Calorías (kcal)', 'Proteína (g)', 'Carbohidratos (g)', 'Grasas (g)']) r.push(Number(await p.getByLabel(n).inputValue())); return r; };
const cifras = async p => { const r = []; for (const n of ['Calorías, % contra su gasto', 'Proteína, g por kilo', 'Grasa, % de las calorías']) r.push(await p.getByLabel(n).inputValue()); return r; };
const gasto = p => p.getByText('GET (gasto total)').locator('..').innerText().then(t => Number(t.replace(/\D/g, '')));
const revisar = p => p.locator('li').allInnerTexts().then(l => l.join('\n'));
const opciones = p => p.locator('button[title="Ajustar este menú"]').count();
// Lo que dice la tarjeta que da un día contra el promedio de las opciones que están en pantalla, con `n` opciones por comida
const sumaDelDia = async (p, n) => {
  const dice = (await p.getByText('Un día con sus platillos da').innerText()).replace(/,/g, '').match(/([\d.]+) kcal · P ([\d.]+) · C ([\d.]+) · G ([\d.]+)\./).slice(1);
  const ops = [...(await p.locator('#cb-comidas').innerText()).replace(/,/g, '').matchAll(/(\d+) kcal · P (\d+) · C (\d+) · G (\d+)/g)].map(x => x.slice(1).map(Number)), prom = [0, 1, 2, 3].map(i => ops.reduce((t, x) => t + x[i], 0) / n);
  cierto(dice.every(x => /^\d+$/.test(x)) && prom.every((x, i) => Math.abs(x - dice[i]) <= 3), 'la tarjeta dice ' + dice + ' y las opciones dan ' + prom);
};
// Las etiquetas "▼ Proteína: faltan 1" que están en pantalla, con los gramos que de verdad le faltan a la opción 1 contra lo asignado a esa comida
const etiquetas = p => p.evaluate(() => [...document.querySelectorAll('#cb-comidas span[title^="El menú de la Op. 1 trae menos"]')].map(s => {
  const bloque = s.parentElement.parentElement, lee = (x, re) => x.innerText.replace(/,/g, '').match(re).slice(1).map(Number), [P, C, G] = lee(bloque, / kcal · P(\d+)g C(\d+)g G(\d+)g/), [p, c, g] = lee(bloque.parentElement, / kcal · P (\d+) · C (\d+) · G (\d+)/);
  const [, grupo, faltan] = s.innerText.match(/▼\s*(.+): faltan ([\d.]+)/); return { grupo, faltan: +faltan, gramos: { Proteína: P - p, Carbohidrato: C - c, Grasa: G - g }[grupo] };
}));
const escrito = p => p.evaluate(() => __writes.map(w => w[1]));
const aNutricion = '#/clientes/p5/nutricion';

const pruebas = {
  async 'usa los números aceptados, llena todo y no guarda nada hasta que el coach guarda'(abrir) {
    const p = await abrir(aNutricion, ana({}, { dieteticos: { alergias_alimentarias: 'Ninguna' } })); await nuevo(p);
    for (const [objetivo, kcal, gkg, grasa] of [['Perder peso', -20, 1.6, 30], ['Perder grasa y cuidar músculo', -15, 2, 25], ['Recomposición', -10, 2, 25], ['Ganar músculo', 10, 1.8, 25], ['Mantener', 0, 1.6, 30]]) {
      await toca(p, objetivo); igual(await cifras(p), [kcal, gkg, grasa].map(String), objetivo);
      await p.getByRole('button', { name: /^(Volver a armar|Armar borrador)$/ }).click(); await p.getByText('Qué revisar').waitFor();
      const g = await gasto(p), [k, P, C, F] = await metas(p);
      igual(k, Math.round(g * (1 + kcal / 100) / 10) * 10, objetivo + ', kcal'); cierto(Math.abs(P - gkg * 68) <= k * 0.005 / 4 + 1, objetivo + ', proteína ' + P); cierto(Math.abs(F - k * grasa / 900) <= 1, objetivo + ', grasa ' + F); cierto(Math.abs(P * 4 + C * 4 + F * 9 - k) <= 10, objetivo + ', los macros suman');
      await p.getByText('Suma 100%').waitFor(); igual(await opciones(p), 15, objetivo + ', opciones'); await sumaDelDia(p, 5);
    }
    igual(await escrito(p), [], 'antes de guardar');
    await toca(p, 'Guardar borrador'); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
    const g = await p.evaluate(() => { const plan = __T.nutrition_plans.filter(x => x.patient_id === 'p5').at(-1), comidas = __T.plan_meals.filter(x => x.nutrition_plan_id === plan.id), ids = comidas.map(x => x.id); return { estado: plan.status, comidas: comidas.length, opciones: __T.plan_meal_options.filter(x => ids.includes(x.plan_meal_id)).map(x => x.custom_items.every(c => c.qty > 0)), porciones: __T.plan_meal_equivalences.filter(x => ids.includes(x.plan_meal_id)).length > 0, todo: JSON.stringify(__writes) }; });
    igual([g.estado, g.comidas, g.opciones.length, g.opciones.every(Boolean), g.porciones], ['draft', 3, 15, true, true], 'lo guardado');
    cierto(!/mantener|objetivo/i.test(g.todo), 'el objetivo no se guarda: el plan baja al celular de la persona');
  },

  async 'los platillos llegan a las calorías y la proteína del plan, en piezas enteras'(abrir) {
    const p = await abrir(aNutricion); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
    const r = await p.evaluate(async () => {
      const menus = await CBS.listMenus(), malas = [], nada = { menu: () => null };
      for (const comidas of [['Desayuno', 'Comida', 'Cena'], ['Desayuno', 'Comida', 'Colación', 'Cena']]) for (const [kcal, protein, carbs, fat] of [[1400, 123, 140, 39], [1820, 137, 205, 51], [2200, 154, 275, 61], [2600, 180, 325, 72]]) {
        const lista = comidas.map(name => ({ id: name, name })), por = Object.fromEntries(comidas.map(n => [n, { verdura: /Comida|Cena/.test(n) ? 2 : 0, fruta: /Des|Col/.test(n) ? 1 : 0 }])), { armadas } = cbArmarComidas(lista, m => cbMetaDeComida(lista, m, { kcal, protein, carbs, fat }), m => por[m.id], menus, nada);
        const dia = k => armadas.reduce((t, a) => t + a.van[0].r.total[k], 0), que = comidas.length + ' comidas, ' + kcal;
        if (Math.abs(dia('kcal') / kcal - 1) > 0.05 || Math.abs(dia('protein') / protein - 1) > 0.08) malas.push(que + ': ' + Math.round(dia('kcal')) + ' kcal y ' + Math.round(dia('protein')) + ' g');
        armadas.forEach(a => { if (a.van.length < 3) malas.push(que + ': pocas opciones'); a.van.forEach(x => x.r.items.forEach(it => { if (/^(Huevo Entero|Tortilla de Maíz|Pan Blanco)$/.test(it.food.name) && it.qty % it.food.portion_g) malas.push(it.food.name + ' ' + it.qty); if (/^Aceite/.test(it.food.name) && it.qty > 15) malas.push('mucho aceite'); })); });
      }
      const solo = cbCuadrarReceta([{ foodId: 'x', food: { name: 'Sal', category: 'otro', kcal: 0 }, qty: 2 }], { kcal: 300 });
      return { malas, solo };
    });
    igual(r, { malas: [], solo: null }, 'lejos de la meta');
  },

  async 'alergias: lo que le hace daño queda fuera, y si no se pudo leer el expediente no arma nada'(abrir) {
    let p = await abrir(aNutricion, ana({}, { dieteticos: { alergias_alimentarias: 'Pescado y huevo', alimentos_no_le_gustan: 'Jitomate' } })); await nuevo(p); await armar(p, 'Mantener');
    const t = await revisar(p); cierto(/«Pescado y huevo»\. Dejé fuera \d+ menús/.test(t), 'lo dice: ' + t);
    igual(await p.evaluate(() => [...document.querySelectorAll('#cb-comidas button[title*="Cambiar "]')].filter(b => /Huevo|Claras|Atún|Tilapia|Salmón|Pescado/.test(b.title)).length), 0, 'ingredientes con alergia');
    p = await abrir(aNutricion, ana({})); await nuevo(p); await armar(p, 'Mantener'); cierto(/no dice si tiene alergias/.test(await revisar(p)), 'sin alergias escritas, lo avisa');
    p = await abrir(aNutricion, ana({})); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
    await p.evaluate(() => { const de = CB_SUPA.from.bind(CB_SUPA); window.falla = true; CB_SUPA.from = t => { const q = de(t); if (t === 'clinical_records' && window.falla) q.run = () => ({ data: null, error: { message: 'sin señal' } }); return q; }; });
    await nuevo(p); await p.getByText('No pude leer su expediente').waitFor(); igual(await p.getByRole('button', { name: 'Armar borrador' }).count(), 0, 'no deja armar');
    await p.evaluate(() => { window.falla = false; }); await toca(p, 'Reintentar'); await armar(p, 'Mantener');
  },

  async 'no propone números si el expediente habla de algo que lo pide, ni a menores, ni para bajar con bajo peso'(abrir) {
    const abre = async (ficha, exp) => { const p = await abrir(aNutricion, ana(ficha, exp)); await nuevo(p); return p; }, hace = años => (new Date().getFullYear() - años) + '-01-01';
    let p = await abre({}, { clinicos: { antecedentes_patologicos: 'Enfermedad renal crónica' } }); await toca(p, 'Perder peso');
    await p.getByText('su expediente habla de enfermedad del riñón').waitFor(); igual([await cifras(p), await p.getByRole('button', { name: 'Armar borrador' }).isDisabled()], [['', '', ''], true], 'vacío');
    for (const [k, v] of [['Calorías, % contra su gasto', '-10'], ['Proteína, g por kilo', '0.8'], ['Grasa, % de las calorías', '30']]) await p.getByLabel(k).fill(v);
    await toca(p, 'Armar borrador'); await p.getByText('Qué revisar').waitFor(); cierto(Math.abs((await metas(p))[1] - 0.8 * 68) <= 4, 'usa los del coach');
    p = await abre({}, { clinicos: { medicamentos_actuales: 'Insulina glargina' } }); await toca(p, 'Mantener'); await p.getByText('su expediente habla de diabetes').waitFor(); await toca(p, 'No es su caso, usar los de la tabla'); igual(await cifras(p), ['0', '1.6', '30'], 'si no es su caso');
    p = await abre({}, { clinicos: { antecedentes_patologicos: 'Resistencia a la insulina' } }); await toca(p, 'Perder peso'); igual(await cifras(p), ['-20', '1.6', '30'], 'resistencia a la insulina no es diabetes');
    p = await abre({ birth_date: hace(16) }); await toca(p, 'Ganar músculo'); await p.getByText('la tabla es para adultos').waitFor();
    p = await abre({ weight_kg: 46 }); await toca(p, 'Perder peso'); await p.getByText('su IMC es 17.3, bajo peso').waitFor(); await toca(p, 'Ganar músculo'); igual(await cifras(p), ['10', '1.8', '25'], 'para subir sí propone');
    p = await abre({ weight_kg: null, birth_date: null }); await p.getByText('Para armarlo faltan su peso y su fecha de nacimiento.').waitFor(); igual(await p.getByRole('button', { name: 'Perder peso' }).count(), 0, 'sin datos');
  },

  async 'obesidad y pocas calorías: sugiere con un botón y no cambia nada solo'(abrir) {
    let p = await abrir(aNutricion, ana({ weight_kg: 95, height_cm: 162 })); await nuevo(p); await armar(p, 'Perder peso');
    const antes = await metas(p); cierto(Math.abs(antes[1] - 152) <= 3, 'con todo su peso: ' + antes[1]); await p.getByText('Su IMC es 36.').waitFor();
    await toca(p, 'Usar 126 g'); await p.getByText('Su IMC es 36.').waitFor({ state: 'detached' }); const luego = await metas(p); igual(luego[0], antes[0], 'mismas calorías'); cierto(Math.abs(luego[1] - 126) <= 3, 'con menos peso: ' + luego[1]);
    p = await abrir(aNutricion, ana({ weight_kg: 50, height_cm: 150, birth_date: '1955-01-01' })); await nuevo(p); await armar(p, 'Perder peso'); cierto((await metas(p))[0] < 1200, 'no sube solo');
    await toca(p, 'Subir a 1,200'); await p.getByText('Por debajo de 1,200').waitFor({ state: 'detached' }); igual((await metas(p))[0], 1200, 'subió');
  },

  async 'toma la actividad y las comidas de su último plan, y pregunta antes de pisar lo que ya ajustó'(abrir) {
    const p = await abrir(aNutricion, ana({}) + `__T.nutrition_plans.push({ id: 'viejo', patient_id: 'p5', name: 'Anterior', status: 'active', start_date: '2026-01-01', end_date: '2026-02-01', kcal: 2000, protein: 120, carbs: 220, fat: 60, created_at: '2026-01-01T00:00:00Z', calc: { metodo: 'partes', dia: 'pie', diaF: 1.65, formula: 'Harris-Benedict', adjustKcal: -300, pctP: 40, pctC: 30, pctF: 30, acts: [{ a: 'pesas', no: 'Pesas', l: 0, met: 3.5, s: 5, m: 45 }] } });
      ['Desayuno', 'Comida', 'Colación', 'Cena'].forEach((name, sort) => __T.plan_meals.push({ id: 'v' + sort, nutrition_plan_id: 'viejo', name, time: '9:0' + sort, sort }));`);
    const avisos = []; p.on('dialog', d => avisos.push(d.message())); await nuevo(p); await toca(p, 'Mantener');
    await p.getByText('vida diaria «De pie», pesas (5 días de 45 min). Es la de su plan anterior.').waitFor(); igual(await p.getByLabel('Fórmula (GEB · gasto basal)').inputValue(), 'Harris-Benedict', 'fórmula');
    await toca(p, 'Armar borrador'); await p.getByText('Qué revisar').waitFor(); igual([(await metas(p))[0], await cifras(p)], [Math.round(await gasto(p) / 10) * 10, ['0', '1.6', '30']], 'no arrastra el ajuste ni los macros viejos');
    igual(await p.locator('input[placeholder="horario"]').evaluateAll(l => l.map(x => x.value)), ['9:00', '9:01', '9:02', '9:03'], 'sus comidas');
    await p.getByLabel('Proteína, g por kilo').fill('1.8'); await p.getByText('Cambiaste los números').waitFor(); await toca(p, 'Volver a armar'); igual(avisos, [], 'sin cambios a mano no pregunta');
    await p.locator('#cb-comidas').getByText('✕').first().click(); await toca(p, 'Volver a armar'); igual(avisos.length, 1, 'con cambios a mano, pregunta');
    await p.getByRole('group', { name: 'Comidas al día' }).getByRole('button', { name: '5' }).click(); await toca(p, 'Volver a armar'); igual(await p.locator('input[placeholder="horario"]').evaluateAll(l => l.map(x => x.value)), ['9:00', '11:00', '9:01', '17:30', '9:03'], 'cinco comidas');
  },

  async '"Generar otra opción" cuadra igual que el borrador, y si cambian las metas lo dice'(abrir) {
    const p = await abrir(aNutricion, ana({})); await nuevo(p); await armar(p, 'Perder grasa y cuidar músculo');
    igual(await p.getByRole('button', { name: 'Volver a armar' }).count(), 0, 'sin cambios no hay nada que volver a armar');
    const meta = (await metas(p))[1] * 0.25 / 0.85, lee = () => p.locator('#cb-comidas').getByText(/^\d+ kcal · P/).first().innerText().then(t => Number(t.match(/P (\d+)/)[1])), vistas = [];
    for (let i = 0; i < 4; i++) { await p.getByTitle('Generar otra opción').first().click(); await p.waitForTimeout(60); vistas.push(await lee()); }
    cierto(vistas.every(x => Math.abs(x / meta - 1) < 0.25), 'proteína de las nuevas: ' + vistas + ' contra ' + Math.round(meta));
    await p.getByLabel('Calorías (kcal)').fill('2500'); await p.getByText(/Las metas del plan ya no son las de este borrador/).waitFor();
  },

  async '"Generar menús" llega a las metas del plan, con porciones y sin ellas'(abrir) {
    const p = await abrir(aNutricion, ana({})); await nuevo(p);
    for (const porciones of [false, true]) for (const meta of [[1750, 136, 193, 49], [2400, 180, 240, 80]]) {
      for (const [i, n] of ['Calorías (kcal)', 'Proteína (g)', 'Carbohidratos (g)', 'Grasas (g)'].entries()) await p.getByLabel(n).fill(String(meta[i]));
      if (porciones) await toca(p, 'Calcular automático');
      await p.getByRole('button', { name: /^Generar menús/ }).click(); await p.waitForTimeout(100); igual(await opciones(p), 15, 'opciones');
      const ops = [...(await p.locator('#cb-comidas').innerText()).replace(/,/g, '').matchAll(/(\d+) kcal · P (\d+) · C (\d+) · G (\d+)/g)].map(x => x.slice(1).map(Number)), veces = i => ops.reduce((t, x) => t + x[i], 0) / 5 / meta[i];
      cierto(Math.abs(veces(0) - 1) < 0.05 && Math.abs(veces(1) - 1) < 0.08, (porciones ? 'con' : 'sin') + ' porciones, ' + meta + ': el día da ' + [0, 1, 2, 3].map(i => Math.round(veces(i) * meta[i])));
    }
  },

  async '"Generar otra opción" no trae lo que le da alergia mientras haya otro platillo'(abrir) {
    const p = await abrir(aNutricion, ana({}, { dieteticos: { alergias_alimentarias: 'Pescado, atún' } })); await nuevo(p); await p.getByLabel('Calorías (kcal)').fill('1800');
    await p.getByRole('button', { name: /^Generar menús/ }).click(); await p.waitForTimeout(100);
    const vistos = new Set(), cena = p.getByTitle('Generar otra opción').last(), peces = () => p.evaluate(() => [...document.querySelectorAll('#cb-comidas button[title*="Cambiar "]')].filter(b => /Atún|Tilapia|Salmón|Pescado/.test(b.title)).length);
    for (let i = 0; i < 16; i++) { await cena.click(); await p.waitForTimeout(30); igual(await peces(), 0, 'toque ' + (i + 1)); vistos.add(await cena.locator('../..').innerText()); }
    cierto(vistos.size >= 5, 'sigue dando variedad: ' + vistos.size);
  },

  async 'las etiquetas "faltan" solo salen cuando a la comida de verdad le falta'(abrir) {
    const p = await abrir(aNutricion, ana({})); await nuevo(p);
    for (const objetivo of ['Perder grasa y cuidar músculo', 'Perder peso', 'Ganar músculo']) {
      await toca(p, objetivo); await p.getByRole('button', { name: /^(Volver a armar|Armar borrador)$/ }).click(); await p.getByText('Qué revisar').waitFor();
      igual((await etiquetas(p)).filter(x => x.gramos < { Proteína: 2, Carbohidrato: 5, Grasa: 1 }[x.grupo]), [], objetivo + ', etiquetas falsas');
    }
    const casilla = p.locator('#cb-comidas').getByText('Proteína', { exact: true }).first().locator('xpath=following-sibling::div//input'); await casilla.fill(String(Number(await casilla.inputValue()) + 3));
    const [x] = (await etiquetas(p)).filter(x => x.grupo === 'Proteína'); cierto(x && x.faltan >= 2 && x.faltan <= 4, 'si le asigna 3 porciones más, lo dice: ' + JSON.stringify(x));
  },

  async '"Calcular automático" da las mismas porciones de siempre'(abrir) {
    const p = await abrir(aNutricion, ana({})); await nuevo(p);
    for (const [n, v] of [['Calorías (kcal)', 1820], ['Proteína (g)', 137], ['Carbohidratos (g)', 205], ['Grasas (g)', 51]]) await p.getByLabel(n).fill(String(v));
    await toca(p, 'Calcular automático');
    igual(await p.locator('table').filter({ hasText: 'META PLAN' }).locator('tbody tr').evaluateAll(f => f.map(x => [...x.querySelectorAll('input')].map(i => +i.value))), [[3, 5, 3.5], [5, 6, 4], [0, 0, 0], [0, 0.5, 0.5], [0, 2, 2], [1, 0, 0], [0, 0, 0]], 'porciones');
  },

  async 'un plan ya hecho se edita como antes, sin la tarjeta'(abrir) {
    const p = await abrir('#/clientes/p1/nutricion'); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor(); await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click(); await p.getByText('Dietocálculo · cálculo energético').waitFor();
    igual(await p.getByText('Armar borrador').count(), 0, 'tarjeta');
  },

  async 'celular: cabe todo'(abrir) {
    const p = await abrir(aNutricion, ana({ weight_kg: 95 }, { clinicos: { antecedentes_patologicos: 'Hipertensión controlada' } })); await nuevo(p); await armar(p, 'Perder grasa y cuidar músculo');
    igual(await p.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('li button, [aria-label="Objetivo"] button')].every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })]), [true, true], 'ancho');
  },
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    if (u === '/supabase.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(['pruebas/base-simulada.js', 'bundle/chunks/catalogo_completo.js'].map(f => fs.readFileSync(path.join(RAIZ, f), 'utf8')).join('\n') + '\n' + CATALOGO + ';try { (0, eval)(sessionStorage.semilla || ""); } catch (e) { console.error(e); }'); }
    fs.readFile(path.join(RAIZ, process.env.FUENTE ? u.replace('bundle/dist', 'bundle/chunks') : u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(); let malas = 0;
  await Promise.all(Object.entries(pruebas).filter(([n]) => !process.argv[2] || n.includes(process.argv[2])).map(async ([nombre, f]) => {
    const ctx = await nav.newContext({ viewport: /^celular/.test(nombre) ? { width: 390, height: 844 } : { width: 1366, height: 860 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(8000); let p;
    try {
      await f(async (q, extra) => {
        if (p) await p.close(); p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept().catch(() => {}));
        if (extra) await p.addInitScript(x => { sessionStorage.semilla = x; }, extra);
        await p.goto('http://localhost:' + srv.address().port + '/' + q); return p;
      });
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      console.log('BIEN  ' + nombre);
    } catch (e) { malas++; console.log('MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ')); if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-' + nombre.slice(0, 24).replace(/\W/g, '_') + '.png' }).catch(() => {}); }
    await ctx.close();
  }));
  await nav.close(); srv.closeAllConnections(); srv.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
