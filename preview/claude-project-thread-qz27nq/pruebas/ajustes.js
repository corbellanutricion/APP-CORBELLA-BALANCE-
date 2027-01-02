// Lo que el coach decide cada semana (adherencia, gramos, respuesta, bloque nuevo) dice la verdad y le llega a la persona: node pruebas/ajustes.js — base INVENTADA.
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const COMPARTIDA = 'bundle/chunks/ui_compartida.js', FECHA = /CB_AJUSTES_VISIBLES_DESDE = '([^']+)'/;
const DESDE = new Date(fs.readFileSync(path.join(RAIZ, COMPARTIDA), 'utf8').match(FECHA)[1]);

// Van al final de la base inventada, antes de que la app la lea. En p1 (Mariana) quedan un plan que suma lo mismo que su meta y su check-in por contestar.
const AYUDA = `const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const de = (t, id = 'p1') => T[t].filter(x => x.patient_id === id), quitar = (t, id = 'p1') => { T[t] = T[t].filter(x => x.patient_id !== id); };
  Object.assign(T.nutrition_plans.find(x => x.patient_id === 'p1'), { kcal: 1650, protein: 110, carbs: 165, fat: 61 }); quitar('patient_billing');`; // su pago vencido le cerraría la app
const respuesta = (cuando, mas = {}) => `Object.assign(T.checkins.find(c => c.id === 'c0_3'), { status: 'reviewed', reviewed_at: '${new Date(cuando).toISOString()}', coach_adj_nutrition: '-150', coach_adj_steps: '9500', coach_adj_cardio: '20 min después de pierna',
  coach_adj_training: 'Cambié sentadilla por prensa', coach_feedback: 'Cuida las cenas fuera de casa.' }, ${JSON.stringify(mas)});`;
const plan = p => p.evaluate(() => {
  const pl = __T.nutrition_plans.find(x => x.patient_id === 'p1' && x.status === 'active'), ms = __T.plan_meals.filter(m => m.nutrition_plan_id === pl.id), F = id => __T.foods.find(f => f.id === id);
  const op = ms.map(m => __T.plan_meal_options.filter(o => o.plan_meal_id === m.id)).flat();
  const filas = op.map(o => o.custom_items ? o.custom_items.map(i => [i.foodId, i.qty]) : __T.menu_items.filter(i => i.menu_id === o.menu_id).map(i => [i.food_id, i.qty * o.scale]));
  return { meta: [pl.kcal, pl.protein, pl.carbs, pl.fat], comidas: ms.map(m => m.id), opciones: op.map(o => [o.id, o.menu_id, o.scale, o.custom_items]), suma: Math.round(filas.flat().reduce((s, [id, g]) => s + F(id).kcal * g / 100, 0)),
    quietos: filas.flat().filter(([id]) => /proteina|verdura/.test(F(id).category)).join(' ') };
});
const campo = async (p, etiqueta, valor) => p.locator('label').filter({ hasText: etiqueta }).first().locator('input, textarea').fill(valor).catch(async () => p.getByText(etiqueta, { exact: true }).first().locator('xpath=following::*[self::input or self::textarea][1]').fill(valor));
const ajustar = async p => { await p.getByRole('button', { name: /^Ajustar \d+ platillos$/ }).click(); };
const abrirVentana = async (p, kcal) => { await campo(p, 'Ajuste calorías', kcal); await p.getByRole('button', { name: 'Aplicar al plan activo' }).first().click(); await p.getByText('Un día con sus platillos:').waitFor(); };
const bloques = p => p.evaluate(() => __T.programs.filter(x => x.patient_id === 'p1').map(x => x.name + ' ' + x.status));
// La base contesta mal a partir de la escritura número `n` en esa tabla; con `vacio` no cambia nada y no dice que hubo error, como cuando una regla no deja.
const sabotear = (p, tabla, n, vacio) => p.evaluate(([tabla, n, vacio]) => {
  let k = 0; const de = CB_SUPA.from;
  CB_SUPA.from = function (t) { const q = de.call(this, t), u = q.update.bind(q); if (t === tabla) q.update = v => { if (++k !== n && !vacio) return u(v); const r = Promise.resolve(vacio ? { data: [], error: null } : { data: null, error: { message: 'sin conexión' } }); const no = { eq: () => no, in: () => no, select: () => no, then: (a, b) => r.then(a, b) }; return no; }; return q; };
}, [tabla, n, !!vacio]);

const pruebas = {
  async 'la adherencia es la misma en la ficha y en Seguimiento, y cuenta comidas del plan'(abrir) {
    // 9 días completos y hoy, 3 comidas: 9 desayunos (uno registrado dos veces), 5 comidas con el id de antes de guardar el plan, hoy un desayuno y un postre que no es del plan
    const base = `{ const np = T.nutrition_plans.find(x => x.patient_id === 'p1'); np.start_date = dia(-9); quitar('nutrition_logs'); const m = T.plan_meals.filter(x => x.nutrition_plan_id === np.id);
      const pon = (d, meal_name, plan_meal_id) => T.nutrition_logs.push({ id: 'n' + T.nutrition_logs.length, patient_id: 'p1', date: dia(d), meal_name, plan_meal_id, menu_id: null, kcal: 400, protein: 30, carbs: 40, fat: 10, logged_at: dia(d) + 'T14:00:00Z' });
      for (let d = -9; d <= 0; d++) pon(d, 'Desayuno', m[0].id); pon(-2, 'Desayuno', m[0].id); for (let d = -9; d < -4; d++) pon(d, 'Comida', 'de_antes'); pon(-1, 'Postre', null); }`;
    const p = await abrir({ base, url: '#/clientes/p1/nutricion' });
    await p.getByText('15 de 28 comidas del plan').waitFor();
    await p.getByText('54%', { exact: true }).first().waitFor();
    await p.evaluate(() => { location.hash = '#/seguimiento/adherencia'; });
    const fila = p.getByText('Mariana López').last().locator('xpath=ancestor::*[contains(., "%")][1]');
    await fila.getByText('54%').first().waitFor();
    igual(await p.evaluate(() => [[], [{ date: CB.TODAY, meal_name: 'Cena', plan_meal_id: 'a' }]].map(l => cbAdherenciaTexto(cbAdherenciaPlan({ startDate: CB.TODAY, meals: [{ id: 'a', name: 'Cena' }, { id: 'b', name: 'Comida' }] }, l).pct))), ['—', '100%'], 'un plan que empieza hoy');
  },

  async 'subir tonelaje sale en verde, bajar en rojo y en descarga en gris'(abrir) {
    const p = await abrir({ base: `T.workout_logs = T.workout_logs.filter(l => l.program_id !== 'pr1' || l.week_number < 8); const siete = T.workout_logs.filter(l => l.program_id === 'pr1' && l.week_number === 7).map(l => l.id);
      T.set_logs.forEach(s => { if (siete.includes(s.workout_log_id)) s.weight_kg *= 1.2; });`, url: '#/clientes/p2/resumen' }); // la semana 7 contra la 6
    const color = async t => p.evaluate(c => { const d = document.createElement('i'); d.style.color = cbColors[c]; document.body.append(d); const r = getComputedStyle(d).color; d.remove(); return r; }, t);
    const sube = p.locator('span').filter({ hasText: /^\+\d+%$/ }).first(); await sube.waitFor();
    igual(await sube.evaluate(x => getComputedStyle(x).color), await color('ok600'), 'Resumen');
    igual(await p.evaluate(() => { const g = { weeks: [{ week: 3, phase: 'acumulacion' }, { week: 4, phase: 'descarga' }] }; return [cbColorTonelaje(g, [2, 3], 12), cbColorTonelaje(g, [2, 3], -12), cbColorTonelaje(g, [3, 4], -40)].map(c => ['ok600', 'red', 'zinc500'].find(k => cbColors[k] === c)); }), ['ok600', 'red', 'zinc500'], 'regla');
  },

  async 'el peso del check-in entra a la gráfica, y si ese día se pesó en la app manda ese'(abrir) {
    const p = await abrir({ base: `quitar('body_metrics'); T.body_metrics.push({ id: 'b1', patient_id: 'p1', type: 'weight', date: dia(-3), value: 65, unit: 'kg' });
      const noche = new Date(); noche.setDate(noche.getDate() - 10); noche.setHours(21, 30);
      const ck = de('checkins'); Object.assign(ck[0], { weight: 66.4, submitted_at: noche.toISOString(), week_date: noche.toISOString().slice(0, 10) }); [[1, -3, 64.8], [2, -1, null]].forEach(([i, d, weight]) => Object.assign(ck[i], { weight, submitted_at: dia(d) + 'T16:00:00Z', week_date: dia(d) }));`, url: '#/clientes/p1/progreso' });
    igual(await p.evaluate(async () => (await CBS.listWeights('p1')).map(w => [w.date === CB.addDays(CB.TODAY, -10) ? 'esa noche' : w.date === CB.addDays(CB.TODAY, -3) ? 'hace 3 días' : w.date, w.weightKg])), [['esa noche', 66.4], ['hace 3 días', 65]], 'pesos');
  },

  async 'la persona lee los cinco cuadros arriba en Hoy, hasta que toca Entendido (celular)'(abrir) {
    const p = await abrir({ base: respuesta(+DESDE + 19 * 864e5), url: '?as=p1' });
    const tarjeta = p.getByRole('region', { name: 'Respuesta de tu coach' }); await tarjeta.waitFor();
    igual((await tarjeta.innerText()).split('\n').map(x => x.trim()).filter(Boolean), ['Tu coach respondió tu check-in', 'Calorías', '150 kcal menos al día', 'Pasos', '9,500 al día', 'Cardio', '20 min después de pierna', 'Entrenamiento', 'Cambié sentadilla por prensa',
      'Sigue las cantidades que ves en Nutrición. No tienes que quitar ni agregar nada más.', 'Cuida las cenas fuera de casa.', 'Entendido'], 'lo que lee');
    igual(await tarjeta.evaluate(x => [...document.querySelectorAll('.cb-card')].indexOf(x)), 0, 'va primero');
    await tarjeta.getByRole('button', { name: 'Entendido' }).click(); await tarjeta.waitFor({ state: 'detached' });
    await p.reload(); await p.getByText('Mis check-ins anteriores').waitFor();
    igual([await tarjeta.count(), await p.getByText('150 kcal menos al día').count()], [0, 1], 'después sigue en sus check-ins');
  },

  async 'lo que el coach escribió antes de publicarse sigue siendo solo suyo (celular)'(abrir) {
    const p = await abrir({ base: respuesta(+DESDE - 36e5), url: '?as=p1', hoy: +DESDE + 864e5 });
    await p.getByRole('region', { name: 'Respuesta de tu coach' }).getByText('Cuida las cenas fuera de casa.').waitFor();
    igual(await p.getByText(/kcal menos al día|9,500|después de pierna|por prensa/).count(), 0, 'ajustes de antes');
    const c = await abrir({ url: '#/clientes/p1/seguimiento', hoy: +DESDE - 864e5 }); await c.getByRole('button', { name: 'Aplicar al plan activo' }).first().waitFor();
    igual(await c.getByText('lee estos cinco cuadros').count(), 0, 'y al coach no se le dice que ya le llegan');
  },

  async 'el coach sabe que la persona lo lee, y se le avisa si no aplicó las calorías que escribió'(abrir) {
    const p = await abrir({ url: '#/clientes/p1/seguimiento' });
    await p.getByText('Al guardar, Mariana lee estos cinco cuadros en su pantalla de Hoy.').first().waitFor();
    await campo(p, 'Ajuste calorías', '-150'); p.cancelar = true;
    await p.getByRole('button', { name: 'Guardar y marcar revisado' }).click();
    igual([p.dialogos.length, /todavía no se lo aplicas al plan/.test(p.dialogos[0]), await p.evaluate(() => __T.checkins.find(c => c.id === 'c0_3').status)], [1, true, 'submitted'], 'al cancelar no se guarda');
    p.cancelar = false; await p.getByRole('button', { name: 'Guardar y marcar revisado' }).click();
    await p.waitForFunction(() => __T.checkins.find(c => c.id === 'c0_3').status === 'reviewed');
  },

  async 'el bloque nuevo nace en borrador: la persona conserva el suyo y el check-in no se esconde'(abrir) {
    const p = await abrir({ url: '#/clientes/p1/entreno' });
    const semana = () => p.evaluate(() => [...document.querySelectorAll('button')].filter(b => /^\d+$/.test(b.innerText) && getComputedStyle(b).color === 'rgb(255, 255, 255)').map(b => b.innerText).join());
    await p.getByText(/^inició/).or(p.getByText(/· inició/)).first().waitFor(); const iba = await semana();
    await p.getByRole('button', { name: '+ Nuevo' }).first().click(); await p.getByRole('button', { name: 'Crear vacío' }).click();
    await p.waitForFunction(() => __T.programs.filter(x => x.patient_id === 'p1').length === 2); await p.getByText(/· sin empezar/).first().waitFor();
    igual([iba > 1, await semana()], [true, '1'], 'el borrador se abre en su semana 1, no en la que iba la persona');
    const activo = () => p.evaluate(async () => (await CBS.getActiveProgram('p1')).name), sesiones = () => p.evaluate(() => __T.workout_logs.filter(l => l.program_id === 'pr0').length), antes = await sesiones(), suyo = await activo();
    igual([(await bloques(p)).map(x => x.split(' ').pop()), suyo], [['active', 'archived'], 'Bloque de fuerza'], 'en borrador');
    await p.getByRole('button', { name: 'Activar', exact: true }).first().waitFor();
    const r = await p.evaluate(async () => { const [x] = (await CBS.getBloques('p1')).borradores; return [x.id, await CBS.activarPrograma(x.id, 'p1')]; });
    igual([r[1].error, (await bloques(p)).map(x => x.split(' ').pop()), await sesiones()], [null, ['archived', 'active'], antes], 'al activarlo, lo de antes se conserva');
    igual(await p.evaluate(async () => (await CBS.listCheckins('p1')).filter(c => c.status === 'submitted').map(c => [c.id, c.actual])), [['c0_3', false]], 'el check-in por contestar');
  },

  async 'el check-in por contestar de un bloque anterior sale primero'(abrir) {
    const p = await abrir({ base: `T.programs.find(x => x.id === 'pr0').status = 'archived'; T.programs.push({ ...T.programs.find(x => x.id === 'pr0'), id: 'nuevo', name: 'Bloque 2', status: 'active', created_at: new Date().toISOString() });`, url: '#/clientes/p1/seguimiento' });
    await p.getByText(/bloque anterior/).first().waitFor();
    igual([await p.getByRole('button', { name: 'Guardar y marcar revisado' }).count(), await p.getByRole('button', { name: 'Ver los de bloques anteriores (2)' }).count()], [1, 1], 'pendiente a la vista y los demás a un toque');
  },

  async 'si la base no deja activar el bloque nuevo, la persona no se queda sin programa'(abrir) {
    const p = await abrir({ base: `T.programs.push({ ...T.programs.find(x => x.id === 'pr0'), id: 'nuevo', name: 'Bloque 2', status: 'archived', created_at: new Date().toISOString() });`, url: '#/clientes/p1/entreno' });
    await sabotear(p, 'programs', 2);
    igual([await p.evaluate(async () => !!(await CBS.activarPrograma('nuevo', 'p1')).error), await bloques(p)], [true, ['Bloque de fuerza active', 'Bloque 2 archived']], 'regresa el de antes');
  },

  async 'al bajar calorías bajan los mismos platillos sin tocar la proteína, y Deshacer regresa todo'(abrir) {
    const p = await abrir({ url: '#/clientes/p1/seguimiento' }), antes = await plan(p);
    igual([antes.suma, antes.meta], [1650, [1650, 110, 165, 61]], 'punto de partida');
    await abrirVentana(p, '-200'); await p.getByText('Propuesta, por validar: la que ya tiene su plan.').waitFor(); await ajustar(p); await p.getByText('Plan actualizado.').waitFor();
    const luego = await plan(p);
    igual([luego.meta.slice(0, 2), luego.comidas, luego.opciones.map(o => o.slice(0, 2)), luego.quietos], [[1450, 110], antes.comidas, antes.opciones.map(o => o.slice(0, 2)), antes.quietos], 'mismas comidas, mismos platillos y misma proteína');
    if (Math.abs(luego.suma - 1450) > 25) throw new Error('sus platillos suman ' + luego.suma + ' y la meta es 1450');
    const [, prot, carbs, grasa] = luego.meta; if (Math.abs(prot * 4 + carbs * 4 + grasa * 9 - 1450) > 15) throw new Error('los macros no suman la meta: ' + luego.meta);
    await p.getByRole('button', { name: 'Deshacer' }).click(); await p.getByText('Plan actualizado.').waitFor({ state: 'detached' });
    igual(await plan(p), antes, 'deshecho');
  },

  async 'si los platillos ya andaban abajo de la meta no se bajan de más'(abrir) {
    const p = await abrir({ base: `T.nutrition_plans.find(x => x.patient_id === 'p1').kcal = 1900;`, url: '#/clientes/p1/seguimiento' });
    await abrirVentana(p, '-200'); // la meta queda en 1700 y los platillos suman 1650
    igual(await p.getByRole('button', { name: /^Ajustar \d+ platillos?$/ }).count(), 0, 'nada que bajar');
    await p.getByRole('button', { name: 'Bajarles 200 kcal' }).click(); await ajustar(p); await p.getByText('Plan actualizado.').waitFor();
    const { suma } = await plan(p); if (Math.abs(suma - 1450) > 25) throw new Error('si él lo pide, sí bajan: ' + suma);
  },

  async 'si se corta a la mitad o la base no deja, el plan queda como estaba'(abrir) {
    for (const [tabla, n, vacio, aviso] of [['plan_meal_options', 2, false, 'sin conexión'], ['plan_meal_options', 1, true, 'Hazlo en Nutrición'], ['nutrition_plans', 1, false, 'sin conexión']]) {
      const p = await abrir({ url: '#/clientes/p1/seguimiento' }), antes = await plan(p); await abrirVentana(p, '-200'); await sabotear(p, tabla, n, vacio); await ajustar(p);
      const t = await p.getByRole('alert').filter({ hasText: 'No se cambió nada en el plan' }).innerText(); if (!t.includes(aviso)) throw new Error('aviso: ' + t);
      igual(await plan(p), antes, tabla + ' ' + n); await p.close();
    }
  },

  async 'en el plan avisa que sus platillos no suman la meta, los ajusta y no guarda solo'(abrir) {
    const p = await abrir({ url: '#/clientes/p1/nutricion' }), antes = await plan(p);
    await p.getByText('1650 kcal').waitFor(); await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click(); await p.getByText('Un día con sus platillos:').waitFor();
    igual(await p.getByText(/^Sus platillos suman/).count(), 0, 'si suman no avisa');
    await p.getByLabel('Calorías (kcal)').fill('1400'); await p.getByText('Sus platillos suman 250 kcal más que la meta.').waitFor();
    await p.getByRole('button', { name: 'Ajustar sus gramos' }).click(); await ajustar(p); await p.getByRole('button', { name: 'Deshacer' }).waitFor();
    igual([await plan(p), await p.getByText(/^Sus platillos suman/).count()], [antes, 0], 'todavía no se guarda');
    await p.getByRole('button', { name: /^Guardar y activar/ }).first().click(); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
    const luego = await plan(p); igual([luego.meta[0], luego.quietos], [1400, antes.quietos], 'guardado, con la misma proteína'); if (Math.abs(luego.suma - 1400) > 25) throw new Error('suman ' + luego.suma);
  },

  async 'la regla: no mueve proteína, lácteos ni verdura, va por piezas y respeta los topes'(abrir) {
    const p = await abrir({ url: '#/clientes/p1/seguimiento' });
    const r = await p.evaluate(() => {
      const c = (grupo, qty, paso, kcal, protein = 0) => ({ grupo, qty, paso, kcal: kcal * qty / 100, protein: protein * qty / 100 });
      const dia = () => [{ comida: 'a', cosas: [c('proteina', 120, 5, 165, 31), c('carbohidrato', 90, 30, 218, 5.7), c('verdura', 100, 5, 16, 1.3)] }, { comida: 'a', cosas: [c('proteina', 100, 5, 143, 12.6), c('carbohidrato', 150, 5, 130, 2.7), c('grasa', 10, 1, 884)] },
        { comida: 'b', cosas: [c('lacteo', 200, 5, 42, 3.4), c('fruta', 120, 60, 89, 1.1), c('carbohidrato', 40, 5, 380, 13)] }];
      const malas = [];
      for (let meta = 500; meta <= 1100; meta += 50) {
        const ds = dia(), { va } = cbAjustarDia(ds, meta, null);
        ds.forEach((x, i) => x.cosas.forEach((y, j) => {
          const n = va[i][j], veces = n / y.qty;
          if (/proteina|lacteo|verdura/.test(y.grupo) ? n !== y.qty : veces < 0.5 || veces > 1.75 || n !== y.qty && Math.abs(n / y.paso - Math.round(n / y.paso)) > 1e-6) malas.push(meta + ' ' + y.grupo + ' ' + y.qty + ' a ' + n);
        }));
      }
      const con = cbAjustarDia(dia(), 800, 90); // si él pide otra proteína, sí se mueve
      return [malas, con.va[0][0] > 120];
    });
    igual(r, [[], true], 'topes');
  }
};

// No abre la app: que al publicar por primera vez la fecha no se haya quedado vieja, porque la persona leería lo que el coach escribió solo para él.
function fechaDePublicacion() {
  let publicada = ''; try { publicada = execFileSync('git', ['show', 'origin/main:' + COMPARTIDA], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return; }
  if (!FECHA.test(publicada) && DESDE < new Date(Date.now() - 864e5)) throw new Error('CB_AJUSTES_VISIBLES_DESDE ya pasó: ponle el día y la hora en que se va a publicar');
}

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    fs.readFile(path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(); let malas = 0;
  const nota = (nombre, e) => { if (e) malas++; console.log((e ? 'MAL   ' : 'BIEN  ') + nombre + (e ? '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ') : '')); };
  const elegidas = Object.entries(pruebas).filter(([n]) => !process.argv[2] || n.includes(process.argv[2]));
  if (!process.argv[2]) try { fechaDePublicacion(); nota('la fecha desde la que se leen los ajustes'); } catch (e) { nota('la fecha desde la que se leen los ajustes', e); }
  await Promise.all(elegidas.map(async ([nombre, f]) => {
    const errores = [], abiertos = []; let p;
    try {
      await f(async ({ base = '', url = '', hoy = +DESDE + 20 * 864e5 }) => {
        const ctx = await nav.newContext({ viewport: url.startsWith('?') ? { width: 390, height: 844 } : { width: 1366, height: 900 }, serviceWorkers: 'block', timezoneId: 'America/Mexico_City' }); abiertos.push(ctx);
        ctx.setDefaultTimeout(15000); await ctx.clock.install({ time: new Date(hoy) });
        await ctx.route('**/supabase.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'base-simulada.js'), 'utf8') + `\n;(() => { const T = __T; ${AYUDA}\n${base} })();` }));
        p = await ctx.newPage(); p.dialogos = [];
        p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => { p.dialogos.push(d.message()); (p.cancelar ? d.dismiss() : d.accept()).catch(() => {}); });
        await p.goto('http://localhost:' + srv.address().port + '/' + url);
        await p.waitForFunction(() => window.__T && window.CBS && !document.querySelector('#root .boot'));
        return p;
      });
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      nota(nombre);
    } catch (e) { nota(nombre, e); if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-' + nombre.slice(0, 20).replace(/\W/g, '_') + '.png' }).catch(() => {}); }
    for (const ctx of abiertos) await ctx.close();
  }));
  await nav.close(); srv.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
