/* CORBELLA BALANCE — Panel Admin: shell, dashboard, módulos globales */

function parseAdminHash() {
  const h = (window.location.hash || '').replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  const valid = ['dashboard', 'clientes', 'biblioteca', 'seguimiento', 'facturacion', 'configuracion'];
  // Direcciones de antes, por si quedaron guardadas
  const antes = { nutricion: ['biblioteca', 'menus'], entrenamiento: ['biblioteca', 'ejercicios'], habitos: ['biblioteca', 'habitos'], progreso: ['seguimiento', 'adherencia'] }[parts[0]];
  if (antes) return { mod: antes[0], clientId: null, tab: antes[1] };
  if (parts[0] === 'clientes' && parts[1]) return {
    mod: 'clientes',
    clientId: parts[1],
    tab: parts[2] || null
  };
  if (valid.includes(parts[0])) return {
    mod: parts[0],
    clientId: null,
    tab: ['seguimiento', 'biblioteca'].includes(parts[0]) && parts[1] || null
  };
  return {
    mod: 'dashboard',
    clientId: null,
    tab: null
  };
}
/* ── Piezas compartidas del panel de coach ── */
const cbE = React.createElement;
function useCoachNarrow() {
  const [narrow, setNarrow] = React.useState(window.innerWidth < 900);
  React.useEffect(() => {
    const fn = () => setNarrow(window.innerWidth < 900);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return narrow;
}
function cbInitials(name) {
  return (name || '?').split(' ').filter(Boolean).map(x => x[0]).slice(0, 2).join('').toUpperCase();
}
function cbStatusLabel(status) {
  return status === 'active' ? 'Activa' : status === 'paused' ? 'En pausa' : 'Archivada';
}
function cbStatusTone(status) {
  return status === 'active' ? 'success' : status === 'paused' ? 'warning' : 'neutral';
}
// Los mensajes se guardan en hora UTC: se muestran en la hora del dispositivo.
function cbLocalDateTime(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const ymd = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return CB.fmtDate(ymd) + ' · ' + d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}
function cbDaysAgo(date) {
  const n = Math.round((new Date(CB.TODAY) - new Date(date)) / 864e5);
  return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : 'hace ' + n + ' días';
}
// Semana en la que va un programa. left <= 0 = ya está en su última semana o la pasó.
function cbProgramWeek(startDate, weeksTotal) {
  if (!startDate || !weeksTotal) return null;
  const cw = Math.floor((new Date(CB.TODAY) - new Date(startDate)) / 6048e5) + 1;
  return { week: Math.min(Math.max(1, cw), weeksTotal), left: weeksTotal - cw, over: cw > weeksTotal };
}
function CoachIconBtn({ icon, title, onClick, disabled, tone, size = 36 }) {
  return cbE("button", {
    type: 'button', onClick, title, disabled, 'aria-label': title,
    style: {
      width: size, height: size, borderRadius: 9999, padding: 0, flexShrink: 0,
      border: '1px solid ' + cbColors.zinc200, background: 'transparent',
      color: tone || cbColors.zinc600, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
    }
  }, cbE(CbIcon, { name: icon, size: Math.round(size * 0.48) }));
}
// Pestañas del panel: en computadora van en una línea; en celular se acomodan en
// renglones para que NINGUNA quede escondida fuera de la pantalla.
function CoachTabs({ tabs, active, onChange, big, style }) {
  const narrow = useCoachNarrow();
  const grid = big && narrow;
  return cbE("div", {
    role: 'tablist',
    style: {
      display: grid ? 'grid' : 'flex', flexWrap: 'wrap', gap: grid ? 6 : 6, maxWidth: '100%',
      gridTemplateColumns: grid ? 'repeat(4, minmax(0, 1fr))' : undefined, ...style
    }
  }, tabs.map(t => {
    const on = active === t.id;
    return cbE("button", {
      key: t.id, type: 'button', role: 'tab', 'aria-selected': on, onClick: () => onChange(t.id),
      style: {
        display: 'inline-flex', flexDirection: grid ? 'column' : 'row', alignItems: 'center', justifyContent: 'center',
        gap: grid ? 4 : 7, minHeight: grid ? 56 : 36, padding: grid ? '6px 2px' : '0 14px',
        borderRadius: grid ? 14 : 9999, cursor: 'pointer', fontFamily: 'inherit',
        fontSize: grid ? 11.5 : 13, fontWeight: 600, whiteSpace: 'nowrap',
        border: '1px solid ' + (on ? cbColors.emerald500 : cbColors.zinc200),
        background: on ? cbColors.emerald50 : cbColors.cardBg,
        color: on ? cbColors.emerald700 : cbColors.zinc600
      }
    }, big && t.icon ? cbE(CbIcon, { name: t.icon, size: grid ? 19 : 16 }) : null, t.label,
    t.count ? cbE("span", {
      style: { fontSize: 11, fontWeight: 700, lineHeight: '18px', minWidth: 18, padding: '0 5px', boxSizing: 'border-box', borderRadius: 9999, textAlign: 'center', background: t.urgent ? cbColors.red100 : cbColors.zinc100, color: t.urgent ? cbColors.red700 : cbColors.zinc600 }
    }, t.count) : null);
  }));
}
function CoachLoading({ title, label }) {
  return cbE("div", { "data-screen-label": label }, cbE(PageHead, { title }), cbE(Card, null, cbE("div", {
    style: { padding: 28, textAlign: 'center', color: cbColors.zinc500 }
  }, "Cargando…")));
}
// Señales de carga de entrenamiento por paciente (mismas reglas que ya usaba
// Seguimiento). La usan Inicio y Seguimiento; se recuerda 5 minutos para no
// volver a bajar todos los programas cada vez que se cambia de pantalla.
// Programa activo y registros de cada paciente, tal como están guardados. Los usan las alertas
// de carga y los patrones, para no bajarlos dos veces.
let cbTrainingCache = null;
function cbLoadTraining(patients) {
  const active = patients.filter(p => p.status === 'active');
  const key = active.map(p => p.id).join(',');
  if (cbTrainingCache && cbTrainingCache.key === key && Date.now() - cbTrainingCache.at < 3e5) return cbTrainingCache.promise;
  const promise = Promise.all(active.map(async p => {
    const program = await window.CBS.getActiveProgram(p.id);
    const logs = program && program.weeks && program.weeks.length ? await window.CBS.listWorkoutLogs(program.id) : [];
    return { patientId: p.id, patientName: p.name, program, logs };
  }));
  cbTrainingCache = { key, at: Date.now(), promise };
  promise.catch(() => { cbTrainingCache = null; });
  return promise;
}
let cbAlertsCache = null;
// Lo que avisa de un cliente. `semana` dice de cuál semana del programa habla cada aviso.
function cbAlertasDe(program, logs, previos) {
  if (!program || !program.weeks || !program.weeks.length || !logs.length) return [];
  const byWeek = {};
  logs.forEach(l => {
    const w = l.week_number;
    if (w == null) return;
    byWeek[w] = byWeek[w] || { tonnage: 0, rpeSum: 0, rpeCount: 0, load: 0 };
    if (l.session_rpe != null) {
      byWeek[w].rpeSum += l.session_rpe;
      byWeek[w].rpeCount += 1;
    }
    if (l.session_rpe != null && l.duration_min != null) byWeek[w].load += l.session_rpe * l.duration_min;
    (l.sets || []).forEach(s => {
      if (s.weight_kg != null && s.reps != null) byWeek[w].tonnage += s.weight_kg * s.reps;
    });
  });
  const weeks = Object.keys(byWeek).map(Number).sort((a, b) => a - b);
  const patientAlerts = [];
  // Aguda:crónica: la misma regla que en Analítica (cbCargaSemanas). Dice cuánto cambió la carga, no predice lesiones.
  const carga = cbCargaSemanas(program, logs, previos).srpeActual;
  if (carga && carga.valor > 1.5) patientAlerts.push({
    type: 'acwr',
    severity: 'high',
    semana: carga.w,
    veces: (carga.alMenos ? 'al menos ' : '') + carga.valor.toFixed(2),
    text: `La carga subió mucho en la semana ${carga.w}: ${carga.alMenos ? 'al menos ' : ''}${carga.valor.toFixed(2)} veces su promedio de 4 semanas. Revisa cómo se está recuperando.`
  });
  // RPE subiendo 3 semanas seguidas con tonelaje relativamente estable
  const rpeWeeks = weeks.filter(w => byWeek[w].rpeCount > 0 && cbSemanaCompleta(program, logs, w));
  if (rpeWeeks.length >= 3) {
    const last3 = rpeWeeks.slice(-3);
    const rpeVals = last3.map(w => byWeek[w].rpeSum / byWeek[w].rpeCount);
    const tonVals = last3.map(w => byWeek[w].tonnage);
    const rising = rpeVals[1] > rpeVals[0] && rpeVals[2] > rpeVals[1];
    const tonStable = tonVals[0] > 0 && Math.abs(tonVals[2] - tonVals[0]) / tonVals[0] <= 0.15;
    if (rising && tonStable) patientAlerts.push({
      type: 'rpe',
      severity: 'medium',
      semana: last3[2],
      valores: rpeVals.map(v => v.toFixed(1)),
      text: `RPE de sesión sube 3 semanas seguidas (${rpeVals.map(v => v.toFixed(1)).join(' → ')}) sin cambio real de volumen — posible fatiga acumulada.`
    });
  }
  return patientAlerts;
}
function cbLoadCoachAlerts(patients) {
  const active = patients.filter(p => p.status === 'active');
  const key = active.map(p => p.id).join(',');
  if (cbAlertsCache && cbAlertsCache.key === key && Date.now() - cbAlertsCache.at < 3e5) return cbAlertsCache.promise;
  const promise = cbLoadTraining(patients).then(all => Promise.all(all.map(async ({ patientId, patientName, program, logs }) => {
      if (!program || !program.weeks || !program.weeks.length || !logs.length) return null;
      const alerts = cbAlertasDe(program, logs, await window.CBS.listPreviousLoad(program));
      return alerts.length ? { patientId, patientName, alerts } : null;
  }))).then(results => results.filter(Boolean));
  cbAlertsCache = { key, at: Date.now(), promise };
  promise.catch(() => { cbAlertsCache = null; });
  return promise;
}
function AdminApp({
  user,
  onLogout
}) {
  const [, setTick] = React.useState(0);
  const refresh = () => setTick(t => t + 1);
  const [route, setRoute] = React.useState(parseAdminHash);
  const narrow = useCoachNarrow();
  const [theme, setTheme] = React.useState(() => {
    let t = 'light';
    try {
      t = localStorage.getItem('cb_theme_admin') || 'light';
    } catch (e) {}
    applyCbTheme(t);
    return t;
  });
  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'light' ? 'dark' : 'light';
      applyCbTheme(next);
      applyCbStyle(cbStyle, next);
      try {
        localStorage.setItem('cb_theme_admin', next);
      } catch (e) {}
      return next;
    });
  };
  // Mismas identidades opcionales que en la app del paciente (Pulso /
  // Constelación), con su propia preferencia guardada -- el coach puede
  // traer un estilo distinto al de sus pacientes.
  const [cbStyle, setCbStyle] = React.useState(() => {
    let s = '';
    try {
      s = localStorage.getItem('cb_style_admin') || '';
    } catch (e) {}
    applyCbStyle(s, theme);
    return s;
  });
  const cycleStyle = () => {
    setCbStyle(prev => {
      const order = ['', 'pulso', 'constelacion'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      // Igual que en la app del paciente: Pulso/Constelación no se ven en
      // modo claro, así que si el coach elige uno lo pasamos a oscuro de
      // una vez en vez de dejarlo eligiendo algo que no se nota.
      const nextTheme = next ? 'dark' : theme;
      if (nextTheme !== theme) {
        setTheme(nextTheme);
        try {
          localStorage.setItem('cb_theme_admin', nextTheme);
        } catch (e) {}
      }
      applyCbTheme(nextTheme);
      applyCbStyle(next, nextTheme);
      try {
        localStorage.setItem('cb_style_admin', next);
      } catch (e) {}
      return next;
    });
  };
  React.useEffect(() => {
    const h = route.mod === 'clientes' && route.clientId ? '#/clientes/' + route.clientId + (route.tab ? '/' + route.tab : '') : '#/' + route.mod + (['seguimiento', 'biblioteca'].includes(route.mod) && route.tab ? '/' + route.tab : '');
    if (window.location.hash !== h) window.history.replaceState(null, '', h);
  }, [route.mod, route.clientId, route.tab]);
  const NAV = [{
    title: null,
    items: [['dashboard', 'Inicio', 'hoy'], ['clientes', 'Clientes', 'clientes'], ['seguimiento', 'Seguimiento', 'mensaje'], ['biblioteca', 'Biblioteca', 'expediente'], ['facturacion', 'Facturación', 'pago']]
  }];
  const go = (mod, clientId = null, tab = null, focus = null) => {
    window.__cbSegFocus = focus; // 'mensajes' = abrir la ficha directo en el chat
    setMoreOpen(false);
    setRoute({
      mod,
      clientId,
      tab
    });
    window.scrollTo(0, 0);
  };
  const setClientTab = tab => setRoute(r => ({
    ...r,
    tab
  }));
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [unread, setUnread] = React.useState(0);
  const [pendingCheckins, setPendingCheckins] = React.useState(0);
  React.useEffect(() => {
    const loadUnread = () => window.CBS.listMessageThreadsByCoach(user.id).then(threads => setUnread(threads.filter(m => m.sender_id !== user.id && !m.read).length));
    const loadCheckins = () => window.CB_SUPA.from('checkins').select('id', {
      count: 'exact',
      head: true
    }).eq('coach_id', user.id).eq('status', 'submitted').then(({
      count
    }) => setPendingCheckins(count || 0));
    loadUnread();
    loadCheckins();
    const checkinsChannel = window.CB_SUPA.channel('sidebar-checkins-' + user.id).on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'checkins',
      filter: 'coach_id=eq.' + user.id
    }, loadCheckins).subscribe();
    const messagesChannel = window.CB_SUPA.channel('sidebar-messages-' + user.id).on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'messages',
      filter: 'coach_id=eq.' + user.id
    }, loadUnread).subscribe();
    const interval = setInterval(() => {
      loadUnread();
      loadCheckins();
    }, 30000);
    // En el celular, cuando la pantalla se apaga o cambias de app, el navegador
    // pausa el setInterval de arriba (y a veces también se cae el canal de
    // tiempo real) para ahorrar batería -- al volver, el numerito se queda
    // pegado con el valor de antes hasta que el temporizador retoma, lo cual
    // puede tardar. Por eso también refrescamos de inmediato apenas la app
    // vuelve a estar visible, en vez de esperar al siguiente tick.
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        loadUnread();
        loadCheckins();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.CB_SUPA.removeChannel(checkinsChannel);
      window.CB_SUPA.removeChannel(messagesChannel);
    };
  }, [user.id]);
  const pendingTotal = unread + pendingCheckins;
  const pendingTitle = [unread ? unread + (unread === 1 ? ' mensaje sin leer' : ' mensajes sin leer') : '', pendingCheckins ? pendingCheckins + (pendingCheckins === 1 ? ' check-in por revisar' : ' check-ins por revisar') : ''].filter(Boolean).join(' · ');
  const navBadgeStyle = { background: cbColors.red100, color: cbColors.red700, borderRadius: 9999, fontSize: 11, fontWeight: 700, lineHeight: '18px', minWidth: 18, boxSizing: 'border-box', textAlign: 'center', padding: '0 5px' };
  const navBadge = pendingTotal ? cbE("span", {
    title: pendingTitle, 'aria-label': pendingTitle,
    style: navBadgeStyle
  }, pendingTotal) : null;
  const porRevisar = cbPendientes(cbRevCache && cbRevCache.valor, useRevisadas()).filter(f => f.nivel).length;
  const revTitle = porRevisar + (porRevisar === 1 ? ' semana por revisar' : ' semanas por revisar');
  const revBadge = porRevisar ? cbE("span", { title: revTitle, 'aria-label': revTitle, style: navBadgeStyle }, porRevisar) : null;
  const badgeDe = id => id === 'seguimiento' ? navBadge : id === 'dashboard' ? revBadge : null;
  const themeLabel = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  const styleName = cbStyle === 'pulso' ? 'Pulso' : cbStyle === 'constelacion' ? 'Constelación' : 'Clásico';
  const askLogout = () => {
    if (window.confirm('¿Cerrar sesión?')) onLogout();
  };
  const sidebar = narrow ? null : cbE("aside", {
    style: { width: 224, flexShrink: 0, background: cbColors.cardBg, borderRight: '1px solid ' + cbColors.zinc200, padding: '20px 12px', display: 'flex', flexDirection: 'column', gap: 2, position: 'sticky', top: 0, height: '100vh', boxSizing: 'border-box', overflowY: 'auto' }
  }, cbE("button", {
    type: 'button', onClick: () => go('dashboard'), title: 'Ir a Inicio',
    style: { display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px 14px', border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: cbColors.zinc900 }
  }, cbE("div", {
    style: { width: 34, height: 34, borderRadius: 11, background: cbColors.marca, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16, flexShrink: 0 }
  }, "C"), cbE("div", null, cbE("div", { style: { fontWeight: 800, fontSize: 14, letterSpacing: '-0.01em' } }, "Corbella Balance"), cbE("div", { style: { fontSize: 11.5, color: cbColors.zinc500 } }, "Panel del coach"))), NAV.map((g, gi) => cbE("div", {
    key: gi, style: { marginTop: gi ? 16 : 0 }
  }, g.title ? cbE("div", { style: { fontSize: 11.5, fontWeight: 600, color: cbColors.zinc500, padding: '0 12px 6px' } }, g.title) : null, g.items.map(([id, label, icon]) => {
    const on = route.mod === id;
    return cbE("button", {
      key: id, type: 'button', onClick: () => go(id), 'aria-current': on ? 'page' : undefined,
      style: { display: 'flex', width: '100%', alignItems: 'center', gap: 11, border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '9px 12px', borderRadius: 12, fontSize: 13.5, fontWeight: 600, textAlign: 'left', background: on ? cbColors.emerald50 : 'transparent', color: on ? cbColors.emerald700 : cbColors.zinc600 }
    }, cbE(CbIcon, { name: icon, size: 18 }), cbE("span", { style: { flex: 1 } }, label), badgeDe(id));
  }))), cbE("div", {
    style: { marginTop: 'auto', padding: '14px 8px 0', borderTop: '1px solid ' + cbColors.zinc100 }
  }, cbE("button", { type: 'button', title: 'Tu cuenta y configuración', onClick: () => go('configuracion'), style: { display: 'flex', width: '100%', alignItems: 'center', gap: 10, marginBottom: 10, border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: cbColors.zinc900 } }, cbE(Avatar, { text: user.avatar || cbInitials(user.name), size: 32 }), cbE("div", {
    style: { fontSize: 13, fontWeight: 700, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }
  }, user.name)), cbE("div", { style: { display: 'flex', gap: 6 } }, cbE(CoachIconBtn, { icon: theme === 'dark' ? 'sol' : 'luna', title: themeLabel, onClick: toggleTheme }), cbE(CoachIconBtn, { icon: 'estilo', title: 'Estilo visual: ' + styleName + ' (toca para cambiar)', onClick: cycleStyle }), cbE(PushBell, { userId: user.id }), cbE(CoachIconBtn, { icon: 'salir', title: 'Cerrar sesión', onClick: askLogout }))));
  // Celular: lo de diario fijo abajo y TODO lo demás en "Más". Antes el menú era una
  // tira que se cortaba y dejaba escondidas Seguimiento, Facturación y Configuración.
  const moreActive = !['dashboard', 'clientes', 'seguimiento', 'biblioteca'].includes(route.mod);
  const bottomItem = (id, label, icon, on, onClick, badge) => cbE("button", {
    key: id, type: 'button', onClick, 'aria-current': on ? 'page' : undefined,
    style: { flex: 1, minWidth: 0, minHeight: 56, border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '7px 0 5px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 600, color: on ? cbColors.emerald700 : cbColors.zinc500, position: 'relative' }
  }, cbE(CbIcon, { name: icon, size: 22 }), label, badge ? cbE("span", { style: { position: 'absolute', top: 3, left: '56%' } }, badge) : null);
  const bottomNav = !narrow ? null : cbE("nav", {
    style: { position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 40, display: 'flex', background: cbColors.modalBg, borderTop: '1px solid ' + cbColors.zinc200, paddingBottom: 'env(safe-area-inset-bottom)' }
  }, NAV[0].items.slice(0, 4).map(([id, label, icon]) => bottomItem(id, label, icon, route.mod === id, () => go(id), badgeDe(id))), bottomItem('mas', 'Más', 'mas', moreActive || moreOpen, () => setMoreOpen(true)));
  const sheetRow = (icon, label, right, onClick) => cbE("button", { key: label, type: 'button', onClick, style: cbMenuRowStyle() }, cbE(CbIcon, { name: icon, color: cbColors.emerald700 }), cbE("span", { style: { flex: 1 } }, label), right ? cbE("span", { style: { fontSize: 14, fontWeight: 500, color: cbColors.zinc600 } }, right) : null);
  const sheetTitle = t => cbE("div", { key: 't' + t, style: { fontSize: 13, fontWeight: 600, color: cbColors.zinc500, margin: '18px 0 2px' } }, t);
  const moreSheet = !narrow || !moreOpen ? null : cbE("div", {
    onClick: () => setMoreOpen(false), style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 90, display: 'flex', alignItems: 'flex-end' }
  }, cbE("div", {
    role: 'dialog', 'aria-label': 'Más opciones', onClick: e => e.stopPropagation(),
    style: { width: '100%', maxHeight: '86vh', overflowY: 'auto', boxSizing: 'border-box', background: cbColors.modalBg, color: cbColors.zinc900, borderRadius: '22px 22px 0 0', padding: '16px 20px calc(16px + env(safe-area-inset-bottom))' }
  }, cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 12 } }, cbE(Avatar, { text: user.avatar || cbInitials(user.name), size: 40 }), cbE("div", { style: { flex: 1, fontWeight: 700, fontSize: 16 } }, user.name), cbE(CoachIconBtn, { icon: 'cerrar', title: 'Cerrar', size: 40, onClick: () => setMoreOpen(false) })), sheetTitle('Tu cuenta'), sheetRow('pago', 'Facturación', null, () => go('facturacion')), sheetRow('ajustes', 'Configuración', null, () => go('configuracion')), sheetTitle('Este dispositivo'), sheetRow(theme === 'dark' ? 'sol' : 'luna', themeLabel, null, toggleTheme), sheetRow('estilo', 'Estilo visual', styleName, cycleStyle), cbE(PushBell, { userId: user.id, row: true }), sheetRow('salir', 'Cerrar sesión', null, askLogout)));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: narrow ? 'column' : 'row',
      minHeight: '100vh',
      background: cbColors.zinc50,
      color: cbColors.zinc900
    }
  }, sidebar, /*#__PURE__*/React.createElement("main", {
    style: {
      flex: 1,
      padding: narrow ? '16px 16px calc(84px + env(safe-area-inset-bottom))' : '28px 32px',
      minWidth: 0,
      maxWidth: 1240,
      boxSizing: 'border-box'
    }
  }, route.mod === 'dashboard' ? /*#__PURE__*/React.createElement(AdmDashboard, {
    go: go,
    coachId: user.id
  }) : null, route.mod === 'clientes' && !route.clientId ? /*#__PURE__*/React.createElement(AdmClientes, {
    go: go,
    refresh: refresh,
    coachId: user.id
  }) : null, route.mod === 'clientes' && route.clientId ? /*#__PURE__*/React.createElement(ClientDetail, {
    key: route.clientId, // de una revisión se pasa directo a la del siguiente cliente
    go: go,
    clientId: route.clientId,
    coachId: user.id,
    onBack: () => go('clientes'),
    refresh: refresh,
    initialTab: route.tab,
    onTabChange: setClientTab
  }) : null, route.mod === 'biblioteca' ? cbE(AdmBiblioteca, { tab: route.tab, onTabChange: setClientTab, refresh }) : null, route.mod === 'seguimiento' ? /*#__PURE__*/React.createElement(AdmSeguimiento, {
    go: go,
    tab: route.tab,
    onTabChange: setClientTab,
    coachId: user.id
  }) : null, route.mod === 'facturacion' ? /*#__PURE__*/React.createElement(AdmFacturacion, {
    coachId: user.id
  }) : null, route.mod === 'configuracion' ? /*#__PURE__*/React.createElement(AdmConfig, {
    user: user,
    coachId: user.id,
    refresh: refresh,
    onLogout: onLogout
  }) : null), bottomNav, moreSheet);
}
function PageHead({
  title,
  sub,
  right
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
      marginBottom: 20,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: 0,
      fontSize: 23,
      fontWeight: 800,
      letterSpacing: '-0.02em'
    }
  }, title), sub ? /*#__PURE__*/React.createElement("div", {
    style: {
      color: cbColors.zinc500,
      fontSize: 13.5,
      marginTop: 3
    }
  }, sub) : null), right || null);
}

/* ── Inicio ── */
function AdmDashboard({
  go,
  coachId
}) {
  const narrow = useCoachNarrow();
  const [patients, setPatients] = React.useState(null);
  const [weekSessions, setWeekSessions] = React.useState(0);
  const [msgs, setMsgs] = React.useState([]);
  const [checkins, setCheckins] = React.useState([]);
  const [signups, setSignups] = React.useState([]);
  const [billing, setBilling] = React.useState([]);
  const [alerts, setAlerts] = React.useState([]);
  const [showAll, setShowAll] = React.useState(false);
  const [expiredPlans, setExpiredPlans] = React.useState([]);
  const [weekSummary, setWeekSummary] = React.useState(null);
  const [endingPrograms, setEndingPrograms] = React.useState([]);
  const [rev, setRev] = React.useState(null); // semanas por revisar: null = leyendo, false = no se pudo leer
  const revisadas = useRevisadas();
  // Avisa al menú para que el número de Inicio salga en cuanto se sabe.
  const leerRevision = ps => cbLoadRevision(ps).then(v => { setRev(v); window.dispatchEvent(new Event('cb-revisadas')); }).catch(() => setRev(false));
  React.useEffect(() => {
    const fromDate = CB.addDays(CB.TODAY, -6);
    window.CBS.listPatients(coachId).then(ps => {
      setPatients(ps);
      cbLoadCoachAlerts(ps || []).then(setAlerts).catch(() => {});
      leerRevision(ps || []);
      if (ps && ps.length) {
        Promise.all(ps.filter(p => p.status === 'active').map(p => window.CBS.listNutritionPlans(p.id).then(plans => {
          const active = plans.find(pl => pl.status === 'active');
          if (active && active.endDate && active.endDate < CB.TODAY) return {
            patient: p,
            plan: active
          };
          return null;
        }))).then(results => setExpiredPlans(results.filter(Boolean)));
        // Programa en su última semana o ya terminado
        window.CB_SUPA.from('programs').select('id, patient_id, start_date, weeks_total, name').eq('coach_id', coachId).eq('status', 'active').then(progs => {
          const ending = [];
          (progs.data || []).forEach(prog => {
            const patient = ps.find(x => x.id === prog.patient_id);
            if (patient && prog.start_date && prog.weeks_total) {
              const cw = Math.floor((new Date(CB.TODAY) - new Date(prog.start_date)) / 6048e5) + 1;
              const left = prog.weeks_total - cw;
              if (left <= 0) ending.push({
                patient,
                name: prog.name,
                weeksLeft: left
              });
            }
          });
          setEndingPrograms(ending);
        });
      }
    });
    window.CBS.countRecentSessions(coachId, fromDate).then(setWeekSessions);
    window.CBS.listMessageThreadsByCoach(coachId).then(setMsgs);
    window.CBS.listPendingCheckinsByCoach(coachId).then(setCheckins);
    window.CBS.listPendingSelfManaged(coachId).then(setSignups);
    window.CBS.listBilling(coachId).then(setBilling);
    window.CBS.weeklyActivitySummary(coachId, fromDate).then(setWeekSummary);
  }, [coachId]);
  if (patients === null) return cbE(CoachLoading, { title: "Inicio", label: "Admin · Dashboard" });
  const active = patients.filter(p => p.status === 'active');
  const nameOf = id => (patients.find(p => p.id === id) || {}).name || 'Paciente';
  const unreadMsgs = msgs.filter(m => m.sender_id !== coachId && !m.read);
  const unreadBy = {};
  unreadMsgs.forEach(m => (unreadBy[m.patient_id] = unreadBy[m.patient_id] || []).push(m));
  // Lo que ya dice su semana por revisar no se repite abajo.
  const fila = id => rev && rev.filas.find(f => f.patient.id === id), porRevisar = id => { const f = fila(id); return f && f.nivel && !cbYaRevisada(revisadas, f) ? f : null; };
  // Todo lo demás que espera algo de ti, en UNA lista y en orden de urgencia.
  const todo = [];
  if (cbSexoPorRevisar(patients).length) todo.push({ key: 'sexo', icon: 'persona', tone: 'amber', name: 'Tus clientes', text: 'Revisa quién es hombre: la ficha se abría sola en Femenino y eso le baja las calorías.', onClick: () => go('clientes') });
  const yaDicha = (id, x) => { const f = fila(id); return !!f && (x.semana <= f.semana || x.type === 'acwr' && !!porRevisar(id)); };
  alerts.forEach(a => a.alerts.filter(x => !yaDicha(a.patientId, x)).forEach((x, i) => todo.push({ key: 'al' + a.patientId + i, icon: 'alerta', tone: x.severity === 'high' ? 'red' : 'amber', name: a.patientName, text: x.text, onClick: () => go('clientes', a.patientId, 'entreno') })));
  signups.forEach(s => todo.push({ key: 'su' + s.id, icon: 'persona', tone: 'violet', name: s.name, text: 'Cuenta nueva por aprobar', onClick: () => go('seguimiento', null, 'cuentas') }));
  Object.keys(unreadBy).forEach(id => {
    const list = unreadBy[id], last = list[list.length - 1];
    todo.push({ key: 'ms' + id, icon: 'mensaje', tone: 'blue', name: nameOf(id), text: (list.length > 1 ? list.length + ' mensajes nuevos: ' : '') + '“' + last.body.slice(0, 80) + (last.body.length > 80 ? '…' : '') + '”', onClick: () => go('clientes', id, 'seguimiento', 'mensajes') });
  });
  checkins.filter(c => !(porRevisar(c.patient_id) || {}).checkin).forEach(c => todo.push({ key: 'ck' + c.id, icon: 'checkin', tone: 'blue', name: c.patients && c.patients.name || nameOf(c.patient_id), text: 'Check-in de la semana ' + c.week_number + ' por revisar', onClick: () => go('clientes', c.patient_id, 'seguimiento') }));
  endingPrograms.filter(({ patient }) => !(porRevisar(patient.id) || { motivos: [] }).motivos.some(m => m.clave === 'fin')).forEach(({ patient, name }) => todo.push({ key: 'pr' + patient.id, icon: 'entreno', tone: 'amber', name: patient.name, text: '“' + name + '” está en su última semana o ya terminó. Toca programar el siguiente bloque.', onClick: () => go('clientes', patient.id, 'entreno') }));
  expiredPlans.forEach(({ patient, plan }) => todo.push({ key: 'pl' + patient.id, icon: 'nutricion', tone: 'amber', name: patient.name, text: '“' + plan.name + '” venció el ' + CB.fmtDate(plan.endDate), onClick: () => go('clientes', patient.id, 'nutricion') }));
  billing.filter(b => b.status === 'active' && !b.manual_freeze && b.next_due_date && b.next_due_date < CB.TODAY).forEach(b => todo.push({ key: 'pa' + b.id, icon: 'pago', tone: 'amber', name: b.name, text: 'Pago vencido desde el ' + CB.fmtDate(b.next_due_date), onClick: () => go('facturacion') }));
  const tones = {
    red: [cbColors.red100, cbColors.red700], amber: [cbColors.amber100, cbColors.amber700], blue: [cbColors.blue100, cbColors.blue700],
    violet: [cbColors.violet100, cbColors.violet600], emerald: [cbColors.emerald50, cbColors.emerald700]
  };
  const LIMIT = 6;
  const shown = showAll ? todo : todo.slice(0, LIMIT);
  const rowBtn = { display: 'flex', width: '100%', alignItems: 'center', gap: 12, padding: '11px 0', border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: cbColors.zinc900 };
  const todoCard = cbE(Card, { style: { marginBottom: 16 } }, cbE(SectionTitle, {
    style: { marginBottom: 4 }, right: todo.length ? cbE("span", { style: { fontSize: 13, color: cbColors.zinc500 } }, todo.length === 1 ? '1 pendiente' : todo.length + ' pendientes') : null
  }, "Por atender"), !todo.length ? cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0 4px', color: cbColors.zinc600, fontSize: 14 } }, cbE(CbIcon, { name: 'ok', color: cbColors.ok600 }), "Todo al día. Nadie espera algo de ti.") : shown.map((t, i) => cbE("button", {
    key: t.key, type: 'button', onClick: t.onClick, style: { ...rowBtn, borderTop: i ? '1px solid ' + cbColors.zinc100 : 'none' }
  }, cbE("span", { style: { width: 36, height: 36, borderRadius: 11, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: tones[t.tone][0], color: tones[t.tone][1] } }, cbE(CbIcon, { name: t.icon, size: 18 })), cbE("span", { style: { flex: 1, minWidth: 0 } }, cbE("span", { style: { display: 'block', fontWeight: 700, fontSize: 14 } }, t.name), cbE("span", { style: { display: 'block', fontSize: 13, lineHeight: 1.4, color: cbColors.zinc600 } }, t.text)), cbE(CbIcon, { name: 'ir', size: 17, color: cbColors.zinc400 }))), todo.length > LIMIT ? cbE(Btn, { variant: 'ghost', size: 'sm', onClick: () => setShowAll(v => !v), style: { marginTop: 4, color: cbColors.emerald700 } }, showAll ? 'Ver menos' : 'Ver los ' + todo.length + ' pendientes') : null);
  // Una sola lista de clientes: antes eran dos (la tabla de 7 días y las tarjetas).
  const mark = (ok, applies, what) => cbE("span", {
    title: !applies ? what + ': no es parte de su servicio' : what + (ok ? ': sí' : ': sin registro'), role: 'img', 'aria-label': !applies ? what + ': no aplica' : what + (ok ? ': sí' : ': sin registro'),
    style: { width: 26, height: 26, borderRadius: 9999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', background: ok ? cbColors.ok100 : 'transparent', border: ok || !applies ? 'none' : '1.5px solid ' + cbColors.zinc300, color: ok ? cbColors.ok700 : cbColors.zinc400 }
  }, ok ? cbE(CbIcon, { name: 'ok', size: 15, width: 2.4 }) : applies ? null : '–');
  const cols = narrow ? 'minmax(0,1fr) 44px 44px 44px' : 'minmax(0,1fr) 90px 90px 90px 110px';
  const rank = { active: 0, paused: 1 };
  const sorted = patients.slice().sort((a, b) => (rank[a.status] ?? 2) - (rank[b.status] ?? 2) || a.name.localeCompare(b.name, 'es'));
  const headCell = (t, i) => cbE("div", { key: i, style: { fontSize: narrow ? 10.5 : 12, fontWeight: 600, color: cbColors.zinc500, textAlign: i ? 'center' : 'left' } }, t);
  const clientsCard = !patients.length ? cbE(Card, null, cbE(Empty, {
    icon: "clientes", title: "Aún no tienes clientes vinculados", sub: "Agrega un cliente desde la sección Clientes usando el correo con el que creó su cuenta."
  })) : cbE(Card, null, cbE(SectionTitle, { right: cbE("span", { style: { fontSize: 13, color: cbColors.zinc500 } }, active.length + ' activos de ' + patients.length + ' · ' + weekSessions + ' sesiones en 7 días') }, "Tus clientes"), cbE("div", {
    style: { display: 'grid', gridTemplateColumns: cols, gap: 6, paddingBottom: 8, borderBottom: '1px solid ' + cbColors.zinc200, alignItems: 'end' }
  }, ['Cliente', 'Entrenó', 'Check-in', narrow ? 'Comida' : 'Nutrición'].concat(narrow ? [] : ['Estatus']).map(headCell)), sorted.map(p => {
    const isActive = p.status === 'active', svc = p.services || 'ambos';
    return cbE("div", {
      key: p.id, role: 'button', tabIndex: 0, onClick: () => go('clientes', p.id), onKeyDown: e => e.key === 'Enter' && go('clientes', p.id),
      style: { display: 'grid', gridTemplateColumns: cols, gap: 6, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid ' + cbColors.zinc100, cursor: 'pointer' }
    }, cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 } }, cbE(Avatar, { text: cbInitials(p.name), size: 34, tone: p.sex === 'Masculino' ? 'violet' : 'emerald' }), cbE("div", { style: { minWidth: 0 } }, cbE("div", { style: { fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, p.name), cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, p.goal || p.email))), isActive && weekSummary ? [['Entrenó', weekSummary.trainedIds, svc !== 'nutricion'], ['Check-in', weekSummary.checkinIds, true], ['Nutrición', weekSummary.nutritionIds, svc !== 'entreno']].map(([w, ids, applies]) => cbE("div", { key: w, style: { textAlign: 'center' } }, mark(ids.has(p.id), applies, w))) : cbE("div", { style: { gridColumn: 'span 3', textAlign: 'center' } }, narrow && !isActive ? cbE(Badge, { tone: cbStatusTone(p.status) }, cbStatusLabel(p.status)) : null), narrow ? null : cbE("div", { style: { textAlign: 'center' } }, cbE(Badge, { tone: cbStatusTone(p.status) }, cbStatusLabel(p.status))));
  }), cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 12 } }, "Toca a un cliente para ver su ficha completa."));
  const today = new Date(CB.TODAY + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  return cbE("div", { "data-screen-label": "Admin · Dashboard" }, cbE(PageHead, {
    title: "Inicio", sub: today.charAt(0).toUpperCase() + today.slice(1)
  }), cbE(RevisionInicio, { rev, go, onReintentar: () => { setRev(null); cbTrainingCache = cbAlertsCache = cbRevCache = null; leerRevision(patients); } }), todoCard, clientsCard);
}

/* ── Clientes (lista + CRUD) ── */
/* ── Clientes (vinculación + ficha, sobre Supabase) ── */
function ClientForm({
  initial,
  coachId,
  onClose,
  onSaved
}) {
  const isNew = !initial.id;
  const [step, setStep] = React.useState(isNew ? 'buscar' : 'ficha'); // 'buscar' | 'ficha' | 'invitado'
  const [email, setEmail] = React.useState('');
  const [profile, setProfile] = React.useState(isNew ? null : {
    id: initial.id,
    full_name: initial.name,
    email: initial.email
  });
  const [err, setErr] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [faltaSexo, setFaltaSexo] = React.useState(0);
  const [f, setF] = React.useState(isNew ? {
    name: '',
    sex: '', // se elige siempre: antes abría en "Femenino" y un hombre podía quedarse así sin querer
    birth_date: '',
    height_cm: '',
    weight_kg: '',
    goal: 'Déficit moderado',
    activity_level: 'Moderado',
    status: 'active',
    notes: '',
    start_date: CB.TODAY,
    services: 'ambos',
    modality: 'presencial',
    pedirExpediente: false,
    foodPhotoAiEnabled: false
  } : {
    name: initial.name || '',
    sex: CB_SEXOS.includes(initial.sex) ? initial.sex : '',
    birth_date: initial.birth_date || '',
    height_cm: initial.height_cm || '',
    weight_kg: initial.weight_kg || '',
    goal: initial.goal || 'Déficit moderado',
    activity_level: initial.activity_level || 'Moderado',
    status: initial.status || 'active',
    notes: initial.notes || '',
    start_date: initial.start_date || CB.TODAY,
    services: initial.services || 'ambos',
    modality: initial.modality || 'presencial',
    pedirExpediente: !!initial.clinical_record_requested_at,
    foodPhotoAiEnabled: !!initial.food_photo_ai_enabled
  });
  const set = k => e => setF({
    ...f,
    [k]: e.target.value
  });
  const buscar = async () => {
    setErr('');
    setLoading(true);
    const res = await window.CBS.findPatientProfileByEmail(email);
    setLoading(false);
    if (res.error) {
      // No encontrado — ofrecer invitación
      if (res.error.includes('no encontrad') || res.error.includes('not found') || res.error.toLowerCase().includes('no existe')) {
        setStep('no_encontrado');
      } else {
        setErr(res.error);
      }
      return;
    }
    setProfile(res.profile);
    setStep('ficha');
  };
  const invitar = async () => {
    if (!email.trim()) return;
    setErr('');
    setLoading(true);
    const {
      error
    } = await window.CB_SUPA.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: window.location.href.split('#')[0]
      }
    });
    setLoading(false);
    if (error) {
      setErr('Error al enviar: ' + error.message);
      return;
    }
    setStep('invitado');
  };
  const invitarConExpediente = async () => {
    if (!email.trim()) return;
    setErr('');
    setLoading(true);
    const baseUrl = window.location.href.split('#')[0].split('?')[0];
    const {
      error
    } = await window.CB_SUPA.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: baseUrl + '?signup=coached'
      }
    });
    setLoading(false);
    if (error) {
      setErr('Error al enviar: ' + error.message);
      return;
    }
    setStep('invitado_expediente');
  };
  const save = async () => {
    setErr('');
    if (!f.sex) return setFaltaSexo(n => n + 1);
    setLoading(true);
    const ficha = {
      sex: f.sex,
      birth_date: f.birth_date || null,
      height_cm: parseFloat(f.height_cm) || null,
      weight_kg: parseFloat(f.weight_kg) || null,
      goal: f.goal,
      activity_level: f.activity_level,
      status: f.status,
      start_date: f.start_date,
      notes: f.notes,
      services: f.services || 'ambos',
      modality: f.modality || 'presencial',
      clinical_record_requested_at: f.pedirExpediente ? (initial.clinical_record_requested_at || new Date().toISOString()) : null,
      food_photo_ai_enabled: !!f.foodPhotoAiEnabled
    };
    const res = isNew ? await window.CBS.createPatient(profile.id, coachId, ficha) : await window.CBS.updatePatient(initial.id, ficha);
    if (!res.error && f.name && f.name.trim()) await window.CBS.setPatientName(isNew ? profile.id : initial.id, f.name.trim());
    setLoading(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    onSaved();
    onClose();
  };
  if (step === 'invitado') {
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Invitaci\xF3n enviada ",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(Btn, {
        onClick: onClose
      }, "Cerrar")
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'center',
        padding: '20px 0'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 40,
        marginBottom: 12
      }
    }, cbE(CbIcon, { name: 'mensaje', size: 16 })), /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 16,
        marginBottom: 8
      }
    }, "Correo enviado a ", email), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc500,
        lineHeight: 1.6
      }
    }, "Tu paciente recibir\xE1 un enlace para acceder a la app. En cuanto haga clic y entre, regresa aqu\xED y b\xFAscalo por correo para completar su ficha.")));
  }
  if (step === 'invitado_expediente') {
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Invitaci\xF3n enviada ",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(Btn, {
        onClick: onClose
      }, "Cerrar")
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'center',
        padding: '20px 0'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 40,
        marginBottom: 12
      }
    }, cbE(CbIcon, { name: 'checkin', size: 16 })), /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 16,
        marginBottom: 8
      }
    }, "Correo enviado a ", email), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc500,
        lineHeight: 1.6
      }
    }, "Tu paciente va a llenar su propia ficha y expediente inicial desde su celular. En cuanto termine, lo ver\xE1s en “Cuentas nuevas por aprobar” en tu panel para que lo revises y apruebes.")));
  }
  if (step === 'no_encontrado') {
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Paciente no encontrado",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
        variant: "outline",
        onClick: () => setStep('buscar')
      }, "\u2190 Volver"), /*#__PURE__*/React.createElement(Btn, {
        variant: "outline",
        onClick: invitar,
        disabled: loading
      }, loading ? 'Enviando…' : 'Yo le lleno los datos'), /*#__PURE__*/React.createElement(Btn, {
        onClick: invitarConExpediente,
        disabled: loading
      }, loading ? 'Enviando…' : 'Que llene su expediente'))
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc600,
        lineHeight: 1.6,
        marginBottom: 16
      }
    }, "No encontramos una cuenta con el correo ", /*#__PURE__*/React.createElement("b", null, email), "."), /*#__PURE__*/React.createElement("div", {
      style: {
        background: cbColors.emerald50,
        border: '1px solid ' + cbColors.emerald100,
        borderRadius: 12,
        padding: '14px 16px',
        fontSize: 13.5,
        color: cbColors.emerald900
      }
    }, /*#__PURE__*/React.createElement("b", null, "\xBFQuieres invitar a este paciente?"), /*#__PURE__*/React.createElement("br", null), "Le mandaremos un correo con un enlace para que acceda a la app. Una vez que entre, podr\xE1s buscarla aqu\xED y llenar su ficha."), err ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 12,
        background: cbColors.red100,
        color: cbColors.red700,
        fontSize: 13,
        padding: '9px 13px',
        borderRadius: 12
      }
    }, err) : null);
  }
  if (step === 'buscar') {
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Vincular paciente",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
        variant: "outline",
        onClick: onClose
      }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
        onClick: buscar,
        disabled: loading
      }, loading ? 'Buscando…' : 'Buscar'))
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        color: cbColors.zinc500,
        marginBottom: 14
      }
    }, "Escribe el correo del paciente. Si ya tiene cuenta la vinculamos al instante \u2014 si no, podemos enviarle una invitaci\xF3n por correo."), /*#__PURE__*/React.createElement(Field, {
      label: "Correo del paciente"
    }, /*#__PURE__*/React.createElement(TextInput, {
      value: email,
      onChange: e => setEmail(e.target.value),
      placeholder: "paciente@correo.com",
      onKeyDown: e => e.key === 'Enter' && buscar()
    })), err ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 12,
        background: cbColors.red100,
        color: cbColors.red700,
        fontSize: 13,
        padding: '9px 13px',
        borderRadius: 12
      }
    }, err) : null);
  }
  return /*#__PURE__*/React.createElement(Modal, {
    title: isNew ? 'Ficha de ' + (profile.full_name || profile.email) : 'Editar cliente',
    onClose: onClose,
    width: 620,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: loading
    }, loading ? 'Guardando…' : isNew ? 'Crear ficha' : 'Guardar cambios'))
  }, isNew ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 14,
      fontSize: 13,
      color: cbColors.zinc500
    }
  }, "Cuenta encontrada: ", /*#__PURE__*/React.createElement("b", null, profile.full_name || profile.email), " (", profile.email, ")") : null, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre completo"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: f.name,
    onChange: set('name'),
    placeholder: "Como quieres que aparezca en su app"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
      gap: 14
    }
  }, cbE("div", { style: { gridColumn: '1/-1' } }, cbE(ElegirSexo, {
    value: f.sex, onChange: sex => setF({ ...f, sex }), falta: faltaSexo
  }), !isNew && f.sex && CB_SEXOS.includes(initial.sex) && f.sex !== initial.sex && f.services !== 'entreno' ? cbE("div", {
    role: 'status', style: { fontSize: 12.5, lineHeight: 1.45, color: cbColors.zinc600, marginTop: 6 }
  }, "Si ya tiene un plan de nutrición, no cambia solo. Ábrelo y la calculadora te dice cuánto cambian sus calorías.") : null), /*#__PURE__*/React.createElement(Field, {
    label: "Fecha de inicio"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: f.start_date,
    onChange: set('start_date')
  })), /*#__PURE__*/React.createElement(Field, {
    label: 'Fecha de nacimiento' + (CB.ageFrom(f.birth_date) != null ? ' · ' + CB.ageFrom(f.birth_date) + ' años' : '')
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: f.birth_date || '',
    onChange: set('birth_date')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Estatura (cm)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: f.height_cm,
    onChange: set('height_cm')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Peso actual (kg)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    step: "0.1",
    value: f.weight_kg,
    onChange: set('weight_kg')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Nivel de actividad"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Sedentario', 'Ligero', 'Moderado', 'Alto', 'Muy activo'],
    value: f.activity_level,
    onChange: set('activity_level')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Objetivo"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Déficit leve', 'Déficit moderado', 'Déficit agresivo', 'Mantenimiento', 'Recomposición', 'Ganancia muscular'],
    value: f.goal,
    onChange: set('goal')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Servicio contratado"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['ambos', 'Nutrición + Entrenamiento'], ['nutricion', 'Solo nutrición'], ['entreno', 'Solo entrenamiento']],
    value: f.services || 'ambos',
    onChange: set('services')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Estatus"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['active', 'Activa'], ['paused', 'En pausa'], ['archived', 'Archivada']],
    value: f.status,
    onChange: set('status')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Notas (lesiones, contexto, preferencias)",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextArea, {
    value: f.notes,
    onChange: set('notes')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Modalidad",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10
    }
  }, [['presencial', 'Presencial'], ['online', 'Online']].map(([m, lbl]) => /*#__PURE__*/React.createElement("button", {
    key: m,
    type: "button",
    onClick: () => setF({
      ...f,
      modality: m,
      pedirExpediente: m === 'online' ? f.pedirExpediente : false
    }),
    style: {
      flex: 1,
      cursor: 'pointer',
      fontFamily: 'inherit',
      border: '2px solid ' + (f.modality === m ? cbColors.emerald500 : cbColors.zinc200),
      background: f.modality === m ? cbColors.emerald50 : cbColors.cardBg,
      borderRadius: 12,
      padding: '9px 10px',
      fontWeight: 700,
      fontSize: 13,
      color: f.modality === m ? cbColors.emerald700 : cbColors.zinc700
    }
  }, lbl)))), f.modality === 'online' ? /*#__PURE__*/React.createElement(Field, {
    label: "",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("label", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      cursor: 'pointer',
      fontSize: 13,
      color: cbColors.zinc700
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: !!f.pedirExpediente,
    onChange: e => setF({
      ...f,
      pedirExpediente: e.target.checked
    })
  }), "Pedir que llene su expediente la próxima vez que abra la app"), initial.clinical_record_submitted_at ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.ok700,
      marginTop: 6
    }
  }, "Ya lo llenó el ", CB.fmtDate(initial.clinical_record_submitted_at.slice(0, 10))) : f.pedirExpediente ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400,
      marginTop: 6
    }
  }, "Aún no lo ha llenado -- le va a salir la próxima vez que abra la app.") : null) : null), /*#__PURE__*/React.createElement(Field, {
    label: "",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("label", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      cursor: 'pointer',
      fontSize: 13,
      color: cbColors.zinc700
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: !!f.foodPhotoAiEnabled,
    onChange: e => setF({
      ...f,
      foodPhotoAiEnabled: e.target.checked
    })
  }), "Puede registrar comida con foto usando IA"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400,
      marginTop: 6
    }
  }, "Apagado por default -- cada foto que analiza cuesta dinero real. Act\xEDvalo solo para pacientes con quien ya validaste que lo van a usar.")), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null);
}
/* ── ¿Quién de ellos es hombre? ──
   Hasta la v45 la ficha nueva abría en "Femenino", y como mujer la calculadora da menos calorías. Un "Femenino" guardado puede ser
   real o haberse quedado así sin querer, y eso solo lo sabe el coach: aquí toca a los hombres. No mueve ningún plan: los que cambia y
   tienen plan quedan en lista hasta que los abre. Se recuerda en este navegador: sin guardar = falta revisar, [ids] = planes por
   abrir, [] = terminado. */
const cbSexoPlanes = () => { try { const l = JSON.parse(localStorage.getItem('cb_sexo_planes')); return Array.isArray(l) ? l : null; } catch (e) { return null; } };
const cbSexoPorRevisar = clientes => cbSexoPlanes() ? [] : (clientes || []).filter(c => c.sex === 'Femenino');
function RevisarSexo({ clientes, plans, go, onCambio }) {
  const [porAbrir, setPorAbrir] = React.useState(cbSexoPlanes);
  const [hombres, setHombres] = React.useState([]);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const recordar = ids => { setPorAbrir(ids); try { localStorage.setItem('cb_sexo_planes', JSON.stringify(ids)); } catch (e) {} };
  const orden = { active: 0, paused: 1 }, lista = (porAbrir ? clientes.filter(c => porAbrir.includes(c.id)) : clientes.filter(c => c.sex === 'Femenino'))
    .sort((a, b) => (orden[a.status] ?? 2) - (orden[b.status] ?? 2) || a.name.localeCompare(b.name, 'es'));
  const marcados = lista.filter(c => hombres.includes(c.id)).map(c => c.id);
  if (!lista.length) return null;
  const guardar = async () => {
    setBusy(true);
    setErr('');
    const res = await Promise.all(marcados.map(id => window.CBS.updatePatient(id, { sex: 'Masculino' })));
    setBusy(false);
    // Si uno no se guardó, todos siguen marcados: volver a tocar el botón no repite ni cambia nada de más.
    if (res.some(r => r.error)) return setErr('No se guardaron todos. Revisa tu conexión y vuelve a tocar el botón.');
    recordar(marcados.filter(id => (!plans || plans[id]) && (clientes.find(c => c.id === id).services || 'ambos') !== 'entreno'));
    onCambio();
  };
  const nombre = (c, on, onClick, icon) => cbE("button", {
    key: c.id, type: 'button', className: 'cb-btn', title: c.email, 'aria-pressed': porAbrir ? undefined : on, disabled: busy, onClick,
    style: { display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 38, padding: '0 14px', borderRadius: 9999, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, border: '1px solid ' + (on ? cbColors.sel : cbColors.zinc300), background: on ? cbColors.sel : cbColors.cardBg, color: on ? '#fff' : cbColors.zinc700 }
  }, on ? cbE(CbIcon, { name: 'ok', size: 15, width: 2.4 }) : null, c.name === '(sin nombre)' ? c.email || c.name : c.name, icon ? cbE(CbIcon, { name: icon, size: 15 }) : null);
  return cbE(Card, { style: { marginBottom: 16, border: '1px solid ' + cbColors.amber300 } }, cbE(SectionTitle, { style: { marginBottom: 4 } }, porAbrir ? 'Falta revisar sus calorías' : '¿Quién de ellos es hombre?'),
    cbE("div", { style: { fontSize: 13.5, lineHeight: 1.5, color: cbColors.zinc600, maxWidth: 720 } }, porAbrir ? 'Ya dicen Masculino, pero su plan sigue con las calorías de antes. Abre cada uno en Editar y la calculadora te dice cuánto cambia.'
      : 'La ficha nueva se abría sola en Femenino, y a un hombre eso le baja las calorías. Estos clientes dicen Femenino: toca a los que son hombres. Sus planes no cambian solos.'),
    cbE("div", { role: 'group', 'aria-label': porAbrir ? 'Planes por revisar' : 'Clientes que dicen Femenino', style: { display: 'flex', flexWrap: 'wrap', gap: 8, margin: '12px 0' } }, lista.map(c => porAbrir
      ? nombre(c, false, () => { recordar(porAbrir.filter(id => id !== c.id)); go('clientes', c.id, 'nutricion'); }, 'ir')
      : nombre(c, hombres.includes(c.id), () => setHombres(h => h.includes(c.id) ? h.filter(id => id !== c.id) : [...h, c.id])))),
    err ? cbE("div", { role: 'alert', style: { fontSize: 13, color: cbColors.red700, marginBottom: 10 } }, err) : null,
    porAbrir ? cbE(Btn, { size: 'sm', variant: 'ghost', onClick: () => recordar([]) }, 'Quitar este aviso')
      : cbE(Btn, { disabled: busy, onClick: guardar }, busy ? 'Guardando…' : !marcados.length ? 'Ninguno, todas son mujeres' : marcados.length === 1 ? 'Guardar: 1 es hombre' : 'Guardar: ' + marcados.length + ' son hombres'));
}
function AdmClientes({
  go,
  refresh,
  coachId
}) {
  const [rows, setRows] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [confirm, setConfirm] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const load = async () => {
    const r = await window.CBS.listPatients(coachId);
    setRows(r);
  };
  React.useEffect(() => {
    load();
  }, [coachId]);
  const saved = () => {
    load();
    refresh();
  };
  const del = async c => {
    setBusy(true);
    await window.CBS.deletePatient(c.id);
    setBusy(false);
    setConfirm(null);
    load();
    refresh();
  };
  const narrow = useCoachNarrow();
  const [filter, setFilter] = React.useState('todos');
  // Plan y programa ACTIVOS de cada paciente. null = aún no llega o falló (se muestra "—",
  // nunca "sin plan" si no estamos seguros).
  const [plans, setPlans] = React.useState(null);
  const [programs, setPrograms] = React.useState(null);
  React.useEffect(() => {
    const byPatient = rows => {
      const o = {};
      rows.forEach(r => { if (!o[r.patient_id]) o[r.patient_id] = r; });
      return o;
    };
    window.CB_SUPA.from('nutrition_plans').select('patient_id, name, end_date').eq('coach_id', coachId).eq('status', 'active').then(({ data, error }) => { if (!error) setPlans(byPatient(data || [])); });
    window.CB_SUPA.from('programs').select('patient_id, name, goal, start_date, weeks_total, created_at').eq('coach_id', coachId).eq('status', 'active').order('created_at', { ascending: false }).then(({ data, error }) => { if (!error) setPrograms(byPatient(data || [])); });
  }, [coachId]);
  const groupOf = c => c.status === 'active' ? 'activos' : c.status === 'paused' ? 'pausa' : 'archivados';
  const countOf = g => (rows || []).filter(c => groupOf(c) === g).length;
  const rowsFiltered = (rows || []).filter(c => filter === 'todos' || groupOf(c) === filter).filter(c => !search || (c.name || '').toLowerCase().includes(search.toLowerCase()) || (c.email || '').toLowerCase().includes(search.toLowerCase()));
  const none = t => cbE("span", { style: { color: cbColors.zinc500 } }, t);
  const programCell = c => {
    if ((c.services || 'ambos') === 'nutricion') return none('No aplica');
    if (!programs) return none('—');
    const p = programs[c.id];
    if (!p) return none('Sin programa');
    const w = cbProgramWeek(p.start_date, p.weeks_total);
    return cbE("div", null, cbE("div", { style: { fontWeight: 600 } }, p.name), cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500 } }, cbPerfil(p.goal).nombre), w ? cbE("div", { style: { fontSize: 12.5, color: w.over ? cbColors.amber700 : cbColors.zinc500 } }, w.over ? 'Terminado' : 'Semana ' + w.week + ' de ' + p.weeks_total) : null);
  };
  const planCell = c => {
    if ((c.services || 'ambos') === 'entreno') return none('No aplica');
    if (!plans) return none('—');
    const p = plans[c.id];
    if (!p) return none('Sin plan');
    const old = p.end_date && p.end_date < CB.TODAY;
    return cbE("div", null, cbE("div", { style: { fontWeight: 600 } }, p.name), p.end_date ? cbE("div", { style: { fontSize: 12.5, color: old ? cbColors.amber700 : cbColors.zinc500 } }, old ? 'Venció el ' : 'Hasta el ', CB.fmtDate(p.end_date)) : null);
  };
  const who = c => cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 } }, cbE(Avatar, { text: cbInitials(c.name), size: 38, tone: c.sex === 'Masculino' ? 'violet' : 'emerald' }), cbE("div", { style: { minWidth: 0 } }, cbE("div", { style: { fontWeight: 700, fontSize: 14 } }, c.name), cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500, overflow: 'hidden', textOverflow: 'ellipsis' } }, c.email)));
  const actions = c => cbE("div", { style: { display: 'flex', gap: 6, alignItems: 'center' }, onClick: e => e.stopPropagation() }, cbE(Btn, { size: "sm", variant: "outline", onClick: () => setForm(c) }, "Editar"), cbE(CoachIconBtn, { icon: 'borrar', size: 34, title: 'Eliminar a ' + c.name, onClick: () => setConfirm(c) }));
  const status = c => cbE(Badge, { tone: cbStatusTone(c.status), dot: true }, cbStatusLabel(c.status));
  const td = { padding: '12px 14px', borderBottom: '1px solid ' + cbColors.zinc100, verticalAlign: 'middle' };
  const lbl = (t, v) => cbE("div", { style: { minWidth: 0 } }, cbE("div", { style: { fontSize: 12, color: cbColors.zinc500, marginBottom: 2 } }, t), v);
  const body = rows === null ? cbE(Card, null, cbE("div", { style: { padding: 28, textAlign: 'center', color: cbColors.zinc500, fontSize: 13.5 } }, "Cargando…")) : !rows.length ? cbE(Card, null, cbE("div", { style: { padding: 28, textAlign: 'center', color: cbColors.zinc500, fontSize: 13.5 } }, "Aún no tienes pacientes vinculados. Usa ", cbE("b", null, "+ Nuevo paciente"), " para empezar.")) : !rowsFiltered.length ? cbE(Card, null, cbE("div", { style: { padding: 20, textAlign: 'center', color: cbColors.zinc500, fontSize: 13.5 } }, "Nadie coincide con esa búsqueda.")) : narrow ? cbE("div", { style: { display: 'grid', gap: 10 } }, rowsFiltered.map(c => cbE(Card, { key: c.id, pad: 14, onClick: () => go('clientes', c.id) }, cbE("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' } }, who(c), status(c)), cbE("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13, margin: '12px 0' } }, lbl('Programa', programCell(c)), lbl('Plan', planCell(c)), lbl('Objetivo', c.goal || '—'), lbl('Inicio', CB.fmtDate(c.start_date))), actions(c)))) : cbE(Card, { pad: 0 }, cbE("div", { style: { overflowX: 'auto' } }, cbE("table", { style: { width: '100%', borderCollapse: 'collapse', fontSize: 13.5 } }, cbE("thead", null, cbE("tr", null, ['Cliente', 'Objetivo', 'Programa', 'Plan', 'Inicio', 'Estatus', ''].map(t => cbE("th", { key: t, style: { textAlign: 'left', padding: '13px 14px', fontSize: 12.5, fontWeight: 600, color: cbColors.zinc500, borderBottom: '1px solid ' + cbColors.zinc200 } }, t)))), cbE("tbody", null, rowsFiltered.map(c => cbE("tr", {
    key: c.id, style: { cursor: 'pointer' }, onClick: () => go('clientes', c.id), onMouseEnter: e => e.currentTarget.style.background = cbColors.zinc50, onMouseLeave: e => e.currentTarget.style.background = 'transparent'
  }, cbE("td", { style: td }, who(c)), cbE("td", { style: td }, c.goal), cbE("td", { style: td }, programCell(c)), cbE("td", { style: td }, planCell(c)), cbE("td", { style: { ...td, color: cbColors.zinc500, whiteSpace: 'nowrap' } }, CB.fmtDate(c.start_date)), cbE("td", { style: td }, status(c)), cbE("td", { style: td }, actions(c))))))));
  return cbE("div", {
    "data-screen-label": "Admin · Clientes"
  }, cbE(PageHead, {
    title: "Clientes",
    sub: "Vincula y administra los expedientes de tus pacientes",
    right: cbE(Btn, { onClick: () => setForm({}) }, "+ Nuevo paciente")
  }), rows ? cbE(RevisarSexo, { clientes: rows, plans, go, onCambio: saved }) : null, cbE("div", { style: { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 } }, cbE(TextInput, {
    value: search, onChange: e => setSearch(e.target.value), placeholder: "Buscar por nombre o correo…", style: { maxWidth: narrow ? '100%' : 300 }
  }), cbE(CoachTabs, { active: filter, onChange: setFilter, tabs: [['todos', 'Todos', (rows || []).length], ['activos', 'Activos', countOf('activos')], ['pausa', 'En pausa', countOf('pausa')], ['archivados', 'Archivados', countOf('archivados')]].map(([id, label, count]) => ({ id, label, count })) })), body, form ? /*#__PURE__*/React.createElement(ClientForm, {
    initial: form,
    coachId: coachId,
    onClose: () => setForm(null),
    onSaved: saved
  }) : null, confirm ? /*#__PURE__*/React.createElement(Modal, {
    title: "Eliminar cliente",
    onClose: () => setConfirm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setConfirm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      variant: "danger",
      onClick: () => del(confirm),
      disabled: busy
    }, busy ? 'Eliminando…' : 'Eliminar definitivamente'))
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 14,
      color: cbColors.zinc600
    }
  }, "\xBFEliminar a ", /*#__PURE__*/React.createElement("b", null, confirm.name), " y su ficha? Esta acci\xF3n no se puede deshacer. Si solo quieres pausar el seguimiento, usa ", /*#__PURE__*/React.createElement("b", null, "Editar \u2192 Estatus \u2192 Archivada"), ".")) : null);
}

/* ── Constructor de menús (manual, desde alimentos) ── */
function MenuBuilder({
  initial,
  catalogo: delPadre,
  onClose,
  onSaved,
  planEq
}) {
  const propio = useCatalogoAlimentos([], !delPadre);
  const catalogo = delPadre || propio;
  const [m, setM] = React.useState(() => initial && initial.id ? {
    id: initial.id,
    name: initial.name,
    slot: initial.slot,
    dishType: initial.dish_type || null,
    imageUrl: initial.image_url || '',
    items: (initial.items || []).map(it => ({
      foodId: it.foodId,
      qty: it.qty
    }))
  } : {
    name: '',
    slot: 'Comida',
    dishType: null,
    imageUrl: '',
    items: []
  });
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [uploadingImg, setUploadingImg] = React.useState(false);
  // Filtro de grupo + búsqueda por renglón de ingrediente (uno independiente por
  // índice, ya que cada renglón elige un alimento distinto) -- mismo patrón que el
  // filtro "Grupo:" del selector de ejercicios, para no mostrar los 204 alimentos
  // de un jalón cada vez.
  const [itemFilters, setItemFilters] = React.useState({});
  const imgFileRef = React.useRef(null);
  const uploadImage = e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploadingImg(true);
    const menuId = m.id || window.CBS._newId('m'); // si aún no se ha guardado, generamos su id ahora para que la foto quede ligada
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 600 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(async blob => {
        const res = await window.CBS.uploadMenuImage(menuId, blob);
        setUploadingImg(false);
        if (res.error) {
          setErr('Error al subir la foto: ' + res.error);
          return;
        }
        setM(prev => ({
          ...prev,
          id: menuId,
          imageUrl: res.url
        }));
      }, 'image/jpeg', 0.85);
    };
    img.src = URL.createObjectURL(file);
    e.target.value = '';
  };
  // Los alimentos que el menú ya trae se conocen desde antes, aunque el catálogo siga cargando.
  const safefoods = React.useMemo(() => catalogo.suyos && catalogo.foods ? cbUnirAlimentos((initial && initial.items || []).filter(it => it.food).map(it => ({ ...it.food, id: it.foodId })), catalogo.foods) : [], [catalogo.foods, catalogo.suyos]);
  if (!safefoods.length) return /*#__PURE__*/React.createElement(Modal, {
    title: "Nuevo men\xFA",
    onClose: onClose,
    footer: /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose
    }, "Cerrar")
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, /*#__PURE__*/React.createElement(AvisoCatalogo, {
    catalogo: catalogo,
    style: { justifyContent: 'center', fontSize: 14 }
  })));
  const foodMacro = (foodId, qty) => {
    const f = CB.byId(safefoods, foodId);
    if (!f) return {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    };
    const k = (parseFloat(qty) || 0) / 100;
    return {
      kcal: Math.round(f.kcal * k),
      protein: Math.round(f.protein * k * 10) / 10,
      carbs: Math.round(f.carbs * k * 10) / 10,
      fat: Math.round(f.fat * k * 10) / 10
    };
  };
  const tot = m.items.reduce((a, it) => {
    const mm = foodMacro(it.foodId, it.qty);
    a.kcal += mm.kcal;
    a.protein += mm.protein;
    a.carbs += mm.carbs;
    a.fat += mm.fat;
    return a;
  }, {
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });

  // ── Porciones por grupo de los alimentos del menú (gramos entre lo que pesa 1 equivalente) ──
  const EQ_LABELS = {
    carbohidrato: ['Carbohidrato', cbColors.amber700],
    proteina: ['Proteína', '#2563EB'],
    lacteo: ['Lácteo', cbColors.violet600],
    grasa: ['Grasa', cbColors.ok600],
    verdura: ['Verdura', '#16A34A'],
    fruta: ['Fruta', '#EA580C'],
    azucar: ['Azúcar', '#DB2777']
  };
  const round5 = v => Math.round(v * 2) / 2;
  const groupPortions = {};
  m.items.forEach(it => {
    const f = CB.byId(safefoods, it.foodId);
    const uno = cbGramosEquivalente(f);
    if (uno && EQ_LABELS[f.category]) {
      groupPortions[f.category] = (groupPortions[f.category] || 0) + (parseFloat(it.qty) || 0) / uno;
    }
  });
  const targetEq = planEq ? planEq[m.slot] || null : null;
  const eqKeys = Object.keys(EQ_LABELS).filter(k => (groupPortions[k] || 0) > 0 || targetEq && parseFloat(targetEq[k]) > 0);
  const missing = [];
  if (targetEq) eqKeys.forEach(k => {
    const goal = parseFloat(targetEq[k]) || 0;
    const got = round5(groupPortions[k] || 0);
    if (goal - got >= 0.5) missing.push(`${round5(goal - got)} de ${EQ_LABELS[k][0]}`);
  });
  const addItem = () => setM({
    ...m,
    items: [...m.items, {
      foodId: safefoods[0].id,
      qty: 100
    }]
  });
  const setItem = (i, patch) => setM({
    ...m,
    items: m.items.map((x, j) => j === i ? {
      ...x,
      ...patch
    } : x)
  });
  const delItem = i => {
    setM({
      ...m,
      items: m.items.filter((_, j) => j !== i)
    });
    // itemFilters está indexado por posición -- al borrar un renglón, los de más
    // adelante recorren un lugar, así que hay que recorrer sus filtros también o
    // quedarían mostrando el filtro del renglón equivocado.
    setItemFilters(prev => {
      const next = {};
      Object.keys(prev).forEach(k => {
        const idx = parseInt(k, 10);
        if (idx < i) next[idx] = prev[k];
        else if (idx > i) next[idx - 1] = prev[k];
      });
      return next;
    });
  };
  const save = async () => {
    if (!m.name.trim()) return setErr('Ponle nombre al menú');
    if (!m.items.length) return setErr('Agrega al menos un alimento');
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveMenu({
      id: m.id,
      name: m.name.trim(),
      slot: m.slot,
      dishType: m.dishType,
      imageUrl: m.imageUrl ? m.imageUrl.trim() : '',
      items: m.items
    });
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    onSaved && onSaved();
    onClose();
  };
  const FOOD_GROUP_LABELS = { carbohidrato: 'Carbohidratos', proteina: 'Proteínas', grasa: 'Grasas', verdura: 'Verduras', fruta: 'Frutas', lacteo: 'Lácteos', azucar: 'Azúcares', otro: 'Otros' };
  const foodGroups = [...new Set(safefoods.map(f => f.category))].filter(Boolean).sort();
  const filterFor = i => itemFilters[i] || { category: '', q: '' };
  const setFilterFor = (i, patch) => setItemFilters(prev => ({ ...prev, [i]: { ...filterFor(i), ...patch } }));
  const toOpt = f => [f.id, f.name + ' (' + f.kcal + ' kcal/100' + f.base_unit + ')'];
  // 2026-10-11: el catálogo real pasó de ~204 a más de 8,000 alimentos
  // (importación USDA, 2026-09-13: usda_fdc_id NOT NULL; los 212 de siempre,
  // capturados a mano, tienen usda_fdc_id NULL). El primer arreglo solo topaba
  // a 200 ordenando alfabético -- en grupos grandes (proteína: 3,046) eso
  // cortaba la lista antes de llegar a varios alimentos de siempre, según
  // dónde cayeran alfabéticamente. Ahora: sin buscar, el filtro de grupo solo
  // muestra los de siempre (≤212 en total, nunca hace falta topar); los
  // 8,000+ de USDA (duplicados casi idénticos entre sí, pensados para datos de
  // micronutrientes) solo entran si escribes algo, y ahí sí con tope y con lo
  // que coincide exacto o empieza igual que lo escrito primero.
  const FOOD_OPTIONS_CAP = 200;
  const foodOptsFor = i => {
    const { category, q } = filterFor(i);
    const ql = q.trim().toLowerCase();
    const rank = name => {
      const n = name.toLowerCase();
      if (n === ql) return 0;
      if (n.startsWith(ql)) return 1;
      return 2;
    };
    const byGroup = safefoods.filter(f => !category || f.category === category);
    const matches = ql
      ? byGroup
          .filter(f => f.name.toLowerCase().includes(ql))
          .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name, 'es'))
          .slice(0, FOOD_OPTIONS_CAP)
      : byGroup
          .filter(f => f.usda_fdc_id == null)
          .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const currentId = m.items[i] && m.items[i].foodId;
    if (currentId && !matches.some(f => f.id === currentId)) {
      // El alimento ya elegido en este renglón no siempre cae dentro del filtro
      // activo -- lo dejamos primero para que el <select> nunca quede "en blanco".
      const current = CB.byId(safefoods, currentId);
      if (current) return [current, ...matches].map(toOpt);
    }
    return matches.map(toOpt);
  };
  return /*#__PURE__*/React.createElement(Modal, {
    title: m.id ? 'Editar menú' : 'Nuevo menú (manual)',
    width: 680,
    onClose: onClose,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: busy
    }, busy ? 'Guardando…' : 'Guardar menú'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '2fr 1fr',
      gap: 12,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre del men\xFA"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: m.name,
    onChange: e => setM({
      ...m,
      name: e.target.value
    }),
    placeholder: "Ej. Bowl de pollo y arroz"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Tiempo de comida"
  }, /*#__PURE__*/React.createElement(Select, {
    value: m.slot,
    onChange: e => setM({
      ...m,
      slot: e.target.value
    }),
    options: ['Desayuno', 'Comida', 'Colación', 'Cena']
  }))), /*#__PURE__*/React.createElement(Field, {
    label: "Foto real del platillo",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      alignItems: 'center',
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "secondary",
    onClick: () => imgFileRef.current.click(),
    disabled: uploadingImg,
    type: "button"
  }, uploadingImg ? 'Subiendo…' : 'Subir foto'), /*#__PURE__*/React.createElement("input", {
    ref: imgFileRef,
    type: "file",
    accept: "image/*",
    onChange: uploadImage,
    style: {
      display: 'none'
    }
  }), m.imageUrl ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: m.imageUrl,
    alt: "",
    style: {
      width: 56,
      height: 56,
      borderRadius: 10,
      objectFit: 'cover',
      border: '1px solid ' + cbColors.zinc200,
      flexShrink: 0
    },
    onError: e => {
      e.target.style.display = 'none';
    },
    onLoad: e => {
      e.target.style.display = 'block';
    }
  }), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setM({
      ...m,
      imageUrl: ''
    }),
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      cursor: 'pointer',
      fontSize: 12
    }
  }, "\u2715 Quitar")) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: m.imageUrl || '',
    onChange: e => setM({
      ...m,
      imageUrl: e.target.value
    }),
    placeholder: "\u2026o pega el link de una foto que ya tengas en internet"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 6
    }
  }, "La foto se guarda en tu propio almacenamiento \u2014 nunca se rompe. Si la dejas vac\xEDa, se usa un \xEDcono gen\xE9rico.")), /*#__PURE__*/React.createElement(Field, {
    label: "Ilustraci\xF3n de respaldo (si no hay foto)",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 8
    }
  }, DISH_TYPES.map(dt => /*#__PURE__*/React.createElement("button", {
    key: dt.key,
    type: "button",
    onClick: () => setM({
      ...m,
      dishType: m.dishType === dt.key ? null : dt.key
    }),
    title: dt.label,
    style: {
      border: '2px solid ' + (m.dishType === dt.key ? cbColors.emerald500 : cbColors.zinc200),
      background: m.dishType === dt.key ? cbColors.emerald50 : cbColors.cardBg,
      borderRadius: 10,
      padding: '6px 10px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 18
    }
  }, dt.emoji), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11.5,
      fontWeight: 600,
      color: m.dishType === dt.key ? cbColors.emerald700 : cbColors.zinc500
    }
  }, dt.label)))), !m.dishType ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 6
    }
  }, "Sin elegir, se asigna una autom\xE1ticamente seg\xFAn el nombre del men\xFA.") : null), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, m.items.map((it, i) => {
    const mm = foodMacro(it.foodId, it.qty);
    const f = CB.byId(safefoods, it.foodId);
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 92px auto',
        gap: 8,
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 4
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4
      }
    }, /*#__PURE__*/React.createElement(Select, {
      value: filterFor(i).category,
      onChange: e => setFilterFor(i, { category: e.target.value }),
      options: [['', 'Todos los grupos'], ...foodGroups.map(g => [g, FOOD_GROUP_LABELS[g] || g])],
      style: { flex: 1, fontSize: 12 }
    }), /*#__PURE__*/React.createElement(TextInput, {
      value: filterFor(i).q,
      onChange: e => setFilterFor(i, { q: e.target.value }),
      placeholder: 'Buscar…',
      style: { flex: 1, fontSize: 12 }
    })), /*#__PURE__*/React.createElement(Select, {
      value: it.foodId,
      onChange: e => setItem(i, {
        foodId: e.target.value
      }),
      options: foodOptsFor(i)
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 4
      }
    }, /*#__PURE__*/React.createElement(NumInput, {
      value: it.qty,
      onChange: e => setItem(i, {
        qty: e.target.value
      }),
      style: {
        textAlign: 'right'
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400
      }
    }, f ? f.base_unit : 'g')), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500,
        whiteSpace: 'nowrap',
        width: 130,
        textAlign: 'right'
      }
    }, mm.kcal, " kcal \xB7 P", mm.protein, " C", mm.carbs, " G", mm.fat), /*#__PURE__*/React.createElement("button", {
      onClick: () => delItem(i),
      style: {
        border: 'none',
        background: cbColors.zinc100,
        borderRadius: 9999,
        width: 26,
        height: 26,
        cursor: 'pointer',
        color: cbColors.zinc500
      }
    }, "\u2715")));
  })), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "secondary",
    onClick: addItem,
    style: {
      marginTop: 10
    }
  }, "+ A\xF1adir alimento"), /*#__PURE__*/React.createElement(AvisoCatalogo, {
    catalogo: catalogo
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      background: cbColors.emerald50,
      borderRadius: 12,
      padding: '12px 16px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 700,
      color: cbColors.emerald700
    }
  }, "Total del men\xFA"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13.5,
      fontWeight: 700
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.kcal
    }
  }, tot.kcal, " kcal"), " \xB7 ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.protein
    }
  }, "P ", Math.round(tot.protein)), " \xB7 ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.carbs
    }
  }, "C ", Math.round(tot.carbs)), " \xB7 ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.fat
    }
  }, "G ", Math.round(tot.fat)))), eqKeys.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
      marginBottom: 6
    }
  }, "Porciones del men\xFA", targetEq ? ' vs objetivo de ' + m.slot : ''), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 6
    }
  }, eqKeys.map(k => {
    const got = round5(groupPortions[k] || 0);
    const goal = targetEq ? parseFloat(targetEq[k]) || 0 : null;
    const state = goal === null ? 'info' : got >= goal - 0.24 && got <= goal + 0.5 ? 'ok' : got < goal ? 'low' : 'over';
    const bg = state === 'ok' ? '#DCFCE7' : state === 'low' ? cbColors.amber100 : state === 'over' ? cbColors.red100 : cbColors.zinc100;
    const fg = state === 'ok' ? '#166534' : state === 'low' ? cbColors.amber700 : state === 'over' ? cbColors.red700 : cbColors.zinc600;
    return /*#__PURE__*/React.createElement("span", {
      key: k,
      style: {
        fontSize: 12,
        fontWeight: 700,
        background: bg,
        color: fg,
        borderRadius: 8,
        padding: '4px 10px'
      }
    }, EQ_LABELS[k][0], " ", got, goal !== null ? '/' + goal : '');
  })), missing.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.amber700,
      marginTop: 7,
      fontWeight: 600
    }
  }, "Porciones faltantes para cuadrar ", m.slot, ": ", missing.join(', '), ".") : targetEq ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: '#166534',
      marginTop: 7,
      fontWeight: 600
    }
  }, "\u2713 El men\xFA cuadra con las porciones de ", m.slot, ".") : null) : null, err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null);
}

// "Generar varias recetas con IA" -- amplía el catálogo de menús de un jalón
// (sin ningún paciente de por medio): el coach escribe una lista de
// platillos y define los grupos/porciones que debe tener cada uno (ej. "1
// fruta + 2 carbohidrato + 1 proteína + 1 grasa"), y se le manda esa
// estructura a la IA -- no solo un total libre -- para que no improvise
// ingredientes fuera de esos grupos (mismo motor y mismo arreglo que
// "Componer con IA" dentro del plan de un paciente). Cada platillo que
// resulte se guarda directo como un menú nuevo del catálogo, editable
// después como cualquier otro.
function BulkMenuGenerator({
  onClose,
  onDone
}) {
  const EQ_GROUPS = [{
    key: 'carbohidrato',
    label: 'Carbohidrato'
  }, {
    key: 'proteina',
    label: 'Proteína'
  }, {
    key: 'lacteo',
    label: 'Lácteo'
  }, {
    key: 'grasa',
    label: 'Grasa'
  }, {
    key: 'verdura',
    label: 'Verdura'
  }, {
    key: 'fruta',
    label: 'Fruta'
  }, {
    key: 'azucar',
    label: 'Azúcar'
  }];
  const EQ_MACROS = {
    carbohidrato: { kcal: 70, p: 2, c: 15, f: 0 },
    proteina: { kcal: 55, p: 7, c: 0, f: 3 },
    lacteo: { kcal: 95, p: 9, c: 12, f: 2 },
    grasa: { kcal: 45, p: 0, c: 0, f: 5 },
    verdura: { kcal: 25, p: 2, c: 4, f: 0 },
    fruta: { kcal: 60, p: 0, c: 15, f: 0 },
    azucar: { kcal: 40, p: 0, c: 10, f: 0 }
  };
  const [slot, setSlot] = React.useState('Desayuno');
  const [descText, setDescText] = React.useState('');
  const [portions, setPortions] = React.useState({});
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [results, setResults] = React.useState(null); // null = aún no corrió
  const setPortion = key => e => setPortions(prev => ({ ...prev, [key]: e.target.value }));
  const run = async () => {
    setErr('');
    const lines = [...new Set(descText.split('\n').map(l => l.trim()).filter(Boolean))];
    if (!lines.length) return setErr('Escribe al menos un platillo, uno por línea.');
    if (lines.length > 20) return setErr('Máximo 20 platillos por tanda (tienes ' + lines.length + ') -- genera el resto en una segunda tanda.');
    const activeGroups = EQ_GROUPS.filter(g => parseFloat(portions[g.key]) > 0);
    if (!activeGroups.length) return setErr('Define al menos un grupo con porciones -- así la IA sabe qué estructura seguir, en vez de improvisar libremente.');
    const target = activeGroups.reduce((t, g) => {
      const n = parseFloat(portions[g.key]) || 0;
      const gm = EQ_MACROS[g.key];
      return { kcal: t.kcal + n * gm.kcal, protein: t.protein + n * gm.p, carbs: t.carbs + n * gm.c, fat: t.fat + n * gm.f };
    }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
    const groups = activeGroups.map(g => ({ label: g.label, portions: parseFloat(portions[g.key]) || 0 }));
    setBusy(true);
    const res = await window.CBS.generateMenusBatch(lines, target, groups);
    if (res.error) {
      setBusy(false);
      setErr(res.error);
      return;
    }
    const saved = [];
    for (const r of res.results || []) {
      if (r.error) {
        saved.push({ description: r.description, ok: false, error: r.error });
        continue;
      }
      const items = (r.matched || []).map(x => ({ foodId: x.foodId, qty: x.qty_g }));
      for (const u of r.unmatched || []) {
        const per100 = {
          kcal: Math.round(u.kcal / u.qty_g * 100),
          protein: Math.round(u.protein / u.qty_g * 100 * 10) / 10,
          carbs: Math.round(u.carbs / u.qty_g * 100 * 10) / 10,
          fat: Math.round(u.fat / u.qty_g * 100 * 10) / 10
        };
        const newId = window.CBS._newId('f');
        const { error: foodErr } = await window.CB_SUPA.from('foods').insert({ id: newId, name: u.name, category: 'otro', kcal: per100.kcal, protein: per100.protein, carbs: per100.carbs, fat: per100.fat, base_unit: 'g' });
        if (!foodErr) {
          items.push({ foodId: newId, qty: u.qty_g });
          window.CBS.forgetFoods();
        }
      }
      if (!items.length) {
        saved.push({ description: r.description, ok: false, error: 'Ningún ingrediente utilizable.' });
        continue;
      }
      const saveRes = await window.CBS.saveMenu({ name: r.description, slot, items });
      saved.push({ description: r.description, ok: !saveRes.error, error: saveRes.error || null, count: items.length });
    }
    setBusy(false);
    setResults(saved);
    onDone();
  };
  if (results) {
    const okCount = results.filter(r => r.ok).length;
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Recetas generadas",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(Btn, {
        onClick: onClose
      }, "Cerrar")
    }, /*#__PURE__*/React.createElement("p", {
      style: { fontSize: 13.5, color: cbColors.zinc600, marginTop: 0 }
    }, "Se crearon ", /*#__PURE__*/React.createElement("b", null, okCount), " de ", results.length, " recetas en el cat\xE1logo (", slot, ")."), /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', flexDirection: 'column', gap: 6 }
    }, results.map((r, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        fontSize: 12.5,
        padding: '7px 10px',
        borderRadius: 8,
        background: r.ok ? cbColors.ok50 : cbColors.red100,
        color: r.ok ? cbColors.ok700 : cbColors.red700,
        display: 'flex',
        justifyContent: 'space-between',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", null, (r.ok ? '✓ ' : '') + r.description), !r.ok ? /*#__PURE__*/React.createElement("span", null, r.error) : null))));
  }
  return /*#__PURE__*/React.createElement(Modal, {
    title: "Generar varias recetas con IA",
    onClose: onClose,
    width: 560,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose,
      disabled: busy
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: run,
      disabled: busy
    }, busy ? 'Generando…' : 'Generar'))
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Tiempo de comida"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['Desayuno', 'Desayuno'], ['Comida', 'Comida'], ['Cena', 'Cena'], ['Colación', 'Colación']],
    value: slot,
    onChange: e => setSlot(e.target.value)
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Platillos a generar (uno por l\xEDnea, hasta 20)",
    style: { marginTop: 12 }
  }, /*#__PURE__*/React.createElement(TextArea, {
    value: descText,
    rows: 6,
    placeholder: "Huevos con jam\xF3n\nAvena con pl\xE1tano y nuez\nPollo a la plancha con arroz y brocoli",
    onChange: e => setDescText(e.target.value)
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Grupos de alimentos que debe tener CADA platillo de esta tanda",
    style: { marginTop: 12 }
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }
  }, EQ_GROUPS.map(g => /*#__PURE__*/React.createElement("div", {
    key: g.key,
    style: { display: 'flex', alignItems: 'center', gap: 6 }
  }, /*#__PURE__*/React.createElement("span", {
    style: { fontSize: 12.5, color: cbColors.zinc600, flex: 1 }
  }, g.label), /*#__PURE__*/React.createElement(NumInput, {
    value: portions[g.key] || '',
    onChange: setPortion(g.key),
    style: { width: 60 }
  }))))), /*#__PURE__*/React.createElement("p", {
    style: { fontSize: 12, color: cbColors.zinc400, marginTop: 10, marginBottom: 0 }
  }, "Esta misma estructura de grupos se usa para todos los platillos de esta tanda -- si necesitas otra combinaci\xF3n, corre otra tanda despu\xE9s."), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null);
}

/* ── De qué es un menú ──
   Su proteína principal: el alimento de proteína o lácteo que más calorías le aporta, leído por su nombre. Con eso se
   filtran los menús y "Generar menús" evita dar cinco opciones de lo mismo. */
const CB_PROTEINAS = { huevo: 'Huevo', pollo: 'Pollo', res: 'Res', cerdo: 'Cerdo', pescado: 'Pescado y atún', queso: 'Jamón y quesos', lacteo: 'Yogurt y leche', otro: 'Otros' };
const CB_PROTEINA_POR_NOMBRE = [
  ['otro', /soya|tofu|seitan|vegetal/],
  ['queso', /jamon|salchicha|queso|requeson|cottage|panela/], // antes que pollo: el "jamón de pavo" va en sándwiches
  ['huevo', /huevo|\bclaras?\b/],
  ['lacteo', /yogur|\bleche\b|kefir|jocoque|whey|proteina|caseina/],
  ['pescado', /pescado|atun|salmon|tilapia|mojarra|sardina|merluza|trucha|bacalao|camaron|pulpo|calamar|mejillon|surimi/],
  ['pollo', /pollo|pavo|gallina/],
  ['cerdo', /cerdo|puerco|carnitas|cochinita|tocino|chorizo|longaniza/],
  ['res', /\bres\b|\bcarne\b|arrachera|birria|bistec|cecina|machaca|ternera/]
];
function cbProteinaMenu(menu) {
  let cual = 'otro', mayor = 0;
  (menu && menu.items || []).forEach(({ food, qty }) => {
    if (!food || !/^(proteina|lacteo|otro|)$/.test(cbSinAcentos(food.category))) return;
    const nombre = cbSinAcentos(food.name), tipo = CB_PROTEINA_POR_NOMBRE.find(x => x[1].test(nombre)), kcal = (food.kcal || 0) * (qty || 0);
    if (tipo && kcal > mayor) { cual = tipo[0]; mayor = kcal; }
  });
  return cual;
}
/* Las `n` opciones que más le quedan a una comida, sin repetir tanto: 2 de la misma proteína como máximo (3 si es huevo en el
   desayuno; yogurt y batido cuentan aparte). `lista` ya viene de la mejor a la peor. `nivel`: nunca se adelanta una de un
   nivel peor (le falta un grupo, no le gusta a la persona) solo por variar. */
function cbVariar(lista, n, menuDe, nivel, tiempo) {
  const tipo = x => {
    const m = menuDe(x), p = cbProteinaMenu(m);
    return p === 'lacteo' && /batido|licuado|frappe|malteada|smoothie/.test(cbSinAcentos(m && m.name)) ? 'batido' : p;
  };
  const van = [], veces = {};
  [...new Set(lista.map(nivel))].sort((a, b) => a - b).forEach(k => {
    const deEste = lista.filter(x => nivel(x) === k), caben = deEste.filter(x => {
      const t = tipo(x);
      if (van.length >= n || (veces[t] || 0) >= (t === 'huevo' && tiempo === 'Desayuno' ? 3 : 2)) return false;
      veces[t] = (veces[t] || 0) + 1;
      return van.push(x);
    });
    deEste.forEach(x => { if (van.length < n && !caben.includes(x)) van.push(x); });
  });
  return lista.filter(x => van.includes(x)); // en el orden en que venían
}
const cbMacrosDe = items => items.reduce((t, { food, qty }) => {
  if (food) ['kcal', 'protein', 'carbs', 'fat'].forEach(k => { t[k] += (food[k] || 0) * (qty || 0) / 100; });
  return t;
}, { kcal: 0, protein: 0, carbs: 0, fat: 0 });

/* ── Encontrar un menú ──
   Lo comparten Biblioteca, "Menús mexicanos" y "+ Opción": tiempo de comida, proteína, y nombre del platillo o de un ingrediente. */
const CB_TIEMPOS = ['Desayuno', 'Comida', 'Cena', 'Colación'];
// `buscar`: lo que ya se escribió en la caja de Biblioteca. Sin él, la barra trae su propia caja.
function useFiltroMenus(menus, { tiempo: alAbrir = '', buscar, enfocar } = {}) {
  const [tiempo, setTiempo] = React.useState(alAbrir);
  const [proteina, setProteina] = React.useState('');
  const [escrito, setEscrito] = React.useState('');
  const busca = buscar == null ? escrito : buscar;
  const fichas = React.useMemo(() => (menus || []).map(m => ({ m, proteina: cbProteinaMenu(m), texto: cbTextoMenu(m) })), [menus]);
  const conTexto = fichas.filter(x => cbCoincide(x.texto, busca));
  const delTiempo = conTexto.filter(x => !tiempo || x.m.slot === tiempo), deProteina = conTexto.filter(x => !proteina || x.proteina === proteina);
  const proteinas = Object.entries(CB_PROTEINAS).map(([k, t]) => [k, t, delTiempo.filter(x => x.proteina === k).length]).filter(x => x[2] || x[0] === proteina);
  return {
    lista: delTiempo.filter(x => deProteina.includes(x)).map(x => x.m),
    busca,
    barra: cbE("div", { style: { display: 'grid', gap: 10, marginBottom: 14 } }, buscar == null ? cbE(TextInput, {
      type: 'search', autoFocus: enfocar, value: busca, onChange: e => setEscrito(e.target.value), placeholder: "Buscar por platillo o ingrediente…", 'aria-label': 'Buscar menú'
    }) : null, cbE(CbFiltro, {
      label: 'Tiempo de comida', value: tiempo, onChange: setTiempo, options: [['', 'Todo el día', deProteina.length], ...CB_TIEMPOS.map(t => [t, t, deProteina.filter(x => x.m.slot === t).length])]
    }), cbE(CbFiltro, { label: 'Proteína', value: proteina, onChange: setProteina, options: [['', 'Toda proteína'], ...proteinas] }))
  };
}
// Un menú en un renglón: foto, nombre, lo que lleva y sus números. `antes`: lo que va a la izquierda de la foto.
function RenglonMenu({ menu, antes, cantidades, aviso, children }) {
  const narrow = useCoachNarrow(), t = cbMacrosDe(menu.items), ancho = { flexShrink: 0, textAlign: 'right' };
  const numeros = cbE("span", { style: { display: 'block', fontSize: 12.5, color: cbColors.zinc500, whiteSpace: 'nowrap', ...(narrow ? { marginTop: 4 } : ancho) } },
    cbE("b", { style: { color: cbColors.zinc900, fontSize: 13.5, display: narrow ? 'inline' : 'block', marginRight: narrow ? 8 : 0 } }, Math.round(t.kcal), " kcal"), `P ${Math.round(t.protein)} · C ${Math.round(t.carbs)} · G ${Math.round(t.fat)}`);
  const lleva = menu.items.map((it, i) => {
    const nombre = it.food ? it.food.name.replace(/\s*\([^)]*\)/g, '') : it.falta || '—', medida = cantidades && it.food && foodMeasureText(it.food, it.qty);
    return cbE(React.Fragment, { key: i }, i ? ', ' : '', nombre, cantidades ? cbE("span", { style: { whiteSpace: 'nowrap', color: cbColors.zinc700 } }, ` ${it.qty} ${it.food && it.food.base_unit || 'g'}${medida ? ` (${medida})` : ''}`) : null);
  });
  return cbE(React.Fragment, null, antes, cbE(MenuPhoto, { menu, size: 46, style: { borderRadius: 11 } }), cbE("span", { style: { flex: 1, minWidth: 0 } },
    cbE("span", { style: { display: 'block', fontWeight: 700, fontSize: 14.5, color: cbColors.zinc900 } }, menu.name),
    cbE("span", { style: { display: 'block', fontSize: 12.5, lineHeight: 1.5, color: cbColors.zinc500, marginTop: 2 } }, lleva),
    aviso ? cbE("span", { style: { display: 'block', fontSize: 12.5, fontWeight: 600, color: cbColors.red700, marginTop: 2 } }, aviso) : null, narrow ? numeros : null, children), narrow ? null : numeros);
}
/* "+ Opción" del editor de planes. Abre con los menús de ese tiempo de comida. `evitar(menu)` regresa null o el letrero de lo que
   la persona no puede o no quiere comer: esos se van al final y avisan, pero el coach los puede elegir. */
function ElegirMenu({ menus, comida, tiempo, meta, puestos, evitar, onElegir, onClose }) {
  const { lista, barra, busca } = useFiltroMenus(menus, { tiempo, enfocar: !useCoachNarrow() }); // en el celular no se abre el teclado solo
  React.useEffect(() => {
    const esc = e => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, []);
  const conAviso = lista.map(m => ({ m, aviso: evitar ? evitar(m) : null }));
  const orden = [...conAviso.filter(x => !x.aviso), ...conAviso.filter(x => x.aviso)];
  return cbE(Modal, { title: 'Agregar opción a ' + comida, width: 760, onClose }, barra, meta ? cbE("div", { style: { fontSize: 13, color: cbColors.zinc500, marginBottom: 8 } }, "Esta comida lleva ", Math.round(meta), " kcal. Al agregar un menú entra con sus cantidades de siempre; después lo ajustas.") : null, orden.map(({ m, aviso }) => cbE("button", {
    key: m.id, type: 'button', onClick: () => onElegir(m),
    style: { display: 'flex', gap: 12, alignItems: 'center', width: '100%', textAlign: 'left', border: 'none', borderTop: '1px solid ' + cbColors.zinc100, background: 'none', padding: '10px 2px', fontFamily: 'inherit', cursor: 'pointer' }
  }, cbE(RenglonMenu, { menu: m, aviso }, puestos.includes(m.id) ? cbE("span", { style: { display: 'block', fontSize: 12.5, fontWeight: 600, color: cbColors.zinc600, marginTop: 2 } }, "Ya está en esta comida") : null))), orden.length ? null : cbE("div", { style: { padding: '22px 0', textAlign: 'center', fontSize: 13.5, color: cbColors.zinc500 } }, busca ? `No hay menús con "${busca}" aquí.` : 'No hay menús con esos filtros.'));
}

/* ── Menús mexicanos ──
   La biblioteca de platillos mexicanos (bundle/chunks/menus_mexicanos.js). El coach la revisa, quita los que no quiera y agrega
   los demás a su base. Solo agrega: no edita ni borra menús, ni toca el plan de nadie. */
let cbBibliotecaMenus = null; // se baja una sola vez, y solo si se abre esta pantalla
function cbCargarMenusMX() {
  if (window.CB_MENUS_MX) return Promise.resolve(window.CB_MENUS_MX);
  if (!cbBibliotecaMenus) cbBibliotecaMenus = new Promise((listo, falla) => {
    const s = document.createElement('script');
    s.src = 'bundle/dist/menus_mexicanos.js';
    s.onload = () => window.CB_MENUS_MX ? listo(window.CB_MENUS_MX) : falla();
    s.onerror = () => { s.remove(); falla(); };
    document.body.appendChild(s);
  }).catch(() => { cbBibliotecaMenus = null; throw new Error('No se pudieron cargar los menús mexicanos.'); });
  return cbBibliotecaMenus;
}
// Cada menú con los alimentos de SU base: por id y, si no está o es otro alimento, por nombre. Así sus calorías son las de su catálogo.
function cbMenusConAlimentos(mx, foods) {
  const limpio = t => cbSinAcentos(t).replace(/[^a-z0-9]+/g, ' ').trim(), palabras = t => limpio(t).split(' ').filter(p => p.length > 3);
  const porId = new Map(foods.map(f => [f.id, f])), porNombre = new Map(foods.filter(f => !cbEsImportado(f)).map(f => [limpio(f.name), f]));
  const esEl = (f, a) => f && (cbSinAcentos(f.category) === a.category || palabras(f.name).some(p => palabras(a.name).includes(p)));
  const de = {};
  Object.entries(mx.alimentos).forEach(([corto, a]) => {
    const f = porId.get(a.id);
    de[corto] = esEl(f, a) ? f : porNombre.get(limpio(a.name)) || (a.nuevo ? a : null);
  });
  return mx.menus.map(m => {
    const items = m.items.map(({ alimento, qty }) => ({ foodId: de[alimento] && de[alimento].id, qty, food: de[alimento], grupo: mx.alimentos[alimento].category, falta: de[alimento] ? null : mx.alimentos[alimento].name }));
    return { ...m, dish_type: m.foto, items, completo: items.every(it => it.food) };
  });
}
/* Guarda los menús elegidos por tandas. Si se corta a la mitad no se pierde ni se repite nada: cada menú lleva siempre el mismo id
   (mx_…), así que al tocar otra vez el botón sigue con los que faltan. Lanza un error si algo no se guardó. */
async function cbGuardarMenusMX(menus, avance) {
  const db = window.CB_SUPA, bien = ({ data, error }) => { if (error) throw new Error(error.message); return data || []; };
  // Se pregunta en este momento qué hay ya: pudo agregarlos en otra pestaña.
  const hay = new Map(bien(await db.from('menus').select('id, menu_items(food_id)').in('id', menus.map(m => m.id))).map(m => [m.id, (m.menu_items || []).length]));
  const nuevos = [...new Map(menus.flatMap(m => m.items).filter(it => it.food.nuevo).map(it => [it.food.id, it.food])).values()];
  const estan = nuevos.length ? bien(await db.from('foods').select('id').in('id', nuevos.map(f => f.id))).map(f => f.id) : [];
  const faltan = nuevos.filter(f => !estan.includes(f.id)).map(({ nuevo, fuente, ...f }) => f);
  if (faltan.length) {
    bien(await db.from('foods').insert(faltan));
    window.CBS.forgetFoods();
  }
  for (let i = 0; i < menus.length; i += 25) {
    const tanda = menus.slice(i, i + 25), sinFila = tanda.filter(m => !hay.has(m.id)), sinAlimentos = tanda.filter(m => !hay.get(m.id));
    if (sinFila.length) bien(await db.from('menus').insert(sinFila.map(m => ({ id: m.id, name: m.name, slot: m.slot, dish_type: m.dish_type, image_url: null }))));
    if (sinAlimentos.length) bien(await db.from('menu_items').insert(sinAlimentos.flatMap(m => m.items.map(it => ({ menu_id: m.id, food_id: it.foodId, qty: it.qty })))));
    avance(Math.min(i + 25, menus.length));
  }
  return faltan.length;
}
const CB_GRUPO = { proteina: 'Proteína', carbohidrato: 'Carbohidrato', lacteo: 'Lácteo', grasa: 'Grasa', verdura: 'Verdura', fruta: 'Fruta', azucar: 'Azúcar', otro: 'Otro' };
function MenusMexicanos({ menus, catalogo, onVolver, onAgregados, onEditarAlimento }) {
  const [mx, setMx] = React.useState(null);
  const [falla, setFalla] = React.useState('');
  const [avance, setAvance] = React.useState(null); // { van, son } mientras guarda
  const [hecho, setHecho] = React.useState(null); // { menus, alimentos } al terminar
  const [verAlimentos, setVerAlimentos] = React.useState(false);
  const [cambiando, setCambiando] = React.useState(null);
  // Los que va quitando se guardan en esta computadora: puede revisar una parte hoy y otra mañana. null = no ha quitado ninguno.
  const [quitados, setQuitados] = React.useState(() => { try { const q = JSON.parse(localStorage.getItem('cb_menus_mx_quitados')); return Array.isArray(q) ? q : null; } catch (e) { return null; } });
  const cargar = () => { setFalla(''); cbCargarMenusMX().then(setMx, e => setFalla(e.message)); };
  React.useEffect(() => { cargar(); }, []);
  const todos = React.useMemo(() => mx && catalogo.suyos && catalogo.foods ? cbMenusConAlimentos(mx, catalogo.foods) : null, [mx, catalogo.suyos, catalogo.foods]);
  const clave = m => m.slot + ' ' + cbSinAcentos(m.name).trim();
  const { pendientes, yaEstan } = React.useMemo(() => {
    // Un menú que se quedó sin alimentos (se cortó al guardar) sigue pendiente, para poder terminarlo.
    const ids = new Set((menus || []).filter(m => m.items.length).map(m => m.id)), nombres = new Set((menus || []).filter(m => m.items.length).map(clave));
    const pendientes = (todos || []).filter(m => !ids.has(m.id) && !nombres.has(clave(m)));
    return { pendientes, yaEstan: (todos || []).length - pendientes.length };
  }, [todos, menus]);
  const filtro = useFiltroMenus(pendientes, { tiempo: 'Desayuno' });
  // Si ya agregó una parte, los que dejó fuera no regresan elegidos.
  const fuera = new Set(quitados || (yaEstan ? pendientes.map(m => m.id) : []));
  const elegido = m => m.completo && !fuera.has(m.id);
  const elegidos = pendientes.filter(elegido), ocupado = !!avance;
  const poner = (ms, si) => {
    const q = new Set(fuera);
    ms.forEach(m => si ? q.delete(m.id) : q.add(m.id));
    setQuitados([...q]);
    try { localStorage.setItem('cb_menus_mx_quitados', JSON.stringify([...q])); } catch (e) {}
  };
  const agregar = async () => {
    poner([], true); // se queda escrito lo que eligió: si se corta a la mitad, los que faltan siguen elegidos
    setFalla('');
    setHecho(null);
    setAvance({ van: 0, son: elegidos.length });
    try {
      const alimentos = await cbGuardarMenusMX(elegidos, van => setAvance({ van, son: elegidos.length }));
      setHecho({ menus: elegidos.length, alimentos });
      window.scrollTo(0, 0);
    } catch (e) {
      setFalla('Se cortó antes de terminar: ' + e.message + '. Lo que alcanzó a entrar está bien guardado. Toca el botón otra vez para agregar los que faltan.');
    }
    await onAgregados();
    setAvance(null);
  };
  const cambiarGrupo = async (f, category) => {
    setCambiando(f.id);
    const { error } = await window.CB_SUPA.from('foods').update({ category }).eq('id', f.id);
    window.CBS.forgetFoods();
    if (error) setFalla('No se pudo cambiar el grupo de ' + f.name + ': ' + error.message);
    else await catalogo.recargar();
    setCambiando(null);
  };
  const caja = { border: '1px solid ' + cbColors.zinc200, borderRadius: 14, padding: '12px 16px', fontSize: 13.5, lineHeight: 1.5, marginBottom: 14, background: cbColors.cardBg };
  const cabeza = cbE(PageHead, {
    title: 'Menús mexicanos', sub: 'Quita los que no quieras: la app no tiene botón para borrar un menú. Agregarlos no cambia el plan de nadie.',
    right: cbE(Btn, { variant: 'outline', onClick: onVolver }, cbE(CbIcon, { name: 'volver', size: 16 }), 'Volver a Biblioteca')
  });
  const error = falla ? cbE("div", { role: 'alert', style: { ...caja, border: 'none', background: cbColors.red100, color: cbColors.red700 } }, falla, !mx ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: cargar, style: { marginLeft: 10 } }, 'Reintentar') : null) : null;
  if (!todos) return cbE("div", null, cabeza, error || cbE("div", { style: { padding: 28, textAlign: 'center', color: cbColors.zinc400, fontSize: 13.5 } }, mx ? cbE(AvisoCatalogo, { catalogo, style: { justifyContent: 'center', fontSize: 14 } }) : 'Cargando…'));

  const usados = [...new Map(pendientes.filter(elegido).flatMap(m => m.items).map(it => [it.foodId, it])).values()];
  const nuevos = usados.filter(it => it.food.nuevo).map(it => it.food);
  // Con otro grupo, o sin lo que pesa 1 porción, "Generar menús" no puede ajustar ese alimento.
  const otroGrupo = usados.filter(it => cbSinAcentos(it.food.category) !== it.grupo), sinPorcion = usados.filter(it => it.grupo !== 'otro' && !(it.food.portion_g > 0)).map(it => it.food);
  const porRevisar = (key, texto, boton, onClick, disabled) => cbE("div", { key, style: { display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', padding: '9px 0', borderTop: '1px solid ' + cbColors.zinc100, marginTop: -1 } }, cbE("span", { style: { flex: '1 1 300px' } }, texto), cbE(Btn, { size: 'sm', variant: 'outline', onClick, disabled }, boton));
  const familias = [...new Set(filtro.lista.map(m => m.slot + '|' + m.familia))].map(k => filtro.lista.filter(m => m.slot + '|' + m.familia === k));
  const th = { textAlign: 'left', padding: '8px 10px', fontSize: 11, color: cbColors.zinc500, textTransform: 'uppercase', borderBottom: '1px solid ' + cbColors.zinc200, whiteSpace: 'nowrap' }, td = { padding: '8px 10px', borderBottom: '1px solid ' + cbColors.zinc100 };
  return cbE("div", { "data-screen-label": "Admin · Menús mexicanos" }, cabeza, error, hecho ? cbE("div", { role: 'status', style: { ...caja, border: 'none', background: cbColors.ok100, color: cbColors.ok700, display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' } }, cbE("b", null, `Listo. Se agregaron ${hecho.menus} menús${hecho.alimentos ? ` y ${hecho.alimentos} alimentos` : ''} a tu base.`), cbE(Btn, { size: 'sm', onClick: onVolver }, 'Ver mis menús')) : null, !pendientes.length ? cbE(Empty, { icon: 'ok', title: 'Ya tienes todos estos menús en tu base', sub: 'Los encuentras en Biblioteca, en Menús. Ahí los puedes editar.' }) : cbE(React.Fragment, null, nuevos.length || otroGrupo.length || sinPorcion.length ? cbE("div", { style: { ...caja, padding: '2px 16px' } }, nuevos.length ? cbE(React.Fragment, null, porRevisar('nuevos', cbE(React.Fragment, null, cbE("b", null, nuevos.length === 1 ? 'Entra 1 alimento nuevo' : `Entran ${nuevos.length} alimentos nuevos`), ' que no estaban en tu catálogo. También saldrán en los equivalentes de tus pacientes.'), verAlimentos ? 'Ocultar valores' : 'Revisar sus valores', () => setVerAlimentos(!verAlimentos)), verAlimentos ? cbE("div", { style: { overflowX: 'auto', paddingBottom: 10 } }, cbE("table", { style: { width: '100%', borderCollapse: 'collapse', fontSize: 13 } }, cbE("thead", null, cbE("tr", null, ['Alimento', 'Grupo', 'kcal/100 g', 'Prot', 'Carbs', 'Grasa', '1 equivalente', 'Medida', 'De dónde sale'].map(t => cbE("th", { key: t, style: th }, t)))), cbE("tbody", null, nuevos.map(f => cbE("tr", { key: f.id }, cbE("td", { style: { ...td, fontWeight: 600 } }, f.name), cbE("td", { style: td }, CB_GRUPO[f.category]), cbE("td", { style: td }, f.kcal), cbE("td", { style: td }, f.protein), cbE("td", { style: td }, f.carbs), cbE("td", { style: td }, f.fat), cbE("td", { style: td }, f.portion_g, ' g'), cbE("td", { style: { ...td, whiteSpace: 'nowrap' } }, f.household_measure ? `${f.household_measure} = ${f.household_measure_g} g` : '—'), cbE("td", { style: { ...td, color: cbColors.zinc500 } }, f.fuente)))))) : null) : null, otroGrupo.map(({ food: f, grupo }) => porRevisar(f.id, cbE(React.Fragment, null, cbE("b", null, `${f.name} está en ${CB_GRUPO[cbSinAcentos(f.category)] || f.category || 'ningún grupo'}`), ` en tu catálogo. Si lo pasas a ${CB_GRUPO[grupo]}, "Generar menús" ajusta bien su cantidad.`), cambiando === f.id ? 'Cambiando…' : 'Pasar a ' + CB_GRUPO[grupo], () => cambiarGrupo(f, grupo), !!cambiando)), sinPorcion.map(f => porRevisar(f.id + 'p', cbE(React.Fragment, null, cbE("b", null, `A ${f.name} le falta cuánto pesa 1 porción.`), ' Sin eso, "Generar menús" lo deja fuera del platillo.'), 'Ponerlo', () => onEditarAlimento(f)))) : null, filtro.barra, familias.map(ms => {
    const van = ms.filter(elegido).length;
    return cbE(Card, { key: ms[0].slot + ms[0].familia, pad: 0, style: { marginBottom: 14, overflow: 'hidden' } }, cbE("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', padding: '12px 16px' } }, cbE("h2", { style: { margin: 0, fontSize: 15.5, fontWeight: 700 } }, ms[0].familia, cbE("span", { style: { fontWeight: 500, fontSize: 12.5, color: cbColors.zinc500, marginLeft: 8 } }, ms[0].slot, ' · ', van === ms.length ? ms.length : `${van} de ${ms.length}`)), cbE(Btn, { size: 'sm', variant: 'ghost', disabled: ocupado, onClick: () => poner(ms, van < ms.length) }, van < ms.length ? 'Elegir todos' : 'Quitar todos')), ms.map(m => cbE("label", {
      key: m.id,
      style: { display: 'flex', gap: 12, alignItems: 'center', padding: '10px 16px', borderTop: '1px solid ' + cbColors.zinc100, cursor: m.completo ? 'pointer' : 'default', opacity: elegido(m) ? 1 : .5 }
    }, cbE(RenglonMenu, {
      menu: m, cantidades: true, aviso: m.completo ? null : 'Falta en tu catálogo: ' + m.items.filter(it => it.falta).map(it => it.falta).join(', '),
      antes: cbE("input", { type: 'checkbox', checked: elegido(m), disabled: !m.completo || ocupado, onChange: e => poner([m], e.target.checked), style: { width: 20, height: 20, margin: 0, flexShrink: 0, accentColor: cbColors.sel, cursor: 'inherit' } })
    }))));
  }), familias.length ? null : cbE("div", { style: { padding: 24, textAlign: 'center', color: cbColors.zinc500, fontSize: 13.5 } }, 'No hay menús con esos filtros.'), cbE(PieAgregar, { elegidos: elegidos.length, total: pendientes.length, avance, onAgregar: agregar })));
}
// Siempre a la vista mientras revisa la lista. En el celular va arriba del menú de abajo.
function PieAgregar({ elegidos, total, avance, onAgregar }) {
  const narrow = useCoachNarrow();
  return cbE("div", { style: { position: 'sticky', bottom: narrow ? 'calc(64px + env(safe-area-inset-bottom))' : 12, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', background: cbColors.cardBg, border: '1px solid ' + cbColors.zinc200, borderRadius: 16, boxShadow: '0 8px 28px rgba(0,0,0,.14)', padding: '12px 16px' } }, avance ? cbE("div", { role: 'status', style: { flex: 1 } }, cbE("div", { style: { fontSize: 13.5, fontWeight: 600, marginBottom: 6 } }, `Agregando ${avance.van} de ${avance.son}. No cierres la app.`), cbE(PBar, { value: avance.van, max: avance.son || 1 })) : cbE(React.Fragment, null, cbE("b", { style: { fontSize: 13.5 } }, `${elegidos} de ${total} elegidos`), cbE(Btn, { onClick: onAgregar, disabled: !elegidos }, elegidos === 1 ? 'Agregar 1 menú' : `Agregar ${elegidos} menús`)));
}

/* ── Catálogo: Nutrición (Supabase) ── */
/* ── Biblioteca: lo que se usa para armar planes y programas, en un solo lugar y con un solo buscador ── */
const cbPlanos = new Map(); // son 8,000 alimentos y se revisan en cada letra: cada nombre se limpia una sola vez
const cbPlano = t => {
  let p = cbPlanos.get(t);
  if (p === undefined) cbPlanos.set(t, p = ' ' + cbSinAcentos(t).replace(/[^a-z0-9]+/g, ' '));
  return p;
};
// Sin importar acentos ni el orden, por el inicio de cada palabra y en singular o plural: "nopal huevos" encuentra
// "Huevo con nopales", y "res" no encuentra "Fresa".
let cbBuscadas = ['', []];
const cbCoincide = (texto, buscar) => {
  if (cbBuscadas[0] !== buscar) cbBuscadas = [buscar, cbSinAcentos(buscar).split(/[^a-z0-9]+/).filter(Boolean).map(w => ' ' + w.replace(/^(.{3,}?)e?s$/, '$1'))];
  return cbBuscadas[1].every(w => cbPlano(texto).includes(w));
};
const cbIngredientes = m => (m.items || []).map(it => it.food ? it.food.name + ' ' + it.qty + ' ' + (it.food.base_unit || '') : '—').join(' · ');
const cbTextoMenu = m => m.name + ' ' + (m.items || []).map(it => it.food ? it.food.name : '').join(' ');
const CbAccion = ({ right }) => cbE("div", { style: { marginBottom: 14 } }, right);
function CbFiltro({ label, value, onChange, options }) {
  const narrow = useCoachNarrow(); // en el celular, un solo renglón que se desliza hasta lo elegido
  const fila = React.useRef(null);
  React.useEffect(() => {
    const el = fila.current, b = el && el.querySelector('[aria-pressed=true]');
    if (narrow && b) el.scrollLeft += b.getBoundingClientRect().left - el.getBoundingClientRect().left - el.clientWidth / 3;
  }, [value, narrow]);
  return cbE("div", { ref: fila, role: 'group', 'aria-label': label, style: { display: 'flex', gap: 6, flexWrap: narrow ? 'nowrap' : 'wrap', overflowX: narrow ? 'auto' : 'visible', scrollbarWidth: 'none', alignItems: 'center', flexBasis: '100%', minWidth: 0 } }, narrow ? null : cbE("span", { style: { fontSize: 12.5, color: cbColors.zinc500, width: 118 } }, label), options.map(([id, l, cuantos]) => cbE("button", {
    key: id, type: 'button', 'aria-pressed': value === id, onClick: () => onChange(id),
    style: { border: '1px solid ' + (value === id ? cbColors.sel : cbColors.zinc200), background: value === id ? cbColors.sel : cbColors.cardBg, color: value === id ? '#fff' : cbColors.zinc700, borderRadius: 9999, padding: '8px 13px', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap' }
  }, l, cuantos == null ? null : cbE("span", { style: { fontWeight: 500, opacity: .7 } }, ' ', cuantos))));
}
function AdmBiblioteca({ tab, onTabChange, refresh }) {
  const [buscar, setBuscar] = React.useState('');
  const [listas, setListas] = React.useState({});
  const [vuelta, setVuelta] = React.useState(0);
  const catalogo = useCatalogoAlimentos([]);
  const secciones = ['menus', 'alimentos', 'ejercicios', 'habitos'];
  const view = secciones.includes(tab) ? tab : 'menus', mexicanos = tab === 'menus-mexicanos'; // esa pantalla trae su propio título y buscador
  React.useEffect(() => {
    const pon = k => r => setListas(l => ({ ...l, [k]: r || [] }));
    window.CBS.listMenus().then(pon('menus'));
    window.CBS.listExercises().then(pon('ejercicios'));
    window.CBS.listHabits().then(pon('habitos'));
  }, [vuelta]);
  const cambio = () => { setVuelta(v => v + 1); refresh(); };
  const nombres = { menus: 'Menús', alimentos: 'Alimentos', ejercicios: 'Ejercicios', habitos: 'Hábitos' };
  const todas = { ...listas, alimentos: catalogo.foods };
  const cuenta = k => todas[k] ? todas[k].filter(x => cbCoincide(k === 'menus' ? cbTextoMenu(x) : x.name, buscar)).length : null;
  const otras = buscar && cuenta(view) === 0 ? secciones.filter(k => cuenta(k)) : [];
  return cbE("div", { "data-screen-label": "Admin · Biblioteca" }, mexicanos ? null : cbE(React.Fragment, null, cbE(PageHead, { title: "Biblioteca", sub: "Lo que usas para armar planes y programas" }),
    cbE(TextInput, { type: 'search', value: buscar, onChange: e => setBuscar(e.target.value), placeholder: "Busca un menú, ingrediente, ejercicio o hábito", 'aria-label': 'Buscar en la biblioteca', style: { width: '100%', boxSizing: 'border-box', marginBottom: 12 } }),
    cbE(CoachTabs, { big: true, active: view, onChange: onTabChange, style: { marginBottom: 16 }, tabs: secciones.map(id => ({ id, label: nombres[id], count: cuenta(id) })) }),
    otras.length ? cbE("div", { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14, fontSize: 13.5 } }, 'No está en ' + nombres[view] + ', pero sí en:', otras.map(k => cbE(Btn, { key: k, size: 'sm', variant: 'outline', onClick: () => onTabChange(k) }, nombres[k] + ' (' + cuenta(k) + ')'))) : null),
    view === 'ejercicios' ? cbE(AdmCatalogEjercicios, { refresh: cambio, buscar }) : view === 'habitos' ? cbE(AdmCatalogHabitos, { refresh: cambio, buscar }) : cbE(AdmCatalogNutricion, { refresh: cambio, buscar, catalogo, seccion: view, mexicanos, onMexicanos: si => onTabChange(si ? 'menus-mexicanos' : 'menus') }));
}
function AdmCatalogNutricion({
  refresh, seccion: tab, buscar, catalogo, mexicanos, onMexicanos
}) {
  const foods = catalogo.foods;
  const [menus, setMenus] = React.useState(null);
  const [foodForm, setFoodForm] = React.useState(null);
  const loQueLee = foodForm && cbComoPesar(foodForm, foodMeasureText(foodForm, 100)); // "Pésala cruda": sale debajo del alimento, en su plan
  const [menuForm, setMenuForm] = React.useState(null);
  const [bulkGen, setBulkGen] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const foodSearch = buscar;
  const [foodCat, setFoodCat] = React.useState('todas');
  const [topeMenus, setTopeMenus] = React.useState(60); // con cientos de menús, los demás salen al tocar "Ver más"
  const filtroMenus = useFiltroMenus(menus, { buscar });
  const menusFiltered = filtroMenus.lista;
  const foodsFiltered = (foods || []).filter(f => {
    const matchSearch = cbCoincide(f.name, buscar);
    const matchCat = foodCat === 'todas' || f.category === foodCat;
    return matchSearch && matchCat;
  });
  const loadMenus = async () => setMenus(await window.CBS.listMenus());
  React.useEffect(() => {
    loadMenus();
  }, []);
  // Renombrar un menú sin abrir el editor completo -- reenvía TODOS sus campos
  // actuales (slot, imagen, alimentos) y solo cambia el nombre, porque
  // saveMenu reemplaza los alimentos del menú con lo que le mandes: si aquí
  // solo mandáramos {id, name} se borrarían los alimentos del menú sin querer.
  const renameMenu = async m => {
    const newName = window.prompt('Nuevo nombre para este menú:', m.name);
    if (newName === null) return; // canceló
    const trimmed = newName.trim();
    if (!trimmed || trimmed === m.name) return;
    const res = await window.CBS.saveMenu({
      id: m.id,
      name: trimmed,
      slot: m.slot,
      dishType: m.dish_type || null,
      imageUrl: m.image_url || '',
      items: (m.items || []).map(it => ({ foodId: it.foodId, qty: it.qty }))
    });
    if (res.error) return alert('No se pudo renombrar: ' + res.error);
    loadMenus();
  };
  const saveFood = async () => {
    if (!foodForm.name || !foodForm.name.trim()) return setErr('Falta el nombre');
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveFood(cbImportadoPorGuardar(foodForm, CB.byId(foods || [], foodForm.id)));
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    if (foodForm.id) window.CBS.loadFoodsByIds([foodForm.id]).then(r => catalogo.sumar(r.data)); // se ve de inmediato
    setFoodForm(null);
    catalogo.recargar();
    refresh();
  };
  const menuSaved = () => {
    loadMenus();
    refresh();
  };
  // Cada pestaña espera solo lo suyo: antes los menús no salían hasta que bajaban los 8,000 alimentos.
  const loading = tab === 'menus' ? menus === null : foods === null;
  const fichaAlimento = foodForm ? /*#__PURE__*/React.createElement(Modal, {
    title: foodForm.id ? 'Editar alimento' : 'Nuevo alimento',
    onClose: () => setFoodForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setFoodForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: saveFood,
      disabled: busy
    }, busy ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: foodForm.name || '',
    onChange: e => setFoodForm({
      ...foodForm,
      name: e.target.value
    })
  })), loQueLee ? /*#__PURE__*/React.createElement("div", {
    style: { gridColumn: '1/-1', marginTop: -6, fontSize: 12.5, lineHeight: 1.45, color: cbColors.zinc600 }
  }, "Tu paciente lee “", loQueLee, "”. Para cambiarlo, escribe crudo o cocido en el nombre.") : null, /*#__PURE__*/React.createElement(Field, {
    label: "Categor\xEDa"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['proteina', 'carbohidrato', 'lacteo', 'grasa', 'verdura', 'fruta', 'azucar', 'otro'],
    value: foodForm.category || 'otro',
    onChange: e => setFoodForm({
      ...foodForm,
      category: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Unidad base"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['g', 'ml', 'pieza'],
    value: foodForm.base_unit || 'g',
    onChange: e => setFoodForm({
      ...foodForm,
      base_unit: e.target.value
    })
  })), [['kcal', 'kcal / 100'], ['protein', 'Proteína (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Grasa (g)']].map(p => /*#__PURE__*/React.createElement(Field, {
    key: p[0],
    label: p[1]
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: foodForm[p[0]] ?? '',
    onChange: e => setFoodForm({
      ...foodForm,
      [p[0]]: e.target.value
    })
  }))), /*#__PURE__*/React.createElement(Field, {
    label: "Medida casera",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: foodForm.household_measure || '',
    onChange: e => setFoodForm({
      ...foodForm,
      household_measure: e.target.value
    }),
    placeholder: "ej. 1 pieza, \xBD taza, 3 cucharadas\u2026"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Porci\xF3n est\xE1ndar (g)",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: foodForm.portion_g ?? '',
    placeholder: foodForm.porcionCalculada,
    onChange: e => setFoodForm({
      ...foodForm,
      portion_g: e.target.value
    }),
    style: {
      width: 100
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, foodForm.porcionCalculada ? `Viene de USDA: la app usa ${foodForm.porcionCalculada} g. Escribe otro número solo si quieres cambiarlo.` : "gramos que equivalen a 1 porci\xF3n del grupo (para intercambios)")))), /*#__PURE__*/React.createElement(MicroPanel, {
    micros: cbMicros([{ food: foodForm, qty: 100 }]),
    title: "Micronutrientes (por 100 g)"
  }), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null) : null;
  if (mexicanos) return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(MenusMexicanos, {
    menus: menus,
    catalogo: catalogo,
    onVolver: () => onMexicanos(false),
    onAgregados: () => Promise.all([loadMenus(), catalogo.recargar()]).then(refresh),
    onEditarAlimento: setFoodForm
  }), fichaAlimento);
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Nutrici\xF3n (cat\xE1logo)"
  }, cbE("div", { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 } }, tab === 'alimentos' ? cbE(Btn, { onClick: () => setFoodForm({}) }, "+ Nuevo alimento") : cbE(React.Fragment, null, cbE(Btn, { onClick: () => setMenuForm({}) }, "+ Nuevo menú"), cbE(Btn, { variant: 'outline', onClick: () => onMexicanos(true) }, "Menús mexicanos"), cbE(Btn, { variant: 'outline', onClick: () => setBulkGen(true) }, "Generar varias con IA"))), loading ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, tab === 'menus' ? "Cargando\u2026" : /*#__PURE__*/React.createElement(AvisoCatalogo, {
    catalogo: catalogo,
    style: { justifyContent: 'center', fontSize: 14 }
  })) : tab === 'menus' ? /*#__PURE__*/React.createElement("div", null, filtroMenus.barra, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
      gap: 14
    }
  }, menusFiltered.slice(0, topeMenus).map(m => {
    const mm = m.items.reduce((a, it) => {
      const f = it.food;
      if (!f) return a;
      const k = (it.qty || 0) / 100;
      a.kcal += Math.round(f.kcal * k);
      a.protein += f.protein * k;
      a.carbs += f.carbs * k;
      a.fat += f.fat * k;
      return a;
    }, {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    });
    return /*#__PURE__*/React.createElement(Card, {
      key: m.id,
      pad: 16,
      onClick: () => setMenuForm(m)
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        gap: 8,
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement(MenuPhoto, {
      style: { borderRadius: 11 },
      menu: m,
      size: 40
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14,
        lineHeight: 1.3
      }
    }, m.name)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: e => {
        e.stopPropagation();
        renameMenu(m);
      },
      title: "Renombrar este men\xFA",
      style: {
        border: '1px solid ' + cbColors.zinc200,
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc500,
        fontSize: 12.5,
        borderRadius: 7,
        padding: '2px 6px',
        fontFamily: 'inherit',
        lineHeight: 1.4
      }
    }, cbE(CbIcon, { name: 'editar', size: 16 })), /*#__PURE__*/React.createElement(Badge, {
      tone: "neutral"
    }, m.slot))), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc500,
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement("b", {
      style: {
        color: MACRO_COLORS.kcal
      }
    }, Math.round(mm.kcal), " kcal"), " \xB7 P ", Math.round(mm.protein), " \xB7 C ", Math.round(mm.carbs), " \xB7 G ", Math.round(mm.fat)), cbE("div", { title: cbIngredientes(m), style: { fontSize: 12.5, color: cbColors.zinc600, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } }, cbIngredientes(m)));
  }), !menusFiltered.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, filtroMenus.busca ? 'No hay menús con "' + filtroMenus.busca + '" aquí.' : 'No hay menús con esos filtros.') : null), menusFiltered.length > topeMenus ? /*#__PURE__*/React.createElement(Btn, {
    variant: "outline",
    onClick: () => setTopeMenus(Infinity),
    style: { margin: '16px auto 0', display: 'flex' }
  }, "Ver los ", menusFiltered.length - topeMenus, " que faltan") : null) : /*#__PURE__*/React.createElement(Card, {
    pad: 0
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      display: 'flex',
      gap: 10,
      flexWrap: 'wrap',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['todas', 'Todas las categorías'], ['proteina', 'Proteína'], ['carbohidrato', 'Carbohidrato'], ['grasa', 'Grasa'], ['verdura', 'Verdura'], ['fruta', 'Fruta'], ['otro', 'Otro']],
    value: foodCat,
    onChange: e => setFoodCat(e.target.value),
    style: {
      width: 190
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, foodsFiltered.length, " alimentos"), /*#__PURE__*/React.createElement(AvisoCatalogo, {
    catalogo: catalogo,
    style: { flexBasis: '100%', marginTop: 0 }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Alimento', 'Medida casera', 'Categoría', 'kcal/100', 'Prot', 'Carbs', 'Grasa', 'Micros', ''].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '11px 16px',
      fontSize: 11,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      borderBottom: '1px solid ' + cbColors.zinc200
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, foodsFiltered.map(f => /*#__PURE__*/React.createElement("tr", {
    key: f.id
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      fontWeight: 600,
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, f.name), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      color: cbColors.zinc500,
      fontSize: 12
    }
  }, f.household_measure || /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc300
    }
  }, "\u2014")), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, f.category)), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, f.kcal), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      color: MACRO_COLORS.protein,
      fontWeight: 600
    }
  }, f.protein), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      color: MACRO_COLORS.carbs,
      fontWeight: 600
    }
  }, f.carbs), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      color: MACRO_COLORS.fat,
      fontWeight: 600
    }
  }, f.fat), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      fontSize: 12
    }
  }, f.micros && Object.keys(f.micros).length ? /*#__PURE__*/React.createElement(Badge, {
    tone: "success"
  }, "✓ ", Object.keys(f.micros).length) : /*#__PURE__*/React.createElement("span", {
    style: { color: cbColors.zinc300 }
  }, "—")), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "ghost",
    // Importado sin corregir: la porción sale vacía, porque lo guardado es el peso de su medida, no 1 porción
    onClick: () => setFoodForm(cbPorcionSinCorregir(f) && cbGramosEquivalente(f) ? { ...f, portion_g: '', porcionCalculada: cbRedondearG(cbGramosEquivalente(f)) } : f)
  }, "Editar")))), !foodsFiltered.length ? /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: 9,
    style: {
      padding: '24px 16px',
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Sin resultados para \"", foodSearch, "\"")) : null)))), fichaAlimento, menuForm ? /*#__PURE__*/React.createElement(MenuBuilder, {
    initial: menuForm,
    catalogo: catalogo,
    onClose: () => setMenuForm(null),
    onSaved: menuSaved
  }) : null, bulkGen ? /*#__PURE__*/React.createElement(BulkMenuGenerator, {
    onClose: () => setBulkGen(false),
    onDone: () => {
      menuSaved();
      catalogo.recargar(); // pudo crear alimentos nuevos
    }
  }) : null);
}

/* ── Catálogo: Ejercicios (Supabase) ── */
function AdmCatalogEjercicios({
  refresh, buscar
}) {
  const [exercises, setExercises] = React.useState(null);
  const [muscleGroups, setMuscleGroups] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const load = async () => {
    setExercises(await window.CBS.listExercises());
    setMuscleGroups(await window.CBS.listMuscleGroups());
  };
  React.useEffect(() => {
    load();
  }, []);
  const save = async () => {
    if (!form.name || !form.name.trim()) return setErr('Falta el nombre');
    // Si el formulario se abrió antes de que cargaran los músculos, el primero se ve elegido: ese es el que se guarda
    const muscle_group = form.muscle_group || groupOpts[0];
    if (!muscle_group) return setErr('Elige un grupo muscular');
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveExercise({ ...form, muscle_group });
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setForm(null);
    load();
    refresh();
  };
    const [exGroup, setExGroup] = React.useState('');
  const [exPillar, setExPillar] = React.useState('');
  const loading = exercises === null || muscleGroups === null;
  const groups = loading ? [] : [...new Set(exercises.map(e => e.muscle_group))].sort();
  const groupOpts = loading ? [] : muscleGroups.map(g => g.name);
  const exFiltered = loading ? [] : exercises.filter(e => {
    const matchSearch = cbCoincide(e.name, buscar);
    const matchGroup = !exGroup || e.muscle_group === exGroup;
    const matchPillar = !exPillar || pillarOf(e) === exPillar;
    return matchSearch && matchGroup && matchPillar;
  });
  const groupsFiltered = groups.filter(g => exFiltered.some(e => e.muscle_group === g));
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Entrenamiento (cat\xE1logo)"
  }, /*#__PURE__*/React.createElement(CbAccion, {
    right: /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setForm({
        load: 'moderada',
        muscle_group: groupOpts[0],
        pillar: 'hipertrofia'
      })
    }, "+ Nuevo ejercicio")
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginBottom: 16,
      flexWrap: 'wrap',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Todos los grupos'], ...groups.map(g => [g, g])],
    value: exGroup,
    onChange: e => setExGroup(e.target.value),
    style: {
      width: 200
    }
  }), /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Todos los pilares'], ...PILLAR_ORDER.filter(p => exercises && exercises.some(e => pillarOf(e) === p)).map(p => [p, PILLAR_LABEL[p]])],
    value: exPillar,
    onChange: e => setExPillar(e.target.value),
    style: {
      width: 180
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, exFiltered.length, " ejercicios")), loading ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "Cargando\u2026") : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
      gap: 14
    }
  }, groupsFiltered.map(g => /*#__PURE__*/React.createElement(Card, {
    key: g,
    pad: 16
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 13,
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
      color: cbColors.emerald700,
      marginBottom: 8
    }
  }, g), exFiltered.filter(e => e.muscle_group === g).map(e => /*#__PURE__*/React.createElement("div", {
    key: e.id,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '5px 0',
      borderBottom: '1px solid ' + cbColors.zinc100,
      fontSize: 13.5
    }
  }, /*#__PURE__*/React.createElement("span", null, e.name), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 4,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, PILLAR_LABEL[pillarOf(e)] || pillarOf(e)), /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, LOAD_LABEL[e.load] ? LOAD_LABEL[e.load] + ', fatiga ' + fatigaDe(e) : e.load), e.movement_category ? /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, e.region + ' · ' + e.movement_category) : null, e.video_url ? /*#__PURE__*/React.createElement("a", {
    href: e.video_url,
    target: "_blank",
    rel: "noopener",
    style: {
      fontSize: 11.5,
      color: cbColors.blue,
      textDecoration: 'none',
      fontWeight: 600
    }
  }, "\u25B6 ver") : null, /*#__PURE__*/React.createElement("button", {
    onClick: () => setForm(e),
    style: {
      border: 'none',
      background: 'none',
      cursor: 'pointer',
      color: cbColors.zinc400,
      fontSize: 12
    }
  }, cbE(CbIcon, { name: 'editar', size: 16 }))))))), !groupsFiltered.length && exSearch ? /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Sin ejercicios para \"", exSearch, "\"") : null), form ? /*#__PURE__*/React.createElement(Modal, {
    title: form.id ? 'Editar ejercicio' : 'Nuevo ejercicio',
    onClose: () => setForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: busy
    }, busy ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.name || '',
    onChange: e => setForm({
      ...form,
      name: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Grupo muscular"
  }, /*#__PURE__*/React.createElement(Select, {
    options: groupOpts,
    value: form.muscle_group || groupOpts[0],
    onChange: e => setForm({
      ...form,
      muscle_group: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Pilar (alto rendimiento)"
  }, /*#__PURE__*/React.createElement(Select, {
    options: PILLAR_ORDER.map(p => [p, PILLAR_LABEL[p]]),
    value: form.pillar || 'hipertrofia',
    onChange: e => setForm({
      ...form,
      pillar: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Rol sugerido (opcional, solo fuerza/potencia/accesorios)"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Sin rol sugerido'], ...ROLE_ORDER.map(r => [r, ROLE_LABEL[r]])],
    value: form.default_role || '',
    onChange: e => setForm({
      ...form,
      default_role: e.target.value || null
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Región de movimiento (opcional, escalera Alto rendimiento)"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Sin región'], ['Completo', 'Completo'], ['Inferior', 'Inferior'], ['Superior', 'Superior']],
    value: form.region || '',
    onChange: e => setForm({
      ...form,
      region: e.target.value || null,
      movement_category: e.target.value ? form.movement_category : null
    })
  })), form.region ? /*#__PURE__*/React.createElement(Field, {
    label: "Categoría de movimiento"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Sin categoría'], ...(MOVEMENT_CATEGORIES[form.region] || []).map(c => [c.categoria, c.categoria])],
    value: form.movement_category || '',
    onChange: e => setForm({
      ...form,
      movement_category: e.target.value || null
    })
  })) : null, /*#__PURE__*/React.createElement(Field, {
    label: "Carga"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['pesada', 'Pesada · 5–10 reps'], ['moderada', 'Moderada · 10–15 reps'], ['ligera', 'Ligera · 15–20 reps']],
    value: form.load || 'moderada',
    onChange: e => setForm({
      ...form,
      load: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Link de video (t\xE9cnica)"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.video_url || '',
    onChange: e => setForm({
      ...form,
      video_url: e.target.value
    }),
    placeholder: "https://youtube.com/\u2026"
  }))), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null) : null);
}

/* ── Catálogo: Hábitos (Supabase) ── */
function AdmCatalogHabitos({
  refresh, buscar
}) {
  const [habits, setHabits] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const load = async () => setHabits(await window.CBS.listHabits());
  React.useEffect(() => {
    load();
  }, []);
  const save = async () => {
    if (!form.name || !form.name.trim()) return setErr('Falta el nombre');
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveHabit(form);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setForm(null);
    load();
    refresh();
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 H\xE1bitos (cat\xE1logo)"
  }, /*#__PURE__*/React.createElement(CbAccion, {
    right: /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setForm({
        type: 'boolean'
      })
    }, "+ Nuevo h\xE1bito")
  }), habits === null ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "Cargando\u2026") : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
      gap: 14
    }
  }, habits.filter(h => cbCoincide(h.name, buscar)).map(h => /*#__PURE__*/React.createElement(Card, {
    key: h.id,
    pad: 16,
    onClick: () => setForm(h)
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: cbColors.emerald700
    }
  }, cbE(CbIcon, { name: habitIconName(h), size: 26 })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 14
    }
  }, h.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, h.type === 'numeric' ? `Meta: ${Number(h.target).toLocaleString()} ${h.unit}` : 'Sí / No diario')))))), form ? /*#__PURE__*/React.createElement(Modal, {
    title: form.id ? 'Editar hábito' : 'Nuevo hábito',
    onClose: () => setForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: busy
    }, busy ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.name || '',
    onChange: e => setForm({
      ...form,
      name: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "\xCDcono (emoji)"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.icon || '',
    onChange: e => setForm({
      ...form,
      icon: e.target.value
    }),
    placeholder: "\uD83D\uDCA7"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Tipo"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['boolean', 'Sí / No'], ['numeric', 'Numérico (meta)']],
    value: form.type || 'boolean',
    onChange: e => setForm({
      ...form,
      type: e.target.value
    })
  })), form.type === 'numeric' ? /*#__PURE__*/React.createElement(Field, {
    label: "Meta diaria"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: form.target ?? '',
    onChange: e => setForm({
      ...form,
      target: e.target.value
    })
  })) : null, form.type === 'numeric' ? /*#__PURE__*/React.createElement(Field, {
    label: "Unidad"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.unit || '',
    onChange: e => setForm({
      ...form,
      unit: e.target.value
    }),
    placeholder: "pasos, L, min"
  })) : null), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null) : null);
}

/* ── Progreso global ── */
function AdmProgresoGlobal({
  go,
  coachId
}) {
  const narrow = useCoachNarrow();
  const [patients, setPatients] = React.useState(null);
  const [sessions, setSessions] = React.useState([]);
  React.useEffect(() => {
    window.CBS.listPatients(coachId).then(setPatients);
    window.CBS.listAllSessionsByCoach(coachId).then(setSessions);
  }, [coachId]);
  if (patients === null) return cbE("div", { style: { padding: 20, color: cbColors.zinc500 } }, "Cargando…");
  const cols = narrow ? 'minmax(0,1fr) 72px 92px' : 'minmax(0,1fr) 180px 220px 110px';
  const since = CB.addDays(CB.TODAY, -6);
  return cbE("div", { "data-screen-label": "Admin · Progreso global" }, cbE(SectionTitle, null, "Entrenamiento"), !patients.length ? cbE(Card, null, cbE(Empty, {
    icon: "progreso", title: "Aún no tienes clientes vinculados", sub: "En cuanto agregues clientes y registren sesiones, su avance aparecerá aquí."
  })) : cbE(Card, null, cbE("div", {
    style: { display: 'grid', gridTemplateColumns: cols, gap: 10, fontSize: 12.5, fontWeight: 600, color: cbColors.zinc500, paddingBottom: 8, borderBottom: '1px solid ' + cbColors.zinc200 }
  }, cbE("div", null, "Cliente"), cbE("div", null, narrow ? "Sesiones" : "Sesiones registradas"), cbE("div", null, "Última sesión"), narrow ? null : cbE("div")), patients.map(p => {
    const mine = sessions.filter(s => s.patient_id === p.id);
    const last = mine.length ? mine.reduce((a, b) => a.date > b.date ? a : b) : null;
    const recent = mine.filter(s => s.date >= since).length;
    return cbE("div", {
      key: p.id, role: 'button', tabIndex: 0, onClick: () => go('clientes', p.id, 'progreso'), onKeyDown: e => e.key === 'Enter' && go('clientes', p.id, 'progreso'),
      style: { display: 'grid', gridTemplateColumns: cols, gap: 10, alignItems: 'center', padding: '11px 0', borderBottom: '1px solid ' + cbColors.zinc100, cursor: 'pointer', fontSize: 13.5 }
    }, cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 } }, cbE(Avatar, { text: cbInitials(p.name), size: 34, tone: p.sex === 'Masculino' ? 'violet' : 'emerald' }), cbE("b", null, p.name)), cbE("div", null, cbE("b", null, mine.length), cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500 } }, recent ? recent + ' en 7 días' : '')), cbE("div", null, last ? CB.fmtDate(last.date) : '—', last ? cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500 } }, cbDaysAgo(last.date)) : null), narrow ? null : cbE(Btn, { size: "sm", variant: "outline" }, "Abrir"));
  })), cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 10, padding: '0 4px' } }, "El peso, las medidas y las fotos de cada quien están en su ficha, en Progreso."));
}

/* ── Seguimiento (bandeja) ── */
/* ── Patrones de entrenamiento de varias semanas ──
   Solo reglas, sin IA. Cada aviso trae los datos que lo sustentan y, si no alcanzan, se dice en
   vez de suponer. Nunca cambia el programa. NÚMEROS POR VALIDAR POR AZAEL: están todos aquí. */
const CB_PATRONES = {
  semanas: 4, // semanas terminadas que se revisan
  minSemanas: 3, // con menos semanas registradas no se opina de días ni de series
  sesionesEstancado: 4, diasEstancado: 21, // mismo ejercicio sin mejorar
  sesionesEsfuerzo: 3, bajaRir: 1, // mismo peso, cada vez con menos RIR
  seriesPct: 60, minSeries: 6, // series registradas contra programadas, por músculo
  saltado: 0.75, // parte de las semanas en que no registró ese día
  diasMolestia: 42, vecesMolestia: 2
};
const CB_ZONAS = [['hombro', /\bhombros?\b/], ['rodilla', /\brodillas?\b/], ['espalda baja', /\b(espalda baja|lumbar(es)?|lumbago)\b/], ['espalda', /\bespalda\b(?! baja)/], ['cadera', /\bcaderas?\b/], ['ingle', /\bingles?\b/], ['tobillo', /\btobillos?\b/], ['pie', /\bpies?\b/], ['muñeca', /\bmunecas?\b/], ['codo', /\bcodos?\b/], ['cuello', /\b(cuello|cervical(es)?)\b/], ['isquiotibiales', /\b(isquios?|isquiotibial(es)?|femoral(es)?)\b/], ['pantorrilla', /\b(pantorrillas?|gemelos?)\b/], ['cuádriceps', /\bcuadriceps\b/], ['pecho', /\b(pecho|pectoral(es)?)\b/], ['bíceps', /\bbiceps\b/], ['tríceps', /\btriceps\b/], ['mano', /\bmanos?\b/]];
const CB_DOLOR = /\b(dolor|dolores|duele|duelen|dolio|dolieron|doliendo|dolia|adolorid|molest|incomod|lesion|lastim|inflam|pinch|punzad|tiron|ardor)/;
const CB_SIN_DOLOR = /\b(sin|no|nada|ningun|ninguna|cero|nunca|tampoco)\b/;
function cbMolestias(textos) {
  const zonas = {};
  textos.forEach(({ date, text }) => {
    const plano = (text || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Por frase: "sin dolor de rodilla, pero me molestó el hombro" solo cuenta el hombro.
    plano.split(/[.,;\n!?]|\bpero\b|\baunque\b/).forEach(f => {
      const m = f.match(CB_DOLOR);
      if (!m || CB_SIN_DOLOR.test(f.slice(0, m.index))) return;
      CB_ZONAS.forEach(([z, re]) => { if (re.test(f)) (zonas[z] = zonas[z] || {})[date] = text.trim(); });
    });
  });
  return zonas;
}
// La app llena el RIR con el programado y el paciente puede dejarlo así. Solo si difiere (o no había
// uno programado) se sabe que lo escribió la persona.
function cbRirEscrito(log, s) {
  if (s.rir == null || s.rir === '') return false;
  const rx = (log.rxByExercise || {})[s.exercise_id];
  const plan = rx && rx.rir != null && rx.rir !== '' ? Number(rx.rir) : NaN;
  return isNaN(plan) || plan !== Number(s.rir);
}
function cbPatronesDe(program, logs, textos, today) {
  const C = CB_PATRONES, found = [], missing = [];
  const f = d => CB.fmtDate(d), r1 = n => Math.round(n * 10) / 10;
  const kinds = ['hipertrofia', 'fuerza'];
  // Molestias: no dependen del programa
  const desde = CB.addDays(today, -C.diasMolestia);
  const recientes = textos.filter(t => t.date >= desde && t.date <= today && (t.text || '').trim());
  if (!recientes.length) missing.push('Molestias: no hay notas ni comentarios escritos en ' + C.diasMolestia / 7 + ' semanas.');
  const zonas = cbMolestias(recientes);
  Object.keys(zonas).forEach(z => {
    const ds = Object.keys(zonas[z]).sort();
    if (ds.length >= C.vecesMolestia) found.push({ id: 'dolor-' + z, title: 'Molestia repetida: ' + z, data: 'La mencionó ' + ds.length + ' días en ' + C.diasMolestia / 7 + ' semanas.', list: ds.slice(-3).map(d => f(d) + ': “' + zonas[z][d] + '”') });
  });
  if (!program || !program.weeks || !program.weeks.length) {
    missing.push('Entreno: no tiene programa activo o no se pudo leer.');
    return { found, missing };
  }
  if (!logs.length) {
    missing.push('Entreno: no hay sesiones de este programa que comparar.');
    return { found, missing };
  }
  const weekOf = n => program.weeks.find(w => w.week === n);
  const deload = n => (weekOf(n) || {}).phase === 'descarga';

  // Por ejercicio: solo hipertrofia y fuerza del bloque principal, fuera de semanas de descarga.
  const info = {}, warm = new Set();
  program.weeks.forEach(w => w.days.forEach(d => d.exercises.forEach(e => {
    if (e.section !== 'principal') warm.add(d.id + '|' + e.exerciseId);
    else if (kinds.includes(e.pillar)) info[e.exerciseId] = e;
  })));
  const byEx = {};
  logs.slice().sort((a, b) => a.date < b.date ? -1 : 1).forEach(l => {
    if (deload(l.week_number)) return;
    const per = {};
    l.sets.forEach(s => {
      const w = parseFloat(s.weight_kg), n = parseInt(s.reps);
      if (!info[s.exercise_id] || warm.has(l.program_day_id + '|' + s.exercise_id) || !(w > 0) || !(n > 0)) return;
      (per[s.exercise_id] = per[s.exercise_id] || []).push({ w, n, rir: s.rir == null || s.rir === '' ? null : parseFloat(s.rir), own: cbRirEscrito(l, s) });
    });
    Object.keys(per).forEach(id => {
      const sets = per[id], best = sets.reduce((a, b) => b.w * (1 + b.n / 30) > a.w * (1 + a.n / 30) ? b : a);
      const rirs = sets.some(s => s.own) ? sets.map(s => s.rir).filter(x => x != null && !isNaN(x)) : [];
      const w = Math.max(...sets.map(s => s.w)), top = sets.filter(s => s.w === w);
      (byEx[id] = byEx[id] || []).push({ date: l.date, best, e1: best.w * (1 + best.n / 30), w, reps: top.reduce((a, s) => a + s.n, 0) / top.length, rir: rirs.length ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null });
    });
  });
  const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  let comparables = 0, conRir = 0;
  Object.keys(byEx).forEach(id => {
    const all = byEx[id], name = info[id].name;
    if (days(all[all.length - 1].date, today) > 14) return; // ya no lo está haciendo
    const st = all.slice(-C.sesionesEsfuerzo);
    let harder = false;
    if (st.length === C.sesionesEsfuerzo && st.every(x => x.rir != null)) {
      conRir++;
      harder = st.every((x, i) => !i || Math.abs(x.w - st[0].w) < 0.5 && x.reps <= st[0].reps + 0.5 && x.rir <= st[i - 1].rir) && st[0].rir - st[st.length - 1].rir >= C.bajaRir;
      if (harder) found.push({ id: 'esfuerzo-' + id, title: name + ': el mismo peso le cuesta más', data: st[0].w + ' kg en ' + st.length + ' sesiones, con RIR promedio ' + st.map(x => r1(x.rir)).join(' → ') + ' (menos RIR es más esfuerzo).', list: [f(st[0].date) + ' a ' + f(st[st.length - 1].date)] });
    }
    // Ventana: las sesiones más recientes que cubran al menos esos días.
    let k = all.length - C.sesionesEstancado;
    while (k > 0 && days(all[k].date, all[all.length - 1].date) < C.diasEstancado) k--;
    if (k < 0 || days(all[k].date, all[all.length - 1].date) < C.diasEstancado) return;
    comparables++;
    const win = all.slice(k), first = win[0], last = win[win.length - 1];
    // Si con lo mismo le sobra más (sube el RIR), sí está mejorando.
    const easier = first.rir != null && last.rir != null && last.rir - first.rir >= 1;
    if (!easier && win.slice(1).every(x => x.e1 <= first.e1 + 0.01)) found.push({ id: 'estancado-' + id, title: name + ': sin mejora', data: win.length + ' sesiones en ' + days(first.date, last.date) + ' días sin superar ' + first.best.w + ' kg × ' + first.best.n + '.', list: ['Mejor serie: ' + win.slice(-6).map(x => x.best.w + '×' + x.best.n).join(', ')] });
  });
  if (!comparables) missing.push('Avance por ejercicio: hacen falta ' + C.sesionesEstancado + ' sesiones con peso del mismo ejercicio en ' + C.diasEstancado / 7 + ' semanas.');
  if (!conRir) missing.push('Esfuerzo: hacen falta ' + C.sesionesEsfuerzo + ' sesiones seguidas del mismo ejercicio con un RIR distinto al programado. Si es igual, no se sabe si lo revisó o lo dejó como venía.');

  // Por semana terminada del programa. Una semana sin nada registrado no se cuenta como fallada.
  const start = program.startDate;
  const cur = start ? Math.floor((new Date(today) - new Date(start)) / 6048e5) + 1 : 0;
  const past = program.weeks.filter(w => w.week < cur && w.week >= cur - C.semanas);
  const used = past.filter(w => logs.some(l => l.week_number === w.week));
  const empty = past.length - used.length;
  if (used.length < C.minSemanas) {
    missing.push('Días saltados y series por músculo: hacen falta ' + C.minSemanas + ' semanas terminadas con registro; hay ' + used.length + '.');
    return { found, missing };
  }
  if (empty) missing.push((empty === 1 ? '1 semana' : empty + ' semanas') + ' sin ningún registro: no se sabe si no entrenó o no lo anotó, así que no se contó.');
  const names = used.map(w => w.week).join(', ');
  const byDay = {};
  used.forEach(w => w.days.forEach(d => {
    // Deporte y recuperación no se registran como sesión: su falta no dice nada.
    if (['deporte', 'recuperacion'].includes(d.sessionType) || !d.exercises.some(e => e.section === 'principal')) return;
    const x = byDay[d.dayIndex] = byDay[d.dayIndex] || { name: d.name, total: 0, miss: [] };
    x.total++;
    x.name = d.name;
    if (!logs.some(l => l.program_day_id === d.id && l.week_number === w.week)) x.miss.push(w.week);
  }));
  Object.keys(byDay).forEach(k => {
    const x = byDay[k];
    if (x.total >= C.minSemanas && x.miss.length / x.total >= C.saltado) found.push({ id: 'dia-' + k, title: 'Casi nunca registra el día “' + x.name + '”', data: 'Faltó en ' + x.miss.length + ' de ' + x.total + ' semanas.', list: ['Semanas del programa sin ese día: ' + x.miss.join(', ')] });
  });
  const plan = {}, done = {};
  used.forEach(w => {
    w.days.forEach(d => d.exercises.forEach(e => { if (e.section === 'principal' && kinds.includes(e.pillar) && e.group) plan[e.group] = (plan[e.group] || 0) + (parseInt(e.sets) || 0); }));
    logs.filter(l => l.week_number === w.week).forEach(l => l.sets.forEach(s => {
      const g = s.exercises && s.exercises.muscle_group;
      if (g && parseInt(s.reps) > 0 && !warm.has(l.program_day_id + '|' + s.exercise_id)) done[g] = (done[g] || 0) + 1;
    }));
  });
  const low = Object.keys(plan).filter(g => plan[g] >= C.minSeries && (done[g] || 0) / plan[g] * 100 < C.seriesPct).sort((a, b) => (done[a] || 0) / plan[a] - (done[b] || 0) / plan[b]);
  if (low.length) found.push({ id: 'series', title: 'Menos series de las programadas', data: 'Semanas ' + names + ' del programa, series registradas contra programadas:', list: low.map(g => g + ': ' + (done[g] || 0) + ' de ' + plan[g] + ' (' + Math.round((done[g] || 0) / plan[g] * 100) + '%)') });
  return { found, missing };
}
/* ── Revisión semanal ──
   Cuando termina la semana del programa de un cliente, dice a quién revisar, en qué fase va, cómo respondió y qué dato lo
   sustenta. Solo avisa y sugiere: nunca cambia un programa ni escribe en la base. NÚMEROS POR VALIDAR POR AZAEL: están todos
   aquí, salvo los de fase (AVISO_FASE) y los de carga, que la app ya usaba. */
const CB_REVISION = {
  cumple: 60, // % de sesiones registradas para poder decir cómo respondió (el mismo de Semana)
  base: 3, bajaPrep: 3, // semanas para saber lo habitual en esa persona, y cuántos puntos de 25 tiene que bajar
  prep: 15, // sin historial: donde empieza la zona reducida del cuestionario
  dolor: 2, // dolor muscular promedio al salir de introducción (1 = mucho, 5 = nada)
  sinRegistro: 2, // semanas seguidas sin registrar para ponerlo primero
  diasMolestia: 14, vecesMolestia: 2 // días distintos en que la mencionó
};
// Orden de importancia dentro de cada nivel
const CB_ORDEN_AVISOS = ['molestia', 'fin', 'vacia', 'cayo', 'carga', 'sin-registro', 'poco-registro', 'estancado', 'cansancio', 'adolorido', 'musculo', 'mencion', 'sin-subir', 'descarga', 'pesos', 'rango', 'primera'];
// Deporte y recuperación no se registran como sesión: su falta no dice nada.
const cbDiasDeSemana = w => w.days.filter(d => !['deporte', 'recuperacion'].includes(d.sessionType) && d.exercises.some(e => e.section === 'principal'));
const cbSemanaDeHoy = program => program.startDate ? Math.floor((new Date(CB.TODAY) - new Date(program.startDate)) / 6048e5) + 1 : null;
const cbLugarDelDia = (program, dow) => (dow - diaDeLaSemana(program.startDate) + 7) % 7;
const cbEmpiezaSemana = (program, n) => CB.addDays(String(program.startDate).slice(0, 10), (n - 1) * 7);
// La última semana que ya terminó: registró todas sus sesiones, ya pasaron sus días, o se acabó en el calendario.
// Quien va atrasado y en esos días hizo una semana anterior todavía no termina esta: no es que no haya entrenado.
function cbSemanaConcluida(program, logs) {
  const cur = cbSemanaDeHoy(program);
  return program.weeks.filter(w => {
    const dias = cbDiasDeSemana(w);
    if (!dias.length) return false;
    const hechas = new Set(logs.filter(l => l.week_number === w.week && (l.session_rpe != null || l.date < CB.TODAY)).map(l => l.program_day_id));
    if (dias.every(d => hechas.has(d.id))) return true;
    if (cur != null && !logs.some(l => l.week_number === w.week) && logs.some(l => l.week_number < w.week && l.date >= cbEmpiezaSemana(program, w.week))) return false;
    if (cur === w.week && dias.every(d => d.dayOfWeek)) return dias.every(d => cbLugarDelDia(program, d.dayOfWeek) < cbLugarDelDia(program, diaDeLaSemana(CB.TODAY)));
    return (cur == null || w.week < cur) && cbSemanaCompleta(program, logs, w.week);
  }).pop() || null;
}
// Cuándo termina la semana en la que va, para decir quién sigue. null = no hay ninguna por terminar.
function cbCuandoTermina(program, logs) {
  const cur = cbSemanaDeHoy(program), ya = cbSemanaConcluida(program, logs);
  const w = cur == null ? null : program.weeks.find(x => x.week >= Math.max(cur, ya ? ya.week + 1 : 1) && cbDiasDeSemana(x).length);
  if (!w) return null;
  const dias = cbDiasDeSemana(w), lugar = dias.every(d => d.dayOfWeek) ? Math.max(...dias.map(d => cbLugarDelDia(program, d.dayOfWeek))) : 6;
  return CB.addDays(cbEmpiezaSemana(program, w.week), lugar);
}
const cbNombreFase = (program, f) => !f ? '' : showsPerfTools(program) ? PHASE_LABEL_PERF[f].replace(/ \(.*/, '') : FASE_CORTA[f] || f;
const cbSeriesDeSemana = w => {
  const o = {};
  w.days.forEach(d => d.exercises.forEach(e => { if (e.section === 'principal' && VOL_GROUPS.includes(e.group)) o[e.group] = (o[e.group] || 0) + (parseInt(e.sets) || 0); }));
  return o;
};
const cbRirDeSemana = w => {
  const l = w.days.flatMap(d => d.exercises.filter(e => e.section === 'principal' && VOL_GROUPS.includes(e.group) && e.rir != null && e.rir !== '').map(e => Number(e.rir))).filter(n => !isNaN(n));
  const a = Math.min(...l), b = Math.max(...l);
  return !l.length ? '' : a === b ? 'RIR ' + a : 'RIR ' + a + ' a ' + b;
};
// null = no hay ninguna semana terminada que revisar.
function cbRevisar(p, program, logs, datos, alertas) {
  const w = program && program.weeks && program.weeks.length ? cbSemanaConcluida(program, logs) : null;
  if (!w) return null;
  const R = CB_REVISION, W = w.week, i = program.weeks.indexOf(w), sig = program.weeks[i + 1] || null;
  const avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null, r1 = n => String(Math.round(n * 10) / 10);
  const ejs = n => n + (n === 1 ? ' ejercicio' : ' ejercicios'), nombres = l => enLista(l.map(x => x.name), 3);
  const perf = program.goal === 'rendimiento', fase = w.phase || '', enFase = f => cbNombreFase(program, f).toLowerCase();
  const mios = logs.filter(l => l.week_number <= W), suyas = mios.filter(l => l.week_number === W);
  const motivos = [], avisa = (clave, nivel, que, por, hacer) => motivos.push({ clave, nivel, que, por, hacer });

  // ¿Cumple?
  const dias = cbDiasDeSemana(w), hechas = dias.filter(d => suyas.some(l => l.program_day_id === d.id)).length;
  const aparte = new Set(w.days.flatMap(d => d.exercises.filter(e => e.section !== 'principal').map(e => d.id + '|' + e.exerciseId)));
  const series = dias.reduce((a, d) => a + d.exercises.reduce((b, e) => b + (e.section === 'principal' ? parseInt(e.sets) || 0 : 0), 0), 0);
  const seriesHechas = suyas.reduce((a, l) => a + (l.sets || []).filter(s => parseInt(s.reps) > 0 && !aparte.has(l.program_day_id + '|' + s.exercise_id)).length, 0);
  // Semanas seguidas sin registrar nada, hasta esta
  const callada = n => program.startDate ? !logs.some(l => l.date >= cbEmpiezaSemana(program, n) && l.date < cbEmpiezaSemana(program, n + 1)) : !logs.some(l => l.week_number === n);
  let sin = 0;
  for (let k = i; k >= 0 && callada(program.weeks[k].week); k--) if (cbDiasDeSemana(program.weeks[k]).length) sin++;
  const poco = hechas / dias.length * 100 < R.cumple;

  // ¿Progresa? Contra su mejor semana de este bloque, sin contar descargas.
  const r = leerFase(program, mios, W);
  const cambios = r.ejercicios.filter(e => e.cambio[W] != null).sort((a, b) => a.cambio[W] - b.cambio[W]);
  const suben = cambios.filter(e => e.cambio[W] > AVISO_FASE.estancado), bajan = cambios.filter(e => e.cambio[W] < -AVISO_FASE.estancado);
  const progresa = cambios.length > 0 && suben.length >= cambios.length / 2;
  const cayo = !poco && cambios.length > 0 && r.caida != null && r.caida <= AVISO_FASE.caida;
  const bloque = r.ejercicios.filter(e => e.total != null), quietos = bloque.filter(e => e.total <= AVISO_FASE.estancado);
  const resumen = bloque.length ? 'En el bloque subió en ' + (bloque.length - quietos.length) + ' de ' + ejs(bloque.length) + (quietos.length ? '. Sin avance: ' + nombres(quietos) : '') + '.' : 'No hay dos semanas con peso registrado para comparar.';
  const avance = cambios.length ? suben.length ? 'Subió en ' + suben.length + ' de ' + ejs(cambios.length) + '.' : 'No subió en ninguno de sus ' + ejs(cambios.length) + '.' : '';

  // ¿Se recupera? El cuestionario de los días que entrenó, contra lo suyo.
  const prepDe = (n, campo = 'total') => { const f = new Set(logs.filter(l => l.week_number === n).map(l => l.date)); return avg(datos.readiness.filter(x => x.patient_id === p.id && f.has(x.date) && x[campo] != null).map(x => x[campo])); };
  const prep = prepDe(W), dolor = prepDe(W, 'soreness'), dolido = dolor != null && dolor <= R.dolor;
  const antes = program.weeks.slice(Math.max(0, i - 6), i).filter(x => x.phase !== 'descarga').map(x => prepDe(x.week)).filter(x => x != null);
  const suyo = antes.length >= R.base ? avg(antes) : null;
  const menos = prep != null && (suyo != null ? suyo - prep >= R.bajaPrep : prep < R.prep);
  const rpeDe = n => avg(logs.filter(l => l.week_number === n && l.session_rpe != null).map(l => Number(l.session_rpe)));
  const rpe = rpeDe(W), rpeAntes = i ? rpeDe(program.weeks[i - 1].week) : null;
  const carga = alertas.find(a => a.type === 'acwr' && a.semana >= W), cuesta = alertas.find(a => a.type === 'rpe' && a.semana === W);
  const ck = datos.checkins.filter(c => c.patient_id === p.id).sort((a, b) => a.week_date < b.week_date ? 1 : -1)[0];
  const reciente = ck && ck.week_date >= CB.addDays(CB.TODAY, -7) ? checkinFlagsCoach(Object.fromEntries((ck.checkin_answers || []).map(a => [a.question_key, a.value]))) : [];
  const textoPrep = prep == null ? '' : 'Preparación ' + r1(prep) + ' de 25' + (suyo != null ? '; lo suyo es ' + r1(suyo) : '') + '.';

  // ¿Algo le molesta? Lo que escribió en sus sesiones y en su check-in.
  const desde = CB.addDays(CB.TODAY, 1 - R.diasMolestia), iniW = suyas.map(l => l.date).sort()[0] || CB.addDays(CB.TODAY, -7);
  const escrito = logs.map(l => ({ date: l.date, text: l.notes })).concat(datos.checkins.filter(c => c.patient_id === p.id).flatMap(c => [c.patient_difficult, c.patient_comment].map(text => ({ date: c.week_date, text })))).filter(x => x.date >= desde && x.date <= CB.TODAY && (x.text || '').trim());
  const zonas = cbMolestias(escrito);
  // Solo si la volvió a mencionar esta semana: lo de antes ya se avisó.
  const mol = Object.keys(zonas).map(z => { const d = Object.keys(zonas[z]).sort(); return { zona: z, dias: d, texto: zonas[z][d[d.length - 1]] }; }).filter(m => m.dias[m.dias.length - 1] >= iniW).sort((a, b) => b.dias.length - a.dias.length);
  const peor = mol[0], cita = m => '“' + (m.texto.length > 90 ? m.texto.slice(0, 88).trim() + '…' : m.texto) + '” (' + CB.fmtDate(m.dias[m.dias.length - 1]) + ')';
  let coincide = [];
  if (peor && peor.dias.length >= R.vecesMolestia) {
    const nombre = {};
    program.weeks.forEach(x => x.days.forEach(d => d.exercises.forEach(e => { if (e.section === 'principal') nombre[e.exerciseId] = e.name; })));
    const hizo = peor.dias.map(d => new Set(logs.filter(l => l.date === d).flatMap(l => (l.sets || []).map(s => s.exercise_id)))).filter(x => x.size);
    if (hizo.length >= 2) coincide = [...hizo[0]].filter(id => nombre[id] && hizo.every(x => x.has(id))).map(id => nombre[id]);
  }

  // Lo que sigue
  const ahora = cbSeriesDeSemana(w), luego = sig ? cbSeriesDeSemana(sig) : {}, suma = o => Object.values(o).reduce((a, b) => a + b, 0);
  const mueve = Object.keys({ ...ahora, ...luego }).map(g => ({ g, n: (luego[g] || 0) - (ahora[g] || 0) })).filter(x => x.n);
  const dif = suma(luego) - suma(ahora), vacia = !!sig && !cbDiasDeSemana(sig).length && !sig.days.some(d => ['deporte', 'recuperacion'].includes(d.sessionType));
  const sigue = !sig ? null : { semana: sig.week, fase: cbNombreFase(program, sig.phase), vacia, series: suma(luego), dif, mueve, rir: cbRirDeSemana(sig) };

  // ── Primero ──
  if (peor && peor.dias.length >= R.vecesMolestia) avisa('molestia', 2, 'Revisa su molestia de ' + peor.zona, 'La mencionó ' + peor.dias.length + ' días en 2 semanas' + (coincide.length ? '. Esos días coincidió: ' + enLista(coincide, 3) : '') + '.', 'molestia');
  const pasadas = program.startDate ? Math.round((new Date(CB.TODAY) - new Date(cbEmpiezaSemana(program, W + 1))) / 6048e5) : 0;
  const borrador = (datos.borradores || []).filter(x => x.patient_id === p.id).sort((a, b) => a.created_at < b.created_at ? 1 : -1)[0];
  if (!sig) avisa('fin', 2, 'Terminó su programa: ' + (borrador ? 'falta activar' : 'toca') + ' el siguiente bloque', (pasadas > 0 ? 'Lleva ' + (pasadas === 1 ? '1 semana' : pasadas + ' semanas') + ' sin programa. ' : '') + (borrador ? '“' + borrador.name + '” ya está en borrador. ' : '') + resumen, borrador ? 'detalle' : 'nuevo');
  else if (vacia) avisa('vacia', 2, 'La semana ' + sig.week + ' no tiene ejercicios', 'Es la que sigue, y así la va a ver tu cliente.', 'programa');
  const suave = fase === 'descarga' && sin < R.sinRegistro; // en descarga, una sesión de menos no cambia la decisión
  if (!hechas && !suave) avisa('sin-registro', sin >= R.sinRegistro ? 2 : 1, sin >= R.sinRegistro ? 'Escríbele: lleva ' + sin + ' semanas sin registrar' : 'Pregúntale antes de ajustar', (sin < R.sinRegistro ? 'No registró ninguna sesión. ' : logs.length ? 'Su última sesión fue el ' + CB.fmtDate(logs.map(l => l.date).sort().pop()) + '. ' : 'No ha registrado ninguna sesión de este programa. ') + 'No se sabe si no entrenó o no lo anotó.', 'escribir');
  else if (poco && !suave) avisa('poco-registro', 1, 'Pregúntale antes de ajustar', 'Registró ' + hechas + ' de ' + dias.length + ' sesiones: con tan poco no se sabe cómo respondió.', 'escribir');
  if (cayo && !(sig && sig.phase === 'descarga')) {
    const otra = avg(r.ejercicios.map(e => e.cambio[r.semanas[0]]).filter(x => x != null)), dos = otra != null && otra <= AVISO_FASE.caida;
    avisa('cayo', 2, 'Bajó el rendimiento: revisa ' + (r.paso && !perf ? 'si toca descarga' : 'qué pasó'), 'Levantó ' + r1(-r.caida) + '% menos que en su mejor semana; bajó en ' + bajan.length + ' de ' + ejs(cambios.length) + '.' + (dos ? ' Es la segunda semana seguida.' : ''), r.paso && !perf && sig ? 'descarga' : 'detalle');
  }
  if (carga) avisa('carga', 2, (carga.semana > W ? 'Esta semana subió' : 'Subió') + ' mucho la carga: revisa cómo se recupera', (carga.semana > W ? 'En la semana ' + carga.semana + ' lleva ' : 'Hizo ') + carga.veces + ' veces su promedio de 4 semanas. ' + (textoPrep || 'No contestó el cuestionario de preparación.'), 'detalle');
  // ── Revisar ──
  const noSube = !perf && !!sig && !vacia && sig.phase === 'acumulacion' && fase !== 'acumulacion' && dif <= 0 ? 'Lleva ' + suma(luego) + ', ' + (dif ? 'menos que' : 'igual que') + ' la ' + W + '.' : '';
  if (fase === 'descarga' && sig && !vacia) avisa('descarga', 1, 'Terminó su descarga: revisa el bloque que sigue', (noSube ? 'La semana ' + sig.week + ' no sube series: ' + noSube.charAt(0).toLowerCase() + noSube.slice(1) + ' ' : '') + resumen, noSube ? 'dosificacion' : 'programa');
  let enRango = false;
  // Lo demás, solo si registró lo suficiente para decir algo
  if (!poco) {
    if (!perf && r.paso === 'mantenimiento' && sig && sig.phase === 'acumulacion') avisa('estancado', 1, 'Lleva 2 semanas sin avanzar: revisa si toca ' + enFase('mantenimiento'), 'Sin avance en ' + enLista(r.quietos.map(m => m.g.toLowerCase())) + '.', 'mantenimiento');
    else if (!perf && fase === 'acumulacion' && sig) {
      const q = r.quietos.filter(m => mueve.some(x => x.g === m.g && x.n > 0));
      if (q.length) avisa('musculo', 1, 'No subas series de ' + enLista(q.map(m => m.g.toLowerCase())) + ' todavía', 'Lleva 2 semanas sin avanzar y la semana ' + sig.week + ' le suma ' + mueve.filter(x => q.some(m => m.g === x.g)).reduce((a, x) => a + x.n, 0) + '.', 'dosificacion');
    }
    if ((menos || cuesta) && !progresa && !cayo && fase !== 'descarga' && !(sig && sig.phase === 'descarga')) avisa('cansancio', 1, 'Llega más cansado: no le subas todavía', [textoPrep, cuesta ? 'Su RPE subió 3 semanas seguidas con el mismo trabajo: ' + cuesta.valores.join(', ') + '.' : '', avance].filter(Boolean).join(' '), 'detalle');
    if (!perf && fase === 'introduccion' && sig && sig.phase !== 'introduccion' && dolido) avisa('adolorido', 1, 'Sigue muy adolorido: quizá otra semana de introducción', 'Dolor muscular ' + r1(dolor) + ' de 5, donde 1 es mucho.', 'dosificacion');
    if (noSube && fase !== 'descarga') avisa('sin-subir', 1, 'La semana ' + sig.week + ' empieza acumulación y no sube series', noSube, 'dosificacion');
    if (sig && !vacia && sig.phase !== 'descarga' && fase !== 'descarga' && !cayo) {
      const listos = cambios.length ? listosParaSubir(sesionesPorEjercicio(sinDescargas(program, mios))).filter(o => o.kg > 0 && parchesDeCarga(program, sig.week, o.id, 0).length && !cargaPuesta(program, sig.week, o.id)) : [];
      if (listos.length) avisa('pesos', 1, 'Súbele el peso en ' + ejs(listos.length), nombres(listos) + ': dos sesiones seguidas al tope del rango.', 'analitica');
      // Primera semana del bloque: todavía no hay con qué comparar, pero ya se ve si el peso le quedó en el rango.
      if (!cambios.length) {
        const por = {};
        suyas.forEach(l => (l.sets || []).forEach(s => {
          const d = dias.find(x => x.id === l.program_day_id), e = d && d.exercises.find(x => x.exerciseId === s.exercise_id && x.section === 'principal'), rg = e && !e.technique && rangoReps(e.reps), n = parseInt(s.reps);
          if (!rg || !(n > 0) || !(parseFloat(s.weight_kg) > 0) || esAsistido(e.name)) return;
          const x = por[e.exerciseId] = por[e.exerciseId] || { name: e.name, n: 0, abajo: 0, arriba: 0 }, margen = rg[0] === rg[1] ? 2 : 0; // "10" a secas no es un rango
          x.n++;
          if (n < rg[0] - margen) x.abajo++;
          if (n > rg[1] + margen) x.arriba++;
        }));
        const l = Object.values(por).filter(x => x.n > 1), pesado = l.filter(x => x.abajo >= x.n / 2), ligero = l.filter(x => x.arriba >= x.n / 2);
        enRango = l.length > 0 && !pesado.length && !ligero.length;
        if (pesado.length || ligero.length) avisa('rango', 1, 'Ajusta el peso en ' + ejs(pesado.length + ligero.length), [pesado.length ? 'No llegó a las repeticiones en ' + nombres(pesado) + '.' : '', ligero.length ? 'Se pasó en ' + nombres(ligero) + '.' : ''].filter(Boolean).join(' '), 'programa');
      }
    }
  }
  if (peor && peor.dias.length < R.vecesMolestia) avisa('mencion', 1, 'Pregúntale por su molestia de ' + peor.zona, cita(peor), 'molestia');
  if (!motivos.length && !i && sig) avisa('primera', 1, 'Terminó su primera semana: revisa cómo le fue', 'Registró ' + hechas + ' de ' + dias.length + ' sesiones' + (enRango ? ' y sus pesos quedaron en el rango' : '') + '. Todavía no hay otra semana para comparar.', 'programa');
  const orden = m => CB_ORDEN_AVISOS.indexOf(m.clave);
  motivos.sort((a, b) => b.nivel - a.nivel || orden(a) - orden(b));

  const deSigue = !sig ? '' : sig.phase === 'descarga' && fase !== 'descarga' ? 'Sigue su descarga.' : 'Sigue la semana ' + sig.week + (sigue.fase && sig.phase !== fase ? ', ' + sigue.fase.toLowerCase() : '') + (dif > 0 ? ', con ' + dif + (dif === 1 ? ' serie más.' : ' series más.') : dif < 0 ? ', con ' + -dif + ' menos.' : ', con las mismas series.');
  const preguntas = [
    ['¿Cumple?', hechas + ' de ' + dias.length + (dias.length === 1 ? ' sesión' : ' sesiones'), hechas ? seriesHechas + ' de ' + series + ' series.' : 'No se sabe si no entrenó o no lo anotó.', poco ? 'mal' : hechas < dias.length ? 'ojo' : 'ok'],
    ['¿Progresa?', fase === 'descarga' ? 'Está en descarga' : poco || !cambios.length ? 'Aún no se sabe' : cayo ? 'Bajó' : progresa ? 'Sí' : suben.length ? 'A medias' : bajan.length ? 'Bajó un poco' : 'Igual', !hechas ? 'Sin registro no hay con qué comparar.' : fase === 'descarga' ? 'Baja a propósito. ' + resumen : !cambios.length ? 'No hay otra semana de este bloque con peso registrado.' : avance, poco || !cambios.length || fase === 'descarga' ? '' : cayo ? 'mal' : progresa ? 'ok' : 'ojo'],
    ['¿Se recupera?', prep == null ? 'Sin dato' : menos ? suyo == null ? 'Poco' : 'Menos que antes' : dolido ? 'Sigue adolorido' : 'Sí', [textoPrep || 'No contestó el cuestionario de preparación.', dolido ? 'Dolor muscular ' + r1(dolor) + ' de 5, donde 1 es mucho.' : '', rpe != null ? 'RPE ' + r1(rpe) + (rpeAntes != null ? ', antes ' + r1(rpeAntes) : '') + '.' : '', reciente.length ? 'Su check-in dice: ' + reciente.join(', ') + '.' : ''].filter(Boolean).join(' '), prep == null ? '' : menos || dolido ? 'ojo' : 'ok'],
    ['¿Algo le molesta?', mol.length ? enLista(mol.map(m => m.zona)) : escrito.some(x => x.date >= iniW) ? 'No lo mencionó' : 'Sin dato', mol.length ? cita(peor) : escrito.some(x => x.date >= iniW) ? 'Ni en sus notas ni en su check-in.' : 'No dejó notas ni check-in.', mol.length ? peor.dias.length >= R.vecesMolestia ? 'mal' : 'ojo' : '']
  ];
  const m = motivos[0];
  return { patient: p, program, semana: W, semanas: program.weeks.length, fase: cbNombreFase(program, fase), motivos, clave: m ? m.clave : '', nivel: m ? m.nivel : 0, que: m ? m.que : progresa ? 'Va bien' : 'Sin avisos', por: m ? m.por : cayo ? 'Bajó ' + r1(-r.caida) + '% contra su mejor semana, y ya sigue su descarga.' : (avance || 'Registró ' + hechas + ' de ' + dias.length + ' sesiones.') + ' ' + deSigue, checkin: !!ck && ck.status === 'submitted', preguntas, sigue, cambios, hechas, total: dias.length, sin, zona: peor ? peor.zona : '', ultima: Math.max(W, ...logs.map(l => l.week_number || 0)) };
}
const cbTituloSemana = f => 'Semana ' + f.semana + ' de ' + f.semanas + ' concluida' + (f.fase ? ' · ' + f.fase : '');
// Lo que se necesita para revisar a alguien. El programa y sus registros salen de quien llama; aquí, lo demás.
const cbDatosRevision = ids => window.CBS.getCoachReview(ids, CB.addDays(CB.TODAY, -63)).then(r => { if (r.error) throw new Error(r.error); return r.data; });
// El programa o sus registros llegaron vacíos, pero en la base sí hay: no se leyó.
const cbSinLeer = (id, t, datos) => !t || !t.program ? datos.programs.some(x => x.patient_id === id) : !t.logs.length && datos.workouts.some(l => l.program_id === t.program.id);
let cbRevCache = null;
function cbLoadRevision(patients) {
  const active = patients.filter(p => p.status === 'active' && (p.services || 'ambos') !== 'nutricion');
  const key = active.map(p => p.id).join(',');
  if (cbRevCache && cbRevCache.key === key && Date.now() - cbRevCache.at < 3e5) return cbRevCache.promise;
  const c = cbRevCache = { key, at: Date.now(), valor: null };
  c.promise = (!active.length ? Promise.resolve({ filas: [], faltan: [], siguiente: null }) : Promise.all([cbLoadTraining(patients), cbLoadCoachAlerts(patients), cbDatosRevision(active.map(p => p.id))]).then(([training, alertas, datos]) => {
    const de = p => training.find(t => t.patientId === p.id), faltan = active.filter(p => cbSinLeer(p.id, de(p), datos)), bien = active.filter(p => !faltan.includes(p) && de(p).program);
    const fines = bien.map(p => ({ patient: p, fecha: cbCuandoTermina(de(p).program, de(p).logs) })).filter(x => x.fecha).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
    return { faltan, siguiente: fines[0] || null, filas: bien.map(p => cbRevisar(p, de(p).program, de(p).logs, datos, (alertas.find(a => a.patientId === p.id) || { alerts: [] }).alerts)).filter(Boolean) };
  })).then(v => { c.valor = v; return v; });
  c.promise.catch(() => { if (cbRevCache === c) cbRevCache = null; });
  return c.promise;
}
// De una sola persona, con su programa como está ahora. Deja al día lo que ya se había leído para Inicio.
async function cbRevisarUno(p, program) {
  const [logs, previos, datos] = await Promise.all([window.CBS.listWorkoutLogs(program.id), window.CBS.listPreviousLoad(program), cbDatosRevision([p.id])]);
  if (cbSinLeer(p.id, { program, logs }, datos)) throw new Error('Sin registros');
  const fila = cbRevisar(p, program, logs, datos, cbAlertasDe(program, logs, previos));
  const v = cbRevCache && cbRevCache.valor;
  if (v) { v.filas = v.filas.filter(f => f.patient.id !== p.id).concat(fila || []); window.dispatchEvent(new Event('cb-revisadas')); }
  return fila;
}
// "Ya lo revisé": la última semana que marcaste de cada programa. Vive en este navegador; no toca la base.
const cbLeerRevisadas = () => { try { return JSON.parse(localStorage.getItem('cb_revisadas') || '{}') || {}; } catch (e) { return {}; } };
function cbMarcarRevisada(filas, si) {
  const r = cbLeerRevisadas();
  filas.forEach(f => { if (si) r[f.program.id] = { w: f.semana, d: CB.TODAY };else delete r[f.program.id]; });
  try { localStorage.setItem('cb_revisadas', JSON.stringify(r)); } catch (e) {}
  window.dispatchEvent(new Event('cb-revisadas'));
}
const cbYaRevisada = (r, f) => !!r[f.program.id] && r[f.program.id].w >= f.semana;
function useRevisadas() {
  const [r, setR] = React.useState(cbLeerRevisadas);
  React.useEffect(() => {
    const f = () => setR(cbLeerRevisadas());
    window.addEventListener('cb-revisadas', f);
    return () => window.removeEventListener('cb-revisadas', f);
  }, []);
  return r;
}
const cbOrdenRevision = (a, b) => b.nivel - a.nivel || CB_ORDEN_AVISOS.indexOf(a.clave) - CB_ORDEN_AVISOS.indexOf(b.clave) || a.patient.name.localeCompare(b.patient.name, 'es');
const cbPendientes = (v, r = cbLeerRevisadas()) => v ? v.filas.filter(f => !cbYaRevisada(r, f)).sort(cbOrdenRevision) : [];
const CB_ICONO_AVISO = { molestia: 'alerta', mencion: 'alerta', 'sin-registro': 'mensaje', 'poco-registro': 'mensaje', fin: 'entreno', vacia: 'entreno', descarga: 'entreno', pesos: 'entreno', rango: 'entreno' };
/* ── Inicio: semanas por revisar. Un renglón por cliente, nunca dos; quien no necesita nada va junto y cerrado. ── */
function RevisionInicio({ rev, onReintentar, go }) {
  const narrow = useCoachNarrow(), revisadas = useRevisadas();
  const [todas, setTodas] = React.useState(false), [verBien, setVerBien] = React.useState(false), [verYa, setVerYa] = React.useState(false), [ultimo, setUltimo] = React.useState(null);
  const gris = { fontSize: 13, color: cbColors.zinc500, lineHeight: 1.45 };
  const caja = (right, ...hijos) => cbE("div", { 'data-revision-inicio': true }, cbE(Card, { style: { marginBottom: 16 } }, cbE(SectionTitle, { style: { marginBottom: 4 }, right }, 'Semanas por revisar'), ...hijos));
  if (rev === null) return caja(null, cbE("div", { style: { ...gris, padding: '10px 0 4px' } }, 'Leyendo cómo les fue a tus clientes…'));
  if (rev === false) return caja(null, cbE("div", { role: 'alert', style: { fontSize: 13.5, lineHeight: 1.45, margin: '8px 0 12px' } }, 'No se pudo leer la semana de tus clientes. No significa que no hayan entrenado.'), cbE(Btn, { size: 'sm', variant: 'outline', onClick: onReintentar }, 'Reintentar'));
  if (!rev.filas.length && !rev.faltan.length && !rev.siguiente) return null; // nadie tiene programa
  const pend = cbPendientes(rev, revisadas), ver = pend.filter(f => f.nivel), bien = pend.filter(f => !f.nivel), ya = rev.filas.filter(f => cbYaRevisada(revisadas, f));
  const corto = f => f.patient.name.split(' ')[0];
  const marcar = l => { cbMarcarRevisada(l, true); setUltimo(l); };
  const abrir = f => go('clientes', f.patient.id, 'entreno');
  const tono = n => n === 2 ? [cbColors.red100, cbColors.red700] : n ? [cbColors.amber100, cbColors.amber700] : [cbColors.ok100, cbColors.ok700];
  const boton = (f, txt, onClick, variant = 'outline') => cbE(Btn, { key: txt, size: 'sm', variant, onClick, title: txt + ': ' + f.patient.name, style: { minHeight: narrow ? 44 : 36 } }, txt);
  const renglon = (f, i, acciones = [boton(f, 'Revisar', () => abrir(f)), boton(f, 'Ya lo revisé', () => marcar([f]), 'ghost')]) => cbE("div", { key: f.patient.id, 'data-revision': f.patient.id, 'data-aviso': f.clave, style: { display: 'flex', flexDirection: narrow ? 'column' : 'row', alignItems: narrow ? 'flex-start' : 'center', gap: narrow ? 8 : 14, padding: '12px 0', borderTop: i ? '1px solid ' + cbColors.zinc100 : 'none' } },
    cbE("button", { type: 'button', onClick: () => abrir(f), style: { flex: 1, minWidth: 0, width: narrow ? '100%' : undefined, display: 'flex', alignItems: 'flex-start', gap: 12, padding: 0, border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: cbColors.zinc900 } },
      cbE("span", { style: { width: 36, height: 36, borderRadius: 11, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: tono(f.nivel)[0], color: tono(f.nivel)[1] } }, cbE(CbIcon, { name: f.nivel ? CB_ICONO_AVISO[f.clave] || 'progreso' : 'ok', size: 18 })),
      cbE("span", { style: { flex: 1, minWidth: 0 } },
        cbE("span", { style: { display: 'block', fontSize: 13, color: cbColors.zinc500, lineHeight: 1.4 } }, cbE("b", { style: { fontSize: 14, color: cbColors.zinc900, marginRight: 8, display: narrow ? 'block' : undefined } }, f.patient.name), cbTituloSemana(f)),
        f.nivel ? cbE("span", { style: { display: 'block', fontWeight: 700, fontSize: 14.5, lineHeight: 1.35, margin: '2px 0 1px' } }, f.que) : null,
        cbE("span", { style: { display: 'block', fontSize: 13, lineHeight: 1.45, color: cbColors.zinc600 } }, f.por, f.motivos.length > 1 ? cbE("b", { style: { fontWeight: 600 } }, ' Y ' + (f.motivos.length - 1) + (f.motivos.length > 2 ? ' avisos más.' : ' aviso más.')) : null),
        f.nivel && f.checkin ? cbE("span", { style: { display: 'block', marginTop: 6 } }, cbE(Badge, { tone: 'info' }, 'Check-in por responder')) : null)),
    cbE("div", { style: { display: 'flex', gap: 6, flexShrink: 0, marginLeft: narrow ? 48 : 0 } }, acciones));
  const LIMITE = 6, vistos = todas ? ver : ver.slice(0, LIMITE);
  const grupo = (t, l) => !l.length ? null : cbE("div", { key: t }, cbE("div", { style: { fontSize: 12.5, fontWeight: 600, color: cbColors.zinc500, marginTop: 10 } }, t), l.map((f, i) => renglon(f, i)));
  const cuando = d => d === CB.TODAY ? 'hoy' : d === CB.addDays(CB.TODAY, 1) ? 'mañana' : 'el ' + new Date(d + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  const plegado = (abierto, onClick, txt) => cbE("button", { type: 'button', 'aria-expanded': abierto, onClick, style: { flex: 1, minWidth: 0, minHeight: 44, display: 'flex', alignItems: 'center', gap: 8, padding: 0, border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5, lineHeight: 1.4, textAlign: 'left', color: cbColors.zinc600 } }, cbE("span", { 'aria-hidden': true, style: { display: 'inline-flex', transform: abierto ? 'rotate(90deg)' : 'none' } }, cbE(CbIcon, { name: 'ir', size: 15 })), cbE("span", null, txt));
  return caja(ver.length ? cbE("span", { style: { fontSize: 13, color: cbColors.zinc500 } }, ver.length + (ver.length === 1 ? ' cliente' : ' clientes')) : null,
    ultimo ? cbE("div", { role: 'status', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: cbColors.ok50, color: cbColors.ok700, borderRadius: 12, padding: '8px 14px', margin: '8px 0 4px', fontSize: 13.5, fontWeight: 600 } }, ultimo.length === 1 ? corto(ultimo[0]) + ': semana ' + ultimo[0].semana + ' revisada.' : ultimo.length + ' clientes revisados.', cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => { cbMarcarRevisada(ultimo, false); setUltimo(null); } }, 'Deshacer')) : null,
    !ver.length ? cbE("div", { style: { display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 0 4px', fontSize: 14, lineHeight: 1.45, color: cbColors.zinc600 } }, cbE(CbIcon, { name: 'ok', size: 20, color: cbColors.ok600 }), cbE("span", null, bien.length ? 'Ninguna semana concluida trae avisos.' : 'Vas al día. ', !bien.length && rev.siguiente ? 'La siguiente en terminar es la de ' + rev.siguiente.patient.name + ', ' + cuando(rev.siguiente.fecha) + '.' : null)) : null,
    grupo('Primero', vistos.filter(f => f.nivel === 2)), grupo('Después', vistos.filter(f => f.nivel === 1)),
    ver.length > LIMITE ? cbE(Btn, { variant: 'ghost', size: 'sm', onClick: () => setTodas(!todas), style: { marginTop: 4 } }, todas ? 'Ver menos' : 'Ver los ' + ver.length + ' clientes') : null,
    bien.length ? cbE("div", { 'data-revision-bien': true, style: { borderTop: '1px solid ' + cbColors.zinc200, marginTop: 8, paddingTop: 4 } }, cbE("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 12px' } }, plegado(verBien, () => setVerBien(!verBien), cbE(React.Fragment, null, cbE("b", { style: { color: cbColors.ok700 } }, 'Semana concluida, sin avisos: '), enLista(bien.map(corto), 5))), cbE(Btn, { size: 'sm', variant: 'ghost', onClick: () => marcar(bien), style: { minHeight: 44 } }, bien.length === 1 ? 'Ya lo revisé' : 'Ya revisé a los ' + bien.length)), verBien ? bien.map((f, i) => renglon(f, i, boton(f, 'Ver', () => abrir(f)))) : null) : null,
    ya.length ? cbE("div", { style: { borderTop: '1px solid ' + cbColors.zinc200, marginTop: 4, paddingTop: 4 } }, plegado(verYa, () => setVerYa(!verYa), 'Ya revisaste a ' + enLista(ya.map(corto), 5)), verYa ? ya.sort(cbOrdenRevision).map((f, i) => renglon(f, i, boton(f, 'Volver a pendiente', () => { cbMarcarRevisada([f], false); setUltimo(null); }))) : null) : null,
    rev.faltan.length ? cbE("div", { role: 'alert', style: { ...gris, color: cbColors.amber700, marginTop: 8 } }, 'No se pudieron leer las sesiones de ' + enLista(rev.faltan.map(p => p.name)) + '. ', cbE("button", { type: 'button', onClick: onReintentar, style: { border: 'none', background: 'none', padding: 0, font: 'inherit', fontWeight: 700, color: 'inherit', textDecoration: 'underline', cursor: 'pointer' } }, 'Reintentar')) : null);
}
const cbCarta = (f, clave) => {
  const hola = 'Hola, ' + f.patient.name.split(' ')[0] + '. ';
  if (clave === 'molestia' || clave === 'mencion') return hola + 'Leí que traes una molestia de ' + f.zona + '. ¿En qué ejercicio la sientes y cómo sigue hoy?';
  if (!f.hechas) return hola + 'No veo sesiones registradas en ' + (f.sin > 1 ? 'las últimas ' + f.sin + ' semanas' : 'la semana ' + f.semana) + '. ¿Pudiste entrenar? Si entrenaste, todavía las puedes anotar en Entreno. Si no, cuéntame qué pasó y lo acomodamos.';
  return hola + 'Veo ' + f.hechas + ' de ' + f.total + ' sesiones en la semana ' + f.semana + '. ¿Las demás no se hicieron o faltó anotarlas? Con eso ajusto lo que sigue.';
};
/* ── La revisión dentro del cliente: cómo respondió, qué sigue y qué puedes hacer. Va arriba de Entrenamiento. ── */
function RevisionSemana({ client, program, go, irATab, onIr, onFases, onNuevo }) {
  const narrow = useCoachNarrow(), revisadas = useRevisadas();
  // undefined = leyendo, null = ninguna semana terminada, false = no se pudo leer
  const [f, setF] = React.useState(() => { const v = cbRevCache && cbRevCache.valor; return v ? v.filas.find(x => x.patient.id === client.id && x.program.id === program.id) : undefined; });
  const [abierta, setAbierta] = React.useState(false), [recien, setRecien] = React.useState(false);
  const [carta, setCarta] = React.useState(null), [copiado, setCopiado] = React.useState(''), [todos, setTodos] = React.useState(false);
  const campo = React.useRef(null);
  const leer = () => {
    let vivo = true;
    cbRevisarUno(client, program).then(x => { if (vivo) setF(x); }).catch(() => { if (vivo) setF(x => x || false); });
    return () => { vivo = false; };
  };
  React.useEffect(leer, [program]);
  const gris = { fontSize: 13, color: cbColors.zinc600, lineHeight: 1.45 };
  if (f === false) return cbE("div", { role: 'alert', style: { ...gris, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 14 } }, 'No se pudo leer cómo le fue en la semana.', cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => { setF(undefined); leer(); } }, 'Reintentar'));
  if (!f) return null;
  const ya = cbYaRevisada(revisadas, f), sigue = f.sigue;
  const cola = cbPendientes(cbRevCache && cbRevCache.valor, revisadas).filter(x => x.nivel && x.patient.id !== client.id);
  const marcar = si => { cbMarcarRevisada([f], si); setRecien(si); setAbierta(false); setCarta(null); };
  if (ya && !abierta) return cbE("div", { 'data-revision-semana': 'revisada', style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px', marginBottom: 14, fontSize: 13.5, color: cbColors.zinc600 } }, cbE(CbIcon, { name: 'ok', size: 18, color: cbColors.ok600 }), 'Semana ' + f.semana + ' revisada.', cbE(Btn, { size: 'sm', variant: 'ghost', onClick: () => setAbierta(true), style: { minHeight: 44, textDecoration: 'underline' } }, 'Ver la revisión'), !recien ? null : cola.length ? cbE(Btn, { size: 'sm', onClick: () => go('clientes', cola[0].patient.id, 'entreno'), style: { minHeight: 44, background: cbColors.marca } }, 'Sigue ' + cola[0].patient.name) : 'Era la última por revisar.');
  // Una semana que ya empezó no se toca: la propuesta de fases va desde la siguiente.
  const hayDonde = f.ultima < program.weeks[program.weeks.length - 1].week;
  const abrir = (sub, nombre) => ['Abrir la semana ' + sigue.semana + ' en ' + nombre, () => onIr(sub, sigue.semana)];
  const conFase = paso => hayDonde ? ['Ver cómo quedaría con ' + cbNombreFase(program, paso).toLowerCase(), () => onFases(fasesConPaso(program, f.ultima, paso), f.ultima)] : abrir('dosificacion', 'Dosificación');
  const escribir = (txt, clave) => [txt, () => { setCarta(cbCarta(f, clave)); setCopiado(''); }];
  const accionDe = m => ({ nuevo: () => ['Crear el siguiente bloque', onNuevo], programa: () => abrir('programa', 'Programa'), dosificacion: () => abrir('dosificacion', 'Dosificación'), analitica: () => ['Ver los pesos', () => onIr('analitica')], escribir: () => escribir('Escribirle', m.clave), molestia: () => escribir('Preguntarle', m.clave), descarga: () => conFase('descarga'), mantenimiento: () => conFase('mantenimiento') }[m.hacer] || (() => null))();
  const [primero, ...otros] = f.motivos, suya = primero && accionDe(primero), responder = ['Responder check-in', () => irATab('seguimiento')];
  // El check-in es del bloque que termina: se responde antes de armar el que sigue.
  const antesCk = f.checkin && !!primero && primero.hacer === 'nuevo', hacer = antesCk ? responder : suya, segunda = antesCk ? suya : f.checkin ? responder : null;
  const marca = { background: cbColors.marca, color: '#fff', border: '1px solid transparent' }, alto = { minHeight: 44 };
  const color = { ok: cbColors.ok700, ojo: cbColors.amber700, mal: cbColors.red700 };
  const signo = n => (n > 0 ? '+' : '−') + Math.abs(n), p1 = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n * 10) / 10) + '%';
  const copiar = async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(carta); } catch (e) { campo.current.querySelector('textarea').select(); try { ok = document.execCommand('copy'); } catch (x) { ok = false; } }
    setCopiado(ok ? 'Copiado. Pégalo en WhatsApp.' : 'No se pudo copiar solo. Ya quedó seleccionado: cópialo a mano.');
  };
  // Qué tanto cambió en las dos últimas semanas, para decir qué probar con ese ejercicio
  const idea = e => {
    const v = e.ws.slice(-2).map(w => e.cambio[w]).filter(x => x != null);
    return v.length < 2 || !v.every(x => x <= AVISO_FASE.estancado) ? '' : v.every(x => x <= AVISO_FASE.caida) ? 'Prueba otro del mismo movimiento.' : 'Ajusta técnica, carga o RIR.';
  };
  const rirReal = e => e.difRir == null || Math.abs(e.difRir) < 0.5 ? '' : 'Dejó ' + Math.abs(Math.round(e.difRir * 10) / 10) + ' RIR ' + (e.difRir > 0 ? 'más' : 'menos') + ' del pedido.';
  return cbE("div", { 'data-revision-semana': f.clave || 'bien' }, cbE(Card, { pad: narrow ? 16 : 20, style: { marginBottom: 18, border: '1px solid ' + (f.nivel === 2 ? cbColors.red : f.nivel ? cbColors.amber300 : cbColors.zinc200) } },
    cbE("div", { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 } }, cbE("div", { style: { fontSize: 13, color: cbColors.zinc500, lineHeight: 1.4 } }, cbTituloSemana(f)), cbE(Badge, { tone: f.nivel === 2 ? 'error' : f.nivel ? 'warning' : 'success' }, f.nivel === 2 ? 'Primero' : f.nivel ? 'Revisar' : 'En orden')),
    cbE("div", { style: { fontSize: 18, fontWeight: 800, letterSpacing: '-0.01em', lineHeight: 1.3, marginTop: 4 } }, f.que),
    cbE("div", { style: { fontSize: 14, color: cbColors.zinc600, lineHeight: 1.5, marginTop: 2 } }, f.por, antesCk ? ' Antes de armar el bloque, responde su check-in.' : ''),
    cbE("div", { style: { display: 'grid', gridTemplateColumns: narrow ? '1fr' : 'repeat(4, minmax(0, 1fr))', gap: narrow ? 10 : 18, marginTop: 16, paddingTop: 14, borderTop: '1px solid ' + cbColors.zinc100 } }, f.preguntas.map(([t, r, d, tono]) => cbE("div", { key: t, style: { minWidth: 0, overflowWrap: 'anywhere' } }, cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500 } }, t), cbE("div", { style: { fontSize: 15, fontWeight: 700, lineHeight: 1.35, color: color[tono], textTransform: t === '¿Algo le molesta?' ? 'none' : undefined } }, r.charAt(0).toUpperCase() + r.slice(1)), cbE("div", { style: gris }, d)))),
    sigue ? cbE("div", { 'data-sigue': sigue.semana, style: { ...gris, fontSize: 13.5, marginTop: 14, paddingTop: 12, borderTop: '1px solid ' + cbColors.zinc100 } }, cbE("b", { style: { color: cbColors.zinc900 } }, 'Sigue la semana ' + sigue.semana + (sigue.fase ? ', ' + sigue.fase.toLowerCase() : '') + ': '), sigue.vacia ? 'sin ejercicios.' : !sigue.series ? 'sin series por músculo.' : sigue.series + ' series' + (sigue.dif ? ', ' + Math.abs(sigue.dif) + (sigue.dif > 0 ? ' más' : ' menos') : ', las mismas') + (sigue.mueve.length && sigue.mueve.length <= 4 ? ' (' + sigue.mueve.map(x => x.g.toLowerCase() + ' ' + signo(x.n)).join(', ') + ')' : '') + (sigue.rir ? '. ' + sigue.rir : '') + '.') : null,
    otros.length ? cbE("div", { style: { marginTop: 12 } }, otros.map(m => { const a = accionDe(m); return cbE("div", { key: m.clave, 'data-otro': m.clave, style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '4px 12px', padding: '8px 0', borderTop: '1px solid ' + cbColors.zinc100 } }, cbE("div", { style: { ...gris, flex: '1 1 240px', minWidth: 0 } }, cbE("b", { style: { color: cbColors.zinc900 } }, m.que + '. '), m.por), a ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: a[1], style: { minHeight: narrow ? 44 : 36 } }, a[0]) : null); })) : null,
    carta != null ? cbE("div", { ref: campo, style: { marginTop: 14 } }, cbE(TextArea, { rows: narrow ? 5 : 3, value: carta, 'aria-label': 'Mensaje para ' + client.name, onChange: e => { setCarta(e.target.value); setCopiado(''); }, style: { width: '100%', fontSize: 14 } }), cbE("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 8 } }, cbE(Btn, { size: 'sm', onClick: copiar, style: { ...marca, ...alto } }, 'Copiar mensaje'), cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => irATab('seguimiento', 'mensajes'), style: alto }, 'Abrir su chat'), cbE("span", { role: 'status', style: gris }, copiado))) : null,
    cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 } }, hacer && carta == null ? cbE(Btn, { onClick: hacer[1], style: { ...marca, ...alto } }, hacer[0]) : null, ya ? cbE(Btn, { variant: 'outline', onClick: () => marcar(false), style: alto }, 'Volver a pendiente') : cbE(Btn, { variant: hacer ? 'outline' : 'primary', onClick: () => marcar(true), style: hacer ? alto : { ...marca, ...alto } }, 'Ya lo revisé'), segunda ? cbE(Btn, { variant: 'outline', onClick: segunda[1], style: alto }, segunda[0]) : null, ya ? cbE(Btn, { variant: 'ghost', onClick: () => setAbierta(false), style: alto }, 'Cerrar') : null),
    f.cambios.length ? cbE("details", { open: ['cayo', 'estancado', 'musculo', 'cansancio'].includes(f.clave), style: { marginTop: 8 } }, cbE("summary", { style: { cursor: 'pointer', minHeight: 44, padding: '12px 0', boxSizing: 'border-box', fontSize: 13.5, fontWeight: 700 } }, 'Cómo le fue en cada ejercicio'),
      (todos ? f.cambios : f.cambios.slice(0, 6)).map(e => { const c = e.cambio[f.semana], de = e.serie[e.antes[f.semana]], a = e.serie[f.semana], x = idea(e); return cbE("div", { key: e.id, style: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderTop: '1px solid ' + cbColors.zinc100 } }, cbE("div", { style: { minWidth: 0 } }, cbE("div", { style: { fontSize: 13.5, fontWeight: 700 } }, e.name), cbE("div", { style: gris }, 'De ' + pesoEn(de.kg) + ' kg × ' + de.reps + ' (semana ' + e.antes[f.semana] + ') a ' + pesoEn(a.kg) + ' kg × ' + a.reps + '. ' + [rirReal(e), x].filter(Boolean).join(' '))), cbE("b", { style: { fontSize: 14, whiteSpace: 'nowrap', color: c > AVISO_FASE.estancado ? cbColors.ok700 : c < -AVISO_FASE.estancado ? cbColors.red700 : cbColors.zinc600 } }, p1(c))); }),
      f.cambios.length > 6 ? cbE(Btn, { size: 'sm', variant: 'ghost', onClick: () => setTodos(!todos), style: { minHeight: 44 } }, todos ? 'Ver menos' : 'Ver los ' + f.cambios.length + ' ejercicios') : null,
      cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500, lineHeight: 1.5, marginTop: 8 } }, 'Compara su mejor serie, con peso y repeticiones, contra la mejor de este bloque. Cuento como avance más de ' + AVISO_FASE.estancado + '% y como caída desde ' + -AVISO_FASE.caida + '%. Son cortes propuestos, falta que los valides.')) : null));
}
/* ── Uso: qué tanto llena cada paciente de lo que le tocaba ──
   Cuenta días terminados (hasta ayer) y desde que la persona empezó. null = no le toca o no se puede saber. */
const CB_USO = [
  ['sesiones', 'Sesiones registradas', 'sesiones programadas, en semanas del programa ya terminadas'],
  ['cuestionario', 'Cuestionario antes de entrenar', 'días con entreno registrado'],
  ['rpe', 'RPE de la sesión', 'sesiones registradas'],
  ['checkin', 'Check-in semanal', 'check-ins, uno por semana'],
  ['comidas', 'Comidas', 'comidas de su plan activo'],
  ['habitos', 'Hábitos', 'hábitos asignados, contando cada día'],
  ['peso', 'Peso', 'semanas con al menos un peso, en la app o en el check-in']
];
// Si registró esa comida del plan. Al guardar un plan sus comidas reciben ids nuevos: lo que registró antes se reconoce por su nombre.
const cbRegistroComida = (m, dia, plan) => dia.some(l => plan.some(x => x.id === l.plan_meal_id) ? l.plan_meal_id === m.id : l.meal_name === m.name);
function cbUsoDe(p, d, tr, today, dias) {
  const to = CB.addDays(today, -1);
  let from = CB.addDays(today, -dias);
  if (p.start_date && p.start_date > from) from = p.start_date;
  const inR = x => x >= from && x <= to;
  const mine = k => d[k].filter(r => r.patient_id === p.id);
  const n = from > to ? 0 : Math.round((new Date(to) - new Date(from)) / 864e5) + 1;
  const svc = p.services || 'ambos', uso = {}, piso = {};
  const pct = (ok, total) => total > 0 ? { ok: Math.min(ok, total), total } : null;
  if (svc !== 'nutricion') {
    const logs = mine('workouts').filter(l => inR(l.date));
    const fechas = [...new Set(logs.map(l => l.date))], prep = new Set(mine('readiness').map(r => r.date));
    uso.cuestionario = pct(fechas.filter(f => prep.has(f)).length, fechas.length);
    uso.rpe = pct(logs.filter(l => l.session_rpe != null).length, logs.length);
    const g = tr && tr.program;
    if (g && g.weeks && g.startDate && !(!tr.logs.length && mine('workouts').some(l => l.program_id === g.id))) {
      let ok = 0, total = 0;
      const est = {}, fuerza = new Set();
      g.weeks.forEach(w => {
        const ini = CB.addDays(g.startDate, (w.week - 1) * 7), entera = ini >= from && CB.addDays(ini, 6) <= to;
        w.days.forEach(x => {
          est[x.id] = x.estDurationMin;
          x.exercises.forEach(e => { if (e.section === 'principal' && ['hipertrofia', 'fuerza'].includes(e.pillar)) fuerza.add(x.id + '|' + e.exerciseId); });
          // Deporte y recuperación no se registran como sesión.
          if (!entera || ['deporte', 'recuperacion'].includes(x.sessionType) || !x.exercises.some(e => e.section === 'principal')) return;
          total++;
          if (tr.logs.some(l => l.program_day_id === x.id && l.week_number === w.week)) ok++;
        });
      });
      uso.sesiones = pct(ok, total);
      const propios = tr.logs.filter(l => inR(l.date));
      const series = propios.flatMap(l => l.sets.filter(s => parseInt(s.reps) > 0 && fuerza.has(l.program_day_id + '|' + s.exercise_id)).map(s => cbRirEscrito(l, s)));
      piso.rir = pct(series.filter(Boolean).length, series.length);
      piso.duracion = pct(propios.filter(l => l.duration_min != null && Number(l.duration_min) !== Number(est[l.program_day_id] || NaN)).length, propios.length);
    }
  }
  const semanas = Math.floor(n / 7), bloque = f => Math.floor((new Date(to) - new Date(f)) / 6048e5);
  const checkins = mine('checkins').filter(c => inR(c.week_date));
  uso.checkin = pct(checkins.length, semanas);
  const pesos = mine('weights').filter(w => parseFloat(w.value) > 0).map(w => w.date).concat(checkins.filter(c => parseFloat(c.weight) > 0).map(c => c.week_date));
  uso.peso = pct(new Set(pesos.filter(inR).map(bloque).filter(b => b < semanas)).size, semanas);
  const plan = svc !== 'entreno' ? mine('plans')[0] : null;
  if (plan) {
    const meals = d.planMeals.filter(m => m.nutrition_plan_id === plan.id), logs = mine('meals');
    let ok = 0, total = 0;
    for (let f = from; f <= to; f = CB.addDays(f, 1)) {
      if (plan.start_date && f < plan.start_date) continue;
      const day = logs.filter(l => l.date === f);
      total += meals.length;
      ok += meals.filter(m => cbRegistroComida(m, day, meals)).length;
    }
    uso.comidas = pct(ok, total);
  }
  const habs = new Set(mine('habits').filter(a => a.habits).map(a => a.id));
  // Contestar "no lo hice" también es contestar: cuenta cualquier registro del día.
  uso.habitos = pct(new Set(mine('habitLogs').filter(l => inR(l.date) && habs.has(l.habit_assignment_id)).map(l => l.habit_assignment_id + l.date)).size, habs.size * n);
  return { patient: p, uso, piso, dias: n };
}
function CoachUso({ active, data, training }) {
  const [dias, setDias] = React.useState(28);
  const [fotos, setFotos] = React.useState(null);
  const key = active.map(p => p.id).join(',');
  React.useEffect(() => {
    let off = false;
    window.CBS.listPhotoDates(active.map(p => p.id), CB.addDays(CB.TODAY, -28)).then(r => { if (!off) setFotos(r); }).catch(() => { if (!off) setFotos({ error: 'x', data: null }); });
    return () => { off = true; };
  }, [key]);
  const rows = active.map(p => cbUsoDe(p, data, training ? training.find(t => t.patientId === p.id) : null, CB.TODAY, dias)).sort((a, b) => a.patient.name.localeCompare(b.patient.name, 'es'));
  const sum = (g, k) => { const xs = rows.map(r => r[g][k]).filter(Boolean); return xs.length ? { ok: xs.reduce((a, x) => a + x.ok, 0), total: xs.reduce((a, x) => a + x.total, 0), n: xs.length } : null; };
  const P = x => Math.round(x.ok / x.total * 100);
  const small = { fontSize: 12.5, color: cbColors.zinc500, lineHeight: 1.45 };
  const de = CB.addDays(CB.TODAY, -dias), hasta = CB.addDays(CB.TODAY, -1);
  const conFoto = fotos && fotos.data ? new Set(fotos.data.filter(f => f.date >= de && f.date <= hasta).map(f => f.patient_id)).size : null;
  const total = CB_USO.map(([k, label, nota]) => ({ k, label, nota, x: sum('uso', k) }));
  const con = total.filter(t => t.x).sort((a, b) => P(b.x) - P(a.x)), sin = total.filter(t => !t.x);
  const rir = sum('piso', 'rir'), dur = sum('piso', 'duracion');
  return cbE("div", { 'data-uso': dias },
    cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 12 } },
      [28, 14].map(n => cbE(Btn, { key: n, size: 'sm', variant: dias === n ? 'secondary' : 'outline', onClick: () => setDias(n) }, n / 7 + ' semanas')),
      cbE("span", { style: small }, 'Del ' + CB.fmtDate(de) + ' al ' + CB.fmtDate(hasta) + '. Solo clientes activos y lo que les tocaba.')),
    training === null ? cbE("div", { style: { ...small, marginBottom: 12 } }, "Leyendo las sesiones…") : training === false ? cbE("div", { role: 'alert', style: { ...small, color: cbColors.amber700, marginBottom: 12 } }, "No se pudieron leer las sesiones programadas. Falta esa parte; no significa que no entrenaron.") : null,
    cbE(Card, { pad: 16, style: { marginBottom: 14 } }, cbE("div", { style: { fontWeight: 800, fontSize: 15, marginBottom: 10 } }, "En total"),
      con.map(t => cbE("div", { key: t.k, 'data-uso-total': t.k, style: { marginBottom: 12 } },
        cbE("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 14 } }, cbE("b", null, t.label), cbE("b", null, P(t.x) + '%')),
        cbE("div", { 'aria-hidden': true, style: { height: 6, borderRadius: 9, background: cbColors.zinc100, margin: '4px 0', overflow: 'hidden' } }, cbE("div", { style: { width: P(t.x) + '%', height: '100%', background: cbColors.emerald700 } })),
        cbE("div", { style: small }, t.x.ok + ' de ' + t.x.total + ' ' + t.nota + ' (' + t.x.n + (t.x.n === 1 ? ' persona)' : ' personas)')))),
      sin.length ? cbE("div", { style: small }, 'Sin datos que contar todavía: ' + sin.map(t => t.label.toLowerCase()).join(', ') + '.') : null),
    cbE(Card, { pad: 16, style: { marginBottom: 14 } }, cbE("div", { style: { fontWeight: 800, fontSize: 15, marginBottom: 8 } }, "Lo que no se puede medir bien"),
      cbE("ul", { style: { margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.5 } },
        cbE("li", null, cbE("b", null, "RIR: "), "sale ya lleno con el programado. " + (rir ? 'En ' + rir.ok + ' de ' + rir.total + ' series (' + P(rir) + '%) pusieron otro número; en las demás no se sabe si lo revisaron.' : 'Aún no hay series que comparar.')),
        cbE("li", null, cbE("b", null, "Duración: "), "antes del 31 de diciembre salía ya llena con tu estimado; ahora la mide un cronómetro. " + (dur ? 'En ' + dur.ok + ' de ' + dur.total + ' sesiones (' + P(dur) + '%) es distinta a tu estimado, así que esa sí es real.' : 'Aún no hay sesiones que comparar.')),
        cbE("li", null, cbE("b", null, "Fotos: "), "la app no les pone fecha, así que no hay un porcentaje. " + (fotos === null ? 'Leyendo…' : conFoto === null ? 'No se pudieron leer.' : conFoto + ' de ' + active.length + (conFoto === 1 ? ' subió' : ' subieron') + ' al menos una.')),
        cbE("li", null, cbE("b", null, "Cuestionario: "), "la app lo pide para abrir la sesión, por eso debe salir alto."),
        cbE("li", null, "Un hábito o un plan recién puesto, una pausa que ya terminó o algo guardado sin señal en el teléfono puede bajar el porcentaje sin ser descuido."))),
    cbE("div", { style: { fontWeight: 800, fontSize: 15, margin: '4px 0 10px' } }, "Por persona"),
    cbE("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))', gap: 14, alignItems: 'start' } }, rows.map(r => cbE("div", { key: r.patient.id, 'data-uso-persona': r.patient.id }, cbE(Card, { pad: 16 },
      cbE("div", { style: { fontWeight: 700, fontSize: 14.5 } }, r.patient.name),
      r.dias < 7 ? cbE("div", { style: small }, 'Lleva menos de una semana: aún no dice mucho.') : null,
      CB_USO.map(([k, label]) => cbE("div", { key: k, style: { display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, marginTop: 7, color: r.uso[k] ? undefined : cbColors.zinc500 } }, cbE("span", null, label), cbE("span", { style: { whiteSpace: 'nowrap' } }, r.uso[k] ? cbE(React.Fragment, null, cbE("b", null, P(r.uso[k]) + '%'), ' · ' + r.uso[k].ok + ' de ' + r.uso[k].total) : '—'))))))),
    cbE("div", { style: { ...small, marginTop: 10 } }, "La raya significa que no le toca o que aún no hay datos para contarlo."));
}
/* ── Semana de cada paciente ──
   Junta lo que el paciente ya registra (check-in, wellness, entreno, comidas, peso, hábitos) y
   pone arriba a quien tiene más señales. Solo ordena y muestra: no cambia ningún plan.
   No inventa límites nuevos: usa los que la app ya tenía (avisos del check-in, zonas del
   cuestionario de preparación, 60% de adherencia y las alertas de carga). */
function cbWeekOf(p, d, today) {
  const from = CB.addDays(today, -6), prevFrom = CB.addDays(today, -13);
  const mine = k => d[k].filter(r => r.patient_id === p.id);
  const inWeek = r => r.date >= from && r.date <= today;
  const inPrev = r => r.date >= prevFrom && r.date < from;
  const svc = p.services || 'ambos';
  const trains = svc !== 'nutricion', eats = svc !== 'entreno';
  const isNew = !!p.start_date && p.start_date > from; // menos de una semana: aún no se le exige nada
  const reasons = [];
  const add = (level, text, id) => reasons.push({ level, text, id });
  const avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;

  // Check-in
  const checkin = mine('checkins').sort((a, b) => a.week_date < b.week_date ? 1 : -1)[0] || null;
  const recent = checkin && checkin.week_date >= from;
  const scores = {};
  (checkin && checkin.checkin_answers || []).forEach(a => { scores[a.question_key] = a.value; });
  const flags = recent ? checkinFlagsCoach(scores) : [];
  if (flags.length) add(1, 'Check-in: ' + flags.join(', '));
  if (recent && checkin.status === 'submitted') add(1, 'Check-in por responder');
  if (!recent && !isNew) add(1, 'Sin check-in en 7 días');

  // Entreno
  let training = null;
  if (trains) {
    const program = mine('programs')[0] || null;
    const logs = mine('workouts');
    const week = logs.filter(inWeek).sort((a, b) => a.date < b.date ? 1 : -1);
    const tonOf = ls => Math.round(ls.reduce((t, l) => t + (l.set_logs || []).reduce((x, s) => x + (parseFloat(s.weight_kg) || 0) * (parseInt(s.reps) || 0), 0), 0));
    const done = new Set(week.map(l => l.program_day_id || l.id)).size;
    const planned = program ? program.days_per_week || 0 : 0;
    const age = program && program.start_date ? Math.floor((new Date(today) - new Date(program.start_date)) / 864e5) : null;
    const running = planned > 0 && age != null && age >= 6 && !(program.weeks_total && age >= program.weeks_total * 7 + 6);
    const rpes = week.filter(l => l.session_rpe != null), timed = week.filter(l => l.duration_min != null);
    training = {
      done, planned, running, hasProgram: !!program, ton: tonOf(week), prevTon: tonOf(logs.filter(inPrev)),
      rpe: avg(rpes.map(l => l.session_rpe)), minutes: avg(timed.map(l => l.duration_min)),
      missing: week.filter(l => l.session_rpe == null || l.duration_min == null).length,
      notes: week.filter(l => (l.notes || '').trim()).map(l => ({ date: l.date, day: l.program_days && l.program_days.name || 'Sesión', text: l.notes.trim() }))
    };
    if (running && !done) add(1, 'No registró entrenamientos en 7 días', 'registro');
    else if (running && done / planned < 0.6) add(1, 'Entrenó ' + done + ' de ' + planned + ' días', 'registro');
  }

  // Wellness (cuestionario de preparación antes de entrenar)
  const rd = mine('readiness').filter(inWeek);
  const wellness = rd.length ? { avg: avg(rd.map(r => r.total)), n: rd.length, low: [['sleep', 'sueño'], ['energy', 'energía'], ['soreness', 'dolor muscular'], ['nutrition', 'nutrición'], ['mood', 'ánimo']].filter(([k]) => { const v = avg(rd.map(r => r[k]).filter(x => x != null)); return v != null && v <= 2; }).map(x => x[1]) } : null;
  if (wellness) {
    const low = wellness.low.length ? wellness.low.join(', ') : '', num = ' (' + wellness.avg.toFixed(1) + ' de 25)';
    if (wellness.avg < 9) add(2, 'Preparación muy baja' + num + (low ? ': ' + low : ''));
    else if (wellness.avg < 15) add(1, 'Preparación reducida' + num + (low ? ': ' + low : ''));
    else if (low) add(1, 'Preparación con ' + low + ' en bajo');
  }

  // Comidas del plan. Hoy solo cuenta lo ya registrado: el día no ha terminado.
  let food = null;
  const plan = eats ? mine('plans')[0] : null;
  if (plan) {
    const planMeals = d.planMeals.filter(m => m.nutrition_plan_id === plan.id);
    const logs = mine('meals');
    let ok = 0, total = 0;
    for (let i = 6; i >= 0; i--) {
      const date = CB.addDays(today, -i);
      if (plan.start_date && date < plan.start_date) continue;
      const day = logs.filter(l => l.date === date);
      const n = planMeals.filter(m => cbRegistroComida(m, day, planMeals)).length;
      ok += n;
      total += i ? planMeals.length : n;
    }
    if (total) {
      food = { ok, total, pct: Math.round(ok / total * 100) };
      if (!isNew && food.pct < 60) add(1, ok ? 'Registró ' + food.pct + '% de sus comidas' : 'No registró comidas en 7 días');
    }
  }

  // Peso: junta lo pesado en la app y lo escrito en el check-in.
  const byDate = {};
  mine('checkins').forEach(c => { if (parseFloat(c.weight) > 0) byDate[c.week_date] = parseFloat(c.weight); });
  mine('weights').forEach(w => { if (parseFloat(w.value) > 0) byDate[w.date] = parseFloat(w.value); });
  const wd = Object.keys(byDate).filter(x => x <= today).sort();
  const last = wd[wd.length - 1];
  const before = last ? wd.filter(x => x <= CB.addDays(last, -5)).pop() : null;
  const weight = last ? { value: byDate[last], date: last, diff: before ? Math.round((byDate[last] - byDate[before]) * 10) / 10 : null, before } : null;

  // Hábitos, con la misma regla que ve el paciente.
  const assigns = mine('habits').filter(a => a.habits);
  let habits = null;
  if (assigns.length) {
    const logs = mine('habitLogs').filter(inWeek);
    const ok = logs.filter(l => { const a = assigns.find(x => x.id === l.habit_assignment_id); return a && (a.habits.type === 'numeric' ? l.value != null && l.value >= a.habits.target : l.done); }).length;
    habits = { ok, total: assigns.length * 7, pct: Math.round(ok / (assigns.length * 7) * 100) };
  }
  return { patient: p, isNew, reasons, checkin, recent, training, wellness, food, weight, habits, eats, trains };
}
function CoachWeek({ patients, alerts, alertsFailed, go }) {
  const [state, setState] = React.useState(null);
  const [training, setTraining] = React.useState(null); // null = cargando, false = no se pudo leer
  const [filter, setFilter] = React.useState('todos');
  const [rev, setRev] = React.useState(null), revisadas = useRevisadas(); // lo mismo que avisa Inicio
  const active = patients.filter(p => p.status === 'active');
  const key = active.map(p => p.id).join(',');
  const load = () => {
    setState(null);
    window.CBS.getCoachWeek(active.map(p => p.id), CB.addDays(CB.TODAY, -28)).then(setState);
  };
  React.useEffect(() => {
    let cancelled = false;
    if (!active.length) return;
    setState(null);
    window.CBS.getCoachWeek(active.map(p => p.id), CB.addDays(CB.TODAY, -28)).then(r => { if (!cancelled) setState(r); });
    cbLoadTraining(patients).then(t => { if (!cancelled) setTraining(t); }).catch(() => { if (!cancelled) setTraining(false); });
    cbLoadRevision(patients).then(v => { if (!cancelled) setRev(v); }).catch(() => {});
    return () => { cancelled = true; };
  }, [key]);
  if (!active.length) return cbE(Card, null, cbE(Empty, { icon: 'clientes', title: 'Sin clientes activos', sub: 'Aquí verás la semana de cada cliente activo.' }));
  if (!state) return cbE(Card, null, cbE("div", { style: { padding: 28, textAlign: 'center', color: cbColors.zinc500 } }, "Juntando la semana de tus clientes…"));
  if (state.error) return cbE(Card, null, cbE("div", { role: 'alert', style: { fontSize: 14, marginBottom: 12 } }, "No se pudo leer la semana. No significa que tus clientes no hayan registrado nada."), cbE("div", { style: { fontSize: 12, color: cbColors.zinc500, marginBottom: 12, overflowWrap: 'anywhere' } }, state.error), cbE(Btn, { size: 'sm', onClick: load }, "Reintentar"));
  const rows = active.map(p => {
    const w = cbWeekOf(p, state.data, CB.TODAY);
    const a = alerts.find(x => x.patientId === p.id);
    const fila = rev && rev.filas.find(x => x.patient.id === p.id), porRevisar = fila && fila.nivel && !cbYaRevisada(revisadas, fila) ? fila : null;
    // Lo que ya dice su semana por revisar no se repite con otras palabras.
    const dicho = { carga: 'acwr', cansancio: 'rpe', 'sin-registro': 'registro', 'poco-registro': 'registro' }[porRevisar ? porRevisar.clave : ''];
    const reasons = (porRevisar ? [{ level: porRevisar.nivel, text: porRevisar.que + '. ' + porRevisar.por }] : []).concat(a ? a.alerts.map(x => ({ level: x.severity === 'high' ? 2 : 1, text: x.text, id: x.type })) : [], w.reasons).filter(x => !x.id || x.id !== dicho).sort((x, y) => y.level - x.level);
    let patterns = null;
    if (w.trains && training) {
      const t = training.find(x => x.patientId === p.id) || { program: null, logs: [] };
      const textos = t.logs.map(l => ({ date: l.date, text: l.notes })).concat(state.data.checkins.filter(c => c.patient_id === p.id).flatMap(c => [c.patient_difficult, c.patient_comment].map(text => ({ date: c.week_date, text }))));
      // La consulta de registros devuelve vacío si falla: si la otra sí trae sesiones, no fue falta de registro.
      const lost = !!t.program && !t.logs.length && state.data.workouts.some(l => l.program_id === t.program.id);
      patterns = lost ? { found: [], missing: ['No se pudieron leer sus sesiones. Vuelve a abrir esta pantalla.'] } : cbPatronesDe(t.program, t.logs, textos, CB.TODAY);
    }
    const nPat = patterns ? patterns.found.length : 0;
    return { ...w, fila, porRevisar, reasons, patterns, signals: reasons.length + nPat, level: Math.max(reasons.length ? reasons[0].level : 0, nPat ? 1 : 0) };
  }).sort((a, b) => b.level - a.level || b.signals - a.signals || a.patient.name.localeCompare(b.patient.name, 'es'));
  const LV = [
    { label: 'En orden', tone: 'success', color: cbColors.ok700, border: cbColors.zinc200 },
    { label: 'Revisar', tone: 'warning', color: cbColors.amber700, border: cbColors.amber300 },
    { label: 'Primero', tone: 'error', color: cbColors.red700, border: cbColors.red }
  ];
  const signed = (n, u) => (n > 0 ? '+' : '') + n + u;
  const metric = (label, value, sub) => cbE("div", { key: label, style: { minWidth: 0 } }, cbE("div", { style: { fontSize: 11.5, color: cbColors.zinc500 } }, label), cbE("div", { style: { fontSize: 15, fontWeight: 700, marginTop: 1 } }, value), sub ? cbE("div", { style: { fontSize: 11.5, color: cbColors.zinc500, marginTop: 1 } }, sub) : null);
  const quote = (k, who, text) => cbE("div", { key: k, style: { fontSize: 13, lineHeight: 1.45, background: cbColors.zinc50, color: cbColors.zinc600, borderRadius: 10, padding: '8px 10px', marginTop: 6, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' } }, cbE("b", null, who + ': '), text);
  const card = r => {
    const p = r.patient, t = r.training, lv = LV[r.level];
    const tonPct = t && t.prevTon > 0 && t.ton > 0 ? Math.round((t.ton - t.prevTon) / t.prevTon * 100) : null;
    const m = [];
    if (t) {
      m.push(metric('Entrenos', t.done + (t.planned ? ' de ' + t.planned : ''), !t.hasProgram ? 'sin programa activo' : t.minutes != null ? Math.round(t.minutes) + ' min por sesión' : null));
      m.push(metric('Tonelaje', t.ton ? t.ton.toLocaleString('es-MX') + ' kg' : '—', tonPct != null ? signed(tonPct, '%') + ' vs. 7 días antes' : null));
      m.push(metric('RPE de sesión', t.rpe != null ? t.rpe.toFixed(1) : '—', t.missing ? (t.missing === 1 ? '1 sesión' : t.missing + ' sesiones') + ' sin RPE o duración' : null));
      m.push(metric('Preparación', r.wellness ? r.wellness.avg.toFixed(1) + ' de 25' : '—', r.wellness ? r.wellness.n + (r.wellness.n === 1 ? ' cuestionario' : ' cuestionarios') : 'sin cuestionario'));
    }
    if (r.eats) m.push(metric('Comidas', r.food ? r.food.pct + '%' : '—', r.food ? r.food.ok + ' de ' + r.food.total : 'sin plan activo'));
    m.push(metric('Peso', r.weight ? r.weight.value + ' kg' : '—', r.weight ? (r.weight.diff != null ? signed(r.weight.diff, ' kg') + ' desde el ' + CB.fmtDate(r.weight.before) : 'del ' + CB.fmtDate(r.weight.date)) : 'sin registro en 28 días'));
    if (r.habits) m.push(metric('Hábitos', r.habits.pct + '%', r.habits.ok + ' de ' + r.habits.total));
    const quotes = [];
    if (r.recent && (r.checkin.patient_difficult || '').trim()) quotes.push(quote('d', 'Lo más difícil', r.checkin.patient_difficult));
    if (r.recent && (r.checkin.patient_comment || '').trim()) quotes.push(quote('c', 'Check-in', r.checkin.patient_comment));
    if (t) t.notes.forEach((n, i) => quotes.push(quote('n' + i, n.day + ', ' + CB.fmtDate(n.date), n.text)));
    return cbE("div", { key: p.id, 'data-semana': p.id }, cbE(Card, { pad: 16, style: { border: '1px solid ' + lv.border } },
      cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 } }, cbE(Avatar, { text: cbInitials(p.name), size: 36, tone: p.sex === 'Masculino' ? 'violet' : 'emerald' }), cbE("div", { style: { flex: 1, minWidth: 0 } }, cbE("div", { style: { fontWeight: 700, fontSize: 15 } }, p.name), cbE("div", { style: { fontSize: 12, color: cbColors.zinc500 } }, r.isNew ? 'Empezó hace menos de una semana' : p.goal || ''), r.fila ? cbE("div", { style: { fontSize: 12, color: cbColors.zinc500 } }, cbTituloSemana(r.fila)) : null), cbE(Badge, { tone: lv.tone }, lv.label)),
      r.reasons.length ? cbE("ul", { style: { margin: '0 0 12px', paddingLeft: 18, fontSize: 13.5, lineHeight: 1.5 } }, r.reasons.map((x, i) => cbE("li", { key: i, style: { color: LV[x.level].color } }, x.text))) : null,
      cbE("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 12 } }, m),
      quotes.length ? cbE("div", { style: { marginTop: 10 } }, quotes) : null,
      !r.trains ? null : cbE("details", { open: !!(r.patterns && r.patterns.found.length), style: { marginTop: 14, borderTop: '1px solid ' + cbColors.zinc200, paddingTop: 10, fontSize: 13, lineHeight: 1.45 } },
        cbE("summary", { style: { cursor: 'pointer', fontWeight: 700, fontSize: 13.5, padding: '4px 0' } }, training === null ? 'Patrones: revisando…' : training === false ? 'Patrones: no se pudieron revisar' : 'Patrones de varias semanas (' + r.patterns.found.length + ')' + (r.patterns.missing.length ? ' · faltan datos' : '')),
        r.patterns ? cbE(React.Fragment, null, r.patterns.found.map(x => cbE("div", { key: x.id, 'data-patron': x.id, style: { marginTop: 10, overflowWrap: 'anywhere' } }, cbE("div", { style: { fontWeight: 700 } }, x.title), cbE("div", { style: { color: cbColors.zinc600 } }, x.data), x.list.map((l, i) => cbE("div", { key: i, style: { color: cbColors.zinc500, fontSize: 12.5 } }, l)))),
          r.patterns.found.length ? cbE("div", { style: { marginTop: 10, color: cbColors.zinc500, fontSize: 12.5 } }, "Es para revisar, no una indicación.") : null,
          r.patterns.missing.length ? cbE("div", { style: { marginTop: 10, color: cbColors.zinc500, fontSize: 12.5 } }, cbE("b", null, "Lo que no se pudo evaluar"), r.patterns.missing.map((m, i) => cbE("div", { key: i }, m))) : !r.patterns.found.length ? cbE("div", { style: { marginTop: 8, color: cbColors.zinc500 } }, "Sin patrones que revisar con estos datos.") : null) : null),
      cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 } }, cbE(Btn, { size: 'sm', onClick: () => go('clientes', p.id, 'seguimiento') }, r.recent && r.checkin.status === 'submitted' ? 'Responder check-in' : 'Seguimiento'), r.trains ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => go('clientes', p.id, 'entreno') }, r.porRevisar ? 'Revisar semana ' + r.porRevisar.semana : 'Entreno') : null, r.eats ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => go('clientes', p.id, 'nutricion') }, 'Nutrición') : null)));
  };
  const need = rows.filter(r => r.level);
  const shown = filter === 'atencion' ? need : rows;
  return cbE("div", null, cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 } },
    cbE("div", { style: { fontSize: 13, color: cbColors.zinc500 } }, filter === 'uso' ? "Qué tanto llenan tus clientes de lo que la app les pide. Solo lo ves tú." : "Últimos 7 días, y patrones de varias semanas. Primero quien tiene más señales; tú decides qué ajustar."),
    cbE("div", { style: { display: 'flex', gap: 6 } }, [['todos', 'Todos (' + rows.length + ')'], ['atencion', 'Con señales (' + need.length + ')'], ['uso', 'Uso']].map(([id, l]) => cbE(Btn, { key: id, size: 'sm', variant: filter === id ? 'secondary' : 'outline', onClick: () => setFilter(id) }, l)))),
    alertsFailed && filter !== 'uso' ? cbE("div", { role: 'alert', style: { fontSize: 13, color: cbColors.amber700, marginBottom: 12 } }, "No se pudieron revisar las alertas de carga. El resto sí está completo.") : null,
    filter === 'uso' ? cbE(CoachUso, { active, data: state.data, training }) : cbE("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))', gap: 14, alignItems: 'start' } }, shown.map(card)));
}
function AdmSeguimiento({
  go,
  tab,
  onTabChange,
  coachId
}) {
  const [patients, setPatients] = React.useState(null);
  const [msgs, setMsgs] = React.useState([]);
  const [pendingCheckinsList, setPendingCheckinsList] = React.useState(null);
  const [pendingSignups, setPendingSignups] = React.useState(null);
  const [signupBusy, setSignupBusy] = React.useState(null);
  const [viewingExpediente, setViewingExpediente] = React.useState(null); // {id, name, ...ficha} o null
  const [adherence, setAdherence] = React.useState({}); // {patientId: {plan, days, pct}}
  const [coachAlerts, setCoachAlerts] = React.useState([]);
  const [alertsFailed, setAlertsFailed] = React.useState(false);
  const [openAdh, setOpenAdh] = React.useState(null); // patientId del detalle abierto
  const ADH_DAYS = 30;
  const [broadcastOpen, setBroadcastOpen] = React.useState(false);
  const [broadcastTitle, setBroadcastTitle] = React.useState('');
  const [broadcastBody, setBroadcastBody] = React.useState('');
  const [broadcastBusy, setBroadcastBusy] = React.useState(false);
  const [broadcastResult, setBroadcastResult] = React.useState('');
  const sendBroadcast = async () => {
    if (!broadcastTitle.trim()) return;
    setBroadcastBusy(true);
    setBroadcastResult('');
    const res = await window.CBS.sendBroadcastAnnouncement(coachId, broadcastTitle.trim(), broadcastBody.trim());
    setBroadcastBusy(false);
    if (res.error) {
      setBroadcastResult('Error: ' + res.error);
      return;
    }
    setBroadcastResult(`✓ Enviado a ${res.sent} paciente${res.sent === 1 ? '' : 's'}.`);
    setBroadcastTitle('');
    setBroadcastBody('');
  };
  const loadPendingSignups = () => window.CBS.listPendingSelfManaged(coachId).then(setPendingSignups);
  const approveSignup = async id => {
    setSignupBusy(id);
    await window.CBS.approveSelfManaged(id);
    setSignupBusy(null);
    loadPendingSignups();
  };
  const rejectSignup = async id => {
    if (!window.confirm('¿Rechazar y borrar este registro? No se puede deshacer.')) return;
    setSignupBusy(id);
    await window.CBS.rejectSelfManaged(id);
    setSignupBusy(null);
    loadPendingSignups();
  };
  React.useEffect(() => {
    window.CBS.listPatients(coachId).then(setPatients);
    window.CBS.listMessageThreadsByCoach(coachId).then(setMsgs);
    window.CBS.listPendingCheckinsByCoach(coachId).then(setPendingCheckinsList);
    loadPendingSignups();
  }, [coachId]);
  React.useEffect(() => {
    if (!coachId) return;
    const reloadPending = () => window.CBS.listPendingCheckinsByCoach(coachId).then(setPendingCheckinsList);
    const channel = window.CB_SUPA.channel('seguimiento-checkins-' + coachId).on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'checkins',
      filter: 'coach_id=eq.' + coachId
    }, reloadPending).subscribe();
    return () => window.CB_SUPA.removeChannel(channel);
  }, [coachId]);
  React.useEffect(() => {
    if (!patients || !patients.length) return;
    let cancelled = false;
    cbLoadCoachAlerts(patients).then(results => {
      if (cancelled) return;
      setCoachAlerts(results);
    }).catch(() => { if (!cancelled) setAlertsFailed(true); });
    return () => {
      cancelled = true;
    };
  }, [patients]);
  React.useEffect(() => {
    if (!patients || !patients.length) return;
    const today = new Date(CB.TODAY);
    const start = new Date(today);
    start.setDate(start.getDate() - (ADH_DAYS - 1));
    const startStr = start.toISOString().slice(0, 10);
    Promise.all(patients.map(p => Promise.all([window.CBS.getActiveNutritionPlan(p.id), window.CBS.getNutritionLogsRange(p.id, startStr, CB.TODAY)]).then(([plan, logs]) => [p.id, plan, logs]))).then(results => {
      const next = {};
      results.forEach(([patientId, plan, logs]) => {
        if (!plan || !plan.meals || !plan.meals.length) {
          next[patientId] = {
            plan: null
          };
          return;
        }
        const planStart = plan.startDate && plan.startDate > startStr ? plan.startDate : startStr;
        const days = [];
        for (let d = new Date(planStart); d <= today; d.setDate(d.getDate() + 1)) {
          days.push(new Date(d).toISOString().slice(0, 10));
        }
        const logsByDate = {};
        logs.forEach(l => {
          (logsByDate[l.date] = logsByDate[l.date] || []).push(l);
        });
        let totalExpected = 0;
        let totalLogged = 0;
        const dayDetail = days.map(date => {
          const dayLogs = logsByDate[date] || [];
          const loggedIds = new Set(dayLogs.map(l => l.plan_meal_id).filter(Boolean));
          const loggedNames = new Set(dayLogs.filter(l => !l.plan_meal_id).map(l => l.meal_name));
          const mealsStatus = plan.meals.map(m => ({
            name: m.name,
            done: loggedIds.has(m.id) || loggedNames.has(m.name)
          }));
          const doneCount = mealsStatus.filter(x => x.done).length;
          totalExpected += mealsStatus.length;
          totalLogged += doneCount;
          return {
            date,
            mealsStatus,
            doneCount,
            total: mealsStatus.length
          };
        });
        next[patientId] = {
          plan,
          days: dayDetail,
          pct: totalExpected ? Math.round(totalLogged / totalExpected * 100) : 0
        };
      });
      setAdherence(next);
    });
  }, [patients]);
  if (patients === null) {
    return React.createElement("div", {
      "data-screen-label": "Admin · Seguimiento"
    }, React.createElement(PageHead, {
      title: "Seguimiento"
    }), React.createElement(Card, null, React.createElement("div", {
      style: {
        padding: 28,
        textAlign: 'center',
        color: cbColors.zinc400
      }
    }, "Cargando…")));
  }
  const view = ['semana', 'mensajes', 'checkins', 'alertas', 'cuentas', 'adherencia'].includes(tab) ? tab : 'semana';
  const byPatient = {};
  msgs.forEach(m => (byPatient[m.patient_id] = byPatient[m.patient_id] || []).push(m));
  const threads = patients.map(p => {
    const mine = byPatient[p.id] || [];
    const last = mine.length ? mine[mine.length - 1] : null;
    const unread = mine.filter(m => m.sender_id !== coachId && !m.read).length;
    return {
      patient: p,
      last,
      unread
    };
  }).filter(t => t.last).sort((a, b) => a.last.created_at < b.last.created_at ? 1 : -1);

  const renderMealStatus = (ms, i) => React.createElement("span", {
    key: i,
    style: {
      color: ms.done ? cbColors.ok600 : cbColors.zinc400
    }
  }, ms.done ? '✓' : '—', " ", ms.name, ms.done ? '' : ' (sin llenar)');

  const renderAdhDay = d => {
    const headerRow = React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4
      }
    }, React.createElement("span", {
      style: {
        fontSize: 12.5,
        fontWeight: 700
      }
    }, CB.fmtDate(d.date)), React.createElement(Badge, {
      tone: d.doneCount === d.total ? 'success' : d.doneCount === 0 ? 'error' : 'warning'
    }, d.doneCount, "/", d.total));
    const mealsRow = React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500,
        display: 'flex',
        flexWrap: 'wrap',
        gap: '2px 10px'
      }
    }, d.mealsStatus.map(renderMealStatus));
    return React.createElement("div", {
      key: d.date,
      style: {
        border: '1px solid ' + cbColors.zinc100,
        borderRadius: 10,
        padding: '8px 12px'
      }
    }, headerRow, mealsRow);
  };

  const renderPatientAdhCard = p => {
    const a = adherence[p.id];
    const avatar = React.createElement(Avatar, {
      text: p.name ? p.name[0] : '?',
      size: 32,
      tone: p.sex === 'Masculino' ? 'violet' : 'emerald'
    });
    const nameBlock = React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 13.5,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, p.name), React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400
      }
    }, a && a.plan ? 'Toca para ver el detalle' : 'Sin plan de nutrición activo'));
    const pctBadge = a && a.plan ? React.createElement("div", {
      style: {
        fontSize: 16,
        fontWeight: 800,
        color: a.pct >= 80 ? cbColors.ok600 : a.pct >= 50 ? cbColors.amber700 : cbColors.red700
      }
    }, a.pct, "%") : null;
    const row = React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }
    }, avatar, nameBlock, pctBadge);
    return React.createElement(Card, {
      key: p.id,
      pad: 14,
      onClick: () => a && a.plan ? setOpenAdh(p.id) : null,
      style: {
        cursor: a && a.plan ? 'pointer' : 'default',
        opacity: a && a.plan ? 1 : 0.55
      }
    }, row);
  };

  const renderCheckinCard = c => {
    const patientName = (c.patients && c.patients.name) || 'Paciente';
    const head = React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, patientName, " · Semana ", c.week_number), React.createElement(Badge, {
      tone: "warning",
      dot: true
    }, "Pendiente"));
    const meta = React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc400,
        marginBottom: 6
      }
    }, CB.fmtDate(c.week_date), c.weight ? ' · ' + c.weight + ' kg' : '');
    const comment = c.patient_comment ? React.createElement("div", {
      style: {
        fontSize: 12.5,
        color: cbColors.zinc600,
        background: cbColors.zinc50,
        borderRadius: 10,
        padding: '8px 10px',
        marginBottom: 8
      }
    }, "\"", c.patient_comment.slice(0, 120), c.patient_comment.length > 120 ? '…' : '', "\"") : null;
    const btn = React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => go('clientes', c.patient_id, 'seguimiento')
    }, "Ver y responder →");
    return React.createElement(Card, {
      key: c.id,
      pad: 14,
      style: {
        border: '1px solid ' + cbColors.amber300
      }
    }, head, meta, comment, btn);
  };

  const messagesSection = !threads.length ? React.createElement(Card, null, React.createElement(Empty, {
    icon: 'mensaje',
    title: "Sin mensajes todavía",
    sub: "En cuanto tú o un cliente envíen el primer mensaje, esa conversación aparecerá aquí."
  })) : React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))',
      gap: 14
    }
  }, threads.map(t => {
    const head = React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10
      }
    }, React.createElement(Avatar, {
      text: t.patient.name ? t.patient.name[0] : '?',
      size: 36,
      tone: t.patient.sex === 'Masculino' ? 'violet' : 'emerald'
    }), React.createElement("div", {
      style: {
        flex: 1
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, t.patient.name), React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc400
      }
    }, cbLocalDateTime(t.last.created_at))), t.unread ? React.createElement(Badge, {
      tone: "error"
    }, t.unread, " nuevo", t.unread > 1 ? 's' : '') : React.createElement(Badge, {
      tone: "neutral"
    }, "Al día"));
    const preview = React.createElement("div", {
      style: {
        fontSize: 13,
        color: cbColors.zinc600,
        background: cbColors.zinc50,
        borderRadius: 12,
        padding: '9px 12px'
      }
    }, t.last.sender_id === coachId ? 'Tú: ' : '', t.last.body.slice(0, 90), t.last.body.length > 90 ? '…' : '');
    return React.createElement(Card, {
      key: t.patient.id,
      onClick: () => go('clientes', t.patient.id, 'seguimiento', 'mensajes')
    }, head, preview);
  }));

  const alertsSection = !coachAlerts.length ? cbE(Card, null, cbE(Empty, {
    icon: "ok", title: "Sin señales de alerta", sub: "Aquí aparece quien tenga un pico de carga o fatiga acumulada en sus registros."
  })) : cbE("div", {
    style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))', gap: 12 }
  }, coachAlerts.map(pa => cbE(Card, { key: pa.patientId, onClick: () => go('clientes', pa.patientId, 'entreno') }, cbE("div", { style: { fontWeight: 700, fontSize: 14.5, marginBottom: 8 } }, pa.patientName), pa.alerts.map((a, i) => cbE("div", {
    key: i, style: { fontSize: 13, lineHeight: 1.45, color: cbColors.zinc600, marginBottom: 6 }
  }, cbE(Badge, { tone: a.severity === 'high' ? 'error' : 'warning' }, a.severity === 'high' ? 'Revisar' : 'Vigilar'), cbE("div", { style: { marginTop: 6 } }, a.text))))));

  const checkinsSection = pendingCheckinsList === null ? cbE(Card, null, "Cargando…") : !pendingCheckinsList.length ? cbE(Card, null, cbE(Empty, {
    icon: "checkin", title: "Ninguno pendiente", sub: "Cuando un cliente envíe un check-in nuevo, aparecerá aquí."
  })) : cbE("div", {
    style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))', gap: 12 }
  }, pendingCheckinsList.map(renderCheckinCard));

  const adherenceGrid = !patients || !patients.length ? null : React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
      gap: 12
    }
  }, patients.slice().sort((a, b) => (adherence[a.id] && adherence[a.id].plan ? 0 : 1) - (adherence[b.id] && adherence[b.id].plan ? 0 : 1)).map(renderPatientAdhCard));

  const adherenceModal = openAdh && adherence[openAdh] && adherence[openAdh].plan ? React.createElement(Modal, {
    title: '' + ((patients.find(p => p.id === openAdh) || {}).name || 'Adherencia'),
    onClose: () => setOpenAdh(null),
    width: 520
  }, React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500,
      marginBottom: 12
    }
  }, "✓ = comida registrada · Sin llenar = no hay registro ese día"), React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      maxHeight: '55vh',
      overflowY: 'auto'
    }
  }, adherence[openAdh].days.slice().reverse().map(renderAdhDay))) : null;

  const renderPendingSignupCard = s => {
    const head = React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, s.name), React.createElement(Badge, {
      tone: s.account_mode === 'coached' ? 'accent' : 'neutral'
    }, s.account_mode === 'coached' ? 'Quiere coaching' : 'Autogestionado'));
    const meta = React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc500,
        marginBottom: 10
      }
    }, s.email, " · ", CB.fmtDate(s.start_date));
    const busy = signupBusy === s.id;
    const btns = React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 8
      }
    }, React.createElement(Btn, {
      size: "sm",
      onClick: () => approveSignup(s.id),
      disabled: busy
    }, busy ? '…' : '✓ Aprobar'), React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => setViewingExpediente(s),
      disabled: busy
    }, "Ver expediente"), React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => rejectSignup(s.id),
      disabled: busy
    }, "Rechazar"));
    return React.createElement(Card, {
      key: s.id,
      pad: 14,
      style: {
        border: '1px solid ' + cbColors.amber300
      }
    }, head, meta, btns);
  };

  const pendingSignupsSection = !pendingSignups || !pendingSignups.length ? cbE(Card, null, cbE(Empty, {
    icon: "persona", title: "Ninguna cuenta por aprobar", sub: "Cuando alguien se registre solo, aparecerá aquí para que lo apruebes."
  })) : React.createElement("div", null, React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
      gap: 12
    }
  }, pendingSignups.map(renderPendingSignupCard)));

  const adherenceSection = React.createElement("div", null, cbE(AdmProgresoGlobal, { go, coachId }), cbE(SectionTitle, { style: { marginTop: 22 } }, "Comidas"), cbE("div", {
    style: { fontSize: 13, color: cbColors.zinc500, marginBottom: 12 }
  }, "Comidas del plan registradas en los últimos 30 días."), adherenceGrid, adherenceModal);

  const broadcastModal = broadcastOpen ? React.createElement(Modal, {
    title: "Mandar aviso a todos tus pacientes",
    onClose: () => setBroadcastOpen(false),
    footer: React.createElement(Btn, {
      onClick: sendBroadcast,
      disabled: broadcastBusy || !broadcastTitle.trim()
    }, broadcastBusy ? 'Enviando…' : 'Enviar a todos')
  }, React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 14
    }
  }, "Les llega como notificación push a todos tus pacientes ACTIVOS que ya tengan las notificaciones activadas en su teléfono."), React.createElement(Field, {
    label: "Título"
  }, React.createElement(TextInput, {
    value: broadcastTitle,
    onChange: e => setBroadcastTitle(e.target.value),
    placeholder: "Ej. No olvides tu check-in de esta semana"
  })), React.createElement("div", {
    style: {
      height: 10
    }
  }), React.createElement(Field, {
    label: "Mensaje (opcional)"
  }, React.createElement(TextArea, {
    value: broadcastBody,
    rows: 3,
    onChange: e => setBroadcastBody(e.target.value),
    placeholder: "Detalles adicionales…"
  })), broadcastResult ? React.createElement("div", {
    style: {
      marginTop: 12,
      fontSize: 12.5,
      color: broadcastResult.startsWith('Error') ? cbColors.red700 : cbColors.ok600
    }
  }, broadcastResult) : null) : null;

  const expedienteModal = viewingExpediente ? React.createElement(Modal, {
    title: "Expediente de " + viewingExpediente.name,
    onClose: () => setViewingExpediente(null),
    width: 760,
    footer: React.createElement(Btn, {
      onClick: () => setViewingExpediente(null)
    }, "Cerrar")
  }, React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 14,
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 6
    }
  }, viewingExpediente.sex ? React.createElement("div", null, React.createElement("b", null, "Sexo: "), viewingExpediente.sex) : null, viewingExpediente.birth_date ? React.createElement("div", null, React.createElement("b", null, "Nacimiento: "), CB.fmtDate(viewingExpediente.birth_date)) : null, viewingExpediente.height_cm ? React.createElement("div", null, React.createElement("b", null, "Estatura: "), viewingExpediente.height_cm, " cm") : null, viewingExpediente.weight_kg ? React.createElement("div", null, React.createElement("b", null, "Peso: "), viewingExpediente.weight_kg, " kg") : null, viewingExpediente.goal ? React.createElement("div", null, React.createElement("b", null, "Objetivo: "), viewingExpediente.goal) : null, viewingExpediente.activity_level ? React.createElement("div", null, React.createElement("b", null, "Actividad: "), viewingExpediente.activity_level) : null), React.createElement(DTExpediente, {
    client: viewingExpediente,
    coachId: coachId
  })) : null;

  return React.createElement("div", {
    "data-screen-label": "Admin · Seguimiento"
  }, React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 10,
      flexWrap: 'wrap',
      marginBottom: 4
    }
  }, React.createElement(PageHead, {
    title: "Seguimiento",
    sub: "Todo lo que te mandan tus clientes, por tema"
  }), React.createElement(Btn, {
    variant: "outline",
    onClick: () => setBroadcastOpen(true)
  }, "Mandar aviso a todos")), broadcastModal, expedienteModal, cbE(CoachTabs, {
    active: view, onChange: onTabChange, style: { marginBottom: 18 },
    tabs: [{ id: 'semana', label: 'Semana' }, { id: 'mensajes', label: 'Mensajes', count: threads.reduce((a, t) => a + t.unread, 0), urgent: true }, { id: 'checkins', label: 'Check-ins', count: (pendingCheckinsList || []).length, urgent: true }, { id: 'alertas', label: 'Alertas de carga', count: coachAlerts.length, urgent: true }, { id: 'cuentas', label: 'Cuentas nuevas', count: (pendingSignups || []).length, urgent: true }, { id: 'adherencia', label: 'Adherencia' }]
  }), { semana: view === 'semana' ? cbE(CoachWeek, { patients, alerts: coachAlerts, alertsFailed, go }) : null, mensajes: messagesSection, checkins: checkinsSection, alertas: alertsSection, cuentas: pendingSignupsSection, adherencia: adherenceSection }[view]);
}
function AdmConfig({
  user,
  coachId,
  refresh,
  onLogout
}) {
  const [stats, setStats] = React.useState(null);
  React.useEffect(() => {
    Promise.all([window.CBS.listPatients(coachId), window.CB_SUPA.from('workout_logs').select('id', {
      count: 'exact',
      head: true
    }).eq('coach_id', coachId), window.CB_SUPA.from('programs').select('id', {
      count: 'exact',
      head: true
    }).eq('coach_id', coachId), window.CB_SUPA.from('nutrition_plans').select('id', {
      count: 'exact',
      head: true
    }).eq('coach_id', coachId)]).then(([patients, sessions, programs, plans]) => {
      setStats({
        active: (patients || []).filter(p => p.status === 'active').length,
        total: (patients || []).length,
        sessions: sessions.count || 0,
        programs: programs.count || 0,
        plans: plans.count || 0
      });
    });
  }, [coachId]);
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Configuraci\xF3n",
    style: {
      maxWidth: 640
    }
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Configuraci\xF3n"
  }), /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Perfil del coach"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      marginBottom: stats ? 16 : 0
    }
  }, /*#__PURE__*/React.createElement(Avatar, {
    text: user.avatar,
    size: 52
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 15
    }
  }, user.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc500
    }
  }, user.email))), stats ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
      gap: 10,
      marginTop: 14,
      paddingTop: 14,
      borderTop: '1px solid ' + cbColors.zinc100
    }
  }, [['entreno', stats.sessions, 'Sesiones registradas'], ['calendario', stats.programs, 'Programas creados'], ['nutricion', stats.plans, 'Planes nutricionales']].map(([icon, val, label]) => /*#__PURE__*/React.createElement("div", {
    key: label,
    style: {
      textAlign: 'center',
      background: cbColors.zinc50,
      borderRadius: 12,
      padding: '12px 8px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'center',
      color: cbColors.emerald700
    }
  }, cbIconOrText(icon, 20)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22,
      fontWeight: 800,
      color: cbColors.emerald600,
      margin: '4px 0'
    }
  }, val), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10.5,
      color: cbColors.zinc400,
      lineHeight: 1.3
    }
  }, label)))) : null), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Sesi\xF3n"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: cbColors.cardBg,
      color: cbColors.zinc700,
      borderRadius: 12,
      padding: '10px 18px',
      fontSize: 13.5,
      fontWeight: 600,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "Cerrar sesi\xF3n"))));
}
/* ── Facturación (seguimiento manual de pagos, sin cobro dentro de la app) ── */
const BILLING_FREQ_LABEL = {
  mensual: 'Mensual',
  trimestral: 'Trimestral',
  semestral: 'Semestral',
  anual: 'Anual'
};
function billingStatusOf(r) {
  if (r.manual_freeze) return { tone: 'error', label: 'Congelada (manual)' };
  if (!r.next_due_date) return { tone: 'neutral', label: 'Sin configurar' };
  if (r.next_due_date < CB.TODAY) return { tone: 'error', label: 'Congelada' };
  if (r.next_due_date <= CB.addDays(CB.TODAY, 7)) return { tone: 'warning', label: 'Vence pronto' };
  return { tone: 'success', label: 'Al corriente' };
}
function fmtMoney(n) {
  if (n === null || n === undefined || n === '') return '—';
  return '$' + Number(n).toLocaleString('es-MX', { maximumFractionDigits: 2 });
}
const BILLING_EVENT_LABEL = {
  freeze: 'Congelada manualmente',
  unfreeze: 'Descongelada',
  payment: 'Pago registrado',
  plan_updated: 'Plan de facturación actualizado'
};
const BILLING_EVENT_COLOR = {
  freeze: cbColors.red700,
  unfreeze: cbColors.ok600,
  payment: cbColors.amber,
  plan_updated: cbColors.zinc400
};
function fmtEventDateTime(iso) {
  return cbLocalDateTime(iso);
}
function AdmFacturacion({
  coachId
}) {
  const [rows, setRows] = React.useState(null);
  const [planForm, setPlanForm] = React.useState(null);
  const [payForm, setPayForm] = React.useState(null);
  const [historyFor, setHistoryFor] = React.useState(null);
  const [historyEvents, setHistoryEvents] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [q, setQ] = React.useState('');
  const [estado, setEstado] = React.useState('todos');
  const load = () => window.CBS.listBilling(coachId).then(setRows);
  // Historial de congelar/descongelar/pagos -- antes, si el coach creía haber
  // hecho un cambio y no se guardó, no había forma de saberlo desde la app
  // (caso Edith, 2026-12-29: hubo que revisar directo en la base de datos).
  const openHistory = async r => {
    setHistoryFor(r);
    setHistoryEvents(null);
    setHistoryEvents(await window.CBS.listBillingEvents(r.id));
  };
  React.useEffect(() => {
    load();
  }, [coachId]);
  const savePlan = async () => {
    setErr('');
    setBusy(true);
    const res = await window.CBS.setBillingPlan(planForm.id, planForm.frequency, planForm.amount === '' ? null : Number(planForm.amount));
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setPlanForm(null);
    load();
  };
  const savePayment = async () => {
    if (!payForm.paid_at) {
      setErr('Falta la fecha de pago');
      return;
    }
    setErr('');
    setBusy(true);
    const res = await window.CBS.registerPayment(payForm.id, payForm.paid_at, payForm.amount === '' ? null : Number(payForm.amount), payForm.method || null, payForm.note || null);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setPayForm(null);
    load();
  };
  if (rows === null) return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Facturaci\xF3n"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Facturaci\xF3n"
  }), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando…")));
  const toggleFreeze = async r => {
    setErr('');
    setBusy(true);
    const res = await window.CBS.setManualFreeze(r.id, !r.manual_freeze);
    setBusy(false);
    if (res.error) { setErr(res.error); return; }
    load();
  };
  const groupOf = r => ({ 'Congelada': 'congeladas', 'Congelada (manual)': 'congeladas', 'Vence pronto': 'pronto', 'Al corriente': 'corriente' })[billingStatusOf(r).label] || 'sin';
  const filtered = rows.filter(r => estado === 'todos' || groupOf(r) === estado).filter(r => !q || r.name.toLowerCase().includes(q.toLowerCase()));
  const frozenCount = rows.filter(r => r.manual_freeze || (r.next_due_date && r.next_due_date < CB.TODAY)).length;
  const soonCount = rows.filter(r => !r.manual_freeze && r.next_due_date && r.next_due_date >= CB.TODAY && r.next_due_date <= CB.addDays(CB.TODAY, 7)).length;
  const okCount = rows.filter(r => !r.manual_freeze && r.next_due_date && r.next_due_date > CB.addDays(CB.TODAY, 7)).length;
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Facturaci\xF3n"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Facturaci\xF3n",
    sub: "Seguimiento de pagos por paciente — aqu\xED no se cobra, solo se registra"
  }), cbE("div", { style: { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 } }, cbE(TextInput, {
    value: q, onChange: e => setQ(e.target.value), placeholder: "Buscar paciente…", style: { maxWidth: 300 }
  }), cbE(CoachTabs, {
    active: estado, onChange: setEstado,
    tabs: [{ id: 'todos', label: 'Todos', count: rows.length }, { id: 'congeladas', label: 'Congeladas', count: frozenCount, urgent: true }, { id: 'pronto', label: 'Vencen pronto', count: soonCount }, { id: 'corriente', label: 'Al corriente', count: okCount }, { id: 'sin', label: 'Sin configurar', count: rows.filter(r => groupOf(r) === 'sin').length }]
  })), rows.length === 0 ? /*#__PURE__*/React.createElement(Empty, {
    icon: 'pago',
    title: "Todav\xEDa no tienes pacientes",
    sub: "En cuanto agregues clientes vas a poder configurar su facturaci\xF3n aqu\xED."
  }) : filtered.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 20,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "No hay pacientes con ese nombre o estado.") : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, filtered.map(r => {
    const st = billingStatusOf(r);
    return /*#__PURE__*/React.createElement(Card, {
      key: r.id,
      pad: 16
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 12,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14.5
      }
    }, r.name), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc400
      }
    }, r.email)), /*#__PURE__*/React.createElement(Badge, {
      tone: st.tone
    }, st.label)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 18,
        flexWrap: 'wrap',
        marginTop: 12,
        fontSize: 12.5,
        color: cbColors.zinc500
      }
    }, /*#__PURE__*/React.createElement("span", null, "Frecuencia: ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc700
      }
    }, r.frequency ? BILLING_FREQ_LABEL[r.frequency] : '—')), /*#__PURE__*/React.createElement("span", null, "Monto: ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc700
      }
    }, fmtMoney(r.amount))), /*#__PURE__*/React.createElement("span", null, "\xDAltimo pago: ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc700
      }
    }, r.last_payment_date ? CB.fmtDate(r.last_payment_date) : '—')), /*#__PURE__*/React.createElement("span", null, "Vence: ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc700
      }
    }, r.next_due_date ? CB.fmtDate(r.next_due_date) : '—'))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 14
      }
    }, /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => setPlanForm({
        id: r.id,
        name: r.name,
        frequency: r.frequency || 'mensual',
        amount: r.amount === null || r.amount === undefined ? '' : r.amount
      })
    }, "Configurar"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "secondary",
      onClick: () => setPayForm({
        id: r.id,
        name: r.name,
        paid_at: CB.TODAY,
        amount: r.amount === null || r.amount === undefined ? '' : r.amount,
        method: '',
        note: ''
      })
    }, "Registrar pago"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: r.manual_freeze ? "outline" : "danger",
      disabled: busy,
      title: r.manual_freeze ? "Quitar el bloqueo manual -- vuelve a depender de su fecha de vencimiento" : "Bloquear su acceso de inmediato, sin importar su fecha de vencimiento",
      onClick: () => toggleFreeze(r)
    }, r.manual_freeze ? "Descongelar" : "Congelar ahora"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "ghost",
      title: "Ver cu\xE1ndo se congel\xF3/descongel\xF3 o se registr\xF3 un pago",
      onClick: () => openHistory(r)
    }, "Historial")));
  })), planForm ? /*#__PURE__*/React.createElement(Modal, {
    title: "Configurar facturaci\xF3n — " + planForm.name,
    onClose: () => {
      setPlanForm(null);
      setErr('');
    },
    width: 420,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: () => {
        setPlanForm(null);
        setErr('');
      }
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: savePlan,
      disabled: busy
    }, busy ? "Guardando…" : "Guardar"))
  }, err ? /*#__PURE__*/React.createElement("div", {
    style: {
      color: cbColors.red,
      fontSize: 13,
      marginBottom: 10
    }
  }, err) : null, /*#__PURE__*/React.createElement(Field, {
    label: "Frecuencia",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['mensual', 'Mensual'], ['trimestral', 'Trimestral'], ['semestral', 'Semestral'], ['anual', 'Anual']],
    value: planForm.frequency,
    onChange: e => setPlanForm(f => ({
      ...f,
      frequency: e.target.value
    }))
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Monto"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: planForm.amount,
    onChange: e => setPlanForm(f => ({
      ...f,
      amount: e.target.value
    })),
    placeholder: "Opcional"
  }))) : null, payForm ? /*#__PURE__*/React.createElement(Modal, {
    title: "Registrar pago — " + payForm.name,
    onClose: () => {
      setPayForm(null);
      setErr('');
    },
    width: 420,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: () => {
        setPayForm(null);
        setErr('');
      }
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: savePayment,
      disabled: busy
    }, busy ? "Guardando…" : "Guardar"))
  }, err ? /*#__PURE__*/React.createElement("div", {
    style: {
      color: cbColors.red,
      fontSize: 13,
      marginBottom: 10
    }
  }, err) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Fecha de pago",
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: payForm.paid_at,
    onChange: e => setPayForm(f => ({
      ...f,
      paid_at: e.target.value
    }))
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Monto",
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: payForm.amount,
    onChange: e => setPayForm(f => ({
      ...f,
      amount: e.target.value
    })),
    placeholder: "Opcional"
  }))), /*#__PURE__*/React.createElement(Field, {
    label: "M\xE9todo (opcional)",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: payForm.method,
    onChange: e => setPayForm(f => ({
      ...f,
      method: e.target.value
    })),
    placeholder: "Transferencia, efectivo, tarjeta…"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Nota (opcional)"
  }, /*#__PURE__*/React.createElement(TextArea, {
    value: payForm.note,
    onChange: e => setPayForm(f => ({
      ...f,
      note: e.target.value
    })),
    placeholder: "Referencia, comprobante, observaci\xF3n…"
  }))) : null, historyFor ? /*#__PURE__*/React.createElement(Modal, {
    title: "Historial de facturaci\xF3n — " + historyFor.name,
    onClose: () => setHistoryFor(null),
    width: 420,
    footer: /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: () => setHistoryFor(null)
    }, "Cerrar")
  }, historyEvents === null ? /*#__PURE__*/React.createElement("div", {
    style: { padding: 16, textAlign: 'center', color: cbColors.zinc400 }
  }, "Cargando…") : historyEvents.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: { padding: 16, textAlign: 'center', color: cbColors.zinc400, fontSize: 13.5 }
  }, "Todav\xEDa no hay movimientos registrados.") : /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 360, overflowY: 'auto' }
  }, historyEvents.map(ev => /*#__PURE__*/React.createElement("div", {
    key: ev.id,
    style: { borderLeft: '3px solid ' + (BILLING_EVENT_COLOR[ev.event_type] || cbColors.zinc400), paddingLeft: 10 }
  }, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 13, fontWeight: 600 }
  }, BILLING_EVENT_LABEL[ev.event_type] || ev.event_type), ev.detail ? /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 12.5, color: cbColors.zinc500 }
  }, ev.detail) : null, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 11.5, color: cbColors.zinc400, marginTop: 2 }
  }, fmtEventDateTime(ev.created_at)))))) : null);
}
Object.assign(window, {
  CoachTabs,
  CoachIconBtn,
  AdminApp,
  PageHead,
  MenuBuilder
});