// Carga y preparación: node pruebas/monitoreo.js — base INVENTADA, nunca toca Supabase.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

const pruebas = {
  async 'la regla de carga: huecos, semana a medias y programa anterior'(abrir) {
    const p = await abrir('?as=p6');
    const r = await p.evaluate(() => {
      const dia = n => CB.addDays(CB.TODAY, n);
      // Programa de 3 sesiones por semana que empezó hace `dias`; cada sesión 7 × 60 = 420.
      const prog = dias => ({ startDate: dia(-dias), daysPerWeek: 3 });
      const ses = (dias, w, d, x) => ({ week_number: w, program_day_id: 'w' + w + 'd' + d, date: dia(-dias + (w - 1) * 7 + d * 2), session_rpe: 7, duration_min: 60, sets: [{ weight_kg: 50, reps: 10 }], ...x });
      const semanas = (dias, n, x) => [].concat(...Array.from({ length: n }, (_, i) => [0, 1, 2].map(d => ses(dias, i + 1, d, x && x(i + 1, d)))));
      const res = (pr, logs, prev) => { const c = cbCargaSemanas(pr, logs, prev), f = a => a && [a.w, a.valor, a.motivo || (a.alMenos ? 'al menos' : '')]; return [f(c.srpeActual), f(c.tonelajeActual)]; };
      const igual4 = semanas(28, 4);
      const previas = [1, 2, 3, 4].flatMap(w => [0, 1, 2].map(d => ({ date: dia(-7 - 28 + (w - 1) * 7 + d * 2), session_rpe: 7, duration_min: 60, set_logs: [{ weight_kg: 50, reps: 10 }] })));
      return {
        constante: res(prog(28), igual4),
        olvido: res(prog(28), semanas(28, 4, w => w === 2 || w === 3 ? { session_rpe: null } : {})),
        aMedias: res(prog(29), igual4.concat(ses(29, 5, 0))),
        pico: res(prog(29), igual4.concat(ses(29, 5, 0, { session_rpe: 10, duration_min: 300 }))),
        abiertaHoy: res(prog(28), igual4.concat(ses(28, 5, 0, { session_rpe: null, date: CB.TODAY }))),
        nuevoSolo: res(prog(7), semanas(7, 1)),
        nuevoConAnterior: res(prog(7), semanas(7, 1), previas),
        atrasado: res(prog(35), semanas(28, 3).concat({ ...ses(28, 4, 0), date: dia(-1) })),
        pocas: res(prog(14), semanas(14, 2)),
      };
    });
    igual(r.constante, [[4, 1, ''], [4, 1, '']], 'entrenar igual');
    igual(r.olvido, [[4, null, 'faltan'], [4, 1, '']], 'dos semanas sin RPE (antes daba 2.00)');
    igual(r.aMedias, [[4, 1, ''], [4, 1, '']], 'semana a medias');
    igual(r.pico[0].slice(0, 1).concat(r.pico[0][2]), [5, 'al menos'], 'un pico se avisa aunque la semana no termine');
    igual(r.abiertaHoy, [[4, 1, ''], [4, 1, '']], 'sesión de hoy sin terminar');
    igual(r.nuevoSolo, [null, null], 'programa nuevo sin historial');
    igual(r.nuevoConAnterior, [[1, 1, ''], [1, 1, '']], 'programa nuevo con historial');
    igual(r.atrasado, [null, null], 'semana atrasada sin terminar');
    igual(r.pocas, [null, null], 'menos de 4 semanas');
  },

  async 'la preparación contestada sin señal no se pierde ni se duplica'(abrir, ctx) {
    const p = await abrir('?as=p6');
    await p.getByText('Hola, Jorge').waitFor();
    await p.evaluate(() => { __T.readiness_checks = (__T.readiness_checks || []).filter(r => r.date !== CB.TODAY); });
    await p.getByRole('button', { name: 'Entreno', exact: true }).click();
    await p.getByRole('button', { name: 'Registrar sesión' }).waitFor();
    await ctx.setOffline(true);
    await p.getByRole('button', { name: 'Registrar sesión' }).click();
    const tres = p.locator('button').filter({ hasText: /^3$/ });
    await tres.nth(4).waitFor();
    for (let i = 0; i < 5; i++) await tres.nth(i).click();
    await p.getByRole('button', { name: 'Ver mi recomendación' }).click();
    await p.getByText('Guardado en tu teléfono').waitFor();
    igual(await p.evaluate(() => [CBS.pendingReadinessCount(), __T.readiness_checks.filter(r => r.date === CB.TODAY).length]), [1, 0], 'queda en el teléfono');
    igual(await p.evaluate(async () => (await CBS.getTodayReadiness('p6')).total), 15, 'no se vuelve a preguntar');
    // Lo contestado ayer se manda con la fecha de ayer.
    await p.evaluate(() => { const q = JSON.parse(localStorage.cb_pending_readiness); q.push({ ...q[0], id: 'ayer', date: '2020-01-02' }); localStorage.cb_pending_readiness = JSON.stringify(q); });
    await ctx.setOffline(false);
    await p.waitForFunction(() => CBS.pendingReadinessCount() === 0);
    const guardada = await p.evaluate(() => __T.readiness_checks.filter(r => r.date === CB.TODAY || r.date === '2020-01-02').map(r => [r.patient_id, r.date === CB.TODAY, r.total, r.level, r.sleep, r.mood]));
    igual(guardada, [['p6', true, 15, 'normal', 3, 3], ['p6', false, 15, 'normal', 3, 3]], 'llegó a la base');
    // Si ya estaba en la base, no se duplica ni se pisa.
    await p.evaluate(async () => { localStorage.cb_pending_readiness = JSON.stringify([{ id: 'x', patientId: 'p6', coachId: 'c', date: CB.TODAY, total: 5, level: 'muy_bajo', answers: { sleep: 1 } }]); await CBS.syncPendingReadiness(); });
    igual(await p.evaluate(() => [CBS.pendingReadinessCount(), __T.readiness_checks.filter(r => r.date === CB.TODAY).map(r => r.total)]), [0, [15]], 'sin duplicar');
  },

  async 'Analítica: cardio, huecos y sin hablar de lesiones; solo lee'(abrir) {
    const p = await abrir('');
    await p.getByText('Mariana López').first().waitFor();
    await p.evaluate(() => {
      const l = __T.workout_logs.filter(x => x.patient_id === 'p6');
      l.filter(x => x.week_number === 4).forEach(x => { x.session_rpe = null; });
      l.filter(x => x.week_number >= 3).forEach(x => { x.cardio_min = 20; x.cardio_rpe = 5; });
      window.__antes = JSON.stringify([__T.workout_logs, __T.set_logs, __T.readiness_checks, __T.programs]); __writes.length = 0;
    });
    await p.getByRole('button', { name: 'Clientes', exact: true }).first().click();
    await p.getByText('Jorge Medina').first().click();
    await p.getByRole('tab', { name: 'Entrenamiento' }).or(p.getByRole('tab', { name: 'Entreno' })).first().click();
    await p.getByText('Analítica', { exact: true }).first().click();
    await p.getByText('Cardio por semana').waitFor();
    const t = await p.locator('body').innerText();
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO, fullPage: true });
    igual(/Faltan datos/.test(t) && /semana 4: \d/.test(t), true, 'avisa del hueco');
    igual(/menor riesgo de lesi|mayor riesgo de lesi|Riesgo alto|Zona óptima/i.test(t), false, 'textos de riesgo');
    igual(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no se desborda');
    igual(await p.evaluate(() => [JSON.stringify([__T.workout_logs, __T.set_logs, __T.readiness_checks, __T.programs]) === __antes, __writes.length]), [true, 0], 'ver Analítica no cambia nada guardado');
  },
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    fs.readFile(u === '/supabase.js' ? path.join(__dirname, 'base-simulada.js') : path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(); let malas = 0;
  for (const [nombre, f] of Object.entries(pruebas)) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(10000);
    try {
      await f(async q => { const p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => { errores.push('aviso: ' + d.message()); d.accept(); }); await p.goto('http://localhost:' + srv.address().port + '/' + q); await p.waitForFunction(() => window.CBS && window.CB && window.cbCargaSemanas); return p; }, ctx);
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      console.log('BIEN  ' + nombre);
    } catch (e) { malas++; console.log('MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ')); const p = ctx.pages()[0]; if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO }).catch(() => {}); }
    await ctx.close();
  }
  await nav.close(); srv.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
