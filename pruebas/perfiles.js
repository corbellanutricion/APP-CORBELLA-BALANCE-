// Perfil del cliente: node pruebas/perfiles.js — base INVENTADA, nunca toca Supabase.
// El perfil solo muestra u oculta: la base de todos sigue ahí, lo que ya tiene datos siempre se ve y nada guardado cambia.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

// p2 Diego: hipertrofia. p1 Mariana: híbrido. p6 Jorge: alto rendimiento, con velocidad. p5 Ana: solo nutrición. p4 Luis: solo entrenamiento.
const SEMILLA = `;(() => {
  const T = __T, dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const meta = { pr0: 'hibrido', pr1: 'hipertrofia', pr5: 'rendimiento' };
  T.programs.forEach(p => { if (meta[p.id]) p.goal = meta[p.id]; });
  T.program_days.filter(d => d.program_id === 'pr1').forEach(d => { d.session_type = 'hipertrofia'; d.sport_subtype = null; });
  T.exercises.forEach(e => { if (e.id === 'e0') e.velocity_category = 'inferior'; if (e.id === 'e3') e.velocity_category = 'empuje'; });
  T.velocity_zones = [{ id: 'potencia', name: 'Potencia', sort: 1, reps_min: 3, reps_max: 5, load_pct_min: 40, load_pct_max: 60, total_volume: {} }];
  T.fitness_tests = [{ id: 'cmj', name: 'Salto', category: 'potencia', unit: 'cm' }];
  T.program_exercises.filter(e => e.program_day_id.startsWith('pr5') && e.exercise_id === 'e0').forEach(e => { e.velocity_zone = 'potencia'; e.zone_level = 'general'; });
  T.program_exercises.filter(e => e.exercise_id === 'e0').forEach(e => { e.pillar = 'fuerza'; });
  T.workout_logs.filter(l => l.patient_id === 'p6').forEach(l => T.set_logs.filter(s => s.workout_log_id === l.id && s.exercise_id === 'e0').forEach(s => { s.velocity_ms = 0.82; }));
  T.patient_billing.forEach(b => { b.next_due_date = dia(25); b.manual_freeze = false; });
  T.patients.forEach(p => T.readiness_checks.push({ id: 'rc' + p.id, patient_id: p.id, date: dia(0), sleep: 4, energy: 4, soreness: 4, nutrition: 4, mood: 4, total: 20, level: 'normal' }));
  try { const x = sessionStorage.semilla; if (x) (0, eval)(x); } catch (e) { console.error(e); }
})();`;

const PROGRESO = '[data-screen-label="Cliente · Progreso"] button[aria-pressed]';
const irA = (p, n) => p.getByRole('button', { name: n, exact: true }).click();
const comoPaciente = async (abrir, id, nombre, extra) => { const p = await abrir('?as=' + id, extra); await p.getByText('Hola, ' + nombre).waitFor(); return p; };
const comoCoach = async (abrir, nombre, extra) => {
  const p = await abrir('', extra);
  await irA(p, 'Clientes'); await p.getByText(nombre).first().click();
  await p.getByRole('tab', { name: 'Resumen' }).waitFor();
  return p;
};
const entreno = async p => { await p.getByRole('tab', { name: 'Entreno' }).click(); await p.getByRole('tab', { name: 'Programa' }).waitFor(); };
const sub = async (p, n) => { await p.getByRole('tab', { name: n, exact: true }).last().click(); };
const modalidad = (p, n) => p.locator('button[aria-pressed=true]').filter({ hasText: n }); // la elegida al crear un programa
const guarda = (p, n) => p.getByRole('switch', { name: n });
// Lápiz de la primera sentadilla
const editar = async p => {
  await p.waitForFunction(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data === 'Sentadilla') return true; });
  await p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data === 'Sentadilla') break; let e = n.parentElement; while (e.querySelectorAll('button').length < 4) e = e.parentElement; const b = e.querySelectorAll('button'); b[b.length - 3].click(); });
  await p.getByText('Editar ejercicio').waitFor();
};
const foto = p => p.evaluate(() => JSON.stringify(__T));

const pruebas = {
  async 'paciente: cada perfil ve lo suyo y la base es de todos'(abrir) {
    const base = ['Peso', 'Fuerza', 'Sesiones', 'Medidas', 'Fotos'];
    for (const [id, nombre, prog, ms] of [['p2', 'Diego', [...base, 'Calendario'], false], ['p1', 'Mariana', [...base, 'Pruebas', 'Calendario'], false], ['p6', 'Jorge', [...base, 'Pruebas', 'Calendario'], true]]) {
      const p = await comoPaciente(abrir, id, nombre);
      await irA(p, 'Progreso'); await p.waitForTimeout(150);
      igual(await p.locator(PROGRESO).allInnerTexts(), prog, nombre + ', Progreso');
      await irA(p, 'Entreno');
      const b = p.getByRole('button', { name: /Registrar sesión|Editar registro/ }).first();
      await b.or(p.getByText('Registrada').first()).first().waitFor();
      if (!(await b.count())) await p.getByText('Registrada').first().click();
      const lista = await p.locator('body').innerText();
      igual(/\bFuerza\b(?! base)/.test(lista.replace('Bloque de fuerza', '')), id === 'p6', nombre + ', etiqueta "Fuerza" solo en rendimiento');
      await b.click(); await p.getByText('Hecha', { exact: true }).first().waitFor(); // encabezado de las series: ya está en la sesión
      const t = await p.locator('body').innerText();
      igual([/kg|lb/i.test(t), /reps/i.test(t), /RIR/.test(t), await p.getByRole('radio', { name: /^RPE \d/ }).count() > 0, /min/i.test(t), /m\/s/i.test(t)], [true, true, true, true, true, ms], nombre + ', sesión');
    }
    const ana = await comoPaciente(abrir, 'p5', 'Ana');
    await irA(ana, 'Progreso'); await ana.waitForTimeout(150);
    igual(await ana.locator(PROGRESO).allInnerTexts(), ['Peso', 'Medidas', 'Fotos', 'Calendario'], 'solo nutrición');
  },

  async 'paciente: lo que ya tiene datos se ve siempre, y sin señal en duda se muestra'(abrir) {
    let p = await comoPaciente(abrir, 'p2', 'Diego', "T_ = __T; T_.fitness_test_results.push({ id: 'r', patient_id: 'p2', test_id: 'cmj', test_date: '2026-01-05', value: 40 });");
    await irA(p, 'Progreso'); await irA(p, 'Pruebas'); await p.getByText('40 cm').waitFor();
    p = await comoPaciente(abrir, 'p5', 'Ana', "__T.workout_logs.push({ id: 'viejo', patient_id: 'p5', date: '2026-01-05', week_number: 1, session_rpe: 7 });");
    await irA(p, 'Progreso'); await irA(p, 'Sesiones'); await p.getByText(/RPE 7/).waitFor();
    p = await comoPaciente(abrir, 'p2', 'Diego');
    await p.evaluate(() => { const f = CB_SUPA.from.bind(CB_SUPA); CB_SUPA.from = t => t === 'fitness_test_results' ? { select: () => ({ eq: () => ({ limit: async () => ({ data: null, error: { message: 'sin señal' } }), order: async () => ({ data: null, error: { message: 'sin señal' } }) }) }) } : f(t); });
    await irA(p, 'Progreso'); await p.getByRole('button', { name: 'Pruebas', exact: true }).waitFor();
  },

  async 'check-in: no pregunta por un servicio que no tiene, lo demás igual'(abrir) {
    const saca = async (id, nombre) => {
      const p = await comoPaciente(abrir, id, nombre);
      await p.getByText('Check-in semanal').click(); await p.getByText('Fatiga/cansancio').waitFor(); await p.waitForTimeout(150);
      const t = await p.locator('body').innerText();
      return [/Apego al plan nutricional/.test(t), /Apego al entrenamiento/.test(t), /Fatiga\/cansancio/.test(t), /Hambre\/antojos/.test(t), /Digestión/.test(t), /Motivación/.test(t), /sesiones esta semana/.test(t)];
    };
    igual(await saca('p2', 'Diego'), [true, true, true, true, true, true, true], 'ambos servicios');
    igual(await saca('p5', 'Ana'), [true, false, true, true, true, true, false], 'solo nutrición');
    igual(await saca('p4', 'Luis'), [false, true, true, true, true, true, true], 'solo entrenamiento');
  },

  async 'coach: hipertrofia sin nada de preparación física; se enciende en Perfil para una persona y se queda'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez');
    const antes = await foto(p); await p.evaluate(() => { __writes.length = 0; });
    await p.getByRole('tab', { name: 'Progreso' }).click(); await p.getByRole('button', { name: 'Registrar pruebas físicas' }).waitFor();
    await entreno(p);
    igual(await p.getByRole('tab', { name: 'Atleta' }).count(), 0, 'pestaña Atleta');
    await editar(p);
    const nada = async (donde, ...textos) => { for (const t of textos) igual(await p.getByText(t).count(), 0, donde + ', sobra ' + t); };
    await nada('Editar ejercicio', /Zona de velocidad|velocidad de barra/, /Atletas de combate/, /^Pilar$/, /Calculadora de periodización/);
    for (const t of ['Series', 'Reps objetivo', 'RIR objetivo', 'RPE objetivo (opcional)', 'Carga']) igual(await p.getByText(t, { exact: true }).count() > 0, true, 'la base sigue: ' + t);
    await irA(p, 'Más opciones: tipo de ejercicio y % de 1RM'); await p.getByText(/^Pilar$/).waitFor(); await p.getByText(/Calculadora de periodización/).waitFor();
    await irA(p, 'Cancelar');
    await sub(p, 'Calendario'); await p.getByText(/Asigna cada sesión a un día/).waitFor(); await nada('Calendario', 'Calendario deportivo', /Agregar competencia/);
    await sub(p, 'Dosificación'); await p.getByText('Periodización del mesociclo').waitFor(); await nada('Dosificación', /Periodización macro/, /fases de competencia/);
    const SECCIONES = ['Velocidad de barra', 'Competencias y fases', 'Pruebas físicas', 'Perfil del atleta'];
    await p.getByRole('button', { name: /^Perfil:/ }).click();
    igual(await Promise.all(SECCIONES.map(n => guarda(p, n).getAttribute('aria-checked'))), ['false', 'false', 'false', 'false'], 'interruptores apagados');
    for (const n of ['Velocidad de barra', 'Competencias y fases', 'Perfil del atleta']) await guarda(p, n).click();
    await irA(p, 'Guardar'); await p.getByText(/Periodización macro/).waitFor();
    await sub(p, 'Calendario'); await p.getByText('Calendario deportivo').waitFor();
    await sub(p, 'Programa'); await editar(p); await p.getByText('Zona de velocidad (VBT)').waitFor(); await irA(p, 'Cancelar');
    await sub(p, 'Atleta'); await p.getByText(/Cualidades físicas/).waitFor();
    await p.getByRole('button', { name: /^Perfil:/ }).click();
    igual(await Promise.all(SECCIONES.map(n => guarda(p, n).getAttribute('aria-checked'))), ['true', 'true', 'false', 'true'], 'interruptores encendidos');
    await guarda(p, 'Velocidad de barra').click(); await irA(p, 'Guardar');
    igual([await foto(p) === antes, await p.evaluate(() => __writes.length)], [true, 0], 'encender secciones no escribe nada en la base');
    // Al volver a abrir la app sigue encendido solo para él
    await p.reload(); await irA(p, 'Clientes'); await p.getByText('Diego Ramírez').first().click(); await entreno(p);
    await p.getByRole('tab', { name: 'Atleta' }).waitFor(); await editar(p);
    igual(await p.getByText('Zona de velocidad (VBT)').count(), 0, 'apagar también se respeta');
    await irA(p, 'Cancelar'); await p.goto(p.url().split('#')[0]); await irA(p, 'Clientes'); await p.getByText('Luis Herrera').first().click(); await entreno(p);
    igual(await p.getByRole('tab', { name: 'Atleta' }).count(), 0, 'no se enciende para otra persona');
  },

  async 'coach: híbrido trae velocidad, pruebas y competencias, sin la pestaña Atleta'(abrir) {
    const p = await comoCoach(abrir, 'Mariana López');
    await p.getByRole('tab', { name: 'Progreso' }).click(); await p.getByText('Batería de pruebas físicas').waitFor();
    await entreno(p);
    igual(await p.getByRole('tab', { name: 'Atleta' }).count(), 0, 'pestaña Atleta');
    await editar(p); await p.getByText('Zona de velocidad (VBT)').waitFor();
    await p.getByText(/^Pilar$/).waitFor(); await p.getByText(/Calculadora de periodización/).waitFor();
    igual(await p.getByRole('button', { name: /Más opciones/ }).count(), 0, 'todo a la vista en híbrido');
    await irA(p, 'Cancelar');
    await sub(p, 'Calendario'); await p.getByText('Calendario deportivo').waitFor();
    await sub(p, 'Dosificación'); await p.getByText(/Periodización macro/).waitFor();
    await p.getByRole('button', { name: /^Perfil:/ }).click();
    igual(await Promise.all(['Velocidad de barra', 'Competencias y fases', 'Pruebas físicas', 'Perfil del atleta'].map(n => guarda(p, n).getAttribute('aria-checked'))), ['true', 'true', 'true', 'false'], 'interruptores');
  },

  async 'coach: lo que ya tiene datos se ve aunque el perfil no lo incluya'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez', "const T = __T; T.fitness_test_results.push({ id: 'r', patient_id: 'p2', test_id: 'cmj', test_date: '2026-01-05', value: 40 }); T.sport_events.push({ id: 's', patient_id: 'p2', name: 'Carrera', event_date: '2027-03-01', event_type: 'competencia', notes: '' }); T.athlete_profiles.push({ patient_id: 'p2', fuerza: 4 }); T.program_exercises.filter(e => e.program_day_id.startsWith('pr1') && e.exercise_id === 'e0').forEach(e => { e.velocity_zone = 'potencia'; });");
    await p.getByRole('tab', { name: 'Progreso' }).click(); await p.getByText('Batería de pruebas físicas').waitFor(); await p.getByText(/40 cm/).waitFor();
    await entreno(p); await p.getByRole('tab', { name: 'Atleta' }).waitFor();
    await editar(p); await p.getByText('Zona de velocidad (VBT)').waitFor(); await irA(p, 'Cancelar');
    await sub(p, 'Calendario'); await p.getByText('Carrera').waitFor();
    await p.getByRole('button', { name: /^Perfil:/ }).click();
    igual(await Promise.all(['Velocidad de barra', 'Competencias y fases', 'Pruebas físicas', 'Perfil del atleta'].map(n => guarda(p, n).isDisabled())), [true, true, true, true], 'con datos no se puede esconder');
  },

  async 'coach: en hipertrofia se ven las fases ya asignadas y el tipo de un ejercicio que no es de pesas'(abrir) {
    const p = await comoCoach(abrir, 'Luis Herrera', "const T = __T, pr = T.programs.find(x => x.patient_id === 'p4'); pr.goal = 'hipertrofia'; T.program_weeks.find(w => w.program_id === pr.id && w.week_number === 1).macro_fase = 'capacidad'; T.program_exercises.filter(e => e.program_day_id.startsWith(pr.id) && e.exercise_id === 'e0').forEach(e => { e.pillar = 'sistemas_energeticos'; });");
    await entreno(p); await sub(p, 'Dosificación'); await p.getByText(/Periodización macro/).waitFor();
    await sub(p, 'Programa'); await editar(p); await p.getByText(/^Pilar$/).waitFor(); await p.getByText('Sistema energético', { exact: true }).waitFor();
  },

  async 'coach: cambiar de perfil solo cambia la modalidad, y regresar deja todo igual'(abrir) {
    const p = await comoCoach(abrir, 'Jorge Medina', "__T.program_days.filter(d => d.program_id === 'pr5' && d.day_index === 2).forEach(d => { d.session_type = 'deporte'; d.sport_subtype = 'sparring'; });");
    const antes = await foto(p); await entreno(p);
    const cambia = async a => { await p.getByRole('button', { name: /^Perfil:/ }).click(); await p.getByRole('radio', { name: new RegExp('^' + a) }).click(); await irA(p, 'Guardar'); await p.getByRole('button', { name: new RegExp('^Perfil: ' + a) }).waitFor(); };
    await cambia('Hipertrofia y salud');
    igual(await p.evaluate(a => { const b = JSON.parse(a); b.programs.find(x => x.id === 'pr5').goal = 'hipertrofia'; return JSON.stringify(b) === JSON.stringify(__T); }, antes), true, 'solo cambió la modalidad');
    await sub(p, 'Calendario'); await p.getByRole('button', { name: 'Deporte', exact: true }).first().waitFor();
    await sub(p, 'Programa'); await editar(p); await p.getByText('Zona de velocidad (VBT)').waitFor(); await irA(p, 'Cancelar');
    await cambia('Alto rendimiento');
    igual(await foto(p) === antes, true, 'al regresar queda idéntico');
    await editar(p); await p.getByText(/Atletas de combate/).waitFor(); await irA(p, 'Cancelar');
    // Si no se pudo guardar, avisa y no aparenta el cambio
    await p.evaluate(() => { CBS.setProgramMeta = async () => ({ error: 'sin señal' }); });
    await p.getByRole('button', { name: /^Perfil:/ }).click(); await p.getByRole('radio', { name: /^Híbrido/ }).click(); await irA(p, 'Guardar');
    await p.getByText('No se guardó: sin señal').waitFor();
    igual(await foto(p) === antes, true, 'sin guardar no cambia nada');
  },

  async 'coach: el programa nuevo respeta la modalidad y la velocidad no se pasa a otra persona'(abrir, avisos) {
    let p = await comoCoach(abrir, 'Jorge Medina'); await entreno(p); await irA(p, '+ Nuevo');
    await modalidad(p, 'Alto rendimiento').waitFor();
    p = await comoCoach(abrir, 'Diego Ramírez'); await entreno(p); await irA(p, '+ Nuevo');
    await modalidad(p, 'Hipertrofia y salud').waitFor();
    const zonas = q => q.evaluate(() => { const act = __T.programs.find(x => x.patient_id === 'p2' && x.status === 'active').id, de = id => __T.program_exercises.filter(e => { const d = __T.program_days.find(y => y.id === e.program_day_id); const w = d && __T.program_weeks.find(y => y.id === d.program_week_id); return w && w.program_id === id; }); const n = de(act), j = de('pr5'); return [act !== 'pr1', n.length > 0, n.some(e => e.velocity_zone), n.filter(e => e.exercise_id === 'e0').every(e => String(e.rir) === '2' && e.sets === 3), j.some(e => e.velocity_zone)]; });
    const opcion = await p.locator('select[aria-label="Plantilla de otro cliente"] option').filter({ hasText: 'Jorge Medina' }).getAttribute('value');
    await p.getByLabel('Plantilla de otro cliente').selectOption(opcion);
    await modalidad(p, 'Alto rendimiento').waitFor();
    await p.getByText(/La modalidad quedó en Alto rendimiento/).waitFor();
    await p.locator('button[aria-pressed]').filter({ hasText: 'Hipertrofia y salud' }).click(); igual(await p.getByText(/La modalidad quedó en/).count(), 0, 'el aviso se quita al corregir'); await irA(p, 'Crear programa');
    await p.getByText('Nuevo programa de entrenamiento').waitFor({ state: 'detached' });
    igual(await zonas(p), [true, true, false, true, true], 'copia a hipertrofia: ejercicios sí, velocidad no, y el original intacto');
    igual(avisos.some(a => /No copié la velocidad de barra de \d+ ejercicio/.test(a)), true, 'lo avisa');
  },

  async 'los m/s que registra el atleta se ven en Historial y en sus Sesiones'(abrir) {
    let p = await comoCoach(abrir, 'Jorge Medina'); await entreno(p); await sub(p, 'Historial');
    await p.getByText('Pierna', { exact: true }).last().click(); await p.getByText(/0\.82 m\/s/).first().waitFor();
    p = await comoPaciente(abrir, 'p6', 'Jorge'); await irA(p, 'Progreso'); await irA(p, 'Sesiones');
    await p.getByText(/, semana \d+/).first().waitFor();
    for (const t of await p.getByText(/, semana \d+/).all()) { await t.click(); if (await p.getByText(/0\.82 m\/s/).count()) return; }
    throw new Error('no aparecen en Sesiones');
  },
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
  const res = await Promise.all(Object.entries(pruebas).filter(([n]) => !solo || n.includes(solo)).map(async ([nombre, f]) => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), errores = [], avisos = [];
    ctx.setDefaultTimeout(15000);
    const abrir = async (q, extra) => {
      const p = await ctx.newPage();
      p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => { avisos.push(d.message()); d.accept(); });
      if (extra) await p.addInitScript(x => { sessionStorage.semilla = x; }, extra);
      await p.goto(url + q); return p;
    };
    try {
      await f(abrir, avisos);
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      return 'BIEN  ' + nombre;
    } catch (e) {
      const p = ctx.pages().pop(); if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-mal.png' }).catch(() => {});
      return 'MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ');
    } finally { await ctx.close(); }
  }));
  await nav.close(); srv.closeAllConnections(); srv.close();
  console.log(res.join('\n'));
  const malas = res.filter(r => r.startsWith('MAL')).length;
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
