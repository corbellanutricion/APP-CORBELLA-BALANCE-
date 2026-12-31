/* CORBELLA BALANCE — Panel Admin: shell, dashboard, módulos globales */

function parseAdminHash() {
  const h = (window.location.hash || '').replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  const valid = ['dashboard', 'clientes', 'nutricion', 'entrenamiento', 'habitos', 'progreso', 'seguimiento', 'facturacion', 'configuracion'];
  if (parts[0] === 'clientes' && parts[1]) return {
    mod: 'clientes',
    clientId: parts[1],
    tab: parts[2] || null
  };
  if (valid.includes(parts[0])) return {
    mod: parts[0],
    clientId: null,
    tab: parts[0] === 'seguimiento' && parts[1] || null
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
let cbAlertsCache = null;
function cbLoadCoachAlerts(patients) {
  const active = patients.filter(p => p.status === 'active');
  const key = active.map(p => p.id).join(',');
  if (cbAlertsCache && cbAlertsCache.key === key && Date.now() - cbAlertsCache.at < 3e5) return cbAlertsCache.promise;
  const promise = Promise.all(active.map(async p => {
      const program = await window.CBS.getActiveProgram(p.id);
      if (!program || !program.weeks || !program.weeks.length) return null;
      const logs = await window.CBS.listWorkoutLogs(program.id);
      if (!logs.length) return null;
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
      // ACWR (misma fórmula que en Analítica): aguda = semana actual, crónica = promedio últimas 4
      const maxWeek = weeks[weeks.length - 1];
      if (maxWeek >= 4) {
        let sum = 0;
        for (let k = maxWeek - 3; k <= maxWeek; k++) sum += (byWeek[k] && byWeek[k].load) || 0;
        const chronic = sum / 4;
        const acute = (byWeek[maxWeek] && byWeek[maxWeek].load) || 0;
        if (chronic > 0) {
          const acwr = acute / chronic;
          if (acwr > 1.5) patientAlerts.push({
            type: 'acwr',
            severity: 'high',
            text: `ACWR en zona de riesgo alto (${acwr.toFixed(2)}) — considera bajar volumen esta semana.`
          });
        }
      }
      // RPE subiendo 3 semanas seguidas con tonelaje relativamente estable
      const rpeWeeks = weeks.filter(w => byWeek[w].rpeCount > 0);
      if (rpeWeeks.length >= 3) {
        const last3 = rpeWeeks.slice(-3);
        const rpeVals = last3.map(w => byWeek[w].rpeSum / byWeek[w].rpeCount);
        const tonVals = last3.map(w => byWeek[w].tonnage);
        const rising = rpeVals[1] > rpeVals[0] && rpeVals[2] > rpeVals[1];
        const tonStable = tonVals[0] > 0 && Math.abs(tonVals[2] - tonVals[0]) / tonVals[0] <= 0.15;
        if (rising && tonStable) patientAlerts.push({
          type: 'rpe',
          severity: 'medium',
          text: `RPE de sesión sube 3 semanas seguidas (${rpeVals.map(v => v.toFixed(1)).join(' → ')}) sin cambio real de volumen — posible fatiga acumulada.`
        });
      }
      if (!patientAlerts.length) return null;
      return { patientId: p.id, patientName: p.name, alerts: patientAlerts };
  })).then(results => results.filter(Boolean));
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
    const h = route.mod === 'clientes' && route.clientId ? '#/clientes/' + route.clientId + (route.tab ? '/' + route.tab : '') : '#/' + route.mod + (route.mod === 'seguimiento' && route.tab ? '/' + route.tab : '');
    if (window.location.hash !== h) window.history.replaceState(null, '', h);
  }, [route.mod, route.clientId, route.tab]);
  const NAV = [{
    title: null,
    items: [['dashboard', 'Inicio', 'hoy'], ['clientes', 'Clientes', 'clientes'], ['seguimiento', 'Seguimiento', 'mensaje'], ['progreso', 'Progreso', 'progreso']]
  }, {
    title: 'Catálogos',
    items: [['nutricion', 'Nutrición', 'nutricion'], ['entrenamiento', 'Entrenamiento', 'entreno'], ['habitos', 'Hábitos', 'habitos']]
  }, {
    title: 'Administración',
    items: [['facturacion', 'Facturación', 'pago'], ['configuracion', 'Configuración', 'ajustes']]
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
  const navBadge = pendingTotal ? cbE("span", {
    title: pendingTitle, 'aria-label': pendingTitle,
    style: { background: cbColors.red100, color: cbColors.red700, borderRadius: 9999, fontSize: 11, fontWeight: 700, lineHeight: '18px', minWidth: 18, boxSizing: 'border-box', textAlign: 'center', padding: '0 5px' }
  }, pendingTotal) : null;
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
    style: { width: 34, height: 34, borderRadius: 11, background: cbColors.emerald500, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16, flexShrink: 0 }
  }, "C"), cbE("div", null, cbE("div", { style: { fontWeight: 800, fontSize: 14, letterSpacing: '-0.01em' } }, "Corbella Balance"), cbE("div", { style: { fontSize: 11.5, color: cbColors.zinc500 } }, "Panel del coach"))), NAV.map((g, gi) => cbE("div", {
    key: gi, style: { marginTop: gi ? 16 : 0 }
  }, g.title ? cbE("div", { style: { fontSize: 11.5, fontWeight: 600, color: cbColors.zinc500, padding: '0 12px 6px' } }, g.title) : null, g.items.map(([id, label, icon]) => {
    const on = route.mod === id;
    return cbE("button", {
      key: id, type: 'button', onClick: () => go(id), 'aria-current': on ? 'page' : undefined,
      style: { display: 'flex', width: '100%', alignItems: 'center', gap: 11, border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '9px 12px', borderRadius: 12, fontSize: 13.5, fontWeight: 600, textAlign: 'left', background: on ? cbColors.emerald50 : 'transparent', color: on ? cbColors.emerald700 : cbColors.zinc600 }
    }, cbE(CbIcon, { name: icon, size: 18 }), cbE("span", { style: { flex: 1 } }, label), id === 'seguimiento' ? navBadge : null);
  }))), cbE("div", {
    style: { marginTop: 'auto', padding: '14px 8px 0', borderTop: '1px solid ' + cbColors.zinc100 }
  }, cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 } }, cbE(Avatar, { text: user.avatar || cbInitials(user.name), size: 32 }), cbE("div", {
    style: { fontSize: 13, fontWeight: 700, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }
  }, user.name)), cbE("div", { style: { display: 'flex', gap: 6 } }, cbE(CoachIconBtn, { icon: theme === 'dark' ? 'sol' : 'luna', title: themeLabel, onClick: toggleTheme }), cbE(CoachIconBtn, { icon: 'estilo', title: 'Estilo visual: ' + styleName + ' (toca para cambiar)', onClick: cycleStyle }), cbE(PushBell, { userId: user.id }), cbE(CoachIconBtn, { icon: 'salir', title: 'Cerrar sesión', onClick: askLogout }))));
  // Celular: lo de diario fijo abajo y TODO lo demás en "Más". Antes el menú era una
  // tira que se cortaba y dejaba escondidas Seguimiento, Facturación y Configuración.
  const moreActive = !['dashboard', 'clientes', 'seguimiento', 'progreso'].includes(route.mod);
  const bottomItem = (id, label, icon, on, onClick, badge) => cbE("button", {
    key: id, type: 'button', onClick, 'aria-current': on ? 'page' : undefined,
    style: { flex: 1, minWidth: 0, minHeight: 56, border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '7px 0 5px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 600, color: on ? cbColors.emerald700 : cbColors.zinc500, position: 'relative' }
  }, cbE(CbIcon, { name: icon, size: 22 }), label, badge ? cbE("span", { style: { position: 'absolute', top: 3, left: '56%' } }, badge) : null);
  const bottomNav = !narrow ? null : cbE("nav", {
    style: { position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 40, display: 'flex', background: cbColors.modalBg, borderTop: '1px solid ' + cbColors.zinc200, paddingBottom: 'env(safe-area-inset-bottom)' }
  }, NAV[0].items.map(([id, label, icon]) => bottomItem(id, label, icon, route.mod === id, () => go(id), id === 'seguimiento' ? navBadge : null)), bottomItem('mas', 'Más', 'mas', moreActive || moreOpen, () => setMoreOpen(true)));
  const sheetRow = (icon, label, right, onClick) => cbE("button", { key: label, type: 'button', onClick, style: cbMenuRowStyle() }, cbE(CbIcon, { name: icon, color: cbColors.emerald700 }), cbE("span", { style: { flex: 1 } }, label), right ? cbE("span", { style: { fontSize: 14, fontWeight: 500, color: cbColors.zinc600 } }, right) : null);
  const sheetTitle = t => cbE("div", { key: 't' + t, style: { fontSize: 13, fontWeight: 600, color: cbColors.zinc500, margin: '18px 0 2px' } }, t);
  const moreSheet = !narrow || !moreOpen ? null : cbE("div", {
    onClick: () => setMoreOpen(false), style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 90, display: 'flex', alignItems: 'flex-end' }
  }, cbE("div", {
    role: 'dialog', 'aria-label': 'Más opciones', onClick: e => e.stopPropagation(),
    style: { width: '100%', maxHeight: '86vh', overflowY: 'auto', boxSizing: 'border-box', background: cbColors.modalBg, color: cbColors.zinc900, borderRadius: '22px 22px 0 0', padding: '16px 20px calc(16px + env(safe-area-inset-bottom))' }
  }, cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 12 } }, cbE(Avatar, { text: user.avatar || cbInitials(user.name), size: 40 }), cbE("div", { style: { flex: 1, fontWeight: 700, fontSize: 16 } }, user.name), cbE(CoachIconBtn, { icon: 'cerrar', title: 'Cerrar', size: 40, onClick: () => setMoreOpen(false) })), NAV.slice(1).map(g => cbE(React.Fragment, { key: g.title }, sheetTitle(g.title), g.items.map(([id, label, icon]) => sheetRow(icon, label, null, () => go(id))))), sheetTitle('Este dispositivo'), sheetRow(theme === 'dark' ? 'sol' : 'luna', themeLabel, null, toggleTheme), sheetRow('estilo', 'Estilo visual', styleName, cycleStyle), cbE(PushBell, { userId: user.id, row: true }), sheetRow('salir', 'Cerrar sesión', null, askLogout)));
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
    clientId: route.clientId,
    coachId: user.id,
    onBack: () => go('clientes'),
    refresh: refresh,
    initialTab: route.tab,
    onTabChange: setClientTab
  }) : null, route.mod === 'nutricion' ? /*#__PURE__*/React.createElement(AdmCatalogNutricion, {
    refresh: refresh
  }) : null, route.mod === 'entrenamiento' ? /*#__PURE__*/React.createElement(AdmCatalogEjercicios, {
    refresh: refresh
  }) : null, route.mod === 'habitos' ? /*#__PURE__*/React.createElement(AdmCatalogHabitos, {
    refresh: refresh
  }) : null, route.mod === 'progreso' ? /*#__PURE__*/React.createElement(AdmProgresoGlobal, {
    go: go,
    coachId: user.id
  }) : null, route.mod === 'seguimiento' ? /*#__PURE__*/React.createElement(AdmSeguimiento, {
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
  const [firstWeekDone, setFirstWeekDone] = React.useState([]);
  const [endingPrograms, setEndingPrograms] = React.useState([]);
  React.useEffect(() => {
    const fromDate = CB.addDays(CB.TODAY, -6);
    window.CBS.listPatients(coachId).then(ps => {
      setPatients(ps);
      cbLoadCoachAlerts(ps || []).then(setAlerts).catch(() => {});
      if (ps && ps.length) {
        Promise.all(ps.filter(p => p.status === 'active').map(p => window.CBS.listNutritionPlans(p.id).then(plans => {
          const active = plans.find(pl => pl.status === 'active');
          if (active && active.endDate && active.endDate < CB.TODAY) return {
            patient: p,
            plan: active
          };
          return null;
        }))).then(results => setExpiredPlans(results.filter(Boolean)));
        // Detectar pacientes que completaron su PRIMERA semana recientemente
        Promise.all([window.CB_SUPA.from('programs').select('id, patient_id, days_per_week, start_date, weeks_total, name').eq('coach_id', coachId).eq('status', 'active'), window.CB_SUPA.from('workout_logs').select('patient_id, program_day_id, date').eq('coach_id', coachId).eq('week_number', 1)]).then(([progs, logs]) => {
          const cutoff = CB.addDays(CB.TODAY, -7);
          const done = [];
          const ending = [];
          (progs.data || []).forEach(prog => {
            const pLogs = (logs.data || []).filter(l => l.patient_id === prog.patient_id);
            const uniqueDays = new Set(pLogs.map(l => l.program_day_id)).size;
            const lastDate = pLogs.map(l => l.date).sort().pop();
            const patient = ps.find(x => x.id === prog.patient_id);
            if (uniqueDays >= (prog.days_per_week || 99) && lastDate && lastDate >= cutoff) {
              if (patient) done.push({
                patient,
                lastDate,
                sessions: uniqueDays
              });
            }
            // Programa en su última semana o ya terminado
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
          setFirstWeekDone(done);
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
  // Todo lo que espera algo de ti, en UNA lista y en orden de urgencia.
  const todo = [];
  alerts.forEach(a => a.alerts.forEach((x, i) => todo.push({ key: 'al' + a.patientId + i, icon: 'alerta', tone: x.severity === 'high' ? 'red' : 'amber', name: a.patientName, text: x.text, onClick: () => go('clientes', a.patientId, 'entreno') })));
  signups.forEach(s => todo.push({ key: 'su' + s.id, icon: 'persona', tone: 'violet', name: s.name, text: 'Cuenta nueva por aprobar', onClick: () => go('seguimiento', null, 'cuentas') }));
  Object.keys(unreadBy).forEach(id => {
    const list = unreadBy[id], last = list[list.length - 1];
    todo.push({ key: 'ms' + id, icon: 'mensaje', tone: 'blue', name: nameOf(id), text: (list.length > 1 ? list.length + ' mensajes nuevos: ' : '') + '“' + last.body.slice(0, 80) + (last.body.length > 80 ? '…' : '') + '”', onClick: () => go('clientes', id, 'seguimiento', 'mensajes') });
  });
  checkins.forEach(c => todo.push({ key: 'ck' + c.id, icon: 'checkin', tone: 'blue', name: c.patients && c.patients.name || nameOf(c.patient_id), text: 'Check-in de la semana ' + c.week_number + ' por revisar', onClick: () => go('clientes', c.patient_id, 'seguimiento') }));
  endingPrograms.forEach(({ patient, name }) => todo.push({ key: 'pr' + patient.id, icon: 'entreno', tone: 'amber', name: patient.name, text: '“' + name + '” está en su última semana o ya terminó. Toca programar el siguiente bloque.', onClick: () => go('clientes', patient.id, 'entreno') }));
  expiredPlans.forEach(({ patient, plan }) => todo.push({ key: 'pl' + patient.id, icon: 'nutricion', tone: 'amber', name: patient.name, text: '“' + plan.name + '” venció el ' + CB.fmtDate(plan.endDate), onClick: () => go('clientes', patient.id, 'nutricion') }));
  billing.filter(b => b.status === 'active' && !b.manual_freeze && b.next_due_date && b.next_due_date < CB.TODAY).forEach(b => todo.push({ key: 'pa' + b.id, icon: 'pago', tone: 'amber', name: b.name, text: 'Pago vencido desde el ' + CB.fmtDate(b.next_due_date), onClick: () => go('facturacion') }));
  firstWeekDone.forEach(({ patient, lastDate, sessions }) => todo.push({ key: 'fw' + patient.id, icon: 'trofeo', tone: 'emerald', name: patient.name, text: 'Completó su primera semana: ' + sessions + ' sesiones, terminó el ' + CB.fmtDate(lastDate) + '. Buen momento para revisar cargas y dar feedback.', onClick: () => go('clientes', patient.id, 'entreno') }));
  const tones = {
    red: [cbColors.red100, cbColors.red700], amber: [cbColors.amber100, cbColors.amber700], blue: [cbColors.blue100, cbColors.blue700],
    violet: [cbColors.violet100, cbColors.violet600], emerald: [cbColors.emerald50, cbColors.emerald700]
  };
  const LIMIT = 6;
  const shown = showAll ? todo : todo.slice(0, LIMIT);
  const rowBtn = { display: 'flex', width: '100%', alignItems: 'center', gap: 12, padding: '11px 0', border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: cbColors.zinc900 };
  const todoCard = cbE(Card, { style: { marginBottom: 16 } }, cbE(SectionTitle, {
    style: { marginBottom: 4 }, right: todo.length ? cbE("span", { style: { fontSize: 13, color: cbColors.zinc500 } }, todo.length === 1 ? '1 pendiente' : todo.length + ' pendientes') : null
  }, "Por atender"), !todo.length ? cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0 4px', color: cbColors.zinc600, fontSize: 14 } }, cbE(CbIcon, { name: 'ok', color: cbColors.emerald600 }), "Todo al día. Nadie espera algo de ti.") : shown.map((t, i) => cbE("button", {
    key: t.key, type: 'button', onClick: t.onClick, style: { ...rowBtn, borderTop: i ? '1px solid ' + cbColors.zinc100 : 'none' }
  }, cbE("span", { style: { width: 36, height: 36, borderRadius: 11, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: tones[t.tone][0], color: tones[t.tone][1] } }, cbE(CbIcon, { name: t.icon, size: 18 })), cbE("span", { style: { flex: 1, minWidth: 0 } }, cbE("span", { style: { display: 'block', fontWeight: 700, fontSize: 14 } }, t.name), cbE("span", { style: { display: 'block', fontSize: 13, lineHeight: 1.4, color: cbColors.zinc600 } }, t.text)), cbE(CbIcon, { name: 'ir', size: 17, color: cbColors.zinc400 }))), todo.length > LIMIT ? cbE(Btn, { variant: 'ghost', size: 'sm', onClick: () => setShowAll(v => !v), style: { marginTop: 4, color: cbColors.emerald700 } }, showAll ? 'Ver menos' : 'Ver los ' + todo.length + ' pendientes') : null);
  const kpi = (value, label, onClick) => cbE("button", {
    key: label, type: 'button', onClick, style: { border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: cbColors.zinc900 }
  }, cbE("div", { style: { fontSize: 24, fontWeight: 800, lineHeight: 1.1 } }, value), cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 3 } }, label));
  const kpis = cbE(Card, { pad: '16px 20px', style: { marginBottom: 16 } }, cbE("div", {
    style: { display: 'grid', gridTemplateColumns: narrow ? '1fr 1fr' : 'repeat(4, 1fr)', gap: 16 }
  }, kpi(active.length, 'Clientes activos', () => go('clientes')), kpi(patients.length, 'Clientes totales', () => go('clientes')), kpi(weekSessions, 'Sesiones, últimos 7 días', () => go('progreso')), kpi(unreadMsgs.length, 'Mensajes sin leer', () => go('seguimiento', null, 'mensajes'))));
  // Una sola lista de clientes: antes eran dos (la tabla de 7 días y las tarjetas).
  const mark = (ok, applies, what) => cbE("span", {
    title: !applies ? what + ': no es parte de su servicio' : what + (ok ? ': sí' : ': sin registro'), role: 'img', 'aria-label': !applies ? what + ': no aplica' : what + (ok ? ': sí' : ': sin registro'),
    style: { width: 26, height: 26, borderRadius: 9999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', background: ok ? cbColors.emerald100 : 'transparent', border: ok || !applies ? 'none' : '1.5px solid ' + cbColors.zinc300, color: ok ? cbColors.emerald700 : cbColors.zinc400 }
  }, ok ? cbE(CbIcon, { name: 'ok', size: 15, width: 2.4 }) : applies ? null : '–');
  const cols = narrow ? 'minmax(0,1fr) 44px 44px 44px' : 'minmax(0,1fr) 90px 90px 90px 110px';
  const rank = { active: 0, paused: 1 };
  const sorted = patients.slice().sort((a, b) => (rank[a.status] ?? 2) - (rank[b.status] ?? 2) || a.name.localeCompare(b.name, 'es'));
  const headCell = (t, i) => cbE("div", { key: i, style: { fontSize: narrow ? 10.5 : 12, fontWeight: 600, color: cbColors.zinc500, textAlign: i ? 'center' : 'left' } }, t);
  const clientsCard = !patients.length ? cbE(Card, null, cbE(Empty, {
    icon: "clientes", title: "Aún no tienes clientes vinculados", sub: "Agrega un cliente desde la sección Clientes usando el correo con el que creó su cuenta."
  })) : cbE(Card, null, cbE(SectionTitle, { right: cbE("span", { style: { fontSize: 13, color: cbColors.zinc500 } }, "Últimos 7 días") }, "Tus clientes"), cbE("div", {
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
  }), todoCard, kpis, clientsCard);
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
  const [f, setF] = React.useState(isNew ? {
    name: '',
    sex: 'Femenino',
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
    sex: initial.sex || 'Femenino',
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
      gridTemplateColumns: '1fr 1fr',
      gap: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Fecha de inicio"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: f.start_date,
    onChange: set('start_date')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Sexo"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Femenino', 'Masculino'],
    value: f.sex,
    onChange: set('sex')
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
      color: cbColors.emerald700,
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
    window.CB_SUPA.from('programs').select('patient_id, name, start_date, weeks_total, created_at').eq('coach_id', coachId).eq('status', 'active').order('created_at', { ascending: false }).then(({ data, error }) => { if (!error) setPrograms(byPatient(data || [])); });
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
    return cbE("div", null, cbE("div", { style: { fontWeight: 600 } }, p.name), w ? cbE("div", { style: { fontSize: 12.5, color: w.over ? cbColors.amber700 : cbColors.zinc500 } }, w.over ? 'Terminado' : 'Semana ' + w.week + ' de ' + p.weeks_total) : null);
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
  }), cbE("div", { style: { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 } }, cbE(TextInput, {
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
  foods,
  onClose,
  onSaved,
  planEq
}) {
  const [ownFoods, setOwnFoods] = React.useState(null);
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
  React.useEffect(() => {
    if (!foods || !foods.length) window.CBS.listFoods().then(setOwnFoods);
  }, []);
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
  const safefoods = (foods && foods.length ? foods : ownFoods) || [];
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
  }, "Cargando alimentos\u2026"));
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

  // ── Porciones por grupo de los alimentos del menú (exacto: qty / portion_g) ──
  const EQ_LABELS = {
    carbohidrato: ['Carbohidrato', cbColors.amber700],
    proteina: ['Proteína', '#2563EB'],
    lacteo: ['Lácteo', cbColors.violet600],
    grasa: ['Grasa', cbColors.emerald600],
    verdura: ['Verdura', '#16A34A'],
    fruta: ['Fruta', '#EA580C'],
    azucar: ['Azúcar', '#DB2777']
  };
  const round5 = v => Math.round(v * 2) / 2;
  const groupPortions = {};
  m.items.forEach(it => {
    const f = CB.byId(safefoods, it.foodId);
    if (f && f.portion_g && f.category && EQ_LABELS[f.category]) {
      groupPortions[f.category] = (groupPortions[f.category] || 0) + (parseFloat(it.qty) || 0) / f.portion_g;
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
  }, "+ A\xF1adir alimento"), /*#__PURE__*/React.createElement("div", {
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
        if (!foodErr) items.push({ foodId: newId, qty: u.qty_g });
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
        background: r.ok ? cbColors.emerald50 : cbColors.red100,
        color: r.ok ? cbColors.emerald900 : cbColors.red700,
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

/* ── Catálogo: Nutrición (Supabase) ── */
function AdmCatalogNutricion({
  refresh
}) {
  const [tab, setTab] = React.useState('menus');
  const [foods, setFoods] = React.useState(null);
  const [menus, setMenus] = React.useState(null);
  const [foodForm, setFoodForm] = React.useState(null);
  const [menuForm, setMenuForm] = React.useState(null);
  const [bulkGen, setBulkGen] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [foodSearch, setFoodSearch] = React.useState('');
  const [foodCat, setFoodCat] = React.useState('todas');
  const [menuSearch, setMenuSearch] = React.useState('');
  const [menuSlot, setMenuSlot] = React.useState('todos');
  const foodsFiltered = (foods || []).filter(f => {
    const matchSearch = !foodSearch || f.name.toLowerCase().includes(foodSearch.toLowerCase());
    const matchCat = foodCat === 'todas' || f.category === foodCat;
    return matchSearch && matchCat;
  });
  const menusFiltered = (menus || []).filter(m => {
    const matchSearch = !menuSearch || m.name.toLowerCase().includes(menuSearch.toLowerCase());
    const matchSlot = menuSlot === 'todos' || m.slot === menuSlot;
    return matchSearch && matchSlot;
  });
  const loadFoods = async () => setFoods(await window.CBS.listFoods());
  const loadMenus = async () => setMenus(await window.CBS.listMenus());
  React.useEffect(() => {
    loadFoods();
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
    const res = await window.CBS.saveFood(foodForm);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setFoodForm(null);
    loadFoods();
    refresh();
  };
  const menuSaved = () => {
    loadMenus();
    refresh();
  };
  const loading = foods === null || menus === null;
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Nutrici\xF3n (cat\xE1logo)"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Nutrici\xF3n",
    sub: "Cat\xE1logo de alimentos y men\xFAs estandarizados \u2014 la base para armar planes",
    right: tab === 'alimentos' ? /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setFoodForm({})
    }, "+ Nuevo alimento") : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setBulkGen(true)
    }, "Generar varias con IA"), /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setMenuForm({})
    }, "+ Nuevo men\xFA"))
  }), /*#__PURE__*/React.createElement(Tabs, {
    tabs: [{
      id: 'menus',
      label: 'Menús (' + (menus ? menus.length : '…') + ')'
    }, {
      id: 'alimentos',
      label: 'Alimentos (' + (foods ? foods.length : '…') + ')'
    }],
    active: tab,
    onChange: setTab,
    style: {
      marginBottom: 16,
      alignSelf: 'flex-start',
      display: 'inline-flex'
    }
  }), loading ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "Cargando\u2026") : tab === 'menus' ? /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginBottom: 14,
      flexWrap: 'wrap',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: menuSearch,
    onChange: e => setMenuSearch(e.target.value),
    placeholder: "Buscar men\xFA\u2026",
    style: {
      flex: 1,
      minWidth: 180
    }
  }), /*#__PURE__*/React.createElement(Select, {
    options: [['todos', 'Todos los slots'], ['Desayuno', 'Desayuno'], ['Comida', 'Comida'], ['Cena', 'Cena'], ['Colación', 'Colación']],
    value: menuSlot,
    onChange: e => setMenuSlot(e.target.value),
    style: {
      width: 160
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, menusFiltered.length, " men\xFAs")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
      gap: 14
    }
  }, menusFiltered.map(m => {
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
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap'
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
    }, Math.round(mm.kcal), " kcal"), " \xB7 P ", Math.round(mm.protein), " \xB7 C ", Math.round(mm.carbs), " \xB7 G ", Math.round(mm.fat)), m.items.map((it, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        fontSize: 12.5,
        color: cbColors.zinc600,
        display: 'flex',
        justifyContent: 'space-between',
        padding: '2.5px 0'
      }
    }, /*#__PURE__*/React.createElement("span", null, it.food ? it.food.name : '—'), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 600
      }
    }, it.qty, " ", it.food ? it.food.base_unit : ''))));
  }), !menusFiltered.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Sin resultados para \"", menuSearch, "\"") : null)) : /*#__PURE__*/React.createElement(Card, {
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
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: foodSearch,
    onChange: e => setFoodSearch(e.target.value),
    placeholder: "Buscar alimento\u2026",
    style: {
      flex: 1,
      minWidth: 180
    }
  }), /*#__PURE__*/React.createElement(Select, {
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
  }, foodsFiltered.length, " alimentos")), /*#__PURE__*/React.createElement("div", {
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
    onClick: () => setFoodForm(f)
  }, "Editar")))), !foodsFiltered.length ? /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: 9,
    style: {
      padding: '24px 16px',
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Sin resultados para \"", foodSearch, "\"")) : null)))), foodForm ? /*#__PURE__*/React.createElement(Modal, {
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
  })), /*#__PURE__*/React.createElement(Field, {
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
  }, "gramos que equivalen a 1 porci\xF3n del grupo (para intercambios)")))), /*#__PURE__*/React.createElement(MicroPanel, {
    micros: foodForm.micros,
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
  }, err) : null) : null, menuForm ? /*#__PURE__*/React.createElement(MenuBuilder, {
    initial: menuForm,
    foods: foods,
    onClose: () => setMenuForm(null),
    onSaved: menuSaved
  }) : null, bulkGen ? /*#__PURE__*/React.createElement(BulkMenuGenerator, {
    onClose: () => setBulkGen(false),
    onDone: menuSaved
  }) : null);
}

/* ── Catálogo: Ejercicios (Supabase) ── */
function AdmCatalogEjercicios({
  refresh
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
    if (!form.muscle_group) return setErr('Elige un grupo muscular');
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveExercise(form);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setForm(null);
    load();
    refresh();
  };
  const [exSearch, setExSearch] = React.useState('');
  const [exGroup, setExGroup] = React.useState('');
  const [exPillar, setExPillar] = React.useState('');
  const loading = exercises === null || muscleGroups === null;
  const groups = loading ? [] : [...new Set(exercises.map(e => e.muscle_group))].sort();
  const groupOpts = loading ? [] : muscleGroups.map(g => g.name);
  const exFiltered = loading ? [] : exercises.filter(e => {
    const matchSearch = !exSearch || e.name.toLowerCase().includes(exSearch.toLowerCase());
    const matchGroup = !exGroup || e.muscle_group === exGroup;
    const matchPillar = !exPillar || pillarOf(e) === exPillar;
    return matchSearch && matchGroup && matchPillar;
  });
  const groupsFiltered = groups.filter(g => exFiltered.some(e => e.muscle_group === g));
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Entrenamiento (cat\xE1logo)"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Entrenamiento",
    sub: "Base de ejercicios por grupo muscular \u2014 se usa al armar programas",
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
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: exSearch,
    onChange: e => setExSearch(e.target.value),
    placeholder: "Buscar ejercicio\u2026",
    style: {
      flex: 1,
      minWidth: 200
    }
  }), /*#__PURE__*/React.createElement(Select, {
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
  }, LOAD_LABEL[e.load] || e.load), e.movement_category ? /*#__PURE__*/React.createElement(Badge, {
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
  refresh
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
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "H\xE1bitos",
    sub: "Cat\xE1logo de h\xE1bitos asignables a cualquier cliente",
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
  }, habits.map(h => /*#__PURE__*/React.createElement(Card, {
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
  if (patients === null) return cbE(CoachLoading, { title: "Progreso", label: "Admin · Progreso global" });
  const cols = narrow ? 'minmax(0,1fr) 72px 92px' : 'minmax(0,1fr) 180px 220px 110px';
  const since = CB.addDays(CB.TODAY, -6);
  return cbE("div", { "data-screen-label": "Admin · Progreso global" }, cbE(PageHead, {
    title: "Progreso", sub: "Comparativo de entrenamiento de todos tus clientes"
  }), !patients.length ? cbE(Card, null, cbE(Empty, {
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
/* ── Objetivo privado y tendencia de peso (solo coach) ──
   Compara el peso real contra el rango del objetivo y revisa el registro de comidas ANTES de
   sugerir calorías. Nunca cambia un plan: el coach decide y aplica desde el check-in.
   `base`: 'estudio' = rango publicado; 'propuesta' = falta que Azael lo valide. */
const CB_OBJETIVOS = [
  { id: 'perder_peso', label: 'Perder peso', min: -1, max: -0.5, base: 'estudio', nota: 'Ritmo más alto. 0.5 a 1% por semana, recomendado en fisicoculturistas (Helms 2014).' },
  { id: 'perder_grasa', label: 'Perder grasa y cuidar músculo', min: -0.7, max: -0.4, base: 'propuesta', nota: 'Cerca de 0.7% cuidó mejor la masa magra que ir más rápido (Garthe 2011). El límite de 0.4% es propuesta.' },
  { id: 'recomposicion', label: 'Recomposición', min: -0.25, max: 0.25, base: 'propuesta', nota: 'La báscula casi no se mueve: guíate también por cintura y fuerza. El rango es propuesta.' },
  { id: 'ganar_musculo', label: 'Ganar músculo', min: 0.25, max: 0.5, base: 'estudio', nota: '0.25 a 0.5% por semana; menos en avanzados (Iraki 2019).' },
  { id: 'mantener', label: 'Mantener peso', min: -0.25, max: 0.25, base: 'propuesta', nota: 'El rango es propuesta.' }
];
// Pendientes de validar por Azael. Se pueden cambiar en cada paciente.
const CB_AJUSTE = { semanas: 2, ajuste_min: 100, ajuste_max: 200, piso: { Masculino: 1500, Femenino: 1200 }, registro: 5 / 7, coincide: 0.1, pesajes: 4 };
function cbTargetFull(t, sex) {
  const o = CB_OBJETIVOS.find(x => x.id === t.objetivo);
  if (!o) return null;
  const n = (v, d) => v == null || v === '' || isNaN(Number(v)) ? d : Number(v);
  return { ...t, o, min: n(t.ritmo_min, o.min), max: n(t.ritmo_max, o.max), semanas: n(t.semanas, CB_AJUSTE.semanas), aMin: n(t.ajuste_min, CB_AJUSTE.ajuste_min), aMax: n(t.ajuste_max, CB_AJUSTE.ajuste_max), piso: n(t.piso_kcal, CB_AJUSTE.piso[sex] || 1500) };
}
// Junta lo pesado en la app y lo escrito en el check-in: { fecha: kg }.
function cbPesosPorFecha(checkins, weights, today) {
  const byDate = {};
  checkins.forEach(c => { if (parseFloat(c.weight) > 0) byDate[c.week_date] = parseFloat(c.weight); });
  weights.forEach(w => { if (parseFloat(w.value) > 0) byDate[w.date] = parseFloat(w.value); });
  Object.keys(byDate).forEach(k => { if (k > today) delete byDate[k]; });
  return byDate;
}
const cbDias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const cbPct = n => (n > 0 ? '+' : '') + (Math.round(n * 100) / 100 || 0) + '%';
/* `d` = datos de getCoachWeek. Regresa { full, pesos, ritmo, comida, meta, estado } donde
   estado = { tone: 'info'|'ok'|'warn', titulo, texto, delta }. delta solo existe si hay sugerencia. */
function cbAnalizaObjetivo(p, target, d, today) {
  const full = target && cbTargetFull(target, p.sex);
  if (!full) return null;
  const mine = k => d[k].filter(r => r.patient_id === p.id);
  const plan = (p.services || 'ambos') !== 'entreno' ? mine('plans')[0] || null : null;
  const desde = [CB.addDays(today, -27), full.ultimo_ajuste, plan && plan.start_date].filter(x => x && x <= today).sort().pop();
  const byDate = cbPesosPorFecha(mine('checkins'), mine('weights'), today);
  const pesos = Object.keys(byDate).filter(x => x >= desde).sort().map(date => ({ date, kg: byDate[date] }));
  const out = { full, desde, pesos, ritmo: null, comida: null, meta: null, estado: null };
  const fin = (tone, titulo, texto, delta) => { out.estado = { tone, titulo, texto, delta: delta || 0 }; return out; };

  // Comidas: de `desde` a ayer (hoy no ha terminado). Un día sin registro no son cero calorías.
  if (plan) {
    const comidas = d.planMeals.filter(m => m.nutrition_plan_id === plan.id), logs = mine('meals');
    let dias = 0, completos = 0, kcalPlan = 0, extras = 0, conKcal = 0;
    for (let f = desde; f < today; f = CB.addDays(f, 1)) {
      dias++;
      const day = logs.filter(l => l.date === f);
      const delPlan = comidas.map(m => day.find(l => l.plan_meal_id ? l.plan_meal_id === m.id : l.meal_name === m.name));
      extras += day.filter(l => !delPlan.includes(l)).reduce((a, l) => a + (l.kcal || 0), 0);
      if (!comidas.length || !delPlan.every(Boolean)) continue;
      completos++;
      if (delPlan.every(l => l.kcal > 0)) { conKcal++; kcalPlan += delPlan.reduce((a, l) => a + l.kcal, 0); }
    }
    out.comida = { dias, completos, extras: Math.round(extras), kcal: conKcal ? Math.round(kcalPlan / conKcal) : null, meta: plan.kcal || null };
  }

  // Ritmo: pendiente de todos los pesajes, no la resta del primero y el último.
  const span = pesos.length ? cbDias(pesos[0].date, pesos[pesos.length - 1].date) : 0;
  const enough = pesos.length >= CB_AJUSTE.pesajes && span >= full.semanas * 7 - 3;
  const ultimo = pesos.length ? pesos[pesos.length - 1].kg : null;
  if (enough) {
    const xs = pesos.map(w => cbDias(pesos[0].date, w.date)), mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = pesos.reduce((a, w) => a + w.kg, 0) / pesos.length;
    const kgSem = xs.reduce((a, x, i) => a + (x - mx) * (pesos[i].kg - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0) * 7;
    out.ritmo = { kg: kgSem, pct: kgSem / my * 100, media: my };
  }
  if (full.meta_kg && full.meta_fecha && full.meta_fecha > today && ultimo) {
    const sem = cbDias(today, full.meta_fecha) / 7, kg = (full.meta_kg - ultimo) / sem, pct = kg / ultimo * 100;
    out.meta = { falta: full.meta_kg - ultimo, sem, kg, pct, kcal: kg * 7700 / 7, exige: full.o.max <= 0 && pct < full.min || full.o.min > 0 && pct > full.max };
  }

  const edad = CB.ageFrom(p.birth_date), imc = p.height_cm && ultimo ? ultimo / (p.height_cm / 100) ** 2 : null;
  if (full.sin_sugerencias) return fin('info', 'Sugerencias apagadas', 'Tú las apagaste para este paciente. La tendencia se sigue mostrando.');
  if (edad != null && edad < 18) return fin('info', 'Menor de edad: revisar a mano', 'No se sugieren calorías a menores de 18.');
  if (imc && imc < 18.5 && full.min < 0) return fin('warn', 'Bajo peso: revisar a mano', 'Su IMC es ' + imc.toFixed(1) + '. No se sugiere bajar calorías.');
  if (!enough) return fin('info', 'Faltan pesajes para ver la tendencia', 'Lleva ' + pesos.length + (pesos.length === 1 ? ' pesaje' : ' pesajes') + ' desde el ' + CB.fmtDate(desde) + '. Hacen falta ' + CB_AJUSTE.pesajes + ' en unas ' + full.semanas + ' semanas.');

  const r = out.ritmo.pct;
  if (r >= full.min && r <= full.max) return fin('ok', 'Va en su rango', 'No hace falta mover calorías.');
  const bajo = r < full.min; // pesa menos de lo buscado: baja de más o no sube
  const que = full.max <= 0 ? (bajo ? 'Baja más rápido de lo buscado' : r > 0 ? 'Está subiendo y buscas que baje' : 'Baja más lento de lo buscado') : full.min > 0 ? (bajo ? (r < 0 ? 'Está bajando y buscas que suba' : 'Sube más lento de lo buscado') : 'Sube más rápido de lo buscado') : bajo ? 'Está bajando' : 'Está subiendo';
  if (!plan || !out.comida.meta) return fin('warn', que, 'No tiene un plan de nutrición activo con calorías, así que solo se muestra la tendencia.');
  const c = out.comida;
  if (!c.dias || c.completos / c.dias < CB_AJUSTE.registro) return fin('warn', que + ', pero falta registro', 'Tiene ' + c.completos + ' de ' + c.dias + ' días con todas sus comidas. Pregúntale primero si está siguiendo el plan; todavía no conviene mover calorías.');
  if (c.kcal && Math.abs(c.kcal - c.meta) / c.meta > CB_AJUSTE.coincide) return fin('warn', que + ', y lo registrado no coincide con la meta', 'Sus días completos suman unas ' + c.kcal + ' kcal y la meta es ' + c.meta + '. Revisa las porciones de los menús antes de mover la meta.');
  const objetivoPct = bajo ? full.min : full.max;
  const bruto = Math.abs(objetivoPct - r) / 100 * out.ritmo.media * 7700 / 7;
  const delta = (bajo ? 1 : -1) * Math.round(Math.min(full.aMax, Math.max(full.aMin, bruto)) / 10) * 10;
  if (delta < 0 && c.meta + delta < full.piso) return fin('warn', que, 'Bajar calorías lo dejaría por debajo de tu mínimo de ' + full.piso + ' kcal. Considera pasos, entrenamiento o más tiempo.');
  return fin('warn', que, 'Registra bien y coincide con la meta. Antes de decidir, pregunta por porciones, extras y pasos.', delta);
}
const cbKcalTxt = n => (n > 0 ? '+' : '') + n + ' kcal';
function CoachTarget({ client, coachId, checkins, onUse }) {
  const [t, setT] = React.useState(undefined); // undefined = cargando, null = sin objetivo
  const [data, setData] = React.useState(null);
  const [err, setErr] = React.useState(null);
  const [f, setF] = React.useState(null); // formulario abierto
  const [busy, setBusy] = React.useState(false);
  const load = async () => {
    setErr(null);
    const [a, b] = await Promise.all([window.CBS.getCoachTargets([client.id]), window.CBS.getCoachWeek([client.id], CB.addDays(CB.TODAY, -27))]);
    if (a.missing) return setErr('missing');
    if (a.error || b.error) return setErr(a.error || b.error);
    setData(b.data); setT(a.rows[0] || null);
  };
  React.useEffect(() => {
    load();
    window.addEventListener('cb-kcal-aplicadas', load);
    return () => window.removeEventListener('cb-kcal-aplicadas', load);
  }, [client.id]);
  const head = cbE("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 10 } }, cbE("div", null, cbE("div", { style: { fontWeight: 700, fontSize: 15 } }, "Objetivo y tendencia de peso"), cbE("div", { style: { fontSize: 12, color: cbColors.zinc500, marginTop: 2 } }, "Solo lo ves tú. No llega al celular del paciente.")), t && !f ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => setF({ ...t }) }, "Editar") : null);
  const wrap = (...kids) => cbE("div", { 'data-objetivo': client.id }, cbE(Card, { pad: 16 }, head, ...kids));
  const small = { fontSize: 12.5, color: cbColors.zinc500, lineHeight: 1.45 };
  if (err === 'missing') return wrap(cbE("div", { role: 'alert', style: small }, "Falta crear la tabla del objetivo en Supabase. Lo demás funciona igual."));
  if (err) return wrap(cbE("div", { role: 'alert', style: { ...small, marginBottom: 10 } }, "No se pudo leer el objetivo o los registros. No significa que falten. " + err), cbE(Btn, { size: 'sm', onClick: load }, "Reintentar"));
  if (t === undefined) return wrap(cbE("div", { style: small }, "Cargando…"));

  if (!t || f) {
    const v = f || {}, o = CB_OBJETIVOS.find(x => x.id === v.objetivo);
    const set = (k, x) => setF({ ...v, [k]: x });
    const num = (k, label, ph, step) => cbE(Field, { label }, cbE(NumInput, { value: v[k] ?? '', placeholder: String(ph), step: step || 1, onChange: e => set(k, e.target.value) }));
    const save = async () => {
      const full = cbTargetFull(v, client.sex);
      if (full.min >= full.max) return alert('En el rango por semana, el primer número debe ser menor que el segundo. Por ejemplo: -1 y -0.5.');
      if (full.aMin <= 0 || full.aMin > full.aMax) return alert('Revisa el tamaño del ajuste: el menor debe ser mayor que cero y no pasar del mayor.');
      if (full.semanas < 1 || full.semanas > 8) return alert('Las semanas de espera van de 1 a 8.');
      if (!!v.meta_kg !== !!v.meta_fecha) return alert('Para la meta, escribe el peso y la fecha, o deja los dos vacíos.');
      setBusy(true);
      const res = await window.CBS.saveCoachTarget(client.id, v);
      setBusy(false);
      if (res.error) return alert('No se guardó: ' + res.error);
      setF(null); load();
    };
    const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, marginTop: 12 };
    return wrap(
      cbE(Field, { label: "¿Qué busca este paciente?" }, cbE(Select, { value: v.objetivo || '', onChange: e => setF({ ...v, objetivo: e.target.value, ritmo_min: null, ritmo_max: null }), options: (v.objetivo ? [] : [['', 'Elegir…']]).concat(CB_OBJETIVOS.map(x => [x.id, x.label])) })),
      o ? cbE(React.Fragment, null,
        cbE("div", { style: { ...small, marginTop: 6 } }, o.nota, " ", cbE("b", null, o.base === 'estudio' ? 'Rango de estudios.' : 'Pendiente de validar.')),
        cbE("div", { style: grid }, num('meta_kg', "Peso meta (kg, opcional)", 'Ej. 60', 0.1), cbE(Field, { label: "Fecha meta (opcional)" }, cbE(TextInput, { type: 'date', value: v.meta_fecha || '', onChange: e => set('meta_fecha', e.target.value) }))),
        cbE("details", { style: { marginTop: 12 } }, cbE("summary", { style: { fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: '6px 0' } }, "Ajustar números para este paciente"),
          cbE("div", { style: small }, "Cambio de peso por semana, en % de su peso. Negativo es bajar. Vacío usa el número en gris."),
          cbE("div", { style: grid }, num('ritmo_min', "Desde (%)", o.min, 0.05), num('ritmo_max', "Hasta (%)", o.max, 0.05)),
          cbE("div", { style: { ...small, marginTop: 12 } }, "Estos cuatro están pendientes de que los valides:"),
          cbE("div", { style: grid }, num('semanas', "Semanas de espera", CB_AJUSTE.semanas), num('ajuste_min', "Ajuste menor (kcal)", CB_AJUSTE.ajuste_min, 10), num('ajuste_max', "Ajuste mayor (kcal)", CB_AJUSTE.ajuste_max, 10), num('piso_kcal', "Mínimo (kcal)", CB_AJUSTE.piso[client.sex] || 1500, 50))),
        cbE("label", { style: { display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.45, marginTop: 12 } }, cbE("input", { type: 'checkbox', checked: !!v.sin_sugerencias, onChange: e => set('sin_sugerencias', e.target.checked), style: { marginTop: 3 } }), cbE("span", null, "No sugerir calorías a este paciente (embarazo, lactancia, trastorno alimentario, enfermedad renal, insulina u otra razón)")),
        cbE("div", { style: { display: 'flex', gap: 8, marginTop: 14 } }, cbE(Btn, { size: 'sm', disabled: busy, onClick: save }, busy ? 'Guardando…' : 'Guardar'), t ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => setF(null) }, "Cancelar") : null)) : null);
  }

  const a = cbAnalizaObjetivo(client, t, data, CB.TODAY);
  if (!a) return wrap(cbE("div", { style: small }, "El objetivo guardado no se reconoce. Toca Editar y elige uno."));
  const row = (label, value, sub) => cbE("div", { key: label, style: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderTop: '1px solid ' + cbColors.zinc100, fontSize: 13.5 } }, cbE("span", { style: { color: cbColors.zinc500 } }, label), cbE("span", { style: { textAlign: 'right' } }, cbE("b", null, value), sub ? cbE("div", { style: { fontSize: 12, color: cbColors.zinc500 } }, sub) : null));
  const st = a.estado, c = a.comida, m = a.meta;
  const tone = { ok: [cbColors.emerald50, cbColors.emerald700], warn: [cbColors.amber100, cbColors.amber700], info: [cbColors.zinc50, cbColors.zinc600] }[st.tone];
  const notas = [];
  if (st.tone === 'warn' && client.sex === 'Femenino') notas.push('El ciclo menstrual puede mover cerca de 0.5 kg de agua. Compara con la misma fase si puedes.');
  if (st.tone === 'warn' && a.ritmo && a.ritmo.pct < a.full.min && a.full.max <= 0) notas.push('Al empezar un plan, parte de la bajada es agua.');
  const ck = (checkins || [])[0];
  if (st.delta < 0 && ck && ck.week_date >= CB.addDays(CB.TODAY, -10) && (ck.scores.hambre >= 4 || ck.scores.fatiga >= 4)) notas.push('En su último check-in reportó ' + [ck.scores.hambre >= 4 ? 'hambre' : '', ck.scores.fatiga >= 4 ? 'fatiga' : ''].filter(Boolean).join(' y ') + ' alta. Piénsalo antes de bajar.');
  return wrap(
    row('Objetivo', a.full.o.label, 'Busca de ' + cbPct(a.full.min) + ' a ' + cbPct(a.full.max) + ' por semana'),
    row('Tendencia real', a.ritmo ? cbPct(a.ritmo.pct) + ' por semana' : 'Sin datos suficientes', a.ritmo ? (a.ritmo.kg > 0 ? '+' : '') + a.ritmo.kg.toFixed(2) + ' kg por semana, ' + a.pesos.length + ' pesajes desde el ' + CB.fmtDate(a.pesos[0].date) : null),
    c ? row('Días con todas sus comidas', c.completos + ' de ' + c.dias, c.extras ? 'Más ' + c.extras + ' kcal de extras registrados' : null) : null,
    c && c.meta ? row('Calorías', c.meta + ' indicadas', c.kcal ? c.kcal + ' en días completos, según los menús marcados' : null) : null,
    m ? row('Meta', Number(a.full.meta_kg) + ' kg el ' + CB.fmtDate(a.full.meta_fecha), 'Pide ' + cbPct(m.pct) + ' por semana, unas ' + Math.abs(Math.round(m.kcal / 10) * 10) + ' kcal ' + (m.kcal < 0 ? 'menos' : 'más') + ' al día de las que gasta (aproximado)' + (m.exige ? '. Es más rápido que su rango.' : '')) : null,
    cbE("div", { role: 'status', style: { background: tone[0], color: tone[1], borderRadius: 12, padding: '10px 12px', marginTop: 10, fontSize: 13.5, lineHeight: 1.45 } }, cbE("b", null, st.titulo), cbE("div", null, st.texto), st.delta ? cbE("div", { style: { marginTop: 6 } }, "Posible ajuste: ", cbE("b", null, cbKcalTxt(st.delta)), " al día (" + c.meta + " → " + (c.meta + st.delta) + "). Es un cálculo aproximado; tú decides.") : null),
    notas.map((n, i) => cbE("div", { key: i, style: { ...small, marginTop: 8 } }, n)),
    st.delta ? (ck ? cbE("div", { style: { marginTop: 12 } }, cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => onUse(ck.id, cbKcalTxt(st.delta)) }, "Pasar al check-in"), cbE("div", { style: { ...small, marginTop: 6 } }, "Solo llena el campo de ajuste. El plan cambia cuando tú lo aplicas.")) : cbE("div", { style: { ...small, marginTop: 8 } }, "Cuando envíe un check-in podrás pasarlo ahí para aplicarlo.")) : null);
}
/* ── Semana de cada paciente ──
   Junta lo que el paciente ya registra (check-in, wellness, entreno, comidas, peso, hábitos) y
   pone arriba a quien tiene más señales. Solo ordena y muestra: no cambia ningún plan.
   No inventa límites nuevos: usa los que la app ya tenía (avisos del check-in, zonas del
   cuestionario de preparación, 60% de adherencia y las alertas de carga). */
function cbWeekOf(p, d, today, target) {
  const from = CB.addDays(today, -6), prevFrom = CB.addDays(today, -13);
  const mine = k => d[k].filter(r => r.patient_id === p.id);
  const inWeek = r => r.date >= from && r.date <= today;
  const inPrev = r => r.date >= prevFrom && r.date < from;
  const svc = p.services || 'ambos';
  const trains = svc !== 'nutricion', eats = svc !== 'entreno';
  const isNew = !!p.start_date && p.start_date > from; // menos de una semana: aún no se le exige nada
  const reasons = [];
  const add = (level, text) => reasons.push({ level, text });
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
    if (running && !done) add(1, 'No registró entrenamientos en 7 días');
    else if (running && done / planned < 0.6) add(1, 'Entrenó ' + done + ' de ' + planned + ' días');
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
      const n = planMeals.filter(m => day.some(l => l.plan_meal_id ? l.plan_meal_id === m.id : l.meal_name === m.name)).length;
      ok += n;
      total += i ? planMeals.length : n;
    }
    if (total) {
      food = { ok, total, pct: Math.round(ok / total * 100) };
      if (!isNew && food.pct < 60) add(1, ok ? 'Registró ' + food.pct + '% de sus comidas' : 'No registró comidas en 7 días');
    }
  }

  // Peso: junta lo pesado en la app y lo escrito en el check-in.
  const byDate = cbPesosPorFecha(mine('checkins'), mine('weights'), today);
  const wd = Object.keys(byDate).sort();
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
  const objetivo = cbAnalizaObjetivo(p, target, d, today);
  if (objetivo && objetivo.estado.tone === 'warn') add(1, 'Peso: ' + objetivo.estado.titulo.charAt(0).toLowerCase() + objetivo.estado.titulo.slice(1));
  return { objetivo, patient: p, isNew, reasons, checkin, recent, training, wellness, food, weight, habits, eats, trains };
}
function CoachWeek({ patients, alerts, alertsFailed, go }) {
  const [state, setState] = React.useState(null);
  const [filter, setFilter] = React.useState('todos');
  const active = patients.filter(p => p.status === 'active');
  const key = active.map(p => p.id).join(',');
  const [targets, setTargets] = React.useState({ rows: [] });
  const fetchAll = () => Promise.all([window.CBS.getCoachWeek(active.map(p => p.id), CB.addDays(CB.TODAY, -27)), window.CBS.getCoachTargets(active.map(p => p.id))]);
  const show = ([w, t]) => { setTargets(t); setState(w); };
  const load = () => {
    setState(null);
    fetchAll().then(show);
  };
  React.useEffect(() => {
    let cancelled = false;
    if (!active.length) return;
    setState(null);
    fetchAll().then(r => { if (!cancelled) show(r); });
    return () => { cancelled = true; };
  }, [key]);
  if (!active.length) return cbE(Card, null, cbE(Empty, { icon: 'clientes', title: 'Sin clientes activos', sub: 'Aquí verás la semana de cada cliente activo.' }));
  if (!state) return cbE(Card, null, cbE("div", { style: { padding: 28, textAlign: 'center', color: cbColors.zinc500 } }, "Juntando la semana de tus clientes…"));
  if (state.error) return cbE(Card, null, cbE("div", { role: 'alert', style: { fontSize: 14, marginBottom: 12 } }, "No se pudo leer la semana. No significa que tus clientes no hayan registrado nada."), cbE("div", { style: { fontSize: 12, color: cbColors.zinc500, marginBottom: 12, overflowWrap: 'anywhere' } }, state.error), cbE(Btn, { size: 'sm', onClick: load }, "Reintentar"));
  const rows = active.map(p => {
    const w = cbWeekOf(p, state.data, CB.TODAY, targets.rows.find(t => t.patient_id === p.id));
    const a = alerts.find(x => x.patientId === p.id);
    const reasons = (a ? a.alerts.map(x => ({ level: x.severity === 'high' ? 2 : 1, text: x.text })) : []).concat(w.reasons).sort((x, y) => y.level - x.level);
    return { ...w, reasons, level: reasons.length ? reasons[0].level : 0 };
  }).sort((a, b) => b.level - a.level || b.reasons.length - a.reasons.length || a.patient.name.localeCompare(b.patient.name, 'es'));
  const LV = [
    { label: 'En orden', tone: 'success', color: cbColors.emerald700, border: cbColors.zinc200 },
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
    if (r.objetivo) m.push(metric('Objetivo (solo tú)', r.objetivo.full.o.label, r.objetivo.ritmo ? cbPct(r.objetivo.ritmo.pct) + ' por semana' : 'faltan pesajes'));
    if (r.habits) m.push(metric('Hábitos', r.habits.pct + '%', r.habits.ok + ' de ' + r.habits.total));
    const quotes = [];
    if (r.recent && (r.checkin.patient_difficult || '').trim()) quotes.push(quote('d', 'Lo más difícil', r.checkin.patient_difficult));
    if (r.recent && (r.checkin.patient_comment || '').trim()) quotes.push(quote('c', 'Check-in', r.checkin.patient_comment));
    if (t) t.notes.forEach((n, i) => quotes.push(quote('n' + i, n.day + ', ' + CB.fmtDate(n.date), n.text)));
    return cbE("div", { key: p.id, 'data-semana': p.id }, cbE(Card, { pad: 16, style: { border: '1px solid ' + lv.border } },
      cbE("div", { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 } }, cbE(Avatar, { text: cbInitials(p.name), size: 36, tone: p.sex === 'Masculino' ? 'violet' : 'emerald' }), cbE("div", { style: { flex: 1, minWidth: 0 } }, cbE("div", { style: { fontWeight: 700, fontSize: 15 } }, p.name), cbE("div", { style: { fontSize: 12, color: cbColors.zinc500 } }, r.isNew ? 'Empezó hace menos de una semana' : p.goal || '')), cbE(Badge, { tone: lv.tone }, lv.label)),
      r.reasons.length ? cbE("ul", { style: { margin: '0 0 12px', paddingLeft: 18, fontSize: 13.5, lineHeight: 1.5 } }, r.reasons.map((x, i) => cbE("li", { key: i, style: { color: LV[x.level].color } }, x.text))) : null,
      cbE("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 12 } }, m),
      quotes.length ? cbE("div", { style: { marginTop: 10 } }, quotes) : null,
      cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 } }, cbE(Btn, { size: 'sm', onClick: () => go('clientes', p.id, 'seguimiento') }, r.recent && r.checkin.status === 'submitted' ? 'Responder check-in' : 'Seguimiento'), r.trains ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => go('clientes', p.id, 'entreno') }, 'Entreno') : null, r.eats ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => go('clientes', p.id, 'nutricion') }, 'Nutrición') : null)));
  };
  const need = rows.filter(r => r.level);
  const shown = filter === 'atencion' ? need : rows;
  return cbE("div", null, cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 } },
    cbE("div", { style: { fontSize: 13, color: cbColors.zinc500 } }, "Últimos 7 días. Primero quien tiene más señales; tú decides qué ajustar."),
    cbE("div", { style: { display: 'flex', gap: 6 } }, [['todos', 'Todos (' + rows.length + ')'], ['atencion', 'Con señales (' + need.length + ')']].map(([id, l]) => cbE(Btn, { key: id, size: 'sm', variant: filter === id ? 'secondary' : 'outline', onClick: () => setFilter(id) }, l)))),
    targets.error && !targets.missing ? cbE("div", { role: 'alert', style: { fontSize: 13, color: cbColors.amber700, marginBottom: 12 } }, "No se pudieron leer los objetivos de peso. El resto sí está completo.") : null,
    alertsFailed ? cbE("div", { role: 'alert', style: { fontSize: 13, color: cbColors.amber700, marginBottom: 12 } }, "No se pudieron revisar las alertas de carga. El resto sí está completo.") : null,
    cbE("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))', gap: 14, alignItems: 'start' } }, shown.map(card)));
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
      color: ms.done ? cbColors.emerald600 : cbColors.zinc400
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
        color: a.pct >= 80 ? cbColors.emerald600 : a.pct >= 50 ? cbColors.amber700 : cbColors.red700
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
  }, cbE(Badge, { tone: a.severity === 'high' ? 'error' : 'warning' }, a.severity === 'high' ? 'Riesgo alto' : 'Vigilar'), cbE("div", { style: { marginTop: 6 } }, a.text))))));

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

  const adherenceSection = React.createElement("div", null, cbE("div", {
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
      color: broadcastResult.startsWith('Error') ? cbColors.red700 : cbColors.emerald600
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
  }, [['clientes', stats.active, 'Pacientes activos'], ['expediente', stats.total, 'Pacientes totales'], ['entreno', stats.sessions, 'Sesiones registradas'], ['calendario', stats.programs, 'Programas creados'], ['nutricion', stats.plans, 'Planes nutricionales']].map(([icon, val, label]) => /*#__PURE__*/React.createElement("div", {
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
  unfreeze: cbColors.emerald600,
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