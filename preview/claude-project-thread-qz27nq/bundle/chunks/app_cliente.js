/* CORBELLA BALANCE — App del Cliente (móvil) */

// ────────────────────────────────────────────────────────────────────────
// 📷 Registrar comida con foto (IA) — APAGADO por default.
// Para activarlo: 1) corre food_photo_ai_setup.sql en Supabase,
// 2) despliega la Edge Function analyze-food-photo con tu ANTHROPIC_API_KEY,
// 3) cambia esta constante a true.
// ────────────────────────────────────────────────────────────────────────
const FOOD_PHOTO_AI_ENABLED = true;

function ytThumb(url) {
  if (!url) return null;
  const yt = url.match(/(?:v=|shorts\/|be\/)([a-zA-Z0-9_-]{11})/);
  if (yt) return `https://img.youtube.com/vi/${yt[1]}/mqdefault.jpg`;
  // Videos de Drive (carpeta VIDEOS PREP, alto rendimiento): requieren
  // "cualquiera con el enlace puede ver" para que esta miniatura cargue.
  const drive = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w320`;
  return null;
}

function FoodPhotoLogger({
  client,
  onLogged
}) {
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState('capture'); // 'capture' | 'analyzing' | 'confirm' | 'error'
  const [preview, setPreview] = React.useState(null);
  const [result, setResult] = React.useState(null);
  const [errMsg, setErrMsg] = React.useState('');
  const [mealName, setMealName] = React.useState('Comida registrada con foto');
  const [hint, setHint] = React.useState('');
  const fileRef = React.useRef(null);

  const reset = () => {
    setOpen(false);
    setStep('capture');
    setPreview(null);
    setResult(null);
    setErrMsg('');
  };

  const handleFile = async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setStep('analyzing');
    const up = await window.CBS.uploadFoodPhoto(client.id, file);
    if (up.error) {
      setErrMsg('No se pudo subir la foto: ' + up.error);
      setStep('error');
      return;
    }
    const res = await window.CBS.analyzeFoodPhoto(up.url, hint);
    if (res.error) {
      setErrMsg(res.error);
      setStep('error');
      return;
    }
    setResult(res);
    if (res.items && res.items.length) {
      setMealName(res.items.map(it => it.name).join(', '));
    }
    setStep('confirm');
  };

  const confirm = async () => {
    if (!result || !result.totals) return;
    const today = window.CB.TODAY;
    // Le agregamos la hora exacta al nombre para que nunca choque con otra
    // comida del mismo día que se haya guardado con un nombre igual o muy
    // parecido (tu base de datos exige nombres únicos por paciente y día).
    const timeSuffix = new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const uniqueName = `${mealName} \xB7 ${timeSuffix}`;
    const res = await window.CBS.logMealFromPhoto(client.id, client.coach_id, today, uniqueName, result.totals);
    if (res.error) {
      alert('No se pudo guardar: ' + res.error);
      return;
    }
    reset();
    if (onLogged) onLogged();
  };

  if (!FOOD_PHOTO_AI_ENABLED || !client.food_photo_ai_enabled || client.services === 'entreno') return null;

  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
    onClick: () => setOpen(true),
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      width: '100%',
      minHeight: 52,
      borderRadius: 9999,
      border: 'none',
      background: cbColors.emerald50,
      color: cbColors.emerald700,
      fontWeight: 700,
      fontSize: 15,
      fontFamily: 'inherit',
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'camara' }), "Registrar comida con foto"), open ? /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center',
      zIndex: 1000
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: 'cb-card',
    style: {
      background: cbColors.cardBg,
      borderRadius: '20px 20px 0 0',
      padding: 20,
      width: '100%',
      maxWidth: 480,
      maxHeight: '88vh',
      overflowY: 'auto'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 17
    }
  }, "Registrar con foto"), /*#__PURE__*/React.createElement("span", {
    onClick: reset,
    style: {
      cursor: 'pointer',
      color: cbColors.zinc400,
      fontSize: 20
    }
  }, "\u2715")), step === 'capture' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      color: cbColors.zinc500,
      marginBottom: 16
    }
  }, "Toma o sube una foto de tu comida. La IA va a estimar qu\xE9 es y sus calor\xEDas/macros \u2014 podr\xE1s revisarlo antes de guardar."), /*#__PURE__*/React.createElement("input", {
    value: hint,
    onChange: e => setHint(e.target.value),
    placeholder: "\xBFAlgo que la IA deba saber? (ej. \"la salsa es c\xE1tsup, no yogurt\") \u2014 opcional",
    style: {
      width: '100%',
      padding: '10px 12px',
      borderRadius: 10,
      border: '1px solid ' + cbColors.zinc200,
      fontSize: 13,
      marginBottom: 14,
      boxSizing: 'border-box'
    }
  }), /*#__PURE__*/React.createElement("input", {
    ref: fileRef,
    type: "file",
    accept: "image/*",
    onChange: handleFile,
    style: {
      display: 'none'
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => fileRef.current && fileRef.current.click(),
    style: {
      width: '100%',
      padding: '14px',
      borderRadius: 12,
      border: 'none',
      background: cbColors.marca,
      color: '#fff',
      fontWeight: 700,
      fontSize: 14.5,
      cursor: 'pointer'
    }
  }, "Tomar o subir foto")) : null, step === 'analyzing' ? /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '20px 0'
    }
  }, preview ? /*#__PURE__*/React.createElement("img", {
    src: preview,
    style: {
      width: '100%',
      maxHeight: 220,
      objectFit: 'cover',
      borderRadius: 12,
      marginBottom: 14
    }
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      color: cbColors.zinc500,
      fontSize: 13.5
    }
  }, "Analizando tu comida\u2026")) : null, step === 'error' ? /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '12px 14px',
      borderRadius: 12,
      marginBottom: 14
    }
  }, errMsg), /*#__PURE__*/React.createElement("button", {
    onClick: () => setStep('capture'),
    style: {
      width: '100%',
      padding: '12px',
      borderRadius: 12,
      border: '1px solid ' + cbColors.zinc200,
      background: cbColors.cardBg,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "Intentar de nuevo")) : null, step === 'confirm' && result ? /*#__PURE__*/React.createElement(React.Fragment, null, preview ? /*#__PURE__*/React.createElement("img", {
    src: preview,
    style: {
      width: '100%',
      maxHeight: 180,
      objectFit: 'cover',
      borderRadius: 12,
      marginBottom: 12
    }
  }) : null, result.confidence === 'baja' ? /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.amber100,
      color: cbColors.amber700,
      fontSize: 12,
      padding: '8px 12px',
      borderRadius: 10,
      marginBottom: 10
    }
  }, "Confianza baja en esta estimaci\xF3n\xA0\u2014\xA0rev\xEDsala con cuidado.", result.notes ? ' ' + result.notes : '') : null, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 12,
      border: '1px solid ' + cbColors.zinc100,
      borderRadius: 12,
      overflow: 'hidden'
    }
  }, (result.items || []).map((it, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      padding: '10px 12px',
      borderBottom: i < result.items.length - 1 ? '1px solid ' + cbColors.zinc100 : 'none',
      background: i % 2 ? '#FAFAFA' : cbColors.cardBg
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      marginBottom: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 700,
      fontSize: 13.5
    }
  }, it.name, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 400,
      color: cbColors.zinc400,
      fontSize: 12
    }
  }, "(", it.grams, "g)")), /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 800,
      fontSize: 13.5,
      color: MACRO_COLORS.kcal
    }
  }, it.kcal, " kcal")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12,
      fontSize: 11.5
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.protein,
      fontWeight: 700
    }
  }, "P ", it.protein, "g"), /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.carbs,
      fontWeight: 700
    }
  }, "C ", it.carbs, "g"), /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.fat,
      fontWeight: 700
    }
  }, "G ", it.fat, "g"))))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontWeight: 800,
      fontSize: 15,
      padding: '10px 4px',
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", null, "Total"), /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.kcal
    }
  }, Math.round(result.totals.kcal), " kcal")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginBottom: 14
    }
  }, [['Prote\xEDna', result.totals.protein, MACRO_COLORS.protein], ['Carbs', result.totals.carbs, MACRO_COLORS.carbs], ['Grasa', result.totals.fat, MACRO_COLORS.fat]].map(([label, val, color]) => /*#__PURE__*/React.createElement("div", {
    key: label,
    style: {
      flex: 1,
      textAlign: 'center',
      background: color + '14',
      borderRadius: 10,
      padding: '8px 4px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 15,
      color
    }
  }, Math.round(val), "g"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, label)))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
      marginBottom: 6
    }
  }, "Equivalentes (aprox.)"), [['Carbohidrato', Math.round(result.totals.carbs / 15 * 2) / 2, MACRO_COLORS.carbs], ['Prote\xEDna', Math.round(result.totals.protein / 7 * 2) / 2, MACRO_COLORS.protein], ['Grasa', Math.round(result.totals.fat / 5 * 2) / 2, MACRO_COLORS.fat]].filter(([, v]) => v > 0).map(([label, portions, color]) => /*#__PURE__*/React.createElement("div", {
    key: label,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      padding: '6px 10px',
      background: color + '0D',
      borderRadius: 8,
      marginBottom: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12.5,
      fontWeight: 700,
      color
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc600
    }
  }, portions, " porci\xF3n", portions === 1 ? '' : 'es'))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400,
      marginTop: 4
    }
  }, "Estimado a partir de los macros \u2014 puede variar de tus equivalentes exactos.")), /*#__PURE__*/React.createElement("input", {
    value: mealName,
    onChange: e => setMealName(e.target.value),
    placeholder: "Nombre de la comida",
    style: {
      width: '100%',
      padding: '10px 12px',
      borderRadius: 10,
      border: '1px solid ' + cbColors.zinc200,
      fontSize: 13.5,
      marginBottom: 14,
      boxSizing: 'border-box'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setStep('capture'),
    style: {
      flex: 1,
      padding: '12px',
      borderRadius: 12,
      border: '1px solid ' + cbColors.zinc200,
      background: cbColors.cardBg,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "Reintentar"), /*#__PURE__*/React.createElement("button", {
    onClick: confirm,
    style: {
      flex: 2,
      padding: '12px',
      borderRadius: 12,
      border: 'none',
      background: cbColors.marca,
      color: '#fff',
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "Guardar comida"))) : null)) : null);
}

function useDB() {
  const [, setTick] = React.useState(0);
  return () => setTick(t => t + 1);
}

/* ── Shell ── */
function parseClientHash() {
  const h = (window.location.hash || '').replace(/^#\/?/, '');
  const valid = ['hoy', 'nutricion', 'entreno', 'habitos', 'progreso'];
  return valid.includes(h) ? h : 'hoy';
}
// Pantalla de bloqueo cuando la membresía quedó congelada por falta de pago
// (no hay cobro dentro de la app -- el coach registra el pago y el acceso
// se reactiva solo, sin que el paciente tenga que hacer nada aquí).
function MembershipFrozenScreen({
  onLogout,
  dueDate
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 430,
      margin: '0 auto',
      minHeight: '100vh',
      background: cbColors.zinc50,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      textAlign: 'center',
      boxShadow: '0 0 40px rgba(0,0,0,0.1)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 40,
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'pago', size: 44, color: cbColors.emerald700, style: { margin: '0 auto' } })), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: '0 0 8px 0',
      fontSize: 17
    }
  }, "Tu membres\xEDa est\xE1 congelada"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 13.5,
      color: cbColors.zinc500,
      maxWidth: 320
    }
  }, dueDate ? "Desde el " + CB.fmtDate(dueDate) + " tu membres\xEDa qued\xF3 en pausa por falta de pago. Ponte al d\xEDa con tu coach para reactivar tu acceso a tu plan de nutrici\xF3n y entrenamiento." : "Tu membres\xEDa qued\xF3 en pausa por falta de pago. Ponte al d\xEDa con tu coach para reactivar tu acceso a tu plan de nutrici\xF3n y entrenamiento."), /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    style: {
      marginTop: 22,
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      fontSize: 12.5,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "Cerrar sesi\xF3n"));
}
// Hoja con lo que antes eran botones sueltos arriba: modo oscuro, estilo, notificaciones y salir.
function PatientMenu({ userId, theme, cbStyle, toggleTheme, cycleStyle, onLogout, onClose }) {
  const e = React.createElement;
  React.useEffect(() => {
    const onKey = ev => ev.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const row = (icon, label, value, onClick) => e("button", { onClick, style: cbMenuRowStyle() }, e(CbIcon, { name: icon, color: cbColors.emerald700 }), e("span", { style: { flex: 1 } }, label), value ? e("span", { style: { fontSize: 14, fontWeight: 500, color: cbColors.zinc600 } }, value) : null);
  return e("div", {
    onClick: onClose,
    style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 100, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }
  }, e("div", {
    role: 'dialog',
    'aria-label': 'Mi menú',
    onClick: ev => ev.stopPropagation(),
    style: { background: cbColors.modalBg, color: cbColors.zinc900, borderRadius: '22px 22px 0 0', width: '100%', maxWidth: 430, maxHeight: '85vh', overflowY: 'auto', padding: '10px 20px calc(16px + env(safe-area-inset-bottom)) 20px' }
  }, row(theme === 'dark' ? 'sol' : 'luna', theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro', null, toggleTheme), row('estilo', 'Estilo visual', cbStyle === 'pulso' ? 'Pulso' : cbStyle === 'constelacion' ? 'Constelación' : 'Clásico', cycleStyle), e(PushBell, { userId, row: true }), row('salir', 'Cerrar sesión', null, onLogout), e("button", {
    onClick: onClose,
    style: { width: '100%', minHeight: 48, marginTop: 10, border: 'none', borderRadius: 9999, background: cbColors.zinc100, color: cbColors.zinc900, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }
  }, "Cerrar menú")));
}
function ClientApp({
  user,
  onLogout
}) {
  const refresh = useDB();
  const [client, setClient] = React.useState(undefined);
  const [billing, setBilling] = React.useState(null);
  const [program, setProgram] = React.useState(null);
  const [tab, setTabState] = React.useState(parseClientHash);
  const [comida, setComida] = React.useState(null); // a qué comida de Nutrición va, si la tocó en Hoy
  const setTab = (t, comidaId) => {
    setComida(comidaId || null);
    setTabState(t);
    const h = '#/' + t;
    if (window.location.hash !== h) window.history.replaceState(null, '', h);
  };
  const [showMsgs, setShowMsgs] = React.useState(false);
  const [showMenu, setShowMenu] = React.useState(false);
  const [unread, setUnread] = React.useState(0);
  // "Armar" (cuentas autogestionadas) usa DTNutricion/DTEntreno, que viven en el panel de
  // coach. El arranque se salta ese archivo en celulares de pacientes, así que hay que
  // pedirlo aquí antes de dibujar la pestaña -- sin esto la app se quedaba en blanco.
  const armarLoaded = () => typeof DTNutricion !== 'undefined' && typeof DTEntreno !== 'undefined';
  const [armarState, setArmarState] = React.useState(() => armarLoaded() ? 'ok' : 'pending'); // 'pending' | 'ok' | 'error'
  React.useEffect(() => {
    if (tab !== 'armar' || armarState !== 'pending') return;
    window.__cbLoadAdminChunks().then(() => setArmarState(armarLoaded() ? 'ok' : 'error'));
  }, [tab, armarState]);
  const [theme, setTheme] = React.useState(() => {
    let t = 'light';
    try {
      t = localStorage.getItem('cb_theme') || 'light';
    } catch (e) {}
    applyCbTheme(t);
    return t;
  });
  // Identidad visual opcional (Pulso / Constelación) — independiente del tema
  // claro/oscuro. Solo tiene efecto real en modo oscuro (ver applyCbStyle);
  // en claro, cbColors se queda en CB_LIGHT_COLORS sin importar cuál esté
  // guardada, así que no hace falta bloquear el botón, solo se ve "sin efecto".
  const [cbStyle, setCbStyle] = React.useState(() => {
    let s = '';
    try {
      s = localStorage.getItem('cb_style') || '';
    } catch (e) {}
    applyCbStyle(s, theme);
    return s;
  });
  const cycleStyle = () => {
    setCbStyle(prev => {
      const order = ['', 'pulso', 'constelacion'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      // Pulso/Constelación no se ven en modo claro -- en vez de dejar al
      // paciente eligiendo un estilo que no pasa nada visible, si elige uno
      // lo pasamos a oscuro de una vez (antes el botón ni aparecía en modo
      // claro y parecía que la función no existía).
      const nextTheme = next ? 'dark' : theme;
      if (nextTheme !== theme) {
        setTheme(nextTheme);
        try {
          localStorage.setItem('cb_theme', nextTheme);
        } catch (e) {}
      }
      applyCbTheme(nextTheme);
      applyCbStyle(next, nextTheme);
      try {
        localStorage.setItem('cb_style', next);
      } catch (e) {}
      return next;
    });
  };
  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'light' ? 'dark' : 'light';
      applyCbTheme(next);
      applyCbStyle(cbStyle, next);
      try {
        localStorage.setItem('cb_theme', next);
      } catch (e) {}
      return next;
    });
  };
  const loadAll = async () => {
    const p = await window.CBS.getPatient(user.id);
    const [prog, bill] = await Promise.all([
      p ? window.CBS.getActiveProgram(user.id) : Promise.resolve(null),
      p ? window.CBS.getBillingStatus(user.id) : Promise.resolve(null)
    ]);
    setClient(p);
    setProgram(prog);
    setBilling(bill);
    if (p) window.CBS.listMessages(p.id).then(msgs => setUnread(msgs.filter(m => m.sender_id !== user.id && !m.read).length));
  };
  React.useEffect(() => {
    loadAll();
  }, [user.id]);

  // El coach puede congelar/descongelar manualmente desde Facturación (ver
  // setManualFreeze) -- antes, si el paciente ya tenía la app abierta, el
  // cambio no se reflejaba hasta cerrar y volver a abrir (billing solo se
  // cargaba una vez, al montar, en loadAll). Ahora se refresca sola: en
  // tiempo real si hay conexión, cada 30s como respaldo, y de inmediato al
  // volver de que la pantalla estuviera apagada/la app en segundo plano --
  // mismo patrón ya usado para los contadores en vivo del panel de coach.
  React.useEffect(() => {
    const loadBilling = () => window.CBS.getBillingStatus(user.id).then(setBilling);
    const channel = window.CB_SUPA.channel('billing-patient-' + user.id).on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'patient_billing',
      filter: 'patient_id=eq.' + user.id
    }, loadBilling).subscribe();
    const interval = setInterval(loadBilling, 30000);
    const onVisible = () => { if (document.visibilityState === 'visible') loadBilling(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.CB_SUPA.removeChannel(channel);
    };
  }, [user.id]);

  // Si el servicio contratado oculta la pestaña actual, regresar a Hoy (debe ir antes de los returns tempranos)
  React.useEffect(() => {
    const svc = client && client.services || 'ambos';
    if (svc === 'nutricion' && tab === 'entreno' || svc === 'entreno' && tab === 'nutricion') setTab('hoy');
  }, [client, tab]);
  if (client === undefined) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        maxWidth: 430,
        margin: '0 auto',
        minHeight: '100vh',
        background: cbColors.zinc50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: cbColors.zinc400,
        fontSize: 13.5
      }
    }, "Cargando\u2026");
  }
  if (!client) {
    let selfSignup = false;
    let coachedSignup = false;
    try {
      const qsSignup = new URLSearchParams(window.location.search).get('signup');
      const storedIntent = localStorage.getItem('cb_signup_intent');
      selfSignup = qsSignup === 'self' || storedIntent === 'self_managed';
      coachedSignup = qsSignup === 'coached' || storedIntent === 'coached_pending';
      if (window.location.search) window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    } catch (e) {}
    if (selfSignup || coachedSignup) {
      return /*#__PURE__*/React.createElement(SelfSignupOnboarding, {
        authUser: user,
        coached: coachedSignup,
        onDone: loadAll,
        onLogout: onLogout
      });
    }
    return /*#__PURE__*/React.createElement("div", {
      style: {
        maxWidth: 430,
        margin: '0 auto',
        minHeight: '100vh',
        background: cbColors.zinc50,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        textAlign: 'center',
        boxShadow: '0 0 40px rgba(0,0,0,0.1)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 56,
        height: 56,
        borderRadius: 18,
        background: cbColors.marca,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: 26,
        marginBottom: 16
      }
    }, "C"), /*#__PURE__*/React.createElement("h2", {
      style: {
        margin: '0 0 8px 0',
        fontSize: 17
      }
    }, "\xA1Hola, ", user.name, "!"), /*#__PURE__*/React.createElement("p", {
      style: {
        margin: 0,
        fontSize: 13.5,
        color: cbColors.zinc500,
        maxWidth: 320
      }
    }, "Tu cuenta est\xE1 activa. Tu coach est\xE1 preparando tu programa de entrenamiento y nutrici\xF3n \u2014 vuelve a entrar en unos d\xEDas."), /*#__PURE__*/React.createElement("button", {
      onClick: onLogout,
      style: {
        marginTop: 22,
        border: 'none',
        background: 'none',
        color: cbColors.zinc400,
        fontSize: 12.5,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, "Cerrar sesi\xF3n"));
  }
  if (client.account_mode === 'self_managed' && client.approval_status !== 'approved') {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        maxWidth: 430,
        margin: '0 auto',
        minHeight: '100vh',
        background: cbColors.zinc50,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        textAlign: 'center',
        boxShadow: '0 0 40px rgba(0,0,0,0.1)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 40,
        marginBottom: 12
      }
    }, /*#__PURE__*/React.createElement(CbIcon, { name: 'reloj', size: 44, color: cbColors.emerald700, style: { margin: '0 auto' } })), /*#__PURE__*/React.createElement("h2", {
      style: {
        margin: '0 0 8px 0',
        fontSize: 17
      }
    }, "Tu cuenta est\xE1 en revisi\xF3n"), /*#__PURE__*/React.createElement("p", {
      style: {
        margin: 0,
        fontSize: 13.5,
        color: cbColors.zinc500,
        maxWidth: 320
      }
    }, "Ya casi -- estamos confirmando tu pago. En cuanto se apruebe, vas a poder armar tu plan de nutrici\xF3n y entrenamiento aqu\xED mismo."), /*#__PURE__*/React.createElement("button", {
      onClick: onLogout,
      style: {
        marginTop: 22,
        border: 'none',
        background: 'none',
        color: cbColors.zinc400,
        fontSize: 12.5,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, "Cerrar sesi\xF3n"));
  }
  if (billing && (billing.manual_freeze || (billing.next_due_date && billing.next_due_date < CB.TODAY))) {
    return /*#__PURE__*/React.createElement(MembershipFrozenScreen, {
      onLogout: onLogout,
      dueDate: billing.next_due_date
    });
  }
  if (client.clinical_record_requested_at && (!client.clinical_record_submitted_at || client.clinical_record_submitted_at < client.clinical_record_requested_at)) {
    return /*#__PURE__*/React.createElement(FillExpedienteGate, {
      client: client,
      onDone: loadAll,
      onLogout: onLogout
    });
  }
  const svc = client.services || 'ambos';
  const isSelfManaged = client.account_mode === 'self_managed';
  const tabs = [{
    id: 'hoy',
    label: 'Hoy'
  }, isSelfManaged ? {
    id: 'armar',
    label: 'Armar'
  } : null, {
    id: 'nutricion',
    label: 'Nutrición'
  }, {
    id: 'entreno',
    label: 'Entreno'
  }, {
    id: 'habitos',
    label: 'Hábitos'
  }, {
    id: 'progreso',
    label: 'Progreso'
  }].filter(Boolean).filter(t => !(svc === 'nutricion' && t.id === 'entreno') && !(svc === 'entreno' && t.id === 'nutricion'));
  const shellBg = theme === 'dark' ? cbColors.fondo : '#F7F7F8';
  const shellHeaderBg = theme === 'dark' ? cbColors.fondo + 'E0' : 'rgba(247,247,248,0.92)';
  const shellBtnBg = theme === 'dark' ? 'rgba(255,255,255,0.06)' : '#fff';
  const shellBtnBorder = theme === 'dark' ? '1px solid rgba(255,255,255,0.10)' : '1px solid ' + cbColors.zinc200;
  const shellText = theme === 'dark' ? '#F4F4F5' : cbColors.zinc900;
  const shellTextSoft = theme === 'dark' ? '#B4B4BB' : '#52525B';
  const navOn = theme === 'dark' ? '#FFFFFF' : cbColors.marca;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 430,
      margin: '0 auto',
      minHeight: '100vh',
      background: shellBg,
      color: cbColors.zinc900,
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      boxShadow: '0 0 40px rgba(0,0,0,0.1)'
    }
  }, /*#__PURE__*/React.createElement("header", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '16px 20px 10px 20px',
      position: 'sticky',
      top: 0,
      background: shellHeaderBg,
      backdropFilter: 'blur(8px)',
      zIndex: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowMenu(true),
    'aria-haspopup': 'dialog',
    'aria-label': 'Abrir mi menú',
    style: { flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 11, border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }
  }, /*#__PURE__*/React.createElement(Avatar, {
    // El inicio de sesión no trae iniciales (avatar viene null): se sacan del nombre.
    text: user.avatar || (user.name || '').trim().split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase(),
    size: 42
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: { display: 'block', fontSize: 13, lineHeight: 1.25, color: shellTextSoft }
  }, "Corbella Balance"), /*#__PURE__*/React.createElement("span", {
    style: { display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700, fontSize: 15.5, color: shellText }
  }, user.name.split(' ')[0], /*#__PURE__*/React.createElement(CbIcon, { name: 'abajo', size: 18, color: shellTextSoft })))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowMsgs(true),
    'aria-label': unread ? 'Mensajes, ' + unread + (unread === 1 ? ' nuevo' : ' nuevos') : 'Mensajes',
    style: { position: 'relative', border: shellBtnBorder, background: shellBtnBg, borderRadius: 9999, width: 44, height: 44, padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'mensaje', size: 21, color: shellText }), unread ? /*#__PURE__*/React.createElement("span", {
    style: { position: 'absolute', top: -3, right: -3, background: '#DC2626', color: '#fff', fontSize: 11, fontWeight: 700, borderRadius: 9999, minWidth: 19, height: 19, padding: '0 4px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }
  }, unread) : null)), /*#__PURE__*/React.createElement("main", {
    style: {
      flex: 1,
      padding: '6px 16px 96px 16px'
    }
  }, tab === 'hoy' ? /*#__PURE__*/React.createElement(CHome, {
    client: client,
    user: user,
    program: program,
    billing: billing,
    go: setTab,
    refresh: refresh,
    theme: theme
  }) : null, tab === 'nutricion' ? /*#__PURE__*/React.createElement(CNutrition, {
    client: client,
    comida: comida
  }) : null, tab === 'entreno' ? /*#__PURE__*/React.createElement(CTraining, {
    client: client,
    program: program,
    onLogged: loadAll
  }) : null, tab === 'armar' && isSelfManaged && armarState !== 'ok' ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 32,
      textAlign: 'center',
      color: cbColors.zinc500,
      fontSize: 14
    }
  }, armarState === 'error' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, "No se pudo cargar esta pantalla. Revisa tu se\xF1al e intenta de nuevo."), /*#__PURE__*/React.createElement(Btn, {
    onClick: () => setArmarState('pending')
  }, "Reintentar")) : "Cargando\u2026") : null, tab === 'armar' && isSelfManaged && armarState === 'ok' ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '4px 2px'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 14
    }
  }, "Aqu\xED armas t\xFA mismo tu plan de nutrici\xF3n y tu rutina de entrenamiento -- las mismas herramientas que usan los coaches."), /*#__PURE__*/React.createElement(SectionTitle, null, "Mi plan de nutrici\xF3n"), /*#__PURE__*/React.createElement(DTNutricion, {
    client: client,
    coachId: client.coach_id,
    refresh: refresh
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 24
    }
  }), /*#__PURE__*/React.createElement(SectionTitle, null, "Mi entrenamiento"), /*#__PURE__*/React.createElement(DTEntreno, {
    client: client,
    coachId: client.coach_id,
    refresh: refresh
  })) : null, tab === 'habitos' ? /*#__PURE__*/React.createElement(CHabits, {
    client: client,
    refresh: refresh
  }) : null, tab === 'progreso' ? /*#__PURE__*/React.createElement(CProgress, {
    client: client,
    program: program,
    refresh: refresh
  }) : null), /*#__PURE__*/React.createElement("nav", {
    "data-screen-label": "BottomNav",
    style: {
      position: 'fixed',
      bottom: 0,
      left: '50%',
      transform: 'translateX(-50%)',
      width: '100%',
      boxSizing: 'border-box',
      maxWidth: 430,
      background: shellHeaderBg,
      backdropFilter: 'blur(8px)',
      borderTop: '1px solid ' + cbColors.zinc200,
      display: 'grid',
      gridTemplateColumns: 'repeat(' + tabs.length + ',1fr)',
      padding: '8px 6px calc(10px + env(safe-area-inset-bottom)) 6px',
      zIndex: 20
    }
  }, tabs.map(t => /*#__PURE__*/React.createElement("button", {
    key: t.id,
    onClick: () => setTab(t.id),
    'aria-current': tab === t.id ? 'page' : undefined,
    style: {
      border: 'none',
      background: 'none',
      cursor: 'pointer',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 3,
      padding: '4px 0',
      minHeight: 44
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: t.id, width: 1.9, color: tab === t.id ? navOn : shellTextSoft }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: tabs.length > 5 ? 12 : 13,
      fontWeight: tab === t.id ? 700 : 500,
      color: tab === t.id ? navOn : shellTextSoft
    }
  }, t.label)))), showMenu ? /*#__PURE__*/React.createElement(PatientMenu, {
    userId: user.id,
    theme: theme,
    cbStyle: cbStyle,
    toggleTheme: toggleTheme,
    cycleStyle: cycleStyle,
    onLogout: onLogout,
    onClose: () => setShowMenu(false)
  }) : null, showMsgs ? /*#__PURE__*/React.createElement(ChatSheet, {
    client: client,
    me: user.id,
    coachId: client.coach_id,
    onClose: () => {
      setShowMsgs(false);
      loadAll();
    }
  }) : null);
}

/* ── Chat ── */
const CHECKIN_QUESTIONS = [{
  key: 'energia',
  label: 'Energía durante el día',
  lo: 'baja',
  hi: 'excelente'
}, {
  key: 'adhNutri',
  label: 'Apego al plan nutricional',
  lo: 'poco',
  hi: 'total'
}, {
  key: 'adhEntreno',
  label: 'Apego al entrenamiento',
  lo: 'poco',
  hi: 'total'
}, {
  key: 'sueno',
  label: 'Calidad del sueño',
  lo: 'mala',
  hi: 'muy buena'
}, {
  key: 'animo',
  label: 'Ánimo/estado emocional',
  lo: 'bajo',
  hi: 'muy bueno'
}, {
  key: 'motivacion',
  label: 'Motivación con la rutina',
  lo: 'baja',
  hi: 'alta'
}, {
  key: 'digestion',
  label: 'Digestión/bienestar estomacal',
  lo: 'mala',
  hi: 'muy buena'
}, {
  key: 'fatiga',
  label: 'Fatiga/cansancio',
  lo: 'nada',
  hi: 'mucha',
  bad: true
}, {
  key: 'hambre',
  label: 'Hambre/antojos',
  lo: 'nada',
  hi: 'mucho',
  bad: true
}];
function checkinFlags(s) {
  const f = [];
  if (s.fatiga >= 4) f.push('fatiga alta');
  if (s.hambre >= 4) f.push('hambre/antojos altos');
  if (s.sueno && s.sueno <= 2) f.push('sueño bajo');
  if (s.adhNutri && s.adhNutri <= 2) f.push('apego nutricional bajo');
  if (s.adhEntreno && s.adhEntreno <= 2) f.push('apego al entreno bajo');
  if (s.animo && s.animo <= 2) f.push('ánimo bajo');
  if (s.energia && s.energia <= 2) f.push('energía baja');
  return f;
}
/* ── Lo que el coach responde en el check-in ──
   La persona solo leía "Feedback general", hasta abajo de Hoy; los cuatro cuadros de ajustes no le llegaban (desde cuándo los ve:
   CB_AJUSTES_VISIBLES_DESDE). */
function cbRespuestaCoach(c) {
  const t = v => { const x = String(v || '').trim(); return /[a-zA-Z1-9]/.test(x) ? x : ''; };
  const texto = t(c.coach_feedback), ajustes = [];
  if (c.status !== 'reviewed') return { ajustes, texto };
  let meta = false; // escribió solo el número: se aclara que el plan ya lo trae, para que nadie lo descuente otra vez
  if (c.reviewed_at && cbAjustesVisibles(c.reviewed_at)) {
    const kcal = t(c.coach_adj_nutrition).match(/^([+\-−–]?)\s*(\d{2,4})\s*(?:k?cal(?:or[ií]as)?)?\.?$/i), pasos = t(c.coach_adj_steps).match(/^(\d{1,3}(?:[,. ]?\d{3})?)\s*(?:pasos)?\.?$/i);
    meta = !!kcal && !!kcal[1];
    const pon = (titulo, v) => { if (v) ajustes.push([titulo, v]); };
    pon('Calorías', kcal ? kcal[2] + (kcal[1] ? ' kcal ' + (kcal[1] === '+' ? 'más' : 'menos') + ' al día' : ' kcal') : t(c.coach_adj_nutrition));
    pon('Pasos', pasos ? Number(pasos[1].replace(/\D/g, '')).toLocaleString('es-MX') + ' al día' : t(c.coach_adj_steps));
    pon('Cardio', t(c.coach_adj_cardio));
    pon('Entrenamiento', t(c.coach_adj_training));
  }
  return { ajustes, texto, meta };
}
function RespuestaCoach({ c, T }) {
  const e = React.createElement, { ajustes, texto, meta } = cbRespuestaCoach(c);
  return e("div", { style: { display: 'flex', flexDirection: 'column', gap: 8, fontSize: 15, lineHeight: 1.45, color: T.text, overflowWrap: 'anywhere' } },
    ajustes.length ? e("dl", { style: { margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px' } }, ajustes.map(([t, v]) => e(React.Fragment, { key: t }, e("dt", { style: { color: T.textSoft } }, t), e("dd", { style: { margin: 0, fontWeight: 700, whiteSpace: 'pre-line' } }, v)))) : null,
    meta ? e("div", { style: { fontSize: 13.5, color: T.textSoft } }, "Sigue las cantidades que ves en Nutrición. No tienes que quitar ni agregar nada más.") : null,
    texto ? e("div", { style: { whiteSpace: 'pre-line' } }, texto) : null);
}
function CheckinSheet({
  client,
  coachId,
  nextWeekNumber,
  onClose,
  onSaved
}) {
  const [scores, setScores] = React.useState({});
  const [weight, setWeight] = React.useState('');
  const [dificil, setDificil] = React.useState('');
  const [comentario, setComentario] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [weekSummary, setWeekSummary] = React.useState(null);
  React.useEffect(() => {
    const fromDate = CB.addDays(CB.TODAY, -6);
    Promise.all([window.CB_SUPA.from('workout_logs').select('id', {
      count: 'exact',
      head: true
    }).eq('patient_id', client.id).gte('date', fromDate), window.CBS.listHabitLogs(client.id, fromDate), window.CBS.listAssignedHabits(client.id)]).then(([sessions, habitLogs, assigns]) => {
      const totalDays = 7;
      const doneHabits = assigns.length ? Math.round(habitLogs.filter(l => l.done || l.value >= (assigns.find(a => a.id === l.habit_assignment_id)?.habit?.target || 1)).length / Math.max(assigns.length * totalDays, 1) * 100) : null;
      setWeekSummary({
        sessions: sessions.count || 0,
        habitPct: doneHabits
      });
    });
  }, [client.id]);
  // Sueño, energía y ánimo salen de los cuestionarios de preparación de la semana (si contestó 3 o más).
  const [calculadas, setCalculadas] = React.useState(null);
  React.useEffect(() => {
    window.CBS.listReadinessChecks(client.id).then(rs => {
      const sem = rs.filter(x => x.date > CB.addDays(CB.TODAY, -7) && x.date <= CB.TODAY);
      if (sem.length < 3) return;
      const prom = k => Math.round(sem.reduce((a, x) => a + Number(x[k]), 0) / sem.length);
      const c = { sueno: prom('sleep'), energia: prom('energy'), animo: prom('mood') };
      setCalculadas(c);
      setScores(x => ({ ...c, ...x }));
    });
  }, [client.id]);
  const [verTodas, setVerTodas] = React.useState(false);
  const sobra = { nutricion: 'adhEntreno', entreno: 'adhNutri' }[client.services]; // no se pregunta por un servicio que no tiene
  const preguntas = CHECKIN_QUESTIONS.filter(q => q.key !== sobra && (verTodas || !calculadas || !(q.key in calculadas)));
  const answered = CHECKIN_QUESTIONS.filter(q => scores[q.key]).length;
  // Lo calculado solo no basta para enviar: tiene que contestar algo.
  const propias = verTodas ? answered : preguntas.filter(q => scores[q.key]).length;
  const flags = checkinFlags(scores);
  const submit = () => {
    if (!propias || busy) return;
    setBusy(true);
    window.CBS.submitCheckin(client.id, coachId, nextWeekNumber, {
      weight: parseFloat(weight) || null,
      dificil,
      comentario,
      scores
    }).then(res => {
      setBusy(false);
      if (res.error) {
        alert(res.error);
        return;
      }
      onSaved();
    });
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 50,
      background: 'rgba(0,0,0,0.4)',
      display: 'flex',
      justifyContent: 'center'
    },
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      alignSelf: 'flex-end',
      width: '100%',
      maxWidth: 430,
      height: '92vh',
      background: cbColors.zinc50,
      borderRadius: '22px 22px 0 0',
      display: 'flex',
      flexDirection: 'column'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px 20px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderBottom: '1px solid ' + cbColors.zinc200,
      background: cbColors.cardBg,
      borderRadius: '22px 22px 0 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700
    }
  }, "Check-in semanal \xB7 Semana ", nextWeekNumber), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      border: 'none',
      background: cbColors.zinc100,
      borderRadius: 9999,
      width: 30,
      height: 30,
      cursor: 'pointer'
    }
  }, "\u2715")), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      overflowY: 'auto',
      padding: 16,
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, weekSummary && (client.services !== 'nutricion' || weekSummary.sessions || weekSummary.habitPct !== null) ? /*#__PURE__*/React.createElement("div", {
    className: 'cb-card',
    style: {
      background: cbColors.cardBg,
      borderRadius: 14,
      padding: '12px 16px',
      display: 'flex',
      gap: 16
    }
  }, client.services === 'nutricion' && !weekSummary.sessions ? null : /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 26,
      fontWeight: 800,
      color: weekSummary.sessions >= 3 ? cbColors.ok600 : cbColors.amber
    }
  }, weekSummary.sessions), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, "sesiones esta semana")), weekSummary.habitPct !== null ? /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 26,
      fontWeight: 800,
      color: weekSummary.habitPct >= 70 ? cbColors.ok600 : cbColors.amber
    }
  }, weekSummary.habitPct, "%"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, "adherencia h\xE1bitos")) : null) : null, answered === 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      background: cbColors.cardBg,
      borderRadius: 12,
      padding: '10px 14px'
    }
  }, "Responde las escalas para ver el resumen de tu semana.") : flags.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.ok700,
      background: cbColors.ok50,
      border: '1px solid ' + cbColors.ok100,
      borderRadius: 12,
      padding: '10px 14px'
    }
  }, "Semana s\xF3lida \u2014 ", answered, "/9 respondidas, sin se\xF1ales de alerta.") : /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.amber700,
      background: cbColors.amber100,
      border: '1px solid #FDE68A',
      borderRadius: 12,
      padding: '10px 14px'
    }
  }, "Se\xF1ales: ", flags.join(' · '), "."), calculadas && !verTodas ? /*#__PURE__*/React.createElement("div", {
    className: 'cb-card',
    style: { background: cbColors.cardBg, borderRadius: 14, padding: '12px 14px', fontSize: 14, lineHeight: 1.45 }
  }, /*#__PURE__*/React.createElement("b", null, "Ya lo sabemos por tus cuestionarios: "), "sueño ", scores.sueno, ", energía ", scores.energia, " y ánimo ", scores.animo, " de 5.", /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("button", {
    type: 'button',
    onClick: () => setVerTodas(true),
    style: { border: 'none', background: 'none', padding: 0, minHeight: 44, color: cbColors.emerald700, fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }
  }, "No fue así, cambiar"))) : null, preguntas.map(q => /*#__PURE__*/React.createElement("div", {
    key: q.key,
    className: 'cb-card',
    style: {
      background: cbColors.cardBg,
      borderRadius: 14,
      padding: '12px 14px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: 13,
      marginBottom: 8,
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 600
    }
  }, q.label), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400,
      whiteSpace: 'nowrap'
    }
  }, "1=", q.lo, " \xB7 5=", q.hi)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, [1, 2, 3, 4, 5].map(n => /*#__PURE__*/React.createElement("button", {
    key: n,
    onClick: () => setScores({
      ...scores,
      [q.key]: n
    }),
    style: {
      flex: 1,
      height: 36,
      borderRadius: 9999,
      border: '2px solid ' + (scores[q.key] === n ? cbColors.sel : cbColors.zinc200),
      background: scores[q.key] === n ? cbColors.sel : cbColors.cardBg,
      color: scores[q.key] === n ? '#fff' : cbColors.zinc600,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, n))))), /*#__PURE__*/React.createElement(Field, {
    label: "Peso de hoy (kg, opcional)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    step: "0.1",
    value: weight,
    onChange: e => setWeight(e.target.value)
  })), /*#__PURE__*/React.createElement(Field, {
    label: "\xBFQu\xE9 fue lo m\xE1s dif\xEDcil esta semana?"
  }, /*#__PURE__*/React.createElement(TextArea, {
    rows: 2,
    value: dificil,
    onChange: e => setDificil(e.target.value)
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Comentario para tu coach"
  }, /*#__PURE__*/React.createElement(TextArea, {
    rows: 2,
    value: comentario,
    onChange: e => setComentario(e.target.value)
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px calc(14px + env(safe-area-inset-bottom)) 16px',
      background: cbColors.cardBg,
      borderTop: '1px solid ' + cbColors.zinc200
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    onClick: submit,
    disabled: !propias || busy,
    style: {
      width: '100%'
    }
  }, busy ? 'Enviando…' : 'Enviar check-in'))));
}
function ChatSheet({
  client,
  me,
  coachId,
  onClose
}) {
  const [msgs, setMsgs] = React.useState(null);
  const [text, setText] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [sendError, setSendError] = React.useState('');
  const bottomRef = React.useRef(null);
  const scrollBottom = () => setTimeout(() => bottomRef.current && bottomRef.current.scrollIntoView({
    behavior: 'smooth'
  }), 50);
  React.useEffect(() => {
    // Carga inicial
    window.CBS.listMessages(client.id).then(m => {
      setMsgs(m);
      scrollBottom();
      window.CBS.markMessagesRead(client.id, me);
    });
    // Suscripción en tiempo real
    const channel = window.CB_SUPA.channel('chat-patient-' + client.id).on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: 'patient_id=eq.' + client.id
    }, payload => {
      setMsgs(prev => prev ? [...prev, payload.new] : [payload.new]);
      scrollBottom();
      if (payload.new.sender_id !== me) window.CBS.markMessagesRead(client.id, me);
    }).subscribe();
    return () => window.CB_SUPA.removeChannel(channel);
  }, [client.id]);
  const send = () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setSendError('');
    window.CBS.sendMessage(client.id, coachId, me, text.trim()).then(res => {
      setBusy(false);
      if (res && res.error) {
        setSendError('No se pudo enviar. Revisa tu conexión e intenta de nuevo.');
        return;
      }
      setText('');
    });
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 50,
      background: 'rgba(0,0,0,0.4)',
      display: 'flex',
      justifyContent: 'center'
    },
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      alignSelf: 'flex-end',
      width: '100%',
      maxWidth: 430,
      height: '78vh',
      background: cbColors.zinc50,
      borderRadius: '22px 22px 0 0',
      display: 'flex',
      flexDirection: 'column'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px 20px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderBottom: '1px solid ' + cbColors.zinc200,
      background: cbColors.cardBg,
      borderRadius: '22px 22px 0 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, "Mensajes con tu coach", /*#__PURE__*/React.createElement("span", {
    style: {
      width: 8,
      height: 8,
      borderRadius: 9999,
      background: cbColors.ok500,
      display: 'inline-block'
    },
    title: "En tiempo real"
  })), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      border: 'none',
      background: cbColors.zinc100,
      borderRadius: 9999,
      width: 30,
      height: 30,
      cursor: 'pointer'
    }
  }, "\u2715")), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      overflowY: 'auto',
      padding: 16,
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, msgs === null ? /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Cargando\u2026") : null, msgs && !msgs.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13,
      marginTop: 20
    }
  }, "A\xFAn no hay mensajes. Escribe el primero.") : null, (msgs || []).map(m => {
    const mine = m.sender_id === me;
    return /*#__PURE__*/React.createElement("div", {
      key: m.id,
      style: {
        alignSelf: mine ? 'flex-end' : 'flex-start',
        maxWidth: '80%'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        background: mine ? cbColors.sel : cbColors.cardBg,
        color: mine ? '#fff' : cbColors.zinc900,
        padding: '10px 14px',
        borderRadius: mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
        fontSize: 14,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
      }
    }, m.body), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc400,
        marginTop: 3,
        textAlign: mine ? 'right' : 'left'
      }
    }, CB.fmtDate(m.created_at.slice(0, 10)), " \xB7 ", m.created_at.slice(11, 16)));
  }), /*#__PURE__*/React.createElement("div", {
    ref: bottomRef
  })), sendError ? /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 12, color: cbColors.red, textAlign: 'center', padding: '4px 16px', fontWeight: 600 }
  }, sendError) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      padding: '12px 16px calc(14px + env(safe-area-inset-bottom)) 16px',
      background: cbColors.cardBg,
      borderTop: '1px solid ' + cbColors.zinc200
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    placeholder: "Escribe un mensaje\u2026",
    value: text,
    onChange: e => setText(e.target.value),
    onKeyDown: e => e.key === 'Enter' && send(),
    style: {
      borderRadius: 9999
    }
  }), /*#__PURE__*/React.createElement(Btn, {
    onClick: send,
    disabled: busy
  }, "Enviar"))));
}

/* ── Hoy ── */
/* Qué sesión toca hoy, según los días que puso el coach en el calendario de la semana (1 = lunes a 7 = domingo). La semana
   del programa corre desde su fecha de inicio: si empezó en miércoles, el lunes va después del viernes. */
const DIAS_CB = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
// ¿Ya contestó el cuestionario de hoy? Si la respuesta aún viene en camino, la espera un momento: con mala señal se lo volvía a pedir.
const yaContesto = (valor, clientId) => valor !== undefined ? Promise.resolve(valor) : Promise.race([window.CBS.getTodayReadiness(clientId).catch(() => null), new Promise(ok => setTimeout(ok, 2500, null))]);
const diaDeLaSemana = iso => (new Date(String(iso).slice(0, 10) + 'T12:00:00').getDay() + 6) % 7 + 1;
const queToca = (program, semana) => {
  const dias = semana ? semana.days : [], pend = dias.filter(d => !d.done);
  if (!dias.length || dias.some(d => !d.dayOfWeek)) return { sinDias: true, hoy: pend.slice(0, 1), atras: [], luego: pend.slice(1), hechas: [] };
  const ini = program.startDate ? diaDeLaSemana(program.startDate) : 1, lugar = d => (d.dayOfWeek - ini + 7) % 7, ahora = (diaDeLaSemana(CB.TODAY) - ini + 7) % 7;
  const orden = [...pend].sort((a, b) => lugar(a) - lugar(b) || String(a.scheduledTime || '').localeCompare(String(b.scheduledTime || '')));
  return { hoy: orden.filter(d => lugar(d) === ahora), atras: orden.filter(d => lugar(d) < ahora), luego: orden.filter(d => lugar(d) > ahora), hechas: dias.filter(d => d.done && lugar(d) === ahora), cuando: d => lugar(d) === ahora + 1 ? 'mañana' : 'el ' + DIAS_CB[d.dayOfWeek] };
};
/* ── Las comidas de hoy ──
   Qué platillo se ve en cada comida, con qué alimentos, cuántas calorías y cómo se registra. Hoy y Nutrición usan esto mismo,
   para que las dos digan y guarden lo mismo. */
// Lo que se ve en una comida: un número (la opción del plan), CB_PROPIO (su plato con equivalentes) o CB_OTRO (registró un
// menú que ya no está en su plan).
const CB_PROPIO = 'propio', CB_OTRO = 'otro';
// Lo que eligió HOY: qué opción ve y qué alimento cambió por otro. Mañana vuelve a empezar con el plan del coach.
// En la base solo caben las calorías y los macros de la comida; el detalle del cambio vive en este teléfono.
function cbLeerDia(clientId) {
  let d = null;
  try { d = JSON.parse(localStorage.getItem('cb_cambios_' + clientId) || 'null'); } catch (e) {}
  d = d && d.fecha === CB.TODAY ? d : {};
  return { fecha: CB.TODAY, sel: d.sel || {}, cambios: d.cambios || {} };
}
// Alimentos que no vienen en la receta: los que puso el coach al personalizar un menú y los que cambió el paciente.
const cbIdsDelPlan = (plan, dia) => (plan.meals || []).flatMap(m => (m.options || []).flatMap(o => (o && o.customItems || []).map(ci => ci.foodId)))
  .concat(Object.values(dia.cambios).flatMap(opciones => Object.values(opciones).flatMap(c => Object.values(c))));
// Los trae por su id. null = todavía no llegan; si no llegaron, se vuelven a pedir solos.
function useAlimentos() {
  const [foods, setFoods] = React.useState(null);
  const a = React.useRef({}).current;
  React.useEffect(() => {
    a.vivo = true;
    return () => { a.vivo = false; clearTimeout(a.reloj); };
  }, []);
  const cargar = ids => {
    clearTimeout(a.reloj);
    window.CBS.loadFoodsByIds(ids).then(r => {
      if (!a.vivo) return;
      if (!r.error) return setFoods(r.data);
      clearTimeout(a.reloj);
      a.reloj = setTimeout(() => cargar(ids), 8000);
    });
  };
  return [foods, cargar];
}
// Lo registrado hoy: [logs, cargar, listo]. cargar(logs) enseña de una vez lo que se acaba de guardar y luego lo confirma con la base.
const CB_NADA = []; // siempre la misma, para no repetir lo que depende de lo registrado
function useRegistroDeHoy(clientId) {
  const [logs, setLogs] = React.useState(null);
  const turno = React.useRef(0);
  const cargar = ya => {
    const t = ++turno.current; // si llega tarde la respuesta de antes, no borra lo que se marcó después
    if (ya) setLogs(ya);
    window.CBS.getNutritionLogs(clientId, CB.TODAY, ya || logs).then(l => { if (t === turno.current) setLogs(l); });
  };
  return [logs || CB_NADA, cargar, !!logs];
}
// `sel`: lo que está viendo ahora en Nutrición. `elegidos`: alimentos que acaba de elegir y todavía no vienen en `foods`.
function cbComidas({ client, plan, menus, foods, elegidos = {}, logs, dia, sel = {} }) {
  const menuById = id => menus.find(m => m.id === id);
  const optId = o => typeof o === 'string' ? o : o.id;
  const optScale = o => typeof o === 'string' ? 1 : o.scale ?? 1;
  const menuMacros = (menu, scale, customItems) => {
    const t = {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    };
    if (customItems && customItems.length && menu.items) {
      const byId = {};
      menu.items.forEach(it => {
        if (it.foodId) byId[it.foodId] = it.food;
      });
      (foods || []).forEach(f => {
        if (!byId[f.id]) byId[f.id] = f;
      }); // alimentos que el coach agregó desde su catálogo al personalizar
      customItems.forEach(ci => {
        const f = byId[ci.foodId];
        if (!f) return;
        const k = (ci.qty || 0) / 100;
        t.kcal += (f.kcal || 0) * k;
        t.protein += (f.protein || 0) * k;
        t.carbs += (f.carbs || 0) * k;
        t.fat += (f.fat || 0) * k;
      });
      Object.keys(t).forEach(k => t[k] = Math.round(t[k]));
      return t;
    }
    const s = scale ?? 1;
    (menu.items || []).forEach(it => {
      if (it.kcal != null && (it.kcal || it.protein || it.carbs || it.fat)) {
        t.kcal += it.kcal;
        t.protein += it.protein;
        t.carbs += it.carbs;
        t.fat += it.fat;
      } else if (it.food) {
        const k = it.qty / 100;
        t.kcal += (it.food.kcal || 0) * k;
        t.protein += (it.food.protein || 0) * k;
        t.carbs += (it.food.carbs || 0) * k;
        t.fat += (it.food.fat || 0) * k;
      }
    });
    Object.keys(t).forEach(k => t[k] = Math.round(t[k] * s));
    return t;
  };
  // Por el ID real de la comida: el nombre no alcanza si hay dos iguales, ej. dos "Colación".
  const loggedMealById = mealId => logs.find(l => l.plan_meal_id === mealId) || (
    // Respaldo para registros viejos (de antes de este arreglo) que aún no tienen
    // plan_meal_id guardado — esos siguen identificándose por nombre.
    logs.find(l => !l.plan_meal_id && l.meal_name === (plan.meals.find(m => m.id === mealId) || {}).name)
  );

  // Nombre de cada opción dentro de su comida. Lleva número solo si el coach puso dos veces el mismo menú.
  const claveDe = (m, i) => {
    const id = optId(m.options[i]), n = m.options.slice(0, i).filter(o => optId(o) === id).length;
    return n ? id + '#' + n : id;
  };
  const registroDe = m => {
    const l = loggedMealById(m.id);
    if (!l) return null;
    if (!l.menu_id) return CB_PROPIO;
    const suyas = m.options.map((_, i) => i).filter(i => optId(m.options[i]) === l.menu_id);
    if (suyas.length < 2) return suyas.length ? suyas[0] : CB_OTRO;
    const lejos = i => Math.abs((macrosDe(m, i) || l).kcal - l.kcal); // mismo menú, dos cantidades: la de calorías más parecidas
    return suyas.reduce((a, b) => lejos(b) < lejos(a) ? b : a);
  };
  // Manda lo que está viendo ahora; si no ha tocado nada, lo que registró, y si no, lo que eligió hoy. Antes siempre
  // volvía a la Opción 1, aunque hubiera registrado otra.
  const vistaDe = m => {
    const r = registroDe(m), v = sel[m.id];
    if (v !== undefined && (v !== CB_OTRO || r === CB_OTRO)) return v;
    if (r !== null) return r;
    if (!m.options.length || dia.sel[m.id] === CB_PROPIO) return CB_PROPIO;
    return Math.max(0, m.options.findIndex((_, i) => claveDe(m, i) === dia.sel[m.id]));
  };
  const nombreDe = (o, menu) => o && o.customName || (menu ? menu.name : 'otro platillo');
  const nombreRegistrado = m => {
    const r = registroDe(m);
    return r === CB_PROPIO ? 'tu propio plato' : nombreDe(m.options[r], menuById(loggedMealById(m.id).menu_id));
  };

  const mealOptionRows = (m, optIdx) => {
    const o = (m.options || [])[optIdx];
    const menu = o ? menuById(optId(o)) : null;
    if (!menu) return [];
    const scale = optScale(o);
    const customItems = o && typeof o === 'object' && o.customItems || null;
    return customItems && customItems.length ? customItems.map(ci => {
      const found = (menu.items || []).find(it => it.foodId === ci.foodId);
      const catalogFood = !found && foods ? foods.find(f => f.id === ci.foodId) : null; // agregado desde el catálogo
      return {
        foodId: ci.foodId,
        qty: ci.qty,
        food: found ? found.food : catalogFood
      };
    }) : (menu.items || []).map(it => ({
      foodId: it.foodId,
      qty: (it.qty || 0) * scale,
      food: it.food
    }));
  };
  // ── Renglones de una opción, con los alimentos que cambió hoy ──
  // `porciones`: cuántas vale en su grupo (null = no se puede cambiar). `antes`: el renglón del plan, si lo cambió.
  // `nuevo` es el alimento recién elegido, que todavía no está en el estado.
  const alimento = (id, nuevo) => nuevo && nuevo.id === id ? nuevo : elegidos[id] || (foods || []).find(f => f.id === id) || null;
  const cambiosDe = (m, i) => (dia.cambios[m.id] || {})[claveDe(m, i)] || {};
  const filasDe = (m, i, cambios = cambiosDe(m, i), nuevo) => mealOptionRows(m, i).map(r => {
    const porciones = cbPorcionesDe(r.food, r.qty), id = cambios[r.foodId];
    const food = id && alimento(id, nuevo), c = food && porciones && cbCantidadEquivalente(food, porciones);
    return { ...r, porciones, pendiente: !!id && !food, ...(c ? { foodId: id, food, qty: c.g, medida: c.medida, antes: r } : {}) };
  });
  const macrosDe = (m, i, filas = filasDe(m, i)) => {
    const o = m.options[i], menu = menuById(optId(o));
    if (!menu) return null;
    if (!filas.some(r => r.antes)) return menuMacros(menu, optScale(o), o.customItems || null);
    const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    filas.forEach(r => r.food && Object.keys(t).forEach(k => { t[k] += (r.food[k] || 0) * r.qty / 100; }));
    Object.keys(t).forEach(k => { t[k] = Math.round(t[k]); });
    return t;
  };
  // Con los alimentos a medio cargar se registraría con 0 kcal, o con menos de las que son.
  const faltaCargar = filas => !menus.length || !foods && filas.some(r => !r.food || r.pendiente);
  // Guardar y quitar regresan { bien, enTelefono, logs }: `logs` ya trae el cambio, para enseñarlo sin esperar otra respuesta de la base.
  const resultado = (res, logsNuevos) => {
    const enTelefono = !!(res && res.queuedOffline), bien = enTelefono || !(res && res.error);
    return { bien, enTelefono, logs: bien ? logsNuevos : logs };
  };
  // Es una por comida: si ya había otra registrada, la reemplaza.
  const guardar = async (m, menuId, macros) => {
    const antes = loggedMealById(m.id), nuevo = { meal_name: m.name, plan_meal_id: m.id, menu_id: menuId || null };
    ['kcal', 'protein', 'carbs', 'fat'].forEach(k => { nuevo[k] = Math.round(macros[k] || 0); });
    return resultado(antes && antes.plan_meal_id !== m.id ? await window.CBS.updateMealLog(antes.id, menuId, macros, m.id)
      : await window.CBS.logMeal(client.id, plan.coach_id, CB.TODAY, m.name, menuId, macros, m.id), logs.filter(l => l !== antes).concat(nuevo));
  };
  const quitar = async m => {
    const l = loggedMealById(m.id);
    return resultado(l && await window.CBS.removeMealLog(l, client.id, CB.TODAY), logs.filter(x => x !== l));
  };
  return { menuById, optId, optScale, menuMacros, loggedMealById, claveDe, registroDe, vistaDe, nombreDe, nombreRegistrado, mealOptionRows, cambiosDe, filasDe, macrosDe, faltaCargar, guardar, quitar };
}
const CB_SIN_SENAL = 'No se pudo guardar. Intenta de nuevo en un momento.', CB_MENU_CARGANDO = 'Tu menú todavía está cargando. Espera unos segundos e intenta de nuevo.';

// Minutos del día del horario que escribió el coach ("14:30", "2:30 pm", "8"). null = no lo puso o no se entiende.
function cbMinutosDe(m) {
  const x = /(\d{1,2})(?:[:.](\d{2}))?\s*(?:h(?:rs?|oras?)?\.?)?\s*(?:([ap])\.?\s?m)?/i.exec(m.time || '');
  if (!x || +x[1] > 23 || +(x[2] || 0) > 59) return null;
  let h = +x[1];
  if (x[3]) h = h % 12 + (/p/i.test(x[3]) ? 12 : 0);
  // Sin "am" ni "pm": la comida a las 2:30 y la cena a las 8 son de la tarde.
  else if (h && (h < 5 || h < 8 && /comida|tarde|merienda/i.test(m.name) || h < 12 && /cena|noche/i.test(m.name))) h += 12;
  return h * 60 + +(x[2] || 0);
}
// Qué comida le toca: la primera sin marcar después de la última que marcó. Si ya pasó la mitad del camino a la que sigue, le toca
// esa. Regresa también `orden` (por horario: el coach puede agregar una colación al final de la lista) y `atras`, las que dejó sin marcar.
function cbComidaQueToca(meals, marcada, ahora) {
  const min = meals.map(cbMinutosDe);
  min.forEach((x, i) => { // sin horario: entre la anterior y la siguiente
    if (x !== null) return;
    const a = i ? min[i - 1] : null, d = min.slice(i + 1).find(y => y !== null);
    min[i] = a === null ? d === undefined ? null : d - 120 : d > a ? (a + d) / 2 : a + 120;
  });
  const orden = meals.map((m, i) => ({ m, min: min[i], marcada: marcada(m) })).sort((a, b) => a.min - b.min);
  const siguen = orden.slice(orden.map(x => x.marcada).lastIndexOf(true) + 1);
  const toca = siguen.find((x, i) => i === siguen.length - 1 || x.min === null || ahora < (x.min + siguen[i + 1].min) / 2);
  const atras = orden.slice(0, toca ? orden.indexOf(toca) : orden.length).filter(x => !x.marcada);
  return { orden, toca: toca ? toca.m : null, atras: atras.map(x => x.m) };
}
// Anillo chico de un macro
const cbAnillo = (valor, meta, color, fondo, size) => /*#__PURE__*/React.createElement("svg", { 'aria-hidden': true, width: size, height: size, viewBox: "0 0 30 30", style: { flexShrink: 0 } }, /*#__PURE__*/React.createElement("circle", {
  cx: 15, cy: 15, r: 12, fill: "none", stroke: fondo, strokeWidth: 4
}), /*#__PURE__*/React.createElement("circle", {
  cx: 15, cy: 15, r: 12, fill: "none", stroke: color, strokeWidth: 4, strokeLinecap: "round",
  strokeDasharray: 75.4, strokeDashoffset: 75.4 * (1 - (meta ? Math.max(0, Math.min(1, valor / meta)) : 0)), transform: "rotate(-90 15 15)"
}));
/* Lo primero que ve de su plan en Hoy: el platillo que sigue, cuántas comidas lleva y abajo los números del día.
   `principal`: si su botón es el rojo de la pantalla (cuando hay entrenamiento, el rojo es el de entrenar).
   `numeros`: la tarjeta que sale si el plan solo trae calorías y macros, sin platillos ni equivalentes. */
function ComidaDeHoy({ client, plan, logs, cargarLogs, consumido, orbita, numeros, principal, go, T }) {
  const e = React.createElement;
  const [menus, setMenus] = React.useState(null); // null = todavía cargan
  const [foods, cargarAlimentos] = useAlimentos();
  const [dia] = React.useState(() => cbLeerDia(client.id));
  const [conPorciones, setConPorciones] = React.useState({}); // comidas sin platillo: si traen equivalentes
  const [ocupado, setOcupado] = React.useState(false);
  const [pausa, setPausa] = React.useState(false); // recién marcada: un segundo toque sin querer marcaría también la que sigue
  const [aviso, setAviso] = React.useState(null); // { m, texto } lo que acaba de marcar, o { error }
  const [ahora, setAhora] = React.useState(() => new Date());
  const pedirAlimentos = () => cargarAlimentos(cbIdsDelPlan(plan, dia));
  React.useEffect(() => {
    window.CBS.listMenus().then(setMenus);
    pedirAlimentos();
    plan.meals.forEach(x => x.options.length || window.CBS.getMealEquivalences(x.id).then(eqs => setConPorciones(p => ({ ...p, [x.id]: eqs.length > 0 }))));
  }, [plan.id]);
  React.useEffect(() => {
    const alVolver = () => document.visibilityState === 'visible' && setAhora(new Date());
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, []);
  const { menuById, optId, loggedMealById, vistaDe, nombreDe, filasDe, macrosDe, faltaCargar, guardar, quitar } = cbComidas({ client, plan, menus: menus || [], foods, logs, dia });
  const { orden, toca, atras } = cbComidaQueToca(plan.meals, m => !!loggedMealById(m.id), ahora.getHours() * 60 + ahora.getMinutes());
  const m = toca || atras[0], lleva = orden.filter(x => x.marcada).length, total = orden.length;
  const sinPlatillo = !!m && !m.options.length;
  if (plan.meals.every(x => conPorciones[x.id] === false)) return numeros;
  const vista = m ? vistaDe(m) : null, o = typeof vista === 'number' ? m.options[vista] : null, menu = o ? menuById(optId(o)) : null;
  const filas = menu ? filasDe(m, vista) : [], cambios = filas.filter(r => r.antes);

  const aplicar = (r, siBien) => {
    cargarLogs(r.logs);
    setAviso(r.bien ? siBien : { error: CB_SIN_SENAL });
    setOcupado(false);
    setPausa(true);
    setTimeout(() => setPausa(false), 700);
  };
  const yaLaComi = async () => {
    if (faltaCargar(filas)) { pedirAlimentos(); return setAviso({ error: CB_MENU_CARGANDO }); }
    setOcupado(true);
    const r = await guardar(m, optId(o), macrosDe(m, vista, filas));
    aplicar(r, { m, texto: 'Registraste ' + nombreDe(o, menu) + (r.enTelefono ? '. Se enviará sola cuando tengas señal.' : '.') });
  };
  const deshacer = async () => {
    setOcupado(true);
    aplicar(await quitar(aviso.m), null);
  };

  const boton = (texto, onClick, lleno) => e("button", {
    type: 'button', onClick, disabled: ocupado || pausa,
    style: { flex: '1 1 auto', minHeight: 48, padding: '0 10px', borderRadius: 9999, border: '1px solid ' + (lleno ? 'transparent' : cbColors.zinc300), background: lleno ? principal ? cbColors.marca : cbColors.sel : 'transparent', color: lleno ? '#fff' : T.text, fontSize: 15, fontWeight: 700, fontFamily: 'inherit', whiteSpace: 'nowrap', cursor: ocupado ? 'default' : 'pointer', opacity: ocupado ? 0.5 : 1 }
  }, texto);
  const verPlan = texto => boton(texto, () => go('nutricion', m.id), false);
  const renglon = { fontSize: 14, lineHeight: 1.4, color: T.textSoft };
  const FOTO = { width: 'calc(100% + 36px)', margin: '-18px -18px 15px' };
  const platillo = !m ? e("div", { style: { display: 'flex', alignItems: 'center', gap: 12 } }, e("span", {
    style: { width: 40, height: 40, borderRadius: 9999, background: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }
  }, e(CbIcon, { name: 'ok', size: 22, width: 2.6, color: '#fff' })), e("div", null, e("div", { style: { fontSize: 20, fontWeight: 800, letterSpacing: '-0.01em', lineHeight: 1.25, color: T.text } }, "Listo por hoy"), e("div", { style: renglon }, total === 1 ? "Ya registraste tu comida del día." : "Ya registraste tus " + total + " comidas del día.")))
    : e(React.Fragment, null, menu ? e(MenuPhoto, { key: menu.id, menu, height: 160, style: FOTO }) : o && !menus ? e("div", { style: { ...FOTO, height: 160, background: cbColors.zinc100 } }) : null,
      e("div", { style: renglon }, toca ? 'Te toca: ' : 'Te falta marcar: ', [m.name, m.time].filter(Boolean).join(', ')),
      e("div", { style: { fontSize: 20, fontWeight: 800, letterSpacing: '-0.01em', lineHeight: 1.25, color: T.text, overflowWrap: 'anywhere' } },
        menu ? nombreDe(o, menu) : o ? menus ? 'Tu platillo está en Nutrición' : 'Cargando…' : !sinPlatillo ? 'Tu propio plato' : conPorciones[m.id] === undefined ? 'Cargando…' : conPorciones[m.id] ? 'Arma tu comida con equivalentes' : 'Sin menú asignado'),
      cambios.length ? e("div", { style: renglon }, 'Con ', cambios.map(r => r.food.name + ' en lugar de ' + r.antes.food.name).join(' y '), '.') : sinPlatillo && conPorciones[m.id] === false ? e("div", { style: renglon }, "Tu coach aún no asigna un menú para esta comida.") : null,
      e("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 13 } }, menu || o && !menus ? [
        e(React.Fragment, { key: 1 }, boton(ocupado ? 'Guardando…' : 'Ya la comí', yaLaComi, true)), e(React.Fragment, { key: 2 }, verPlan('Ver cantidades'))
      ] : verPlan(o || sinPlatillo && !conPorciones[m.id] ? 'Ver mi plan' : sinPlatillo ? 'Armar mi comida' : 'Ver mi plato')));
  const enlace = { border: 'none', background: 'none', padding: '8px 0', margin: '-8px 0', minHeight: 36, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: 'inherit', textDecoration: 'underline', cursor: 'pointer' };
  return e("div", {
    className: 'cb-card',
    style: { background: T.card, border: T.cardBorder, boxShadow: T.cardShadow, borderRadius: 22, padding: 18, overflow: 'hidden' }
  }, platillo, aviso ? e("div", {
    role: aviso.error ? 'alert' : 'status',
    style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 13, borderRadius: 14, padding: '9px 14px', fontSize: 14, lineHeight: 1.4, fontWeight: 600, background: aviso.error ? cbColors.red100 : cbColors.ok50, color: aviso.error ? cbColors.red700 : cbColors.ok700 }
  }, e("span", { style: { minWidth: 0, overflowWrap: 'anywhere' } }, aviso.error || aviso.texto), aviso.error ? null : e("button", { type: 'button', onClick: deshacer, disabled: ocupado, style: { ...enlace, flexShrink: 0 } }, "Deshacer")) : null,
  e("div", {
    onClick: () => go('nutricion'),
    style: { borderTop: '1px solid ' + T.divider, marginTop: 16, paddingTop: 16, cursor: 'pointer' }
  }, e("div", { 'aria-hidden': true, style: { display: 'flex', gap: 6, marginBottom: 11 } }, orden.map(x => e("span", {
    key: x.m.id, style: { flex: 1, height: 8, borderRadius: 9999, background: x.marcada ? cbColors.ok600 : T.ringTrack }
  }))), e("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '2px 12px' } },
    e("b", { style: { fontSize: 16, color: T.text } }, 'Llevas ', lleva, ' de ', total, total === 1 ? ' comida' : ' comidas'),
    orbita ? null : e("span", { style: { fontSize: 14, color: T.textSoft } }, e("b", { style: { color: T.text } }, consumido.kcal), " de ", plan.kcal, " kcal")),
  toca && atras.length ? e("button", {
    type: 'button', onClick: ev => { ev.stopPropagation(); go('nutricion', atras[0].id); }, style: { ...enlace, display: 'block', fontWeight: 500, textAlign: 'left', color: T.textSoft, margin: '-4px 0 -6px' }
  }, 'Te falta marcar: ', atras.map(x => x.name).join(', ')) : null,
  orbita ? e("div", { style: { display: 'flex', alignItems: 'center', gap: 18, marginTop: 14 } }, orbita) : e("div", {
    style: { display: 'flex', gap: 10, marginTop: 14 }
  }, [['proteína', 'protein'], ['carbs', 'carbs'], ['grasa', 'fat']].map(([nombre, k]) => e("div", { key: k, style: { flex: '1 1 auto', display: 'flex', alignItems: 'center', gap: 8 } }, cbAnillo(consumido[k], plan[k], MACRO_COLORS[k], T.ringTrack, 26), e("span", {
    style: { fontSize: 15, lineHeight: 1.25, color: T.text }
  }, e("b", null, consumido[k], " g"), e("span", { style: { display: 'block', fontSize: 13, color: T.textSoft } }, nombre)))))));
}

function CHome({
  client,
  user,
  program,
  billing,
  go,
  refresh,
  theme
}) {
  const [billingBannerDismissed, setBillingBannerDismissed] = React.useState(false);
  // Aviso preventivo unos días antes de que venza el pago -- antes el
  // paciente solo se enteraba cuando ya quedaba bloqueada de golpe (ver
  // MembershipFrozenScreen). No se muestra si ya está congelada (eso ya
  // bloquea toda la app con su propia pantalla) ni si nunca se le configuró
  // facturación (billing null o sin next_due_date).
  const daysToDue = billing && billing.next_due_date && !billing.manual_freeze
    ? Math.round((new Date(billing.next_due_date + 'T12:00:00') - new Date(CB.TODAY + 'T12:00:00')) / 864e5)
    : null;
  const dueSoon = daysToDue !== null && daysToDue >= 0 && daysToDue <= 3;
  const [plan, setPlan] = React.useState(undefined);
  const [nutritionLogs, cargarLogs, logsListos] = useRegistroDeHoy(client.id);
  const [nutritionStreak, setNutritionStreak] = React.useState(0);
  const [newBadge, setNewBadge] = React.useState(null);
  React.useEffect(() => {
    window.CBS.getNutritionStreak(client.id).then(streak => {
      setNutritionStreak(streak);
      const keys = [];
      if (streak >= 7) keys.push('nutrition_streak_7');
      if (streak >= 30) keys.push('nutrition_streak_30');
      if (streak >= 50) keys.push('nutrition_streak_50');
      if (streak >= 100) keys.push('nutrition_streak_100');
      keys.forEach(key => window.CBS.awardBadge(client.id, key).then(res => {
        if (res.isNew) setNewBadge(key);
      }));
    });
  }, [client.id, nutritionLogs]);
  const [weights, setWeights] = React.useState([]);
  const loadWeights = () => window.CBS.listWeights(client.id, 30).then(setWeights);
  React.useEffect(() => {
    loadWeights();
  }, [client.id]);
  const lastW = weights[weights.length - 1];
  const todayW = lastW && lastW.date === CB.TODAY ? lastW : null;
  const [w, setW] = React.useState('');
  const [habitAssigns, setHabitAssigns] = React.useState([]);
  const [habitLogs, setHabitLogs] = React.useState([]);
  const [todosCk, setTodosCk] = React.useState(null); // null = todavía no se sabe
  const checkins = todosCk && todosCk.filter(c => c.actual); // los de este bloque
  // La última respuesta del coach va arriba hasta que toque "Entendido"; si el coach la cambia, vuelve a salir.
  const [vista, setVista] = React.useState(0);
  const respuesta = React.useMemo(() => {
    const c = (todosCk || []).filter(x => x.status === 'reviewed' && x.reviewed_at).sort((a, b) => a.reviewed_at < b.reviewed_at ? 1 : -1)[0], r = c && cbRespuestaCoach(c);
    if (!r || !r.texto && !r.ajustes.length || Date.now() - new Date(c.reviewed_at) >= 10 * 864e5) return null;
    try { return localStorage.getItem('cb_respuesta_' + c.id) === c.reviewed_at ? null : c; } catch (e) { return vista ? null : c; }
  }, [todosCk, vista]);
  const entendido = () => { try { localStorage.setItem('cb_respuesta_' + respuesta.id, respuesta.reviewed_at); } catch (e) {} setVista(n => n + 1); };
  const [showCheckin, setShowCheckin] = React.useState(false);
  // El check-in vencido se avisa en la tarjeta de avisos (con "Llenar"); no bloquea nada más.
  const [showReadiness, setShowReadiness] = React.useState(false);
  const [readinessToday, setReadinessToday] = React.useState(undefined);
  React.useEffect(() => {
    window.CBS.getTodayReadiness(client.id).then(setReadinessToday);
  }, [client.id]);
  const [pendingSession, setPendingSession] = React.useState(null);
  React.useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem('cb_active_session_' + client.id) || 'null');
      const fresh = s && s.savedAt && Date.now() - s.savedAt < 3 * 60 * 60 * 1000;
      setPendingSession(fresh ? s : null);
    } catch (e) {
      setPendingSession(null);
    }
  }, [client.id]);
  const pendingDayName = (() => {
    if (!pendingSession || !program || !program.weeks) return null;
    const wk = program.weeks.find(x => x.week === pendingSession.weekIdx);
    const day = wk && wk.days.find(d => d.id === pendingSession.dayId);
    return day ? day.name : null;
  })();
  // "Empezar" abre la sesión de una vez; antes dejaba en la lista y había que tocar otro botón.
  const [porEmpezar, setPorEmpezar] = React.useState(null);
  const abrirSesion = day => {
    try { localStorage.setItem('cb_active_session_' + client.id, JSON.stringify({ dayId: day.id, weekIdx: curWeek, savedAt: Date.now() })); } catch (e) {}
    go('entreno');
  };
  const empezar = async day => {
    if (readinessToday || isSportDayCB(day) || (await yaContesto(readinessToday, client.id))) return abrirSesion(day);
    setPorEmpezar(day);
    setShowReadiness(true);
  };
  const loadHabits = () => {
    window.CBS.listAssignedHabits(client.id).then(setHabitAssigns);
    window.CBS.listHabitLogs(client.id, CB.addDays(CB.TODAY, -6)).then(setHabitLogs);
  };
  const loadCheckins = () => window.CBS.listCheckins(client.id).then(setTodosCk);
  React.useEffect(() => {
    loadHabits();
    loadCheckins();
    window.CBS.getActiveNutritionPlan(client.id).then(p => setPlan(p || null));
    cargarLogs();
  }, [client.id]);
  const lastCheckin = checkins && checkins[0];
  const daysSinceCheckin = lastCheckin ? Math.floor((new Date(CB.TODAY) - new Date(lastCheckin.created_at.slice(0, 10))) / 864e5) : null;
  // Sin check-ins previos (paciente nuevo o bloque recién iniciado) no se le "pasó" nada: se
  // pide hasta que lleve 6 días con su plan. Las fechas ISO se comparan bien como texto.
  const startRef = [client.startDate, program && program.startDate].filter(Boolean).sort().pop();
  const daysSinceStart = startRef ? Math.floor((new Date(CB.TODAY) - new Date(startRef.slice(0, 10))) / 864e5) : 99;
  const checkinDue = checkins === null ? false : lastCheckin ? daysSinceCheckin >= 6 : !!(plan || program) && daysSinceStart >= 6;
  let adherence = null;
  if (habitAssigns.length) {
    let ok = 0,
      total = 0;
    for (let i = 0; i < 7; i++) {
      const date = CB.addDays(CB.TODAY, -i);
      habitAssigns.forEach(a => {
        total += 1;
        const log = habitLogs.find(l => l.habit_assignment_id === a.id && l.date === date);
        if (log && (a.habit.type === 'numeric' ? log.value >= a.habit.target : log.done)) ok += 1;
      });
    }
    adherence = total ? Math.round(ok / total * 100) : null;
  }

  // sesión de hoy: siguiente no registrada de la semana actual
  const curWeek = program && program.weeks.length ? Math.min(Math.max(1, Math.floor((new Date(CB.TODAY) - new Date(program.startDate)) / 6048e5) + 1), program.weeksTotal) : null;
  const toca = program && program.weeks.length ? queToca(program, program.weeks.find(w2 => w2.week === curWeek)) : null;
  // "Semana completada" solo si de verdad había sesiones esta semana y todas están registradas
  // (antes salía también sin programa o en pacientes de solo nutrición).
  const curWeekDays = program && program.weeks.length ? (program.weeks.find(w2 => w2.week === curWeek) || { days: [] }).days : [];
  const weekCompleted = curWeekDays.length > 0 && curWeekDays.every(d => d.done);
  // Un solo botón rojo en Hoy: el de entrenar, cuando hay una sesión para hoy o una pendiente.
  const entrenoPrincipal = !!toca && (!weekCompleted || toca.hechas.some(d => d.abierta)) && String(program.startDate || '').slice(0, 10) <= CB.TODAY && (toca.hoy.length > 0 || toca.hechas.some(d => d.abierta) || toca.atras.length > 0 && !toca.hechas.length);
  const [trainingStreak, setTrainingStreak] = React.useState(0);
  const [olvidada, setOlvidada] = React.useState(null);
  React.useEffect(() => {
    if (!program || !program.weeks.length || !curWeek) return;
    window.CBS.listWorkoutLogs(program.id).then(logs => {
      setOlvidada(logs.find(l => {
        if (l.session_rpe != null || l.date >= CB.TODAY || l.date < CB.addDays(CB.TODAY, -2) || !l.sets.some(x => x.reps != null)) return false;
        try { return !localStorage.getItem('cb_olvido_' + l.id); } catch (e) { return true; }
      }) || null);
      const sessionsByWeek = {};
      logs.forEach(l => {
        if (l.week_number != null) sessionsByWeek[l.week_number] = (sessionsByWeek[l.week_number] || 0) + 1;
      });
      // Solo cuentan semanas ya completadas (no la actual, que sigue en curso)
      let streak = 0;
      for (let w = curWeek - 1; w >= 1; w--) {
        if ((sessionsByWeek[w] || 0) >= program.daysPerWeek) streak += 1;else break;
      }
      setTrainingStreak(streak);
      const keys = [];
      if (streak >= 4) keys.push('training_streak_4');
      if (streak >= 12) keys.push('training_streak_12');
      keys.forEach(key => window.CBS.awardBadge(client.id, key).then(res => {
        if (res.isNew) setNewBadge(key);
      }));
      // Primera vez que algún ejercicio supera su propio 1RM estimado inicial → primer PR
      const sortedAsc = [...logs].sort((a, b) => new Date(a.date) - new Date(b.date));
      const firstE1rm = {};
      let hasPR = false;
      sortedAsc.forEach(l => (l.sets || []).forEach(s => {
        if (s.weight_kg != null && s.reps != null) {
          const e1rm = s.weight_kg * (1 + s.reps / 30);
          if (firstE1rm[s.exercise_id] == null) firstE1rm[s.exercise_id] = e1rm;else if (e1rm > firstE1rm[s.exercise_id]) hasPR = true;
        }
      }));
      if (hasPR) window.CBS.awardBadge(client.id, 'first_pr').then(res => {
        if (res.isNew) setNewBadge('first_pr');
      });
    });
  }, [program && program.id, curWeek]);
  const [weightError, setWeightError] = React.useState('');
  const saveWeight = () => {
    const v = parseFloat(w);
    if (!v) return;
    setWeightError('');
    window.CBS.logWeight(client.id, client.coach_id, CB.TODAY, parseFloat(v)).then(res => {
      if (res && res.error) { setWeightError('No se pudo guardar tu peso. Intenta de nuevo.'); return; }
      setW('');
      loadWeights();
      refresh();
    });
  };
  const consumed = nutritionLogs.reduce((a, l) => ({
    kcal: a.kcal + (l.kcal || 0),
    protein: a.protein + (l.protein || 0),
    carbs: a.carbs + (l.carbs || 0),
    fat: a.fat + (l.fat || 0)
  }), {
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });
  const T = theme === 'dark' ? {
    card: cbColors.cardBg,
    cardBorder: cbColors.cardBorder,
    cardShadow: 'none',
    text: '#F4F4F5',
    textSoft: '#B4B4BB',
    icon: cbColors.emerald700,
    link: cbColors.emerald700,
    warn: '#FBBF24',
    ringTrack: 'rgba(255,255,255,0.10)',
    kcalGradFrom: cbColors.emerald300,
    kcalGradTo: cbColors.emerald500,
    accent: '#F4F4F5',
    accentSoftText: '#E4E4E7',
    ctaTextMuted: '#C6C6CC',
    welcomeBg: 'rgba(255,255,255,0.06)',
    welcomeBorder: '1px solid rgba(255,255,255,0.14)',
    welcomeTitle: '#F4F4F5',
    welcomeText: '#D4D4D8',
    ctaBg: cbColors.cta,
    doneBg: 'rgba(52,211,153,0.08)',
    doneBorder: '1px solid rgba(52,211,153,0.18)',
    doneTitle: '#6EE7B7',
    doneText: '#B4B4BB',
    coachFbBg: 'rgba(139,92,246,0.12)',
    coachFbText: '#C4B5FD',
    divider: 'rgba(255,255,255,0.08)'
  } : {
    card: '#FFFFFF',
    cardBorder: '1px solid transparent',
    cardShadow: '0 6px 18px rgba(28,43,36,0.06)',
    text: '#18181B',
    textSoft: '#52525B',
    icon: cbColors.sel,
    link: cbColors.sel,
    warn: '#B45309',
    ringTrack: '#EDEDEF',
    kcalGradFrom: '#52525B',
    kcalGradTo: '#18181B',
    accent: '#18181B',
    accentSoftText: '#18181B',
    ctaTextMuted: '#D4D4D8',
    welcomeBg: cbColors.emerald50,
    welcomeBorder: '1px solid #E4E4E7',
    welcomeTitle: cbColors.emerald700,
    welcomeText: cbColors.emerald700,
    ctaBg: cbColors.emerald900,
    doneBg: cbColors.emerald50,
    doneBorder: '1px solid transparent',
    doneTitle: cbColors.emerald700,
    doneText: cbColors.zinc600,
    coachFbBg: cbColors.violet100,
    coachFbText: cbColors.zinc600,
    divider: cbColors.zinc100
  };
  const kcalR = 44,
    kcalC = 2 * Math.PI * kcalR;
  const pct = (value, target) => target ? Math.max(0, Math.min(1, value / target)) : 0;
  const macroMiniRow = (label, value, target, color) => /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'center', gap: 10 }
  }, cbAnillo(value, target, color, T.ringTrack, 28), /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 15, color: T.text }
  }, /*#__PURE__*/React.createElement("strong", { style: { fontWeight: 700 } }, value, " g"), " ", /*#__PURE__*/React.createElement("span", { style: { color: T.textSoft } }, label)));
  // Los números del día en grande: cuando el plan no trae comidas, y siempre en Constelación, que tiene su órbita.
  const numeros = plan ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/(cbActiveStyle === 'constelacion' ? /*#__PURE__*/React.createElement("div", { className: 'morbit-wrap' },
    /*#__PURE__*/React.createElement("div", { className: 'morbit-guide r1' }),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-guide r2' }),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-guide r3' }),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-ring r1' }, /*#__PURE__*/React.createElement("span", { className: 'sat' })),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-ring r2' }, /*#__PURE__*/React.createElement("span", { className: 'sat' })),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-ring r3' }, /*#__PURE__*/React.createElement("span", { className: 'sat' })),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-nucleus' },
      /*#__PURE__*/React.createElement("span", { className: 'n' }, consumed.kcal),
      /*#__PURE__*/React.createElement("span", { className: 'u' }, "KCAL")
    )
  ) : /*#__PURE__*/React.createElement("svg", { width: 124, height: 124, viewBox: "0 0 108 108", style: { flexShrink: 0 } }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("linearGradient", {
    id: "chomeKcalGrad", x1: "0", y1: "0", x2: "1", y2: "1"
  }, /*#__PURE__*/React.createElement("stop", { offset: "0%", stopColor: T.kcalGradFrom }), /*#__PURE__*/React.createElement("stop", { offset: "100%", stopColor: T.kcalGradTo }))), /*#__PURE__*/React.createElement("circle", {
    cx: 54, cy: 54, r: kcalR, fill: "none", stroke: T.ringTrack, strokeWidth: 10
  }), /*#__PURE__*/React.createElement("circle", {
    cx: 54, cy: 54, r: kcalR, fill: "none", stroke: "url(#chomeKcalGrad)", strokeWidth: 10, strokeLinecap: "round",
    strokeDasharray: kcalC, strokeDashoffset: kcalC * (1 - pct(consumed.kcal, plan.kcal)),
    transform: "rotate(-90 54 54)"
  }), /*#__PURE__*/React.createElement("text", {
    x: 54, y: 52, textAnchor: "middle", fontSize: 23, fontWeight: 800, fill: T.text
  }, consumed.kcal), /*#__PURE__*/React.createElement("text", {
    x: 54, y: 66, textAnchor: "middle", fontSize: 11.5, fill: T.textSoft
  }, "de ", plan.kcal, " kcal"))), /*#__PURE__*/React.createElement("div", {
    style: { flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }
  }, macroMiniRow('proteína', consumed.protein, plan.protein, MACRO_COLORS.protein), macroMiniRow('carbs', consumed.carbs, plan.carbs, MACRO_COLORS.carbs), macroMiniRow('grasa', consumed.fat, plan.fat, MACRO_COLORS.fat))) : null;
  const soloNumeros = /*#__PURE__*/React.createElement("div", {
    onClick: () => go('nutricion'),
    className: 'cb-card',
    style: {
      background: T.card, border: T.cardBorder, boxShadow: T.cardShadow, borderRadius: 22,
      padding: '20px 18px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 18
    }
  }, numeros);
  const nutritionHero = !plan || !logsListos ? null : plan.meals.length ? /*#__PURE__*/React.createElement(ComidaDeHoy, {
    client, plan, logs: nutritionLogs, cargarLogs, consumido: consumed, orbita: cbActiveStyle === 'constelacion' ? numeros : null,
    numeros: soloNumeros, principal: !pendingSession && !entrenoPrincipal, go, T
  }) : soloNumeros;
  const e = React.createElement;
  const cardStyle = { background: T.card, border: T.cardBorder, boxShadow: T.cardShadow, borderRadius: 22, padding: 18 };
  const firstName = user.name.split(' ')[0];
  const titleRow = (icon, text, right) => e("div", {
    style: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }
  }, e(CbIcon, { name: icon, color: T.icon }), e("h3", {
    style: { flex: 1, margin: 0, fontSize: 17, fontWeight: 700, color: T.text }
  }, text), right || null);
  // Renglón de la tarjeta de avisos: icono, texto y (si aplica) una acción a la derecha.
  const noticeRow = ({ key, icon, title, sub, action, onAction, onRow, tone }) => e("div", {
    key,
    onClick: onRow,
    style: { display: 'flex', alignItems: 'center', gap: 12, minHeight: 52, padding: '10px 0', cursor: onRow ? 'pointer' : 'default' }
  }, e(CbIcon, { name: icon, color: tone || T.icon }), e("div", { style: { flex: 1, minWidth: 0 } }, e("div", {
    style: { fontSize: 15, fontWeight: 700, color: T.text, lineHeight: 1.3 }
  }, title), sub ? e("div", { style: { fontSize: 13.5, color: T.textSoft, lineHeight: 1.35, marginTop: 2 } }, sub) : null), action ? e("button", {
    onClick: ev => { ev.stopPropagation(); onAction(); },
    style: { border: 'none', background: 'none', color: T.link, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', minHeight: 44, padding: '0 0 0 8px', flexShrink: 0 }
  }, action) : null);
  const notices = [
    dueSoon && !billingBannerDismissed ? noticeRow({
      key: 'pago', icon: 'pago', tone: T.warn,
      title: daysToDue === 0 ? 'Tu pago vence hoy' : daysToDue === 1 ? 'Tu pago vence mañana' : 'Tu pago vence en ' + daysToDue + ' días',
      sub: 'Ponte al día con tu coach para que tu acceso no se interrumpa.',
      action: 'Entendido', onAction: () => setBillingBannerDismissed(true)
    }) : null,
    noticeRow({
      key: 'checkin', icon: 'checkin', tone: checkinDue ? T.warn : null, onRow: () => setShowCheckin(true),
      title: 'Check-in semanal',
      sub: checkinDue ? lastCheckin ? 'Se te pasó el de la semana pasada' : 'Te toca contarle a tu coach cómo te fue' : lastCheckin ? 'Ya enviaste el de esta semana. Toca para enviar otro.' : 'Al terminar tu primera semana, cuéntale a tu coach cómo te fue.',
      action: checkinDue ? 'Llenar' : null, onAction: () => setShowCheckin(true)
    }),
    nutritionStreak > 0 ? noticeRow({
      key: 'racha', icon: 'racha', onRow: () => go('nutricion'),
      title: nutritionStreak === 1 ? '1 día registrando tu nutrición' : nutritionStreak + ' días seguidos registrando tu nutrición'
    }) : null,
    trainingStreak > 0 ? noticeRow({
      key: 'rachaEntreno', icon: 'trofeo',
      title: trainingStreak === 1 ? '1 semana cumpliendo tu entrenamiento' : trainingStreak + ' semanas seguidas cumpliendo tu entrenamiento'
    }) : null
  ].filter(Boolean);
  const ctaCard = (label, title, sub, buttons, onClick, extra) => e("div", {
    onClick,
    style: { background: T.ctaBg, color: '#fff', borderRadius: 22, padding: 20, cursor: onClick ? 'pointer' : 'default' }
  }, e("div", { style: { fontSize: 14, color: T.ctaTextMuted } }, label), e("div", {
    style: { fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2, marginTop: 2 }
  }, title), e("div", {
    style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14 }
  }, sub ? e("span", { style: { fontSize: 14, color: T.ctaTextMuted } }, sub) : null, buttons), extra || null);
  const ctaBtn = (text, onClick, quiet) => e("button", {
    key: text,
    onClick,
    style: { border: 'none', background: quiet ? 'transparent' : cbColors.marca, color: '#fff', borderRadius: 9999, minHeight: 44, padding: quiet ? '0 10px' : '0 24px', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }
  }, text);
  const resumenDe = d => { const m = d.estDurationMin ? ', unos ' + d.estDurationMin + ' min' : ''; return isSportDayCB(d) ? sportLabelCB(d) + m : d.exercises.length + (d.exercises.length === 1 ? ' ejercicio' : ' ejercicios') + m; };
  const abre = d => ev => { if (ev) ev.stopPropagation(); empezar(d); };
  const renglonCta = (texto, accion, d) => e("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.16)' } }, e("span", { style: { fontSize: 14, lineHeight: 1.4, color: T.ctaTextMuted } }, texto), accion ? e("button", { type: 'button', onClick: abre(d), style: { border: '1px solid rgba(255,255,255,0.35)', background: 'transparent', color: '#fff', borderRadius: 9999, minHeight: 44, padding: '0 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 } }, accion) : null);
  const sesionDeHoy = () => {
    const { hoy, atras, luego, hechas, cuando, sinDias } = toca, d = hoy[0];
    const pendiente = atras.length ? renglonCta('Te quedó pendiente ' + atras[0].name + ', del ' + DIAS_CB[atras[0].dayOfWeek] + (atras.length > 1 ? ', y ' + (atras.length - 1) + ' más' : '') + '.', 'Hacerla', atras[0]) : null;
    if ((program.startDate || '').slice(0, 10) > CB.TODAY && (d || luego[0] || atras[0])) { const p = [...atras, ...hoy, ...luego].sort((a, b) => a.dayIndex - b.dayIndex)[0]; return ctaCard('Tu programa empieza el ' + CB.fmtDate(program.startDate), p.name, resumenDe(p), ctaBtn('Empezar hoy', abre(p), true)); }
    if (d) return ctaCard(sinDias ? 'Sigue' : 'Hoy te toca', d.name, resumenDe(d), ctaBtn('Empezar', abre(d)), abre(d), pendiente || (hoy[1] ? renglonCta('Después: ' + hoy[1].name + (hoy[1].scheduledTime ? ', ' + String(hoy[1].scheduledTime).slice(0, 5) : '') + '.') : null));
    const media = hechas.find(x => x.abierta);
    if (media) return ctaCard('Te falta terminarla', media.name, 'Lo que anotaste está guardado.', ctaBtn('Continuar', abre(media)), abre(media), pendiente);
    if (hechas.length) return ctaCard('Hoy ya entrenaste', hechas[hechas.length - 1].name, atras.length ? null : luego[0] ? 'Sigue ' + luego[0].name + ', ' + cuando(luego[0]) + '.' : null, null, null, pendiente);
    if (atras.length) return ctaCard('Te quedó pendiente', atras[0].name, 'Era del ' + DIAS_CB[atras[0].dayOfWeek] + '. Hoy no tienes otra sesión.', ctaBtn('Empezar', abre(atras[0])), abre(atras[0]));
    return ctaCard('Hoy no tienes sesión', 'Descansa', 'Sigue ' + luego[0].name + ', ' + cuando(luego[0]) + '.', ctaBtn('Adelantarla', abre(luego[0]), true));
  };
  // Lo primero de la pantalla: retomar lo que quedó a medias, la sesión de hoy o la semana cumplida.
  const trainingCard = pendingSession ? ctaCard('Entrenamiento sin terminar', pendingDayName || 'Continúa donde te quedaste', null, e("div", {
    style: { display: 'flex', gap: 8 }
  }, ctaBtn('Continuar', () => go('entreno')), ctaBtn('Descartar', () => setPendingSession(null), true))) : toca && (!weekCompleted && (toca.hoy.length || toca.atras.length || toca.luego.length || toca.hechas.length) || toca.hechas.some(d => d.abierta)) ? sesionDeHoy() : weekCompleted ? e("div", {
    style: { background: T.doneBg, border: T.doneBorder, borderRadius: 22, padding: 18, display: 'flex', gap: 12, alignItems: 'center' }
  }, e(CbIcon, { name: 'trofeo', color: T.doneTitle }), e("div", null, e("div", { style: { fontSize: 17, fontWeight: 700, color: T.doneTitle } }, "Semana completada"), e("div", { style: { fontSize: 14, color: T.doneText, marginTop: 2 } }, "Ya registraste todas tus sesiones de esta semana."))) : null;
  const welcomeLine = (icon, content) => e("div", { style: { display: 'flex', gap: 10, alignItems: 'flex-start' } }, e(CbIcon, { name: icon, size: 20 }), e("span", null, content));
  const welcome = (() => {
    const svc = client.services || 'ambos';
    const show = svc === 'ambos' ? plan === null && !program : svc === 'nutricion' ? plan === null : !program;
    if (!show) return null;
    const que = svc === 'ambos' ? 'tu plan de nutrición y tu programa de entrenamiento' : svc === 'nutricion' ? 'tu plan de nutrición' : 'tu programa de entrenamiento';
    return e("div", {
      style: { background: T.welcomeBg, border: T.welcomeBorder, borderRadius: 22, padding: 18, color: T.welcomeText }
    }, e("div", { style: { fontSize: 17, fontWeight: 800, color: T.welcomeTitle, marginBottom: 6 } }, "¡Te damos la bienvenida a Corbella Balance!"), e("p", {
      style: { margin: '0 0 12px 0', fontSize: 14, lineHeight: 1.5 }
    }, "Tu coach está preparando ", que, ". Te aparecerá aquí en cuanto esté listo; no necesitas hacer nada más."), e("div", {
      style: { display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, lineHeight: 1.4 }
    }, welcomeLine('peso', "Mientras tanto, registra tu peso de hoy aquí abajo. Así tu coach parte de datos reales."), welcomeLine('mensaje', "¿Dudas? Escríbele a tu coach con el botón de mensajes de arriba."), welcomeLine('hoy', "Explora las secciones en la barra de abajo.")));
  })();
  return e("div", {
    style: { display: 'flex', flexDirection: 'column', gap: 14 },
    "data-screen-label": "Cliente · Hoy"
  }, e("div", { style: { padding: '4px 4px 0 4px' } }, e("h2", {
    style: { margin: 0, fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15, color: T.text }
  }, "Hola, ", firstName), e("div", {
    style: { color: T.textSoft, fontSize: 14, marginTop: 2 }
  }, new Date(CB.TODAY + 'T12:00:00').toLocaleDateString('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }), program ? ', semana ' + (curWeek || '—') + ' de tu bloque' : '')), welcome, respuesta ? e("section", {
    className: 'cb-card', "aria-label": 'Respuesta de tu coach',
    style: cardStyle
  }, titleRow('checkin', 'Tu coach respondió tu check-in'), e(RespuestaCoach, { c: respuesta, T }), e("button", {
    onClick: entendido,
    style: { width: '100%', minHeight: 44, marginTop: 14, borderRadius: 9999, border: '1px solid ' + cbColors.zinc300, background: 'transparent', color: T.text, fontSize: 15, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' }
  }, "Entendido")) : null, trainingCard, olvidada ? e(SesionOlvidada, { key: olvidada.id, log: olvidada, clientId: client.id, onListo: () => setOlvidada(null) }) : null, nutritionHero, e("div", {
    className: 'cb-card',
    style: { ...cardStyle, padding: '8px 18px' }
  }, notices.map((n, i) => e("div", { key: n.key, style: { borderTop: i ? '1px solid ' + T.divider : 'none' } }, n))), plan && plan.waterMl ? e(WaterTracker, {
    target: plan.waterMl
  }) : null, e("div", {
    className: 'cb-card',
    style: cardStyle
  }, titleRow('peso', 'Peso de hoy', todayW ? e(Badge, { tone: "success" }, "Registrado") : null), todayW ? e("div", {
    style: { display: 'flex', alignItems: 'baseline', gap: 8 }
  }, e("span", { style: { fontSize: 28, fontWeight: 800, color: T.text } }, todayW.weightKg, " kg"), weights.length > 7 ? e(Delta, {
    now: todayW.weightKg,
    prev: weights[weights.length - 8].weightKg,
    invert: true,
    unit: " kg"
  }) : null) : e("div", { style: { display: 'flex', gap: 8 } }, e(NumInput, {
    placeholder: "kg (ej. 88.4)",
    value: w,
    onChange: ev => setW(ev.target.value),
    step: "0.1"
  }), e(Btn, { onClick: saveWeight, style: { minHeight: 44, background: cbColors.sel } }, "Guardar")), weightError ? e("div", {
    style: { fontSize: 13, color: cbColors.red, marginTop: 6 }
  }, weightError) : null), e("div", {
    className: 'cb-card',
    style: cardStyle
  }, titleRow('habitos', 'Hábitos de hoy', adherence != null ? e(Badge, {
    tone: adherence >= 85 ? 'success' : adherence >= 65 ? 'warning' : 'error'
  }, adherence, "% semana") : null), e(CHabitToday, {
    client: client,
    assigns: habitAssigns,
    logs: habitLogs,
    onLogged: loadHabits
  })), checkins && checkins.length > 0 ? /*#__PURE__*/React.createElement("div", {
    className: 'cb-card',
    style: { background: T.card, border: T.cardBorder, boxShadow: T.cardShadow, borderRadius: 18, padding: 18 }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, /*#__PURE__*/React.createElement("span", { style: { color: T.text } }, "Mis check-ins anteriores")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, [...checkins].sort((a, b) => b.week_number - a.week_number).slice(0, 5).map(c => {
    const r = cbRespuestaCoach(c);
    return e("div", { key: c.id, style: { borderBottom: '1px solid ' + T.divider, paddingBottom: 10 } }, e("div", {
      style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }
    }, e("div", { style: { fontWeight: 600, fontSize: 14, color: T.text } }, "Semana ", c.week_number, e("span", { style: { fontWeight: 400, color: T.textSoft } }, ", ", CB.fmtDate(c.week_date))), e(Badge, {
      tone: c.status === 'reviewed' ? 'success' : 'warning'
    }, c.status === 'reviewed' ? 'Revisado' : 'Enviado')), r.texto || r.ajustes.length ? e("div", {
      style: { marginTop: 8, background: T.coachFbBg, borderRadius: 12, padding: '10px 12px' }
    }, e("div", { style: { fontSize: 13.5, fontWeight: 700, color: T.coachFbText, marginBottom: 6 } }, "Tu coach"), e(RespuestaCoach, { c, T })) : null);
  }))) : null, showCheckin ? /*#__PURE__*/React.createElement(CheckinSheet, {
    client: client,
    coachId: client.coach_id,
    nextWeekNumber: (checkins || []).length + 1,
    onClose: () => setShowCheckin(false),
    onSaved: () => {
      setShowCheckin(false);
      loadCheckins();
      loadWeights(); // el peso del check-in también es el de hoy
    }
  }) : null, newBadge ? /*#__PURE__*/React.createElement(BadgeUnlockedToast, {
    badgeKey: newBadge,
    onClose: () => setNewBadge(null)
  }) : null, showReadiness ? /*#__PURE__*/React.createElement(ReadinessModal, {
    patientId: client.id,
    coachId: client.coach_id,
    onClose: () => setShowReadiness(false),
    onDone: () => {
      setShowReadiness(false);
      window.CBS.getTodayReadiness(client.id).then(setReadinessToday);
      if (porEmpezar) abrirSesion(porEmpezar);else go('entreno');
    }
  }) : null);
}

/* ── Insignias / logros ── */
const BADGE_CATALOG = {
  nutrition_streak_7: { icon: 'racha', title: '7 días de racha', desc: 'Registraste tu nutrición 7 días seguidos.' },
  nutrition_streak_30: { icon: 'racha', title: '30 días de racha', desc: 'Registraste tu nutrición 30 días seguidos.' },
  nutrition_streak_50: { icon: 'racha', title: '50 días de racha', desc: 'Registraste tu nutrición 50 días seguidos.' },
  nutrition_streak_100: { icon: 'racha', title: '100 días de racha', desc: 'Registraste tu nutrición 100 días seguidos.' },
  training_streak_4: { icon: 'entreno', title: '4 semanas cumplidas', desc: 'Completaste tu entrenamiento 4 semanas seguidas.' },
  training_streak_12: { icon: 'entreno', title: '12 semanas cumplidas', desc: 'Completaste tu entrenamiento 12 semanas seguidas.' },
  first_pr: { icon: 'trofeo', title: 'Primer récord', desc: 'Superaste tu propia marca en un ejercicio por primera vez.' }
};
function BadgeUnlockedToast({
  badgeKey,
  onClose
}) {
  const b = BADGE_CATALOG[badgeKey];
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    const raf = requestAnimationFrame(() => setShow(true));
    const t = setTimeout(onClose, 5000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, []);
  if (!b) return null;
  return /*#__PURE__*/React.createElement("div", {
    onClick: onClose,
    style: {
      position: 'fixed',
      top: 16,
      left: 16,
      right: 16,
      zIndex: 1100,
      background: '#18181B',
      color: '#fff',
      borderRadius: 14,
      padding: '14px 16px',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
      cursor: 'pointer',
      transition: 'transform .4s cubic-bezier(.34,1.56,.64,1), opacity .3s ease',
      transform: show ? 'translateY(0) scale(1)' : 'translateY(-24px) scale(0.92)',
      opacity: show ? 1 : 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 30
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: b.icon, size: 28, color: '#6EE7B7' })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 14
    }
  }, "\xA1Insignia desbloqueada!"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      opacity: 0.85
    }
  }, b.title)));
}
function BadgesGallery({
  patientId
}) {
  const [earned, setEarned] = React.useState(null);
  React.useEffect(() => {
    window.CBS.listBadges(patientId).then(setEarned);
  }, [patientId]);
  if (earned === null) return null;
  const earnedKeys = new Set(earned.map(b => b.badge_key));
  const e = React.createElement;
  return e(Card, { pad: 18, style: { borderRadius: 22 } }, e("h3", {
    style: { margin: '0 0 14px', fontSize: 17, fontWeight: 700 }
  }, "Insignias"), e("div", {
    style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px 10px' }
  }, Object.entries(BADGE_CATALOG).map(([key, b]) => {
    const has = earnedKeys.has(key);
    return e("div", {
      key: key,
      title: b.desc,
      style: { textAlign: 'center', fontSize: 14, lineHeight: 1.25, fontWeight: has ? 700 : 500, color: has ? cbColors.zinc900 : cbColors.zinc600 }
    }, e("div", {
      style: { width: 62, height: 62, boxSizing: 'border-box', borderRadius: 9999, margin: '0 auto 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: has ? '#18181B' : 'transparent', color: has ? '#fff' : cbColors.zinc600, border: has ? 'none' : '2px dashed ' + cbColors.zinc300 }
    }, e(CbIcon, { name: b.icon, size: 28 })), b.title, has ? null : e("span", { style: { display: 'block', fontSize: 13, fontWeight: 500 } }, "Por lograr"));
  })));
}

/* ── Duración de la sesión, medida con HORAS guardadas y no con un contador: aguanta pantalla
   bloqueada, app cerrada y falta de señal. q = terminó el cuestionario, a = primera serie marcada,
   b = última, partido = la siguió horas después. Los minutos de aquí son propuesta, por validar. ── */
const RELOJ = { calentar: 15, olvido: 30, juntas: 10 };
const relojKey = (clientId, dayId, week) => 'cb_reloj_' + clientId + '_' + dayId + '_' + week;
function leerReloj(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') || {}; } catch (e) { return {}; }
}
function relojInicio(rj, ahora) {
  if (rj.q && ((rj.a || ahora) - rj.q) / 6e4 <= RELOJ.calentar) return rj.q;
  return rj.a || null;
}
function medirSesion(rj, fin) {
  if (!rj.a) return { m: null, t: '¿Cuánto duró, más o menos?' };
  if (rj.partido) return { m: null, t: 'La hiciste en dos partes, así que no se pudo medir. ¿Cuánto duró en total?' };
  if ((rj.b - rj.a) / 6e4 < RELOJ.juntas) return { m: null, t: 'Anotaste las series casi juntas, así que no se pudo medir. ¿Cuánto duró?' };
  const ini = relojInicio(rj, fin), tarde = (fin - rj.b) / 6e4 > RELOJ.olvido;
  return {
    m: Math.max(1, Math.round(((tarde ? rj.b : fin) - ini) / 6e4)),
    t: tarde ? 'Parece que se te olvidó terminar. Contamos hasta tu última serie. ¿Está bien?' : ini === rj.q ? 'Contada desde tu cuestionario. Corrígela si hace falta.' : 'Contada desde tu primera serie. Corrígela si hace falta.'
  };
}
function RelojSesion({ desde }) {
  const [, tic] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => tic(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const x = Math.max(0, Math.floor((Date.now() - desde) / 1000)), z = n => String(n).padStart(2, '0');
  return React.createElement("span", {
    role: 'timer', 'aria-label': 'Tiempo de la sesión',
    style: { marginLeft: 'auto', flexShrink: 0, fontSize: 14, fontWeight: 600, color: cbColors.zinc600, fontVariantNumeric: 'tabular-nums', border: '1px solid ' + cbColors.zinc200, borderRadius: 9999, padding: '3px 11px' }
  }, (x >= 3600 ? Math.floor(x / 3600) + ':' : '') + z(Math.floor(x / 60) % 60) + ':' + z(x % 60));
}
const RPE_PALABRA = ['', 'muy, muy suave', 'suave', 'moderada', 'algo dura', 'dura', 'dura', 'muy dura', 'muy dura', 'casi al máximo', 'al máximo'];
const cbOpcion = on => ({ minHeight: 44, padding: '0 12px', borderRadius: 12, border: '2px solid ' + (on ? cbColors.sel : cbColors.zinc200), background: on ? cbColors.sel : 'transparent', color: on ? '#fff' : cbColors.zinc700, fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
function RpeBotones({ value, onChange }) {
  const v = parseFloat(value) || 0, e = React.createElement;
  return e("div", null, e("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 6 } },
    e("span", { style: { fontSize: 14, fontWeight: 700 } }, "¿Qué tan dura fue la sesión?"),
    e("span", { style: { fontSize: 13, color: cbColors.zinc600 } }, v ? String(v).replace('.5', ' y medio') + ', ' + RPE_PALABRA[Math.min(10, Math.floor(v))] : 'RPE 1 a 10')),
  e("div", { role: 'radiogroup', 'aria-label': 'RPE de la sesión', style: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 } }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => e("button", {
    key: n, type: 'button', role: 'radio', 'aria-checked': Math.floor(v) === n, 'aria-label': 'RPE ' + n + ', ' + RPE_PALABRA[n], onClick: () => onChange(n), style: { ...cbOpcion(Math.floor(v) === n), padding: 0 }
  }, n))),
  v >= 1 && v < 10 ? e("button", { type: 'button', 'aria-pressed': v % 1 !== 0, onClick: () => onChange(v % 1 ? Math.floor(v) : v + 0.5), style: { ...cbOpcion(v % 1 !== 0), marginTop: 6, fontSize: 14 } }, "y medio") : null);
}
function DuracionBotones({ value, texto, preguntar, onChange }) {
  const e = React.createElement, n = parseFloat(value) || 0;
  return e("div", null, e("div", { style: { fontSize: 14, fontWeight: 700 } }, "Duración"), e("div", { style: { fontSize: 13, color: cbColors.zinc600, margin: '2px 0 8px' } }, texto),
    preguntar ? e("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 } }, [30, 45, 60, 75, 90].map(x => e("button", { key: x, type: 'button', 'aria-pressed': n === x, onClick: () => onChange(x), style: { ...cbOpcion(n === x), fontSize: 14 } }, x + ' min'))) : null,
    e("div", { style: { display: 'grid', gridTemplateColumns: '56px 1fr 56px', gap: 8, alignItems: 'center' } },
      e("button", { type: 'button', 'aria-label': '5 minutos menos', disabled: n <= 5, onClick: () => onChange(Math.max(1, n - 5)), style: { ...cbOpcion(false), padding: 0 } }, "−5"),
      e(NumInput, { value, 'aria-label': 'Duración en minutos', placeholder: 'min', onChange: ev => onChange(ev.target.value) }),
      e("button", { type: 'button', 'aria-label': '5 minutos más', onClick: () => onChange(n + 5), style: { ...cbOpcion(false), padding: 0 } }, "+5")));
}
/* Ayer entrenó y no puso el RPE: se le pregunta una vez. Si no se acuerda, queda como hueco. */
function SesionOlvidada({ log, clientId, onListo }) {
  const e = React.createElement;
  const rj = leerReloj(relojKey(clientId, log.program_day_id, log.week_number));
  const med = medirSesion(rj, rj.b || 0);
  const [rpe, setRpe] = React.useState('');
  const [min, setMin] = React.useState(med.m || '');
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const cerrar = () => {
    try { localStorage.setItem('cb_olvido_' + log.id, '1'); } catch (x) {}
    onListo();
  };
  const guardar = () => {
    setBusy(true);
    window.CBS.completarSesion(log.id, rpe, min).then(res => {
      setBusy(false);
      if (res.error) setErr('No se pudo guardar. Revisa tu señal e intenta de nuevo.');else cerrar();
    });
  };
  const falta = !rpe || !(parseFloat(min) > 0);
  return e(Card, { pad: 16 }, e("div", { style: { fontSize: 17, fontWeight: 700, marginBottom: 4 } }, "Te faltó cerrar tu sesión"),
    e("div", { style: { fontSize: 14, color: cbColors.zinc600, marginBottom: 14 } }, log.dayName || 'Entrenamiento', ", ", CB.fmtDate(log.date), ". Tus series están guardadas."),
    e(RpeBotones, { value: rpe, onChange: setRpe }), e("div", { style: { height: 14 } }),
    e(DuracionBotones, { value: min, texto: med.m ? 'Contada hasta tu última serie. Corrígela si hace falta.' : '¿Cuánto duró, más o menos?', preguntar: !med.m, onChange: setMin }),
    err ? e("div", { style: { fontSize: 13.5, color: cbColors.red, marginTop: 10 } }, err) : null,
    e(Btn, { onClick: guardar, disabled: falta || busy, style: { width: '100%', justifyContent: 'center', minHeight: 50, marginTop: 14, background: cbColors.marca, opacity: falta ? 0.55 : 1 } }, busy ? 'Guardando…' : 'Completar'),
    e(Btn, { variant: 'outline', onClick: cerrar, style: { width: '100%', justifyContent: 'center', minHeight: 46, marginTop: 8 } }, "No me acuerdo"));
}

/* ── Cuestionario de preparación (pre-sesión) ── */
const READINESS_ITEMS = [
  { key: 'sleep', label: 'Calidad de sueño', lo: 'Dormí muy mal', hi: 'Dormí excelente' },
  { key: 'energy', label: 'Energía / fatiga', lo: 'Muy agotado', hi: 'Mucha energía' },
  { key: 'soreness', label: 'Dolor muscular', lo: 'Mucho dolor', hi: 'Sin dolor' },
  { key: 'nutrition', label: 'Alimentación de hoy', lo: 'Comí mal', hi: 'Comí bien' },
  { key: 'mood', label: 'Ánimo / estrés', lo: 'Estresado, mal', hi: 'Tranquilo, bien' }
];
const READINESS_COLORS = ['#EF4444', '#F97316', '#F59E0B', '#84CC16', '#10B981'];
const READINESS_RESULTS = {
  optimo: {
    label: 'Día óptimo',
    color: '#10B981',
    text: 'Buen día para entrenar. Haz tu sesión como está programada.'
  },
  normal: {
    label: 'Normal',
    color: '#F59E0B',
    text: 'Todo en orden. Entrena tu sesión tal como está programada.'
  },
  reducido: {
    label: 'Reducido',
    color: '#F97316',
    text: 'Vienes con poca energía. Ve con calma y no llegues al límite.'
  },
  muy_bajo: {
    label: 'Muy bajo',
    color: '#EF4444',
    text: 'Tu cuerpo pide descanso. Mejor no entrenes fuerza hoy — considera una caminata suave o movilidad, y avísale a tu coach.'
  }
};
function ReadinessModal({
  patientId,
  coachId,
  onClose,
  onDone
}) {
  const [answers, setAnswers] = React.useState({}); // vacío: un valor inicial se guardaba como respuesta real
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState(null);
  const [enTelefono, setEnTelefono] = React.useState(false);
  const setVal = (key, v) => setAnswers(a => ({ ...a, [key]: v }));
  const missing = READINESS_ITEMS.filter(item => !answers[item.key]).length;
  const submit = () => {
    if (missing || busy) return;
    setBusy(true);
    window.CBS.submitReadinessCheck(patientId, coachId, answers).then(res => {
      setBusy(false);
      if (res.error) {
        // Ya contestado hoy: el cuestionario no debe impedir entrenar.
        if (/duplicate key/i.test(res.error)) {
          onDone();
          return;
        }
        alert('No se pudo guardar: ' + res.error);
        if (/en este teléfono/.test(res.error)) onDone(); // sin señal y sin espacio: que al menos pueda entrenar
        return;
      }
      try { localStorage.setItem('cb_readiness_at_' + patientId, String(Date.now())); } catch (e) {}
      // Solo el nivel muy bajo se detiene a avisar; los demás se leen dentro de la sesión.
      if (res.level !== 'muy_bajo') { onDone(); return; }
      setEnTelefono(!!res.queuedOffline);
      setResult(res.level);
    });
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center',
      zIndex: 1000
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: 'cb-card',
    style: {
      background: cbColors.modalBg,
      color: cbColors.zinc900,
      borderRadius: '20px 20px 0 0',
      padding: 20,
      width: '100%',
      maxWidth: 480,
      maxHeight: '88vh',
      overflowY: 'auto'
    }
  }, !result ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 18,
      marginBottom: 4
    }
  }, "Cuestionario de preparación"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc500,
      marginBottom: 18
    }
  }, "Antes de entrenar, cuéntanos cómo te sientes hoy — toma 30 segundos."), READINESS_ITEMS.map(item => {
    const v = answers[item.key];
    return /*#__PURE__*/React.createElement("div", {
      key: item.key,
      style: {
        marginBottom: 22
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        fontSize: 13.5
      }
    }, item.label)), /*#__PURE__*/React.createElement("div", {
      role: 'radiogroup',
      'aria-label': item.label,
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: 6
      }
    }, [1, 2, 3, 4, 5].map(n => /*#__PURE__*/React.createElement("button", {
      key: n,
      type: 'button',
      role: 'radio',
      'aria-checked': v === n,
      onClick: () => setVal(item.key, n),
      style: {
        minHeight: 44,
        borderRadius: 12,
        border: '2px solid ' + (v === n ? READINESS_COLORS[n - 1] : cbColors.zinc200),
        background: v === n ? READINESS_COLORS[n - 1] : 'transparent',
        color: v === n ? '#18181B' : cbColors.zinc700,
        fontSize: 16,
        fontWeight: 700,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, n))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 13,
        color: cbColors.zinc400,
        marginTop: 4
      }
    }, /*#__PURE__*/React.createElement("span", null, item.lo), /*#__PURE__*/React.createElement("span", null, item.hi)));
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      flex: 1,
      padding: '12px',
      borderRadius: 12,
      border: '1px solid ' + cbColors.zinc200,
      background: 'transparent',
      color: cbColors.zinc700,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "Cancelar"), /*#__PURE__*/React.createElement("button", {
    onClick: submit,
    disabled: busy || missing > 0,
    style: {
      opacity: missing ? 0.55 : 1,
      flex: 2,
      padding: '12px',
      borderRadius: 12,
      border: 'none',
      background: cbColors.marca,
      color: '#fff',
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, busy ? 'Guardando…' : missing ? missing === 1 ? 'Falta 1 respuesta' : 'Faltan ' + missing + ' respuestas' : 'Continuar'))) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '8px 0 20px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 40,
      marginBottom: 8
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'alerta', size: 40, color: READINESS_RESULTS[result].color, style: { margin: '0 auto' } })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 18,
      color: READINESS_RESULTS[result].color,
      marginBottom: 10
    }
  }, READINESS_RESULTS[result].label), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      color: cbColors.zinc600,
      lineHeight: 1.5
    }
  }, READINESS_RESULTS[result].text), enTelefono ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13.5,
      color: cbColors.amber700,
      fontWeight: 600,
      marginTop: 12
    }
  }, "Guardado en tu teléfono. Se enviará solo cuando tengas señal.") : null), /*#__PURE__*/React.createElement("button", {
    onClick: onDone,
    style: {
      width: '100%',
      padding: '13px',
      borderRadius: 12,
      border: 'none',
      background: cbColors.marca,
      color: '#fff',
      fontWeight: 700,
      cursor: 'pointer',
      fontSize: 14.5
    }
  }, "Comenzar mi entrenamiento →"))));
}

/* ── Hábitos ── */
function CHabitToday({
  client,
  assigns,
  logs,
  onLogged
}) {
  const today = a => logs.find(l => l.habit_assignment_id === a.id && l.date === CB.TODAY);
  const toggle = (assign, habit) => {
    const log = today(assign);
    window.CBS.logHabit(assign.id, client.id, client.coach_id, CB.TODAY, {
      done: !(log && log.done),
      value: null
    }).then(onLogged);
  };
  const setVal = (assign, v) => {
    window.CBS.logHabit(assign.id, client.id, client.coach_id, CB.TODAY, {
      value: parseFloat(v) || 0,
      done: null
    }).then(onLogged);
  };
  if (!assigns.length) return /*#__PURE__*/React.createElement(Empty, {
    icon: null,
    title: "Tu coach a\xFAn no te asigna h\xE1bitos"
  });
  const e = React.createElement;
  return e("div", null, assigns.map((a, i) => {
    const h = a.habit;
    const log = today(a);
    const ok = h.type === 'numeric' ? log && log.value >= h.target : log && log.done;
    return e("div", {
      key: a.id,
      style: { display: 'flex', alignItems: 'center', gap: 12, minHeight: 52, padding: '6px 0', borderTop: i ? '1px solid ' + cbColors.zinc100 : 'none' }
    }, e(CbIcon, { name: habitIconName(h), color: cbColors.emerald700 }), e("div", { style: { flex: 1, minWidth: 0 } }, e("div", {
      style: { fontSize: 15, fontWeight: 600, lineHeight: 1.3 }
    }, h.name), h.type === 'numeric' ? e("div", {
      style: { fontSize: 13.5, color: cbColors.zinc600 }
    }, "Meta: ", Number(h.target).toLocaleString(), " ", h.unit) : null), h.type === 'numeric' ? e(React.Fragment, null, e(NumInput, {
      value: log && log.value != null ? log.value : '',
      placeholder: "0",
      'aria-label': h.name,
      onChange: ev => setVal(a, ev.target.value),
      style: { width: 86, minHeight: 44, padding: '6px 10px', textAlign: 'right' }
    }), ok ? e(CbIcon, { name: 'ok', width: 2.4, color: cbColors.ok700 }) : null) : e("button", {
      onClick: () => toggle(a, h),
      role: 'checkbox',
      'aria-checked': !!ok,
      'aria-label': h.name,
      style: { border: 'none', background: 'none', padding: 7, margin: '0 -7px 0 0', cursor: 'pointer' }
    }, e(CheckDot, { on: !!ok })));
  }));
}
// Círculo de "hecho" que comparten hábitos y comidas.
function CheckDot({ on }) {
  return React.createElement("span", {
    style: { width: 32, height: 32, boxSizing: 'border-box', borderRadius: 9999, border: '2px solid ' + (on ? '#047857' : cbColors.zinc400), background: on ? '#047857' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }
  }, on ? React.createElement(CbIcon, { name: 'ok', size: 18, width: 2.6, color: '#fff' }) : null);
}
function CHabits({
  client,
  refresh
}) {
  const [assigns, setAssigns] = React.useState(null);
  const [logs, setLogs] = React.useState([]);
  const load = () => {
    window.CBS.listAssignedHabits(client.id).then(setAssigns);
    window.CBS.listHabitLogs(client.id, CB.addDays(CB.TODAY, -59)).then(setLogs);
  };
  React.useEffect(() => {
    load();
  }, [client.id]);
  if (assigns === null) return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc600
    },
    "data-screen-label": "Cliente \xB7 H\xE1bitos"
  }, "Cargando\u2026");
  const calcStreak = (assignId, habit) => {
    let streak = 0;
    for (let i = 0; i <= 59; i++) {
      const date = CB.addDays(CB.TODAY, -i);
      const log = logs.find(l => l.habit_assignment_id === assignId && l.date === date);
      const ok = log && (habit.type === 'numeric' ? log.value >= habit.target : log.done);
      if (ok) streak++;else break;
    }
    return streak;
  };
  const weekAdherence = (() => {
    if (!assigns.length) return null;
    let ok = 0, total = 0;
    for (let i = 0; i < 7; i++) {
      const date = CB.addDays(CB.TODAY, -i);
      assigns.forEach(a => {
        total += 1;
        const log = logs.find(l => l.habit_assignment_id === a.id && l.date === date);
        if (log && (a.habit.type === 'numeric' ? log.value >= a.habit.target : log.done)) ok += 1;
      });
    }
    return total ? Math.round(ok / total * 100) : null;
  })();
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    },
    "data-screen-label": "Cliente \xB7 H\xE1bitos"
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '4px 4px 0 4px' }
  }, /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: 0,
      fontSize: 24,
      fontWeight: 800,
      letterSpacing: '-0.02em',
      lineHeight: 1.15
    }
  }, "H\xE1bitos"), weekAdherence != null ? (() => {
    const r = 20, c = 2 * Math.PI * r;
    const pct = weekAdherence / 100;
    const color = weekAdherence >= 85 ? cbColors.ok500 : weekAdherence >= 65 ? cbColors.amber : cbColors.red;
    return /*#__PURE__*/React.createElement("svg", { width: 52, height: 52, viewBox: "0 0 52 52", style: { flexShrink: 0 } }, /*#__PURE__*/React.createElement("circle", {
      cx: 26, cy: 26, r: r, fill: "none", stroke: cbColors.zinc100, strokeWidth: 6
    }), /*#__PURE__*/React.createElement("circle", {
      cx: 26, cy: 26, r: r, fill: "none", stroke: color, strokeWidth: 6, strokeLinecap: "round",
      strokeDasharray: c, strokeDashoffset: c * (1 - pct), transform: "rotate(-90 26 26)",
      style: { transition: 'stroke-dashoffset .5s ease' }
    }), /*#__PURE__*/React.createElement("text", {
      x: 26, y: 30, textAnchor: "middle", fontSize: 15, fontWeight: 800, fill: cbColors.zinc900
    }, weekAdherence, "%"));
  })() : null), /*#__PURE__*/React.createElement(Card, { pad: 18, style: { borderRadius: 22 } }, /*#__PURE__*/React.createElement(SectionTitle, null, "Hoy"), /*#__PURE__*/React.createElement(CHabitToday, {
    client: client,
    assigns: assigns,
    logs: logs,
    onLogged: load
  })), assigns.length ? /*#__PURE__*/React.createElement(Card, { pad: 18, style: { borderRadius: 22 } }, /*#__PURE__*/React.createElement(SectionTitle, null, "\xDAltimos 14 d\xEDas"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, assigns.map(a => {
    const h = a.habit;
    const streak = calcStreak(a.id, h);
    const cells = [];
    for (let i = 13; i >= 0; i--) {
      const date = CB.addDays(CB.TODAY, -i);
      const log = logs.find(l => l.habit_assignment_id === a.id && l.date === date);
      const ok = log && (h.type === 'numeric' ? log.value >= h.target : log.done);
      const some = log && !ok && (h.type === 'numeric' ? log.value > 0 : false);
      cells.push(/*#__PURE__*/React.createElement("div", {
        key: i,
        title: date,
        style: {
          flex: 1,
          aspectRatio: '1',
          borderRadius: 7,
          background: ok ? cbColors.ok500 : some ? cbColors.ok100 : cbColors.zinc100
        }
      }));
    }
    return /*#__PURE__*/React.createElement("div", {
      key: a.id
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 15,
        fontWeight: 600
      }
    }, /*#__PURE__*/React.createElement(CbIcon, { name: habitIconName(h), size: 18, color: cbColors.emerald700, style: { display: 'inline-block', verticalAlign: '-4px', marginRight: 6 } }), h.name), streak > 0 ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        fontWeight: 700,
        color: streak >= 7 ? cbColors.ok600 : cbColors.zinc500,
        background: streak >= 7 ? cbColors.ok50 : cbColors.zinc100,
        borderRadius: 9999,
        padding: '2px 10px'
      }
    }, streak, " ", streak === 1 ? 'día seguido' : 'días seguidos') : null), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4
      }
    }, cells));
  }))) : null);
}

/* ── Alimentos equivalentes de un grupo, con la cantidad ya multiplicada por sus porciones ──
   Primero hasta 30 del coach (los que más usa en sus menús). "Ver más alimentos" despliega los demás y los importados
   de USDA que sí equivalen a su grupo, con buscador. Si el coach no tiene alimentos en el grupo (pasa en lácteo y
   azúcar), los primeros 30 salen de los importados. Con `elegir`, cada renglón es un botón.
   Al cambiar un alimento del platillo llegan `sin` (el que se cambia) y `kcal` { resto, meta }: lo que suma lo demás del
   platillo y lo que lleva según el plan. Primero salen los que lo dejan igual; los otros dicen cuánto le mueven. */
const EQ_PRIMEROS = 30;
function ListaEquivalentes({ grupo, porciones, propios, menus, elegir, elegido, intro, sin, kcal }) {
  const [mas, setMas] = React.useState(false);
  const [importados, setImportados] = React.useState(null); // null = todavía no llegan
  const [busca, setBusca] = React.useState('');
  const [tope, setTope] = React.useState(60);
  const fin = React.useRef(null);
  // Misma regla con la que el editor del coach pinta en verde una comida: a ±10% de sus calorías. En una colación
  // chica, 10% es menos que lo que se pierde al redondear gramos: ahí se aceptan 25 kcal.
  const diferencia = f => {
    if (!kcal) return 0;
    const d = kcal.resto + f.kcal * cbCantidadEquivalente(f, porciones).g / 100 - kcal.meta;
    return Math.abs(d) <= Math.max(kcal.meta * 0.1, 25) ? 0 : Math.round(d / 10) * 10;
  };
  const sirve = f => !!cbGramosEquivalente(f) && f.id !== sin;
  const primero = f => sirve(f) && !diferencia(f);
  const abierto = mas || !!propios && !propios.some(primero); // ya hacen falta los importados
  const pedir = () => {
    setImportados(null);
    window.CBS.listFoodsImportados(grupo).then(setImportados);
  };
  React.useEffect(() => {
    if (abierto) pedir();
  }, [abierto]);
  const { primeros, demas } = React.useMemo(() => {
    const usos = {}, abc = (a, b) => CB_ORDEN_ES.compare(a.name || '', b.name || '');
    (menus || []).forEach(m => (m.items || []).forEach(it => { usos[it.foodId] = (usos[it.foodId] || 0) + 1; }));
    const delCoach = (propios || []).filter(sirve);
    const nombres = new Set((propios || []).map(f => cbSinAcentos(f.name)));
    const otros = (importados && importados.data || []).filter(f => {
      const n = cbSinAcentos(f.name);
      if (nombres.has(n) || /\b(bebes?|infantil(es)?|lactantes?)\b/.test(n) || !cbEquivale(f) || !sirve(f)) return false;
      nombres.add(n); // USDA repite nombres; con uno basta
      return true;
    });
    // En los importados el nombre corto suele ser el común: "Yogur griego" antes que "Yogur de vainilla, bajo en grasa…".
    const parecidos = delCoach.filter(primero);
    const candidatos = parecidos.length ? parecidos.sort((a, b) => (usos[b.id] || 0) - (usos[a.id] || 0) || abc(a, b))
      : otros.filter(primero).sort((a, b) => a.name.length - b.name.length || abc(a, b));
    const primeros = candidatos.slice(0, EQ_PRIMEROS).sort(abc);
    return { primeros, demas: [...delCoach, ...otros].filter(f => !primeros.includes(f)).sort(abc) };
  }, [propios, menus, importados, sin, porciones, kcal && kcal.resto, kcal && kcal.meta]);
  // Se pintan por partes conforme baja: en proteína son más de mil.
  React.useEffect(() => {
    if (!fin.current) return;
    const ojo = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting)) setTope(t => t + 60); }, { rootMargin: '600px' });
    ojo.observe(fin.current);
    return () => ojo.disconnect();
  });
  // Se busca por el inicio de cada palabra: "ma" encuentra maíz y mango, no crema.
  const palabras = cbSinAcentos(busca).split(/[^a-z0-9]+/).filter(Boolean);
  const lista = palabras.length ? [...primeros, ...demas].filter(f => {
    const n = ' ' + cbSinAcentos(f.name).replace(/[^a-z0-9]+/g, ' ');
    return palabras.every(w => n.includes(' ' + w));
  }) : demas;
  const fila = f => {
    const c = cbCantidadEquivalente(f, porciones), dif = diferencia(f), pesa = cbSePesa(f);
    const pesar = pesa && !pesa.enNombre ? cbComoPesar(f, c.medida) : null; // si el nombre ya lo dice, no se repite en los 30
    const marcado = !!elegir && f.id === elegido;
    return React.createElement(elegir ? "button" : "div", {
      key: f.id,
      ...(elegir ? { type: 'button', onClick: () => elegir(f), 'aria-pressed': marcado } : {}),
      style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, width: '100%', boxSizing: 'border-box', fontFamily: 'inherit', fontSize: 15, lineHeight: 1.35, color: cbColors.zinc700, padding: '9px 0', minHeight: 44, textAlign: 'left', background: 'none', border: 'none', borderTop: '1px solid ' + cbColors.zinc100, cursor: elegir ? 'pointer' : undefined, fontWeight: marcado ? 700 : 400 }
    }, React.createElement("span", { style: { minWidth: 0, overflowWrap: 'anywhere' } }, f.name, pesar ? React.createElement("span", {
      style: { display: 'block', fontSize: 13, fontWeight: 400, color: cbColors.zinc600 }
    }, pesar) : null, dif ? React.createElement("span", {
      style: { display: 'block', fontSize: 13, fontWeight: 600, color: cbColors.amber700 }
    }, Math.abs(dif), dif > 0 ? ' kcal más que tu plan' : ' kcal menos que tu plan') : null), React.createElement("span", { style: { textAlign: 'right', flexShrink: 0, maxWidth: '50%' } }, React.createElement("span", {
      style: { fontWeight: 700, color: cbColors.zinc900 }
    }, c.medida || c.g + ' ' + c.unidad), c.medida ? React.createElement("span", {
      style: { display: 'block', fontSize: 13, fontWeight: 400, color: cbColors.zinc600 }
    }, c.g, " ", c.unidad) : null));
  };
  const aviso = (texto, extra) => React.createElement("div", { role: 'status', style: { padding: '12px 0', borderTop: '1px solid ' + cbColors.zinc100, fontSize: 14, color: cbColors.zinc600 } }, texto, extra);
  if (!propios) return aviso('Cargando…');
  return React.createElement("div", null, React.createElement("div", {
    style: { fontSize: 13.5, color: cbColors.zinc600, padding: '2px 0 10px' }
  }, intro ? intro(primeros.length || !importados || importados.error) : (porciones === 1 ? 'Elige uno. Ya es tu porción.' : `Elige uno. Ya son tus ${porciones} porciones.`)), primeros.map(fila), mas ? React.createElement(React.Fragment, null, React.createElement(TextInput, {
    type: 'search',
    value: busca,
    onChange: e => setBusca(e.target.value),
    placeholder: 'Buscar alimento',
    'aria-label': 'Buscar alimento',
    style: { margin: '12px 0', minHeight: 44, fontSize: 16 }
  }), lista.slice(0, tope).map(fila)) : !abierto || demas.length ? React.createElement(Btn, {
    variant: 'outline',
    onClick: () => setMas(true),
    style: { width: '100%', minHeight: 44, justifyContent: 'center', marginTop: 10 }
  }, "Ver más alimentos") : null, !abierto ? null : !importados ? aviso('Cargando más alimentos…') : importados.error ? aviso('No se pudieron cargar más alimentos. ', React.createElement(Btn, {
    size: 'sm',
    variant: 'outline',
    onClick: pedir
  }, "Reintentar")) : !primeros.length && !demas.length ? aviso('Pregúntale a tu coach qué opciones usar en este grupo.') : mas && !lista.length ? aviso(palabras.length ? 'No hay alimentos con ese nombre en este grupo.' : 'No hay más alimentos en este grupo.') : mas && lista.length > tope ? React.createElement("div", { ref: fin, style: { height: 1 } }) : null);
}
/* Lista de súper: cuánto comprar para 1, 3 o 7 días. Los días, los platillos y lo que ya echó al carrito se quedan en el teléfono,
   porque en la tienda se abre y se cierra muchas veces. `comidas`: [{ id, nombre, vista, platillos: [{ id, nombre, filas, hoy }] }] */
const CB_PASILLOS = [['verdura', 'Verduras'], ['fruta', 'Frutas'], ['proteina', 'Proteínas'], ['lacteo', 'Lácteos'], ['carbohidrato', 'Carbohidratos'], ['grasa', 'Grasas'], ['azucar', 'Azúcares'], ['otro', 'Otros']];
function ListaSuper({ clientId, comidas, cargando, cerrar }) {
  const e = React.createElement;
  const guardado = (clave, si) => {
    const [v, set] = React.useState(() => {
      try { return { ...si, ...JSON.parse(localStorage.getItem(clave + clientId) || '{}') }; } catch (err) { return si; }
    });
    React.useEffect(() => { try { localStorage.setItem(clave + clientId, JSON.stringify(v)); } catch (err) {} }, [v]);
    return [v, set];
  };
  const [lista, setLista] = guardado('cb_shoplist_', { dias: 7, elegir: false, sel: {} });
  const [carrito, setCarrito] = guardado('cb_shoplist_checked_', {});
  const poner = x => setLista(p => ({ ...p, ...x }));
  const marcados = c => lista.sel[c.id] || { [c.vista]: true };
  // Si marcó varios platillos en una comida, los días se reparten parejo: 7 días con 2 platillos son 4 y 3.
  const diasDe = (c, p) => {
    if (!lista.elegir) return p.id === c.vista ? lista.dias : 0;
    const suyos = c.platillos.filter(x => marcados(c)[x.id]), i = suyos.indexOf(p);
    return i < 0 ? 0 : Math.max(1, Math.floor(lista.dias / suyos.length) + (i < lista.dias % suyos.length ? 1 : 0));
  };
  const suma = {};
  let faltan = cargando || comidas.some(c => c.cargando), cambioHoy = false;
  const sumar = (filas, dias) => filas.forEach(r => {
    if (!r.food) return;
    const x = suma[r.foodId] = suma[r.foodId] || { id: r.foodId, food: r.food, qty: 0 };
    x.qty += (parseFloat(r.qty) || 0) * dias;
  });
  comidas.forEach(c => c.platillos.forEach(p => {
    const dias = diasDe(c, p);
    if (!dias) return;
    if (!p.hoy || lista.elegir) return sumar(p.filas, dias);
    sumar(p.hoy, 1);
    if (dias > 1) { sumar(p.filas, dias - 1); cambioHoy = true; }
  }));
  // Comidas que se quedan fuera de la lista porque todavía no elige qué va a comer ahí: se dice, para que no le falte al cocinar.
  const fuera = lista.elegir || faltan ? [] : comidas.filter(c => !c.platillos.some(p => p.id === c.vista)).map(c => c.nombre);
  const grupo = x => CB_PASILLOS.some(([k]) => k === x.food.category) ? x.food.category : 'otro';
  const todo = Object.values(suma).filter(x => x.qty > 0).sort((a, b) => a.food.name.localeCompare(b.food.name));
  const enCarrito = todo.filter(x => carrito[x.id]).length, hayCocido = x => cbYaCocido(x.food) || /\bcocid[oa]s?\b/i.test(x.food.name);
  const dias = n => n === 1 ? '1 día' : n + ' días';
  const texto = { fontSize: 14, lineHeight: 1.4, color: cbColors.zinc600 }, titulo = { fontSize: 15, fontWeight: 700, color: cbColors.zinc900 };
  const boton = (on, lleno) => ({ flex: lleno ? 1 : '1 1 auto', minHeight: 44, padding: '0 8px', borderRadius: 9999, border: '1.5px solid ' + (on ? cbColors.sel : cbColors.zinc300), background: on ? lleno ? cbColors.sel : cbColors.zinc100 : 'transparent', color: on && lleno ? '#fff' : on ? cbColors.zinc900 : cbColors.zinc600, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
  return e(Modal, {
    title: "Lista de súper",
    onClose: cerrar,
    footer: e(React.Fragment, null, e("div", { style: { ...texto, marginRight: 'auto', alignSelf: 'center' } }, e("div", { role: 'status' }, enCarrito, " de ", todo.length, " en el carrito"), enCarrito ? e("button", { type: 'button', onClick: () => setCarrito({}), style: { border: 'none', background: 'none', padding: '6px 0', margin: '-2px 0 -6px', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: cbColors.zinc900, textDecoration: 'underline', cursor: 'pointer' } }, "Desmarcar todo") : null), e(Btn, { onClick: cerrar, style: { minHeight: 44 } }, "Cerrar"))
  }, e("div", { style: titulo }, "¿Para cuántos días?"),
  e("div", { style: { display: 'flex', gap: 8, margin: '8px 0 14px' } }, [1, 3, 7].map(n => e("button", { key: n, type: 'button', 'aria-pressed': lista.dias === n, onClick: () => poner({ dias: n }), style: boton(lista.dias === n, true) }, dias(n)))),
  e("div", { style: { display: 'flex', gap: 8 } }, [[false, "Lo que tengo elegido"], [true, "Elegir opciones"]].map(([v, t]) => e("button", { key: t, type: 'button', 'aria-pressed': lista.elegir === v, onClick: () => poner({ elegir: v }), style: { ...boton(lista.elegir === v), fontSize: 14 } }, t))),
  e("div", { style: { ...texto, margin: '10px 0 16px' } }, lista.elegir ? "Marca los platillos que vas a cocinar. Si marcas varios en una comida, la app reparte los días entre ellos."
    : lista.dias === 1 ? "Son los platillos que tienes elegidos hoy." : ["Son los platillos que tienes elegidos hoy, para ", dias(lista.dias), ". Para variar, toca “Elegir opciones”.", cambioHoy ? " Lo que cambiaste hoy cuenta solo un día." : null]),
  lista.elegir ? comidas.map(c => e("div", { key: c.id, role: 'group', 'aria-label': c.nombre, style: { marginBottom: 14 } }, e("div", { style: { ...titulo, marginBottom: 6 } }, c.nombre),
    c.platillos.length ? c.platillos.map(p => {
      const n = diasDe(c, p);
      return e("button", {
        key: p.id, type: 'button', role: 'checkbox', 'aria-checked': n > 0,
        onClick: () => poner({ sel: { ...lista.sel, [c.id]: { ...marcados(c), [p.id]: !n } } }),
        style: { display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 48, padding: '6px 14px', marginBottom: 6, borderRadius: 14, border: '1.5px solid ' + (n ? cbColors.sel : cbColors.zinc200), background: n ? cbColors.zinc100 : 'transparent', color: n ? cbColors.zinc900 : cbColors.zinc600, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, lineHeight: 1.3, textAlign: 'left', cursor: 'pointer' }
      }, e("span", { style: { flex: 1, minWidth: 0, overflowWrap: 'anywhere' } }, p.nombre), n ? e("b", { style: { flexShrink: 0 } }, dias(n)) : null);
    }) : e("div", { style: texto }, "Esta comida no tiene platillos."))) : null,
  fuera.length && todo.length ? e("div", { style: { ...texto, color: cbColors.zinc900, background: cbColors.zinc50, borderRadius: 14, padding: '10px 14px', marginBottom: 14 } }, "No incluye ", e("b", null, fuera.join(', ')), ": ahí todavía no eliges tus alimentos.") : null,
  faltan ? e("div", { role: 'status', style: { ...texto, padding: '4px 0 14px' } }, "Todavía están cargando algunos alimentos…") : null,
  !todo.length ? faltan ? null : e("div", { style: { ...texto, padding: '12px 0', textAlign: 'center' } }, lista.elegir ? "Marca arriba los platillos que vas a cocinar." : comidas.length ? "Elige primero tus alimentos en cada comida." : "Todavía no hay platillos en tu plan.")
    : e("div", { style: { borderTop: '1px solid ' + cbColors.zinc100, paddingTop: 14 } }, CB_PASILLOS.map(([k, nombre]) => {
      const suyos = todo.filter(x => grupo(x) === k);
      return suyos.length ? e("div", { key: k, style: { marginBottom: 14 } }, e("div", { style: { fontSize: 13, fontWeight: 700, color: cbColors.zinc500, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 2 } }, nombre), suyos.map(x => {
        const on = !!carrito[x.id], { cuanto, peso } = cbCantidadSuper(x.food, x.qty), abajo = peso || (hayCocido(x) ? 'ya cocido' : null);
        return e("label", { key: x.id, style: { display: 'flex', alignItems: 'center', gap: 12, minHeight: 44, padding: '4px 0', cursor: 'pointer', opacity: on ? 0.5 : 1 } },
          e("input", { type: 'checkbox', checked: on, onChange: () => setCarrito(p => ({ ...p, [x.id]: !on })), style: { width: 20, height: 20, flexShrink: 0, accentColor: cbColors.ok600 } }),
          e("span", { style: { flex: 1, minWidth: 0, fontSize: 15, lineHeight: 1.3, color: cbColors.zinc900, textDecoration: on ? 'line-through' : 'none' } }, x.food.name),
          e("span", { style: { flexShrink: 0, textAlign: 'right', fontSize: 15, lineHeight: 1.25, color: cbColors.zinc900 } }, e("b", null, cuanto), abajo ? e("span", { style: { display: 'block', fontSize: 13, color: cbColors.zinc600 } }, abajo) : null));
      })) : null;
    }), todo.some(hayCocido) ? e("div", { style: { ...texto, background: cbColors.zinc50, borderRadius: 14, padding: '10px 14px' } }, e("b", { style: { color: cbColors.zinc900 } }, "Ya cocido"), " es el peso después de cocinarlo. En crudo, el arroz, la pasta y los frijoles pesan menos, y el pollo y la carne pesan más.") : null));
}
// Los platillos que el coach dejó para una comida, por su nombre. Las calorías solo salen si dos se llaman igual: es lo único que los distingue.
function ElegirPlatillo({ comida, platillos }) {
  const e = React.createElement;
  return e("div", { role: 'radiogroup', 'aria-label': 'Platillo para ' + comida, style: { marginBottom: 12 } },
    e("div", { 'aria-hidden': true, style: { fontSize: 14, color: cbColors.zinc600, marginBottom: 6 } }, "Elige tu platillo"),
    e("div", { style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 16, overflow: 'hidden' } }, platillos.map((p, i) => e("button", {
      key: p.id, type: 'button', role: 'radio', 'aria-checked': p.elegido, onClick: p.elegir,
      style: { display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 56, padding: '7px 14px 7px 8px', border: 'none', borderTop: i ? '1px solid ' + cbColors.zinc200 : 'none', background: p.elegido ? cbColors.zinc100 : 'transparent', color: p.elegido ? cbColors.zinc900 : cbColors.zinc700, fontFamily: 'inherit', fontSize: 15, fontWeight: p.elegido ? 700 : 500, lineHeight: 1.3, textAlign: 'left', cursor: 'pointer' }
    }, e("span", { style: { width: 42, height: 42, flexShrink: 0 } }, p.menu ? e(MenuPhoto, { menu: p.menu, size: 42, style: { borderRadius: 11 } }) : null),
      e("span", { style: { flex: 1, minWidth: 0, overflowWrap: 'anywhere' } }, p.nombre, p.kcal === null ? null : e("span", { style: { fontWeight: 500, color: cbColors.zinc600 } }, ', ', p.kcal, ' kcal')),
      e("span", { 'aria-hidden': true, style: { width: 22, height: 22, boxSizing: 'border-box', flexShrink: 0, borderRadius: 9999, border: p.elegido ? '7px solid ' + cbColors.sel : '2px solid ' + cbColors.zinc300 } })))));
}
// Qué tanto cubre su plan de hoy las vitaminas y minerales, en palabras y con sus cantidades.
function VitaminasDelPlan({ comidas, cargando, metas }) {
  const e = React.createElement;
  const [abierto, setAbierto] = React.useState(false);
  const [completos, setCompletos] = React.useState({}); // las listas para elegir alimentos no traen estos datos: se piden aquí
  const [fallo, setFallo] = React.useState(false);
  const elegidas = comidas.map(c => { const p = c.platillos.find(x => x.id === c.vista); return { nombre: c.nombre, filas: p ? p.hoy || p.filas : [] }; });
  const vacias = elegidas.filter(c => !c.filas.length).map(c => c.nombre); // no ha elegido ahí, o el coach no ha puesto nada
  const filas = elegidas.flatMap(c => c.filas).map(r => ({ qty: r.qty, food: r.food || { id: r.foodId, name: 'un alimento que ya no existe', micros: null } }));
  const pedir = [...new Set(filas.filter(r => r.food.micros === undefined && !completos[r.food.id]).map(r => r.food.id))].sort();
  React.useEffect(() => {
    if (!abierto || !pedir.length) return;
    let vivo = true;
    setFallo(false);
    window.CBS.loadFoodsByIds(pedir).then(({ data, error }) => {
      if (!vivo) return;
      if (error) return setFallo(true);
      setCompletos(p => ({ ...p, ...Object.fromEntries(pedir.map(id => [id, data.find(f => f.id === id) || { micros: null }])) }));
    });
    return () => { vivo = false; };
  }, [abierto, pedir.join()]);
  const texto = { fontSize: 14, lineHeight: 1.45, color: cbColors.zinc600 };
  const numero = v => v.toLocaleString('es-MX', { maximumFractionDigits: v >= 10 ? 0 : v >= 1 ? 1 : 2 });
  const contenido = () => {
    if (!filas.length && !cargando) return "Todavía no hay alimentos en tu plan de hoy.";
    if (fallo) return "No se pudo cargar. Cierra y vuelve a abrir en un momento.";
    if (cargando || pedir.length || comidas.some(c => c.cargando)) return "Calculando…";
    const m = cbMicros(filas.map(r => ({ qty: r.qty, food: { ...r.food, micros: r.food.micros || (completos[r.food.id] || {}).micros } })));
    if (!Object.keys(m.suma).length) return "Todavía no tenemos las vitaminas y minerales de los alimentos de tu plan.";
    // Con una comida vacía tampoco se puede decir que falte algo.
    const estado = k => { const x = cbEstadoMicro(k, m, metas); return vacias.length && ['casi', 'bajo', 'bien'].includes(x) ? 'nose' : x; };
    const de = (...cuales) => CB_MICROS.filter(x => cuales.includes(estado(x.k)) && !CAP_NUTRIENT_KEYS.includes(x.k));
    const cubiertos = de('cubierto'), total = CB_MICROS.filter(x => metas[x.k] != null && !CAP_NUTRIENT_KEYS.includes(x.k)).length, sinDatos = cbSinDatos(m, metas);
    const cantidad = x => {
      const v = m.suma[x.k], meta = metas[x.k], minimo = (m.sin[x.k] || vacias.length) && !['cubierto', 'pasado'].includes(estado(x.k));
      if (v == null && m.sin[x.k]) return 'sin datos';
      return (minimo ? 'al menos ' : '') + numero(v || 0) + (meta == null ? '' : CAP_NUTRIENT_KEYS.includes(x.k) ? ' de máximo ' + numero(meta) : ' de ' + numero(meta)) + ' ' + x.unidad;
    };
    const grupo = (titulo, color, xs, nota) => xs.length ? e("div", { key: titulo, style: { borderTop: '1px solid ' + cbColors.zinc100, paddingTop: 12 } },
      e("div", { style: { fontSize: 15, fontWeight: 700, color } }, titulo), nota ? e("div", { style: { ...texto, marginTop: 2 } }, nota) : null,
      e("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: '10px 12px', marginTop: 8 } }, xs.map(x => e("div", { key: x.k, style: { fontSize: 14, lineHeight: 1.35, color: cbColors.zinc900 } },
        x.nombre.replace(/^(B\d+).*/, 'Vitamina $1'), e("span", { style: { display: 'block', fontSize: 13, color: estado(x.k) === 'pasado' ? cbColors.red : cbColors.zinc600 } }, cantidad(x)))))) : null;
    return e("div", { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
      e("div", null, e("b", { style: { display: 'block', fontSize: 17, color: cbColors.zinc900 } }, total ? "Tu plan de hoy cubre " + cubiertos.length + " de " + total : "Las cantidades de tu plan de hoy"), "Es lo que trae con los platillos que tienes elegidos, aunque todavía no los hayas comido."),
      grupo("Cubiertos", cbColors.ok700, cubiertos),
      grupo("Casi llegan", cbColors.amber700, de('casi')),
      grupo("Abajo de lo recomendado", cbColors.red, de('bajo')),
      grupo("Faltan datos", cbColors.zinc900, de('nose'), [sinDatos ? "No tenemos todo de: " + sinDatos + "." : null, vacias.length ? "Todavía no hay alimentos en: " + vacias.join(', ') + "." : null, "Tu plan puede traer más de lo que dice aquí."].filter(Boolean).join(' ')),
      grupo("Otros", cbColors.zinc900, CB_MICROS.filter(x => metas[x.k] == null || CAP_NUTRIENT_KEYS.includes(x.k))),
      e("div", { style: { fontSize: 13, color: cbColors.zinc600 } }, total ? "Lo recomendado es según tu edad y sexo (DRI, EE. UU. y Canadá)." : "Para decirte si te falta algo, tu coach necesita completar tu sexo en tu ficha."));
  };
  return e("div", { style: { borderTop: '1px solid ' + cbColors.zinc100, marginTop: 14, paddingTop: 4, marginBottom: -8 } }, e("button", {
    type: 'button', 'aria-expanded': abierto, onClick: () => setAbierto(!abierto),
    style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, width: '100%', minHeight: 44, padding: 0, border: 'none', background: 'none', fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: cbColors.zinc900, textAlign: 'left', cursor: 'pointer' }
  }, "Vitaminas y minerales", e(CbIcon, { name: abierto ? 'arriba' : 'abajo', size: 20 })), abierto ? e("div", { style: { ...texto, padding: '2px 0 10px' } }, contenido()) : null);
}
/* ── Nutrición ── */
function CNutrition({
  client,
  comida
}) {
  const [openMeals, setOpenMeals] = React.useState({}); // lo que el paciente abrió o cerró a mano
  const [plan, setPlan] = React.useState(undefined);
  const [menus, setMenus] = React.useState([]);
  const [menusListos, setMenusListos] = React.useState(false);
  const [sel, setSel] = React.useState({}); // lo que está viendo en cada comida (ver vistaDe)
  const [dia, setDia] = React.useState(() => cbLeerDia(client.id)); // qué opción y qué alimentos eligió hoy
  React.useEffect(() => {
    try { localStorage.setItem('cb_cambios_' + client.id, JSON.stringify(dia)); } catch (e) {}
  }, [dia]);
  const [logs, cargarLogs, logsListos] = useRegistroDeHoy(client.id);
  const [logging, setLogging] = React.useState(null);
  const [logError, setLogError] = React.useState(null); // { m: id de la comida, t: texto }: sale en esa tarjeta
  const [eqData, setEqData] = React.useState({});
  const [eqFoods, setEqFoods] = React.useState({});
  const [eqSel, setEqSel] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cb_mymenu_' + client.id) || '{}');
    } catch (e) {
      return {};
    }
  });
  React.useEffect(() => {
    try {
      const picks = {};
      Object.keys(eqSel).forEach(k => {
        if (k.endsWith('_pick') || k.endsWith('_rows')) picks[k] = eqSel[k];
      });
      localStorage.setItem('cb_mymenu_' + client.id, JSON.stringify(picks));
    } catch (e) {}
  }, [eqSel]);

  const [superAbierto, setSuperAbierto] = React.useState(false); // la lista de súper
  const [allFoods, cargarAlimentos] = useAlimentos();
  const [eqElegidos, setEqElegidos] = React.useState({}); // alimentos que eligió ahora, para no volver a pedirlos
  const [eligiendo, setEligiendo] = React.useState(null); // la lista abierta para elegir un alimento
  const cargarAgregados = p => {
    const ids = cbIdsDelPlan(p, dia);
    // También los importados que ya había elegido en "Arma tu menú": no vienen entre los del coach.
    Object.keys(eqSel).forEach(k => {
      const elegidos = k.endsWith('_rows') ? (eqSel[k] || []).map(r => r.f) : k.endsWith('_pick') ? [eqSel[k]] : [];
      ids.push(...elegidos.filter(id => cbEsImportado({ id })));
    });
    cargarAlimentos(ids);
  };
  const EQ_GROUPS = [{
    key: 'carbohidrato',
    label: 'Carbohidrato',
    kcal: 70,
    p: 2,
    c: 15,
    f: 0,
    color: cbColors.amber700
  }, {
    key: 'proteina',
    label: 'Proteína',
    kcal: 55,
    p: 7,
    c: 0,
    f: 3,
    color: '#2563EB'
  }, {
    key: 'lacteo',
    label: 'Lácteo',
    kcal: 95,
    p: 9,
    c: 12,
    f: 2,
    color: cbColors.violet600
  }, {
    key: 'grasa',
    label: 'Grasa',
    kcal: 45,
    p: 0,
    c: 0,
    f: 5,
    color: cbColors.ok600
  }, {
    key: 'verdura',
    label: 'Verdura',
    kcal: 25,
    p: 2,
    c: 4,
    f: 0,
    color: '#16A34A'
  }, {
    key: 'fruta',
    label: 'Fruta',
    kcal: 60,
    p: 0,
    c: 15,
    f: 0,
    color: '#EA580C'
  }, {
    key: 'azucar',
    label: 'Azúcar',
    kcal: 40,
    p: 0,
    c: 10,
    f: 0,
    color: '#DB2777'
  }];
  const load = () => {
    window.CBS.getActiveNutritionPlan(client.id).then(p => {
      setPlan(p);
      if (p) {
        cargarAgregados(p);
        window.CBS.listMenus().then(x => { setMenus(x); setMenusListos(true); });
        cargarLogs();
        (p.meals || []).forEach(m => {
          window.CBS.getMealEquivalences(m.id).then(eqs => {
            if (eqs.length) {
              setEqData(prev => ({
                ...prev,
                [m.id]: eqs
              }));
              eqs.forEach(eq => {
                setEqFoods(prev => {
                  if (prev[eq.group_name]) return prev;
                  window.CBS.listFoodsWithPortions(eq.group_name).then(foods => setEqFoods(pp => ({
                    ...pp,
                    [eq.group_name]: foods
                  })));
                  return prev;
                });
              });
            }
          });
        });
      }
    });
  };
  React.useEffect(() => {
    load();
  }, [client.id]);
  // Si tocó una comida en Hoy, llega directo a ella en cuanto ya están los platillos y se recogieron las que ya marcó.
  const irA = React.useRef(comida);
  React.useEffect(() => {
    const tarjeta = irA.current && plan && menusListos && logsListos && document.getElementById('cb-comida-' + irA.current);
    if (!tarjeta) return;
    irA.current = null;
    tarjeta.scrollIntoView();
  });
  if (plan === undefined) return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 32,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026");
  if (!plan) return /*#__PURE__*/React.createElement(Empty, {
    icon: null,
    title: "Sin plan activo",
    sub: "Tu coach a\xFAn no ha asignado un plan nutricional."
  });
  const {
    menuById, optId, optScale, menuMacros, loggedMealById, claveDe, registroDe, vistaDe, nombreDe, nombreRegistrado,
    mealOptionRows, cambiosDe, filasDe, macrosDe, faltaCargar, guardar, quitar
  } = cbComidas({ client, plan, menus, foods: allFoods, elegidos: eqElegidos, logs, dia, sel });
  const cAge = CB.ageFrom(client.birthDate) ?? client.age;
  // Macros consumidas hoy (suma de logs)
  const consumed = logs.reduce((a, l) => ({
    kcal: a.kcal + (l.kcal || 0),
    protein: a.protein + (l.protein || 0),
    carbs: a.carbs + (l.carbs || 0),
    fat: a.fat + (l.fat || 0)
  }), {
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });
  // Comidas registradas por foto (o cualquier registro sin comida de plan asociada)
  // que no aparecen en ninguna tarjeta del plan de arriba — se muestran aparte para
  // que el paciente vea claramente qué fue lo que restó de su contador.
  const extraLogs = logs.filter(l => l.logged_via === 'photo_ai');
  const remaining = {
    kcal: (plan.kcal || 0) - consumed.kcal,
    protein: (plan.protein || 0) - consumed.protein,
    carbs: (plan.carbs || 0) - consumed.carbs,
    fat: (plan.fat || 0) - consumed.fat
  };
  const pctKcal = plan.kcal ? Math.min(100, Math.round(consumed.kcal / plan.kcal * 100)) : 0;
  const ver = (m, v) => {
    setLogError(null);
    setSel(p => ({ ...p, [m.id]: v }));
    setDia(d => ({ ...d, sel: { ...d.sel, [m.id]: v === CB_PROPIO ? v : claveDe(m, v) } }));
  };
  // ── Registrar ──
  const avisar = (m, t) => { setLogError({ m: m.id, t }); return false; };
  const SIN_MACROS = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  const guardado = (m, r) => {
    if (!r.bien) avisar(m, CB_SIN_SENAL);
    cargarLogs(r.logs);
    return r.bien;
  };
  const registrar = async (m, menuId, macros) => guardado(m, await guardar(m, menuId, macros));
  const registrarOpcion = async (m, i, cambios, nuevo) => {
    const o = m.options[i], filas = filasDe(m, i, cambios, nuevo);
    if (faltaCargar(filas)) {
      if (menus.length) cargarAgregados(plan); // por si la primera vez no llegó
      return avisar(m, CB_MENU_CARGANDO);
    }
    return registrar(m, optId(o), macrosDe(m, i, filas) || SIN_MACROS);
  };
  const registrarPropio = async m => {
    const plato = platoPropio(m);
    if (plato && plato.cargando) return avisar(m, 'Tus alimentos todavía están cargando. Espera unos segundos e intenta de nuevo.');
    if (plato && plato.chosen.length) return registrar(m, null, { kcal: plato.tot.kcal, protein: plato.tot.p, carbs: plato.tot.c, fat: plato.tot.f });
    return m.options.length ? avisar(m, 'Elige primero los alimentos de tu plato.') : registrar(m, null, SIN_MACROS);
  };
  const toggleLog = async m => {
    const v = vistaDe(m);
    setLogging(m.id);
    setLogError(null);
    setSel(p => ({ ...p, [m.id]: v })); // al guardar o quitar la marca, la tarjeta se queda donde está
    if (v === registroDe(m)) guardado(m, await quitar(m));
    else await (v === CB_PROPIO ? registrarPropio(m) : registrarOpcion(m, v));
    setLogging(null);
  };

  // ── Cambiar un alimento del platillo por otro que vale lo mismo ──
  // nuevo = null regresa al del plan. Si la comida ya estaba registrada, se corrige con lo que de verdad comió.
  const ponerCambio = async (m, i, foodId, nuevo) => {
    const clave = claveDe(m, i), antes = cambiosDe(m, i), { [foodId]: _, ...cambios } = antes;
    if (nuevo) {
      cambios[foodId] = nuevo.id;
      setEqElegidos(p => ({ ...p, [nuevo.id]: nuevo }));
    }
    const poner = c => setDia(d => ({ ...d, cambios: { ...d.cambios, [m.id]: { ...d.cambios[m.id], [clave]: c } } }));
    setEligiendo(null);
    ver(m, i);
    poner(cambios);
    if (registroDe(m) !== i) return;
    setLogging(m.id);
    if (!await registrarOpcion(m, i, cambios, nuevo)) poner(antes); // no se guardó: la tarjeta no debe decir otra cosa
    setLogging(null);
  };
  const cantidadDe = r => {
    const g = Math.round(r.qty / 5) * 5, u = r.food.base_unit || 'g', medida = foodMeasureText(r.food, g);
    return medida ? `${medida} (${g} ${u})` : `${g} ${u}`;
  };
  const abrirCambio = (m, i, filas, r) => {
    const original = r.antes || r, grupo = original.food.category;
    if (!(eqFoods[grupo] || []).length) window.CBS.listFoodsWithPortions(grupo).then(foods => setEqFoods(p => ({ ...p, [grupo]: foods })));
    setEligiendo({
      nombre: 'Cambiar ' + original.food.name,
      intro: hay => /*#__PURE__*/React.createElement(React.Fragment, null, "Tu plan dice ", /*#__PURE__*/React.createElement("b", { style: { color: cbColors.zinc900 } }, cantidadDe(original)), hay ? ". Cualquiera de estos vale lo mismo. El cambio es solo por hoy." : ". Los otros alimentos cambian las calorías de este platillo. Toca “Ver más alimentos” y ahí dice cuánto."),
      grupo,
      porciones: r.porciones,
      sin: original.foodId,
      elegido: r.antes ? r.foodId : null,
      kcal: {
        resto: filas.reduce((a, x) => a + (x !== r && x.food ? (x.food.kcal || 0) * x.qty / 100 : 0), 0),
        meta: macrosDe(m, i, mealOptionRows(m, i)).kcal
      },
      regresar: r.antes ? { texto: 'Regresar a ' + original.food.name, cantidad: cantidadDe(original), hacer: () => ponerCambio(m, i, original.foodId, null) } : null,
      alElegir: f => ponerCambio(m, i, original.foodId, f)
    });
  };

  // ── Su propio plato, armado con las porciones de la comida. null si la comida no trae equivalentes ──
  const porcionesDeComida = m => (eqData[m.id] || []).filter(eq => parseFloat(eq.portions) > 0);
  const platoPropio = m => {
    const eqs = porcionesDeComida(m);
    if (!eqs.length) return null;
    const target = eqs.reduce((t, eq) => {
      const g = EQ_GROUPS.find(x => x.key === eq.group_name);
      const n = parseFloat(eq.portions) || 0;
      if (g) {
        t.kcal += n * g.kcal;
        t.p += n * g.p;
        t.c += n * g.c;
        t.f += n * g.f;
      }
      return t;
    }, {
      kcal: 0,
      p: 0,
      c: 0,
      f: 0
    });
    const groups = eqs.map(eq => {
      const group = EQ_GROUPS.find(x => x.key === eq.group_name);
      const propios = eqFoods[eq.group_name];
      const portions = parseFloat(eq.portions) || 1;
      const rowsKey = m.id + '_' + eq.group_name + '_rows';
      const pickKey = m.id + '_' + eq.group_name + '_pick';
      let rows = eqSel[rowsKey];
      if (!rows) rows = eqSel[pickKey] ? [{
        f: eqSel[pickKey],
        p: portions
      }] : [{
        f: '',
        p: portions
      }];
      const de = id => (propios || []).find(f => f.id === id) || eqElegidos[id] || cbEsImportado({ id }) && (allFoods || []).find(f => f.id === id) || null;
      const cargando = id => !!id && !de(id) && !(cbEsImportado({ id }) ? allFoods : propios);
      // Si el alimento que eligió antes ya no existe, esa porción vuelve a quedar por repartir.
      const assigned = rows.filter(r => r.f && (de(r.f) || cargando(r.f))).reduce((a, r) => a + (parseFloat(r.p) || 0), 0);
      return {
        eq,
        group,
        propios,
        portions,
        rowsKey,
        rows,
        assigned,
        de,
        cargando
      };
    });
    const chosen = [];
    groups.forEach(g => g.rows.forEach((r, ri) => {
      const f = g.de(r.f);
      const c = f && cbCantidadEquivalente(f, parseFloat(r.p) || 0);
      if (c) chosen.push({
        key: g.rowsKey + ri,
        f,
        qty: c.g,
        c,
        color: g.group ? g.group.color : cbColors.zinc600
      });
    }));
    const tot = chosen.reduce((t, ch) => {
      t.kcal += ch.f.kcal * ch.qty / 100;
      t.p += ch.f.protein * ch.qty / 100;
      t.c += ch.f.carbs * ch.qty / 100;
      t.f += ch.f.fat * ch.qty / 100;
      return t;
    }, {
      kcal: 0,
      p: 0,
      c: 0,
      f: 0
    });
    const pct = target.kcal ? Math.round(tot.kcal / target.kcal * 100) : 0;
    const pendientes = groups.reduce((a, g) => a + Math.max(0, g.portions - g.assigned), 0);
    return { groups, chosen, tot, target, pct, pendientes, cargando: groups.some(g => g.rows.some(r => g.cargando(r.f))) };
  };

  // Un alimento del platillo. Si se sabe cuántas porciones vale, se toca para cambiarlo.
  const renglon = (m, i, filas, r, n, cargando) => {
    const g = r.antes ? r.qty : Math.round(r.qty / 5) * 5, unidad = r.food ? r.food.base_unit : 'g';
    const medida = r.antes ? r.medida : r.food ? foodMeasureText(r.food, g) : null;
    const nombre = r.food ? r.food.name : allFoods ? '—' : 'Cargando…';
    const pesar = cbComoPesar(r.food, medida);
    const tocable = !!r.porciones && !cargando;
    return /*#__PURE__*/React.createElement(tocable ? "button" : "div", {
      key: n,
      ...(tocable ? { type: 'button', 'aria-label': `Cambiar ${nombre}, ${medida ? medida + ', ' : ''}${g} ${unidad}${pesar ? '. ' + pesar : ''}`, onClick: () => abrirCambio(m, i, filas, r) } : {}),
      style: { display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: tocable ? 48 : undefined, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: 15, lineHeight: 1.35, color: cbColors.zinc700, textAlign: 'left', background: 'none', border: 'none', borderTop: '1px solid ' + cbColors.zinc100, padding: '9px 0', cursor: tocable ? 'pointer' : undefined }
    }, /*#__PURE__*/React.createElement("span", { style: { flex: 1, minWidth: 0, overflowWrap: 'anywhere' } }, nombre, r.antes ? /*#__PURE__*/React.createElement("span", {
      style: { display: 'block', fontSize: 13, color: cbColors.zinc600 }
    }, "En lugar de ", r.antes.food.name) : null, pesar ? /*#__PURE__*/React.createElement("span", {
      style: { display: 'block', fontSize: 13, color: cbColors.zinc600 }
    }, pesar) : null), /*#__PURE__*/React.createElement("span", { style: { textAlign: 'right', flexShrink: 0, maxWidth: '50%' } }, /*#__PURE__*/React.createElement("span", {
      style: { fontWeight: 700, color: cbColors.zinc900 }
    }, medida || g + ' ' + unidad), medida ? /*#__PURE__*/React.createElement("span", {
      style: { display: 'block', fontSize: 13, color: cbColors.zinc600 }
    }, g, " ", unidad) : null), tocable ? /*#__PURE__*/React.createElement(CbIcon, { name: 'cambiar', size: 19, color: cbColors.zinc500 }) : filas.some(x => x.porciones) ? /*#__PURE__*/React.createElement("span", { style: { width: 19, flexShrink: 0 } }) : null);
  };
  // Cuántas porciones de cada grupo y con qué alimentos: para las comidas que solo traen equivalentes, sin platillo.
  const listaGrupos = m => /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      borderTop: '1px solid ' + cbColors.zinc100,
      paddingTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: cbColors.zinc500,
      marginBottom: 8,
      textTransform: 'uppercase',
      letterSpacing: '0.04em'
    }
  }, "Equivalentes"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 6
    }
  }, porcionesDeComida(m).map(eq => {
    const group = EQ_GROUPS.find(g => g.key === eq.group_name);
    const portions = parseFloat(eq.portions) || 1;
    const groupKey = m.id + '_' + eq.group_name;
    const expanded = eqSel[groupKey + '_open'];
    return /*#__PURE__*/React.createElement("div", {
      key: eq.group_name,
      style: {
        background: cbColors.zinc50,
        borderRadius: 12
      }
    }, /*#__PURE__*/React.createElement("button", {
      type: 'button',
      'aria-expanded': !!expanded,
      onClick: () => setEqSel(prev => ({
        ...prev,
        [groupKey + '_open']: !expanded
      })),
      style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, width: '100%', minHeight: 48, padding: '8px 12px', border: 'none', background: 'none', fontFamily: 'inherit', fontSize: 15, textAlign: 'left', color: cbColors.zinc600, cursor: 'pointer' }
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      style: { color: group ? group.color : cbColors.zinc700 }
    }, group ? group.label : eq.group_name), " \xB7 ", portions, portions !== 1 ? " porciones" : " porci\xF3n"), /*#__PURE__*/React.createElement("span", {
      style: { display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, fontSize: 13.5 }
    }, expanded ? "Cerrar" : "Ver", /*#__PURE__*/React.createElement(CbIcon, { name: expanded ? 'arriba' : 'abajo', size: 18 }))), expanded ? /*#__PURE__*/React.createElement("div", {
      style: { padding: '0 12px 12px' }
    }, /*#__PURE__*/React.createElement(ListaEquivalentes, {
      grupo: eq.group_name,
      porciones: portions,
      propios: eqFoods[eq.group_name],
      menus: menus
    })) : null);
  })));
  // Donde arma su plato. En lugar del platillo del plan sale abierto; si la comida solo trae equivalentes, se abre al tocarlo.
  const armarPlato = (m, enLugar) => {
    const plato = platoPropio(m);
    if (!plato) return null;
    const { groups, chosen, tot, target, pct, pendientes } = plato;
    const open = eqSel[m.id + '_build_open'], registrado = registroDe(m) === CB_PROPIO;
    const clear = () => setEqSel(prev => {
      const n = {
        ...prev
      };
      groups.forEach(g => {
        delete n[g.rowsKey];
        delete n[m.id + '_' + g.eq.group_name + '_pick'];
      });
      return n;
    });
    const setGRows = (g, rows) => {
      setLogError(null);
      setEqSel(prev => ({
        ...prev,
        [g.rowsKey]: rows
      }));
    };
    // Otro alimento del mismo grupo: toma las porciones que falten por repartir y, si ya están todas, la mitad del que más
    // lleva. null = ya no hay de dónde. Al quitarlo, sus porciones regresan al primero que quede.
    const porciones = rows => rows.reduce((a, r) => a + (parseFloat(r.p) || 0), 0);
    const conOtro = g => {
      const falta = Math.round((g.portions - porciones(g.rows)) * 2) / 2;
      if (falta >= 0.5) return [...g.rows, { f: '', p: falta }];
      const ps = g.rows.map(r => parseFloat(r.p) || 0), mas = Math.max(...ps), i = ps.indexOf(mas), mitad = Math.floor(mas) / 2;
      return mitad ? [...g.rows.map((r, j) => j === i ? { ...r, p: mas - mitad } : r), { f: '', p: mitad }] : null;
    };
    const sinEse = (g, ri) => {
      const quedan = g.rows.filter((_, j) => j !== ri), libres = Math.min(parseFloat(g.rows[ri].p) || 0, g.portions - porciones(quedan));
      return libres > 0 ? quedan.map((r, j) => j ? r : { ...r, p: (parseFloat(r.p) || 0) + libres }) : quedan;
    };
    const contenido = enLugar || open ? /*#__PURE__*/React.createElement("div", {
      style: {
        padding: enLugar ? 0 : '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc500
      }
    }, "Reparte tus porciones entre los alimentos que quieras. Puedes combinar varios del mismo grupo."), groups.map(g => {
      const ok = Math.abs(g.assigned - g.portions) < 0.25;
      const over = g.assigned > g.portions + 0.24, conUnoMas = conOtro(g);
      return /*#__PURE__*/React.createElement("div", {
        key: g.eq.group_name,
        style: {
          background: cbColors.zinc50,
          borderRadius: 10,
          padding: '8px 10px'
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 6
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 15,
          fontWeight: 700,
          color: g.group ? g.group.color : cbColors.zinc600
        }
      }, g.group ? g.group.label : g.eq.group_name), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 13,
          fontWeight: 800,
          borderRadius: 8,
          padding: '2px 8px',
          background: ok ? '#DCFCE7' : over ? cbColors.red100 : cbColors.amber100,
          color: ok ? '#166534' : over ? cbColors.red700 : cbColors.amber700
        }
      }, Math.round(g.assigned * 2) / 2, "/", g.portions, " porc.")), g.rows.map((r, ri) => {
        const f = g.de(r.f);
        const c = f && cbCantidadEquivalente(f, parseFloat(r.p) || 0);
        return /*#__PURE__*/React.createElement("div", {
          key: ri,
          style: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }
        }, /*#__PURE__*/React.createElement("button", {
          type: 'button',
          onClick: () => setEligiendo({ grupo: g.eq.group_name, nombre: g.group ? g.group.label : g.eq.group_name, porciones: parseFloat(r.p) || g.portions, elegido: r.f, alElegir: x => {
            setEqElegidos(prev => ({ ...prev, [x.id]: x }));
            setGRows(g, g.rows.map((y, j) => j === ri ? { ...y, f: x.id } : y));
            setEligiendo(null);
          } }),
          style: { flex: 1, minWidth: 0, minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '6px 12px', borderRadius: 12, border: '1px solid ' + cbColors.zinc200, background: cbColors.inputBg, color: f ? cbColors.zinc900 : cbColors.zinc600, fontFamily: 'inherit', fontSize: 15, textAlign: 'left', cursor: 'pointer' }
        }, /*#__PURE__*/React.createElement("span", { style: { minWidth: 0, overflowWrap: 'anywhere' } }, f ? f.name : g.cargando(r.f) ? "Cargando\u2026" : "Elige tu alimento", c ? /*#__PURE__*/React.createElement("span", {
          style: { display: 'block', fontSize: 13.5, color: cbColors.zinc600 }
        }, c.medida ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("b", { style: { color: cbColors.zinc900 } }, c.medida), " (" + c.g + "\xA0" + c.unidad + ")") : /*#__PURE__*/React.createElement("b", { style: { color: cbColors.zinc900 } }, c.g, " ", c.unidad), cbComoPesar(f, c.medida) ? /*#__PURE__*/React.createElement("span", { style: { display: 'block' } }, cbComoPesar(f, c.medida)) : null) : null), /*#__PURE__*/React.createElement(CbIcon, { name: 'abajo', size: 18 })), /*#__PURE__*/React.createElement("div", {
          style: { textAlign: 'center', fontSize: 12, color: cbColors.zinc600, flexShrink: 0 }
        }, /*#__PURE__*/React.createElement(NumInput, {
          value: r.p,
          step: "0.5",
          min: "0",
          'aria-label': 'Porciones',
          onChange: e => setGRows(g, g.rows.map((x, j) => j === ri ? {
            ...x,
            p: e.target.value
          } : x)),
          style: { display: 'block', width: 60, minHeight: 44, fontSize: 16, marginBottom: 2 }
        }), "porc."), g.rows.length > 1 ? /*#__PURE__*/React.createElement("button", {
          type: 'button',
          'aria-label': 'Quitar alimento',
          onClick: () => setGRows(g, sinEse(g, ri)),
          style: { border: 'none', background: 'none', cursor: 'pointer', color: cbColors.zinc500, padding: '12px 2px', flexShrink: 0 }
        }, /*#__PURE__*/React.createElement(CbIcon, { name: 'cerrar', size: 18 })) : null);
      }), conUnoMas ? /*#__PURE__*/React.createElement("button", {
        type: 'button',
        onClick: () => setGRows(g, conUnoMas),
        style: {
          border: '1px dashed ' + cbColors.zinc300,
          background: 'none',
          borderRadius: 12,
          minHeight: 44,
          padding: '4px 14px',
          fontSize: 14,
          fontWeight: 600,
          color: cbColors.zinc600,
          cursor: 'pointer',
          fontFamily: 'inherit'
        }
      }, "+ Agregar otro alimento") : null);
    }), chosen.length ? /*#__PURE__*/React.createElement("div", {
      style: {
        background: cbColors.emerald50,
        borderRadius: 10,
        padding: '10px 12px',
        marginTop: 2
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12,
        fontWeight: 700,
        color: cbColors.emerald600,
        textTransform: 'uppercase',
        marginBottom: 6
      }
    }, "Tu men\xFA de ", m.name), chosen.map(ch => /*#__PURE__*/React.createElement("div", {
      key: ch.key,
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        gap: 12,
        fontSize: 14,
        color: cbColors.zinc700,
        padding: '2px 0'
      }
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
      style: {
        color: ch.color
      }
    }, "\u25CF"), " ", ch.f.name), /*#__PURE__*/React.createElement("b", { style: { flexShrink: 0 } }, ch.c.medida || ch.c.g + ' ' + ch.c.unidad))), /*#__PURE__*/React.createElement("div", {
      style: {
        borderTop: '1px solid ' + cbColors.zinc200,
        marginTop: 6,
        paddingTop: 6,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12.5,
        fontWeight: 700,
        color: cbColors.zinc700
      }
    }, Math.round(tot.kcal), " kcal \xB7 P", Math.round(tot.p), " C", Math.round(tot.c), " G", Math.round(tot.f)), /*#__PURE__*/React.createElement("span", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc400
      }
    }, "objetivo ~", Math.round(target.kcal), " kcal"), pendientes < 0.25 ? /*#__PURE__*/React.createElement(Badge, {
      tone: pct >= 90 && pct <= 110 ? 'success' : 'warning'
    }, pct, "%") : /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11.5,
        color: cbColors.amber700,
        fontWeight: 600
      }
    }, "faltan ", Math.round(pendientes * 2) / 2, " porc. por asignar"))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginTop: 6
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: async () => {
        setLogging(m.id);
        setLogError(null);
        await registrarPropio(m);
        setLogging(null);
      },
      style: {
        border: 'none',
        background: registrado ? cbColors.ok100 : cbColors.sel,
        color: registrado ? cbColors.ok700 : '#fff',
        borderRadius: 12,
        minHeight: 44,
        padding: '6px 16px',
        fontSize: 14,
        fontWeight: 700,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, registrado ? 'Registrada. Actualizar' : 'Registrar esta comida'), /*#__PURE__*/React.createElement("button", {
      onClick: clear,
      style: {
        border: 'none',
        background: 'none',
        padding: '12px 0',
        fontSize: 13.5,
        color: cbColors.zinc600,
        cursor: 'pointer',
        fontFamily: 'inherit',
        textDecoration: 'underline'
      }
    }, "Limpiar selecci\xF3n"))) : null) : null;
    if (enLugar) return contenido;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 12,
        border: '1.5px dashed ' + cbColors.zinc300,
        borderRadius: 12,
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement("div", {
      onClick: () => setEqSel(prev => ({
        ...prev,
        [m.id + '_build_open']: !open
      })),
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 12px',
        cursor: 'pointer',
        background: cbColors.emerald50
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 800,
        color: cbColors.emerald700
      }
    }, "Arma tu men\xFA con tus equivalentes"), /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.emerald600,
        fontSize: 12
      }
    }, /*#__PURE__*/React.createElement(CbIcon, { name: open ? 'arriba' : 'abajo' }))), contenido);
  };
  // La pista de que un alimento se puede cambiar sale una sola vez: en la primera comida que esté abierta.
  const abierta = m => openMeals[m.id] !== undefined ? openMeals[m.id] : !loggedMealById(m.id);
  const conPista = (plan.meals || []).find(m => abierta(m) && typeof vistaDe(m) === 'number' && filasDe(m, vistaDe(m)).some(r => r.porciones));
  // Los platillos de cada comida y, si ya lo armó, su propio plato: de aquí salen la lista de súper y las vitaminas del día. `hoy` son
  // los renglones con lo que cambió, porque ese cambio es de un solo día.
  const comidasConFilas = () => (plan.meals || []).map(m => {
    const vista = vistaDe(m), propio = platoPropio(m);
    const platillos = m.options.map((o, i) => {
      const filas = mealOptionRows(m, i), hoy = i === vista ? filasDe(m, i) : [];
      return { id: i, nombre: nombreDe(o, menuById(optId(o))), filas, hoy: hoy.some(r => r.antes) ? hoy : null };
    });
    if (propio && propio.chosen.length) platillos.push({ id: CB_PROPIO, nombre: 'Tu propio plato', filas: propio.chosen.map(c => ({ foodId: c.f.id, qty: c.qty, food: c.f })) });
    return { id: m.id, nombre: m.name, vista: vista === CB_OTRO ? 0 : vista, platillos, cargando: !!(propio && propio.cargando) };
  });
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    },
    "data-screen-label": "Cliente \xB7 Nutrici\xF3n"
  }, /*#__PURE__*/React.createElement("div", {
    style: { margin: '4px 4px 0 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }
  }, /*#__PURE__*/React.createElement("h2", {
    style: { margin: 0, fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 }
  }, "Plan nutricional"), /*#__PURE__*/React.createElement("button", {
    'aria-label': 'Lista de súper',
    title: 'Lista de súper',
    onClick: () => setSuperAbierto(true),
    style: { border: '1px solid ' + cbColors.zinc300, background: cbColors.cardBg, color: cbColors.zinc900, borderRadius: 9999, minHeight: 44, padding: '0 16px 0 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700 }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'super', size: 21 }), "Súper")), /*#__PURE__*/React.createElement(Card, {
    pad: 18,
    style: { borderRadius: 22 }
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'center', gap: 18, marginBottom: 4 }
  }, /*#__PURE__*/(cbActiveStyle === 'constelacion' ? /*#__PURE__*/React.createElement("div", { className: 'morbit-wrap' },
    /*#__PURE__*/React.createElement("div", { className: 'morbit-guide r1' }),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-guide r2' }),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-guide r3' }),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-ring r1' }, /*#__PURE__*/React.createElement("span", { className: 'sat' })),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-ring r2' }, /*#__PURE__*/React.createElement("span", { className: 'sat' })),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-ring r3' }, /*#__PURE__*/React.createElement("span", { className: 'sat' })),
    /*#__PURE__*/React.createElement("div", { className: 'morbit-nucleus' },
      /*#__PURE__*/React.createElement("span", { className: 'n' }, consumed.kcal),
      /*#__PURE__*/React.createElement("span", { className: 'u' }, "KCAL")
    )
  ) : /*#__PURE__*/React.createElement("svg", { width: 124, height: 124, viewBox: "0 0 108 108", style: { flexShrink: 0 } }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("linearGradient", {
    id: "cnutriKcalGrad", x1: "0", y1: "0", x2: "1", y2: "1"
  }, /*#__PURE__*/React.createElement("stop", { offset: "0%", stopColor: cbColors.emerald300 }), /*#__PURE__*/React.createElement("stop", { offset: "100%", stopColor: cbColors.emerald600 }))), /*#__PURE__*/React.createElement("circle", {
    cx: 54, cy: 54, r: 44, fill: "none", stroke: cbColors.zinc100, strokeWidth: 10
  }), /*#__PURE__*/React.createElement("circle", {
    cx: 54, cy: 54, r: 44, fill: "none", stroke: "url(#cnutriKcalGrad)", strokeWidth: 10, strokeLinecap: "round",
    strokeDasharray: 276.5, strokeDashoffset: 276.5 * (1 - Math.max(0, Math.min(1, pctKcal / 100))),
    transform: "rotate(-90 54 54)", style: { transition: 'stroke-dashoffset .5s ease' }
  }), /*#__PURE__*/React.createElement("text", {
    x: 54, y: 52, textAnchor: "middle", fontSize: 23, fontWeight: 800, fill: cbColors.zinc900
  }, consumed.kcal), /*#__PURE__*/React.createElement("text", {
    x: 54, y: 66, textAnchor: "middle", fontSize: 11.5, fill: cbColors.zinc600
  }, "de ", plan.kcal, " kcal"))), /*#__PURE__*/React.createElement("div", {
    style: { flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }
  }, [['Proteína', consumed.protein, plan.protein, MACRO_COLORS.protein], ['Carbs', consumed.carbs, plan.carbs, MACRO_COLORS.carbs], ['Grasa', consumed.fat, plan.fat, MACRO_COLORS.fat]].map(r => {
    const rPct = r[2] ? Math.max(0, Math.min(1, r[1] / r[2])) : 0;
    return /*#__PURE__*/React.createElement("div", {
      key: r[0],
      style: { display: 'flex', alignItems: 'center', gap: 9 }
    }, /*#__PURE__*/React.createElement("svg", { width: 26, height: 26, viewBox: "0 0 30 30" }, /*#__PURE__*/React.createElement("circle", {
      cx: 15, cy: 15, r: 12, fill: "none", stroke: cbColors.zinc100, strokeWidth: 4
    }), /*#__PURE__*/React.createElement("circle", {
      cx: 15, cy: 15, r: 12, fill: "none", stroke: r[3], strokeWidth: 4, strokeLinecap: "round",
      strokeDasharray: 75.4, strokeDashoffset: 75.4 * (1 - rPct), transform: "rotate(-90 15 15)"
    })), /*#__PURE__*/React.createElement("div", {
      style: { fontSize: 15, lineHeight: 1.25, color: cbColors.zinc900 }
    }, /*#__PURE__*/React.createElement("strong", { style: { fontWeight: 700 } }, r[1], " de ", r[2], " g"), /*#__PURE__*/React.createElement("span", {
      style: { display: 'block', fontSize: 13, color: cbColors.zinc600 }
    }, r[0].toLowerCase())));
  }))), remaining.kcal > 0 ? /*#__PURE__*/React.createElement("div", {
    style: { borderTop: '1px solid ' + cbColors.zinc100, marginTop: 14, paddingTop: 12, fontSize: 14, lineHeight: 1.45, color: cbColors.zinc600 }
  }, "Te faltan ", /*#__PURE__*/React.createElement("b", {
    style: { color: cbColors.zinc900 }
  }, remaining.kcal, " kcal"), ": ", [['proteína', remaining.protein], ['carbs', remaining.carbs], ['grasa', remaining.fat]].map(x => x[1] + ' g de ' + x[0]).join(', ')) : consumed.kcal > 0 ? /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'center', gap: 8, borderTop: '1px solid ' + cbColors.zinc100, marginTop: 14, paddingTop: 12, fontSize: 15, color: cbColors.emerald700, fontWeight: 700 }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'ok', size: 20, width: 2.4 }), "\xA1Objetivo del d\xEDa completado!") : null, (window.CBS.pendingMealLogsCount ? window.CBS.pendingMealLogsCount() : 0) > 0 ? /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 13.5, color: cbColors.amber700, fontWeight: 600, marginTop: 10 }
  }, window.CBS.pendingMealLogsCount() === 1 ? '1 comida guardada en tu teléfono. Se enviará sola cuando tengas señal.' : window.CBS.pendingMealLogsCount() + ' comidas guardadas en tu teléfono. Se enviarán solas cuando tengas señal.') : null, /*#__PURE__*/React.createElement(VitaminasDelPlan, {
    comidas: comidasConFilas(),
    cargando: !menusListos || !allFoods,
    metas: driTargetsFor(cAge, client.sex) || {} // sin sexo en la ficha: solo cantidades
  })), /*#__PURE__*/React.createElement(FoodPhotoLogger, {
    client: client,
    onLogged: () => cargarLogs()
  }), plan.notes ? /*#__PURE__*/React.createElement("div", {
    style: { padding: '0 6px' }
  }, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 14, color: cbColors.zinc600 }
  }, "Mensaje de tu coach"), /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 16, fontWeight: 600, lineHeight: 1.45, whiteSpace: 'pre-wrap' }
  }, plan.notes)) : null, (plan.meals || []).map(m => {
    const vista = vistaDe(m), logged = loggedMealById(m.id), marcada = !!logged && registroDe(m) === vista;
    const o = typeof vista === 'number' ? m.options[vista] : null;
    const menu = o ? menuById(optId(o)) : vista === CB_OTRO ? menuById(logged.menu_id) : null;
    const filas = o && menu ? filasDe(m, vista) : [];
    const cargando = !allFoods && filas.some(r => !r.food || r.pendiente);
    const mm = marcada ? logged : o && menu ? macrosDe(m, vista, filas) : null;
    // Pendiente = abierta con foto grande; ya comida = recogida. Tocar el nombre abre o cierra.
    const mealOpen = abierta(m);
    const hasEq = porcionesDeComida(m).length > 0, cambio = filas.some(r => r.antes);
    const enLugar = m.options.length > 0 && (vista === CB_PROPIO || vista === CB_OTRO); // no es un platillo de su plan
    const titulo = menu ? nombreDe(o, menu) : o && !menusListos ? 'Cargando…' : enLugar || marcada && hasEq ? 'Tu propio plato' : hasEq ? 'Arma tu comida con equivalentes' : 'Sin menú asignado';
    // Con los mismos alimentos y otros gramos sigue siendo el platillo de siempre; "personalizado" es cuando lleva algo distinto.
    const alimentos = xs => [...new Set((xs || []).map(x => x.foodId))].sort().join();
    const ajustado = o && menu && o.customItems && !o.customName && alimentos(o.customItems) !== alimentos(menu.items);
    return /*#__PURE__*/React.createElement(Card, {
      key: m.id,
      id: 'cb-comida-' + m.id,
      pad: 18,
      style: { borderRadius: 22, overflow: 'hidden', scrollMarginTop: 82 }
    }, menu && mealOpen ? /*#__PURE__*/React.createElement(MenuPhoto, {
      key: 'foto-' + menu.id,
      menu: menu,
      height: 176,
      style: { width: 'calc(100% + 36px)', margin: '-18px -18px 15px' }
    }) : null, /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', alignItems: 'center', gap: 8 }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        // Al recogerla vuelve a decir lo que registró, aunque haya estado viendo otra opción
        if (mealOpen && logged) setSel(p => ({ ...p, [m.id]: undefined }));
        setOpenMeals(prev => ({
          ...prev,
          [m.id]: !mealOpen
        }));
      },
      'aria-expanded': mealOpen,
      style: { flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 12, border: 'none', background: 'none', color: 'inherit', padding: 0, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }
    }, menu && !mealOpen ? /*#__PURE__*/React.createElement(MenuPhoto, {
      key: 'mini-' + menu.id,
      menu: menu,
      size: 62
    }) : null, /*#__PURE__*/React.createElement("span", { style: { flex: 1, minWidth: 0 } }, /*#__PURE__*/React.createElement("span", {
      style: { display: 'block', fontSize: 14, color: cbColors.zinc600 }
    }, [m.name, m.time].filter(Boolean).join(', '), marcada ? ', registrada' : ''), /*#__PURE__*/React.createElement("span", {
      style: { display: 'block', fontSize: mealOpen ? 18 : 16, fontWeight: 700, lineHeight: 1.25 }
    }, titulo, ajustado ? /*#__PURE__*/React.createElement("span", {
      style: { fontWeight: 500, fontSize: 13, color: cbColors.zinc600 }
    }, " (personalizado)") : null))), /*#__PURE__*/React.createElement("button", {
      onClick: () => toggleLog(m),
      disabled: logging === m.id,
      role: 'checkbox',
      'aria-checked': marcada,
      'aria-label': 'Marcar ' + m.name + ' como comido',
      style: { flexShrink: 0, border: 'none', background: 'none', padding: '6px 0 6px 6px', cursor: 'pointer', opacity: logging === m.id ? 0.4 : 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, fontFamily: 'inherit', fontSize: 12.5, fontWeight: 600, color: marcada ? cbColors.emerald700 : cbColors.zinc600 }
    }, /*#__PURE__*/React.createElement(CheckDot, { on: marcada }), marcada ? 'Comido' : 'Marcar')), logError && logError.m === m.id ? /*#__PURE__*/React.createElement("div", {
      role: 'alert',
      style: { fontSize: 14, fontWeight: 600, color: cbColors.red, marginTop: 10 }
    }, logError.t) : null, !mealOpen ? null : /*#__PURE__*/React.createElement("div", { style: { marginTop: 12 } }, enLugar ? /*#__PURE__*/React.createElement(Btn, {
      variant: 'outline',
      onClick: () => ver(m, 0),
      style: { minHeight: 44, marginBottom: 12, whiteSpace: 'normal', textAlign: 'left' }
    }, /*#__PURE__*/React.createElement(CbIcon, { name: 'volver', size: 18 }), m.options.length > 1 ? "Volver a los platillos de tu plan" : "Volver a " + nombreDe(m.options[0], menuById(optId(m.options[0])))) : m.options.length > 1 && menusListos ? /*#__PURE__*/React.createElement(ElegirPlatillo, {
      comida: m.name,
      platillos: m.options.map((opt, i) => {
        const suyo = menuById(optId(opt)), otro = (x, j) => j !== i && nombreDe(x, menuById(optId(x))) === nombreDe(opt, suyo);
        return { id: claveDe(m, i), menu: suyo, nombre: suyo ? nombreDe(opt, suyo) : 'Opción ' + (i + 1), kcal: suyo && m.options.some(otro) ? macrosDe(m, i).kcal : null, elegido: i === vista, elegir: () => ver(m, i) };
      })
    }) : null, logged && !marcada ? /*#__PURE__*/React.createElement("div", {
      style: { fontSize: 14, lineHeight: 1.4, color: cbColors.zinc700, background: cbColors.zinc50, borderRadius: 14, padding: '10px 14px', marginBottom: 12 }
    }, "Ya registraste ", /*#__PURE__*/React.createElement("b", { style: { color: cbColors.zinc900 } }, nombreRegistrado(m)), vista === CB_PROPIO ? ". Si registras tu plato, lo reemplaza." : ". Si marcas este platillo, lo reemplaza.") : null, filas.length ? /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', flexDirection: 'column' }
    }, filas.map((r, i) => renglon(m, vista, filas, r, i, cargando))) : null, mm && (menu || mm.kcal > 0) ? /*#__PURE__*/React.createElement("div", {
      style: { borderTop: filas.length ? '1px solid ' + cbColors.zinc100 : 'none', paddingTop: filas.length ? 11 : 0, marginBottom: filas.length ? 0 : 12, fontSize: 14, color: cbColors.zinc600 }
    }, cargando && !marcada ? "Calculando calorías…" : /*#__PURE__*/React.createElement(React.Fragment, null, marcada ? "Registraste " : null, /*#__PURE__*/React.createElement("b", { style: { color: cbColors.zinc900 } }, mm.kcal, " kcal"), ", ", mm.protein, " g de proteína, ", mm.carbs, " g de carbs, ", mm.fat, " g de grasa")) : null, cambio || m === conPista ? /*#__PURE__*/React.createElement("div", {
      style: { marginTop: 12, background: cbColors.zinc50, borderRadius: 14, padding: '12px 14px', fontSize: 14, lineHeight: 1.4, color: cbColors.zinc700 }
    }, /*#__PURE__*/React.createElement("b", { style: { color: cbColors.zinc900 } }, cambio ? "Tu cambio es solo por hoy. " : "¿No tienes algo? "), cambio ? "Mañana regresa el platillo de tu plan." : "Toca el alimento y cámbialo por otro que vale lo mismo.") : null, filas.length && hasEq ? /*#__PURE__*/React.createElement(Btn, {
      variant: 'outline',
      onClick: () => ver(m, CB_PROPIO),
      style: { width: '100%', minHeight: 46, justifyContent: 'center', marginTop: 10 }
    }, "Prefiero armar otro plato") : null, vista === CB_PROPIO && enLugar ? armarPlato(m, true) : null, menu || enLugar || o && !menusListos ? null : hasEq ? /*#__PURE__*/React.createElement(React.Fragment, null, listaGrupos(m), armarPlato(m, false)) : /*#__PURE__*/React.createElement("div", {
      style: { fontSize: 14, color: cbColors.zinc600 }
    }, "Tu coach a\xFAn no asigna un men\xFA para esta comida.")));
  }), extraLogs.length > 0 ? /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Comidas extra registradas hoy"), extraLogs.map(l => /*#__PURE__*/React.createElement("div", {
    key: l.id,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '8px 0',
      borderBottom: '1px dashed ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13.5,
      fontWeight: 700
    }
  }, l.meal_name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, l.logged_at ? new Date(l.logged_at).toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit'
  }) : '')), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: cbColors.zinc700
    }
  }, l.kcal, " kcal")))) : null, superAbierto ? /*#__PURE__*/React.createElement(ListaSuper, {
    clientId: client.id,
    comidas: comidasConFilas(),
    cargando: !menusListos || !allFoods,
    cerrar: () => setSuperAbierto(false)
  }) : null, eligiendo ? /*#__PURE__*/React.createElement(Modal, {
    title: eligiendo.nombre,
    onClose: () => setEligiendo(null)
  }, eligiendo.regresar ? /*#__PURE__*/React.createElement(Btn, {
    variant: 'outline',
    onClick: eligiendo.regresar.hacer,
    style: { width: '100%', minHeight: 48, justifyContent: 'space-between', gap: 12, marginBottom: 14, whiteSpace: 'normal', textAlign: 'left' }
  }, /*#__PURE__*/React.createElement("span", { style: { flex: 1, minWidth: 0 } }, eligiendo.regresar.texto), /*#__PURE__*/React.createElement("span", { style: { textAlign: 'right' } }, eligiendo.regresar.cantidad)) : null, /*#__PURE__*/React.createElement(ListaEquivalentes, {
    grupo: eligiendo.grupo,
    porciones: eligiendo.porciones,
    propios: eqFoods[eligiendo.grupo],
    menus: menus,
    elegido: eligiendo.elegido,
    elegir: eligiendo.alElegir,
    intro: eligiendo.intro,
    sin: eligiendo.sin,
    kcal: eligiendo.kcal
  })) : null);
}

// A nivel de archivo (no dentro de CTraining) porque SessionLoggerSupa también los usa;
// antes estaban dentro de CTraining y el registro de la sesión truena con
// "techniqueSummaryCB is not defined" en ejercicios con técnica (dropset, rest-pause...).
const TECHNIQUE_LABEL_CB = {
  rest_pause: 'Rest-pause',
  myo_reps: 'Myo-reps',
  cluster: 'Cluster',
  dropset: 'Dropset'
};
const techniqueSummaryCB = dx => {
  const parts = [TECHNIQUE_LABEL_CB[dx.technique] || dx.technique];
  if (dx.techniqueDropPct) parts.push('baja ' + dx.techniqueDropPct + '% de peso');
  if (dx.techniquePauseSec) parts.push('pausa ' + dx.techniquePauseSec + 's');
  if (dx.techniqueRounds) parts.push(dx.techniqueRounds + (dx.techniqueRounds === 1 ? ' ronda extra' : ' rondas extra'));
  if (dx.techniqueMiniReps) parts.push(dx.techniqueMiniReps + ' reps c/u');
  return parts.join(' · ');
};

/* Sesión de deporte (sparring, técnica, competencia) que el coach puso en Calendario sin
   ejercicios: el paciente no llena series, registra duración y esfuerzo. Si el coach sí le puso
   ejercicios a ese día, se usa el registro normal para no esconder ninguno. */
const SPORT_LABEL_CB = {
  sparring: 'Sparring',
  tecnica_tactica: 'Técnica y táctica',
  competencia: 'Competencia',
  otro: 'Sesión de tu deporte'
};
const isSportDayCB = day => !!day && day.sessionType === 'deporte' && !(day.exercises || []).length;
const sportLabelCB = day => SPORT_LABEL_CB[day.sportSubtype] || 'Sesión de tu deporte';
const RPE_WORDS_CB = ['', 'Muy, muy suave', 'Suave', 'Moderada', 'Algo dura', 'Dura', 'Dura', 'Muy dura', 'Muy dura', 'Casi al máximo', 'Al máximo'];

/* ── Entrenamiento ── */
function CTraining({
  client,
  program,
  onLogged
}) {
  const SESSION_KEY = 'cb_active_session_' + (client && client.id);
  // Pilares de "alto rendimiento" -- copia local (este chunk corre sin el
  // panel de coach cuando el rol es paciente, así que no puede depender de
  // la constante global PILLAR_LABEL que vive en el chunk del expediente).
  const PILLAR_LABEL_CB = {
    movilidad: 'Movilidad',
    activacion: 'Activación',
    core: 'Core',
    balance: 'Balance',
    pliometria: 'Pliométricos',
    balisticos: 'Balísticos',
    potencia: 'Potencia',
    fuerza: 'Fuerza',
    accesorios: 'Accesorios',
    hipertrofia: 'Hipertrofia',
    sistemas_energeticos: 'Sistemas energéticos',
    estiramientos: 'Estiramientos'
  };
  const ROLE_LABEL_CB = {
    fundamental: 'Fundamental',
    suplemental: 'Suplemental',
    asistencia_mayor: 'Asistencia mayor',
    asistencia_secundaria: 'Asistencia secundaria'
  };
  // Fuerza, Potencia, Accesorios y el rol son del modelo de rendimiento: en hipertrofia tampoco los ve el coach.
  const verPilar = (day, dx) => !!dx.pillar && dx.pillar !== 'hipertrofia' && (cbDiaRendimiento(program, day) || ['movilidad', 'activacion', 'core', 'balance', 'sistemas_energeticos', 'estiramientos'].includes(dx.pillar));
  const ENERGY_SYSTEM_LABEL_CB = {
    alactico: 'Aláctico',
    lactico: 'Láctico',
    aerobico: 'Aeróbico'
  };
  const ENERGY_QUALITY_LABEL_CB = {
    potencia: 'Potencia',
    capacidad: 'Capacidad'
  };
  const energySummaryCB = dx => {
    const parts = [], deporte = cbPerfil(program && program.goal) !== CB_PERFILES.hipertrofia; // en hipertrofia y salud, solo los minutos
    if (deporte && dx.energySystem) parts.push(ENERGY_SYSTEM_LABEL_CB[dx.energySystem]);
    if (deporte && dx.energyQuality) parts.push(ENERGY_QUALITY_LABEL_CB[dx.energyQuality]);
    parts.push(dx.durationMin ? dx.durationMin + ' min' : 'sin duración definida');
    return parts.join(' · ');
  };

  // Restaurar sesión activa si existía al recargar
  const savedSession = React.useMemo(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      // Solo restaurar sesiones recientes (< 3 h). Las viejas o sin fecha se limpian.
      if (!s || !s.savedAt || Date.now() - s.savedAt > 3 * 60 * 60 * 1000) {
        if (s) localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return s;
    } catch (e) {
      return null;
    }
  }, []);
  const [weekIdx, setWeekIdx] = React.useState(() => savedSession ? savedSession.weekIdx : null);
  const [openDay, setOpenDay] = React.useState(undefined); // undefined = sin tocar: se abre la primera sesión pendiente
  const [logging, setLogging] = React.useState(null);
  const [showReadiness, setShowReadiness] = React.useState(false);
  const [readinessToday, setReadinessToday] = React.useState(undefined);
  const [pendingDay, setPendingDay] = React.useState(null);
  React.useEffect(() => {
    window.CBS.getTodayReadiness(client.id).then(setReadinessToday);
  }, [client.id]);

  // Restaurar la sesión cuando el programa ya cargó (llega async de Supabase).
  // Con useState no funcionaba: al montar, program aún era null y nunca se reintentaba.
  // Solo una vez: al tocar "Volver" el programa se vuelve a leer, y sin esto la sesión se abría otra vez.
  const restaurada = React.useRef(false);
  React.useEffect(() => {
    if (restaurada.current || logging || !savedSession || !program || !program.weeks || !program.weeks.length) return;
    const wk = program.weeks.find(x => x.week === (savedSession.weekIdx != null ? savedSession.weekIdx : 1));
    const day = wk && wk.days.find(d => d.id === savedSession.dayId);
    if (day && (day.exercises && day.exercises.length || isSportDayCB(day))) {
      if (savedSession.weekIdx != null) setWeekIdx(savedSession.weekIdx);
      restaurada.current = true;
      setLogging(day);
    }
  }, [program]);
  if (!program || !program.weeks.length) return /*#__PURE__*/React.createElement(Empty, {
    icon: null,
    title: "Sin programa activo",
    sub: "Tu coach a\xFAn no asigna un programa de entrenamiento."
  });
  const curWeek = Math.min(Math.max(1, Math.floor((new Date(CB.TODAY) - new Date(program.startDate)) / 6048e5) + 1), program.weeksTotal);
  const w = weekIdx == null ? curWeek : weekIdx;
  const wk = program.weeks.find(x => x.week === w) || program.weeks[0];
  const doStartLogging = day => {
    // Guardar estado de sesión activa
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        dayId: day.id,
        weekIdx: w,
        savedAt: Date.now()
      }));
    } catch {}
    setLogging(day);
    window.scrollTo(0, 0);
  };
  const startLogging = async day => {
    // El deporte se registra al terminar: el cuestionario es de ANTES de entrenar y aquí saldría falso.
    if (readinessToday || isSportDayCB(day) || (await yaContesto(readinessToday, client.id))) {
      doStartLogging(day);
      return;
    }
    setPendingDay(day);
    setShowReadiness(true);
  };
  const stopLogging = () => {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {}
    restaurada.current = true;
    setLogging(null);
    onLogged();
  };
  if (showReadiness) return /*#__PURE__*/React.createElement(ReadinessModal, {
    patientId: client.id,
    coachId: client.coach_id,
    onClose: () => {
      setShowReadiness(false);
      setPendingDay(null);
    },
    onDone: () => {
      setShowReadiness(false);
      window.CBS.getTodayReadiness(client.id).then(setReadinessToday);
      if (pendingDay) doStartLogging(pendingDay);
      setPendingDay(null);
    }
  });
  if (logging) return /*#__PURE__*/React.createElement(SessionLoggerSupa, {
    client: client,
    program: program,
    week: w,
    day: logging,
    readiness: readinessToday,
    onBack: stopLogging
  });
  const toca = queToca(program, wk), esHoy = d => w === curWeek && !toca.sinDias && d.dayOfWeek === diaDeLaSemana(CB.TODAY);
  const firstPending = w === curWeek && (toca.hoy[0] || toca.hechas.find(d => d.abierta)) || wk.days.find(d => !d.done);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    },
    "data-screen-label": "Cliente \xB7 Entreno"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '4px 4px 0 4px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: 0,
      fontSize: 24,
      fontWeight: 800,
      letterSpacing: '-0.02em',
      lineHeight: 1.15
    }
  }, program.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13.5,
      color: cbColors.zinc600
    }
  }, [program.split, program.daysPerWeek + (program.daysPerWeek === 1 ? " d\xEDa" : " d\xEDas") + " por semana", "semana " + curWeek + " de " + program.weeksTotal].filter(Boolean).join(", "))), (() => {
    const doneCount = wk.days.filter(d => d.done).length;
    const totalCount = wk.days.length || 1;
    const wPct = doneCount / totalCount;
    const wC = 2 * Math.PI * 20;
    return /*#__PURE__*/React.createElement("svg", { width: 52, height: 52, viewBox: "0 0 52 52", style: { flexShrink: 0 } }, /*#__PURE__*/React.createElement("circle", {
      cx: 26, cy: 26, r: 20, fill: "none", stroke: cbColors.zinc100, strokeWidth: 6
    }), /*#__PURE__*/React.createElement("circle", {
      cx: 26, cy: 26, r: 20, fill: "none", stroke: cbColors.emerald500, strokeWidth: 6, strokeLinecap: "round",
      strokeDasharray: wC, strokeDashoffset: wC * (1 - wPct), transform: "rotate(-90 26 26)",
      style: { transition: 'stroke-dashoffset .5s ease' }
    }), /*#__PURE__*/React.createElement("text", {
      x: 26, y: 30, textAnchor: "middle", fontSize: 15, fontWeight: 800, fill: cbColors.zinc900
    }, doneCount, "/", totalCount));
  })())), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      overflowX: 'auto',
      padding: '2px 2px 6px 2px'
    }
  }, program.weeks.map(x => /*#__PURE__*/React.createElement("button", {
    key: x.week,
    onClick: () => setWeekIdx(x.week),
    style: {
      flexShrink: 0,
      width: 46,
      height: 46,
      borderRadius: 14,
      border: '1px solid ' + (x.week === w ? cbColors.sel : cbColors.zinc200),
      background: x.week === w ? cbColors.sel : x.week === curWeek ? cbColors.emerald50 : cbColors.cardBg,
      color: x.week === w ? '#fff' : cbColors.zinc600,
      fontWeight: 700,
      fontSize: 15,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, x.week))), wk.days.map(day => {
    const open = openDay === undefined ? !!firstPending && firstPending.id === day.id : openDay === day.id;
    return /*#__PURE__*/React.createElement(Card, {
      key: day.id,
      pad: 18,
      style: { borderRadius: 22 }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        cursor: 'pointer'
      },
      onClick: () => setOpenDay(open ? null : day.id)
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        fontSize: 17
      }
    }, day.name), day.done ? /*#__PURE__*/React.createElement(Badge, {
      tone: esHoy(day) && day.abierta ? "warning" : "success"
    }, esHoy(day) && day.abierta ? "Sin terminar" : "Registrada") : esHoy(day) ? /*#__PURE__*/React.createElement("span", { style: { fontSize: 13, fontWeight: 700, color: '#fff', background: cbColors.sel, borderRadius: 9999, padding: '3px 10px' } }, "Hoy") : null), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc600,
        marginTop: 2
      }
    }, day.dayOfWeek ? DIAS_CB[day.dayOfWeek][0].toUpperCase() + DIAS_CB[day.dayOfWeek].slice(1) + ', ' : '', isSportDayCB(day) ? sportLabelCB(day) : day.exercises.length, isSportDayCB(day) ? '' : day.exercises.length === 1 ? " ejercicio, " : " ejercicios, ", isSportDayCB(day) ? '' : day.exercises.reduce((a, e) => a + (e.sets || 0), 0), isSportDayCB(day) ? '' : " series", day.estDurationMin ? ', unos ' + day.estDurationMin + ' min' : '')), /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.zinc600,
        fontSize: 15
      }
    }, /*#__PURE__*/React.createElement(CbIcon, { name: open ? 'arriba' : 'abajo' }))), open ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, day.exercises.length === 0 ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc600
      }
    }, isSportDayCB(day) ? "Al terminar, registra cu\xE1nto dur\xF3 y qu\xE9 tan pesada fue. As\xED tu coach ve la carga completa de tu semana." : "Tu coach a\xFAn no agreg\xF3 ejercicios a esta sesi\xF3n.") : null, day.exercises.map(dx => /*#__PURE__*/React.createElement("div", {
      key: dx.id,
      style: {
        borderTop: '1px solid ' + cbColors.zinc100,
        paddingTop: 12,
        paddingBottom: 4
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }
    }, dx.video ? /*#__PURE__*/React.createElement("a", {
      href: dx.video,
      target: "_blank",
      rel: "noopener",
      'aria-label': 'Ver técnica de ' + dx.name,
      onClick: e => e.stopPropagation(),
      style: { position: 'relative', width: 62, height: 48, borderRadius: 12, overflow: 'hidden', flexShrink: 0, background: '#6F7D77 center/cover no-repeat', backgroundImage: 'url("' + ytThumb(dx.video) + '")', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }
    }, /*#__PURE__*/React.createElement("span", {
      style: { width: 28, height: 28, borderRadius: 9999, background: 'rgba(20,20,20,.72)', display: 'flex', alignItems: 'center', justifyContent: 'center' }
    }, /*#__PURE__*/React.createElement(CbIcon, { name: 'play', size: 18 }))) : null, /*#__PURE__*/React.createElement("div", { style: { minWidth: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 8px' } }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 600,
        fontSize: 15
      }
    }, dx.name), verPilar(day, dx) ? /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 700,
        background: cbColors.violet100,
        color: cbColors.violet600,
        borderRadius: 6,
        padding: '2px 6px',
        flexShrink: 0
      }
    }, PILLAR_LABEL_CB[dx.pillar] || dx.pillar, dx.role && cbDiaRendimiento(program, day) ? ' · ' + ROLE_LABEL_CB[dx.role] : '') : null, dx.technique ? /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 700,
        background: cbColors.amber100,
        color: cbColors.amber700,
        borderRadius: 6,
        padding: '2px 6px',
        flexShrink: 0
      }
    }, TECHNIQUE_LABEL_CB[dx.technique] || dx.technique) : null))), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc600,
        marginTop: 2
      }
    }, dx.pillar === 'sistemas_energeticos' ? energySummaryCB(dx) + (dx.notes ? ' · ' + dx.notes : '') : [dx.sets, dx.sets === 1 ? " serie de " : " series de ", dx.reps, ['movilidad', 'activacion', 'core', 'balance'].includes(dx.pillar) ? '' : ', RIR ' + dx.rir, dx.targetRpe ? ', RPE ' + dx.targetRpe : '', dx.restSec ? ", descanso " + dx.restSec + " s" : '', pesoDelCoach(dx) && !day.done ? '. Tu coach puso ' + pesoEn(pesoDelCoach(dx), unidadDe(client.id, dx.exerciseId)) + ' ' + unidadDe(client.id, dx.exerciseId) : '', ponerNota(dx.notes, NOTA_PESO, false) ? '. ' + ponerNota(dx.notes, NOTA_PESO, false) : '']), dx.technique ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        color: cbColors.amber700,
        marginTop: 2,
        fontWeight: 600
      }
    }, techniqueSummaryCB(dx)) : null)), day.exercises.length || isSportDayCB(day) ? /*#__PURE__*/React.createElement(Btn, {
      onClick: () => startLogging(day),
      style: { marginTop: 8, minHeight: 52, justifyContent: 'center', fontSize: 16, fontWeight: 700, background: cbColors.marca }
    }, day.done ? esHoy(day) && day.abierta ? 'Continuar' : 'Editar registro' : 'Registrar sesión') : null) : null);
  }), program.notes ? /*#__PURE__*/React.createElement("div", {
    style: { padding: '0 6px' }
  }, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 14, color: cbColors.zinc600 }
  }, "Notas de tu coach"), /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 16, fontWeight: 600, lineHeight: 1.45, whiteSpace: 'pre-wrap' }
  }, program.notes)) : null);
}

/* ── Timer de intervalos para sistemas energéticos (aláctico/láctico/aeróbico) ──
   Referencia de UX: apps tipo "Timer+" (preparación → trabajo/descanso × vueltas,
   con beeps). Los valores de vueltas/trabajo/descanso los define el coach por
   ejercicio (program_exercises.interval_*); aquí solo se ejecutan. */
function cbEnsureAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!window.__cbBeepCtx) window.__cbBeepCtx = new Ctx();
    if (window.__cbBeepCtx.state === 'suspended') window.__cbBeepCtx.resume();
  } catch (e) {}
  try {
    if (window.speechSynthesis) window.speechSynthesis.getVoices();
  } catch (e) {}
}
function cbBeep(freq, ms) {
  try {
    const ctx = window.__cbBeepCtx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
    osc.start();
    osc.stop(ctx.currentTime + ms / 1000 + 0.02);
  } catch (e) {}
}
function cbSpeak(text) {
  try {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'es-MX';
    u.rate = 1.05;
    u.volume = 1;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}
const IV_PHASE_LABEL = {
  prepare: 'Prepárate',
  work: '¡Dale!',
  rest: 'Descanso',
  done: '¡Listo!'
};
const IV_PHASE_COLOR = {
  prepare: '#94A3B8',
  work: '#10B981',
  rest: '#0EA5E9',
  done: '#10B981'
};
const IV_STORAGE_KEY = 'cb_interval_timer';
// Avanza UN segundo del estado, sin efectos (beep/voz) -- se usa tanto para el
// tick en vivo (envuelto por ivTick, que sí suena) como para "adelantar" el
// timer cuando el paciente recarga la página a medio entrenamiento.
function ivTickPure(prev, cfg) {
  if (prev.phase === 'done') return prev;
  if (prev.secs > 1) return {
    ...prev,
    secs: prev.secs - 1
  };
  if (prev.phase === 'prepare') return {
    phase: 'work',
    round: 1,
    secs: cfg.workSec
  };
  if (prev.phase === 'work') {
    if (prev.round >= cfg.rounds) return {
      phase: 'done',
      round: prev.round,
      secs: 0
    };
    if (cfg.restSec > 0) return {
      phase: 'rest',
      round: prev.round,
      secs: cfg.restSec
    };
    return {
      phase: 'work',
      round: prev.round + 1,
      secs: cfg.workSec
    };
  }
  // prev.phase === 'rest'
  return {
    phase: 'work',
    round: prev.round + 1,
    secs: cfg.workSec
  };
}
function ivTick(prev, cfg) {
  const next = ivTickPure(prev, cfg);
  if (next.phase !== prev.phase) {
    if (next.phase === 'work') {
      cbBeep(1100, 220);
      cbSpeak('Trabajo');
      if (navigator.vibrate) navigator.vibrate(200);
    } else if (next.phase === 'rest') {
      cbBeep(500, 220);
      cbSpeak('Descanso');
      if (navigator.vibrate) navigator.vibrate(200);
    } else if (next.phase === 'done') {
      cbBeep(1500, 500);
      cbSpeak('Listo. Buen trabajo');
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
  } else if (next.secs <= 3 && next.secs >= 1 && next.secs !== prev.secs) {
    cbBeep(880, 100);
    cbSpeak(String(next.secs));
  }
  return next;
}
function IntervalTimerModal({
  dx,
  onClose
}) {
  const cfg = {
    rounds: dx.intervalRounds || 1,
    workSec: dx.intervalWorkSec || 20,
    restSec: dx.intervalRestSec || 0
  };
  const [st, setSt] = React.useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(IV_STORAGE_KEY) || 'null');
      if (saved && saved.dxId === dx.id && saved.phase !== 'done') {
        let cur = {
          phase: saved.phase,
          round: saved.round,
          secs: saved.secs
        };
        // Si el celular estuvo cerrado/bloqueado un rato, adelantamos el
        // timer segundo a segundo (sin sonido) hasta la hora real actual.
        let elapsed = Math.min(Math.max(0, Math.round((Date.now() - saved.savedAt) / 1000)), 3600);
        for (let i = 0; i < elapsed && cur.phase !== 'done'; i++) {
          cur = ivTickPure(cur, cfg);
        }
        return cur;
      }
    } catch (e) {}
    return {
      phase: 'prepare',
      round: 1,
      secs: 5
    };
  });
  const [paused, setPaused] = React.useState(false);
  const isDone = st.phase === 'done';
  React.useEffect(() => {
    cbEnsureAudio(); // segundo intento por si el timer se restauró sin gesto reciente del usuario
  }, []);
  // Evita que la pantalla se bloquee sola mientras el timer de intervalos sigue corriendo
  // (Screen Wake Lock API). Se libera solo al pausar, al terminar, o al cerrar el timer --
  // y se vuelve a pedir si el navegador la soltó por su cuenta (p.ej. al cambiar de app y
  // regresar), para que no se quede bloqueada "para siempre" después de usarla aquí.
  React.useEffect(() => {
    if (!navigator.wakeLock || paused || isDone) return;
    let lock = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        const l = await navigator.wakeLock.request('screen');
        if (cancelled) {
          l.release().catch(() => {});
        } else {
          lock = l;
        }
      } catch (e) {/* el navegador puede negarla (batería baja, etc.) -- no es crítico */}
    };
    acquire();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !lock) acquire();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      if (lock) lock.release().catch(() => {});
    };
  }, [paused, isDone]);
  React.useEffect(() => {
    if (st.phase === 'done') {
      try {
        localStorage.removeItem(IV_STORAGE_KEY);
      } catch (e) {}
      return;
    }
    try {
      localStorage.setItem(IV_STORAGE_KEY, JSON.stringify({
        dxId: dx.id,
        phase: st.phase,
        round: st.round,
        secs: st.secs,
        savedAt: Date.now()
      }));
    } catch (e) {}
  }, [st]);
  React.useEffect(() => {
    if (paused || isDone) return;
    const id = setInterval(() => setSt(prev => ivTick(prev, cfg)), 1000);
    return () => clearInterval(id);
  }, [paused, isDone]);
  const phaseTotal = st.phase === 'prepare' ? 5 : st.phase === 'work' ? cfg.workSec : st.phase === 'rest' ? cfg.restSec : 1;
  const pct = Math.max(0, Math.min(100, Math.round((1 - st.secs / phaseTotal) * 100)));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      background: '#0F172A',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 18,
      padding: 24
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: '#94A3B8',
      fontSize: 14,
      fontWeight: 600,
      textAlign: 'center'
    }
  }, dx.name), /*#__PURE__*/React.createElement("div", {
    style: {
      color: IV_PHASE_COLOR[st.phase],
      fontSize: 22,
      fontWeight: 800,
      letterSpacing: '0.05em',
      textTransform: 'uppercase'
    }
  }, IV_PHASE_LABEL[st.phase]), /*#__PURE__*/React.createElement("div", {
    style: {
      color: '#fff',
      fontSize: 96,
      fontWeight: 800,
      lineHeight: 1
    }
  }, isDone ? /*#__PURE__*/React.createElement(CbIcon, { name: 'ok', size: 96, width: 2, style: { margin: '0 auto' } }) : st.secs), !isDone ? /*#__PURE__*/React.createElement("div", {
    style: {
      color: '#64748B',
      fontSize: 15,
      fontWeight: 600
    }
  }, "Vuelta ", st.round, "/", cfg.rounds) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      width: '100%',
      maxWidth: 280,
      height: 8,
      background: 'rgba(255,255,255,0.12)',
      borderRadius: 9999,
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      width: pct + '%',
      background: IV_PHASE_COLOR[st.phase],
      borderRadius: 9999,
      transition: 'width 1s linear'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginTop: 10
    }
  }, !isDone ? /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      cbEnsureAudio();
      setPaused(p => !p);
    },
    style: {
      border: '1px solid #334155',
      background: '#1E293B',
      color: '#fff',
      borderRadius: 10,
      padding: '12px 22px',
      fontSize: 14,
      fontWeight: 700,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, paused ? 'Reanudar' : 'Pausar') : null, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      if (!isDone && !window.confirm('¿Cancelar el timer de intervalos?')) return;
      try {
        localStorage.removeItem(IV_STORAGE_KEY);
      } catch (e) {}
      onClose();
    },
    style: {
      border: 'none',
      background: isDone ? '#10B981' : '#334155',
      color: '#fff',
      borderRadius: 10,
      padding: '12px 22px',
      fontSize: 14,
      fontWeight: 700,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, isDone ? 'Cerrar' : 'Cancelar')));
}

/* ── La vez pasada, el descanso y el resumen de la sesión ── */
const cbReloj = s => Math.floor(s / 60) + ':' + String(Math.max(0, s) % 60).padStart(2, '0');
/* El descanso cuenta contra la hora, no de segundo en segundo: con la pantalla bloqueada el navegador detiene los
   relojes y el anterior se quedaba congelado. Mientras corre, la pantalla no se apaga, para que el aviso sí suene. */
const DESCANSO_KEY = 'cb_rest_timer';
function useDescanso() {
  const [d, setD] = React.useState(() => { try { const g = JSON.parse(localStorage.getItem(DESCANSO_KEY) || 'null'); return g && g.endsAt > Date.now() ? g : null; } catch (e) { return null; } });
  const [ahora, setAhora] = React.useState(Date.now());
  const pon = x => { setAhora(Date.now()); setD(x); try { x ? localStorage.setItem(DESCANSO_KEY, JSON.stringify(x)) : localStorage.removeItem(DESCANSO_KEY); } catch (e) {} };
  const faltan = d ? Math.ceil((d.endsAt - ahora) / 1000) : 0;
  React.useEffect(() => {
    if (!d) return;
    const seg = t => Math.ceil((d.endsAt - t) / 1000);
    const ver = () => setAhora(a => seg(a) === seg(Date.now()) ? a : Date.now()), id = setInterval(ver, 250); // solo repinta cuando cambia el segundo
    document.addEventListener('visibilitychange', ver);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', ver); };
  }, [d && d.endsAt]);
  React.useEffect(() => {
    if (!d || d.endsAt <= Date.now() || !navigator.wakeLock) return;
    let w, listo = false;
    navigator.wakeLock.request('screen').then(x => { listo ? x.release() : w = x; }).catch(() => {});
    return () => { listo = true; if (w) w.release().catch(() => {}); };
  }, [d && d.endsAt]);
  const avisado = React.useRef(0);
  React.useEffect(() => {
    if (!d || faltan > 0) return;
    if (avisado.current !== d.endsAt) {
      avisado.current = d.endsAt;
      if (faltan > -3) { cbBeep(1100, 180); setTimeout(() => cbBeep(1500, 320), 220); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }
    }
    if (faltan < -7 && Date.now() - (d.visto || (d.visto = Date.now())) > 7000) pon(null);
  }, [d, faltan]);
  return { d, faltan, empieza: (secs, extra) => { cbEnsureAudio(); pon({ endsAt: Date.now() + secs * 1000, max: secs, ...extra }); }, mueve: n => d && pon({ ...d, endsAt: Math.max(Date.now(), d.endsAt) + n * 1000, max: Math.max(5, d.max + n) }), anota: x => d && pon({ ...d, ...x }), quita: () => pon(null) };
}
// El plan del ejercicio para quien no sabe de entrenamiento; las siglas van entre paréntesis para quien sí.
const planEnPalabras = dx => {
  const r = rangoReps(dx.reps), rir = ['movilidad', 'activacion', 'core', 'balance'].includes(dx.pillar) || dx.rir == null || dx.rir === '' ? null : Number(dx.rir);
  return { series: dx.sets + (dx.sets === 1 ? ' serie' : ' series') + (r ? ' de ' + (r[0] === r[1] ? r[0] : r[0] + ' a ' + r[1]) + (r[1] === 1 ? ' repetición' : ' repeticiones') : dx.reps ? ' de ' + dx.reps : ''),
    como: [rir == null ? '' : rir === 0 ? 'Llega hasta donde ya no puedas más (RIR\u00a00).' : 'Termina cuando todavía puedas hacer ' + rir + ' más (RIR\u00a0' + rir + ').', dx.targetRpe ? 'Esfuerzo ' + dx.targetRpe + ' de 10 (RPE\u00a0' + dx.targetRpe + ').' : ''].filter(Boolean).join(' ') };
};
// "30 seg", "1:30" o "20 m" no se cuentan en repeticiones: esas series se marcan con el círculo. "10 (3 seg abajo)" sí se cuenta.
const esTiempoReps = reps => /^\D{0,6}\d+(:\d\d|(\s*(-|–|a)\s*\d+)?\s*(s|seg\w*|min\w*|m|mts?|metros?|km|["'″′])(?![a-záéíóúñ]))/i.test(String(reps || ''));
// Diez números seguidos: los del plan y los de la vez pasada, con espacio a los lados. Son los mismos en todo el ejercicio, para no andar buscándolos.
const numerosReps = (reps, previa) => {
  const plan = (String(reps || '').replace(/\(.*?\)/g, '').match(/\d+/g) || []).map(Number).filter(n => n > 0 && n <= 120), antes = (previa ? previa.series : []).map(s => s.reps).filter(n => n > 0 && n <= 120);
  const base = plan.length ? plan : antes.length ? antes : [10], todo = base.concat(antes), ancho = l => Math.max(...l) - Math.min(...l) + 1;
  const l = ancho(todo) <= 9 ? todo : base, total = Math.min(20, Math.max(10, Math.ceil((ancho(l) + 1) / 5) * 5));
  const desde = Math.max(1, Math.min(...l) - Math.floor((total - ancho(l)) / 2));
  return Array.from({ length: total }, (_, i) => desde + i);
};
/* El paciente dice cuántas hizo con un toque. Ningún número va resaltado: la app no contesta por él. */
function CuantasHiciste({ serie, ejercicio, numeros, falta, oscuro, onElegir }) {
  const h = React.createElement, borde = oscuro ? '#475569' : cbColors.zinc200;
  return h("div", { role: 'group', 'aria-label': 'Repeticiones de la serie ' + serie + ' de ' + ejercicio, style: { gridColumn: '1/-1', background: oscuro ? '#0F172A' : cbColors.zinc50, borderRadius: 14, padding: '10px 10px 12px', margin: '2px 0 6px' } },
    h("div", { role: falta ? 'status' : undefined, style: { fontSize: 15, fontWeight: 700, lineHeight: 1.35, margin: '0 2px 8px', color: oscuro ? '#fff' : cbColors.zinc900 } }, falta ? 'Toca cuántas hiciste y la serie ' + serie + ' se marca sola.' : '¿Cuántas hiciste en la serie ' + serie + '?'),
    h("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 } }, numeros.map(n => h("button", { key: n, type: 'button', 'aria-label': n + (n === 1 ? ' repetición' : ' repeticiones'), onClick: () => onElegir(n), style: { minHeight: 48, padding: 0, borderRadius: 12, border: '1px solid ' + borde, background: oscuro ? '#1E293B' : cbColors.cardBg, color: oscuro ? '#fff' : cbColors.zinc900, fontFamily: 'inherit', fontSize: 18, fontWeight: 700, cursor: 'pointer', touchAction: 'manipulation' } }, n))));
}
function BarraDescanso({ descanso, sigue, rir, onRir }) {
  const h = React.createElement, { d, faltan } = descanso, fin = faltan <= 0;
  const btn = { border: 'none', background: 'rgba(255,255,255,0.16)', color: '#fff', borderRadius: 12, minWidth: 48, minHeight: 44, padding: '0 12px', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' };
  return h("div", { role: 'timer', 'aria-label': fin ? 'Descanso terminado' : 'Descanso', style: { position: 'sticky', top: 0, zIndex: 20, background: fin ? '#047857' : '#18181B', color: '#fff', borderRadius: 18, padding: '12px 14px', boxShadow: '0 4px 16px rgba(0,0,0,0.2)' } },
    h("div", { style: { display: 'flex', alignItems: 'center', gap: 8 } },
      h("div", { style: { flex: 1, fontSize: 34, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' } }, fin ? 'Listo' : cbReloj(faltan)),
      fin ? null : h("button", { type: 'button', style: btn, 'aria-label': '15 segundos menos', onClick: () => descanso.mueve(-15) }, '−15'),
      fin ? null : h("button", { type: 'button', style: btn, 'aria-label': '15 segundos más', onClick: () => descanso.mueve(15) }, '+15'),
      h("button", { type: 'button', style: btn, onClick: descanso.quita }, fin ? 'Seguir' : 'Saltar')),
    h("div", { style: { fontSize: 14, marginTop: 8, opacity: 0.9, lineHeight: 1.3 } }, (fin && faltan < -7 ? 'Terminó hace ' + cbReloj(-faltan) + '. ' : '') + sigue),
    h("div", { style: { height: 5, background: 'rgba(255,255,255,0.2)', borderRadius: 9999, marginTop: 10, overflow: 'hidden' } }, h("div", { style: { height: '100%', width: Math.min(100, Math.max(0, 100 - faltan / d.max * 100)) + '%', background: '#fff', borderRadius: 9999, transition: 'width .3s linear' } })),
    onRir ? h("div", { style: { marginTop: 12 } }, h("div", { style: { fontSize: 14, fontWeight: 600, marginBottom: 6 } }, '¿Cuántas más podías hacer en la última serie?'),
      h("div", { role: 'group', 'aria-label': 'Repeticiones que te quedaban', style: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 } }, [0, 1, 2, 3, 4].map(n => h("button", { key: n, type: 'button', 'aria-pressed': rir === n, onClick: () => onRir(n), style: { ...btn, minWidth: 0, padding: 0, ...(rir === n ? { background: '#fff', color: '#141414' } : null) } }, n === 4 ? '4+' : n)))) : null);
}

// Al terminar: qué subió contra la vez pasada. Lo que bajó se enseña tal cual, sin regaño.
function ComparaSesion({ resumen }) {
  const h = React.createElement, filas = resumen.filas || [];
  const con = filas.filter(f => f.c), subio = con.filter(f => f.c.subio).length, igual = con.filter(f => f.c.igual).length;
  if (!filas.length || !con.length) return null;
  const record = f => { const top = Math.max(0, ...f.hoy.map(x => x.kg || 0)), antes = resumen.max && resumen.max[f.ex]; return antes && top > antes ? top : null; };
  const n = (v, t) => v + ' ' + t + (v === 1 ? '' : 's');
  const marca = f => record(f) ? 'Récord de peso' : f.c && f.c.subio ? f.c.dKg > 0 ? '+' + pesoEn(f.c.dKg, f.u) + ' ' + f.u : '+' + f.c.dReps + (f.c.dReps === 1 ? ' repetición' : ' repeticiones') : f.c && f.c.igual ? 'Igual' : '';
  return h("div", { style: { width: '100%', maxWidth: 420, textAlign: 'left' } },
    h("div", { style: { fontWeight: 800, fontSize: 19, margin: '4px 4px 10px' } }, subio ? 'Subiste en ' + subio + ' de ' + n(con.length, 'ejercicio') : igual ? 'Repetiste lo de la vez pasada en ' + n(igual, 'ejercicio') : 'Quedó todo anotado'),
    h(Card, { pad: 6 }, filas.map((f, i) => h("div", { key: f.ex + i, style: { display: 'flex', gap: 12, alignItems: 'center', padding: '11px 12px', borderTop: i ? '1px solid ' + cbColors.zinc100 : 'none' } },
      h("div", { style: { flex: 1, minWidth: 0 } }, h("div", { style: { fontWeight: 700, fontSize: 15, lineHeight: 1.3 } }, f.name), h("div", { style: { fontSize: 14, color: cbColors.zinc600, marginTop: 2, lineHeight: 1.4 } }, textoSeries(f.hoy, f.u), f.antes ? h("div", null, 'Antes: ' + textoSeries(f.antes, f.u)) : null)),
      marca(f) ? h("div", { style: { flexShrink: 0, maxWidth: 110, textAlign: 'right', fontSize: 14, fontWeight: 700, lineHeight: 1.3, color: f.c && f.c.subio || record(f) ? cbColors.ok700 : cbColors.zinc600 } }, marca(f)) : null))));
}
/* ── Registro real de la sesión (Supabase: workout_logs + set_logs) ── */
/* Ayuda opcional en un ejercicio: aparato ocupado (dos opciones del mismo movimiento, solo por hoy) o falta de
   tiempo. No cambia el programa: lo que se hizo queda en el registro y una línea en las notas avisa al coach. */
const EQUIPO_CB = /m[aá]quina|smith|polea|mancuerna|barra|liga|cuerda|hack|landmine|ladmine|contractor|peso corporal/i;
const opcionesOcupado = (catalog, excluded, day, dx) => {
  const yo = { id: dx.exerciseId, name: dx.name, muscle_group: dx.group };
  const mov = patronDe(yo), pieza = piezaDe(dx.group, mov);
  const eq = n => ((n || '').match(EQUIPO_CB) || [''])[0].toLowerCase();
  const enDia = day.exercises.filter(e => e.id !== dx.id && e.section === dx.section).map(e => patronDe({ id: e.exerciseId, name: e.name, muscle_group: e.group })).filter(Boolean);
  const pts = x => { const m = patronDe(x); return (m === mov ? 8 : piezaDe(dx.group, m) === pieza && pieza ? 5 : 0) + ((EJ_CLASE[x.id] || {}).tipo === (EJ_CLASE[dx.exerciseId] || {}).tipo ? 2 : 0) + (eq(x.name) !== eq(dx.name) ? 1.5 : 0) + (x.load === dx.load ? 0.5 : 0) - (m !== mov && enDia.includes(m) ? 9 : 0); };
  if (!mov) return [];
  return catalog.filter(x => x.muscle_group === dx.group && x.id !== dx.exerciseId && patronDe(x) && !esPotencia(x) && !excluded.includes(x.id) && !day.exercises.some(e => e.exerciseId === x.id)).map(x => [pts(x), x]).filter(z => z[0] > 1).sort((a, b) => b[0] - a[0]).map(z => z[1]).filter((x, i, l) => i === 0 || eq(x.name) !== eq(l[0].name)).slice(0, 2);
};
const lineaOcupado = (hizo, tocaba) => 'Ocupado: hizo ' + hizo + ' en lugar de ' + tocaba + '.';
const conLinea = (notes, linea) => (notes || '').includes(linea) ? notes : (notes ? notes.replace(/\s+$/, '') + '\n' : '') + linea;
const sinLinea = (notes, linea) => (notes || '').split('\n').filter(l => l.trim() !== linea).join('\n');
function AyudaEjercicio({ dx, day, client, cambio, hechas, faltan, puedeRP, onCambiar, onVolver, onTiempo }) {
  const h = React.createElement;
  const [ver, setVer] = React.useState(null); // null | 'menu' | 'ocupado' | 'tiempo'
  const [ops, setOps] = React.useState(null);
  const [listo, setListo] = React.useState(false);
  const btn = { minHeight: 48, padding: '0 16px', borderRadius: 12, border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, color: cbColors.zinc900, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
  const link = { border: 'none', background: 'none', padding: 0, minHeight: 44, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: cbColors.emerald700, cursor: 'pointer' };
  const ocupado = () => {
    setVer('ocupado');
    if (ops) return;
    Promise.all([window.CBS.listExercises(), window.CBS.getExcludedExercises(client.id)]).then(([all, ex]) => setOps(opcionesOcupado(all, ex || [], day, dx))).catch(() => setOps([]));
  };
  if (cambio) return h("div", { style: { marginTop: 6, fontSize: 14, color: cbColors.zinc600, lineHeight: 1.5 } }, 'Solo por hoy, en lugar de ' + cambio.nombreDe + '. ', hechas ? null : h("button", { type: 'button', style: link, onClick: onVolver }, 'Volver al original'));
  if (!faltan) return null;
  if (!ver) return h("button", { type: 'button', style: link, onClick: () => setVer('menu') }, '¿Necesitas un cambio?');
  const rp = puedeRP && faltan >= 2;
  const n = Math.min(4, Math.max(2, faltan - 1));
  return h("div", { style: { marginTop: 8, background: cbColors.zinc50, borderRadius: 14, padding: 14, fontSize: 15, lineHeight: 1.5 } }, ver === 'menu' ? h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } }, hechas ? null : h("button", { type: 'button', style: btn, onClick: ocupado }, 'Está ocupado'), h("button", { type: 'button', style: btn, onClick: () => setVer('tiempo') }, 'Me falta tiempo')) : ver === 'ocupado' ? h(React.Fragment, null, h("div", { style: { marginBottom: 10 } }, 'Cámbialo solo si de verdad está ocupado. Si se libera pronto, mejor espera.'), !ops ? 'Buscando…' : ops.length ? h("div", { style: { display: 'grid', gap: 8 } }, ops.map(x => h("button", { key: x.id, type: 'button', style: { ...btn, textAlign: 'left', padding: '10px 16px' }, onClick: () => { setVer(null); onCambiar(x); } }, x.name))) : h("div", null, 'No encontré uno parecido. Sigue con el que viene y regresa a este después.')) : listo ? h("div", null, 'Listo, tu coach lo verá.') : h(React.Fragment, null, h("div", null, rp ? 'Haz 1 serie normal. Descansa 15 segundos y sigue con el mismo peso. Repítelo ' + n + ' veces, con 5 repeticiones o más. Con eso cierras este ejercicio. Anota solo las repeticiones de la serie normal.' : 'Haz las series que alcances y marca solo esas. No te apures ni recortes el descanso.'), h("button", { type: 'button', style: { ...btn, marginTop: 10 }, onClick: () => { onTiempo('Falta de tiempo: ' + dx.name + (rp ? ', 1 serie con pausas cortas en lugar de ' + faltan + '.' : ', no alcanzó a hacer todas las series.')); setListo(true); } }, rp ? 'Hacerlo así' : 'Avisar a mi coach')), h("button", { type: 'button', style: { ...link, display: 'block', marginTop: 4 }, onClick: () => { setVer(null); setListo(false); } }, 'Cerrar'));
}
// Lo que el coach marcó para este ejercicio, dicho en corto y sin pasos que llenar
function IndicacionesEjercicio({ dx, descarga }) {
  const h = React.createElement;
  const t = dx.technique && TECNICAS[dx.technique];
  const lineas = [descarga ? 'Semana de descarga: usa ' + descarga + '% menos de peso.' : '', t && tieneNota(dx.notes, NOTA_ULTIMA) ? t.label + ' solo en la última serie.' : '', tieneNota(dx.notes, NOTA_PARCIALES) ? 'Termina con parciales en estiramiento.' : ''].filter(Boolean);
  const como = [t ? t.como({ pausa: dx.techniquePauseSec, rondas: dx.techniqueRounds, baja: dx.techniqueDropPct }) : '', tieneNota(dx.notes, NOTA_PARCIALES) ? PARCIALES_INFO.como : ''].filter(Boolean);
  if (!lineas.length && !como.length) return null;
  return h("div", { style: { fontSize: 14, lineHeight: 1.5, color: cbColors.zinc700, marginBottom: 6 } }, lineas.map(l => h("div", { key: l, style: { fontWeight: 600 } }, l)), como.length ? h("details", null, h("summary", { style: { minHeight: 44, padding: '11px 0', cursor: 'pointer', color: cbColors.emerald700, fontWeight: 700, fontSize: 13 } }, '¿Cómo se hace?'), como.map(l => h("p", { key: l, style: { margin: '0 0 8px' } }, l))) : null);
}
function SessionLoggerSupa({
  client,
  program,
  week,
  day: dayBase,
  readiness,
  onBack
}) {
  // Ejercicios cambiados solo por hoy porque el aparato estaba ocupado: { [program_exercise_id]: {de, nombreDe, id, name, video, prev} }
  const CAMBIO_KEY = 'cb_cambio_' + client.id + '_' + dayBase.id + '_' + week;
  const [cambios, setCambios] = React.useState(() => { try { return JSON.parse(localStorage.getItem(CAMBIO_KEY) || '{}') || {}; } catch (e) { return {}; } });
  const guardarCambios = c => { setCambios(c); try { localStorage.setItem(CAMBIO_KEY, JSON.stringify(c)); } catch (e) {} };
  const conCambios = c => dayBase.exercises.map(dx => c[dx.id] && c[dx.id].de === dx.exerciseId ? { ...dx, exerciseId: c[dx.id].id, name: c[dx.id].name, video: c[dx.id].video || null, weightRef: null } : dx);
  const day = { ...dayBase, exercises: conCambios(cambios) };
  const faseSemana = ((program.weeks || []).find(w => w.week === week) || {}).phase || '';
  const descargaDe = dx => faseSemana === 'descarga' && !esAsistido(dx.name) ? pctDescarga(dx.notes) : 0;
  // Lo que hizo la vez pasada en cada ejercicio: { [exercise_id]: { fecha, series: [{n, kg, reps, rir}] } }
  const [previas, setPrevias] = React.useState({});
  const yaGuardadas = React.useRef({}); // ejercicios con series de hoy en la base: al cerrar, el peso del plan pasa a ser lo que hizo
  /* El peso que puso el coach (lleva su marca) manda siempre, más alto o más bajo. Los programas de antes no la traen y en ese campo caía lo que
     se levantó, que las copias arrastraban: si la sesión trae los pesos de otra (del plan o ya hecha), es copia y vale más lo último. */
  const pesoDelPlan = (dx, prev) => {
    const kg = Number(dx.weightRef);
    if (!(kg > 0) || yaGuardadas.current[dx.id]) return null;
    if (pesoDelCoach(dx) || !prev[dx.exerciseId]) return kg;
    if (pctDescarga(dx.notes) && faseSemana !== 'descarga') return null;
    const sinMarca = day.exercises.filter(e => Number(e.weightRef) > 0 && !pesoDelCoach(e)), hechas = {};
    Object.entries(prev).forEach(([ex, p]) => Object.entries(p.topes || {}).forEach(([log, top]) => { (hechas[log] = hechas[log] || {})[ex] = top; }));
    const otras = (program.weeks || []).filter(w => w.week !== week).flatMap(w => w.days.filter(d => d.dayIndex === dayBase.dayIndex)).map(d => Object.fromEntries(d.exercises.map(e => [e.exerciseId, Number(e.weightRef)])));
    const copia = otras.concat(Object.values(hechas)).some(o => o[dx.exerciseId] === kg && sinMarca.filter(e => o[e.exerciseId] === Number(e.weightRef)).length >= Math.max(2, sinMarca.length * 0.6));
    return copia ? null : kg;
  };
  const serieDe = (previa, n) => previa && (previa.series.find(x => x.n === n) || previa.series[previa.series.length - 1]) || null;
  const pesoSugerido = (dx, n, prev, filas) => {
    // Hoy ya cargó algo distinto de la vez pasada: sigue con eso
    const hecha = filas.filter(r => r.done && r.setNumber < n && Number(r.weightKg) > 0).pop(), antes = hecha && serieDe(prev[dx.exerciseId], hecha.setNumber);
    if (hecha && !(antes && antes.kg === Number(hecha.weightKg))) return hecha.weightKg;
    const delPlan = pesoDelPlan(dx, prev);
    if (delPlan) return delPlan;
    const x = serieDe(prev[dx.exerciseId], n);
    if (!x || !(x.kg > 0)) return '';
    // En descarga se sugiere ya con la rebaja que pidió el coach
    return descargaDe(dx) && !prev[dx.exerciseId].descarga ? Math.round(x.kg * (100 - descargaDe(dx)) / 50) / 2 : x.kg;
  };
  // Solo llena renglones que nadie ha tocado: lo que ya escribió el paciente no se cambia nunca.
  const conPesos = (filas, prev) => Object.fromEntries(Object.entries(filas).map(([id, l]) => {
    const dx = day.exercises.find(e => e.id === id);
    return [id, dx ? l.map(r => r.done || r.typed || r.otro || r.weightKg !== '' && r.weightKg != null ? r : { ...r, weightKg: pesoSugerido(dx, r.setNumber, prev, l) }) : l];
  }));
  const [loading, setLoading] = React.useState(true);
  const [sessionRpe, setSessionRpe] = React.useState('');
  // Duración: medida con el reloj hasta que el paciente la corrige (durTocada). El estimado del
  // coach ya no se pone solo: se guardaba como si fuera real.
  const [durationMin, setDurationMin] = React.useState('');
  const [durTocada, setDurTocada] = React.useState(false);
  const durGuardada = React.useRef('');
  const fechaLog = React.useRef(null); // completar una sesión otro día no le cambia la fecha
  const [cerrada, setCerrada] = React.useState(false); // ya tenía RPE: se está corrigiendo, no midiendo
  const RELOJ_KEY = relojKey(client.id, day.id, week);
  const [reloj, setReloj] = React.useState(() => {
    if (isSportDayCB(dayBase)) return {}; // el deporte se anota al terminar: la duración la dice la persona
    const g = leerReloj(RELOJ_KEY);
    if (g.a) return g;
    let q = 0;
    try { q = parseInt(localStorage.getItem('cb_readiness_at_' + client.id)) || 0; } catch (e) {}
    q = Math.max(q, g.q || 0);
    return Date.now() - q < 12 * 36e5 ? { q } : {};
  });
  const [ahora, setAhora] = React.useState(Date.now());
  React.useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), 20000);
    return () => clearInterval(id);
  }, []);
  React.useEffect(() => {
    if (!reloj.q && !reloj.a) return;
    try { localStorage.setItem(RELOJ_KEY, JSON.stringify(reloj)); } catch (e) {}
  }, [reloj]);
  const marcarHora = () => {
    const t = Date.now();
    setAhora(t);
    setReloj(x => ({ ...x, a: x.a || t, b: t, partido: x.partido || !!(x.b && t - x.b > 3 * 36e5) }));
  };
  const medida = medirSesion(reloj, Math.max(ahora, reloj.b || 0));
  const durFinal = durTocada ? durationMin : medida.m || '';
  const [notes, setNotes] = React.useState('');
  const [cardioMin, setCardioMinState] = React.useState('');
  const [cardioRpe, setCardioRpeState] = React.useState('');
  const [rows, setRows] = React.useState({}); // { [program_exercise_id]: [{setNumber, weightKg, reps, rir}] }
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [savedAt, setSavedAt] = React.useState(null);
  const [queuedOffline, setQueuedOffline] = React.useState(false);
  const queuedOfflineRef = React.useRef(false);
  const [velocityZones, setVelocityZones] = React.useState([]);
  React.useEffect(() => {
    window.CBS.listVelocityZones().then(setVelocityZones);
  }, []);
  const [loadFailed, setLoadFailed] = React.useState(false);
  const [loadTry, setLoadTry] = React.useState(0);
  const dirty = React.useRef(false);
  const saving = React.useRef(null); // promesa del guardado en curso, o null
  // Siempre lo último que se tecleó: un guardado que empieza después de esperar a otro (señal
  // lenta) debe mandar esto, no lo que había cuando se programó.
  const latest = React.useRef(null);
  latest.current = {
    rows,
    sessionRpe,
    durationMin: durTocada ? durationMin : durGuardada.current,
    durFinal,
    notes,
    cardioMin,
    cardioRpe,
    exercises: day.exercises
  };
  const timer = React.useRef(null);
  // Borrador local: lo tecleado sobrevive si el celular recarga la app
  const DRAFT_KEY = 'cb_session_draft_' + client.id + '_' + day.id + '_' + week;
  const draftTimer = React.useRef(null);
  React.useEffect(() => {
    if (loading) return;
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({
          rows,
          sessionRpe,
          durationMin: durTocada ? durationMin : '',
          notes,
          cardioMin,
          cardioRpe,
          at: Date.now()
        }));
      } catch (e) {}
    }, 400);
    return () => draftTimer.current && clearTimeout(draftTimer.current);
  }, [rows, sessionRpe, durationMin, durTocada, notes, cardioMin, cardioRpe, loading]);
  const logId = React.useRef(null);
  const [sessionDone, setSessionDone] = React.useState(false);
  const [sessionSummary, setSessionSummary] = React.useState(null);

  // Progreso: solo cuentan las series que el paciente marcó como hechas. El peso y el RIR
  // vienen sugeridos, así que tenerlos llenos NO significa que la serie se haya hecho.
  const principalExercises = day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento');
  const completedSets = principalExercises.reduce((total, dx) => {
    return total + (rows[dx.id] || []).filter(r => r.done).length;
  }, 0);
  // Series sin marcar en las que el paciente sí escribió algo: también se guardan, tal cual.
  const typedOnly = principalExercises.reduce((total, dx) => total + (rows[dx.id] || []).filter(r => !r.done && r.typed).length, 0);
  const totalSets = principalExercises.reduce((total, dx) => total + (dx.sets || 1), 0);
  const progressPct = totalSets > 0 ? Math.round(completedSets / totalSets * 100) : 0;
  // Series ya guardadas que hoy no tienen renglón (el coach quitó una serie o cambió el ejercicio).
  // Al guardar se reescribe la sesión completa, así que se vuelven a mandar para no perderlas.
  const orphanSets = React.useRef([]);
  React.useEffect(() => {
    orphanSets.current = [];
    yaGuardadas.current = {};
    const init = {};
    day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento').forEach(dx => {
      init[dx.id] = Array.from({
        length: dx.sets || 1
      }, (_, i) => ({
        setNumber: i + 1,
        weightKg: '',
        reps: '',
        rir: dx.rir ?? '',
        velocityMs: '',
        done: false
      }));
    });
    // Con mala señal la sesión abre a los 4 s aunque falte "la vez pasada"; cuando llega, se llena lo que siga vacío.
    let abierta = false;
    const buscar = window.CBS.ultimasVeces(client.id, program, week, dayBase, principalExercises.map(dx => dx.exerciseId)).catch(() => ({})).then(prev => {
      setPrevias(prev);
      if (abierta) setRows(filas => conPesos(filas, prev));
      return prev;
    });
    Promise.all([window.CBS.getWorkoutLog(day.id, week, client.id), Promise.race([buscar, new Promise(ok => setTimeout(ok, 4000, {}))])]).then(async ([log, prev]) => {
      if (log && log.loadError) {
        let hasDraft = false;
        try {
          hasDraft = !!localStorage.getItem(DRAFT_KEY);
        } catch (e) {}
        // Esta sesión ya tenía series guardadas y no se pudieron leer: abrirla vacía haría que
        // al guardar se borraran. Se pide reintentar en vez de arriesgar el registro.
        if (day.done && !hasDraft) {
          setLoadFailed(true);
          return;
        }
        log = null;
      }
      if (log) {
        setSessionRpe(log.session_rpe ?? '');
        if (log.sets.length) fechaLog.current = log.date;
        setCerrada(log.session_rpe != null);
        durGuardada.current = log.duration_min ?? '';
        // Sin RPE y con los minutos del estimado: nadie los confirmó, se mide.
        if (log.duration_min != null && (log.session_rpe != null || Number(log.duration_min) !== Number(day.estDurationMin))) {
          setDurationMin(log.duration_min);
          setDurTocada(true);
        }
        setNotes(log.notes || '');
        setCardioMinState(log.cardio_min ?? '');
        setCardioRpeState(log.cardio_rpe ?? '');
        const used = new Set();
        const timesSeen = {}; // el mismo ejercicio puede venir dos veces en el día
        // Otro celular: el cambio por aparato ocupado se reconoce por la línea que quedó en las notas
        const cam = { ...cambios };
        const lineas = [...(log.notes || '').matchAll(/^Ocupado: hizo (.+) en lugar de (.+)\.$/gm)];
        if (lineas.some(m => dayBase.exercises.some(dx => dx.name === m[2] && !cam[dx.id]))) {
          const all = await window.CBS.listExercises().catch(() => []);
          lineas.forEach(m => {
            const dx = dayBase.exercises.find(e => e.name === m[2] && !cam[e.id] && init[e.id]);
            const x = all.find(e => e.name === m[1]);
            if (dx && x && log.sets.some(z => z.exercise_id === x.id)) cam[dx.id] = { de: dx.exerciseId, nombreDe: dx.name, id: x.id, name: x.name, video: x.video_url || null };
          });
          guardarCambios(cam);
        }
        conCambios(cam).forEach(dx => {
          if (!init[dx.id]) return;
          const nth = timesSeen[dx.exerciseId] || 0;
          timesSeen[dx.exerciseId] = nth + 1;
          const mine = log.sets.filter(s => s.exercise_id === dx.exerciseId);
          // init solo trae ejercicios del bloque principal: si el mismo ejercicio también está en el
          // calentamiento, ese renglón no tiene series que llenar (antes tronaba aquí).
          // Se empata por NÚMERO de serie (no por posición): pueden faltar series intermedias
          // porque solo se guardan las hechas.
          init[dx.id] = init[dx.id].map(r => {
            const saved = mine.filter(m => m.set_number === r.setNumber)[nth];
            if (saved) used.add(saved);
            if (saved) yaGuardadas.current[dx.id] = true;
            return saved ? {
              setNumber: r.setNumber,
              weightKg: saved.weight_kg ?? '',
              reps: saved.reps ?? '',
              rir: saved.rir ?? '',
              velocityMs: saved.velocity_ms ?? '',
              done: true
            } : r;
          });
        });
        orphanSets.current = log.sets.filter(x => !used.has(x)).map(x => ({
          exerciseId: x.exercise_id,
          setNumber: x.set_number,
          weightKg: x.weight_kg ?? '',
          reps: x.reps ?? '',
          rir: x.rir ?? '',
          velocityMs: x.velocity_ms ?? ''
        }));
        setSavedAt(Date.now());
      }
      // Si hay borrador reciente de esta misma sesión, manda sobre todo lo demás
      try {
        const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
        if (d && d.at && Date.now() - d.at < 3 * 60 * 60 * 1000 && d.rows) {
          Object.keys(d.rows).forEach(k => {
            // Un borrador de la versión anterior no trae "done": se deduce de lo guardado o las reps.
            if (init[k]) init[k] = d.rows[k].map((r, i) => r.done === undefined ? {
              ...r,
              done: !!(init[k][i] && init[k][i].done) || r.reps !== '' && r.reps != null
            } : r);
          });
          if (d.sessionRpe !== undefined && d.sessionRpe !== '') setSessionRpe(d.sessionRpe);
          if (d.durationMin !== undefined && d.durationMin !== '' && Number(d.durationMin) !== Number(day.estDurationMin)) {
            setDurationMin(d.durationMin);
            setDurTocada(true);
          }
          if (d.notes) setNotes(d.notes);
          if (d.cardioMin !== undefined && d.cardioMin !== '') setCardioMinState(d.cardioMin);
          if (d.cardioRpe !== undefined && d.cardioRpe !== '') setCardioRpeState(d.cardioRpe);
        } else if (d) {
          localStorage.removeItem(DRAFT_KEY);
        }
      } catch (e) {}
      abierta = true;
      setRows(conPesos(init, prev));
      setLoading(false);
    });
  }, [day.id, week, loadTry]);
  const persistOnce = async silent => {
    const snap = latest.current;
    if (!silent) {
      setErr('');
      setBusy(true);
    }
    dirty.current = false; // lo que se teclee durante el envío lo vuelve a marcar
    const sets = [];
    snap.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento').forEach(dx => (snap.rows[dx.id] || []).filter(r => r.done || r.typed).forEach(r => sets.push({
      exerciseId: dx.exerciseId,
      setNumber: r.setNumber,
      weightKg: r.weightKg,
      reps: r.reps,
      rir: r.rir,
      velocityMs: r.velocityMs
    })));
    sets.push(...orphanSets.current);
    const res = await window.CBS.saveWorkoutSession(client.id, program.coach_id, program.id, day.id, week, {
      date: fechaLog.current || CB.TODAY,
      sessionRpe: snap.sessionRpe,
      durationMin: silent ? snap.durationMin : snap.durFinal,
      notes: snap.notes,
      cardioMin: snap.cardioMin,
      cardioRpe: snap.cardioRpe,
      sets,
      cierre: !silent
    });
    if (!silent) setBusy(false);
    if (res.logId) logId.current = res.logId;
    if (res.error) {
      dirty.current = true;
      setErr(res.error);
      return false;
    }
    setSavedAt(Date.now());
    setQueuedOffline(!!res.queuedOffline);
    queuedOfflineRef.current = !!res.queuedOffline;
    return true;
  };
  // Los guardados van de uno en uno. Si ya hay uno en camino, este espera a que termine y
  // luego manda lo más reciente; así "Terminar" nunca dice "guardado" sin haber guardado.
  const persist = async silent => {
    if (loading) return false;
    if (silent && saving.current) {
      await saving.current;
      if (!dirty.current) return true; // otro guardado ya mandó lo último
    }
    while (saving.current) await saving.current;
    const run = persistOnce(silent).catch(e => {
      dirty.current = true;
      setBusy(false);
      setErr(e && e.message || 'No se pudo guardar. Intenta de nuevo.');
      return false;
    });
    saving.current = run;
    const ok = await run;
    if (saving.current === run) saving.current = null;
    return ok;
  };

  // autoguardado: un momento después de cada cambio (evita escribir en cada tecla)
  React.useEffect(() => {
    if (!dirty.current || loading) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => persist(true), 900);
    return () => clearTimeout(timer.current);
  }, [rows, sessionRpe, durationMin, notes, cardioMin, cardioRpe]);

  // respaldo: si el paciente minimiza, cambia de app o bloquea el celular, guarda de inmediato
  React.useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden' && dirty.current) persist(true);
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
    };
  }, [rows, sessionRpe, durationMin, notes, cardioMin, cardioRpe]);
  // Cambiar el peso de una serie lo pasa a las de abajo que iban a salir con el mismo y nadie ha tocado.
  const siguenIgual = React.useRef(null);
  const alTocarPeso = (dxId, idx) => {
    const v = r => String(r.weightKg ?? ''), l = rows[dxId];
    siguenIgual.current = { serie: dxId + idx, n: l.filter((r, j) => j > idx && !r.done && !r.typed && !r.otro && v(r) === v(l[idx])).map(r => r.setNumber) };
  };
  const setCell = (dxId, idx, field, value) => {
    if (value && (field === 'reps' || field === 'done')) marcarHora();
    const copian = field === 'weightKg' && (siguenIgual.current || {}).serie === dxId + idx ? siguenIgual.current.n : [];
    setRows({
      ...rows,
      [dxId]: rows[dxId].map((r, i) => copian.includes(r.setNumber) && !r.done ? { ...r, weightKg: value } : i === idx ? {
        ...r,
        [field]: value,
        // Escribir las reps ya dice que la serie se hizo: se marca sola.
        // Borrarlas la desmarca, como quitar la palomita a mano.
        ...(field === 'reps' ? { done: value !== '' } : null),
        // Peso, RIR o velocidad escritos por el paciente: se conservan aunque borre las reps.
        ...(field !== 'reps' && field !== 'done' && value !== '' ? { otro: true } : null),
        // "typed" = lo escribió el paciente (no venía sugerido): se guarda aunque no lleve palomita.
        // Quitar la palomita a mano sí la descarta: es una decisión suya.
        typed: field === 'done' ? false : field === 'reps' && value === '' ? !!r.otro : value !== '' || !!r.typed
      } : r)
    });
    dirty.current = true;
  };
  /* Las repeticiones las dice siempre el paciente: tocando el número o escribiéndolo. El círculo solo no marca una serie vacía,
     abre sus números. Los números salen en una sola serie a la vez: la que sigue, o la que se eligió con el círculo. */
  const [elegida, setElegida] = React.useState(null); // { dx, i, falta }
  const [ultimo, setUltimo] = React.useState(null); // id del último ejercicio en que se marcó algo
  const sinReps = r => r.reps === '' || r.reps == null;
  const ultimoToque = React.useRef(0);
  const marcarSerie = (dx, i, reps) => {
    const r = rows[dx.id][i];
    if (reps != null) {
      if (Date.now() - ultimoToque.current < 400) return; // un doble toque no llena también la serie que sigue
      ultimoToque.current = Date.now();
    } else if (r.done || sinReps(r) && !esTiempoReps(dx.reps)) {
      setElegida({ dx: dx.id, i, falta: !r.done });
      return r.done ? setCell(dx.id, i, 'done', false) : undefined;
    }
    marcarHora();
    const filas = { ...rows, [dx.id]: rows[dx.id].map((z, k) => k === i ? { ...z, reps: reps ?? z.reps, done: true, typed: false } : z) };
    setRows(filas);
    setElegida(null);
    setUltimo(dx.id);
    dirty.current = true;
    descansar(dx, filas, i);
  };
  // Escribirlas también marca la serie; ahí el descanso arranca al soltar la casilla, no con el primer dígito.
  const escribiendo = React.useRef(null);
  const escribirReps = (dx, i, v) => {
    if (v !== '' && !rows[dx.id][i].done) escribiendo.current = dx.id + i;
    setCell(dx.id, i, 'reps', v);
  };
  const soltarReps = (dx, i) => {
    if (escribiendo.current !== dx.id + i) return;
    escribiendo.current = null;
    if (!rows[dx.id][i].done) return;
    setElegida(null);
    setUltimo(dx.id);
    descansar(dx, rows, i);
  };
  const serieActiva = () => {
    const e = elegida && (rows[elegida.dx] || [])[elegida.i];
    if (e && !e.done) return elegida;
    const dx = ultimo ? siguiente(principalExercises.find(z => z.id === ultimo) || principalExercises[0], rows) : principalExercises.find(z => pendiente(z, rows));
    return dx && dx.pillar !== 'sistemas_energeticos' && !esTiempoReps(dx.reps) ? { dx: dx.id, i: rows[dx.id].findIndex(r => !r.done) } : null;
  };
  const numerosDe = (dx, i, oscuro) => {
    const a = serieActiva();
    return a && a.dx === dx.id && a.i === i ? React.createElement(CuantasHiciste, { serie: rows[dx.id][i].setNumber, ejercicio: dx.name, numeros: numerosReps(dx.reps, previas[dx.exerciseId]), falta: a.falta, oscuro, onElegir: n => marcarSerie(dx, i, n) }) : null;
  };
  const esCombo = dx => !!dx.comboType && dx.comboType !== 'normal';
  const grupoDe = dx => esCombo(dx) ? principalExercises.filter(e => esCombo(e) && e.comboGroup === dx.comboGroup) : [dx];
  const pendiente = (dx, filas) => (filas[dx.id] || []).find(r => !r.done);
  const siguiente = (dx, filas) => {
    const k = principalExercises.findIndex(e => e.id === dx.id);
    // En una biserie sigue el compañero que va una serie atrás, no el mismo ejercicio
    return grupoDe(dx).filter(e => pendiente(e, filas)).sort((a, b) => pendiente(a, filas).setNumber - pendiente(b, filas).setNumber)[0] || principalExercises.find((e, j) => j > k && pendiente(e, filas)) || principalExercises.find(e => pendiente(e, filas));
  };
  // El descanso arranca solo. En biseries y triseries, hasta terminar la vuelta; y nunca después de la última serie del día.
  const descansar = (dx, filas, i) => {
    const g = grupoDe(dx), c = descanso.d;
    if (!autoDescanso || !dx.restSec || !siguiente(dx, filas) || g[g.length - 1].id !== dx.id) return;
    if (c && c.dx === dx.id && c.i === i && descanso.faltan > 0) return; // corrigió la misma serie: el descanso sigue donde iba
    descanso.empieza(dx.restSec, { dx: dx.id, i });
  };
  const cambiarHoy = (dx, x) => {
    guardarCambios({ ...cambios, [dx.id]: { de: dx.exerciseId, nombreDe: dx.name, id: x.id, name: x.name, video: x.video_url || null, prev: rows[dx.id] } });
    // El peso sugerido era del otro ejercicio
    setRows({ ...rows, [dx.id]: rows[dx.id].map(r => ({ ...r, weightKg: '', reps: '', velocityMs: '', done: false, typed: false, otro: false })) });
    setNotes(conLinea(notes, lineaOcupado(x.name, dx.name)));
    dirty.current = true;
  };
  const volverAlOriginal = dx => {
    const c = cambios[dx.id];
    const next = { ...cambios };
    delete next[dx.id];
    guardarCambios(next);
    if (c.prev) setRows({ ...rows, [dx.id]: c.prev });
    setNotes(sinLinea(notes, lineaOcupado(c.name, c.nombreDe)));
    dirty.current = true;
  };
  const avisarTiempo = linea => {
    setNotes(conLinea(notes, linea));
    dirty.current = true;
  };
  // Intervalos (sistemas energéticos): no tienen renglones que llenar, se marcan completos.
  const isBlockDone = dx => (rows[dx.id] || []).length > 0 && rows[dx.id].every(r => r.done);
  const toggleBlockDone = dx => {
    const next = !isBlockDone(dx);
    if (next) marcarHora();
    setRows({
      ...rows,
      [dx.id]: (rows[dx.id] || []).map(r => ({ ...r, done: next }))
    });
    dirty.current = true;
  };
  const doneButton = (dx, r, i, dark) => /*#__PURE__*/React.createElement("button", {
    type: 'button',
    role: 'checkbox',
    'aria-checked': !!r.done,
    'aria-label': 'Serie ' + r.setNumber + ' de ' + dx.name + ' hecha',
    onClick: () => marcarSerie(dx, i),
    style: {
      width: 44,
      height: 44,
      padding: 0,
      borderRadius: 12,
      border: '2px solid ' + (r.done ? '#047857' : dark ? '#64748B' : cbColors.zinc400),
      background: r.done ? '#047857' : 'transparent',
      color: '#fff',
      fontSize: 20,
      fontWeight: 800,
      lineHeight: 1,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, r.done ? '\u2713' : '');
  const blockDoneButton = (dx, dark) => /*#__PURE__*/React.createElement("button", {
    type: 'button',
    role: 'checkbox',
    'aria-checked': isBlockDone(dx),
    onClick: () => toggleBlockDone(dx),
    style: {
      width: '100%',
      minHeight: 44,
      marginTop: 8,
      borderRadius: 12,
      border: '2px solid ' + (isBlockDone(dx) ? '#047857' : dark ? '#64748B' : cbColors.zinc400),
      background: isBlockDone(dx) ? '#047857' : 'transparent',
      color: isBlockDone(dx) || dark ? '#fff' : cbColors.zinc700,
      fontSize: 14,
      fontWeight: 700,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, isBlockDone(dx) ? '\u2713 Hecho' : 'Marcar como hecho');
  const velocityZoneOf = dx => velocityZones.find(z => z.id === dx.velocityZone);
  const velocityFmtRange = (min, max) => min != null && max != null ? min + '\u2013' + max : min != null ? '\u2265' + min : max != null ? '\u2264' + max : '--';
  const velocityTargetLine = dx => {
    const z = velocityZoneOf(dx);
    if (!z) return null;
    const cat = dx.velocityCategory;
    const prefix = cat === 'empuje' ? 'push' : cat === 'inferior' ? 'lower' : cat === 'traccion' ? 'pull' : null;
    const vmpTxt = prefix ? velocityFmtRange(z['vmp_' + prefix + '_min'], z['vmp_' + prefix + '_max']) + ' m/s' : null;
    const loadTxt = velocityFmtRange(z.load_pct_min, z.load_pct_max) + '% 1RM';
    const level = dx.zoneLevel || 'general';
    const vlossField = level === 'especifico' ? 'specific' : level === 'rendimiento' ? 'performance' : 'general';
    const vlossTxt = velocityFmtRange(z['vloss_' + vlossField + '_min'], z['vloss_' + vlossField + '_max']) + '%';
    const rirTxt = z.rir_min != null ? '\u2265' + z.rir_min + ' RIR' : 'sin RIR de referencia';
    return z.name + (vmpTxt ? ' \xB7 ' + vmpTxt : '') + ' \xB7 ' + loadTxt + ' \xB7 p\xE9rdida de velocidad m\xE1x. ' + vlossTxt + ' (' + rirTxt + ')';
  };
  const velocitySetWarning = (dx, idx) => {
    const z = velocityZoneOf(dx);
    if (!z) return null;
    const list = rows[dx.id] || [];
    const r = list[idx];
    if (!r || r.velocityMs === '' || r.velocityMs == null) return null;
    const v = parseFloat(r.velocityMs);
    if (isNaN(v)) return null;
    const cat = dx.velocityCategory;
    const prefix = cat === 'empuje' ? 'push' : cat === 'inferior' ? 'lower' : cat === 'traccion' ? 'pull' : null;
    const vmin = prefix ? z['vmp_' + prefix + '_min'] : null;
    const best = list.reduce((m, rr) => {
      const vv = parseFloat(rr.velocityMs);
      return !isNaN(vv) && vv > m ? vv : m;
    }, 0);
    const level = dx.zoneLevel || 'general';
    const vlossField = level === 'especifico' ? 'specific' : level === 'rendimiento' ? 'performance' : 'general';
    const vlossMax = z['vloss_' + vlossField + '_max'];
    const lossPct = best > 0 ? (best - v) / best * 100 : 0;
    if (vmin != null && v < vmin) return 'Por debajo del objetivo (' + vmin + ' m/s)';
    if (vlossMax != null && best > 0 && lossPct > vlossMax) return 'P\xE9rdida de velocidad ' + Math.round(lossPct) + '% (l\xEDmite ' + vlossMax + '%)';
    return null;
  };
  const setRpe = v => {
    setSessionRpe(v);
    dirty.current = true;
  };
  const setDur = v => {
    setDurTocada(true);
    setDurationMin(v);
    dirty.current = true;
  };
  const setNts = v => {
    setNotes(v);
    dirty.current = true;
  };
  const setCardioMin = v => {
    if (v) marcarHora();
    setCardioMinState(v);
    dirty.current = true;
  };
  const setCardioRpe = v => {
    setCardioRpeState(v);
    dirty.current = true;
  };
  const [kiosk, setKiosk] = React.useState(false);
  // Conversor lb<->kg para el campo de peso -- el dato SIEMPRE se guarda en kg (lo que ya usa
  // el resto de la app: tonelaje, weight_ref, histórico); la unidad es POR EJERCICIO (no global)
  // porque algunos clientes usan equipo en kg y otro en libras dentro de la misma sesión.
  // La unidad se recuerda en el teléfono, también la de un solo ejercicio (esa máquina en libras sigue en libras).
  const UNIDAD_KEY = 'cb_unidad_' + client.id;
  const [units, setUnits] = React.useState(() => { try { return JSON.parse(localStorage.getItem(UNIDAD_KEY) || '{}') || {}; } catch (e) { return {}; } });
  const guardarUnidades = u => { setUnits(u); try { localStorage.setItem(UNIDAD_KEY, JSON.stringify(u)); } catch (e) {} };
  const exDe = dxId => (day.exercises.find(e => e.id === dxId) || {}).exerciseId;
  const globalUnit = units.todo || 'kg';
  const getUnit = dxId => units[exDe(dxId)] || globalUnit;
  const toggleUnit = dxId => guardarUnidades({ ...units, [exDe(dxId)]: getUnit(dxId) === 'lb' ? 'kg' : 'lb' });
  // Botón global: cambia TODOS los ejercicios de un jalón; el de cada ejercicio sigue disponible.
  const toggleAllUnits = () => guardarUnidades({ todo: globalUnit === 'kg' ? 'lb' : 'kg' });
  const LB_PER_KG = 2.2046226218;
  const kgToLb = kg => Math.round(kg * LB_PER_KG * 10) / 10;
  const lbToKg = lb => Math.round(lb / LB_PER_KG * 100) / 100;
  const weightDisplay = (kg, dxId) => kg === '' || kg == null ? '' : getUnit(dxId) === 'lb' ? kgToLb(kg) : kg;
  const lineaPrevia = dx => {
    const p = previas[dx.exerciseId], u = getUnit(dx.id), nuevo = pesoDelPlan(dx, previas), en = nuevo && pesoEn(nuevo, u) + ' ' + u + '.';
    const antes = p ? 'La vez pasada, ' + CB.fmtDate(p.fecha) + (p.descarga ? ' (descarga)' : '') + ': ' + textoSeries(p.series, u) : '';
    const top = p ? Math.max(0, ...p.series.map(x => x.kg || 0)) : 0;
    const coach = !nuevo || nuevo === top ? '' : !pesoDelCoach(dx) ? top ? 'En tu plan van ' + en : '' : top ? 'Tu coach te ' + (nuevo > top ? 'subió' : 'bajó') + ' a ' + en : 'Empieza con ' + en;
    return { coach, antes };
  };
  const setCellWeightKg = (dxId, idx, typedValue) => {
    if (typedValue === '') return setCell(dxId, idx, 'weightKg', '');
    const n = parseFloat(typedValue);
    if (isNaN(n)) return setCell(dxId, idx, 'weightKg', typedValue);
    setCell(dxId, idx, 'weightKg', getUnit(dxId) === 'lb' ? lbToKg(n) : n);
  };
  const [ivTimer, setIvTimer] = React.useState(() => {
    // Si había un timer de intervalos corriendo cuando se recargó la página, lo retomamos
    try {
      const saved = JSON.parse(localStorage.getItem(IV_STORAGE_KEY) || 'null');
      if (saved && saved.phase !== 'done') {
        const found = day.exercises.find(e => e.id === saved.dxId);
        if (found) return found;
      }
    } catch (e) {}
    return null;
  }); // dx con el timer de intervalos abierto, o null
  const [muscleShow, setMuscleShow] = React.useState({});
  const descanso = useDescanso();
  const [autoDescanso, setAutoDescanso] = React.useState(() => { try { return localStorage.getItem('cb_descanso_auto') !== '0'; } catch (e) { return true; } });
  const cambiarAuto = () => { const v = !autoDescanso; setAutoDescanso(v); try { localStorage.setItem('cb_descanso_auto', v ? '1' : '0'); } catch (e) {} };
  // Cuando el descanso aparece, crece o se quita, la página se recorre lo mismo: los números se quedan donde está el dedo.
  const bajoDescanso = React.useRef(null), dondeIba = React.useRef({});
  React.useLayoutEffect(() => {
    const e = bajoDescanso.current, y = e && e.offsetTop, antes = dondeIba.current;
    if (e && antes.e === e && antes.y !== y) window.scrollBy(0, y - antes.y);
    dondeIba.current = { e, y };
  });
  // Al terminar el último renglón de un ejercicio, el descanso pregunta cuántas más podía: así el RIR guardado es real.
  const barraDescanso = () => {
    if (!descanso.d) return null;
    const dx = principalExercises.find(e => e.id === descanso.d.dx);
    const s = dx ? siguiente(dx, rows) : null, filas = dx && rows[dx.id] || [];
    const pregunta = dx && filas.length && filas.every(r => r.done) && !['movilidad', 'activacion', 'core', 'balance', 'sistemas_energeticos'].includes(dx.pillar) && dx.rir != null;
    return React.createElement(BarraDescanso, { descanso, rir: descanso.d.rir, sigue: s ? 'Sigue: ' + s.name + ', serie ' + pendiente(s, rows).setNumber + ' de ' + rows[s.id].length : 'Respira y toma agua',
      onRir: pregunta ? n => { setCell(dx.id, filas.length - 1, 'rir', n); descanso.anota({ rir: n }); } : null });
  };
  // Cardio: una sola tarjeta. Si el coach no lo pidió, queda cerrada por si el paciente hizo algo y lo quiere anotar.
  const [verCardio, setVerCardio] = React.useState(false);
  const tarjetaCardio = plan => {
    const h = React.createElement;
    const campos = h("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } }, h(Field, { label: 'Minutos que hiciste' }, h(NumInput, { value: cardioMin, onChange: e => setCardioMin(e.target.value) })), h(Field, { label: 'Esfuerzo, del 1 al 10' }, h(NumInput, { value: cardioRpe, onChange: e => setCardioRpe(e.target.value), step: '0.5', min: '1', max: '10' })));
    if (!plan && !verCardio && !cardioMin && !cardioRpe) return h("button", { type: 'button', onClick: () => setVerCardio(true), style: { minHeight: 48, borderRadius: 16, border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, color: cbColors.zinc700, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer' } }, '¿Hiciste cardio? Agrégalo');
    return h(Card, { pad: 14 }, h("div", { style: { fontSize: 13.5, fontWeight: 700, marginBottom: plan ? 4 : 10 } }, 'Cardio'), plan ? h("div", { style: { fontSize: 15, color: cbColors.zinc600, marginBottom: 10 } }, plan) : null, campos);
  };
  // null | texto de la pregunta: terminar con series sin marcar se pregunta en la misma pantalla, no en una ventana
  const [confirmar, setConfirmar] = React.useState(null);
  const finish = async seguro => {
    if (!sessionRpe || !durFinal) {
      setErr(!sessionRpe ? 'Falta decir qué tan pesada fue la sesión.' : 'Falta decir cuánto duró la sesión.');
      const z = document.getElementById('cb-cierre-sesion');
      if (z) z.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setErr('');
    const missing = totalSets - completedSets;
    if (missing > 0 && seguro !== true) return setConfirmar((completedSets === 0 ? 'No marcaste ninguna serie como hecha.' : 'Te ' + (missing === 1 ? 'falta 1 serie' : 'faltan ' + missing + ' series') + ' por marcar.') + (typedOnly > 0 ? ' En ' + typedOnly + (typedOnly === 1 ? ' escribiste datos sin marcarla' : ' escribiste datos sin marcarlas') + ': se guarda' + (typedOnly === 1 ? '' : 'n') + ' como est\u00e1' + (typedOnly === 1 ? '' : 'n') + '.' : '') + ' Las que no tocaste no se guardan.');
    setConfirmar(null);
    if (timer.current) clearTimeout(timer.current); // el guardado de aquí ya incluye lo que iba a autoguardar
    setBusy(true);
    const ok = await persist(false);
    setBusy(false);
    if (ok) {
      if (draftTimer.current) clearTimeout(draftTimer.current);
      try {
        localStorage.removeItem(DRAFT_KEY);
        localStorage.removeItem(RELOJ_KEY);
      } catch (e) {}
    }
    if (ok) {
      // Calcular resumen
      const totalKg = principalExercises.reduce((t, dx) => {
        return t + (rows[dx.id] || []).filter(r => r.done).reduce((s, r) => s + (parseFloat(r.weightKg) || 0) * (parseInt(r.reps) || 0), 0);
      }, 0);
      setSessionSummary({
        dayName: day.name,
        week,
        exercises: principalExercises.length,
        sets: completedSets,
        tonnage: Math.round(totalKg),
        rpe: sessionRpe,
        duration: durFinal,
        queuedOffline: queuedOfflineRef.current,
        // En descarga se baja el peso a propósito: no se compara.
        filas: principalExercises.map(dx => {
          const hoy = (rows[dx.id] || []).filter(r => r.done).map(r => ({ kg: parseFloat(r.weightKg) || null, reps: r.reps === '' || r.reps == null ? null : parseInt(r.reps) }));
          const p = previas[dx.exerciseId];
          return { ex: dx.exerciseId, name: dx.name, u: getUnit(dx.id), hoy, antes: p && p.series, c: p && !p.descarga && faseSemana !== 'descarga' ? comparaSeries(hoy, p.series) : null };
        }).filter(f => f.hoy.length)
      });
      setSessionDone(true);
      window.scrollTo(0, 0);
      const ids = principalExercises.map(dx => dx.exerciseId);
      if (logId.current) window.CBS.pesosMaximos(client.id, ids, logId.current).then(max => setSessionSummary(x => x && { ...x, max })).catch(() => {});
    }
  };
  const preguntaCierre = oscuro => React.createElement("div", { role: 'alertdialog', 'aria-label': 'Terminar con series sin marcar', style: { background: oscuro ? '#1E293B' : cbColors.cardBg, color: oscuro ? '#fff' : cbColors.zinc900, border: '1px solid ' + (oscuro ? '#334155' : cbColors.zinc200), borderRadius: 22, padding: 18, fontSize: 15, lineHeight: 1.5 } }, confirmar,
    React.createElement("div", { style: { display: 'flex', gap: 10, marginTop: 14 } }, React.createElement(Btn, { variant: 'outline', style: { flex: 1, minHeight: 50, justifyContent: 'center', fontSize: 15 }, onClick: () => setConfirmar(null) }, 'Seguir anotando'), React.createElement(Btn, { style: { flex: 1, minHeight: 50, justifyContent: 'center', fontSize: 15, background: cbColors.marca }, disabled: busy, onClick: () => finish(true) }, busy ? 'Guardando…' : 'Terminar así')));
  if (loadFailed) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '48px 20px',
        textAlign: 'center',
        color: cbColors.zinc500,
        fontSize: 14,
        lineHeight: 1.5
      }
    }, "No se pudo cargar lo que ya registraste en esta sesi\xF3n. Tus series siguen guardadas. Revisa tu se\xF1al e intenta de nuevo.", /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 10,
        justifyContent: 'center',
        marginTop: 18
      }
    }, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onBack
    }, "Volver"), /*#__PURE__*/React.createElement(Btn, {
      onClick: () => {
        setLoadFailed(false);
        setLoadTry(n => n + 1);
      }
    }, "Reintentar")));
  }
  if (sessionDone && sessionSummary) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        alignItems: 'center',
        padding: '32px 16px',
        textAlign: 'center'
      },
      "data-screen-label": "Cliente \xB7 Sesi\xF3n completada"
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 56
      }
    }, /*#__PURE__*/React.createElement(CbIcon, { name: 'trofeo', size: 64, width: 1.5, color: cbColors.ok700 })), /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 800,
        fontSize: 22
      }
    }, "\xA1Sesi\xF3n completada!"), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 15,
        color: cbColors.zinc600
      }
    }, sessionSummary.dayName, " \xB7 Semana ", sessionSummary.week), sessionSummary.queuedOffline ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.amber700,
        background: cbColors.amber100 || '#FEF3C7',
        padding: '8px 14px',
        borderRadius: 10,
        maxWidth: 320
      }
    }, "Sin se\xF1al por ahora: se guard\xF3 en tu tel\xE9fono y se subir\xE1 solo en cuanto tengas conexi\xF3n otra vez") : null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 12,
        width: '100%',
        maxWidth: 340
      }
    }, (isSportDayCB(day) ? [['racha', sessionSummary.rpe, 'esfuerzo de 10'], ['entreno', sessionSummary.duration + ' min', 'duración']] : [['entreno', sessionSummary.exercises, 'ejercicios'], ['progreso', sessionSummary.sets, 'series totales'], ['peso', sessionSummary.tonnage > 0 ? (sessionSummary.tonnage / 1000).toFixed(1) + ' t' : '—', 'tonelaje'], ['racha', sessionSummary.rpe || '—', 'RPE de sesión']]).map(([icon, val, label]) => /*#__PURE__*/React.createElement(Card, {
      key: label,
      pad: 16,
      style: {
        textAlign: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 22
      }
    }, /*#__PURE__*/React.createElement(CbIcon, { name: icon, color: cbColors.emerald700, style: { margin: '0 auto' } })), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 22,
        fontWeight: 800,
        color: cbColors.emerald600,
        margin: '4px 0'
      }
    }, val), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        color: cbColors.zinc600
      }
    }, label)))), /*#__PURE__*/React.createElement(ComparaSesion, { resumen: sessionSummary }), /*#__PURE__*/React.createElement(Btn, {
      style: {
        width: '100%',
        maxWidth: 340,
        minHeight: 52,
        justifyContent: 'center',
        fontSize: 16,
        background: cbColors.marca
      },
      onClick: onBack
    }, "Volver al inicio"));
  }
  if (isSportDayCB(day) && !loading) {
    const rpeNum = Math.round(parseFloat(sessionRpe)) || 0;
    const h = React.createElement;
    return h("div", {
      style: { display: 'flex', flexDirection: 'column', gap: 14 },
      "data-screen-label": "Cliente \xB7 Sesi\xF3n de deporte"
    }, h("div", {
      style: { display: 'flex', alignItems: 'center', gap: 10 }
    }, h(Btn, { variant: "outline", size: "sm", onClick: onBack }, "Volver"), h("div", { style: { flex: 1 } }, h("div", {
      style: { fontWeight: 800, fontSize: 16 }
    }, day.name), h("div", {
      style: { fontSize: 13.5, color: cbColors.zinc600 }
    }, sportLabelCB(day), ", semana ", week)), savedAt ? h("span", {
      style: { fontSize: 13, color: queuedOffline ? cbColors.amber700 : cbColors.ok600 }
    }, queuedOffline ? "Guardado en tu tel\xE9fono" : "Guardado") : null), h(Card, { pad: 18 }, h("div", {
      style: { fontWeight: 700, fontSize: 17 }
    }, "\xBFQu\xE9 tan pesada fue la sesi\xF3n completa?"), h("div", {
      style: { fontSize: 14, color: cbColors.zinc600, margin: '4px 0 12px' }
    }, "Del 1 al 10. Si puedes, contesta unos 30 minutos despu\xE9s de terminar."), h("div", {
      role: "group",
      "aria-label": "Esfuerzo del 1 al 10",
      style: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }
    }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => h("button", {
      key: n,
      "aria-pressed": rpeNum === n,
      onClick: () => setRpe(n),
      style: {
        minHeight: 50,
        borderRadius: 14,
        border: '1px solid ' + (rpeNum === n ? cbColors.sel : cbColors.zinc200),
        background: rpeNum === n ? cbColors.sel : cbColors.cardBg,
        color: rpeNum === n ? '#fff' : cbColors.zinc700,
        fontSize: 17,
        fontWeight: 700,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, n))), h("div", {
      style: { fontSize: 14, fontWeight: 700, color: cbColors.emerald700, minHeight: 20, marginTop: 10 }
    }, RPE_WORDS_CB[rpeNum] || '')), h(Card, { pad: 18 }, h(DuracionBotones, { value: durationMin, texto: "De toda la sesión.", preguntar: true, onChange: setDur }), h(Field, {
      label: "Notas (opcional)",
      style: { marginTop: 12 }
    }, h(TextArea, {
      rows: 3,
      value: notes,
      onChange: e => setNts(e.target.value),
      placeholder: "Rounds, golpes fuertes, alg\xFAn dolor o algo que tu coach deba saber"
    }))), err ? h("div", {
      style: { background: cbColors.red100, color: cbColors.red700, fontSize: 15, padding: '9px 13px', borderRadius: 12 }
    }, err) : null, h(Btn, {
      size: "lg",
      style: { minHeight: 54, justifyContent: 'center', fontSize: 16, fontWeight: 700, background: cbColors.marca },
      onClick: () => finish(),
      disabled: busy
    }, busy ? 'Guardando\u2026' : 'Terminar y guardar sesi\xF3n'));
  }
  if (kiosk) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        background: '#0F172A',
        minHeight: '100vh',
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        overflowAnchor: 'none'
      },
      "data-screen-label": "Cliente \xB7 Sesi\xF3n (Tablet)"
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        color: '#fff'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 800,
        fontSize: 22
      }
    }, day.name), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        color: '#94A3B8'
      }
    }, "Semana ", week, " \xB7 ", client.name)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 10,
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        color: '#94A3B8',
        fontWeight: 600
      }
    }, completedSets, "/", totalSets, " series"), /*#__PURE__*/React.createElement("button", {
      onClick: toggleAllUnits,
      title: 'Cambiar TODOS los ejercicios a ' + (globalUnit === 'kg' ? 'libras' : 'kilos'),
      style: {
        border: '1px solid #334155',
        background: '#1E293B',
        color: '#94A3B8',
        borderRadius: 10,
        padding: '8px 14px',
        fontSize: 13,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, globalUnit === 'kg' ? 'kg \u2192 lb' : 'lb \u2192 kg'), /*#__PURE__*/React.createElement("button", {
      onClick: () => setKiosk(false),
      style: {
        border: '1px solid #334155',
        background: '#1E293B',
        color: '#94A3B8',
        borderRadius: 10,
        padding: '8px 14px',
        fontSize: 13,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, "\u22A1 Salir"))), barraDescanso(), /*#__PURE__*/React.createElement("div", {
      ref: bajoDescanso,
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: 14
      }
    }, principalExercises.map(dx => /*#__PURE__*/React.createElement("div", {
      key: dx.id,
      style: {
        background: '#1E293B',
        borderRadius: 16,
        padding: 20
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        color: '#fff',
        fontWeight: 800,
        fontSize: 18,
        marginBottom: 4
      }
    }, dx.name), /*#__PURE__*/React.createElement("div", {
      style: {
        color: '#94A3B8',
        fontSize: 13,
        marginBottom: 14
      }
    }, planEnPalabras(dx).series, /*#__PURE__*/React.createElement("div", null, planEnPalabras(dx).como), [lineaPrevia(dx).coach, lineaPrevia(dx).antes].filter(Boolean).map(l => /*#__PURE__*/React.createElement("div", { key: l, style: { color: '#E2E8F0', marginTop: 4, fontSize: 14, fontWeight: 600 } }, l))), dx.technique ? /*#__PURE__*/React.createElement("div", {
      style: {
        color: '#FBBF24',
        fontSize: 12.5,
        fontWeight: 700,
        marginTop: -8,
        marginBottom: 14
      }
    }, techniqueSummaryCB(dx)) : null, dx.pillar !== 'sistemas_energeticos' ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: dx.velocityZone ? '28px 1fr 1fr 1fr 1fr 44px' : '28px 1fr 1fr 1fr 44px',
        gap: 8,
        alignItems: 'center',
        marginBottom: 12
      }
    }, (dx.velocityZone ? ['Set', 'Peso', 'Reps', 'RIR', 'm/s', 'Hecha'] : ['Set', 'Peso', 'Reps', 'RIR', 'Hecha']).map(h => /*#__PURE__*/React.createElement("div", {
      key: h,
      onClick: h === 'Peso' ? () => toggleUnit(dx.id) : undefined,
      title: h === 'Peso' ? 'Cambiar a ' + (getUnit(dx.id) === 'kg' ? 'libras' : 'kilos') + ' solo para este ejercicio' : undefined,
      style: {
        fontSize: 12,
        color: '#64748B',
        textTransform: 'uppercase',
        fontWeight: 600,
        cursor: h === 'Peso' ? 'pointer' : 'default',
        textDecoration: h === 'Peso' ? 'underline dotted' : 'none',
        textUnderlineOffset: h === 'Peso' ? 2 : undefined
      }
    }, h === 'Peso' ? 'Peso ' + getUnit(dx.id) : h)), (rows[dx.id] || []).map((r, i) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: i
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        color: '#94A3B8',
        fontWeight: 700,
        fontSize: 16
      }
    }, r.setNumber), /*#__PURE__*/React.createElement("input", {
      type: "number",
      value: weightDisplay(r.weightKg, dx.id),
      onFocus: () => alTocarPeso(dx.id, i),
      onChange: e => setCellWeightKg(dx.id, i, e.target.value),
      style: {
        background: '#0F172A',
        border: '1px solid #334155',
        borderRadius: 8,
        padding: '10px 8px',
        color: '#fff',
        fontSize: 18,
        fontWeight: 700,
        textAlign: 'center',
        width: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        fontFamily: 'inherit'
      }
    }), /*#__PURE__*/React.createElement("input", {
      type: "number",
      value: r.reps,
      onChange: e => escribirReps(dx, i, e.target.value),
      onBlur: () => soltarReps(dx, i),
      style: {
        background: '#0F172A',
        border: '1px solid #334155',
        borderRadius: 8,
        padding: '10px 8px',
        color: '#fff',
        fontSize: 18,
        fontWeight: 700,
        textAlign: 'center',
        width: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        fontFamily: 'inherit'
      }
    }), /*#__PURE__*/React.createElement("input", {
      type: "number",
      value: r.rir,
      onChange: e => setCell(dx.id, i, 'rir', e.target.value),
      style: {
        background: '#0F172A',
        border: '1px solid #334155',
        borderRadius: 8,
        padding: '10px 8px',
        color: '#fff',
        fontSize: 18,
        fontWeight: 700,
        textAlign: 'center',
        width: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        fontFamily: 'inherit'
      }
    }), dx.velocityZone ? /*#__PURE__*/React.createElement("input", {
      type: "number",
      step: "0.01",
      value: r.velocityMs,
      placeholder: "opc.",
      onChange: e => setCell(dx.id, i, 'velocityMs', e.target.value),
      style: {
        background: '#0F172A',
        border: '1px solid #334155',
        borderRadius: 8,
        padding: '10px 8px',
        color: '#fff',
        fontSize: 18,
        fontWeight: 700,
        textAlign: 'center',
        width: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        fontFamily: 'inherit'
      }
    }) : null, doneButton(dx, r, i, true), velocitySetWarning(dx, i) ? /*#__PURE__*/React.createElement("div", {
      style: {
        gridColumn: '1/-1',
        fontSize: 11.5,
        color: '#FBBF24',
        fontWeight: 700,
        marginTop: -4
      }
    }, velocitySetWarning(dx, i)) : null, numerosDe(dx, i, true))), dx.velocityZone ? /*#__PURE__*/React.createElement("div", {
      style: {
        gridColumn: '1/-1',
        fontSize: 12,
        color: '#94A3B8',
        marginBottom: 10
      }
    }, velocityTargetLine(dx)) : null) : blockDoneButton(dx, true), /*#__PURE__*/React.createElement("button", {
      onClick: () => descanso.empieza(dx.restSec || 90, { dx: dx.id }),
      style: {
        width: '100%',
        background: '#0EA5E9',
        border: 'none',
        borderRadius: 10,
        padding: '12px',
        color: '#fff',
        fontWeight: 700,
        fontSize: 15,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, "Iniciar descanso ", cbReloj(dx.restSec || 90)), dx.pillar === 'sistemas_energeticos' && dx.intervalRounds ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      style: {
        color: '#94A3B8',
        fontSize: 12.5,
        marginTop: 10,
        textAlign: 'center'
      }
    }, dx.intervalRounds, " vueltas \xB7 ", dx.intervalWorkSec, "s trabajo", dx.intervalRestSec ? ' \xB7 ' + dx.intervalRestSec + 's descanso' : ''), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        cbEnsureAudio();
        setIvTimer(dx);
      },
      style: {
        width: '100%',
        background: '#F59E0B',
        border: 'none',
        borderRadius: 10,
        padding: '12px',
        color: '#fff',
        fontWeight: 700,
        fontSize: 15,
        cursor: 'pointer',
        fontFamily: 'inherit',
        marginTop: 6
      }
    }, "Timer de intervalos")) : null))), err ? /*#__PURE__*/React.createElement("div", { style: { background: cbColors.red100, color: cbColors.red700, fontSize: 15, padding: '9px 13px', borderRadius: 12 } }, err, " Sal del modo tablet para anotarlo.") : null, confirmar ? preguntaCierre(true) : /*#__PURE__*/React.createElement("button", {
      onClick: () => finish(),
      disabled: busy,
      style: {
        width: '100%',
        background: cbColors.marca,
        border: 'none',
        borderRadius: 14,
        padding: 18,
        color: '#fff',
        fontWeight: 800,
        fontSize: 18,
        cursor: 'pointer',
        fontFamily: 'inherit',
        marginTop: 8
      }
    }, busy ? 'Guardando…' : 'Terminar sesión'), ivTimer ? /*#__PURE__*/React.createElement(IntervalTimerModal, {
      dx: ivTimer,
      onClose: () => setIvTimer(null)
    }) : null);
  }
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
      overflowAnchor: 'none'
    },
    "data-screen-label": "Cliente \xB7 Registrar sesi\xF3n"
  }, barraDescanso(), /*#__PURE__*/React.createElement("div", {
    ref: bajoDescanso,
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      flex: '1 1 100%'
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "outline",
    size: "sm",
    onClick: onBack
  }, "Volver"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 16
    }
  }, day.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13.5,
      color: cbColors.zinc600
    }
  }, "Semana ", week, ". Al acabar cada serie, toca cu\xE1ntas repeticiones hiciste.")), !cerrada && relojInicio(reloj, Date.now()) ? /*#__PURE__*/React.createElement(RelojSesion, {
    desde: relojInicio(reloj, Date.now())
  }) : null), !cerrada && readiness && READINESS_RESULTS[readiness.level] ? /*#__PURE__*/React.createElement("div", {
    style: { flex: '1 1 100%', fontSize: 14, lineHeight: 1.45, background: cbColors.emerald50, color: cbColors.zinc800, borderRadius: 12, padding: '10px 13px' }
  }, /*#__PURE__*/React.createElement("b", null, READINESS_RESULTS[readiness.level].label, ", ", readiness.total, " de 25. "), READINESS_RESULTS[readiness.level].text, window.CBS.pendingReadinessCount() ? ' Tu cuestionario está guardado en tu teléfono y se enviará solo cuando tengas señal.' : '') : null, /*#__PURE__*/React.createElement("button", {
    onClick: () => setKiosk(!kiosk),
    title: kiosk ? 'Salir del modo tablet' : 'Modo tablet (pantalla completa)',
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: cbColors.cardBg,
      borderRadius: 9999,
      minHeight: 44,
      padding: '0 16px',
      whiteSpace: 'nowrap',
      fontSize: 13.5,
      cursor: 'pointer',
      color: cbColors.zinc600,
      fontFamily: 'inherit'
    }
  }, kiosk ? 'Normal' : 'Tablet'), /*#__PURE__*/React.createElement("button", {
    onClick: toggleAllUnits,
    title: 'Cambiar TODOS los ejercicios a ' + (globalUnit === 'kg' ? 'libras' : 'kilos'),
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: cbColors.cardBg,
      borderRadius: 9999,
      minHeight: 44,
      padding: '0 16px',
      whiteSpace: 'nowrap',
      fontSize: 13.5,
      cursor: 'pointer',
      color: cbColors.zinc600,
      fontFamily: 'inherit'
    }
  }, globalUnit === 'kg' ? 'kg → lb' : 'lb → kg'), /*#__PURE__*/React.createElement("button", {
    type: 'button',
    role: 'switch',
    'aria-checked': autoDescanso,
    onClick: cambiarAuto,
    title: 'El descanso empieza solo al marcar una serie',
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: cbColors.cardBg,
      borderRadius: 9999,
      minHeight: 44,
      padding: '0 14px',
      whiteSpace: 'nowrap',
      fontSize: 13.5,
      cursor: 'pointer',
      color: cbColors.zinc600,
      fontFamily: 'inherit'
    }
  }, 'Descanso automático: ', autoDescanso ? 'sí' : 'no')), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: 13,
      color: cbColors.zinc600,
      marginBottom: 4
    }
  }, queuedOffline && savedAt ? /*#__PURE__*/React.createElement("span", { style: { color: cbColors.amber700 }, title: "Se guard\xF3 en tu tel\xE9fono y se enviar\xE1 solo en cuanto tengas se\xF1al otra vez" }, "Guardado en tu tel\xE9fono") : /*#__PURE__*/React.createElement("span", null, "Progreso de la sesi\xF3n", savedAt ? /*#__PURE__*/React.createElement("span", { style: { color: cbColors.ok600 } }, " \xB7 Guardado") : null), /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 700,
      color: progressPct === 100 ? cbColors.ok600 : cbColors.zinc700
    }
  }, completedSets, "/", totalSets, " series \xB7 ", progressPct, "%")), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 7,
      background: cbColors.zinc100,
      borderRadius: 9999,
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      width: progressPct + '%',
      background: cbColors.emerald500,
      borderRadius: 9999,
      transition: 'width 0.3s'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'center', gap: 10, padding: '0 6px', fontSize: 14, color: cbColors.zinc600 }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'gota', size: 20, color: cbColors.emerald700 }), "Recuerda hidratarte entre series"), day.exercises.filter(dx => dx.section === 'calentamiento').length > 0 ? /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13.5,
      fontWeight: 700,
      marginBottom: 10
    }
  }, "Calentamiento"), day.exercises.filter(dx => dx.section === 'calentamiento').map(dx => /*#__PURE__*/React.createElement("div", {
    key: dx.id,
    style: {
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 600,
      fontSize: 15,
      marginBottom: 2
    }
  }, dx.name), dx.video ? /*#__PURE__*/React.createElement("img", {
    src: ytThumb(dx.video),
    alt: "",
    style: {
      width: 44,
      height: 44,
      borderRadius: 9,
      objectFit: 'cover',
      marginBottom: 4,
      display: 'block',
      cursor: 'pointer'
    },
    onClick: () => window.open(dx.video, '_blank', 'noopener')
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      marginBottom: 4
    }
  }, dx.sets, " serie(s) \xB7 ", dx.reps, " \xB7 ", dx.restSec, "s"), dx.video ? /*#__PURE__*/React.createElement("a", {
    href: dx.video,
    target: "_blank",
    rel: "noopener",
    style: {
      fontSize: 13,
      color: cbColors.emerald700,
      fontWeight: 700,
      minHeight: 44,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      textDecoration: 'none'
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'play', size: 18 }), "T\xE9cnica") : null))) : null, day.exercises.filter(dx => dx.section !== 'enfriamiento' && dx.section !== 'calentamiento').map(dx => /*#__PURE__*/React.createElement(Card, {
    key: dx.id,
    pad: 16,
    style: { borderRadius: 22 }
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }
  }, dx.video ? /*#__PURE__*/React.createElement("a", {
    href: dx.video,
    target: "_blank",
    rel: "noopener",
    'aria-label': 'Ver técnica de ' + dx.name,
    style: { width: 62, height: 48, borderRadius: 12, flexShrink: 0, background: '#6F7D77 center/cover no-repeat', backgroundImage: 'url("' + ytThumb(dx.video) + '")' }
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: { fontWeight: 700, fontSize: 17, lineHeight: 1.25 }
  }, dx.name)), dx.comboType && dx.comboType !== 'normal' ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      background: cbColors.emerald100,
      color: cbColors.emerald700,
      borderRadius: 6,
      padding: '2px 8px'
    }
  }, dx.comboType === 'biserie' ? 'Biserie' : 'Triserie', " ", dx.comboGroup, " \u2014 sin descanso entre ejercicios del grupo")) : null, dx.technique ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      background: cbColors.amber100,
      color: cbColors.amber700,
      borderRadius: 6,
      padding: '2px 8px'
    }
  }, techniqueSummaryCB(dx))) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      marginBottom: 2
    }
  }, /*#__PURE__*/React.createElement("div", { style: { fontSize: 14.5, color: cbColors.zinc800 } }, planEnPalabras(dx).series), planEnPalabras(dx).como), /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 14.5, lineHeight: 1.45, marginBottom: 8, color: cbColors.zinc800 }
  }, lineaPrevia(dx).coach ? /*#__PURE__*/React.createElement("div", { style: { fontWeight: 700 } }, lineaPrevia(dx).coach) : null, lineaPrevia(dx).antes ? /*#__PURE__*/React.createElement("div", { style: { fontWeight: 600 } }, lineaPrevia(dx).antes) : null), /*#__PURE__*/React.createElement(IndicacionesEjercicio, { dx, descarga: descargaDe(dx) }), dx.pillar !== 'sistemas_energeticos' ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: dx.velocityZone ? '22px 1fr 1fr 1fr 1fr 44px' : '26px 1fr 1fr 1fr 44px',
      gap: 6,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      textTransform: 'uppercase'
    }
  }, "Set"), /*#__PURE__*/React.createElement("span", {
    onClick: () => toggleUnit(dx.id),
    title: 'Cambiar a ' + (getUnit(dx.id) === 'kg' ? 'libras' : 'kilos') + ' solo para este ejercicio',
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      textTransform: 'uppercase',
      cursor: 'pointer',
      textDecoration: 'underline dotted',
      textUnderlineOffset: 2
    }
  }, "Peso " + getUnit(dx.id)), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      textTransform: 'uppercase'
    }
  }, "Reps"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      textTransform: 'uppercase'
    }
  }, "RIR"), dx.velocityZone ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      textTransform: 'uppercase'
    }
  }, "m/s") : null, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      textTransform: 'uppercase',
      textAlign: 'center'
    }
  }, "Hecha"), (rows[dx.id] || []).map((r, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: i
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13.5,
      fontWeight: 700,
      color: cbColors.zinc600
    }
  }, r.setNumber), /*#__PURE__*/React.createElement(NumInput, {
    value: weightDisplay(r.weightKg, dx.id),
    onFocus: () => alTocarPeso(dx.id, i),
    onChange: e => setCellWeightKg(dx.id, i, e.target.value),
    style: {
      padding: '6px 7px',
      minHeight: 44,
      fontSize: 16
    }
  }), /*#__PURE__*/React.createElement(NumInput, {
    value: r.reps,
    onChange: e => escribirReps(dx, i, e.target.value),
    onBlur: () => soltarReps(dx, i),
    style: {
      padding: '6px 7px',
      minHeight: 44,
      fontSize: 16
    }
  }), /*#__PURE__*/React.createElement(NumInput, {
    value: r.rir,
    onChange: e => setCell(dx.id, i, 'rir', e.target.value),
    style: {
      padding: '6px 7px',
      minHeight: 44,
      fontSize: 16
    }
  }), dx.velocityZone ? /*#__PURE__*/React.createElement(NumInput, {
    value: r.velocityMs,
    placeholder: "opc.",
    onChange: e => setCell(dx.id, i, 'velocityMs', e.target.value),
    style: {
      padding: '6px 7px',
      minHeight: 44,
      fontSize: 16
    }
  }) : null, doneButton(dx, r, i, false), velocitySetWarning(dx, i) ? /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      fontSize: 13,
      color: cbColors.amber700,
      fontWeight: 700,
      marginTop: -2
    }
  }, velocitySetWarning(dx, i)) : null, numerosDe(dx, i, false))), dx.velocityZone ? /*#__PURE__*/React.createElement("div", {
    style: {
        gridColumn: '1/-1',
      fontSize: 13,
      color: cbColors.zinc600,
      marginTop: 6
    }
  }, velocityTargetLine(dx)) : null) : blockDoneButton(dx, false), dx.pillar !== 'sistemas_energeticos' && !dx.velocityZone ? /*#__PURE__*/React.createElement(AyudaEjercicio, {
    dx, day, client, cambio: cambios[dx.id] && cambios[dx.id].id === dx.exerciseId ? cambios[dx.id] : null,
    hechas: (rows[dx.id] || []).filter(r => r.done || r.typed).length, faltan: (rows[dx.id] || []).filter(r => !r.done).length,
    puedeRP: (EJ_CLASE[dx.exerciseId] || {}).tipo === 'A' && !dx.technique && program.level !== 'P' && !['introduccion', 'descarga', 'competitivo'].includes(faseSemana),
    onCambiar: x => cambiarHoy(dx, x), onVolver: () => volverAlOriginal(dx), onTiempo: avisarTiempo
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      alignItems: 'center',
      marginTop: 8,
      flexWrap: 'wrap'
    }
  }, dx.video ? /*#__PURE__*/React.createElement("a", {
    href: dx.video,
    target: "_blank",
    rel: "noopener",
    style: {
      fontSize: 13,
      color: cbColors.emerald700,
      fontWeight: 700,
      minHeight: 44,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      textDecoration: 'none'
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'play', size: 18 }), "T\xE9cnica") : null, dx.group ? /*#__PURE__*/React.createElement("button", {
    onClick: () => setMuscleShow(prev => ({
      ...prev,
      [dx.id]: !prev[dx.id]
    })),
    style: {
      border: 'none',
      background: 'none',
      padding: 0,
      fontSize: 13,
      minHeight: 44,
      color: cbColors.emerald700,
      fontWeight: 700,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, muscleShow[dx.id] ? 'Ocultar músculo' : 'Ver músculo') : null, dx.restSec ? /*#__PURE__*/React.createElement("button", {
    onClick: () => descanso.empieza(dx.restSec, { dx: dx.id }),
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: cbColors.zinc50,
      borderRadius: 9999,
      minHeight: 44,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '0 14px',
      fontSize: 13.5,
      fontWeight: 600,
      color: cbColors.zinc600,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'reloj', size: 18 }), "Descanso ", cbReloj(dx.restSec)) : null, dx.pillar === 'sistemas_energeticos' && dx.intervalRounds ? /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      cbEnsureAudio();
      setIvTimer(dx);
    },
    title: "Timer de intervalos \xB7 " + dx.intervalRounds + " vueltas de " + dx.intervalWorkSec + "s" + (dx.intervalRestSec ? ' con ' + dx.intervalRestSec + 's de descanso' : ''),
    style: {
      border: '1px solid ' + cbColors.amber300,
      background: cbColors.amber100,
      borderRadius: 9999,
      minHeight: 44,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '0 14px',
      fontSize: 13.5,
      fontWeight: 600,
      color: cbColors.amber700 || '#B45309',
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'play', size: 18 }), dx.intervalRounds, " \xD7 ", dx.intervalWorkSec, "s", dx.intervalRestSec ? '/' + dx.intervalRestSec + 's' : '') : null), muscleShow[dx.id] && dx.group ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10,
      background: cbColors.zinc50,
      borderRadius: 12,
      padding: '10px 12px',
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(MuscleMap, {
    group: dx.group,
    size: 95
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      textTransform: 'uppercase',
      fontWeight: 600
    }
  }, "Trabaja"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: cbColors.emerald600
    }
  }, dx.group))) : null)), day.cardio ? tarjetaCardio(day.cardio) : null, day.exercises.filter(dx => dx.section === 'enfriamiento').length > 0 ? /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13.5,
      fontWeight: 700,
      marginBottom: 10
    }
  }, "Enfriamiento"), day.exercises.filter(dx => dx.section === 'enfriamiento').map(dx => /*#__PURE__*/React.createElement("div", {
    key: dx.id,
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 600,
      fontSize: 15,
      marginBottom: 2
    }
  }, dx.name), dx.video ? /*#__PURE__*/React.createElement("img", {
    src: ytThumb(dx.video),
    alt: "",
    style: {
      width: 44,
      height: 44,
      borderRadius: 9,
      objectFit: 'cover',
      marginBottom: 4,
      display: 'block',
      cursor: 'pointer'
    },
    onClick: () => window.open(dx.video, '_blank', 'noopener')
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      marginBottom: 4
    }
  }, dx.sets, " serie(s) \xB7 ", dx.reps, " \xB7 ", dx.restSec, "s"), dx.video ? /*#__PURE__*/React.createElement("a", {
    href: dx.video,
    target: "_blank",
    rel: "noopener",
    style: {
      fontSize: 13,
      color: cbColors.emerald700,
      fontWeight: 700,
      minHeight: 44,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      textDecoration: 'none'
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'play', size: 18 }), "T\xE9cnica") : null))) : null, day.cardio ? null : tarjetaCardio(''), /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement("div", {
    id: 'cb-cierre-sesion',
    style: {
      fontWeight: 700,
      fontSize: 15,
      marginBottom: 10
    }
  }, "De la sesi\xF3n completa"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: { gridColumn: '1/-1' }
  }, /*#__PURE__*/React.createElement(RpeBotones, {
    value: sessionRpe,
    onChange: setRpe
  })), /*#__PURE__*/React.createElement("div", {
    style: { gridColumn: '1/-1' }
  }, /*#__PURE__*/React.createElement(DuracionBotones, {
    value: durFinal,
    texto: durTocada ? 'Minutos de toda la sesión.' : medida.t,
    preguntar: !durTocada && !medida.m || durTocada && !medida.m && !cerrada,
    onChange: setDur
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Notas (opcional)",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextArea, {
    rows: 2,
    value: notes,
    onChange: e => setNts(e.target.value),
    placeholder: "\xBFC\xF3mo te sentiste? \xBFAlgo que reportarle a tu coach?"
  })))), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 15,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null, confirmar ? preguntaCierre(false) : /*#__PURE__*/React.createElement(Btn, {
    size: "lg",
    style: { minHeight: 54, justifyContent: 'center', fontSize: 16, fontWeight: 700, background: cbColors.marca },
    onClick: () => finish(),
    disabled: busy
  }, busy ? 'Guardando…' : 'Terminar y guardar sesión'), ivTimer ? /*#__PURE__*/React.createElement(IntervalTimerModal, {
    dx: ivTimer,
    onClose: () => setIvTimer(null)
  }) : null);
}
function WaterTracker({
  target
}) {
  const e = React.createElement;
  const key = 'water_' + CB.TODAY;
  const [ml, setMl] = React.useState(() => {
    try {
      return parseInt(localStorage.getItem(key) || '0');
    } catch {
      return 0;
    }
  });
  // Lo que había antes de cada toque, para que "Deshacer" quite solo el último y no todo el día.
  const [past, setPast] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key + '_antes') || '[]');
    } catch {
      return [];
    }
  });
  const save = (next, nextPast) => {
    setMl(next);
    setPast(nextPast);
    try {
      localStorage.setItem(key, String(next));
      localStorage.setItem(key + '_antes', JSON.stringify(nextPast));
    } catch {}
  };
  const add = amount => {
    const next = Math.min(ml + amount, target * 1.5);
    if (next !== ml) save(next, [...past, ml]);
  };
  const undo = () => save(past.length ? past[past.length - 1] : 0, past.slice(0, -1));
  const pct = Math.min(100, Math.round(ml / target * 100));
  const done = ml >= target;
  const liters = v => (v / 1000).toFixed(2).replace(/0$/, '');
  return e(Card, {
    pad: 18,
    style: { borderRadius: 22 }
  }, e("div", {
    style: { display: 'flex', alignItems: 'center', gap: 12, minHeight: 32 }
  }, e(CbIcon, { name: 'gota', size: 24, color: cbColors.emerald700 }), e("div", { style: { flex: 1 } }, e("div", {
    style: { fontSize: 17, fontWeight: 700, color: cbColors.zinc900 }
  }, liters(ml), " de ", liters(target), " L"), e("div", {
    style: { fontSize: 13.5, color: cbColors.zinc600 }
  }, done ? 'Meta de agua cumplida' : 'Agua de hoy, ' + pct + '%')), ml > 0 ? e("button", {
    onClick: undo,
    'aria-label': 'Quitar lo último que registré',
    title: 'Deshacer',
    style: { width: 44, height: 44, padding: 0, margin: '-6px -10px -6px 0', border: 'none', background: 'none', color: cbColors.zinc600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }
  }, e(CbIcon, { name: 'deshacer', size: 20 })) : null), e("div", {
    style: { height: 8, background: cbColors.zinc100, borderRadius: 9999, margin: '14px 0', overflow: 'hidden' }
  }, e("div", {
    style: { height: '100%', width: pct + '%', background: cbColors.emerald500, borderRadius: 9999, transition: 'width 0.3s' }
  })), e("div", {
    style: { display: 'flex', gap: 8 }
  }, [250, 500, 750].map(amt => e("button", {
    key: amt,
    onClick: () => add(amt),
    style: { flex: 1, minHeight: 44, padding: 0, border: 'none', borderRadius: 9999, background: cbColors.emerald50, color: cbColors.emerald700, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }
  }, "+", amt, " ml"))));
}
// Las seis secciones a la vista (en pestañas corridas, Pruebas y Calendario quedaban escondidas).
function ProgressPicker({ tabs, active, onChange }) {
  return React.createElement("div", {
    style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }
  }, tabs.map(t => React.createElement("button", {
    key: t.id,
    onClick: () => onChange(t.id),
    'aria-pressed': active === t.id,
    style: { minHeight: 44, padding: '0 4px', borderRadius: 9999, border: '1px solid ' + (active === t.id ? cbColors.sel : cbColors.zinc200), background: active === t.id ? cbColors.sel : cbColors.cardBg, color: active === t.id ? '#fff' : cbColors.zinc700, fontSize: 15, fontWeight: active === t.id ? 700 : 600, cursor: 'pointer', fontFamily: 'inherit' }
  }, t.label)));
}
function CProgress({
  client,
  program,
  refresh
}) {
  const [view, setView] = React.useState('peso');
  // Sesiones y Pruebas salen si son de su servicio y perfil, o si ya tienen datos.
  const suyas = { sesiones: client.services !== 'nutricion', pruebas: !!program && cbPerfilIncluye(program.goal, 'pruebas') };
  const [conDatos, setConDatos] = React.useState({});
  React.useEffect(() => {
    [['sesiones', 'workout_logs'], ['pruebas', 'fitness_test_results']].forEach(([id, tabla]) => suyas[id] || cbTieneDatos(tabla, client.id).then(si => setConDatos(c => ({ ...c, [id]: si }))));
  }, [client.id]);
  const [showTape, setShowTape] = React.useState(false);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    },
    "data-screen-label": "Cliente \xB7 Progreso"
  }, /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: '4px 4px 0 4px',
      fontSize: 24,
      fontWeight: 800,
      letterSpacing: '-0.02em',
      lineHeight: 1.15
    }
  }, "Progreso"), /*#__PURE__*/React.createElement(ProgressPicker, {
    tabs: [{
      id: 'peso',
      label: 'Peso'
    }, {
      id: 'fuerza',
      label: 'Fuerza'
    }, {
      id: 'sesiones',
      label: 'Sesiones'
    }, {
      id: 'medidas',
      label: 'Medidas'
    }, {
      id: 'fotos',
      label: 'Fotos'
    }, {
      id: 'pruebas',
      label: 'Pruebas'
    }, {
      id: 'calendario',
      label: 'Calendario'
    }].filter(t => { const de = t.id === 'fuerza' ? 'sesiones' : t.id; return !(de in suyas) || suyas[de] || conDatos[de]; }),
    active: view,
    onChange: setView
  }), view === 'peso' ? /*#__PURE__*/React.createElement(CWeight, {
    client: client
  }) : null, view === 'fuerza' ? /*#__PURE__*/React.createElement(CFuerza, {
    client: client,
    program: program
  }) : null, view === 'sesiones' ? /*#__PURE__*/React.createElement(CSessionHistory, {
    client: client
  }) : null, view === 'medidas' ? /*#__PURE__*/React.createElement(CTape, {
    client: client,
    refresh: refresh
  }) : null, view === 'fotos' ? /*#__PURE__*/React.createElement(CPhotos, {
    client: client,
    refresh: refresh
  }) : null, view === 'pruebas' ? /*#__PURE__*/React.createElement(CFitnessTests, {
    client: client
  }) : null, view === 'calendario' ? /*#__PURE__*/React.createElement(CCalendar, {
    client: client
  }) : null, /*#__PURE__*/React.createElement(BadgesGallery, {
    patientId: client.id
  }));
}
// La unidad que el paciente usa en cada ejercicio (la misma que se recuerda en la sesión)
const unidadDe = (clientId, exId) => { try { const u = JSON.parse(localStorage.getItem('cb_unidad_' + clientId) || '{}') || {}; return u[exId] || u.todo || 'kg'; } catch (e) { return 'kg'; } };
/* Fuerza: cómo va en cada ejercicio, de todos sus bloques. La línea usa la mejor serie de cada sesión pasada a un solo
   número (Epley), porque subir repeticiones con el mismo peso también es avanzar. Las descargas no se dibujan. */
const ORDEN_MUSCULOS = ['Pecho', 'Espalda', 'Deltoide anterior', 'Deltoide lateral', 'Deltoide posterior', 'Bíceps', 'Tríceps', 'Cuádriceps', 'Isquiotibiales', 'Glúteo', 'Aductores', 'Abductores', 'Pantorrilla', 'Abdomen', 'Core'];
// La serie con más peso; si empatan, la de más repeticiones
const topeDe = series => series.reduce((m, s) => s.kg > m.kg || s.kg === m.kg && s.reps > m.reps ? s : m, { kg: 0, reps: 0 });
function CFuerza({ client, program }) {
  const h = React.createElement;
  const [datos, setDatos] = React.useState(null);
  const [abierto, setAbierto] = React.useState(null);
  const [todos, setTodos] = React.useState(false);
  React.useEffect(() => { window.CBS.historialEjercicios(client.id).then(setDatos); }, [client.id]);
  if (datos === null) return h("div", { style: { padding: 24, textAlign: 'center', color: cbColors.zinc600 } }, 'Cargando…');
  if (datos.error) return h(Empty, { icon: null, title: 'No se pudo cargar', sub: 'Revisa tu señal e intenta de nuevo.' });
  const delPrograma = new Set(program ? program.weeks.flatMap(w => w.days.flatMap(d => d.exercises.filter(e => !['calentamiento', 'enfriamiento'].includes(e.section)).map(e => e.exerciseId))) : []);
  const filas = datos.ejercicios.map(e => {
    const u = unidadDe(client.id, e.id), ses = e.sesiones.filter(x => !x.descarga && mejorSerie(x.series)).map(x => ({ ...x, mejor: mejorSerie(x.series) }));
    const bloque = ses.filter(x => program && x.programId === program.id), de = bloque.length ? bloque : ses;
    const ini = de[0], fin = de[de.length - 1], record = ses.reduce((m, x) => { const t = topeDe(x.series); return !m || t.kg > m.tope.kg || t.kg === m.tope.kg && t.reps > m.tope.reps ? { ...x, tope: t } : m; }, null);
    return { ...e, u, ses, ini, fin, record, actual: delPrograma.has(e.id), cambio: de.length > 1 ? 100 * (fuerzaDe(fin.mejor) / fuerzaDe(ini.mejor) - 1) : null };
  }).filter(e => e.ses.length);
  if (!filas.length) return h(Empty, { icon: null, title: 'Aquí vas a ver tu fuerza', sub: 'Anota peso y repeticiones en tus sesiones y aparecerá cómo vas en cada ejercicio.' });
  const delBloque = filas.filter(e => e.actual && e.cambio != null), suben = delBloque.filter(e => e.cambio >= 1).length;
  const desde = CB.addDays(CB.TODAY, -28), records = filas.filter(e => e.ses.length > 1 && e.record && e.record.fecha >= desde && e.record.tope.kg > topeDe(e.ses[0].series).kg).length;
  const ver = filas.filter(e => todos || e.actual || !delPrograma.size), grupos = [...new Set(ver.map(e => e.grupo || 'Otros'))].sort((p, q) => (ORDEN_MUSCULOS.indexOf(p) + 1 || 99) - (ORDEN_MUSCULOS.indexOf(q) + 1 || 99));
  const serie = (x, u) => pesoEn(x.kg, u) + ' ' + u + ' × ' + x.reps;
  const detalle = e => h("div", { style: { padding: '0 0 12px' } },
    e.ses.length > 1 ? h(LineChart, { width: 330, height: 150, data: e.ses.slice(-16).map(x => ({ x: CB.fmtDate(x.fecha), y: pesoEn(fuerzaDe(x.mejor), e.u) })), yFmt: v => Math.round(v) }) : null,
    h("div", { style: { fontSize: 13, color: cbColors.zinc600, lineHeight: 1.45, margin: '2px 0 10px' } }, 'Fuerza estimada en ' + e.u + ': junta el peso y las repeticiones de tu mejor serie en un solo número.'),
    h("div", { style: { fontSize: 14.5, fontWeight: 700, marginBottom: 6 } }, 'Tu récord: ' + serie(e.record.tope, e.u) + ', el ' + CB.fmtDate(e.record.fecha)),
    e.ses.slice(-5).reverse().map(x => h("div", { key: x.id, style: { display: 'flex', gap: 12, fontSize: 14, lineHeight: 1.45, padding: '5px 0', borderTop: '1px solid ' + cbColors.zinc100 } }, h("span", { style: { width: 56, flexShrink: 0, color: cbColors.zinc600 } }, CB.fmtDate(x.fecha)), h("span", { style: { fontVariantNumeric: 'tabular-nums' } }, textoSeries(x.series, e.u)))));
  return h("div", { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
    delBloque.length ? h(Card, { pad: 18, style: { borderRadius: 22 } }, h("div", { style: { fontSize: 14, color: cbColors.zinc600 } }, 'En este bloque'), h("div", { style: { fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2, marginTop: 2 } }, 'Subiste en ' + suben + ' de ' + delBloque.length + ' ejercicios'), records ? h("div", { style: { fontSize: 15, color: cbColors.ok700, fontWeight: 600, marginTop: 6 } }, (records === 1 ? '1 récord de peso' : records + ' récords de peso') + ' en las últimas 4 semanas') : null) : null,
    grupos.map(g => h(Card, { key: g, pad: 0, style: { borderRadius: 22, padding: '14px 18px 4px' } }, h("div", { style: { fontSize: 14, color: cbColors.zinc600, marginBottom: 2 } }, g), ver.filter(e => (e.grupo || 'Otros') === g).map((e, i) => h("div", { key: e.id, style: { borderTop: i ? '1px solid ' + cbColors.zinc100 : 'none' } },
      h("button", { type: 'button', 'aria-expanded': abierto === e.id, onClick: () => setAbierto(abierto === e.id ? null : e.id), style: { width: '100%', display: 'flex', alignItems: 'center', gap: 12, minHeight: 64, padding: '8px 0', border: 'none', background: 'none', textAlign: 'left', fontFamily: 'inherit', color: 'inherit', cursor: 'pointer' } },
        h("span", { style: { flex: 1, minWidth: 0 } }, h("span", { style: { display: 'block', fontSize: 15, fontWeight: 700, lineHeight: 1.3 } }, e.name), h("span", { style: { display: 'block', fontSize: 14, color: cbColors.zinc600, marginTop: 2 } }, e.ini !== e.fin ? 'De ' + serie(e.ini.mejor, e.u) + ' a ' + serie(e.fin.mejor, e.u) : 'Vas en ' + serie(e.fin.mejor, e.u))),
        h("span", { style: { flexShrink: 0, textAlign: 'right' } }, e.ses.length > 1 ? h(Spark, { data: e.ses.slice(-10).map(x => fuerzaDe(x.mejor)), width: 64, height: 24 }) : null, e.cambio == null ? null : h("span", { style: { display: 'block', fontSize: 14, fontWeight: 700, color: e.cambio >= 1 ? cbColors.ok700 : cbColors.zinc600 } }, e.cambio >= 1 ? '+' + Math.round(e.cambio) + '%' : e.cambio > -1 ? 'Igual' : Math.round(e.cambio) + '%'))),
      abierto === e.id ? detalle(e) : null)))),
    delPrograma.size && filas.some(e => !e.actual) ? h(Btn, { variant: 'outline', style: { minHeight: 48, justifyContent: 'center' }, onClick: () => setTodos(!todos) }, todos ? 'Ver solo los de mi programa' : 'Ver también los que hice antes') : null);
}
function CSessionHistory({
  client
}) {
  const [logs, setLogs] = React.useState(null);
  const [open, setOpen] = React.useState(null);
  React.useEffect(() => {
    window.CB_SUPA.from('workout_logs').select('id, date, week_number, program_day_id, session_rpe, duration_min, notes, cardio_min, cardio_rpe, program_days(name), set_logs(exercise_id, set_number, weight_kg, reps, rir, velocity_ms, exercises(name))').eq('patient_id', client.id).order('date', {
      ascending: false
    }).limit(50).then(({
      data
    }) => setLogs(data || []));
  }, [client.id]);
  if (logs === null) return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc600
    }
  }, "Cargando\u2026");
  if (!logs.length) return /*#__PURE__*/React.createElement(Empty, {
    icon: null,
    title: "Sin sesiones todav\xEDa",
    sub: "Tus sesiones registradas aparecer\xE1n aqu\xED."
  });
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, logs.map(l => {
    const isOpen = open === l.id;
    const byEx = {};
    (l.set_logs || []).forEach(s => {
      const name = s.exercises && s.exercises.name || s.exercise_id;
      if (!byEx[name]) byEx[name] = [];
      byEx[name].push(s);
    });
    return /*#__PURE__*/React.createElement(Card, {
      key: l.id,
      pad: 18,
      style: { borderRadius: 22 },
      onClick: () => setOpen(isOpen ? null : l.id)
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        cursor: 'pointer'
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 15
      }
    }, l.program_days && l.program_days.name || 'Sesión'), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc600,
        marginTop: 2
      }
    }, CB.fmtDate(l.date, { weekday: 'long', day: 'numeric', month: 'short' }), ', semana ', l.week_number, l.session_rpe ? ' · RPE ' + l.session_rpe : '', l.duration_min ? ' · ' + l.duration_min + ' min' : '', Object.keys(byEx).length ? ' · ' + Object.keys(byEx).length + ' ejercicios' : '')), /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.zinc600
      }
    }, /*#__PURE__*/React.createElement(CbIcon, { name: isOpen ? 'arriba' : 'abajo' }))), isOpen ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, l.notes ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 15,
        background: cbColors.zinc50,
        borderRadius: 10,
        padding: '8px 12px',
        color: cbColors.zinc600
      }
    }, l.notes) : null, l.cardio_min ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc600
      }
    }, "Cardio: ", l.cardio_min, " min", l.cardio_rpe ? ' · RPE ' + l.cardio_rpe : '') : null, Object.entries(byEx).map(([name, sets]) => /*#__PURE__*/React.createElement("div", {
      key: name,
      style: {
        borderTop: '1px solid ' + cbColors.zinc100,
        paddingTop: 8
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 600,
        fontSize: 15,
        marginBottom: 4
      }
    }, name), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 5
      }
    }, sets.sort((a, b) => a.set_number - b.set_number).map((s, i) => /*#__PURE__*/React.createElement("span", {
      key: i,
      style: {
        fontSize: 13,
        fontWeight: 600,
        padding: '3px 8px',
        borderRadius: 9999,
        background: cbColors.emerald50,
        color: cbColors.emerald700
      }
    }, "S", s.set_number, ": ", s.weight_kg == null ? '—' : pesoEn(s.weight_kg, unidadDe(client.id, s.exercise_id)), ' ', unidadDe(client.id, s.exercise_id), " \xD7 ", s.reps ?? '—', s.rir != null ? ' · RIR ' + s.rir : '', s.velocity_ms != null ? ' · ' + s.velocity_ms + ' m/s' : '')))))) : null);
  }));
}
function CWeight({
  client
}) {
  const [series, setSeries] = React.useState(null);
  React.useEffect(() => {
    window.CBS.listWeights(client.id, 60).then(setSeries);
  }, [client.id]);
  if (series === null) return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc600
    }
  }, "Cargando\u2026");
  const first = series[0];
  const last = series[series.length - 1];
  // Promedio semanal
  const weekly = (() => {
    const byWeek = {};
    series.forEach(s => {
      const d = new Date(s.date + 'T12:00:00');
      const day = d.getDay() === 0 ? 6 : d.getDay() - 1;
      const monday = new Date(d);
      monday.setDate(d.getDate() - day);
      const key = monday.toISOString().slice(0, 10);
      if (!byWeek[key]) byWeek[key] = {
        weekStart: key,
        vals: []
      };
      byWeek[key].vals.push(s.weightKg);
    });
    return Object.values(byWeek).map(w => ({
      weekStart: w.weekStart,
      avg: Math.round(w.vals.reduce((a, b) => a + b, 0) / w.vals.length * 10) / 10
    })).sort((a, b) => a.weekStart > b.weekStart ? 1 : -1);
  })();
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Card, { pad: 18, style: { borderRadius: 22 } }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 14 }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", { style: { fontSize: 14, color: cbColors.zinc600 } }, "Peso actual"), /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 38, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }
  }, last ? last.weightKg : '—', " kg")), /*#__PURE__*/React.createElement("div", { style: { textAlign: 'right' } }, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 19, fontWeight: 800, color: cbColors.emerald700 }
  }, first && last ? (last.weightKg > first.weightKg ? '+' : '') + Math.round((last.weightKg - first.weightKg) * 10) / 10 : '—', " kg"), /*#__PURE__*/React.createElement("div", { style: { fontSize: 14, color: cbColors.zinc600 } }, "desde el inicio"))), /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 14, color: cbColors.zinc600, marginBottom: 6 }
  }, "Peso diario, \xFAltimos 60 d\xEDas"), series.length ? /*#__PURE__*/React.createElement(LineChart, {
    data: series.map(s => ({
      x: CB.fmtDate(s.date),
      y: s.weightKg
    })),
    width: 380, height: 170
  }) : /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc600,
      fontSize: 15
    }
  }, "Sin registros a\xFAn")), /*#__PURE__*/React.createElement(Card, { pad: 18, style: { borderRadius: 22 } }, /*#__PURE__*/React.createElement(SectionTitle, null, "Promedio semanal"), weekly.length ? /*#__PURE__*/React.createElement(BarChart, {
    data: weekly.slice(-8).map(wj => ({
      x: CB.fmtDate(wj.weekStart),
      y: wj.avg
    })),
    width: 440, height: 170,
    yFmt: v => Math.round(v * 10) / 10
  }) : /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc600,
      fontSize: 15
    }
  }, "Sin registros a\xFAn"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13.5,
      color: cbColors.zinc600,
      marginTop: 6
    }
  }, "El promedio semanal filtra las fluctuaciones diarias. Es el n\xFAmero que tu coach revisa.")));
}
function CTape({
  client,
  refresh
}) {
  const [rows, setRows] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const fields = [['waist', 'Cintura'], ['hip', 'Cadera'], ['arm', 'Brazo'], ['thigh', 'Muslo'], ['neck', 'Cuello'], ['calf', 'Pantorrilla']];
  const load = () => window.CBS.listMeasurements(client.id).then(setRows);
  React.useEffect(() => {
    load();
  }, [client.id]);
  const save = async () => {
    setSaving(true);
    const patch = Object.fromEntries(fields.map(f => [f[0], parseFloat(form[f[0]]) || null]));
    await window.CBS.logMeasurements(client.id, client.coach_id, CB.TODAY, patch);
    setSaving(false);
    setForm(null);
    load();
  };
  if (rows === null) return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026");
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
    onClick: () => setForm({}),
    style: {
      alignSelf: 'flex-start',
      background: cbColors.marca
    }
  }, "+ Registrar medidas de hoy"), form ? /*#__PURE__*/React.createElement(Modal, {
    title: "Medidas de hoy (cm)",
    onClose: () => setForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: saving
    }, saving ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, fields.map(f => /*#__PURE__*/React.createElement(Field, {
    key: f[0],
    label: f[1] + ' (cm)'
  }, /*#__PURE__*/React.createElement(NumInput, {
    step: "0.5",
    value: form[f[0]] || '',
    onChange: e => setForm({
      ...form,
      [f[0]]: e.target.value
    })
  }))))) : null, /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Historial"), !rows.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 20,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Sin registros a\xFAn") : /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 12.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Fecha', ...fields.map(f => f[1])].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '6px 8px',
      color: cbColors.zinc400,
      fontSize: 12,
      borderBottom: '2px solid ' + cbColors.zinc100
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, rows.map((r, i) => /*#__PURE__*/React.createElement("tr", {
    key: r.id
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '7px 8px',
      fontWeight: 600,
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, CB.fmtDate(r.date)), fields.map(f => {
    const prev = rows[i + 1];
    return /*#__PURE__*/React.createElement("td", {
      key: f[0],
      style: {
        padding: '7px 8px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, r[f[0]] ?? '—', " ", prev && r[f[0]] != null && prev[f[0]] != null && i === 0 ? /*#__PURE__*/React.createElement(Delta, {
      now: r[f[0]],
      prev: prev[f[0]],
      invert: true
    }) : null);
  }))))))));
}

/* ── Batería de pruebas físicas (vista del paciente) ──
   Mismo catálogo/normativos/componente que ya ve el coach en su panel; la
   diferencia es que aquí el PACIENTE es quien registra sus propios
   resultados (a distancia, sin que el coach esté presente), por eso usa
   client.coach_id en vez de recibir un coachId aparte. Requiere la policy
   de INSERT para el paciente sobre fitness_test_results (antes solo podía
   leer lo propio). */
function CFitnessTests({
  client
}) {
  const [tests, setTests] = React.useState(null);
  const [norms, setNorms] = React.useState(null);
  const [results, setResults] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const reloadResults = () => window.CBS.listFitnessTestResults(client.id).then(setResults);
  React.useEffect(() => {
    window.CBS.listFitnessTests().then(setTests);
    window.CBS.listFitnessTestNorms().then(setNorms);
    reloadResults();
  }, [client.id]);
  const loading = tests === null || norms === null || results === null;
  if (loading) return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando…");
  const sortedTests = [...tests].sort((a, b) => fitnessTestCategoryOrder(a.category) - fitnessTestCategoryOrder(b.category) || a.name.localeCompare(b.name));
  const latestByTest = {};
  results.forEach(r => {
    if (!latestByTest[r.test_id]) latestByTest[r.test_id] = r;
  });
  const normProByTest = {};
  norms.forEach(n => {
    if (n.level === 'profesional') normProByTest[n.test_id] = n.value;
  });
  const axes = sortedTests.filter(t => latestByTest[t.id] && normProByTest[t.id] != null).map(t => ({
    label: t.name,
    value: latestByTest[t.id].value,
    target: normProByTest[t.id]
  }));
  const grouped = [];
  fitnessTestCategoriesList().forEach(([catId, catLabel]) => {
    const catTests = sortedTests.filter(t => t.category === catId);
    if (catTests.length) grouped.push([catId, catLabel, catTests]);
  });
  const saveResult = async () => {
    if (!form.test_id || !form.test_date || !form.value) return;
    setSaving(true);
    await window.CBS.logFitnessTestResult(client.id, client.coach_id, form.test_id, form.test_date, parseFloat(form.value), form.notes || null);
    setSaving(false);
    setForm(null);
    reloadResults();
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
    onClick: () => setForm({
      test_id: sortedTests[0] && sortedTests[0].id,
      test_date: CB.TODAY,
      value: '',
      notes: ''
    }),
    style: {
      alignSelf: 'flex-start',
      background: cbColors.marca
    }
  }, "+ Registrar resultado"), form ? /*#__PURE__*/React.createElement(Modal, {
    title: "Registrar resultado",
    onClose: () => setForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: saveResult,
      disabled: saving || !form.test_id || !form.test_date || !form.value
    }, saving ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Prueba"
  }, /*#__PURE__*/React.createElement(Select, {
    value: form.test_id,
    onChange: e => setForm({
      ...form,
      test_id: e.target.value
    }),
    options: sortedTests.map(t => [t.id, fitnessTestCategoryLabel(t.category) + ' · ' + t.name + ' (' + t.unit + ')'])
  })), (sortedTests.find(t => t.id === form.test_id) || {}).protocol ? /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '6px 2px 0 2px',
      fontSize: 12.5,
      color: cbColors.zinc500
    }
  }, sortedTests.find(t => t.id === form.test_id).protocol) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Fecha"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: form.test_date,
    onChange: e => setForm({
      ...form,
      test_date: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Valor"
  }, /*#__PURE__*/React.createElement(NumInput, {
    step: "0.01",
    value: form.value,
    onChange: e => setForm({
      ...form,
      value: e.target.value
    })
  }))), /*#__PURE__*/React.createElement(Field, {
    label: "Notas"
  }, /*#__PURE__*/React.createElement(TextArea, {
    rows: 2,
    value: form.notes,
    onChange: e => setForm({
      ...form,
      notes: e.target.value
    })
  })))) : null, axes.length >= 3 ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'center',
      margin: '8px 0 16px'
    }
  }, /*#__PURE__*/React.createElement(RadarChart, {
    axes: axes,
    perAxisScale: true,
    width: 280,
    height: 280
  })) : null, /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Tus resultados"), !grouped.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 20,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Sin resultados a\xFAn") : grouped.map(([catId, catLabel, catTests]) => /*#__PURE__*/React.createElement("div", {
    key: catId,
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: cbColors.zinc500,
      marginBottom: 6,
      textTransform: 'uppercase',
      letterSpacing: '0.02em'
    }
  }, catLabel), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 4
    }
  }, catTests.map(t => {
    const latest = latestByTest[t.id];
    return /*#__PURE__*/React.createElement("div", {
      key: t.id,
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 13,
        padding: '5px 0',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("span", null, t.name), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 600,
        color: latest ? cbColors.zinc900 : cbColors.zinc300
      }
    }, latest ? latest.value + ' ' + t.unit + ' · ' + CB.fmtDate(latest.test_date) : '—'));
  }))))));
}
function CPhotos({
  client,
  refresh
}) {
  const [photos, setPhotos] = React.useState(null);
  const [angle, setAngle] = React.useState('Frente');
  const [uploading, setUploading] = React.useState(false);
  const fileRef = React.useRef();
  const load = async () => {
    const records = await window.CBS.listProgressPhotoRecords(client.id);
    if (!records.length) {
      setPhotos([]);
      return;
    }
    const paths = records.map(r => r.storage_path);
    const {
      data: signed
    } = await window.CB_SUPA.storage.from('progress-photos').createSignedUrls(paths, 3600);
    const urlMap = {};
    (signed || []).forEach(s => {
      if (s.signedUrl) urlMap[s.path] = s.signedUrl;
    });
    setPhotos(records.map(r => ({
      ...r,
      url: urlMap[r.storage_path] || null
    })));
  };
  React.useEffect(() => {
    load();
  }, [client.id]);
  const upload = e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploading(true);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 800 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(async blob => {
        const res = await window.CBS.uploadProgressPhoto(client.id, client.coach_id, CB.TODAY, angle, blob);
        setUploading(false);
        if (res.error) {
          alert('Error al subir: ' + res.error);
          return;
        }
        load();
      }, 'image/jpeg', 0.8);
    };
    img.src = URL.createObjectURL(file);
    e.target.value = '';
  };
  const byDate = {};
  (photos || []).forEach(p => (byDate[p.date] = byDate[p.date] || []).push(p));
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Subir foto de hoy"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      alignItems: 'center',
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Frente', 'Lado', 'Espalda'],
    value: angle,
    onChange: e => setAngle(e.target.value),
    style: {
      width: 130
    }
  }), /*#__PURE__*/React.createElement(Btn, {
    onClick: () => fileRef.current.click(),
    disabled: uploading,
    style: { background: cbColors.sel }
  }, uploading ? 'Subiendo…' : 'Elegir foto'), /*#__PURE__*/React.createElement("input", {
    ref: fileRef,
    type: "file",
    accept: "image/*",
    capture: "environment",
    onChange: upload,
    style: {
      display: 'none'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      marginTop: 8
    }
  }, "Tus fotos se guardan de forma segura. Solo t\xFA y tu coach pueden verlas.")), photos === null ? /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc600
    }
  }, "Cargando\u2026")) : null, photos && !photos.length ? /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
    icon: null,
    title: "Sin fotos todav\xEDa",
    sub: "Sube tu primera foto de progreso con el bot\xF3n de arriba."
  })) : null, Object.entries(byDate).map(([date, ps]) => /*#__PURE__*/React.createElement(Card, {
    key: date,
    pad: 16
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 15,
      marginBottom: 10
    }
  }, CB.fmtDate(date, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3,1fr)',
      gap: 8
    }
  }, ps.map(p => /*#__PURE__*/React.createElement("div", {
    key: p.id,
    style: {
      borderRadius: 12,
      overflow: 'hidden',
      background: cbColors.zinc100,
      aspectRatio: '3/4',
      position: 'relative'
    }
  }, p.url ? /*#__PURE__*/React.createElement("img", {
    src: p.url,
    alt: p.angle,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'cover'
    },
    loading: "lazy"
  }) : /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      color: cbColors.zinc600
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 22
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'foto', size: 26 })), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13
    }
  }, p.angle)), /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'absolute',
      bottom: 6,
      left: 6,
      background: 'rgba(0,0,0,0.55)',
      color: '#fff',
      fontSize: 13,
      padding: '2px 8px',
      borderRadius: 9999
    }
  }, p.angle)))))));
}
function CCalendar({
  client
}) {
  const [weightDates, setWeightDates] = React.useState([]);
  const [trainedDates, setTrainedDates] = React.useState([]);
  React.useEffect(() => {
    window.CBS.listWeightDates(client.id).then(setWeightDates);
    window.CBS.listAllSessionsByCoach && window.CB_SUPA.from('workout_logs').select('date').eq('patient_id', client.id).then(({
      data
    }) => setTrainedDates((data || []).map(r => r.date)));
  }, [client.id]);
  const today = new Date(CB.TODAY + 'T12:00:00');
  const [month, setMonth] = React.useState(today.getMonth());
  const [year, setYear] = React.useState(today.getFullYear());
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysIn = new Date(year, month + 1, 0).getDate();
  const trained = new Set(trainedDates);
  const weighed = new Set(weightDates);
  const monthName = new Date(year, month, 1).toLocaleDateString('es-MX', {
    month: 'long',
    year: 'numeric'
  });
  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear(y => y - 1);
    } else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear(y => y + 1);
    } else setMonth(m => m + 1);
  };
  return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "outline",
    size: "sm",
    onClick: prevMonth
  }, "\u2190"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      textTransform: 'capitalize'
    }
  }, monthName), /*#__PURE__*/React.createElement(Btn, {
    variant: "outline",
    size: "sm",
    onClick: nextMonth
  }, "\u2192")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7,1fr)',
      gap: 4,
      fontSize: 12,
      color: cbColors.zinc400,
      textAlign: 'center',
      marginBottom: 4
    }
  }, ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, i) => /*#__PURE__*/React.createElement("div", {
    key: i
  }, x))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7,1fr)',
      gap: 4
    }
  }, Array.from({
    length: firstDow
  }).map((_, i) => /*#__PURE__*/React.createElement("div", {
    key: 'e' + i
  })), Array.from({
    length: daysIn
  }).map((_, i) => {
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
    const isToday = date === CB.TODAY,
      isFuture = date > CB.TODAY;
    const t = trained.has(date),
      p = weighed.has(date);
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        aspectRatio: '1',
        borderRadius: 10,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        fontSize: 12,
        fontWeight: isToday ? 800 : 500,
        border: isToday ? '2px solid ' + cbColors.ok500 : '1px solid ' + cbColors.zinc100,
        background: isFuture ? cbColors.zinc50 : t ? cbColors.ok50 : cbColors.cardBg,
        color: isFuture ? cbColors.zinc300 : cbColors.zinc700
      }
    }, i + 1, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 2
      }
    }, t ? /*#__PURE__*/React.createElement("span", {
      style: {
        width: 5,
        height: 5,
        borderRadius: 9999,
        background: cbColors.ok500
      }
    }) : null, p && !isFuture ? /*#__PURE__*/React.createElement("span", {
      style: {
        width: 5,
        height: 5,
        borderRadius: 9999,
        background: cbColors.blue
      }
    }) : null));
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 14,
      marginTop: 12,
      fontSize: 11.5,
      color: cbColors.zinc500
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      width: 7,
      height: 7,
      borderRadius: 9999,
      background: cbColors.ok500,
      marginRight: 5
    }
  }), "Entrenamiento"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      width: 7,
      height: 7,
      borderRadius: 9999,
      background: cbColors.blue,
      marginRight: 5
    }
  }), "Peso registrado")));
}
Object.assign(window, {
  ClientApp
});