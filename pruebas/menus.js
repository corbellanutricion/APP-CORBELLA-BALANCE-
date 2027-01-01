// Los menús mexicanos y cómo se encuentran y se reparten: node pruebas/menus.js — base INVENTADA, nunca toca Supabase.
// Con `node pruebas/menus.js cena` corre solo las pruebas que digan eso.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const nada = (lista, que) => { if (lista.length) throw new Error(`${que}: ${lista.slice(0, 8).join('; ')}${lista.length > 8 ? ` y ${lista.length - 8} más` : ''}`); };
const limpio = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const leer = f => fs.readFileSync(path.join(RAIZ, 'bundle/chunks', f), 'utf8');
const ventana = {}; // los dos archivos de datos escriben en `window`
for (const f of ['catalogo_completo.js', 'menus_mexicanos.js']) new Function('window', leer(f))(ventana);
const { CB_CATALOG: SUYO, CB_MENUS_MX: MX } = ventana;
const alimento = a => { const x = MX.alimentos[a]; return x.nuevo ? x : SUYO.foods.find(f => f.id === x.id); };
const LLEVA = { Desayuno: ['carbohidrato', 'proteina', 'grasa', 'fruta'], Comida: ['carbohidrato', 'proteina', 'grasa', 'verdura'], Cena: ['carbohidrato', 'proteina', 'grasa', 'verdura'], Colación: ['carbohidrato', 'proteina', 'grasa', 'fruta'] };
// Estos dos alimentos los agregó el coach en su base; no vienen en la copia del catálogo.
const SOLO_EN_SU_BASE = ['Birria', 'Guacamole'];

const datos = {
  'hay suficientes de cada tiempo, sin repetir ni nombre ni id'() {
    const cuenta = t => MX.menus.filter(m => m.slot === t).length;
    nada([['Desayuno', 60], ['Comida', 80], ['Cena', 50], ['Colación', 45]].filter(([t, n]) => cuenta(t) < n).map(([t]) => t), 'faltan menús');
    igual(new Set(MX.menus.map(m => m.id)).size, MX.menus.length, 'ids distintos');
    nada(MX.menus.filter(m => !/^mx_[a-z0-9]+$/.test(m.id)).map(m => m.id), 'id raro');
    const vistos = new Set(SUYO.menus.map(m => m.slot + limpio(m.name)));
    nada(MX.menus.filter(m => { const k = m.slot + limpio(m.name), ya = vistos.has(k); vistos.add(k); return ya; }).map(m => m.name), 'nombre repetido');
  },
  'todos sus alimentos existen en el catálogo del coach y son los que dicen'() {
    nada(Object.entries(MX.alimentos).filter(([, x]) => !x.nuevo && !SOLO_EN_SU_BASE.includes(x.name)).filter(([a, x]) => !alimento(a) || limpio(alimento(a).name) !== limpio(x.name)).map(([, x]) => x.name), 'no está en el catálogo');
    nada(MX.menus.filter(m => m.items.some(it => !MX.alimentos[it.alimento] || !(it.qty > 0)) || new Set(m.items.map(it => it.alimento)).size !== m.items.length).map(m => m.name), 'alimento repetido, sin cantidad o que no existe');
  },
  'cada platillo trae los grupos de su tiempo de comida y calorías razonables'() {
    nada(MX.menus.filter(m => m.familia !== 'Ligeras' && LLEVA[m.slot].some(g => !m.items.some(it => MX.alimentos[it.alimento].category === g))).map(m => m.name), 'le falta un grupo');
    const entre = { Desayuno: [330, 640], Comida: [400, 760], Cena: [280, 560], Colación: [60, 460] };
    nada(MX.menus.map(m => [m, m.items.reduce((t, it) => t + (alimento(it.alimento) || { kcal: 170 }).kcal * it.qty / 100, 0)]).filter(([m, k]) => k < entre[m.slot][0] || k > entre[m.slot][1]).map(([m, k]) => `${m.name} ${Math.round(k)} kcal`), 'calorías fuera de lo normal');
  },
  'los alimentos nuevos traen todo, y sus calorías salen de sus macros'() {
    const nuevos = Object.values(MX.alimentos).filter(x => x.nuevo), principal = { carbohidrato: [70, 'carbs', 15], proteina: [55, 'protein', 7], grasa: [45, 'fat', 5], verdura: [25, 'carbs', 4], fruta: [60, 'carbs', 15] };
    igual(nuevos.length, 12, 'alimentos nuevos');
    nada(nuevos.filter(f => !(f.portion_g > 0) || !f.fuente || !/^mx_[a-z_]+$/.test(f.id) || SUYO.foods.some(x => limpio(x.name) === limpio(f.name))).map(f => f.name), 'incompleto o repetido');
    // El cacao es casi pura fibra: 4-4-9 le cuenta calorías que no da.
    nada(nuevos.filter(f => !/Cacao/.test(f.name) && Math.abs(f.protein * 4 + f.carbs * 4 + f.fat * 9 - f.kcal) > Math.max(20, f.kcal * .12)).map(f => `${f.name} ${f.kcal} contra ${Math.round(f.protein * 4 + f.carbs * 4 + f.fat * 9)}`), 'calorías que no cuadran');
    // 1 equivalente, por sus calorías o por el macro que define a su grupo
    const cerca = (valor, meta) => Math.abs(valor / meta - 1) <= .25;
    nada(nuevos.filter(f => principal[f.category]).filter(f => { const [kcal, macro, g] = principal[f.category], r = f.portion_g / 100; return !cerca(f.kcal * r, kcal) && !cerca(f[macro] * r, g); }).map(f => `${f.name} ${Math.round(f.kcal * f.portion_g / 100)} kcal por equivalente`), 'porción que no equivale');
  },
  'el nombre avisa lo que más da alergia'() {
    const trae = (m, r) => m.items.some(it => r.test(limpio(MX.alimentos[it.alimento].name)));
    nada(MX.menus.filter(m => m.items.some(it => it.alimento === 'mole') && !/mole|enmolad/.test(limpio(m.name))).map(m => m.name), 'lleva mole y no lo dice');
    nada(MX.menus.filter(m => trae(m, /camaron/) && !/camaron|marisco/.test(limpio(m.name))).map(m => m.name), 'lleva camarón y no lo dice');
    igual(/cacahuate.*almendra/.test(MX.alimentos.mole.name), true, 'el mole dice que lleva cacahuate y almendra');
  }
};

// La copia del catálogo del coach en lugar del de mentira. Papaya y Fresa quedan en el grupo equivocado, como en la copia.
const SEMBRAR = '\n' + leer('catalogo_completo.js') + `\n(() => {
  const C = window.CB_CATALOG, T = window.__T, EQ = { carbohidrato: ['carbs', 15], proteina: ['protein', 7], grasa: ['fat', 5], verdura: ['carbs', 4], fruta: ['carbs', 15] };
  const f = (id, name, category, kcal, protein, carbs, fat, portion_g, base_unit) => ({ id, name, category, kcal, protein, carbs, fat, base_unit: base_unit || 'g', portion_g, household_measure: null, household_measure_g: null, micros: null, usda_fdc_id: null });
  T.foods = C.foods.map(x => { const e = EQ[x.category], g = e && x[e[0]] > 0 ? Math.round(e[1] / x[e[0]] * 100) : 30; return f(x.id, x.name, x.category, x.kcal, x.protein, x.carbs, x.fat, g, x.baseUnit); });
  T.foods.push(f('21d9190d-d6f8-489b-a9df-b31c6d048874', 'Birria', 'proteina', 200, 18, 2, 14, 25), f('31038bd6-2c18-4e5d-b1fe-9a469d8f12da', 'Guacamole', 'grasa', 150, 2, 8, 14, 30));
  T.menus = C.menus.map(m => ({ id: m.id, name: m.name, slot: m.slot, dish_type: null, image_url: null }));
  T.menu_items = C.menus.flatMap(m => m.items.map((it, j) => ({ id: m.id + '_' + j, menu_id: m.id, food_id: it.foodId, qty: it.qty })));
  // Los planes de los pacientes inventados usan menús de este catálogo
  const de = ['Desayuno', 'Comida', 'Cena'].map(t => C.menus.find(m => m.slot === t).id);
  [...T.plan_meal_options, ...T.nutrition_logs].forEach(x => { if (/^m[0-2]$/.test(x.menu_id)) x.menu_id = de[x.menu_id[1]]; });
})();`;
// Como si ya los hubiera agregado todos
const AGREGADOS = '\n' + leer('menus_mexicanos.js') + `\n(() => { const X = window.CB_MENUS_MX, T = window.__T; delete window.CB_MENUS_MX;
  T.foods.forEach(f => { if (['f44', 'f45'].includes(f.id)) f.category = 'fruta'; if (f.id === 'f52') f.category = 'verdura'; });
  Object.values(X.alimentos).filter(a => a.nuevo).forEach(({ nuevo, fuente, ...a }) => T.foods.push({ ...a, usda_fdc_id: null }));
  X.menus.forEach(m => { T.menus.push({ id: m.id, name: m.name, slot: m.slot, dish_type: m.foto, image_url: null }); m.items.forEach((it, j) => T.menu_items.push({ id: m.id + '_' + j, menu_id: m.id, food_id: X.alimentos[it.alimento].id, qty: it.qty })); });
})();`;
const boton = (p, name) => p.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });
const elegidos = p => p.getByText(/^\d+ de \d+ elegidos$/).innerText();
const copia = p => p.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(__T).map(([t, filas]) => [t, filas]))));
const abrirPlan = async p => {
  await p.getByRole('tab', { name: 'Nutrición', exact: true }).first().click();
  await boton(p, '+ Nuevo plan nutricional').waitFor();
  await boton(p, 'Editar').nth(1).click();
  await p.getByTitle('Ajustar este menú').nth(2).waitFor(); // los platillos salen cuando ya cargaron los menús
};
// Los platillos de cada comida del plan abierto, como se leen: [['Huevo con jamón', …], …]
const opciones = p => p.evaluate(() => {
  const por = new Map();
  document.querySelectorAll('button[title="Ajustar este menú"]').forEach(b => {
    const tarjeta = b.parentElement.parentElement, comida = tarjeta.parentElement;
    if (!por.has(comida)) por.set(comida, []);
    por.get(comida).push(tarjeta.innerText.split('\n').find(t => /^Op\. /.test(t)).replace(/^Op\. \d+ · /, '').replace(/ (×|· personalizado).*$/, ''));
  });
  return [...por.values()];
});

const pruebas = {
  async 'quita los que no quiere, agrega los demás y nada de lo suyo cambia'(abrir) {
    const p = await abrir('#/biblioteca/menus-mexicanos'), n = MX.menus.length;
    await p.getByText(`${n} de ${n} elegidos`).waitFor();
    const antes = JSON.parse(await copia(p));
    await p.getByRole('checkbox', { name: /^Huevo con salchicha/ }).uncheck();
    await boton(p, /^Cena /).click();
    await boton(p, 'Quitar todos').first().click();
    const quedan = parseInt(await elegidos(p), 10);
    if (!(quedan < n - 3)) throw new Error('no se quitó la familia: ' + quedan);
    await boton(p, `Agregar ${quedan} menús`).click();
    await p.getByText(`Listo. Se agregaron ${quedan} menús`).waitFor();
    const despues = JSON.parse(await copia(p));
    for (const t of Object.keys(antes)) igual(despues[t].slice(0, antes[t].length), antes[t], 'lo que ya tenía en ' + t);
    igual(Object.keys(despues).filter(t => despues[t].length !== antes[t].length).sort(), ['foods', 'menu_items', 'menus'], 'tablas donde entró algo');
    igual(await p.evaluate(() => [...new Set(__writes.map(w => w[0] + ' ' + w[1]))]), ['insert foods', 'insert menus', 'insert menu_items'], 'lo que se escribió');
    const nuevos = despues.menus.slice(antes.menus.length);
    igual([nuevos.length, nuevos.some(m => m.name === 'Huevo con salchicha')], [quedan, false], 'menús que entraron');
    igual(despues.menu_items.length - antes.menu_items.length, MX.menus.filter(m => nuevos.some(x => x.id === m.id)).reduce((t, m) => t + m.items.length, 0), 'ingredientes que entraron');
    nada(despues.foods.slice(antes.foods.length).filter(f => 'nuevo' in f || 'fuente' in f).map(f => f.name), 'columna que la base no tiene');
    // Los que dejó fuera siguen ahí, sin elegir: no se cuelan si vuelve a entrar.
    igual(await elegidos(p), `0 de ${n - quedan} elegidos`, 'los que quitó');
    await boton(p, 'Ver mis menús').click();
    await p.getByRole('tab', { name: `Menús ${antes.menus.length + quedan}` }).waitFor();
    await p.getByRole('searchbox').fill('enmoladas'); await p.getByText('Enmoladas de pollo', { exact: true }).waitFor();
  },

  async 'si se corta a la mitad sigue donde iba, sin repetir ni dejar platillos vacíos'(abrir) {
    const p = await abrir('#/biblioteca/menus-mexicanos'), n = MX.menus.length;
    await p.getByText(`${n} de ${n} elegidos`).waitFor();
    // Falla al guardar los ingredientes de la tercera tanda, cuando sus menús ya entraron
    await p.evaluate(() => { const de = CB_SUPA.from.bind(CB_SUPA); let van = 0; CB_SUPA.from = t => { const q = de(t), insert = q.insert.bind(q); q.insert = v => t === 'menu_items' && ++van === 3 ? Promise.resolve({ data: null, error: { message: 'Sin internet' } }) : insert(v); return q; }; });
    await boton(p, `Agregar ${n} menús`).click();
    await p.getByText(/Se cortó antes de terminar: Sin internet/).waitFor();
    igual(await p.evaluate(() => __T.menus.filter(m => m.id.startsWith('mx_')).length), 75, 'menús que alcanzaron a entrar');
    await p.getByText(`${n - 50} de ${n - 50} elegidos`).waitFor();
    await boton(p, `Agregar ${n - 50} menús`).click();
    await p.getByText(`Listo. Se agregaron ${n - 50} menús`).waitFor();
    igual(await p.evaluate(() => { const ms = __T.menus.filter(m => m.id.startsWith('mx_')), its = __T.menu_items.filter(i => i.menu_id.startsWith('mx_')); return [ms.length, new Set(ms.map(m => m.id)).size, its.length, new Set(its.map(i => i.menu_id + i.food_id)).size]; }), [n, n, ...Array(2).fill(MX.menus.reduce((t, m) => t + m.items.length, 0))], 'menús e ingredientes, sin repetir');
    igual(await p.evaluate(() => { const f = __T.foods.map(x => x.id); return f.length - new Set(f).size; }), 0, 'alimentos repetidos');
    await p.getByText('Ya tienes todos estos menús en tu base').waitFor();
  },

  async 'avisa qué alimento está en otro grupo o sin porción, y se corrige ahí'(abrir) {
    const p = await abrir('#/biblioteca/menus-mexicanos');
    await p.getByText('Papaya está en Carbohidrato').waitFor();
    const antes = await p.evaluate(() => JSON.stringify(__T.foods.map(f => ({ ...f, category: f.name === 'Papaya' && f.kcal === 43 ? 0 : f.category }))));
    const fila = p.getByText('Papaya está en Carbohidrato').locator('xpath=../..');
    await fila.getByRole('button', { name: 'Pasar a Fruta' }).click();
    await p.getByText('Papaya está en Carbohidrato').waitFor({ state: 'detached' });
    igual(await p.evaluate(() => __writes.map(w => [w[0], w[1], w[2]])), [['update', 'foods', { category: 'fruta' }]], 'lo que se escribió');
    igual(await p.evaluate(() => JSON.stringify(__T.foods.map(f => ({ ...f, category: f.name === 'Papaya' && f.kcal === 43 ? 0 : f.category })))), antes, 'los demás alimentos');
    await p.evaluate(() => { __T.foods.find(f => f.name === 'Mango').portion_g = null; CBS.forgetFoods(); location.hash = ''; });
    await boton(p, 'Volver a Biblioteca').click(); await boton(p, 'Inicio').click(); await boton(p, 'Biblioteca').click(); await boton(p, 'Menús mexicanos').click();
    await p.getByText('A Mango le falta cuánto pesa 1 porción.').waitFor();
    await boton(p, 'Ponerlo').click(); await p.getByText('Porción estándar (g)').waitFor();
  },

  async 'si no se pueden bajar, lo dice y deja reintentar'(abrir) {
    const p = await abrir('#/dashboard');
    await p.route('**/menus_mexicanos.js', r => r.abort());
    await boton(p, 'Biblioteca').click(); await boton(p, 'Menús mexicanos').click();
    await p.getByText('No se pudieron cargar los menús mexicanos.').waitFor();
    await p.unroute('**/menus_mexicanos.js');
    await boton(p, 'Reintentar').click();
    await p.getByText(/^\d+ de \d+ elegidos$/).waitFor();
  },

  async 'en Biblioteca se filtran por comida, proteína y palabra'(abrir) {
    const p = await abrir('#/biblioteca', { agregados: true }), total = await p.evaluate(() => __T.menus.length);
    const numero = async nombre => +(await boton(p, new RegExp('^' + nombre + ' \\d+$')).innerText()).match(/\d+$/)[0];
    await boton(p, `Ver los ${total - 60} que faltan`).click();
    igual(await p.getByTitle('Renombrar este menú').count(), total, 'menús a la vista');
    await boton(p, /^Cena \d+$/).click(); await boton(p, /^Huevo \d+$/).click();
    const cenas = await p.getByTitle('Renombrar este menú').count();
    igual([cenas, await numero('Huevo'), await numero('Cena')], [cenas, cenas, cenas], 'lo que dicen los botones');
    if (cenas < 8) throw new Error('muy pocas cenas con huevo: ' + cenas);
    await p.getByRole('searchbox').fill('huevos nopal'); await p.getByText('No hay menús con "huevos nopal" aquí.').or(p.getByTitle('Renombrar este menú')).first().waitFor();
    igual(await p.evaluate(() => [['Fresa con yogurt', 'res'], ['Filete de res', 'res'], ['Tostadas de atún', 'atun tostada'], ['Frijol negro', 'frijoles'], ['Huevo con jamón', '']].map(x => cbCoincide(...x))), [false, true, true, true, true], 'cómo busca');
  },

  async '"+ Opción" encuentra por ingrediente, deja al final lo que no le gusta y solo agrega'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { agregados: true, dieteticos: { alergias_alimentarias: 'Camarón', alimentos_no_le_gustan: 'Atún' } });
    await abrirPlan(p);
    const antes = await opciones(p);
    await boton(p, '+ Opción').nth(2).click();
    await p.getByText('Agregar opción a Cena').waitFor();
    await p.getByText('Alergia: Camarón').first().waitFor(); // cuando ya llegó su expediente
    const filas = p.locator('button:has(b):has-text("kcal")').filter({ hasText: 'P ' });
    const textos = (await filas.allInnerTexts()).filter(t => /kcal/.test(t)), con = textos.map(t => /(Alergia|No le gusta)/.test(t));
    if (!con.includes(true) || con.indexOf(true) < con.lastIndexOf(false)) throw new Error('lo que no puede o no le gusta no quedó al final');
    nada(textos.filter((t, i) => !con[i] && /camar[oó]n|at[uú]n/i.test(t)).map(t => t.split('\n')[0]), 'sin letrero');
    await p.getByLabel('Buscar menú').fill('espinacas panela');
    await boton(p, /^Sándwich de panela con espinaca/).click();
    await p.getByText('Agregar opción a Cena').waitFor({ state: 'detached' });
    const despues = await opciones(p);
    igual(despues.map(x => x.length), antes.map((x, i) => x.length + (i === antes.length - 1 ? 1 : 0)), 'opciones por comida');
    igual(despues.map((x, i) => x.slice(0, antes[i].length)), antes, 'las que ya estaban');
    await boton(p, '+ Opción').nth(2).click(); await p.keyboard.press('Escape');
    await p.getByText('Agregar opción a Cena').waitFor({ state: 'detached' });
  },

  async '"Generar menús" varía la proteína, completa los grupos y respeta las alergias'(abrir) {
    const p = await abrir('#/clientes/p1/seguimiento', { agregados: true, dieteticos: { alergias_alimentarias: 'Camarón', alimentos_no_le_gustan: 'Atún' } });
    await abrirPlan(p);
    await boton(p, 'Calcular automático').click();
    await boton(p, 'Generar menús').first().click();
    await p.waitForFunction(() => document.querySelectorAll('button[title="Ajustar este menú"]').length === 15);
    const salen = await opciones(p);
    const tipos = await p.evaluate(nombres => nombres.map(ms => ms.map(n => { const m = __T.menus.find(x => x.name === n); return cbProteinaMenu({ name: n, items: __T.menu_items.filter(i => i.menu_id === m.id).map(i => ({ qty: i.qty, food: __T.foods.find(f => f.id === i.food_id) })) }); })), salen);
    tipos.forEach((t, i) => { const mas = Math.max(...t.map(x => t.filter(y => y === x).length)); if (mas > (i ? 2 : 3) || new Set(t).size < 2) throw new Error('poca variedad: ' + salen[i].join(', ')); });
    nada(salen.flat().filter(n => /camar[oó]n|at[uú]n/i.test(n)), 'no puede o no le gusta');
    igual(await p.getByText(/no tiene ning[uú]n alimento|Falta(n)? (Carbohidrato|Proteína|Grasa|Fruta|Verdura)/).count(), 0, 'avisos de grupos que faltan');
    // Variar nunca adelanta una opción peor: 0 = bien, 1 = no le gusta, 1000 = alergia
    igual(await p.evaluate(() => { const m = (id, name, nivel) => ({ id, nivel, items: [{ qty: 100, food: { name, category: 'proteina', kcal: 100 } }] }); const l = [m(1, 'Pollo', 0), m(2, 'Pollo', 0), m(3, 'Pollo', 0), m(4, 'Res', 1), m(5, 'Atún', 1000), m(6, 'Huevo', 0)];
      return [cbVariar(l, 4, x => x, x => x.nivel, 'Comida').map(x => x.id), cbVariar(l, 5, x => x, x => x.nivel, 'Comida').map(x => x.id)]; }), [[1, 2, 3, 6], [1, 2, 3, 4, 6]], 'a quién deja fuera');
  },

  async 'en el celular cabe todo'(abrir) {
    const p = await abrir('#/biblioteca/menus-mexicanos');
    const pie = p.getByText(/^\d+ de \d+ elegidos$/); await pie.waitFor();
    igual(await p.evaluate(() => document.documentElement.scrollWidth), 390, 'ancho de la página');
    const caja = await boton(p, /^Agregar \d+ menús$/).boundingBox(), menu = await p.locator('nav').last().boundingBox();
    if (caja.y + caja.height > menu.y) throw new Error('el botón queda tapado por el menú de abajo');
    await p.getByText('Revisar sus valores').click();
    igual(await p.evaluate(() => document.documentElement.scrollWidth), 390, 'ancho con la tabla abierta');
  }
};

(async () => {
  let malas = 0;
  const toca = n => !process.argv[2] || n.includes(process.argv[2]);
  const di = (nombre, e) => { if (e) malas++; console.log(e ? `MAL   ${nombre}\n      ` + e.message.split('\n').slice(0, 5).join('\n      ') : 'BIEN  ' + nombre); };
  for (const [nombre, f] of Object.entries(datos).filter(([n]) => toca(n))) try { f(); di(nombre); } catch (e) { di(nombre, e); }
  const srv = http.createServer((q, res) => {
    const u = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'), base = u === '/supabase.js';
    fs.readFile(base ? path.join(__dirname, 'base-simulada.js') : path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : base ? d + SEMBRAR + (/agregados/.test(q.headers.cookie || '') ? AGREGADOS : '') : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(), sitio = 'http://localhost:' + srv.address().port + '/';
  await Promise.all(Object.entries(pruebas).filter(([n]) => toca(n)).map(async ([nombre, f]) => {
    const ctx = await nav.newContext({ viewport: /celular/.test(nombre) ? { width: 390, height: 844 } : { width: 1366, height: 860 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(8000);
    let p;
    try {
      await f(async (q, { agregados, dieteticos } = {}) => {
        if (agregados) await ctx.addCookies([{ name: 'agregados', value: '1', url: sitio }]);
        p = await ctx.newPage();
        p.on('pageerror', e => errores.push(e.message));
        p.on('dialog', d => d.accept().catch(() => {}));
        await p.goto(sitio + q);
        await p.waitForFunction(() => window.__T && window.CBS && !document.querySelector('#root .boot'));
        if (dieteticos) await p.evaluate(d => { __T.clinical_records = __T.clinical_records.filter(r => r.patient_id !== 'p1'); __T.clinical_records.push({ id: 'cr', patient_id: 'p1', dieteticos: d, clinicos: {} }); }, dieteticos);
        return p;
      });
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      di(nombre);
    } catch (e) { di(nombre, e); if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-' + nombre.slice(0, 20).replace(/\W/g, '_') + '.png' }).catch(() => {}); }
    await ctx.close();
  }));
  await nav.close(); srv.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
