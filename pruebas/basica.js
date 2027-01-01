// Prueba básica antes de publicar: node pruebas/basica.js [carpeta_de_la_version_anterior]
// Abre la app real (bundle/dist) en un navegador con una base INVENTADA (base-simulada.js):
// nunca toca Supabase ni datos de pacientes. Necesita Playwright.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const NUEVA = path.join(__dirname, '..');
const ANTERIOR = process.argv[2] && path.resolve(process.argv[2]);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const ESPERA = 10000;

// Servidor propio por prueba. fallas: { 'parte del nombre': 'cortar' | 'colgar' }
function servidor(raiz) {
  const s = { raiz, fallas: {}, marca: '' }; // marca: simula que se publicó algo más nuevo
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const falla = Object.keys(s.fallas).find(k => p.includes(k));
    if (falla && s.fallas[falla] === 'colgar') return;
    if (falla) return req.socket.destroy();
    const archivo = p === '/supabase.js' ? path.join(__dirname, 'base-simulada.js') : path.join(s.raiz, p);
    fs.readFile(archivo, (e, datos) => {
      if (e) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' });
      res.end(s.marca && p === '/index.html' ? datos + s.marca : s.otraVersion && p === '/sw.js' ? datos + '\n// versión siguiente' : datos);
    });
  });
  return new Promise(r => srv.listen(0, () => { s.url = 'http://localhost:' + srv.address().port + '/'; s.cerrar = () => { srv.closeAllConnections(); srv.close(); }; r(s); }));
}
const igual = (a, b, que) => { if (a !== b) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const inicio = p => p.getByText('Hola, Jorge').waitFor();
const copias = p => p.evaluate(async () => {
  const r = {};
  for (const k of await caches.keys()) r[k] = (await (await caches.open(k)).keys()).map(q => new URL(q.url).pathname);
  return r;
});
// waitForFunction no espera funciones async (una promesa cuenta como "sí"): por eso esto.
const hasta = async (p, fn, arg, que) => {
  for (const fin = Date.now() + ESPERA; Date.now() < fin; await p.waitForTimeout(150)) if (await p.evaluate(fn, arg)) return;
  throw new Error('no pasó a tiempo: ' + que);
};
const soloVersion = (p, v) => hasta(p, async n => (await caches.keys()).join() === n, v, 'quedar solo con ' + v);
const versionDe = carpeta => fs.readFileSync(path.join(carpeta, 'sw.js'), 'utf8').match(/CACHE_NAME = '([^']+)'/)[1];
const buscarVersion = p => p.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update().catch(() => {}); });

const pruebas = {
  async 'entra como paciente, guarda una serie y una comida'({ s, ctx }) {
    const p = await ctx.newPage();
    await p.goto(s.url + '?login=1');
    await p.getByPlaceholder('tu@correo.com').fill('jorge@ejemplo.com');
    await p.locator('input[type=password]').fill('equivocada');
    await p.getByRole('button', { name: 'Iniciar sesión' }).click();
    await p.getByText('Correo o contraseña incorrectos').waitFor();
    // La base inventada ya trae la cena de hoy: se quita para poder registrarla.
    const antes = await p.evaluate(() => {
      __T.nutrition_logs = __T.nutrition_logs.filter(l => !(l.patient_id === 'p6' && l.meal_name === 'Cena' && l.date === CB.TODAY));
      return { comidas: __T.nutrition_logs.length, series: __T.set_logs.length };
    });
    await p.locator('input[type=password]').fill('prueba123');
    await p.getByRole('button', { name: 'Iniciar sesión' }).click();
    await inicio(p);

    await p.getByRole('button', { name: 'Nutrición', exact: true }).click();
    await p.getByLabel('Marcar Cena como comido').click();
    await p.getByText(/Cena, .*registrada/).waitFor();
    const comida = await p.evaluate(() => __T.nutrition_logs.at(-1));
    igual(await p.evaluate(() => __T.nutrition_logs.length), antes.comidas + 1, 'comidas guardadas');
    igual(comida.patient_id + ' ' + comida.meal_name, 'p6 Cena', 'comida');
    if (!(comida.kcal > 0)) throw new Error('la comida se guardó sin calorías');

    await p.getByRole('button', { name: 'Entreno', exact: true }).click();
    await p.getByRole('button', { name: 'Registrar sesión' }).click();
    // Cuestionario de preparación: 5 preguntas del 1 al 5
    const cuatros = p.locator('button').filter({ hasText: /^4$/ });
    await cuatros.nth(4).waitFor();
    for (let i = 0; i < 5; i++) await cuatros.nth(i).click();
    await p.getByRole('button', { name: 'Continuar', exact: true }).click();
    const campos = p.locator('input:visible');
    await p.getByLabel('Serie 1 de Sentadilla hecha').waitFor(); // las series aparecen después que el resto
    await campos.nth(0).fill('62.5');
    await campos.nth(1).fill('9');
    await p.getByRole('radio', { name: /^RPE 7/ }).click();
    await p.getByLabel('Duración en minutos').fill('55');
    igual(await p.getByLabel('Serie 1 de Sentadilla hecha').getAttribute('aria-checked'), 'true', 'la serie se marca sola');
    await p.getByRole('button', { name: 'Terminar y guardar sesión' }).click();
    await p.getByRole('button', { name: 'Terminar así' }).click(); // quedaron series sin marcar: pregunta en la misma pantalla
    await p.getByText('¡Sesión completada!').waitFor();
    const serie = await p.evaluate(() => {
      const w = __T.workout_logs.at(-1);
      return { w, series: __T.set_logs.filter(l => l.workout_log_id === w.id && l.reps) };
    });
    igual(serie.series.length, 1, 'series guardadas');
    igual([serie.series[0].weight_kg, serie.series[0].reps, serie.w.session_rpe, serie.w.duration_min].map(Number).join(), '62.5,9,7,55', 'peso, reps, RPE y minutos');
  },

  async 'la C sale antes que los archivos de la app'({ s, ctx }) {
    const p = await ctx.newPage();
    s.fallas = { 'supabase.js': 'colgar' };
    p.goto(s.url + '?as=p6').catch(() => {});
    await p.locator('#root .cb-splash .cb-c').waitFor();
    await p.getByText('Corbella Balance').first().waitFor();
  },

  async '¿Olvidaste tu contraseña?: no revela correos, con enlace y con código'({ s, ctx }) {
    const p = await ctx.newPage(), olvide = p.getByRole('button', { name: '¿Olvidaste tu contraseña?' });
    const pedir = async (extra, correo, boton) => {
      await p.goto(s.url + '?login=1&limpio=1' + extra);
      await olvide.click();
      await p.getByPlaceholder('tu@correo.com').fill(correo);
      await p.getByRole('button', { name: boton }).click();
      await p.getByText('tiene cuenta').waitFor();
      igual(await p.evaluate(() => __otp.at(-1).options.shouldCreateUser), false, 'no crear cuentas');
      return (await p.locator('.cb-entrada-hoja').innerText()).replace(correo, '').replace(/\d+ s/, '');
    };
    igual(await pedir('', 'nadie@ejemplo.com', 'Enviarme el correo'), await pedir('', 'jorge@ejemplo.com', 'Enviarme el correo'), 'enlace: se ve igual con y sin cuenta');
    igual(await p.getByPlaceholder('000000').count(), 0, 'sin código mientras esté apagado');
    igual(await pedir('&codigo=1', 'nadie@ejemplo.com', 'Enviarme el código'), await pedir('&codigo=1', 'jorge@ejemplo.com', 'Enviarme el código'), 'código: se ve igual con y sin cuenta');
    await p.getByPlaceholder('000000').fill('111111');
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await p.getByText('El código no es correcto o ya venció').waitFor();
    await p.getByPlaceholder('000000').fill('123 456');
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await inicio(p);
  },

  async 'con el inicio limpio el registro no se ofrece, pero sigue con ?registro=1 y con enlaces vencidos'({ s, ctx }) {
    const p = await ctx.newPage(), registro = p.getByText('Regístrate aquí');
    const enviar = async () => {
      await p.getByPlaceholder('tu@correo.com').fill('nueva@ejemplo.com');
      await p.getByRole('button', { name: 'Enviarme mi enlace de acceso' }).click();
      await p.getByText('Revisa tu correo').waitFor();
      const o = await p.evaluate(() => __otp.at(-1).options);
      igual(o.shouldCreateUser + ' ' + o.emailRedirectTo.split('?')[1], 'true signup=coached', 'registro con coach');
    };
    await p.goto(s.url + '?login=1');
    await p.getByRole('button', { name: 'Iniciar sesión' }).waitFor();
    igual(await registro.count(), 2, 'de fábrica, las dos opciones de registro');
    igual(await p.getByText('¿Olvidaste tu contraseña?').count(), 0, 'de fábrica, sin botón de contraseña olvidada');
    await p.goto(s.url + '?login=1&limpio=1');
    await p.getByRole('button', { name: 'Iniciar sesión' }).waitFor();
    igual(await registro.count(), 0, 'registro a la vista');
    await p.goto(s.url + '?login=1&limpio=1&registro=1');
    await p.getByText('coaching personalizado? Regístrate').click();
    await enviar();
    await p.goto(s.url + '?login=1&limpio=1&signup=coached#error=access_denied&error_code=otp_expired');
    await p.getByText('Ese enlace ya venció').waitFor();
    await enviar();
    await p.goto('about:blank');
    await p.goto(s.url + '?login=1&limpio=1#error=access_denied&error_code=otp_expired');
    await p.getByText('Ese enlace ya venció').waitFor();
    await p.getByRole('button', { name: 'Enviarme el correo' }).waitFor();
  },

  async 'el panel de coach abre'({ s, ctx }) {
    const p = await ctx.newPage();
    await p.goto(s.url);
    await p.getByText('Mariana López').first().waitFor();
  },

  async 'no pide nada a otros servidores al arrancar'({ s, ctx }) {
    const p = await ctx.newPage(), ajenos = [];
    p.on('request', r => { if (/^http/.test(r.url()) && !r.url().startsWith(s.url)) ajenos.push(r.url()); });
    await p.goto(s.url + '?as=p6');
    await inicio(p);
    igual(ajenos.join(), '', 'pedidos ajenos');
  },
};

pruebas['la copia del celular se renueva completa o no se toca'] = async ({ s, ctx }) => {
  const p = await ctx.newPage();
  await p.goto(s.url + '?as=p6');
  await inicio(p);
  const v = versionDe(NUEVA);
  await hasta(p, async n => (await (await caches.open(n)).keys()).length >= 14 && !!navigator.serviceWorker.controller, v, 'instalar');
  const guardado = () => p.evaluate(async () => (await (await caches.match('./index.html')).text()).includes('MAS-NUEVO'));
  s.marca = '<!--MAS-NUEVO-->';
  s.fallas = { 'login_enrutamiento.js': 'cortar' };
  await p.reload(); await inicio(p); await p.waitForTimeout(1500);
  igual(await guardado(), false, 'con un archivo caído no se mezcla');
  s.fallas = {};
  await p.reload(); await inicio(p);
  await hasta(p, async () => (await (await caches.match('./index.html')).text()).includes('MAS-NUEVO'), null, 'renovarse con buena señal');
};

for (const archivo of ['supabase.js', 'app_cliente.js']) {
  pruebas['si ' + archivo + ' se corta, avisa y Reintentar funciona'] = async ({ s, ctx }) => {
    const p = await ctx.newPage();
    s.tolerarErrores = true;
    s.fallas = { [archivo]: 'cortar' };
    await p.goto(s.url + '?as=p6');
    await p.getByText('No se pudo cargar la app').waitFor();
    s.fallas = {};
    await p.getByRole('button', { name: 'Reintentar' }).click();
    await inicio(p);
  };
  pruebas['si ' + archivo + ' se queda colgado, avisa y Reintentar funciona'] = async ({ s, ctx }) => {
    const p = await ctx.newPage();
    s.fallas = { [archivo]: 'colgar' };
    await p.goto(s.url + '?as=p6', { waitUntil: 'commit' });
    await p.getByText('tardando más de lo normal').waitFor({ timeout: 25000 });
    s.fallas = {};
    await p.getByRole('button', { name: 'Reintentar' }).click({ noWaitAfter: true });
    await inicio(p);
  };
}

// Con la app ya dibujada también puede faltar una respuesta: nunca debe cargar para siempre.
pruebas['si la base nunca contesta el perfil, avisa y Reintentar funciona'] = async ({ s, ctx }) => {
  const p = await ctx.newPage();
  await p.addInitScript(() => {
    if (sessionStorage.getItem('contesta')) return;
    let real;
    Object.defineProperty(window, 'supabase', { configurable: true, get: () => real, set: v => {
      const crear = v.createClient;
      v.createClient = (...a) => { const c = crear(...a), from = c.from.bind(c); c.from = t => { const q = from(t); if (t === 'profiles') q.then = () => new Promise(() => {}); return q; }; return c; };
      real = v;
    } });
  });
  await p.goto(s.url + '?as=p6');
  await p.getByText('Está tardando más de lo normal').waitFor({ timeout: 22000 });
  await p.evaluate(() => sessionStorage.setItem('contesta', '1'));
  await p.getByRole('button', { name: 'Reintentar' }).click();
  await inicio(p);
};
pruebas['si el panel de coach se queda colgado, avisa y Reintentar funciona'] = async ({ s, ctx }) => {
  const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('cb_last_role', 'patient'));
  s.fallas = { 'panel_admin_shell.js': 'colgar' };
  await p.goto(s.url + '?x=1');
  await p.getByText('Está tardando más de lo normal').waitFor({ timeout: 22000 });
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-tarda.png' });
  s.fallas = {};
  await p.getByRole('button', { name: 'Reintentar' }).click();
  await p.getByRole('button', { name: 'Clientes', exact: true }).first().waitFor();
};

// Sale una versión nueva con la app abierta, y la persona regresa después de un rato en otra ventana.
const saleVersion = async ({ s, ctx }, quien, abrio) => {
  const p = await ctx.newPage();
  await p.goto(s.url + quien);
  await abrio(p);
  await hasta(p, () => !!navigator.serviceWorker.controller, null, 'instalarse');
  await p.reload();
  await abrio(p);
  s.otraVersion = true;
  await p.evaluate(() => {
    window.__abierta = 1; // se pierde si la página se recarga, igual que un plan a medio editar
    window.__cambio = new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r));
  });
  await buscarVersion(p);
  await p.evaluate(() => window.__cambio.then(() => 1));
  await p.evaluate(() => {
    let estado = 'hidden'; const ahora = Date.now;
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => estado });
    document.dispatchEvent(new Event('visibilitychange'));
    Date.now = () => ahora() + 11000; estado = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
  }).catch(() => {}); // si se recarga aquí mismo, esta llamada se corta
  await p.waitForTimeout(800);
  return p;
};
pruebas['con versión nueva, al coach se le avisa y no pierde lo que tiene abierto'] = async t => {
  const abrio = p => p.getByRole('button', { name: 'Clientes', exact: true }).first().waitFor();
  const p = await saleVersion(t, '', abrio);
  igual(await p.evaluate(() => window.__abierta).catch(() => 'se recargó sola'), 1, 'la página sigue abierta');
  const aviso = p.getByText('Hay una versión nueva');
  igual(await aviso.count(), 1, 'avisos');
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-version.png' });
  await p.getByRole('button', { name: 'Después' }).click();
  igual(await aviso.count(), 0, 'avisos tras "Después"');
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await p.getByRole('button', { name: 'Actualizar', exact: true }).click();
  await p.waitForFunction(() => !window.__abierta); // se recarga
  await abrio(p);
  igual(await aviso.count(), 0, 'avisos ya actualizada');
};
pruebas['con versión nueva, al paciente se le actualiza sola'] = async t => {
  const p = await saleVersion(t, '?as=p6', inicio);
  await p.waitForFunction(() => !window.__abierta); // se recarga sin tocar nada
  await inicio(p);
};

if (ANTERIOR) {
  // Celular con la versión anterior ya instalada
  const instalada = async ({ s, ctx }) => {
    s.raiz = ANTERIOR;
    const p = await ctx.newPage();
    await p.goto(s.url + '?as=p6');
    await inicio(p);
    await hasta(p, async n => (await (await caches.open(n)).keys()).length >= 14 && !!navigator.serviceWorker.controller, versionDe(ANTERIOR), 'instalar la anterior');
    await p.evaluate(() => localStorage.setItem('cb_dato_de_prueba', 'sigue'));
    s.raiz = NUEVA;
    return p;
  };
  const sinSenal = async ({ s, ctx }, p) => {
    await p.close();
    s.fallas = { '/': 'cortar' };
    const q = await ctx.newPage();
    await q.goto(s.url + '?as=p6');
    await inicio(q);
    igual(await q.evaluate(() => localStorage.getItem('cb_dato_de_prueba')), 'sigue', 'datos guardados en el celular');
    return q;
  };
  pruebas['la versión instalada se actualiza a la nueva y abre sin señal'] = async t => {
    const p = await instalada(t);
    igual(versionDe(ANTERIOR) !== versionDe(NUEVA), true, 'CACHE_NAME de sw.js cambió');
    await buscarVersion(p);
    await soloVersion(p, versionDe(NUEVA));
    const q = await sinSenal(t, p);
    const html = await q.evaluate(async () => (await (await caches.match('./index.html')).text()));
    igual(html === fs.readFileSync(path.join(NUEVA, 'index.html'), 'utf8'), true, 'index.html guardado es el nuevo');
  };
  pruebas['si la actualización llega incompleta, se conserva la anterior'] = async t => {
    const p = await instalada(t);
    t.s.fallas = { 'app_cliente.js': 'cortar' };
    await buscarVersion(p);
    await p.waitForTimeout(2000);
    igual(((await copias(p))[versionDe(ANTERIOR)] || []).length >= 14, true, 'copia anterior completa');
    await sinSenal(t, p);
    // y cuando vuelve la señal, ahora sí se actualiza
    t.s.fallas = {};
    const q = t.ctx.pages().at(-1);
    await buscarVersion(q);
    await soloVersion(q, versionDe(NUEVA));
  };
}

(async () => {
  const navegador = await chromium.launch();
  let malas = 0;
  const elegidas = Object.entries(pruebas).filter(([n]) => !process.env.SOLO || n.includes(process.env.SOLO));
  await Promise.all(elegidas.map(async ([nombre, prueba]) => {
    const s = await servidor(NUEVA), errores = [];
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 } });
    ctx.setDefaultTimeout(ESPERA);
    ctx.on('page', p => { p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept()); });
    try {
      await prueba({ s, ctx });
      if (errores.length && !s.tolerarErrores) throw new Error('error en la página: ' + errores[0]);
      console.log('BIEN  ' + nombre);
    } catch (e) {
      malas++;
      console.log('MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 4).join('\n      '));
    }
    await ctx.close();
    s.cerrar();
  }));
  await navegador.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
