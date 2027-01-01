// Qué músculos quiere trabajar el cliente: node pruebas/musculos-expediente.js — base INVENTADA, nunca toca Supabase.
// El cliente marca en su expediente, "Prioridades y volumen" abre con eso puesto y nada se guarda sin el coach.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = process.env.RAIZ || path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

// p2 Diego: hipertrofia, con el programa pr1. p4 Luis: solo entrenamiento. p5 Ana: solo nutrición.
const SEMILLA = `;(() => {
  const T = __T;
  T.programs.forEach(p => { if (p.id === 'pr1') p.goal = 'hipertrofia'; });
  T.program_days.filter(d => d.program_id === 'pr1').forEach(d => { d.session_type = 'hipertrofia'; d.sport_subtype = null; if (/^Sparring/.test(d.name)) d.name = 'Completo'; });
  T.patient_billing.forEach(b => { b.next_due_date = '2999-01-01'; b.manual_freeze = false; });
  try { const x = sessionStorage.semilla; if (x) (0, eval)(x); } catch (e) { console.error(e); }
})();`;
// Un expediente ya lleno, con datos que ningún formulario enseña (x_)
const LLENO = { id: 'cr', patient_id: 'p2', coach_id: 'c', bioquimicos: { glucosa: '90' }, clinicos: { alergias_medicas: 'Penicilina' }, dieteticos: { alimentos_no_le_gustan: 'hígado' }, estilo_vida: { horas_sueno: '7' }, salud_deportiva: { x_salud: 1 }, entrenamiento: { prioridad_muscular: 'Espalda ancha', lesiones_limitaciones: 'Rodilla', x_otro: 'y' }, notas_generales: 'Nota del coach' };
const con = (...filas) => `__T.clinical_records.push(...${JSON.stringify(filas)});`;
const quiere = (musculos_interes, mas = {}) => con({ id: 'cr', patient_id: 'p2', entrenamiento: { musculos_interes, ...mas } });
const PEDIDO = "__T.patients.forEach(x => { x.clinical_record_requested_at = '2026-01-01T00:00:00Z'; x.clinical_record_submitted_at = null; });";
// Las primeras n lecturas del expediente fallan
const SIN_SENAL = n => `{ let n = ${n}; const cliente = supabase.createClient; supabase.createClient = (...a) => { const c = cliente(...a), de = c.from; c.from = t => { const q = de(t), corre = q.run.bind(q); if (t === 'clinical_records') q.run = () => q.op === 'select' && n-- > 0 ? { data: null, error: { message: 'sin señal' } } : corre(); return q; }; return c; }; }`;

const irA = (p, n) => p.getByRole('button', { name: n, exact: true }).click();
const ficha = (p, id = 'p2') => p.evaluate(x => __T.clinical_records.find(r => r.patient_id === x), id);
const MAS = /Qué parte del cuerpo quieres|Qué músculos quiere/, TAMBIEN = /Y qué más te gustaría|Qué más le gustaría/;
const grupo = (p, n) => p.getByRole('group', { name: n });
const zona = (p, g, z) => grupo(p, g).getByRole('button', { name: z, exact: true });
const marcadas = (p, g) => grupo(p, g).locator('button[aria-pressed=true]').allInnerTexts();
const comoCliente = async (abrir, id, extra) => { const p = await abrir('?as=' + id, extra); return p; };
const comoCoach = async (abrir, nombre, extra) => { const p = await abrir('', extra); await irA(p, 'Clientes'); await p.getByText(nombre).first().click(); await p.getByRole('tab', { name: 'Resumen' }).waitFor(); return p; };
const expediente = async p => { await p.getByRole('tab', { name: 'Expediente' }).click(); };
const entreno = async p => { await p.getByRole('tab', { name: /^Entren/ }).click(); await p.getByRole('tab', { name: 'Programa', exact: true }).waitFor(); };
const ventana = p => p.getByRole('group', { name: 'Prioridad que vas a asignar' });
const nuevo = async (p, modalidad = 'Hipertrofia y salud') => { await entreno(p); await irA(p, '+ Nuevo'); await p.locator('button[aria-pressed]').filter({ hasText: modalidad }).first().click(); await p.evaluate(() => { __writes.length = 0; }); await irA(p, 'Crear y armar'); await ventana(p).waitFor(); };
const dosificacion = async p => { await entreno(p); await p.getByRole('tab', { name: 'Dosificación', exact: true }).click(); await p.getByRole('button', { name: 'Prioridades y volumen' }).first().click(); await ventana(p).waitFor(); };
// { músculo: prioridad } como se ve en la ventana
const puestas = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('button[aria-label]')].map(b => b.getAttribute('aria-label').split(', ')).filter(x => x.length === 2 && VOL_GROUPS.includes(x[0]) && /^(Máxima|Primaria|Secundaria|Terciaria|Mantenimiento|sin prioridad)$/.test(x[1]))));
const deshacer = p => p.getByRole('button', { name: 'Deshacer', exact: true }).last().click(); // el de la ventana; la tabla tiene el suyo
const metas = (p, prog) => p.evaluate(g => { const id = g || __T.programs.find(x => x.patient_id === 'p2' && x.status === 'active').id; return __T.volume_targets.filter(x => x.program_id === id).length; }, prog);
const ordenar = o => Object.fromEntries(Object.entries(o).sort());
const conTerciaria = (mapa, p) => p.evaluate(m => Object.fromEntries(VOL_GROUPS.map(g => [g, Object.keys(m).find(k => m[k].includes(g)) || 'Terciaria'])), mapa);

const pruebas = {
  async 'cliente: marca, se guarda y no se pierde nada de lo que ya tenía'(abrir) {
    const p = await comoCliente(abrir, 'p2', PEDIDO + con(LLENO));
    await grupo(p, MAS).waitFor();
    igual([await marcadas(p, MAS), await grupo(p, TAMBIEN).count(), await p.getByLabel('Si quieres, cuéntale más a tu coach').inputValue()], [[], 0, 'Espalda ancha'], 'al abrir');
    for (const z of ['Espalda', 'Glúteos', 'Pecho']) await zona(p, MAS, z).click();
    await p.getByText('Ya elegiste 3. Toca una marcada para quitarla.').waitFor();
    await zona(p, MAS, 'Brazos').click({ force: true }); igual(await marcadas(p, MAS), ['Pecho', 'Espalda', 'Glúteos'], 'una cuarta no entra');
    igual(await grupo(p, TAMBIEN).getByRole('button').allInnerTexts(), ['Hombros', 'Brazos', 'Abdomen', 'Piernas (frente)', 'Piernas (atrás)', 'Piernas (interior)', 'Pantorrillas'], 'la segunda pregunta solo trae lo que falta');
    for (const z of ['Hombros', 'Brazos']) await zona(p, TAMBIEN, z).click();
    await zona(p, MAS, 'Pecho').click(); await zona(p, MAS, 'Hombros').click(); // cambia de opinión: sube hombros y quita pecho
    igual([await marcadas(p, MAS), await marcadas(p, TAMBIEN)], [['Hombros', 'Espalda', 'Glúteos'], ['Brazos']], 'una zona va en un solo lugar');
    await p.getByLabel('Si quieres, cuéntale más a tu coach').fill('Espalda ancha y hombro redondo');
    igual(await p.getByText(/Primaria|Secundaria|Terciaria/).count(), 0, 'el cliente nunca ve prioridades');
    await p.getByRole('button', { name: /^(Enviar|Guardar)/ }).last().click();
    await p.waitForFunction(() => __T.clinical_records[0].updated_at);
    const { updated_at, coach_id, ...fila } = await ficha(p), { coach_id: _, ...antes } = LLENO;
    igual(ordenar(fila), ordenar({ ...antes, entrenamiento: { ...antes.entrenamiento, prioridad_muscular: 'Espalda ancha y hombro redondo', musculos_interes: { mas: ['espalda', 'gluteos', 'hombros'], tambien: ['brazos'] } } }), 'expediente guardado');
  },

  async 'cliente: "todo parejo" quita lo marcado, y marcar algo quita "todo parejo"'(abrir) {
    const p = await comoCliente(abrir, 'p4', PEDIDO); await grupo(p, MAS).waitFor();
    const parejo = p.getByRole('button', { name: 'Todo parejo, sin preferencia' });
    await zona(p, MAS, 'Espalda').click(); await parejo.click();
    igual([await marcadas(p, MAS), await parejo.getAttribute('aria-pressed'), await grupo(p, TAMBIEN).count()], [[], 'true', 0], 'todo parejo');
    await zona(p, MAS, 'Brazos').click(); igual([await marcadas(p, MAS), await parejo.getAttribute('aria-pressed')], [['Brazos'], 'false'], 'marcar lo quita');
    await parejo.click(); await p.getByRole('button', { name: /^(Enviar|Guardar)/ }).last().click();
    await p.waitForFunction(() => __T.clinical_records.length);
    igual((await ficha(p, 'p4')).entrenamiento, { musculos_interes: { parejo: true } }, 'se guarda');
  },

  async 'cliente: cuenta nueva la contesta al registrarse; solo nutrición conserva su pregunta de siempre'(abrir) {
    let p = await abrir('?as=nuevo&signup=coached', "__T.profiles.push({ id: 'nuevo', email: 'ines@ejemplo.com', role: 'patient' });"); await p.getByPlaceholder('Nombre completo').fill('Inés Prueba');
    for (const s of await p.getByRole('radio', { name: 'Femenino', exact: true }).or(p.getByRole('button', { name: 'Femenino', exact: true })).all()) await s.click(); // si la ficha pide el sexo (PR 42)
    await p.getByRole('button', { name: /^Siguiente/ }).click(); await grupo(p, MAS).waitFor();
    await zona(p, MAS, 'Abdomen').click(); await p.getByRole('button', { name: /^Enviar a mi coach/ }).click();
    await p.waitForFunction(() => __T.clinical_records.some(r => r.patient_id === 'nuevo'));
    igual((await ficha(p, 'nuevo')).entrenamiento, { musculos_interes: { mas: ['abdomen'], tambien: [] } }, 'registro');
    p = await comoCliente(abrir, 'p5', PEDIDO); await p.getByText(/desarrollar más/).waitFor();
    igual(await grupo(p, MAS).count(), 0, 'solo nutrición');
  },

  async 'cliente: sin señal no abre un expediente vacío, y lo que el coach anota mientras tanto se queda'(abrir) {
    const p = await comoCliente(abrir, 'p2', PEDIDO + con(LLENO) + SIN_SENAL(1));
    await p.getByText(/No se pudo abrir el expediente/).waitFor(); igual(await p.getByRole('button', { name: /^Enviar/ }).count(), 0, 'no deja enviar');
    await irA(p, 'Reintentar'); await grupo(p, MAS).waitFor(); igual(await p.getByLabel('Si quieres, cuéntale más a tu coach').inputValue(), 'Espalda ancha', 'abre con sus datos');
    await p.evaluate(() => { const r = __T.clinical_records[0]; r.dieteticos = { ...r.dieteticos, alergias_alimentarias: 'Nuez' }; r.entrenamiento = { ...r.entrenamiento, dias_disponibles: 'L, M, V' }; });
    await zona(p, MAS, 'Pecho').click(); await p.getByRole('button', { name: /^(Enviar|Guardar)/ }).last().click(); await p.waitForFunction(() => __T.clinical_records[0].updated_at);
    const r = await ficha(p); igual([r.dieteticos, r.entrenamiento.dias_disponibles, r.entrenamiento.musculos_interes.mas], [{ alimentos_no_le_gustan: 'hígado', alergias_alimentarias: 'Nuez' }, 'L, M, V', ['pecho']], 'nadie borra al otro');
  },

  async 'coach: el programa nuevo abre con las prioridades puestas y nada se guarda hasta aplicar'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez', quiere({ mas: ['espalda', 'gluteos'], tambien: ['hombros', 'brazos'] })); await nuevo(p);
    const espero = await conTerciaria({ Primaria: ['Espalda', 'Glúteo'], Secundaria: ['Deltoide lateral', 'Bíceps', 'Tríceps'] }, p);
    await p.getByText('Prioridades puestas según su expediente').waitFor(); await p.getByText('Primaria: Glúteo y Espalda. Secundaria: Deltoide lateral, Bíceps y Tríceps. Lo demás, en Terciaria.').waitFor();
    igual([ordenar(await puestas(p)), await metas(p), await p.evaluate(() => __writes.filter(w => w[1] === 'clinical_records').length)], [ordenar(espero), 0, 0], 'puestas, sin guardar');
    // Él cambia una y regresa a las del expediente con un toque
    await p.getByRole('button', { name: 'Pecho, Terciaria' }).click(); await p.getByText('Lo que dice su expediente').waitFor(); igual((await puestas(p)).Pecho, 'Primaria', 'su cambio manda');
    await irA(p, 'Poner estas prioridades'); igual(ordenar(await puestas(p)), ordenar(espero), 'otra vez las del expediente');
    await irA(p, 'Empezar de cero'); igual([...new Set(Object.values(await puestas(p)))], ['sin prioridad'], 'de cero');
    await deshacer(p); igual(ordenar(await puestas(p)), ordenar(espero), 'deshacer');
    await irA(p, 'Aplicar al plan'); await ventana(p).waitFor({ state: 'detached' });
    igual(ordenar(await p.evaluate(() => Object.fromEntries(__T.volume_targets.map(t => [t.group_name || t.muscle_group || t.muscle, t.priority])))), ordenar(espero), 'guardadas al aplicar');
  },

  async 'coach: híbrido también, y cerrar la ventana no deja nada'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez', quiere({ mas: ['hombros'], tambien: [] })); await nuevo(p, 'Híbrido');
    igual(ordenar(await puestas(p)), ordenar(await conTerciaria({ Primaria: ['Deltoide lateral'], Secundaria: ['Deltoide posterior'] }, p)), 'hombros');
    await p.getByRole('button', { name: /^(Cerrar|✕)$/ }).last().click(); await ventana(p).waitFor({ state: 'detached' }); igual(await metas(p), 0, 'sin guardar');
    await p.getByText('Ya salen puestas según su expediente: las revisas y las aplicas.', { exact: false }).waitFor();
    await p.getByRole('button', { name: 'Prioridades y volumen' }).first().click(); await ventana(p).waitFor(); igual((await puestas(p))['Deltoide lateral'], 'Primaria', 'al volver siguen puestas');
  },

  async 'coach: si el programa ya tiene prioridades no cambia nada solo'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez', quiere({ mas: ['abdomen'], tambien: [] })); await dosificacion(p); await p.getByText('Lo que dice su expediente').waitFor();
    const antes = await puestas(p); igual(antes.Abdomen !== 'Primaria' && Object.values(antes).some(x => x !== 'sin prioridad'), true, 'se quedan las del programa');
    await irA(p, 'Poner estas prioridades'); igual((await puestas(p)).Abdomen, 'Primaria', 'con un toque'); await deshacer(p); igual(await puestas(p), antes, 'deshacer');
    igual(await metas(p, 'pr1'), 0, 'sin guardar');
  },

  async 'coach: sin respuesta, parejo o sin señal, la ventana funciona como siempre'(abrir) {
    for (const [extra, aviso] of [['', 'Su expediente no dice qué quiere trabajar'], [quiere({ parejo: true }), 'Todo parejo, sin preferencia.'], [con(LLENO) + SIN_SENAL(9), 'No pude leer su expediente'], [quiere(null, { prioridad_muscular: 'No quiero crecer pierna' }), 'Escribió: “No quiero crecer pierna”. Elige tú las prioridades.']]) {
      const p = await comoCoach(abrir, 'Diego Ramírez', extra); await nuevo(p); await p.getByText(aviso).waitFor();
      igual([[...new Set(Object.values(await puestas(p)))], await p.getByRole('button', { name: 'Poner estas prioridades' }).count()], [['sin prioridad'], 0], aviso);
    }
    // Con la señal de vuelta se lee ahí mismo, sin cerrar la ventana
    const p = await comoCoach(abrir, 'Diego Ramírez', quiere({ mas: ['pecho'], tambien: [] }) + SIN_SENAL(1)); await nuevo(p); await irA(p, 'Reintentar'); await irA(p, 'Poner estas prioridades');
    igual((await puestas(p)).Pecho, 'Primaria', 'al reintentar');
    // En un programa que ya tiene prioridades, un expediente sin respuesta no estorba
    const q = await comoCoach(abrir, 'Diego Ramírez'); await dosificacion(q); igual(await q.getByText(/Su expediente no dice/).count(), 0, 'sin aviso de más');
  },

  async 'coach: entiende lo que ya habían escrito, y con un "no" o una molestia no interpreta'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez', quiere(null, { prioridad_muscular: 'Glúteo y pierna' })); await nuevo(p);
    await p.getByText('Escribió: “Glúteo y pierna”. Lo entendí así. Primaria: Cuádriceps, Isquiotibiales y Glúteo. Lo demás, en Terciaria.').waitFor();
    igual(ordenar(await puestas(p)), ordenar(await conTerciaria({ Primaria: ['Glúteo', 'Cuádriceps', 'Isquiotibiales'] }, p)), 'del texto');
    const lee = t => p.evaluate(x => { const r = interesDeTexto(x); return r && [r.mas, r.tambien]; }, t);
    igual(await lee('GLÚTEOS, espalda'), [['gluteos', 'espalda'], []], 'en el orden en que lo escribió');
    igual(await lee('bíceps femoral'), [['pierna_atras'], []], 'bíceps femoral no es brazo');
    igual(await p.evaluate(() => prioridadesTexto(prioridadesDeInteres(interesDeTexto('pierna')))), 'Primaria: Cuádriceps e Isquiotibiales. Lo demás, en Terciaria.', 'se lee bien');
    igual(await lee('Tren superior y abdomen'), [['hombros', 'pecho', 'espalda'], ['abdomen']], 'tren superior');
    for (const t of ['', null, 'Lo que tú digas', 'Glúteo, pero no quiero espalda', 'Hombro, me duele al subirlo', 'todo menos pecho', 'sin preferencia']) igual(await lee(t), null, 'no interpreta: ' + t);
  },

  async 'ninguna combinación pasa los límites del coach ni usa Máxima'(abrir) {
    const p = await abrir('');
    igual(await p.evaluate(() => {
      const z = Object.keys(ZONAS_CUERPO), malas = []; let n = 0;
      const combos = (l, k) => k ? l.flatMap((x, i) => combos(l.slice(i + 1), k - 1).map(r => [x, ...r])) : [[]];
      for (let a = 1; a <= TOPE_ZONAS.mas; a++) for (const mas of combos(z, a)) for (let b = 0; b <= TOPE_ZONAS.tambien; b++) for (const tambien of combos(z.filter(x => !mas.includes(x)), b)) {
        const v = Object.values(prioridadesDeInteres({ mas, tambien })), c = k => v.filter(x => x === k).length; n++;
        if (v.length !== VOL_GROUPS.length || c('Primaria') < 1 || c('Primaria') > LIMITES_PRIORIDAD.general.Primaria[1] || c('Secundaria') > LIMITES_PRIORIDAD.general.Secundaria[1] || c('Primaria') + c('Secundaria') + c('Terciaria') !== v.length) malas.push([mas, tambien]);
      }
      return [n > 10000, malas.length, VOL_GROUPS.filter(g => !Object.values(ZONA_MUSCULOS).some(m => g in m)), z.filter(x => !ZONA_MUSCULOS[x] || !ZONA_PALABRAS[x])];
    }), [true, 0, [], []], 'combinaciones, límites y músculos sin zona');
  },

  async 'coach: lo marca por el cliente, se guarda y respeta lo que el cliente llenó mientras tanto'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez', con(LLENO)); await expediente(p); await grupo(p, MAS).waitFor();
    await p.getByText('Por lo que escribió, al programar salen puestas:').waitFor();
    await zona(p, MAS, 'Glúteos').click(); await zona(p, TAMBIEN, 'Abdomen').click();
    await p.getByText('Primaria: Glúteo. Secundaria: Abdomen. Lo demás, en Terciaria.').waitFor();
    await p.evaluate(() => { const r = __T.clinical_records[0]; r.clinicos = { ...r.clinicos, medicamentos_actuales: 'Ninguno' }; });
    await irA(p, 'Guardar expediente'); await p.getByText('✓ Guardado').waitFor();
    const { updated_at, coach_id, ...fila } = await ficha(p), { coach_id: _, ...antes } = LLENO;
    igual(ordenar(fila), ordenar({ ...antes, clinicos: { alergias_medicas: 'Penicilina', medicamentos_actuales: 'Ninguno' }, entrenamiento: { ...antes.entrenamiento, musculos_interes: { mas: ['gluteos'], tambien: ['abdomen'] } } }), 'guardado');
    igual(await p.getByLabel(/Medicamentos/).first().inputValue(), 'Ninguno', 'lo que llenó el cliente aparece al guardar');
  },

  async 'coach: sin señal no abre un expediente vacío que borre al guardar'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez', con(LLENO) + 'window.__falla = 1;' + SIN_SENAL(1)); await expediente(p);
    await p.getByText(/No se pudo abrir el expediente/).waitFor(); igual(await p.getByRole('button', { name: 'Guardar expediente' }).count(), 0, 'no deja guardar');
    await irA(p, 'Reintentar'); await p.getByText('Espalda ancha').waitFor();
    const { coach_id, ...fila } = await ficha(p), { coach_id: _, ...antes } = LLENO; igual(fila, antes, 'intacto');
  },

  async 'coach: el PDF trae lo que marcó y lo que escribió sale como texto'(abrir) {
    const malo = '<img src=x onerror="window.opener.__entro=1">';
    const p = await comoCoach(abrir, 'Diego Ramírez', quiere({ mas: ['espalda'], tambien: [] }, { prioridad_muscular: malo })); await expediente(p); await grupo(p, MAS).waitFor();
    const [pdf] = await Promise.all([p.context().waitForEvent('page'), irA(p, 'PDF')]); await pdf.getByText('Lo que más quiere: Espalda. ' + malo).waitFor(); await pdf.waitForTimeout(200);
    igual([await pdf.locator('img').count(), await p.evaluate(() => window.__entro)], [0, undefined], 'no se ejecuta');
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
  const res = await Promise.all(Object.entries(pruebas).filter(([n]) => !solo || new RegExp(solo).test(n)).map(async ([nombre, f]) => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(15000);
    const abrir = async (q, extra) => {
      const p = await ctx.newPage();
      p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept());
      if (extra) await p.addInitScript(x => { sessionStorage.semilla = x; }, extra);
      await p.goto(url + q); return p;
    };
    try {
      await f(abrir);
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
