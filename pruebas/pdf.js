// Los PDF del panel: node pruebas/pdf.js — base INVENTADA, nunca toca Supabase.
// Lo que alguien escribe (nombres, notas, platillos, ejercicios) sale tal cual, aunque traiga símbolos, y nunca cambia el diseño de la hoja.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = process.env.RAIZ || path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

// Con ?simbolos=1, cada campo termina con símbolos y su propio nombre. Sin eso son los mismos datos, sin símbolos.
const SIMBOLOS = / <b>([^<]+)<\/b> & <3 'así'/g;
const SEMILLA = `;(() => {
  const T = __T, s = campo => /simbolos=1/.test(location.search) ? ' <b>' + campo + "</b> & <3 'así'" : '', de = (t, f) => T[t].filter(f), copia = (t, x, mas) => T[t].push({ ...x, ...mas });
  T.patient_billing.forEach(b => { b.next_due_date = '2999-01-01'; b.manual_freeze = false; });
  T.profiles.find(x => x.id === 'p1').full_name += s('cliente');
  // Plan: un platillo cambiado por el coach, una porción 1.25 y una comida sin hora
  const plan = T.nutrition_plans.find(x => x.patient_id === 'p1'), comidas = de('plan_meals', x => x.patient_id === 'p1'), opcion = i => T.plan_meal_options.find(o => o.plan_meal_id === comidas[i].id);
  plan.name += s('plan'); plan.notes = 'Más agua' + s('notas'); comidas[0].name += s('comida'); comidas[0].time += s('hora'); comidas[2].time = '';
  opcion(0).custom_items = [{ foodId: 'f1', qty: 120, customName: 'Huevos a mi modo' + s('propio') }, { foodId: 'f3', qty: 60 }]; opcion(1).scale = 1.25;
  Object.assign(T.foods[3], { household_measure: '1 tortilla' + s('medida'), portion_g: 30, household_measure_g: 30 });
  T.menus[1].name += s('menú'); T.foods.forEach(f => { f.name += s('alimento'); f.base_unit += s('unidad'); });
  // Rutina: calentamiento, principal y enfriamiento en el primer día; el tercero, sin ejercicios
  const dias = de('program_days', d => d.program_id === 'pr0'), ej = de('program_exercises', e => e.program_day_id === dias[0].id);
  dias[0].name += s('día'); dias[0].cardio = 'Caminata' + s('cardio'); T.exercises.forEach(e => { e.name += s('ejercicio'); });
  ej[0].section = 'calentamiento'; Object.assign(ej[1], { load: 'pesada', reps: '8-10' + s('repeticiones') }); Object.assign(ej[2], { section: 'enfriamiento', rir: null, rest_sec: null });
  T.program_exercises = de('program_exercises', e => e.program_day_id !== dias[2].id);
  // Una rutina anterior con esa misma semana
  const activo = T.programs.find(x => x.id === 'pr0'); copia('programs', activo, { id: 'viejo', status: 'archived', name: 'Bloque anterior' + s('programa') }); activo.name += s('programa');
  copia('program_weeks', T.program_weeks.find(w => w.program_id === 'pr0'), { id: 'vw', program_id: 'viejo' });
  dias.slice(0, 3).forEach((d, i) => { copia('program_days', d, { id: 'vd' + i, program_week_id: 'vw', program_id: 'viejo' }); de('program_exercises', e => e.program_day_id === d.id).forEach((e, k) => copia('program_exercises', e, { id: 've' + i + k, program_day_id: 'vd' + i })); });
  T.clinical_records.push({ id: 'cr', patient_id: 'p1', bioquimicos: { glucosa: '90' }, entrenamiento: { musculos_interes: { mas: ['espalda'], tambien: [] }, prioridad_muscular: 'Hombro redondo' + s('respuesta') }, notas_generales: 'Trabaja de noche' + s('generales') });
})();`;

const boton = p => p.getByRole('button', { name: 'PDF', exact: true }).last();
const entreno = async p => { await p.getByRole('tab', { name: /^Entren/ }).click(); await p.getByRole('tab', { name: 'Programa', exact: true }).waitFor(); };
// Cada hoja: cómo se llega, qué dice con datos normales (en ese orden) y qué campos escribe alguien
const HOJAS = {
  'plan de nutrición': {
    async llega(p) {
      await p.getByRole('tab', { name: 'Nutrición', exact: true }).first().click(); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
      await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click(); await p.getByText('Toca un ingrediente para cambiarlo').waitFor();
    },
    titulo: 'Plan Nutricional · Plan 1900 kcal',
    dice: ['Plan 1900 kcal', 'Mariana López · ', ' · Más agua', '1900\nkcal/día', '130g\nProteína', '210g\nCarbohidratos', '60g\nGrasas', 'Desayuno · 08:00', 'Opción 1: Huevos a mi modo (personalizado)\n302 kcal · P 19g · C 28g · G 13g', 'Huevo\n120 g', 'Tortilla de maíz\n2 tortillas (60 g)',
      'Comida · 14:30', 'Opción 1: Pollo con arroz (×1.25)\n546 kcal · P 43g · C 44g · G 22g', 'Pechuga de pollo\n150 g', 'Cena\n', 'Opción 1: Tacos de pollo\n', '4 tortillas (120 g)', 'Corbella Balance · Plan generado el '],
    campos: ['alimento', 'cliente', 'comida', 'hora', 'medida', 'menú', 'notas', 'plan', 'propio', 'unidad']
  },
  'rutina actual': {
    llega: entreno,
    titulo: 'Rutina · Mariana López',
    dice: ['Rutina de entrenamiento', 'Mariana López · Bloque de fuerza · Generado el ', 'Semana 1', 'Pierna · 60 min · Caminata', 'Calentamiento\nSentadilla\n3×8-10 · RIR 2 · ', '90s desc.', 'Peso muerto rumano\n3×8-10 · RIR 2 · Pesada · 90s desc.', 'Enfriamiento\nHip thrust\n3×8-10 · ', '60s desc.', 'Torso · 60 min', 'Press de banca', 'Completo · 60 min', 'Sin ejercicios.', 'Semana 8', 'Registra lo que de verdad hiciste en la app cuando puedas'],
    campos: ['cardio', 'cliente', 'día', 'ejercicio', 'programa', 'repeticiones']
  },
  'rutina anterior': {
    async llega(p) { await entreno(p); await p.getByRole('tab', { name: 'Anteriores', exact: true }).click(); await p.getByRole('button', { name: 'Ver detalle →' }).last().click(); await p.getByText('Volumen (series por grupo muscular)').waitFor(); },
    titulo: 'Rutina (archivo) · Mariana López',
    dice: ['Rutina de entrenamiento (archivo)', 'Mariana López · Bloque anterior · Programa anterior', 'Semana 1', 'Pierna', 'Calentamiento\nSentadilla\n3×8-10 · RIR 2 · ', 'Peso muerto rumano\n3×8-10 · RIR 2 · Pesada · 90s desc.', 'Enfriamiento\nHip thrust', 'Torso', 'Completo', 'Sin ejercicios.'],
    campos: ['cliente', 'día', 'ejercicio', 'programa', 'repeticiones']
  },
  'expediente': {
    async llega(p) { await p.getByRole('tab', { name: 'Expediente' }).click(); await p.getByRole('button', { name: 'Guardar expediente' }).waitFor(); },
    titulo: 'Expediente clínico · Mariana López',
    dice: ['Expediente clínico', 'Mariana López · Generado el ', 'B · Bioquímicos', 'Glucosa\n90', 'Colesterol total\n—', 'Lo que más quiere: Espalda. Hombro redondo', 'Notas generales\nTrabaja de noche', 'Corbella Balance · Generado el '],
    campos: ['cliente', 'generales', 'respuesta']
  }
};
const exportar = async (abrir, hoja, simbolos) => {
  const p = await abrir((simbolos ? '?simbolos=1' : '') + '#/clientes/p1/seguimiento'); await p.getByRole('tab', { name: 'Resumen' }).waitFor(); await hoja.llega(p);
  const [pdf] = await Promise.all([p.waitForEvent('popup'), boton(p).click()]); await pdf.waitForFunction(() => window.__impresa);
  const r = await pdf.evaluate(() => ({ titulo: document.title, texto: document.body.innerText, diseno: [...document.querySelectorAll('*')].map(e => (e.parentElement || {}).tagName + '>' + e.tagName + [...e.attributes].map(a => '[' + a.name + '=' + a.value + ']').join('')).join('\n'), impresa: window.__impresa }));
  await pdf.close(); await p.close(); return r;
};

const pruebas = {
  ...Object.fromEntries(Object.entries(HOJAS).map(([nombre, hoja]) => [nombre + ': trae todo, y lo escrito sale tal cual', async abrir => {
    const [normal, raro] = await Promise.all([exportar(abrir, hoja), exportar(abrir, hoja, true)]);
    igual([normal.titulo, normal.impresa], [hoja.titulo, 1], 'título y se manda a imprimir una vez');
    let desde = 0; for (const t of hoja.dice) { const i = normal.texto.indexOf(t, desde); if (i < 0) throw new Error(`falta ${JSON.stringify(t)} en: ${normal.texto.slice(desde, desde + 300)}`); desde = i + t.length; }
    igual([...new Set([...raro.texto.matchAll(SIMBOLOS)].map(m => m[1]))].sort(), hoja.campos, 'campos con símbolos que salen completos');
    igual([raro.titulo.replace(SIMBOLOS, ''), raro.texto.replace(SIMBOLOS, '')], [normal.titulo, normal.texto], 'sin los símbolos, dice lo mismo');
    igual(raro.diseno, normal.diseno, 'el diseño no depende de lo escrito');
  }])),

  async 'una hoja nueva tampoco toma como diseño lo que alguien escribió'(abrir) {
    const p = await abrir('');
    igual(await p.evaluate(() => cbHoja`<p>${'<b>"1" & 2</b>'} ${['<i>', { html: '<i>' }, 3]} ${null}</p>${[1, 2].map(n => cbHoja`<u>${n}<</u>`)}`.html),
      '<p>&#60;b&#62;&#34;1&#34; &#38; 2&#60;/b&#62; &#60;i&#62;[object Object]3 null</p><u>1<</u><u>2<</u>', 'pieza');
    const chunks = path.join(RAIZ, 'bundle/chunks'), sueltas = fs.readdirSync(chunks).flatMap(f => fs.readFileSync(path.join(chunks, f), 'utf8').match(/.*\bdocument\.write.*/g) || []);
    igual(sueltas.map(l => l.trim()), ['win.document.write(hoja.html);'], 'las hojas se abren solo con cbImprimir(cbHoja`…`)');
  }
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    if (u === '/supabase.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(fs.readFileSync(path.join(__dirname, 'base-simulada.js'), 'utf8') + SEMILLA); }
    fs.readFile(path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const url = 'http://localhost:' + srv.address().port + '/';
  const nav = await chromium.launch(), solo = process.argv[2];
  const res = await Promise.all(Object.entries(pruebas).filter(([n]) => !solo || new RegExp(solo).test(n)).map(async ([nombre, f]) => {
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(15000);
    await ctx.addInitScript(() => { window.print = () => { window.__impresa = (window.__impresa || 0) + 1; }; });
    const abrir = async q => {
      const p = await ctx.newPage();
      p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(url + q); await p.waitForFunction(() => window.__T && window.CBS && !document.querySelector('#root .boot')); return p;
    };
    try {
      await f(abrir);
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      return 'BIEN  ' + nombre;
    } catch (e) {
      const p = ctx.pages().pop(); if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-mal.png' }).catch(() => {});
      return 'MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ').slice(0, 900);
    } finally { await ctx.close(); }
  }));
  await nav.close(); srv.closeAllConnections(); srv.close();
  console.log(res.join('\n'));
  const malas = res.filter(r => r.startsWith('MAL')).length;
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
