// Movimientos de la semana: node pruebas/movimientos.js [texto] — base INVENTADA con el catálogo base de ejercicios, nunca toca Supabase.
// Si un día ya hay sentadilla, otro día la app recomienda prensa, zancada o extensión. Recomienda y avisa; no bloquea.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const HOY = '2027-01-01T10:00:00';
const ventana = {}; new Function('window', fs.readFileSync(path.join(RAIZ, 'bundle/chunks/catalogo_completo.js'), 'utf8'))(ventana);
const CATALOGO = ventana.CB_CATALOG.exercises.map(x => ({ id: x.id, name: x.name, muscle_group: x.group, load: x.load, pillar: 'hipertrofia', default_role: null, video_url: '', region: null, movement_category: null, velocity_category: null }));

// Diego (p2): 4 semanas, va en la 2. Pierna A y Pierna B traen sentadilla (dos variantes); Torso va en medio.
const SEMILLA = `;(() => {
  const T = __T, COACH = T.patients.find(p => p.id === 'p2').coach_id;
  T.exercises = ${JSON.stringify(CATALOGO)};
  T.programs = T.programs.filter(p => p.patient_id !== 'p2'); T.workout_logs = T.workout_logs.filter(l => l.patient_id !== 'p2');
  const dia = n => { const d = new Date(2026, 11, 28 + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const plan = { dias: [['Pierna A', ['e1', 'e52', 'e61']], ['Torso', ['e71', 'e127', 'e105']], ['Pierna B', ['e2', 'e44', 'e61']]], series: [{ 'Cuádriceps': 6, 'Isquiotibiales': 3, 'Pantorrilla': 3 }, { Pecho: 3, Espalda: 3, 'Deltoide lateral': 3 }, { 'Cuádriceps': 6, 'Isquiotibiales': 3, 'Pantorrilla': 3 }], meta: 'hipertrofia', tipo: 'hipertrofia' };
  window.__plan = plan; try { const x = sessionStorage.semilla; if (x) (0, eval)(x); } catch (e) { console.error(e); }
  T.programs.push({ id: 'pr', patient_id: 'p2', coach_id: COACH, name: 'Bloque de prueba', status: 'active', goal: plan.meta, level: 'I', split: '', days_per_week: plan.dias.length, weeks_total: 4, start_date: dia(-7), created_at: dia(-7) + 'T10:00:00+00:00', notes: '', profile_id: null });
  const grupo = id => T.exercises.find(x => x.id === id).muscle_group;
  T.volume_targets = [...new Set(plan.series.flatMap(Object.keys))].map((g, i) => ({ id: 'vt' + i, program_id: 'pr', patient_id: 'p2', coach_id: COACH, muscle_group: g, priority: g === 'Cuádriceps' ? 'Primaria' : 'Secundaria', min_sets: null, max_sets: null, target_sets: null }));
  T.day_plan = [];
  for (let w = 1; w <= 4; w++) {
    T.program_weeks.push({ id: 'prw' + w, program_id: 'pr', patient_id: 'p2', coach_id: COACH, week_number: w, block: 1, phase: 'acumulacion', is_deload: false, macro_fase: null, target_sets: null });
    plan.dias.forEach(([n, exs], di) => {
      const did = 'prw' + w + 'd' + di;
      T.program_days.push({ id: did, program_week_id: 'prw' + w, program_id: 'pr', patient_id: 'p2', coach_id: COACH, day_index: di, name: n, est_duration_min: 60, warmup: '', cardio: '', exercise_budget: null, day_of_week: di * 2 + 1, session_type: plan.tipo, scheduled_date: null });
      Object.entries(plan.series[di] || {}).forEach(([g, sets]) => T.day_plan.push({ id: 'dp' + did + g, program_id: 'pr', patient_id: 'p2', coach_id: COACH, week_number: w, day_index: di, muscle_group: g, sets }));
      exs.forEach((eid, k) => T.program_exercises.push({ id: did + 'x' + k, program_day_id: did, patient_id: 'p2', coach_id: COACH, exercise_id: eid, sets: 3, reps: '8-10', rir: 2, target_rpe: null, load: 'moderada', rest_sec: 90, weight_ref: null, notes: '', sort: k, section: 'principal', pillar: 'hipertrofia', combo_type: 'normal', combo_group: null }));
      if (w === 1 || (plan.hechas || []).includes(w + '-' + di)) T.workout_logs.push({ id: 'wl' + did, program_day_id: did, program_id: 'pr', patient_id: 'p2', coach_id: COACH, week_number: w, date: dia((w - 2) * 7 + di * 2), session_rpe: 7, duration_min: 60, notes: '', cardio_min: null, cardio_rpe: null });
    });
  }
  T.patient_billing.forEach(b => { b.next_due_date = dia(30); b.manual_freeze = false; });
})();`;

const irA = (p, n) => p.getByRole('button', { name: n, exact: true }).first().click();
const panel = async (abrir, pestana, extra, ancho) => {
  const p = await abrir(extra, ancho); await irA(p, 'Clientes'); await p.getByText('Diego').first().click();
  await p.getByRole('tab', { name: /^Entren/ }).click(); await p.getByRole('tab', { name: pestana, exact: true }).last().click();
  if (pestana === 'Programa') await p.getByText('Cambiar, + y − se aplican a').waitFor();
  return p;
};
const aviso = p => p.locator('details', { hasText: 'Se repite en la semana' });
const cuadriceps = (p, w, d) => p.evaluate(([w, d]) => __T.program_exercises.filter(e => e.program_day_id === 'prw' + w + 'd' + d && (__T.exercises.find(x => x.id === e.exercise_id) || {}).muscle_group === 'Cuádriceps').map(e => e.exercise_id), [w, d]);
const ventanaDe = p => p.locator('h3[style]', { hasText: '☰' }).last().locator('xpath=../..');
// Ejercicios de la ventana "Cambiar", en orden
const filas = p => ventanaDe(p).evaluate(v => [...v.querySelectorAll('h4, button')].filter(b => b.tagName === 'H4' || b.children.length === 2 && b.children[0].tagName === 'DIV').map(b => b.tagName === 'H4' ? '# ' + b.textContent : b.children[0].textContent + (b.children[1].textContent.match(/, (ya está en .*|también en .*|repite .*)$/) || ['', ''])[0]));
const abreCambiar = async (p, ex) => { await p.getByRole('button', { name: 'Cambiar ' + ex, exact: true }).last().click(); await p.getByPlaceholder('Buscar en todo el catálogo').waitFor(); };
const resumen = async p => (await aviso(p).locator('summary').innerText()).replace('Ver opciones', '').trim();
// Lo que propone "Generar programa": { 'Pierna B': ['Prensa de Piernas', ...] } del músculo que se pida
const propuestos = async (p, g) => {
  await p.getByRole('button', { name: 'Generar programa', exact: true }).first().click(); await p.locator('select[aria-label^="Ejercicio de"]').first().waitFor();
  return propuestosDe(p, g);
};
const propuestosDe = (p, g) => p.evaluate(g => [...document.querySelectorAll(`select[aria-label^="Ejercicio de ${g}"]`)].filter(s => / en /.test(s.getAttribute('aria-label'))).map(s => s.getAttribute('aria-label').split(' en ').pop() + ': ' + s.selectedOptions[0].textContent), g);
const vacia = (...dias) => dias.map(d => `__plan.dias[${d}][1] = [];`).join('');
const avisos = p => aviso(p).count();

const pruebas = {
  async 'Programa dice qué se repite, lo cambia con un toque y se deshace'(abrir) {
    const p = await panel(abrir, 'Programa');
    igual(await resumen(p), 'Se repite en la semana: sentadilla (Pierna A y Pierna B), talones de pie (Pierna A y Pierna B).', 'en una línea');
    await aviso(p).locator('summary').click(); await aviso(p).getByText('En Pierna B puedes cambiar Sentadilla Smith').waitFor();
    igual(await aviso(p).getByRole('button').evaluateAll(l => l.slice(0, 4).map(b => b.children.length ? b.children[0].textContent : b.textContent)), ['Prensa de Piernas', 'Desplantes en Smith', 'Extensión de Cuadriceps', 'Ver más'], 'uno por movimiento');
    await aviso(p).getByRole('button', { name: /^Prensa de Piernas/ }).click(); await p.waitForFunction(() => __T.program_exercises.find(e => e.id === 'prw2d2x0').exercise_id === 'e9');
    igual([await cuadriceps(p, 2, 0), await cuadriceps(p, 3, 2)], [['e1'], ['e2']], 'solo Pierna B y solo esta semana');
    await p.waitForFunction(() => !/sentadilla/.test((document.querySelector('details summary') || {}).textContent)); igual(await resumen(p), 'Se repite en la semana: talones de pie (Pierna A y Pierna B).', 'ya no sale');
    await p.getByRole('button', { name: 'Deshacer: Sentadilla Smith por Prensa de Piernas' }).click(); await p.waitForFunction(() => __T.program_exercises.find(e => e.id === 'prw2d2x0').exercise_id === 'e2');
  },

  async 'el cambio llega a las semanas que siguen si así está puesto, y conserva series y notas'(abrir) {
    const p = await panel(abrir, 'Programa', "setTimeout(() => __T.program_exercises.filter(e => /^prw[234]d2x0$/.test(e.id)).forEach(e => Object.assign(e, { sets: 4, notes: 'Baja lento.' })), 0);");
    await p.getByLabel('A qué semanas se aplican los cambios').selectOption('adelante'); await aviso(p).locator('summary').click();
    await aviso(p).getByText('Se aplica a: esta semana y las que siguen.').waitFor(); await aviso(p).getByRole('button', { name: /^Extensión de Cuadriceps/ }).click();
    await p.waitForFunction(() => __T.program_exercises.filter(e => /^prw[234]d2x0$/.test(e.id)).every(e => e.exercise_id === 'e22' && e.sets === 4 && e.notes === 'Baja lento.'));
    igual(await cuadriceps(p, 1, 2), ['e2'], 'la semana pasada no se toca');
  },

  async 'no avisa si el músculo no tiene otro movimiento, ni de sesiones ya registradas'(abrir) {
    const p = await panel(abrir, 'Programa', "__plan.dias = [['Uno', ['e105', 'e1']], ['Dos', ['e106', 'e2']]]; __plan.series = [{}, {}]; __plan.hechas = ['2-0', '2-1'];");
    igual(await avisos(p), 0, 'elevación lateral no tiene otro; las sentadillas ya se hicieron');
    await p.getByRole('button', { name: '3', exact: true }).click(); await aviso(p).waitFor(); igual(await resumen(p), 'Se repite en la semana: sentadilla (Uno y Dos).', 'la semana que falta sí');
  },

  async 'el mismo movimiento en dos músculos no es aviso, pero la lista sí dice dónde está'(abrir) {
    const p = await panel(abrir, 'Programa', "__plan.dias = [['Inferior A', ['e37']], ['Inferior B', ['e10', 'e1']]]; __plan.series = [{}, {}];");
    igual(await avisos(p), 0, 'subida al banco de glúteo y desplante de cuádriceps'); await abreCambiar(p, 'Sentadilla Libre');
    igual((await filas(p)).slice(-2), ['# Ya están en esta sesión', 'Sentadillas Búlgaras en Smith, también en Inferior A'], 'en la ventana');
  },

  async 'con una sesión registrada propone cambiar la que falta'(abrir) {
    const p = await panel(abrir, 'Programa', "__plan.hechas = ['2-2'];"); await aviso(p).locator('summary').click();
    await aviso(p).getByText('En Pierna A puedes cambiar Sentadilla Libre').waitFor();
  },

  async 'en rendimiento todo sigue igual: se repite a propósito'(abrir) {
    const p = await panel(abrir, 'Programa', "__plan.meta = 'rendimiento'; __plan.tipo = 'preparacion_fisica';");
    igual(await avisos(p), 0, 'sin aviso'); await abreCambiar(p, 'Sentadilla Smith');
    const l = await filas(p); igual([l.some(x => x.startsWith('#')), l.slice(0, 3).every(x => /^Sentadilla/.test(x))], [false, true], 'primero las parecidas');
  },

  async 'Cambiar: una opción por movimiento, primero lo que no está en la semana'(abrir) {
    const p = await panel(abrir, 'Programa'); await abreCambiar(p, 'Sentadilla Smith');
    igual(await filas(p), ['# No se repiten en la semana', 'Prensa de Piernas', 'Desplantes en Smith', 'Extensión de Cuadriceps', '# Ya están otro día de la semana', 'Sentadilla Hack, ya está en Pierna A', '# Otros de cuádriceps', 'Peso Muerto, ya está en Pierna A'], 'orden');
    await p.getByRole('button', { name: 'Ver 6 más de sentadilla' }).click(); igual((await filas(p)).filter(x => /^Sentadilla/.test(x)).length, 7, 'repetirla se puede');
    await p.getByPlaceholder('Buscar en todo el catálogo').fill('libre'); igual((await filas(p)).includes('Sentadilla Libre, ya está en Pierna A'), true, 'al buscar también lo dice');
    await ventanaDe(p).getByRole('button', { name: /^Sentadilla Libre/ }).click(); await p.waitForFunction(() => __T.program_exercises.find(e => e.id === 'prw2d2x0').exercise_id === 'e1');
  },

  async 'Cambiar: si no se repite, primero otras variantes de lo mismo'(abrir) {
    const p = await panel(abrir, 'Programa', "__plan.dias[2][1] = ['e44'];"); await abreCambiar(p, 'Sentadilla Libre');
    igual((await filas(p)).slice(0, 6), ['# No se repiten en la semana', 'Sentadilla Smith', 'Sentadilla Hack', 'Sentadilla Pendulo', 'Prensa de Piernas', 'Desplantes en Smith'], 'tres sentadillas y luego lo demás');
  },

  async '+ Ejercicio abre en lo que falta y dice por qué'(abrir) {
    const p = await panel(abrir, 'Programa', vacia(2)); await p.getByRole('button', { name: /^Cuádriceps 0\/6/ }).click();
    await p.getByText('En la semana ya hay sentadilla (Pierna A).').waitFor();
    igual(await p.getByRole('button', { name: /^Prensa de Piernas/ }).getAttribute('aria-pressed'), 'true', 'ya viene elegida');
    igual(await ventanaDe(p).locator('select').nth(1).evaluate(s => [s.selectedOptions[0].textContent, [...s.options].find(o => /^Sentadilla Hack/.test(o.textContent)).textContent]), ['Prensa de Piernas · Cuádriceps · Moderada', 'Sentadilla Hack · Cuádriceps · Moderada · ya está en Pierna A'], 'la lista');
    await p.getByRole('button', { name: /^Extensión de Cuadriceps/ }).click(); await p.getByRole('button', { name: 'Guardar', exact: true }).click();
    await p.waitForFunction(() => __T.program_exercises.some(e => e.program_day_id === 'prw2d2' && e.exercise_id === 'e22' && e.load === 'ligera' && e.reps === '15–20'));
  },

  async '+ Ejercicio: con su multiarticular puesto, primero el aislado; y sin músculo, el que tiene más series por llenar'(abrir) {
    const p = await panel(abrir, 'Programa'); await p.getByRole('button', { name: /^Cuádriceps 3\/6/ }).last().click();
    igual(await p.getByRole('button', { name: /^Extensión de Cuadriceps/ }).getAttribute('aria-pressed'), 'true', 'extensión');
    await irA(p, 'Cancelar'); await p.getByRole('button', { name: '+ Ejercicio', exact: true }).last().click(); await p.getByText('Recomendados de cuádriceps.').waitFor();
  },

  async '+ Ejercicio: cuando ya están todos lo dice, y no estorba en calentamiento'(abrir) {
    const p = await panel(abrir, 'Programa', "__plan.dias[2][1] = []; __plan.series[2] = { 'Deltoide lateral': 3 };"); await p.getByRole('button', { name: /^Deltoide lateral 0\/3/ }).click();
    await p.getByText('En la semana ya hay elevación lateral (Torso). Son todos sus movimientos, así que toca repetir uno.').waitFor();
    igual(await p.getByRole('button', { name: /^Elevaciones Laterales con Mancuernas/ }).getAttribute('aria-pressed'), 'true', 'otra variante, no la misma');
    await irA(p, 'Cancelar'); await p.getByRole('button', { name: 'Enfriamiento', exact: true }).last().click(); await p.getByText('Nuevo ejercicio').waitFor(); igual(await p.getByText('Recomendados de').count(), 0, 'enfriamiento');
  },

  async 'lo excluido para el cliente no se recomienda'(abrir) {
    const fuera = "__T.patients.find(x => x.id === 'p2').excluded_exercise_ids = ['e9', 'e17'];";
    const p = await panel(abrir, 'Programa', fuera + vacia(2)); await p.getByRole('button', { name: /^Cuádriceps 0\/6/ }).click(); await p.getByText('Recomendados de cuádriceps.').waitFor();
    igual(await p.getByRole('button', { name: /^Prensa/ }).count(), 0, 'sin prensa');
  },

  async 'Generar programa cuenta la sentadilla que ya pusiste'(abrir) {
    const p = await panel(abrir, 'Dosificación', "__plan.dias[0][1] = ['e1'];" + vacia(1, 2));
    igual(await propuestos(p, 'Cuádriceps'), ['Pierna B: Prensa de Piernas', 'Pierna B: Desplantes en Smith'], 'nada de sentadilla');
    igual(await propuestosDe(p, 'Isquiotibiales'), ['Pierna A: Peso Muerto Rumano', 'Pierna B: Curl Femoral Sentado'], 'los demás tampoco repiten');
  },

  async 'Generar programa: si repites a mano, lo dice y deja lo demás como estaba'(abrir) {
    const p = await panel(abrir, 'Dosificación', vacia(0, 1, 2)); const antes = await propuestos(p, '');
    const s = p.getByLabel('Ejercicio de Cuádriceps en Pierna B').first(); igual(await s.evaluate(s => [...s.options].filter(o => /^Sentadilla Hack/.test(o.textContent)).map(o => o.textContent)), ['Sentadilla Hack (ya está en Pierna A)'], 'la lista lo marca');
    await s.selectOption({ label: 'Sentadilla Hack (ya está en Pierna A)' }); await p.getByText(/Ya está en Pierna A\. Sin usar en la semana: .*prensa/).waitFor();
    igual((await propuestosDe(p, '')).filter(x => !antes.includes(x)), ['Pierna B: Sentadilla Hack'], 'solo cambia ese');
  },

  async 'en el celular nada se sale de la pantalla'(abrir) {
    const p = await panel(abrir, 'Programa', null, 390); await aviso(p).locator('summary').click();
    const fuera = () => p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('[style*="overflow-x"],[style*="overflow: auto"],svg')).slice(0, 3).map(e => e.tagName + ' ' + (e.textContent || '').slice(0, 40)));
    igual(await fuera(), [], 'aviso'); await abreCambiar(p, 'Sentadilla Smith'); igual(await fuera(), [], 'Cambiar');
    await ventanaDe(p).getByRole('button').first().click(); await p.getByRole('button', { name: /^Cuádriceps 3\/6/ }).last().click(); igual(await fuera(), [], 'Nuevo ejercicio');
  },
};

module.exports = { pruebas, SEMILLA, panel, aviso, filas, ventanaDe, cuadriceps };
if (require.main === module) (async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    fs.readFile(u === '/supabase.js' ? path.join(__dirname, 'base-simulada.js') : path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : u === '/supabase.js' ? d + SEMILLA : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(), url = `http://localhost:${srv.address().port}/`, cola = Object.entries(pruebas).filter(([n]) => !process.argv[2] || n.includes(process.argv[2])), res = [];
  await Promise.all([1, 2, 3, 4].map(async () => { for (let x; (x = cola.shift());) {
    const [nombre, f] = x, ctx = await nav.newContext({ serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(10000); await ctx.clock.install({ time: new Date(HOY) });
    const abrir = async (extra, ancho) => {
      const p = await ctx.newPage(); await p.setViewportSize({ width: ancho || 1366, height: 800 });
      p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept());
      if (extra) await p.addInitScript(x => { sessionStorage.semilla = x; }, extra);
      await p.goto(url); return p;
    };
    try { await f(abrir, ctx); if (errores.length) throw new Error('error en la página: ' + errores[0]); res.push('BIEN  ' + nombre); }
    catch (e) { const p = ctx.pages().pop(); if (p && process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}-${nombre.slice(0, 18).replace(/\W+/g, '_')}.png` }).catch(() => {}); res.push('MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ')); }
    await ctx.close();
  } }));
  await nav.close(); srv.closeAllConnections(); srv.close();
  console.log(res.join('\n'));
  const malas = res.filter(r => r.startsWith('MAL')).length;
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
