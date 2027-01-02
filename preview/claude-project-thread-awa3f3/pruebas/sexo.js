// Sexo en la ficha: node pruebas/sexo.js — base INVENTADA, nunca toca Supabase.
// La ficha abre sin nada marcado y no se guarda sin elegir; sin sexo la calculadora no da resultado; ningún plan ya hecho cambia solo.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

const PIDE = 'Elige una de las dos: de esto dependen las calorías.', NO_CAMBIA = /Si ya tiene un plan de nutrición, no cambia solo/;
const NADA = ['Femenino no', 'Masculino no'], MUJER = ['Femenino sí', 'Masculino no'], HOMBRE = ['Femenino no', 'Masculino sí'];
const grupo = p => p.getByRole('radiogroup', { name: 'Sexo' });
const marcado = p => grupo(p).getByRole('radio').evaluateAll(l => l.map(b => b.innerText + (b.getAttribute('aria-checked') === 'true' ? ' sí' : ' no')));
const elige = (p, sexo) => grupo(p).getByRole('radio', { name: sexo }).click();
const toca = (p, n) => p.getByRole('button', { name: n, exact: true }).click();
const escrito = p => p.evaluate(() => __writes.map(w => [w[0], w[1], w[2]]));
const tabla = (p, t) => p.evaluate(t => JSON.stringify(__T[t]), t);
const sexos = p => p.evaluate(() => Object.fromEntries(__T.patients.map(c => [c.id, c.sex])));
// El aviso se ve de verdad: lo que hay en ese punto de la pantalla es el aviso, no algo encima.
const loPide = p => p.waitForFunction(t => { const n = [...document.querySelectorAll('[role=alert]')].find(x => x.innerText === t); if (!n) return false; const r = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(r.left + 4, r.top + r.height / 2)); }, PIDE);
const planNuevo = async p => { await toca(p, '+ Nuevo plan nutricional'); await p.getByText('Dietocálculo · cálculo energético').waitFor(); };
const planHecho = async p => { await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor(); await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click(); await p.getByText('Dietocálculo · cálculo energético').waitFor(); };
const formula = p => p.getByLabel('Fórmula (GEB · gasto basal)');
const objetivos = async p => { const r = []; for (const n of ['Calorías (kcal)', 'Proteína (g)', 'Carbohidratos (g)', 'Grasas (g)']) r.push(Number(await p.getByLabel(n).inputValue())); return r; };
const resultado = p => p.getByText('Calorías del plan', { exact: true }).locator('..').innerText().then(t => t.replace(/[^\d—]/g, ''));
const SIN = id => `__T.patients.find(x => x.id === '${id}').sex = null;`;
// Dos hombres que se quedaron en "Femenino": Carlos (p3) y Raúl (p5), los dos con plan activo. Falta hacer la revisión.
const REVISAR = "sessionStorage.porRevisar = '1';", DOS = REVISAR + "[['p3', 'Carlos Peña'], ['p5', 'Raúl Ortiz']].forEach(([id, n]) => { __T.patients.find(x => x.id === id).sex = 'Femenino'; __T.profiles.find(x => x.id === id).full_name = n; });";
const quienes = p => p.getByRole('group', { name: 'Clientes que dicen Femenino' }), porAbrir = p => p.getByRole('group', { name: 'Planes por revisar' });
const nombres = g => g.getByRole('button').allInnerTexts().then(l => l.map(t => t.trim()));

const pruebas = {
  async 'coach: la ficha nueva abre sin sexo y no se crea hasta elegirlo'(abrir) {
    const p = await abrir('#/clientes', "__T.profiles.push({ id: 'x9', full_name: 'Carlos Peña', email: 'carlos@ejemplo.com', role: 'patient' });");
    await toca(p, '+ Nuevo paciente'); await p.getByPlaceholder('paciente@correo.com').fill('carlos@ejemplo.com'); await toca(p, 'Buscar');
    await p.getByText('Ficha de Carlos Peña').waitFor(); igual(await marcado(p), NADA, 'al abrir');
    await grupo(p).getByText('Sexo', { exact: true }).click(); igual(await marcado(p), NADA, 'tocar el título no elige');
    await p.getByLabel('Notas (lesiones, contexto, preferencias)').fill('Rodilla'); await p.getByText('Modalidad', { exact: true }).scrollIntoViewIfNeeded();
    await toca(p, 'Crear ficha'); await loPide(p); igual(await escrito(p), [], 'sin elegir no guarda nada');
    await elige(p, 'Masculino'); igual([await marcado(p), await p.getByText(PIDE).count()], [HOMBRE, 0], 'al elegir');
    await toca(p, 'Crear ficha'); await p.getByText('Ficha de Carlos Peña').waitFor({ state: 'detached' });
    igual(await p.evaluate(() => { const c = __T.patients.find(x => x.id === 'x9'); return [c.sex, c.notes]; }), ['Masculino', 'Rodilla'], 'lo guardado');
  },

  async 'coach: editar conserva el sexo guardado, lo pide si falta y no toca ningún plan'(abrir) {
    const p = await abrir('#/clientes', SIN('p3')), antes = await sexos(p), planes = await tabla(p, 'nutrition_plans');
    const abre = async n => { await p.getByRole('row').filter({ hasText: n }).getByRole('button', { name: 'Editar', exact: true }).click(); await p.getByText('Editar cliente').waitFor(); };
    const guarda = async () => { await toca(p, 'Guardar cambios'); await p.getByText('Editar cliente').waitFor({ state: 'detached' }); };
    for (const [n, esperado] of [['Mariana López', MUJER], ['Diego Ramírez', HOMBRE]]) { await abre(n); igual(await marcado(p), esperado, n); await guarda(); }
    igual(await sexos(p), antes, 'guardar sin tocarlo lo deja igual');
    await abre('Sofía Torres'); igual(await marcado(p), NADA, 'sin dato no marca nada'); await toca(p, 'Guardar cambios'); await loPide(p); igual(await sexos(p), antes, 'sin elegir no guarda');
    await elige(p, 'Femenino'); igual(await p.getByText(NO_CAMBIA).count(), 0, 'completar no es cambiar'); await guarda();
    await abre('Mariana López'); await elige(p, 'Masculino'); await p.getByText(NO_CAMBIA).waitFor(); await guarda();
    igual(await sexos(p), { ...antes, p1: 'Masculino', p3: 'Femenino' }, 'solo cambian las dos que él cambió');
    await abre('Luis Herrera'); await elige(p, 'Femenino'); igual(await p.getByText(NO_CAMBIA).count(), 0, 'solo entrenamiento: no habla de su plan'); await toca(p, 'Cancelar');
    igual(await tabla(p, 'nutrition_plans') === planes, true, 'los planes quedan idénticos');
  },

  async 'celular: la ficha del coach no se sale de la pantalla'(abrir) {
    const p = await abrir('#/clientes');
    await p.getByRole('button', { name: 'Editar', exact: true }).first().click(); await p.getByText('Editar cliente').waitFor();
    const nombre = await p.getByLabel('Nombre completo').boundingBox(), sexo = await grupo(p).boundingBox(), peso = await p.getByLabel('Peso actual (kg)').boundingBox();
    igual([sexo, peso].map(b => Math.round(b.x + b.width)), Array(2).fill(Math.round(nombre.x + nombre.width)), 'orilla derecha');
  },

  async 'celular: el cliente con coach no avanza sin elegir, y se guarda lo que eligió'(abrir) {
    const p = await abrir('?as=zz&signup=coached', "__T.profiles.push({ id: 'zz', full_name: '', email: 'zz@ejemplo.com', role: 'patient' });");
    await p.getByText('Vamos a armar tu cuenta').waitFor(); igual(await marcado(p), NADA, 'al abrir');
    await p.locator('input').first().fill('Carlos Peña'); await toca(p, 'Siguiente →'); await loPide(p);
    await elige(p, 'Masculino'); await toca(p, 'Siguiente →'); await p.getByText('Tu expediente inicial').waitFor(); igual(await escrito(p), [], 'todavía no guarda');
    await toca(p, '← Atrás'); igual(await marcado(p), HOMBRE, 'al regresar sigue lo que eligió'); await toca(p, 'Siguiente →');
    await toca(p, 'Enviar a mi coach ✓'); await p.waitForFunction(() => __T.patients.some(c => c.id === 'zz'));
    igual((await sexos(p)).zz, 'Masculino', 'lo guardado');
  },

  async 'celular: el cliente por su cuenta no avanza sin elegir, y se guarda lo que eligió'(abrir) {
    const p = await abrir('?as=zz&signup=self', "__T.profiles.push({ id: 'zz', full_name: '', email: 'zz@ejemplo.com', role: 'patient' });");
    await p.getByText('Vamos a armar tu cuenta').waitFor(); igual(await marcado(p), NADA, 'al abrir');
    await p.locator('input').first().fill('Elena'); await toca(p, 'Empezar'); await loPide(p); igual(await escrito(p), [], 'sin elegir no guarda nada');
    await elige(p, 'Femenino'); await toca(p, 'Empezar'); await p.waitForFunction(() => __T.patients.some(c => c.id === 'zz'));
    igual((await sexos(p)).zz, 'Femenino', 'lo guardado');
  },

  async 'calculadora: los mismos números que en la v44 para mujer y para hombre'(abrir) {
    // 30 años, 170 cm y 70 kg; Mifflin, Harris-Benedict, FAO, Schofield y Ten Haaf: primero por partes y luego con nivel "Moderada". Leídos en la v44.
    const V44 = { Femenino: [2105, 2163, 2085, 2050, 2349, 2381, 2447, 2358, 2319, 2657], Masculino: [2346, 2424, 2452, 2430, 2626, 2880, 2976, 3010, 2983, 3224] };
    for (const sexo in V44) {
      const p = await abrir('#/clientes/p1/nutricion', `Object.assign(__T.patients.find(x => x.id === 'p1'), { sex: '${sexo}', birth_date: (new Date().getFullYear() - 30) + '-01-01', height_cm: 170, weight_kg: 70 });`), r = [];
      await planNuevo(p); await p.getByText(sexo === 'Femenino' ? /^Mujer/ : /^Hombre/).waitFor();
      for (const modo of ['Vida diaria + entrenamiento', 'Nivel general']) { await toca(p, modo); for (let i = 0; i < 5; i++) { await formula(p).selectOption({ index: i }); r.push(Number(await resultado(p))); igual((await objetivos(p))[0], r.at(-1), 'el plan nuevo toma el resultado'); } }
      igual(r, V44[sexo], sexo);
    }
  },

  async 'calculadora: sin sexo no da resultado, el plan ya hecho conserva sus números y se completa sin perderlo'(abrir) {
    const p = await abrir('#/clientes/p3/nutricion', SIN('p3')), planes = await tabla(p, 'nutrition_plans'); await planHecho(p);
    await p.getByText(/^Falta su sexo/).waitFor(); await p.getByText('Para calcular falta su sexo.').waitFor(); igual(await resultado(p), '—', 'sin resultado');
    await formula(p).selectOption('Harris-Benedict'); await p.getByRole('button', { name: /^Intensa/ }).click(); igual(await p.getByRole('button', { name: /^Intensa/ }).innerText().then(t => /×/.test(t)), false, 'no enseña el factor de mujer');
    igual(await objetivos(p), [2100, 130, 210, 60], 'mover la calculadora no toca el plan ya hecho');
    await toca(p, 'Abrir su ficha'); await p.getByText('Editar cliente').waitFor(); await elige(p, 'Masculino'); await toca(p, 'Guardar cambios'); await p.getByText('Editar cliente').waitFor({ state: 'detached' });
    await p.getByText(/^Hombre/).waitFor(); igual(await formula(p).inputValue(), 'Harris-Benedict', 'sigue lo que estaba haciendo');
    const da = Number(await resultado(p)); await p.getByText('Este plan tiene 2,100 kcal y la calculadora da ' + da.toLocaleString('en-US') + '.').waitFor(); igual(await objetivos(p), [2100, 130, 210, 60], 'completar el sexo tampoco lo toca');
    await p.getByRole('button', { name: /^Usar/ }).click(); igual((await objetivos(p))[0], da, 'él decide usar el resultado');
    igual(await tabla(p, 'nutrition_plans') === planes, true, 'nada se guardó solo');
  },

  async 'calculadora: un plan nuevo sin sexo queda en cero, y al completarlo avisa en vez de quedarse así'(abrir) {
    const p = await abrir('#/clientes/p3/nutricion', SIN('p3') + "__T.patients.find(x => x.id === 'p3').weight_kg = null;"); await planNuevo(p);
    await p.getByText('Para calcular faltan su sexo y su peso.').waitFor(); await toca(p, 'Nivel general'); igual((await objetivos(p))[0], 0, 'sin datos no inventa calorías');
    await toca(p, 'Abrir su ficha'); await elige(p, 'Femenino'); await p.getByLabel('Peso actual (kg)').fill('64'); await toca(p, 'Guardar cambios'); await p.getByText('Editar cliente').waitFor({ state: 'detached' });
    await p.getByText(/^Este plan tiene 0 kcal y la calculadora da/).waitFor(); igual(await p.getByRole('button', { name: /^Conservar/ }).count(), 0, 'no ofrece conservar cero');
    await p.getByRole('button', { name: /^Usar/ }).click(); igual((await objetivos(p))[0] === Number(await resultado(p)) && Number(await resultado(p)) > 1000, true, 'toma el resultado');
    await formula(p).selectOption('kcal/día (manual)'); await p.getByLabel('Calorías base (kcal/día)').fill('1900'); igual((await objetivos(p))[0], 1900, 'a mano sigue igual');
  },

  async 'abrir y guardar un plan ya hecho lo deja igual, con sexo o sin sexo'(abrir) {
    for (const [id, antes] of [['p1', ''], ['p2', ''], ['p3', SIN('p3')]]) {
      const p = await abrir('#/clientes/' + id + '/nutricion', antes), plan = () => p.evaluate(id => __T.nutrition_plans.filter(x => x.patient_id === id).map(x => [x.status, x.kcal, x.protein, x.carbs, x.fat, x.calc]), id), era = await plan();
      await planHecho(p); await toca(p, 'Guardar y activar'); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
      igual([(await escrito(p)).some(w => w[1] === 'nutrition_plans'), await plan()], [true, era], id);
    }
  },

  async 'revisión: toca a los hombres, solo cambia su sexo y quedan en lista sus planes'(abrir) {
    const p = await abrir('', DOS), planes = await tabla(p, 'nutrition_plans'), antes = await sexos(p), resto = () => p.evaluate(() => JSON.stringify(__T.patients.map(({ sex, ...c }) => c))), era = await resto();
    await p.getByText('Revisa quién es hombre').click();
    igual(await nombres(quienes(p)), ['Carlos Peña', 'Mariana López', 'Raúl Ortiz', 'Elena Vidal', 'Paola Núñez'], 'los que dicen Femenino, primero los activos');
    await p.getByRole('button', { name: 'Ninguno, todas son mujeres' }).waitFor();
    for (const n of ['Carlos Peña', 'Mariana López', 'Raúl Ortiz', 'Mariana López']) await quienes(p).getByRole('button', { name: n }).click(); // Mariana se marca y se desmarca
    igual(await escrito(p), [], 'marcar no guarda');
    // Si uno no se guarda, lo dice y no da nada por terminado
    await p.evaluate(() => { const bien = CBS.updatePatient; CBS.updatePatient = async (id, f) => id === 'p5' ? { error: 'sin señal' } : bien(id, f); window.arregla = () => { CBS.updatePatient = bien; }; });
    await toca(p, 'Guardar: 2 son hombres'); await p.getByText('No se guardaron todos. Revisa tu conexión y vuelve a tocar el botón.').waitFor();
    igual([await p.evaluate(() => localStorage.cb_sexo_planes || null), await p.getByRole('button', { name: 'Guardar: 2 son hombres' }).count()], [null, 1], 'sigue pendiente');
    await p.evaluate(() => arregla()); await toca(p, 'Guardar: 2 son hombres'); await porAbrir(p).waitFor();
    igual([await sexos(p), await nombres(porAbrir(p))], [{ ...antes, p3: 'Masculino', p5: 'Masculino' }, ['Carlos Peña', 'Raúl Ortiz']], 'cambian esos dos');
    igual([await tabla(p, 'nutrition_plans') === planes, await resto() === era, [...new Set((await escrito(p)).map(w => w[0] + ' ' + w[1] + ' ' + JSON.stringify(w[2])))]], [true, true, ['update patients {"sex":"Masculino"}']], 'y nada más');
    // Sigue ahí al volver a abrir la app, y cada plan sale de la lista cuando lo abre
    await p.reload(); await porAbrir(p).getByRole('button', { name: 'Raúl Ortiz' }).click(); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor(); igual(new URL(p.url()).hash, '#/clientes/p5/nutricion', 'abre su nutrición');
    await p.getByRole('button', { name: 'Clientes', exact: true }).first().click(); await porAbrir(p).waitFor(); igual(await nombres(porAbrir(p)), ['Carlos Peña'], 'queda uno');
    await toca(p, 'Quitar este aviso'); igual(await porAbrir(p).count(), 0, 'se quita');
    await p.reload(); await p.getByText('Diego Ramírez').first().waitFor(); igual([await porAbrir(p).count(), await quienes(p).count()], [0, 0], 'y no vuelve a salir');
  },

  async 'revisión: «Ninguno» no escribe nada, y quien solo entrena no deja plan pendiente'(abrir) {
    let p = await abrir('#/clientes', DOS); await toca(p, 'Ninguno, todas son mujeres'); await quienes(p).waitFor({ state: 'detached' });
    igual([await escrito(p), await porAbrir(p).count()], [[], 0], 'no toca nada');
    await p.getByRole('button', { name: 'Inicio', exact: true }).first().click(); await p.getByText('Por atender').waitFor(); igual(await p.getByText('Revisa quién es hombre').count(), 0, 'sale de Inicio');
    p = await abrir('#/clientes', "localStorage.removeItem('cb_sexo_planes');" + REVISAR + "__T.patients.find(x => x.id === 'p4').sex = 'Femenino';"); await quienes(p).getByRole('button', { name: 'Luis Herrera' }).click(); await toca(p, 'Guardar: 1 es hombre'); await quienes(p).waitFor({ state: 'detached' });
    igual([(await sexos(p)).p4, await porAbrir(p).count()], ['Masculino', 0], 'sin plan de nutrición no hay qué revisar');
  },

  async 'celular: las vitaminas del cliente, sin sexo solo dicen cantidades'(abrir) {
    const ve = async extra => { const p = await abrir('?as=p6', extra); await toca(p, 'Nutrición'); await p.getByRole('button', { name: /^Vitaminas/ }).click(); await p.getByText('Es lo que trae con los platillos que tienes elegidos, aunque todavía no los hayas comido.').waitFor(); const t = await p.locator('body').innerText(); return [/Tu plan de hoy cubre \d+ de \d+/.test(t), /Abajo de lo recomendado|Casi llegan|Cubiertos/.test(t), /Las cantidades de tu plan de hoy/.test(t), /tu coach necesita completar tu sexo en tu ficha/.test(t)]; };
    const VIT = "__T.foods.forEach(f => { f.micros = { iron_mg: 2, calcium_mg: 30, vitamin_c_mg: 5 }; });";
    igual(await ve(VIT), [true, true, false, false], 'con sexo'); igual(await ve(VIT + SIN('p6')), [false, false, true, true], 'sin sexo');
  },
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    if (u === '/supabase.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(fs.readFileSync(path.join(__dirname, 'base-simulada.js'), 'utf8') + ';try { (0, eval)(sessionStorage.semilla || ""); } catch (e) { console.error(e); }'); }
    fs.readFile(path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(); let malas = 0;
  await Promise.all(Object.entries(pruebas).filter(([n]) => !process.argv[2] || n.includes(process.argv[2])).map(async ([nombre, f]) => {
    const ctx = await nav.newContext({ viewport: /^celular/.test(nombre) ? { width: 390, height: 844 } : { width: 1366, height: 860 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(15000); let p;
    try {
      await f(async (q, extra) => {
        p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept().catch(() => {}));
        if (extra) await p.addInitScript(x => { sessionStorage.semilla = x; if (/porRevisar/.test(x)) sessionStorage.porRevisar = '1'; }, extra);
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
