// La sesión solo se cierra si el paciente la cierra: node pruebas/sesion.js
// Usa la librería REAL de Supabase contra un servidor inventado: no sale a internet.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..'), APP = 'http://app.prueba/', LLAVE = 'sb-uzldrfsejsaqtjmkyyff-auth-token';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const ahora = () => Math.floor(Date.now() / 1000);
const usuario = { id: 'a0000000-0000-4000-8000-000000000001', email: 'prueba@ejemplo.com', aud: 'authenticated', role: 'authenticated' };
const sesion = (vence, refresh) => ({ access_token: [b64({ alg: 'HS256', typ: 'JWT' }), b64({ sub: usuario.id, exp: ahora() + vence }), 'x'].join('.'), refresh_token: refresh, token_type: 'bearer', expires_in: vence, expires_at: ahora() + vence, user: usuario });
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
const json = (status, cuerpo, headers) => ({ status, headers: { ...cors, 'content-type': 'application/json', ...headers }, body: JSON.stringify(cuerpo) });
const viejo = (code, msg) => json(400, { code, error_code: code, msg });

// renovar: qué contesta Supabase al renovar. perfil: qué contesta la primera consulta de la app.
const casos = {
  'renovación normal': { vence: -60, renovar: () => json(200, sesion(3600, 'nuevo')), queda: true },
  'Supabase falla con error 500': { vence: -60, renovar: () => json(500, { msg: 'Internal Server Error' }), queda: true },
  'demasiados intentos (429)': { vence: -60, renovar: () => json(429, { code: 'over_request_rate_limit', msg: 'Request rate limit reached' }), queda: true },
  'wifi con página de acceso': { vence: -60, renovar: () => ({ status: 200, headers: { ...cors, 'content-type': 'text/html' }, body: '<html>Entra a la red</html>' }), queda: true },
  'sin señal': { vence: -60, renovar: () => null, queda: true },
  'la base rechaza la llave y la renovación no llega': { vence: 3600, perfil: () => json(401, { code: 'PGRST303', message: 'JWT expired' }), renovar: () => null, queda: true },
  'la base rechaza aun con llave nueva': { vence: 3600, perfil: () => json(401, { code: 'PGRST301', message: 'JWT invalid' }), renovar: () => json(200, sesion(3600, 'nuevo')), queda: true },
  'una lectura que nunca contesta se vuelve a pedir sola': { vence: 3600, colgada: 1, queda: true },
  'sesión anulada de verdad': { vence: -60, renovar: () => viejo('refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found'), queda: false },
  'cerrar sesión solo cierra este celular': { vence: 3600, cerrar: true, queda: false },
};

(async () => {
  const navegador = await chromium.launch();
  let malas = 0;
  await Promise.all(Object.entries(casos).map(async ([nombre, c]) => {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    ctx.setDefaultTimeout(45000);
    let cierres = [], colgadas = 0, guardados = 0;
    await ctx.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.origin + '/' === APP) {
        const f = path.join(RAIZ, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname));
        return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404 });
      }
      if (!u.hostname.endsWith('.supabase.co')) return r.abort();
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      let resp = json(200, []);
      if (c.colgada && u.pathname === '/rest/v1/profiles' && r.request().method() === 'GET' && colgadas++ < c.colgada) return; // nunca contesta
      if (c.colgada && r.request().method() === 'POST' && u.pathname === '/rest/v1/habit_logs') { guardados++; return new Promise(ok => setTimeout(ok, 2500)).then(() => r.fulfill(json(201, []))); }
      if (u.pathname === '/auth/v1/token') resp = c.renovar ? c.renovar() : json(500, {});
      else if (u.pathname === '/auth/v1/logout') { cierres.push(u.searchParams.get('scope')); resp = { status: 204, headers: cors }; }
      else if (u.pathname === '/auth/v1/user') resp = json(200, usuario);
      else if (u.pathname === '/rest/v1/profiles') resp = c.perfil ? c.perfil() : json(200, [{ full_name: 'Paciente Prueba', role: 'patient' }]);
      return resp ? r.fulfill(resp) : r.abort('internetdisconnected');
    });
    if (c.colgada) await ctx.addInitScript(() => { window.CB_LIMITE_LECTURA = 700; });
    await ctx.addInitScript(([k, v]) => { if (!sessionStorage.puesta) { sessionStorage.puesta = 1; localStorage.setItem(k, v); localStorage.setItem('cb_last_role', 'patient'); } }, [LLAVE, JSON.stringify(sesion(c.vence, 'original'))]);
    const p = await ctx.newPage();
    p.on('dialog', d => d.accept());
    try {
      await p.goto(APP);
      const login = p.getByPlaceholder('tu@correo.com'), reintentar = p.getByRole('button', { name: 'Reintentar' }), dentro = p.getByText('Hola, Paciente Prueba');
      await login.or(reintentar).or(dentro).first().waitFor();
      if (c.cerrar) {
        await p.getByRole('button', { name: 'Cerrar sesión' }).click();
        await login.waitFor();
      }
      if (c.colgada) {
        // Un guardado lento no se corta ni se manda dos veces.
        const e = await p.evaluate(async () => (await CB_SUPA.from('habit_logs').insert({ done: true })).error);
        if (e || guardados !== 1 || colgadas < 2) throw new Error(`guardado: ${JSON.stringify(e)} × ${guardados}, lecturas: ${colgadas}`);
      }
      await p.waitForTimeout(300);
      const guardada = await p.evaluate(k => !!localStorage.getItem(k), LLAVE), pideEntrar = await login.isVisible();
      if (guardada !== c.queda || pideEntrar === c.queda) throw new Error(`guardada: ${guardada}, pide contraseña: ${pideEntrar}`);
      if (cierres.some(s => s !== 'local')) throw new Error('cerró también los otros dispositivos');
      if (c.queda && cierres.length) throw new Error('la app mandó cerrar la sesión');
      console.log('BIEN  ' + nombre);
    } catch (e) { malas++; console.log('MAL   ' + nombre + '\n      ' + e.message.split('\n')[0]); }
    await ctx.close();
  }));
  await navegador.close();
  console.log(malas ? `\n${malas} casos fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
