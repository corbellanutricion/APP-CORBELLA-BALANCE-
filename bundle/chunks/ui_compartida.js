function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* CORBELLA BALANCE — UI compartida (componentes + gráficas SVG) */

const CB_LIGHT_COLORS = {
  emerald50: '#ECFDF5',
  emerald100: '#D1FAE5',
  emerald300: '#6EE7B7',
  emerald500: '#10B981',
  emerald600: '#059669',
  emerald700: '#047857',
  emerald900: '#064E3B',
  violet100: '#EDE9FE',
  violet500: '#8B5CF6',
  violet600: '#7C3AED',
  zinc50: '#FAFAFA',
  zinc100: '#F4F4F5',
  zinc200: '#E4E4E7',
  zinc300: '#D4D4D8',
  zinc400: '#A1A1AA',
  zinc500: '#71717A',
  zinc600: '#52525B',
  zinc700: '#3F3F46',
  zinc900: '#18181B',
  amber: '#F59E0B',
  amber100: '#FEF3C7',
  amber300: '#FDE68A',
  amber700: '#92400E',
  blue: '#3B82F6',
  blue100: '#DBEAFE',
  blue300: '#BFDBFE',
  blue700: '#1D4ED8',
  red: '#EF4444',
  red100: '#FEE2E2',
  red300: '#FECACA',
  red700: '#B91C1C',
  violet300: '#DDD6FE',
  orange: '#F97316',
  cardBg: '#fff',
  cardBorder: '1px solid transparent',
  cardShadow: '0 2px 8px rgba(0,0,0,0.06)',
  inputBg: '#fff',
  modalBg: '#fff' // siempre sólido: cardBg es translúcido en Pulso/Constelación
};
const CB_DARK_COLORS = {
  emerald50: '#173C2D',
  emerald100: '#1F4A38',
  emerald300: '#4FBE86',
  emerald500: '#22C98D',
  emerald600: '#1BA878',
  emerald700: '#6EE7B7',
  emerald900: '#0F2A20',
  violet100: '#2E2350',
  violet500: '#A78BFA',
  violet600: '#C4B5FD',
  zinc50: '#15201A',
  zinc100: '#1C2A23',
  zinc200: '#26362D',
  zinc300: '#3A4B42',
  zinc400: '#6B7D74',
  zinc500: '#8FA69C',
  zinc600: '#A9C3B6',
  zinc700: '#C7DBD1',
  zinc900: '#F3FBF7',
  amber: '#F5B942',
  amber100: '#4A3510',
  amber300: '#8A6416',
  amber700: '#FCD34D',
  blue: '#60A5FA',
  blue100: '#1E3A5F',
  blue300: '#3B6EA8',
  blue700: '#93C5FD',
  red: '#F87171',
  red100: '#4A1F1F',
  red300: '#8A3A3A',
  red700: '#FCA5A5',
  violet300: '#5B4B9E',
  orange: '#FB923C',
  cardBg: '#132720',
  cardBorder: '1px solid rgba(255,255,255,0.08)',
  cardShadow: 'none',
  inputBg: '#132720',
  modalBg: '#132720'
};
// Identidades visuales opcionales (independientes del tema claro/oscuro) — el
// paciente las elige en el switch junto al botón de tema. Ambas son de fondo
// oscuro a propósito: el efecto de brillo que las define no se lee sobre
// blanco, así que si el paciente tiene modo claro activo simplemente no
// aplican (ver applyCbStyle) y sigue viendo CB_LIGHT_COLORS de siempre.
const CB_STYLE_PULSO = {
  emerald50: '#12261F', emerald100: '#173C2D', emerald300: '#5FE8B4',
  emerald500: '#2FE8A6', emerald600: '#22B87F', emerald700: '#8FF0C8', emerald900: '#04140F',
  violet100: '#241A3D', violet500: '#B98CFF', violet600: '#D2B8FF', violet300: '#8A6FE0',
  zinc50: '#071310', zinc100: '#0E1D18', zinc200: '#16281F', zinc300: '#22392E',
  zinc400: '#4E6B5D', zinc500: '#7FA096', zinc600: '#9BC0B2', zinc700: '#C4E4D8', zinc900: '#E7F5EF',
  amber: '#FFB454', amber100: '#3D2A10', amber300: '#C98F2E', amber700: '#FFD199',
  blue: '#2FE8A6', blue100: '#12261F', blue300: '#22B87F', blue700: '#8FF0C8',
  red: '#FF6B6B', red100: '#3D1616', red300: '#8A3535', red700: '#FFADAD',
  orange: '#FFB454',
  cardBg: 'rgba(18,38,31,.72)', cardBorder: '1px solid rgba(180,255,220,.16)',
  cardShadow: 'none', inputBg: 'rgba(18,38,31,.6)',
  modalBg: '#0E1D18'
};
const CB_STYLE_CONSTELACION = {
  emerald50: '#0E2229', emerald100: '#123540', emerald300: '#6FE8DC',
  emerald500: '#4CE0D4', emerald600: '#33B0A6', emerald700: '#A0F0E8', emerald900: '#03100F',
  violet100: '#241A3D', violet500: '#B98CFF', violet600: '#D2B8FF', violet300: '#8A6FE0',
  zinc50: '#060A10', zinc100: '#0D1620', zinc200: '#132433', zinc300: '#1C3444',
  zinc400: '#4A6674', zinc500: '#6E8E96', zinc600: '#93B4BC', zinc700: '#BFE0E6', zinc900: '#D7F3F1',
  amber: '#FFB454', amber100: '#3D2A10', amber300: '#C98F2E', amber700: '#FFD199',
  blue: '#4CE0D4', blue100: '#0E2229', blue300: '#33B0A6', blue700: '#A0F0E8',
  red: '#FF6B6B', red100: '#3D1616', red300: '#8A3535', red700: '#FFADAD',
  orange: '#FFB454',
  cardBg: 'rgba(13,22,32,.72)', cardBorder: '1px solid rgba(76,224,212,.22)',
  cardShadow: 'none', inputBg: 'rgba(13,22,32,.6)',
  modalBg: '#0D1620'
};
const CB_STYLES = { pulso: CB_STYLE_PULSO, constelacion: CB_STYLE_CONSTELACION };
// Objeto mutable: Card/Btn/inputs y todo lo demás leen cbColors.X en cada render,
// así que cambiar sus valores (ver applyCbTheme) repinta toda la app del cliente
// sin tener que tocar cada pantalla — el panel del coach nunca llama a esto, se
// queda siempre en la paleta clara de arriba.
const cbColors = Object.assign({}, CB_LIGHT_COLORS);
function applyCbTheme(theme) {
  Object.assign(cbColors, theme === 'dark' ? CB_DARK_COLORS : CB_LIGHT_COLORS);
}
// Estilo activo ('', 'pulso' o 'constelacion') como variable mutable, igual
// que cbColors -- así CNutrition/CHome pueden leerla directo en cada render
// (sin que haya que pasarla como prop) para decidir si dibujan el anillo
// clásico o el diagrama orbital de Constelación.
let cbActiveStyle = '';
// Se llama después de applyCbTheme en cada cambio de tema o de estilo — si hay
// un estilo elegido (y el tema es oscuro) lo superpone; si no, se queda con lo
// que puso applyCbTheme. También pinta document.body para las reglas CSS de
// bordes/tipografía/esquinas que viven en index.html (ver data-cb-style).
function applyCbStyle(style, theme) {
  const active = style && theme === 'dark' ? CB_STYLES[style] : null;
  if (active) Object.assign(cbColors, active);
  cbActiveStyle = active ? style : '';
  try {
    document.body.setAttribute('data-cb-style', active ? style : '');
  } catch (e) {}
}
function Btn({
  children,
  variant = 'primary',
  size = 'md',
  onClick,
  disabled,
  style,
  type,
  title
}) {
  const pal = {
    primary: {
      background: cbColors.emerald500,
      color: '#fff',
      border: '1px solid transparent'
    },
    secondary: {
      background: cbColors.emerald50,
      color: cbColors.emerald700,
      border: '1px solid ' + cbColors.emerald100
    },
    outline: {
      background: cbColors.cardBg,
      color: cbColors.zinc700,
      border: '1px solid ' + cbColors.zinc300
    },
    ghost: {
      background: 'transparent',
      color: cbColors.zinc600,
      border: '1px solid transparent'
    },
    danger: {
      background: cbColors.red100,
      color: cbColors.red700,
      border: '1px solid transparent'
    },
    accent: {
      background: cbColors.violet500,
      color: '#fff',
      border: '1px solid transparent'
    }
  }[variant];
  const sz = {
    sm: '6px 14px',
    md: '9px 18px',
    lg: '12px 24px'
  }[size];
  const fs = {
    sm: 12.5,
    md: 13.5,
    lg: 15
  }[size];
  return /*#__PURE__*/React.createElement("button", {
    type: type || 'button',
    onClick: onClick,
    disabled: disabled,
    title: title,
    className: 'cb-btn',
    style: {
      ...pal,
      padding: sz,
      fontSize: fs,
      fontWeight: 600,
      borderRadius: 9999,
      cursor: disabled ? 'default' : 'pointer',
      opacity: disabled ? 0.5 : 1,
      fontFamily: 'inherit',
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      whiteSpace: 'nowrap',
      transition: 'filter .15s, transform .1s ease',
      ...style
    },
    onMouseEnter: e => !disabled && (e.currentTarget.style.filter = 'brightness(0.95)'),
    onMouseLeave: e => {
      e.currentTarget.style.filter = 'none';
      e.currentTarget.style.transform = 'none';
    },
    onMouseDown: e => !disabled && (e.currentTarget.style.transform = 'scale(0.96)'),
    onMouseUp: e => e.currentTarget.style.transform = 'none'
  }, children);
}
function Badge({
  children,
  tone = 'neutral',
  dot
}) {
  const pal = {
    success: [cbColors.emerald100, cbColors.emerald700],
    warning: [cbColors.amber100, cbColors.amber700],
    error: [cbColors.red100, cbColors.red700],
    info: [cbColors.blue100, cbColors.blue700],
    accent: [cbColors.violet100, cbColors.violet600],
    neutral: [cbColors.zinc100, cbColors.zinc600],
    primary: [cbColors.emerald50, cbColors.emerald700]
  }[tone] || [cbColors.zinc100, cbColors.zinc600];
  return /*#__PURE__*/React.createElement("span", {
    style: {
      background: pal[0],
      color: pal[1],
      fontSize: 11.5,
      fontWeight: 600,
      padding: '3px 10px',
      borderRadius: 9999,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      whiteSpace: 'nowrap'
    }
  }, dot ? /*#__PURE__*/React.createElement("span", {
    style: {
      width: 6,
      height: 6,
      borderRadius: 9999,
      background: pal[1]
    }
  }) : null, children);
}
function Card({
  children,
  style,
  onClick,
  pad = 20
}) {
  return /*#__PURE__*/React.createElement("div", {
    onClick: onClick,
    className: 'cb-card',
    style: {
      background: cbColors.cardBg,
      border: cbColors.cardBorder,
      borderRadius: 18,
      boxShadow: cbColors.cardShadow,
      padding: pad,
      cursor: onClick ? 'pointer' : 'default',
      transition: 'transform .15s ease, box-shadow .15s ease',
      ...style
    },
    onMouseEnter: onClick ? e => {
      e.currentTarget.style.transform = 'translateY(-2px)';
    } : undefined,
    onMouseLeave: onClick ? e => {
      e.currentTarget.style.transform = 'none';
    } : undefined
  }, children);
}
function SectionTitle({
  children,
  right,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      margin: '0 0 12px 0',
      ...style
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: cbColors.zinc900,
      margin: 0
    }
  }, children), right || null);
}
function Avatar({
  text,
  size = 36,
  tone = 'emerald'
}) {
  const bg = tone === 'violet' ? cbColors.violet100 : cbColors.emerald100;
  const fg = tone === 'violet' ? cbColors.violet600 : cbColors.emerald700;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: size,
      height: size,
      borderRadius: 9999,
      background: bg,
      color: fg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 700,
      fontSize: size * 0.38,
      flexShrink: 0
    }
  }, text);
}
// Botón de campana para activar notificaciones push — mismo componente para el
// panel del coach y la app del paciente (cada quien se suscribe con su propio userId,
// que es profiles.id, funciona igual para ambos roles).
// ID del único coach de esta app -- las cuentas autogestionadas quedan
// vinculadas a él para efectos de organización, aunque él nunca les arme el plan.
const CB_SELF_MANAGED_COACH_ID = '29e3fed0-eb0d-4912-b6b2-9a9b6879d399';

/* ── Expediente deportivo (PAR-Q+ / preparticipación) -- opciones compartidas.
   Mismos keys que la versión del coach (EXPEDIENTE_SECTIONS en el chunk
   "expediente de cliente") para que el dato quede en el mismo lugar del
   JSON sin importar quién lo llenó primero. ── */
const SI_NO_OPTS = [['', '— Sin responder —'], ['si', 'Sí'], ['no', 'No']];
const LESION_OPTS = [['', '— Sin responder —'], ['sin_lesion', 'Sin lesión'], ['resuelta', 'Resuelta'], ['activa', 'Activa']];
const NIVEL_DEPORTIVO_OPTS = [['', '— Sin responder —'], ['amateur', 'Amateur'], ['semi_profesional', 'Semi-profesional'], ['profesional', 'Profesional']];
const PATIENT_EXPEDIENTE_SECTIONS = [{
  key: 'clinicos',
  title: 'Datos clínicos',
  fields: [{
    key: 'antecedentes_patologicos',
    label: 'Antecedentes patológicos personales (enfermedades que tenga o haya tenido)',
    textarea: true
  }, {
    key: 'antecedentes_heredofamiliares',
    label: 'Antecedentes heredofamiliares (enfermedades en papás, hermanos, abuelos)',
    textarea: true
  }, {
    key: 'medicamentos_actuales',
    label: 'Medicamentos actuales',
    textarea: true
  }, {
    key: 'alergias_medicas',
    label: 'Alergias médicas',
    textarea: true
  }, {
    key: 'cirugias_previas',
    label: 'Cirugías previas',
    textarea: true
  }, {
    key: 'sintomas_gi',
    label: 'Síntomas gastrointestinales (si tiene)',
    textarea: true
  }]
}, {
  key: 'dieteticos',
  title: 'Hábitos de alimentación',
  fields: [{
    key: 'alergias_alimentarias',
    label: 'Alergias / intolerancias alimentarias',
    textarea: true
  }, {
    key: 'alimentos_le_gustan',
    label: 'Alimentos que le gustan',
    textarea: true
  }, {
    key: 'alimentos_no_le_gustan',
    label: 'Alimentos que no le gustan / no consume',
    textarea: true
  }, {
    key: 'comidas_al_dia',
    label: 'Número de comidas al día actual'
  }, {
    key: 'quien_cocina',
    label: '¿Quién cocina / dónde come normalmente?'
  }, {
    key: 'consumo_agua',
    label: 'Consumo de agua actual (aprox.)'
  }, {
    key: 'suplementos_actuales',
    label: 'Suplementos actuales',
    textarea: true
  }, {
    key: 'recordatorio_24h',
    label: 'Cuéntanos qué comes en un día típico: desayuno, colaciones, comida y cena (con horarios si los recuerdas)',
    textarea: true,
    rows: 6
  }]
}, {
  key: 'estilo_vida',
  title: 'Estilo de vida',
  fields: [{
    key: 'actividad_fisica_actual',
    label: 'Actividad física actual (fuera del gym)',
    textarea: true
  }, {
    key: 'horas_sueno',
    label: 'Horas de sueño promedio'
  }, {
    key: 'nivel_estres',
    label: 'Nivel de estrés percibido'
  }, {
    key: 'tabaco',
    label: 'Tabaco'
  }, {
    key: 'alcohol',
    label: 'Alcohol'
  }, {
    key: 'ocupacion_horario',
    label: 'Ocupación y horario laboral',
    textarea: true
  }]
}, {
  key: 'salud_deportiva',
  title: 'Salud deportiva (cuestionario de seguridad)',
  fields: [{
    key: 'banderas_dolor_pecho',
    label: '¿Sientes dolor en el pecho cuando haces esfuerzo físico?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_mareo_desmayo',
    label: '¿Te mareas, pierdes el equilibrio o te desmayas con el esfuerzo?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_corazon_presion',
    label: '¿Te han diagnosticado algún problema del corazón o presión arterial alta?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_hueso_articulacion',
    label: '¿Tienes algún problema óseo o articular que empeore con el ejercicio?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_medicamento',
    label: '¿Tomas actualmente algún medicamento por alguna condición médica?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_otra_razon',
    label: '¿Alguna otra razón médica por la que no deberías hacer ejercicio sin supervisión?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_detalle',
    label: 'Si respondiste "Sí" a alguna de las anteriores, cuéntanos un poco más',
    textarea: true
  }, {
    key: 'lesion_tobillo_pie',
    label: 'Lesiones · tobillo / pie',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_rodilla',
    label: 'Lesiones · rodilla',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_cadera',
    label: 'Lesiones · cadera',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_espalda_baja',
    label: 'Lesiones · espalda baja',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_espalda_alta_hombro',
    label: 'Lesiones · espalda alta / hombro',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_codo_muneca',
    label: 'Lesiones · codo / muñeca',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_cuello',
    label: 'Lesiones · cuello',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesiones_detalle',
    label: 'Cuéntanos de tus lesiones activas o resueltas (cuándo pasó, cómo, tratamiento, si te limita actualmente)',
    textarea: true
  }, {
    key: 'anos_entrenando',
    label: '¿Cuántos años llevas entrenando de forma constante?'
  }, {
    key: 'deportes_practica',
    label: '¿Qué deporte(s) practicas o vas a practicar?',
    textarea: true
  }, {
    key: 'nivel_deportivo',
    label: 'Tu nivel deportivo',
    select: true,
    options: NIVEL_DEPORTIVO_OPTS
  }, {
    key: 'consentimiento_acepta',
    label: 'Declaro que la información de este expediente es verídica y que entiendo los riesgos del entrenamiento físico',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'consentimiento_fecha',
    label: 'Fecha'
  }]
}, {
  key: 'entrenamiento',
  title: 'Entrenamiento — gustos y prioridades',
  fields: [{
    key: 'experiencia_previa',
    label: 'Experiencia previa entrenando',
    textarea: true
  }, {
    key: 'actividades_le_gustan',
    label: 'Actividades que le gustan (pesas, cardio, funcional, deportes…)',
    textarea: true
  }, {
    key: 'actividades_evita',
    label: 'Actividades que NO le gustan / evita',
    textarea: true
  }, {
    key: 'prioridad_principal',
    label: 'Prioridad principal (ej. fuerza, estética, salud, rendimiento, rehabilitación)'
  }, {
    key: 'prioridad_muscular',
    label: '¿Qué grupos musculares te gustaría priorizar o desarrollar más?',
    textarea: true,
    rows: 3
  }, {
    key: 'lesiones_limitaciones',
    label: 'Lesiones o limitaciones físicas',
    textarea: true
  }, {
    key: 'dias_disponibles',
    label: 'Días y horarios disponibles para entrenar'
  }, {
    key: 'lugar_entrenamiento',
    label: 'Lugar / equipo disponible (gym completo, casa, poco equipo…)'
  }]
}];

function SelfSignupOnboarding({
  authUser,
  coached,
  onDone,
  onLogout
}) {
  const [step, setStep] = React.useState('ficha'); // 'ficha' | 'expediente'
  const [f, setF] = React.useState({
    name: '',
    sex: 'Femenino',
    birth_date: '',
    height_cm: '',
    weight_kg: '',
    goal: 'Déficit moderado',
    activity_level: 'Moderado'
  });
  const [exp, setExp] = React.useState({
    clinicos: {},
    dieteticos: {},
    estilo_vida: {},
    salud_deportiva: {},
    entrenamiento: {}
  });
  const [labFile, setLabFile] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const set = k => e => setF({
    ...f,
    [k]: e.target.value
  });
  const setExpField = (sectionKey, fieldKey) => e => setExp(prev => ({
    ...prev,
    [sectionKey]: {
      ...prev[sectionKey],
      [fieldKey]: e.target.value
    }
  }));
  // Pacientes "self_managed" (armar su propio plan) siguen con el flujo
  // corto de siempre -- el expediente a distancia es para pacientes
  // "coached" que su coach va a revisar y aprobar.
  const saveSelfManaged = async () => {
    if (!f.name.trim()) return setErr('Escribe tu nombre');
    setBusy(true);
    setErr('');
    await window.CB_SUPA.from('profiles').upsert({
      id: authUser.id,
      email: authUser.email,
      full_name: f.name.trim(),
      role: 'patient'
    });
    const {
      error
    } = await window.CB_SUPA.from('patients').insert({
      id: authUser.id,
      coach_id: CB_SELF_MANAGED_COACH_ID,
      account_mode: 'self_managed',
      approval_status: 'pending',
      sex: f.sex,
      birth_date: f.birth_date || null,
      height_cm: parseFloat(f.height_cm) || null,
      weight_kg: parseFloat(f.weight_kg) || null,
      goal: f.goal,
      activity_level: f.activity_level,
      status: 'active',
      start_date: CB.TODAY,
      services: 'ambos'
    });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    try {
      localStorage.removeItem('cb_signup_intent');
    } catch (e) {}
    onDone();
  };
  const goNext = () => {
    if (!f.name.trim()) return setErr('Escribe tu nombre');
    setErr('');
    if (coached) setStep('expediente');else saveSelfManaged();
  };
  const finishCoached = async () => {
    setBusy(true);
    setErr('');
    await window.CB_SUPA.from('profiles').upsert({
      id: authUser.id,
      email: authUser.email,
      full_name: f.name.trim(),
      role: 'patient'
    });
    let labPath = null;
    if (labFile) {
      const up = await window.CBS.uploadLabResultFile(authUser.id, labFile);
      if (up.error) {
        setBusy(false);
        setErr('No se pudo subir tu estudio: ' + up.error);
        return;
      }
      labPath = up.path;
    }
    const {
      error: pErr
    } = await window.CB_SUPA.from('patients').upsert({
      id: authUser.id,
      coach_id: CB_SELF_MANAGED_COACH_ID,
      account_mode: 'coached',
      approval_status: 'pending',
      sex: f.sex,
      birth_date: f.birth_date || null,
      height_cm: parseFloat(f.height_cm) || null,
      weight_kg: parseFloat(f.weight_kg) || null,
      goal: f.goal,
      activity_level: f.activity_level,
      status: 'active',
      start_date: CB.TODAY,
      services: 'ambos'
    }, {
      onConflict: 'id'
    });
    if (pErr) {
      setBusy(false);
      setErr(pErr.message);
      return;
    }
    const sections = {
      clinicos: exp.clinicos || {},
      dieteticos: exp.dieteticos || {},
      estilo_vida: exp.estilo_vida || {},
      salud_deportiva: exp.salud_deportiva || {},
      entrenamiento: exp.entrenamiento || {},
      bioquimicos: labPath ? {
        archivo_url: labPath,
        archivo_nombre: labFile.name
      } : {}
    };
    const {
      error: cErr
    } = await window.CB_SUPA.from('clinical_records').upsert({
      patient_id: authUser.id,
      coach_id: CB_SELF_MANAGED_COACH_ID,
      ...sections,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'patient_id'
    });
    setBusy(false);
    if (cErr) {
      setErr('Tu ficha se guardó, pero no se pudo guardar tu expediente: ' + cErr.message);
      return;
    }
    try {
      localStorage.removeItem('cb_signup_intent');
    } catch (e) {}
    onDone();
  };
  const renderExpField = (sectionKey, fld) => {
    const value = (exp[sectionKey] && exp[sectionKey][fld.key]) || '';
    const input = fld.textarea ? React.createElement(TextArea, {
      value: value,
      rows: fld.rows || 2,
      onChange: setExpField(sectionKey, fld.key)
    }) : fld.select ? React.createElement(Select, {
      options: fld.options,
      value: value,
      onChange: setExpField(sectionKey, fld.key)
    }) : React.createElement(TextInput, {
      value: value,
      onChange: setExpField(sectionKey, fld.key)
    });
    return React.createElement(Field, {
      key: fld.key,
      label: fld.label
    }, input);
  };
  const renderExpSection = s => React.createElement(Card, {
    key: s.key,
    style: {
      marginBottom: 14
    }
  }, React.createElement(SectionTitle, null, s.title), React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, s.fields.map(fld => renderExpField(s.key, fld))));
  const fichaCard = /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Field, {
    label: "Tu nombre"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: f.name,
    onChange: set('name'),
    placeholder: "Nombre completo"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12,
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Sexo"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Femenino', 'Masculino'],
    value: f.sex,
    onChange: set('sex')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Fecha de nacimiento"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: f.birth_date,
    onChange: set('birth_date')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Estatura (cm)"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "number",
    value: f.height_cm,
    onChange: set('height_cm')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Peso actual (kg)"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "number",
    value: f.weight_kg,
    onChange: set('weight_kg')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Objetivo",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Déficit leve', 'Déficit moderado', 'Déficit agresivo', 'Mantenimiento', 'Recomposición', 'Ganancia muscular'],
    value: f.goal,
    onChange: set('goal')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Nivel de actividad",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Sedentario', 'Ligero', 'Moderado', 'Alto', 'Muy activo'],
    value: f.activity_level,
    onChange: set('activity_level')
  }))));
  const bioquimicosCard = /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Estudios de laboratorio (opcional)"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      margin: '0 0 10px'
    }
  }, "Si tienes an\xE1lisis de sangre recientes (glucosa, colesterol, etc.), sube el PDF o una foto aqu\xED. Si no los tienes a la mano, puedes omitir esto — tu coach te puede pedir que los subas despu\xE9s."), /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "application/pdf,image/*",
    onChange: e => setLabFile(e.target.files[0] || null)
  }), labFile ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.emerald900,
      marginTop: 8
    }
  }, "📎 ", labFile.name) : null);
  const errBox = err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null;
  const body = step === 'ficha' ? /*#__PURE__*/React.createElement(React.Fragment, null, fichaCard, errBox, /*#__PURE__*/React.createElement(Btn, {
    onClick: goNext,
    disabled: busy,
    style: {
      width: '100%',
      justifyContent: 'center',
      marginTop: 16
    }
  }, busy ? 'Creando tu cuenta…' : coached ? 'Siguiente →' : 'Empezar')) : /*#__PURE__*/React.createElement(React.Fragment, null, PATIENT_EXPEDIENTE_SECTIONS.map(renderExpSection), bioquimicosCard, errBox, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "outline",
    onClick: () => setStep('ficha'),
    disabled: busy
  }, "← Atr\xE1s"), /*#__PURE__*/React.createElement(Btn, {
    onClick: finishCoached,
    disabled: busy,
    style: {
      flex: 1,
      justifyContent: 'center'
    }
  }, busy ? 'Enviando…' : 'Enviar a mi coach ✓')));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 460,
      margin: '0 auto',
      minHeight: '100vh',
      background: cbColors.zinc50,
      padding: '32px 20px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginBottom: 22
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 52,
      height: 52,
      borderRadius: 16,
      background: cbColors.emerald500,
      color: '#fff',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 800,
      fontSize: 24,
      marginBottom: 10
    }
  }, "C"), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: '0 0 4px',
      fontSize: 19
    }
  }, step === 'ficha' ? 'Vamos a armar tu cuenta' : 'Tu expediente inicial'), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 13,
      color: cbColors.zinc500
    }
  }, step === 'ficha' ? (coached ? "Unos datos básicos para empezar — después te vamos a pedir tu expediente inicial, así tu coach no tiene que preguntártelo en persona." : "Unos datos básicos para empezar -- tú armas tu propio plan a partir de aquí.") : "Contesta lo que puedas — no hay respuestas incorrectas. Tu coach va a revisar todo esto antes de armarte tu plan.")), body, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      fontSize: 12.5,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "Cerrar sesi\xF3n")));
}

function FillExpedienteGate({
  client,
  onDone,
  onLogout
}) {
  const [exp, setExp] = React.useState({
    clinicos: {},
    dieteticos: {},
    estilo_vida: {},
    salud_deportiva: {},
    entrenamiento: {}
  });
  const [loaded, setLoaded] = React.useState(false);
  const [labFile, setLabFile] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  // Fecha de nacimiento, talla y peso -- si la cuenta la creó el coach
  // directamente, el paciente nunca pasó por la "ficha" donde se pide esto,
  // así que se le pregunta aquí (precargado si ya lo tenía).
  const [perfil, setPerfil] = React.useState({
    birth_date: client.birth_date || '',
    height_cm: client.height_cm != null ? String(client.height_cm) : '',
    weight_kg: client.weight_kg != null ? String(client.weight_kg) : ''
  });
  const setPerfilField = k => e => setPerfil(prev => ({ ...prev, [k]: e.target.value }));
  React.useEffect(() => {
    window.CBS.getClinicalRecord(client.id).then(rec => {
      setExp({
        clinicos: (rec && rec.clinicos) || {},
        dieteticos: (rec && rec.dieteticos) || {},
        estilo_vida: (rec && rec.estilo_vida) || {},
        salud_deportiva: (rec && rec.salud_deportiva) || {},
        entrenamiento: (rec && rec.entrenamiento) || {}
      });
      setLoaded(true);
    });
  }, [client.id]);
  const setExpField = (sectionKey, fieldKey) => e => setExp(prev => ({
    ...prev,
    [sectionKey]: {
      ...prev[sectionKey],
      [fieldKey]: e.target.value
    }
  }));
  const renderExpField = (sectionKey, fld) => {
    const value = (exp[sectionKey] && exp[sectionKey][fld.key]) || '';
    const input = fld.textarea ? React.createElement(TextArea, {
      value: value,
      rows: fld.rows || 2,
      onChange: setExpField(sectionKey, fld.key)
    }) : fld.select ? React.createElement(Select, {
      options: fld.options,
      value: value,
      onChange: setExpField(sectionKey, fld.key)
    }) : React.createElement(TextInput, {
      value: value,
      onChange: setExpField(sectionKey, fld.key)
    });
    return React.createElement(Field, {
      key: fld.key,
      label: fld.label
    }, input);
  };
  const renderExpSection = s => React.createElement(Card, {
    key: s.key,
    style: {
      marginBottom: 14
    }
  }, React.createElement(SectionTitle, null, s.title), React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, s.fields.map(fld => renderExpField(s.key, fld))));
  // Paciente "solo entrenamiento" -- no se le pide nada de nutrición. Las
  // demás secciones se dejan (clínicos/estilo de vida/salud deportiva
  // también importan para entrenar seguro).
  const visibleSections = PATIENT_EXPEDIENTE_SECTIONS.filter(s => !(client.services === 'entreno' && s.key === 'dieteticos'));
  const finish = async () => {
    setBusy(true);
    setErr('');
    let labPath = null;
    if (labFile) {
      const up = await window.CBS.uploadLabResultFile(client.id, labFile);
      if (up.error) {
        setBusy(false);
        setErr('No se pudo subir tu estudio: ' + up.error);
        return;
      }
      labPath = up.path;
    }
    const resPerfil = await window.CBS.updatePatientAntropometricos(perfil.birth_date, perfil.height_cm, perfil.weight_kg);
    if (resPerfil.error) {
      setBusy(false);
      setErr(resPerfil.error);
      return;
    }
    const sections = {
      clinicos: exp.clinicos || {},
      dieteticos: exp.dieteticos || {},
      estilo_vida: exp.estilo_vida || {},
      salud_deportiva: exp.salud_deportiva || {},
      entrenamiento: exp.entrenamiento || {}
    };
    if (labPath) sections.bioquimicos = {
      archivo_url: labPath,
      archivo_nombre: labFile.name
    };
    const res = await window.CBS.saveClinicalRecord(client.id, client.coach_id, sections);
    if (res.error) {
      setBusy(false);
      setErr(res.error);
      return;
    }
    const res2 = await window.CBS.markExpedienteSubmitted(client.id);
    setBusy(false);
    if (res2.error) {
      setErr(res2.error);
      return;
    }
    onDone();
  };
  const outerStyle = {
    maxWidth: 460,
    margin: '0 auto',
    minHeight: '100vh',
    background: cbColors.zinc50,
    padding: '32px 20px'
  };
  if (!loaded) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        ...outerStyle,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: cbColors.zinc400,
        fontSize: 13.5
      }
    }, "Cargando…");
  }
  const perfilCard = /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Datos personales"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: 'Fecha de nacimiento' + (CB.ageFrom(perfil.birth_date) != null ? ' · ' + CB.ageFrom(perfil.birth_date) + ' años' : '')
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: perfil.birth_date,
    onChange: setPerfilField('birth_date')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Estatura (cm)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: perfil.height_cm,
    onChange: setPerfilField('height_cm')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Peso (kg)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    step: "0.1",
    value: perfil.weight_kg,
    onChange: setPerfilField('weight_kg')
  }))));
  const bioquimicosCard = /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Estudios de laboratorio (opcional)"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      margin: '0 0 10px'
    }
  }, "Si tienes an\xE1lisis de sangre recientes (glucosa, colesterol, etc.), sube el PDF o una foto aqu\xED. Si no los tienes a la mano, puedes omitir esto — tu coach te puede pedir que los subas despu\xE9s."), /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "application/pdf,image/*",
    onChange: e => setLabFile(e.target.files[0] || null)
  }), labFile ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.emerald900,
      marginTop: 8
    }
  }, "📎 ", labFile.name) : null);
  const errBox = err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null;
  return /*#__PURE__*/React.createElement("div", {
    style: outerStyle
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginBottom: 22
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 52,
      height: 52,
      borderRadius: 16,
      background: cbColors.emerald500,
      color: '#fff',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 800,
      fontSize: 24,
      marginBottom: 10
    }
  }, "C"), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: '0 0 4px',
      fontSize: 19
    }
  }, "Tu coach pidi\xF3 tu expediente"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 13,
      color: cbColors.zinc500
    }
  }, "Contesta lo que puedas — no hay respuestas incorrectas. Esto ayuda a tu coach a armarte tu plan sin tener que preguntarte todo en persona.")), perfilCard, visibleSections.map(renderExpSection), bioquimicosCard, errBox, /*#__PURE__*/React.createElement(Btn, {
    onClick: finish,
    disabled: busy,
    style: {
      width: '100%',
      justifyContent: 'center',
      marginTop: 4
    }
  }, busy ? 'Enviando…' : 'Enviar a mi coach ✓'), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      fontSize: 12.5,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "Cerrar sesi\xF3n")));
}


// Renglón de menú (hoja del paciente). Es función porque cbColors cambia con el tema.
function cbMenuRowStyle() {
  return { display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 54, padding: 0, border: 'none', borderBottom: '1px solid ' + cbColors.zinc100, background: 'none', color: cbColors.zinc900, fontSize: 16, fontWeight: 600, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' };
}
function PushBell({
  userId,
  row
}) {
  const [status, setStatus] = React.useState('checking');
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    setStatus(window.CBS.pushPermissionStatus());
  }, []);
  if (status === 'unsupported') return null; // navegador viejo o Safari sin PWA instalada — no mostramos nada, no hay nada que el usuario pueda hacer
  const activar = async () => {
    // OJO: antes también se saltaba esto si status === 'granted' -- pero ese
    // status es el permiso del NAVEGADOR (persiste para siempre en cuanto se
    // concede una vez), no si la suscripción de verdad quedó guardada en
    // push_subscriptions. Si el guardado falló (ej. permisos de la tabla) el
    // botón se quedaba mostrando "activado" para siempre sin forma de
    // reintentar. Ahora siempre reintenta el guardado al dar clic -- es
    // seguro repetirlo (upsert por endpoint).
    if (busy) return;
    setBusy(true);
    const {
      error
    } = await window.CBS.enablePushNotifications(userId);
    setBusy(false);
    setStatus(window.CBS.pushPermissionStatus());
    if (error) alert('No se pudieron activar las notificaciones: ' + error);
  };
  const label = status === 'granted' ? 'Notificaciones activadas' : status === 'denied' ? 'Notificaciones bloqueadas — actívalas desde los ajustes del navegador' : 'Activar notificaciones';
  if (row) return /*#__PURE__*/React.createElement("button", {
    onClick: activar,
    disabled: status === 'denied' || busy,
    style: { ...cbMenuRowStyle(), cursor: status === 'denied' ? 'default' : 'pointer' }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'campana', color: cbColors.emerald700 }), /*#__PURE__*/React.createElement("span", { style: { flex: 1 } }, "Notificaciones", status === 'denied' ? /*#__PURE__*/React.createElement("span", {
    style: { display: 'block', fontSize: 13, fontWeight: 500, color: cbColors.zinc600 }
  }, "Bloqueadas. Actívalas en los ajustes de tu navegador.") : null), status === 'denied' ? null : /*#__PURE__*/React.createElement("span", {
    style: { fontSize: 14, fontWeight: 500, color: cbColors.zinc600 }
  }, busy ? 'Activando…' : status === 'granted' ? 'Activadas' : 'Activar'));
  return /*#__PURE__*/React.createElement("button", {
    onClick: activar,
    title: label,
    disabled: status === 'denied' || busy,
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: status === 'granted' ? cbColors.emerald50 : 'transparent',
      color: status === 'granted' ? cbColors.emerald700 : cbColors.zinc600,
      borderRadius: 9999,
      width: 36,
      height: 36,
      padding: 0,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: status === 'denied' ? 'default' : 'pointer',
      fontSize: 15,
      opacity: status === 'denied' ? 0.5 : 1
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: status === 'granted' ? 'campana' : 'campanaOff', size: 17 }));
}
function PBar({
  value,
  max = 100,
  color = cbColors.emerald500,
  height = 8
}) {
  const pct = Math.max(0, Math.min(100, max ? value / max * 100 : 0));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.zinc100,
      borderRadius: 9999,
      height,
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: pct + '%',
      height: '100%',
      background: color,
      borderRadius: 9999,
      transition: 'width .4s ease'
    }
  }));
}
function Ring({
  value,
  max,
  size = 96,
  stroke = 9,
  color = cbColors.emerald500,
  label,
  sub
}) {
  const r = (size - stroke) / 2,
    c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      width: size,
      height: size,
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size
  }, /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: cbColors.zinc100,
    strokeWidth: stroke
  }), /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: color,
    strokeWidth: stroke,
    strokeLinecap: "round",
    strokeDasharray: c,
    strokeDashoffset: c * (1 - pct),
    transform: `rotate(-90 ${size / 2} ${size / 2})`,
    style: {
      transition: 'stroke-dashoffset .5s ease'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: size * 0.2,
      fontWeight: 800,
      color: cbColors.zinc900,
      lineHeight: 1
    }
  }, label), sub ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: size * 0.105,
      color: cbColors.zinc500,
      marginTop: 2
    }
  }, sub) : null));
}
function Stat({
  icon,
  value,
  label,
  tone,
  delta
}) {
  return /*#__PURE__*/React.createElement(Card, {
    pad: 14,
    style: {
      display: 'flex',
      gap: 10,
      alignItems: 'center',
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 36,
      height: 36,
      borderRadius: 12,
      background: tone || cbColors.emerald50,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 19,
      color: cbColors.emerald700,
      flexShrink: 0
    }
  }, cbIconOrText(icon, 20)), /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 18,
      fontWeight: 800,
      flexWrap: 'wrap',
      color: cbColors.zinc900,
      lineHeight: 1.15,
      display: 'flex',
      alignItems: 'baseline',
      gap: 6
    }
  }, value, delta ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: delta.startsWith('-') ? cbColors.emerald600 : delta.startsWith('+') ? cbColors.red : cbColors.zinc400
    }
  }, delta) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500,
      lineHeight: 1.3
    }
  }, label)));
}

/* ── Formularios ── */
function Field({
  label,
  children,
  style
}) {
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: 'block',
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 600,
      color: cbColors.zinc500,
      marginBottom: 5,
      letterSpacing: '0.02em'
    }
  }, label), children);
}
function getInputStyle() {
  return {
    width: '100%',
    boxSizing: 'border-box',
    padding: '9px 13px',
    borderRadius: 12,
    border: '1px solid ' + cbColors.zinc200,
    fontSize: 14,
    fontFamily: 'inherit',
    color: cbColors.zinc900,
    background: cbColors.inputBg,
    outline: 'none'
  };
}
function TextInput(props) {
  return /*#__PURE__*/React.createElement("input", _extends({}, props, {
    style: {
      ...getInputStyle(),
      ...props.style
    }
  }));
}
function NumInput(props) {
  return /*#__PURE__*/React.createElement("input", _extends({
    type: "number"
  }, props, {
    style: {
      ...getInputStyle(),
      ...props.style
    }
  }));
}
function Select({
  options,
  value,
  onChange,
  style,
  'aria-label': ariaLabel
}) {
  return /*#__PURE__*/React.createElement("select", {
    "aria-label": ariaLabel,
    value: value,
    onChange: onChange,
    style: {
      ...getInputStyle(),
      appearance: 'auto',
      ...style
    }
  }, options.map(o => Array.isArray(o) ? /*#__PURE__*/React.createElement("option", {
    key: o[0],
    value: o[0]
  }, o[1]) : /*#__PURE__*/React.createElement("option", {
    key: o,
    value: o
  }, o)));
}
function TextArea(props) {
  return /*#__PURE__*/React.createElement("textarea", _extends({
    rows: props.rows || 3
  }, props, {
    style: {
      ...getInputStyle(),
      resize: 'vertical',
      ...props.style
    }
  }));
}
function Modal({
  title,
  children,
  onClose,
  width = 560,
  footer
}) {
  const [pos, setPos] = React.useState({
    x: 0,
    y: 0
  });
  const dragRef = React.useRef(null);
  const onDragMove = e => {
    if (!dragRef.current) return;
    if (e.touches) e.preventDefault();
    const point = e.touches ? e.touches[0] : e;
    setPos({
      x: dragRef.current.origX + (point.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (point.clientY - dragRef.current.startY)
    });
  };
  const onDragEnd = () => {
    dragRef.current = null;
    document.removeEventListener('mousemove', onDragMove);
    document.removeEventListener('mouseup', onDragEnd);
    document.removeEventListener('touchmove', onDragMove);
    document.removeEventListener('touchend', onDragEnd);
  };
  const onDragStart = e => {
    const point = e.touches ? e.touches[0] : e;
    dragRef.current = {
      startX: point.clientX,
      startY: point.clientY,
      origX: pos.x,
      origY: pos.y
    };
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup', onDragEnd);
    document.addEventListener('touchmove', onDragMove, {
      passive: false
    });
    document.addEventListener('touchend', onDragEnd);
  };
  return /*#__PURE__*/React.createElement("div", {
    onClick: onClose,
    style: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.4)',
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      background: cbColors.modalBg,
      color: cbColors.zinc900,
      borderRadius: 20,
      width: '100%',
      maxWidth: width,
      maxHeight: '88vh',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
      transform: `translate(${pos.x}px, ${pos.y}px)`
    }
  }, /*#__PURE__*/React.createElement("div", {
    onMouseDown: onDragStart,
    onTouchStart: onDragStart,
    title: "Arrastra para mover esta ventana",
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '18px 24px 12px 24px',
      cursor: 'move',
      userSelect: 'none'
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      margin: 0,
      fontSize: 17,
      fontWeight: 700
    }
  }, "\u2630\uFE0E ", title), /*#__PURE__*/React.createElement("button", {
    onMouseDown: e => e.stopPropagation(),
    onTouchStart: e => e.stopPropagation(),
    onClick: onClose,
    style: {
      border: 'none',
      background: cbColors.zinc100,
      borderRadius: 9999,
      width: 30,
      height: 30,
      cursor: 'pointer',
      fontSize: 14,
      color: cbColors.zinc600
    }
  }, "\u2715")), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '6px 24px 20px 24px',
      overflowY: 'auto'
    }
  }, children), footer ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 24px',
      borderTop: '1px solid ' + cbColors.zinc100,
      display: 'flex',
      justifyContent: 'flex-end',
      gap: 10
    }
  }, footer) : null));
}
function Tabs({
  tabs,
  active,
  onChange,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 4,
      background: cbColors.zinc100,
      borderRadius: 9999,
      padding: 4,
      overflowX: 'auto',
      maxWidth: '100%',
      ...style
    }
  }, tabs.map(t => /*#__PURE__*/React.createElement("button", {
    key: t.id,
    onClick: () => onChange(t.id),
    style: {
      border: 'none',
      cursor: 'pointer',
      padding: '7px 16px',
      borderRadius: 9999,
      fontSize: 13,
      fontWeight: 600,
      fontFamily: 'inherit',
      whiteSpace: 'nowrap',
      background: active === t.id ? cbColors.cardBg : 'transparent',
      color: active === t.id ? cbColors.zinc900 : cbColors.zinc500,
      boxShadow: active === t.id ? '0 1px 4px rgba(0,0,0,0.08)' : 'none'
    }
  }, t.label)));
}
function Empty({
  icon,
  title,
  sub,
  action
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '36px 20px',
      color: cbColors.zinc500
    }
  }, icon ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 34,
      marginBottom: 8,
      display: 'flex',
      justifyContent: 'center'
    }
  }, cbIconOrText(icon, 32)) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      color: cbColors.zinc700,
      fontSize: 15
    }
  }, title), sub ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      marginTop: 4,
      maxWidth: 360,
      marginLeft: 'auto',
      marginRight: 'auto'
    }
  }, sub) : null, action ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14
    }
  }, action) : null);
}

/* ── Gráficas SVG ── */
function LineChart({
  data,
  width = 560,
  height = 180,
  color = cbColors.emerald500,
  unit = '',
  goal,
  yFmt
}) {
  if (!data || data.length < 2) return /*#__PURE__*/React.createElement(Empty, {
    icon: "\uD83D\uDCC8",
    title: "Sin datos suficientes"
  });
  const pad = {
    l: 42,
    r: 10,
    t: 12,
    b: 24
  };
  const xs = data.map((_, i) => i);
  const ys = data.map(d => d.y);
  const ymin = Math.min(...ys, goal ?? Infinity),
    ymax = Math.max(...ys, goal ?? -Infinity);
  const yr = ymax - ymin || 1;
  const X = i => pad.l + i / (xs.length - 1) * (width - pad.l - pad.r);
  const Y = v => pad.t + (1 - (v - ymin) / yr) * (height - pad.t - pad.b);
  const path = data.map((d, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(d.y).toFixed(1)).join(' ');
  const area = path + ` L${X(xs.length - 1).toFixed(1)},${height - pad.b} L${pad.l},${height - pad.b} Z`;
  const ticks = [ymin, ymin + yr / 2, ymax];
  const fmt = yFmt || (v => Math.round(v * 10) / 10);
  const lblEvery = Math.ceil(data.length / 6);
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    viewBox: `0 0 ${width} ${height}`,
    style: {
      display: 'block'
    }
  }, ticks.map((t, i) => /*#__PURE__*/React.createElement("g", {
    key: i
  }, /*#__PURE__*/React.createElement("line", {
    x1: pad.l,
    x2: width - pad.r,
    y1: Y(t),
    y2: Y(t),
    stroke: cbColors.zinc100,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("text", {
    x: pad.l - 7,
    y: Y(t) + 4,
    textAnchor: "end",
    fontSize: "10.5",
    fill: cbColors.zinc400
  }, fmt(t)))), goal != null ? /*#__PURE__*/React.createElement("line", {
    x1: pad.l,
    x2: width - pad.r,
    y1: Y(goal),
    y2: Y(goal),
    stroke: cbColors.violet500,
    strokeWidth: "1.5",
    strokeDasharray: "5 4"
  }) : null, /*#__PURE__*/React.createElement("path", {
    d: area,
    fill: color,
    opacity: "0.08"
  }), /*#__PURE__*/React.createElement("path", {
    d: path,
    fill: "none",
    stroke: color,
    strokeWidth: "2.5",
    strokeLinecap: "round"
  }), data.map((d, i) => i % lblEvery === 0 || i === data.length - 1 ? /*#__PURE__*/React.createElement("text", {
    key: i,
    x: X(i),
    y: height - 7,
    textAnchor: "middle",
    fontSize: "10.5",
    fill: cbColors.zinc400
  }, d.x) : null), /*#__PURE__*/React.createElement("circle", {
    cx: X(xs.length - 1),
    cy: Y(ys[ys.length - 1]),
    r: "4",
    fill: color,
    stroke: cbColors.cardBg,
    strokeWidth: "2"
  }));
}
function BarChart({
  data,
  width = 560,
  height = 180,
  color = cbColors.emerald500,
  highlightLast = true,
  yFmt
}) {
  if (!data || !data.length) return /*#__PURE__*/React.createElement(Empty, {
    icon: "\uD83D\uDCCA",
    title: "Sin datos"
  });
  const pad = {
    l: 48,
    r: 8,
    t: 14,
    b: 24
  };
  const ymax = Math.max(...data.map(d => d.y)) || 1;
  const bw = (width - pad.l - pad.r) / data.length;
  const Y = v => pad.t + (1 - v / ymax) * (height - pad.t - pad.b);
  const fmt = yFmt || (v => v >= 1000 ? Math.round(v / 100) / 10 + 'k' : Math.round(v));
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    viewBox: `0 0 ${width} ${height}`,
    style: {
      display: 'block'
    }
  }, [ymax / 2, ymax].map((t, i) => /*#__PURE__*/React.createElement("g", {
    key: i
  }, /*#__PURE__*/React.createElement("line", {
    x1: pad.l,
    x2: width - pad.r,
    y1: Y(t),
    y2: Y(t),
    stroke: cbColors.zinc100
  }), /*#__PURE__*/React.createElement("text", {
    x: pad.l - 7,
    y: Y(t) + 4,
    textAnchor: "end",
    fontSize: "10.5",
    fill: cbColors.zinc400
  }, fmt(t)))), data.map((d, i) => {
    const last = i === data.length - 1;
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement("rect", {
      x: pad.l + i * bw + bw * 0.18,
      width: bw * 0.64,
      y: Y(d.y),
      height: Math.max(2, height - pad.b - Y(d.y)),
      rx: "5",
      fill: d.color || (highlightLast && last ? cbColors.violet500 : color),
      opacity: d.dim ? 0.35 : 1
    }), /*#__PURE__*/React.createElement("text", {
      x: pad.l + i * bw + bw / 2,
      y: height - 7,
      textAnchor: "middle",
      fontSize: "10.5",
      fill: cbColors.zinc400
    }, d.x), /*#__PURE__*/React.createElement("text", {
      x: pad.l + i * bw + bw / 2,
      y: Y(d.y) - 5,
      textAnchor: "middle",
      fontSize: "10",
      fontWeight: "700",
      fill: cbColors.zinc600
    }, fmt(d.y)));
  }));
}
function RadarChart({
  axes,
  width = 320,
  height = 320,
  color = cbColors.emerald500,
  targetColor = cbColors.violet500,
  perAxisScale = false
}) {
  if (!axes || axes.length < 3) return /*#__PURE__*/React.createElement(Empty, {
    icon: "\uD83D\uDD78\uFE0F",
    title: perAxisScale ? "Se necesitan al menos 3 pruebas con normativo" : "Se necesitan al menos 3 grupos musculares"
  });
  const cx = width / 2,
    cy = height / 2;
  const maxR = Math.min(width, height) / 2 - 44;
  const globalMaxVal = Math.max(1, ...axes.map(a => Math.max(a.value || 0, a.target || 0)));
  // perAxisScale: cada eje normaliza contra su propio m\u00E1ximo (valor vs. normativo),
  // en vez de un maxVal global -- necesario cuando los ejes mezclan unidades
  // distintas (ej. kg/kg relativo vs. m/s), caso de la bater\u00EDa de pruebas f\u00EDsicas.
  // El uso original ("Balance muscular", mismo maxVal global) no cambia.
  const axisMaxFor = i => perAxisScale ? Math.max(1e-6, axes[i].value || 0, axes[i].target || 0) : globalMaxVal;
  const n = axes.length;
  const angleFor = i => -Math.PI / 2 + i * (2 * Math.PI / n);
  const pointFor = (i, val) => {
    const r = Math.max(0, Math.min(1, val / axisMaxFor(i))) * maxR;
    const a = angleFor(i);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const ringLevels = [0.25, 0.5, 0.75, 1];
  const valuePoly = axes.map((a, i) => pointFor(i, a.value || 0)).map(p => p.join(',')).join(' ');
  const hasTargets = axes.some(a => a.target != null);
  const targetPoly = hasTargets ? axes.map((a, i) => pointFor(i, a.target != null ? a.target : 0)).map(p => p.join(',')).join(' ') : null;
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    viewBox: `0 0 ${width} ${height}`,
    style: {
      display: 'block'
    }
  }, ringLevels.map((lvl, i) => /*#__PURE__*/React.createElement("polygon", {
    key: i,
    points: axes.map((a, ai) => {
      const r = lvl * maxR;
      const ang = angleFor(ai);
      return cx + r * Math.cos(ang) + ',' + (cy + r * Math.sin(ang));
    }).join(' '),
    fill: "none",
    stroke: cbColors.zinc100,
    strokeWidth: "1"
  })), axes.map((a, i) => {
    const [x, y] = pointFor(i, axisMaxFor(i));
    return /*#__PURE__*/React.createElement("line", {
      key: i,
      x1: cx,
      y1: cy,
      x2: x,
      y2: y,
      stroke: cbColors.zinc100,
      strokeWidth: "1"
    });
  }), hasTargets ? /*#__PURE__*/React.createElement("polygon", {
    points: targetPoly,
    fill: "none",
    stroke: targetColor,
    strokeWidth: "1.5",
    strokeDasharray: "5 4"
  }) : null, /*#__PURE__*/React.createElement("polygon", {
    points: valuePoly,
    fill: color,
    fillOpacity: "0.22",
    stroke: color,
    strokeWidth: "2"
  }), axes.map((a, i) => {
    const [px, py] = pointFor(i, a.value || 0);
    return /*#__PURE__*/React.createElement("circle", {
      key: i,
      cx: px,
      cy: py,
      r: "3.5",
      fill: color
    });
  }), axes.map((a, i) => {
    const labelR = maxR + 22;
    const ang = angleFor(i);
    const lx = cx + labelR * Math.cos(ang),
      ly = cy + labelR * Math.sin(ang);
    return /*#__PURE__*/React.createElement("text", {
      key: i,
      x: lx,
      y: ly + 4,
      textAnchor: "middle",
      fontSize: "10.5",
      fontWeight: "700",
      fill: cbColors.zinc600
    }, a.label);
  }), axes.map((a, i) => {
    const [px, py] = pointFor(i, a.value || 0);
    return /*#__PURE__*/React.createElement("text", {
      key: 'v' + i,
      x: px,
      y: py - 8,
      textAnchor: "middle",
      fontSize: "10",
      fontWeight: "800",
      fill: color
    }, a.value);
  }));
}

// Los 7 bloques de la batería de pruebas físicas (MMA Batería de Pruebas,
// Jay Ehrenstein / Apeks Performance), en el mismo orden del material.
// Vive aquí (no en cada chunk que la usa) para que coach y paciente nunca
// se desincronicen en orden/etiquetas.
const FITNESS_TEST_CATEGORIES = [['antropometria', 'Antropometría'], ['potencia_anaerobica_alactica', 'Potencia anaeróbica aláctica máxima (MAP)'], ['anaerobico_lactico', 'Potencia/capacidad anaeróbica láctica máxima'], ['aerobico', 'Capacidad aeróbica'], ['fuerza', 'Fuerza'], ['potencia', 'Potencia'], ['velocidad', 'Velocidad']];
function fitnessTestCategoriesList() {
  return FITNESS_TEST_CATEGORIES;
}
function fitnessTestCategoryLabel(category) {
  const found = FITNESS_TEST_CATEGORIES.find(c => c[0] === category);
  return found ? found[1] : category;
}
function fitnessTestCategoryOrder(category) {
  const i = FITNESS_TEST_CATEGORIES.findIndex(c => c[0] === category);
  return i === -1 ? 99 : i;
}
function Spark({
  data,
  width = 90,
  height = 28,
  color = cbColors.emerald500
}) {
  if (!data || data.length < 2) return /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc300,
      fontSize: 11
    }
  }, "\u2014");
  const min = Math.min(...data),
    max = Math.max(...data),
    r = max - min || 1;
  const pts = data.map((v, i) => `${i / (data.length - 1) * width},${2 + (1 - (v - min) / r) * (height - 4)}`).join(' ');
  return /*#__PURE__*/React.createElement("svg", {
    width: width,
    height: height
  }, /*#__PURE__*/React.createElement("polyline", {
    points: pts,
    fill: "none",
    stroke: color,
    strokeWidth: "1.8",
    strokeLinecap: "round"
  }));
}
function Delta({
  now,
  prev,
  invert = false,
  unit = ''
}) {
  if (prev == null || now == null) return /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc400,
      fontSize: 12
    }
  }, "\u2014");
  const d = Math.round((now - prev) * 10) / 10;
  if (d === 0) return /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc400,
      fontSize: 12,
      fontWeight: 600
    }
  }, "\u2192 igual");
  const good = invert ? d < 0 : d > 0;
  return /*#__PURE__*/React.createElement("span", {
    style: {
      color: good ? cbColors.emerald600 : cbColors.red,
      fontSize: 12,
      fontWeight: 700
    }
  }, d > 0 ? '▲' : '▼', " ", Math.abs(d), unit);
}
const MACRO_COLORS = {
  protein: '#10B981',
  carbs: '#F59E0B',
  fat: '#8B5CF6',
  kcal: '#EF4444',
  water: '#3B82F6',
  steps: '#F97316'
};
const MICRO_GROUPS = [
  { label: 'Vitaminas', items: [
    ['vitamin_a_mcg', 'Vitamina A', 'mcg'],
    ['vitamin_c_mg', 'Vitamina C', 'mg'],
    ['vitamin_d_mcg', 'Vitamina D', 'mcg'],
    ['vitamin_e_mg', 'Vitamina E', 'mg'],
    ['vitamin_k_mcg', 'Vitamina K', 'mcg'],
    ['vitamin_b1_mg', 'B1 (tiamina)', 'mg'],
    ['vitamin_b2_mg', 'B2 (riboflavina)', 'mg'],
    ['vitamin_b3_mg', 'B3 (niacina)', 'mg'],
    ['vitamin_b6_mg', 'B6', 'mg'],
    ['vitamin_b12_mcg', 'B12', 'mcg'],
    ['folate_mcg', 'Folato', 'mcg']
  ]},
  { label: 'Minerales', items: [
    ['calcium_mg', 'Calcio', 'mg'],
    ['iron_mg', 'Hierro', 'mg'],
    ['magnesium_mg', 'Magnesio', 'mg'],
    ['phosphorus_mg', 'Fósforo', 'mg'],
    ['potassium_mg', 'Potasio', 'mg'],
    ['sodium_mg', 'Sodio', 'mg'],
    ['zinc_mg', 'Zinc', 'mg'],
    ['copper_mg', 'Cobre', 'mg'],
    ['selenium_mcg', 'Selenio', 'mcg']
  ]},
  { label: 'Otros', items: [
    ['fiber_g', 'Fibra', 'g'],
    ['sugar_g', 'Azúcar', 'g'],
    ['cholesterol_mg', 'Colesterol', 'mg'],
    ['saturated_fat_g', 'Grasa saturada', 'g']
  ]}
];
function fmtMicroVal(v) {
  return Math.round(v * 100) / 100;
}
// Metas de referencia DRI (Dietary Reference Intakes, EE.UU./Canadá -- National
// Academies of Sciences, Engineering, and Medicine). Cubre solo los nutrientes
// donde "llegar a la meta" tiene sentido (vitaminas, minerales, fibra); sodio se
// maneja como tope a NO exceder, no como meta a alcanzar; azúcar/colesterol/
// grasa saturada no tienen un valor DRI en gramos absolutos (son % de kcal), así
// que se quedan sin meta.
//
// Verificado (2026-09-19) valor por valor contra las tablas oficiales:
// - Vitaminas: https://www.ncbi.nlm.nih.gov/books/NBK56068/table/summarytables.t2/
// - Minerales: https://www.ncbi.nlm.nih.gov/books/NBK56068/table/summarytables.t3/
// - Sodio/potasio (revisión 2019, reemplaza la tabla de 2005):
//   https://nap.nationalacademies.org/resource/25353/030519DRISodiumPotassium.pdf
// - Fibra (AI, ~14g/1000kcal): reporte IOM 2005 "Dietary Reference Intakes for
//   Energy, Carbohydrate, Fiber, Fat, Fatty Acids, Cholesterol, Protein, and
//   Amino Acids" -- https://www.nationalacademies.org/read/11537/chapter/11
// No hay API pública para estas tablas -- se revisan cada varios años (la
// última fue sodio/potasio en 2019), así que no hace falta automatizar la
// consulta; solo re-verificar aquí si el National Academies publica una
// revisión nueva.
const DRI_BRACKETS = [{
  max: 18,
  label: '14–18'
}, {
  max: 30,
  label: '19–30'
}, {
  max: 50,
  label: '31–50'
}, {
  max: 70,
  label: '51–70'
}, {
  max: 999,
  label: '71+'
}];
const DRI_TABLE = {
  vitamin_a_mcg: { M: [900, 900, 900, 900, 900], F: [700, 700, 700, 700, 700] },
  vitamin_c_mg: { M: [75, 90, 90, 90, 90], F: [65, 75, 75, 75, 75] },
  vitamin_d_mcg: { M: [15, 15, 15, 15, 20], F: [15, 15, 15, 15, 20] },
  vitamin_e_mg: { M: [15, 15, 15, 15, 15], F: [15, 15, 15, 15, 15] },
  vitamin_k_mcg: { M: [75, 120, 120, 120, 120], F: [75, 90, 90, 90, 90] },
  vitamin_b1_mg: { M: [1.2, 1.2, 1.2, 1.2, 1.2], F: [1.0, 1.1, 1.1, 1.1, 1.1] },
  vitamin_b2_mg: { M: [1.3, 1.3, 1.3, 1.3, 1.3], F: [1.0, 1.1, 1.1, 1.1, 1.1] },
  vitamin_b3_mg: { M: [16, 16, 16, 16, 16], F: [14, 14, 14, 14, 14] },
  vitamin_b6_mg: { M: [1.3, 1.3, 1.3, 1.7, 1.7], F: [1.2, 1.3, 1.3, 1.5, 1.5] },
  vitamin_b12_mcg: { M: [2.4, 2.4, 2.4, 2.4, 2.4], F: [2.4, 2.4, 2.4, 2.4, 2.4] },
  folate_mcg: { M: [400, 400, 400, 400, 400], F: [400, 400, 400, 400, 400] },
  calcium_mg: { M: [1300, 1000, 1000, 1000, 1200], F: [1300, 1000, 1000, 1200, 1200] },
  iron_mg: { M: [11, 8, 8, 8, 8], F: [15, 18, 18, 8, 8] },
  magnesium_mg: { M: [410, 400, 420, 420, 420], F: [360, 310, 320, 320, 320] },
  phosphorus_mg: { M: [1250, 700, 700, 700, 700], F: [1250, 700, 700, 700, 700] },
  potassium_mg: { M: [3000, 3400, 3400, 3400, 3400], F: [2300, 2600, 2600, 2600, 2600] },
  zinc_mg: { M: [11, 11, 11, 11, 11], F: [9, 8, 8, 8, 8] },
  copper_mg: { M: [0.89, 0.9, 0.9, 0.9, 0.9], F: [0.89, 0.9, 0.9, 0.9, 0.9] },
  selenium_mcg: { M: [55, 55, 55, 55, 55], F: [55, 55, 55, 55, 55] },
  fiber_g: { M: [38, 38, 38, 30, 30], F: [26, 25, 25, 21, 21] }
};
const SODIUM_CAP_MG = 2300; // tope, no meta -- igual para adultos y adolescentes
const CAP_NUTRIENT_KEYS = ['sodium_mg'];
function driBracketIndex(age) {
  const a = age == null ? 30 : age; // sin edad capturada -> asume adulto promedio en vez de no mostrar meta
  for (let i = 0; i < DRI_BRACKETS.length; i++) {
    if (a <= DRI_BRACKETS[i].max) return i;
  }
  return DRI_BRACKETS.length - 1;
}
function driTargetsFor(age, male) {
  const idx = driBracketIndex(age);
  const sexKey = male ? 'M' : 'F';
  const out = {};
  Object.keys(DRI_TABLE).forEach(k => out[k] = DRI_TABLE[k][sexKey][idx]);
  out.sodium_mg = SODIUM_CAP_MG;
  return out;
}
function MicroPanel({
  micros,
  targets,
  title
}) {
  const [open, setOpen] = React.useState(false);
  const hasAny = micros && Object.keys(micros).length > 0;
  return /*#__PURE__*/React.createElement("div", {
    style: { marginTop: 12 }
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setOpen(o => !o),
    style: { background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: cbColors.emerald600, display: 'flex', alignItems: 'center', gap: 4 }
  }, open ? '▾' : '▸', " ", title || 'Micronutrientes'), open ? (hasAny ? /*#__PURE__*/React.createElement("div", {
    style: { marginTop: 10, display: 'flex', flexDirection: 'column', gap: 14 }
  }, targets ? /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 11, color: cbColors.zinc400 }
  }, "Metas seg\xFAn edad y sexo (DRI, EE.UU./Canad\xE1)") : null, MICRO_GROUPS.map(g => /*#__PURE__*/React.createElement("div", {
    key: g.label
  }, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 11, fontWeight: 700, color: cbColors.zinc400, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6 }
  }, g.label), /*#__PURE__*/React.createElement("div", {
    style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }
  }, g.items.map(([key, label, unit]) => {
    const v = micros[key];
    const t = targets && targets[key];
    const isCap = CAP_NUTRIENT_KEYS.indexOf(key) !== -1;
    const pct = t != null && v != null ? Math.round(v / t * 100) : null;
    let valueColor = cbColors.zinc900;
    if (pct != null) {
      if (isCap) valueColor = pct > 100 ? cbColors.red : cbColors.emerald600;
      else valueColor = pct >= 100 ? cbColors.emerald600 : pct >= 70 ? (cbColors.amber600 || cbColors.amber700) : cbColors.red;
    }
    return /*#__PURE__*/React.createElement("div", {
      key: key,
      style: { fontSize: 12 }
    }, /*#__PURE__*/React.createElement("div", {
      style: { color: cbColors.zinc400 }
    }, label), /*#__PURE__*/React.createElement("div", {
      style: { fontWeight: 700, color: valueColor }
    }, v != null ? fmtMicroVal(v) + ' ' + unit : '—'), t != null ? /*#__PURE__*/React.createElement("div", {
      style: { fontSize: 10.5, color: cbColors.zinc400 }
    }, isCap ? 'm\xE1x ' : 'meta ', fmtMicroVal(t), " ", unit, pct != null ? ' · ' + pct + '%' : '') : null);
  }))))) : /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 12.5, color: cbColors.zinc400, marginTop: 8 }
  }, "Sin datos de micronutrientes para los alimentos de este d\xEDa (agregados a mano o sin match en USDA).")) : null);
}
// Alimentos del propio catálogo más ricos en un nutriente (por 100g) -- se excluye
// la categoría 'otro' (especias, condimentos, bebidas) porque domina cualquier
// ranking por 100g sin ser una sugerencia realista de qué agregar a un plan.
function topFoodsFor(nutrientKey, allFoods, n) {
  return (allFoods || []).filter(f => f.category !== 'otro' && f.micros && typeof f.micros[nutrientKey] === 'number' && f.micros[nutrientKey] > 0).sort((a, b) => b.micros[nutrientKey] - a.micros[nutrientKey]).slice(0, n || 2);
}
const MICRO_ALERT_THRESHOLD = 70;
function MicroAlert({
  micros,
  targets,
  allFoods
}) {
  const hasAny = micros && Object.keys(micros).length > 0;
  if (!targets || !hasAny) return null;
  const deficient = [];
  MICRO_GROUPS.forEach(g => g.items.forEach(([key, label, unit]) => {
    if (CAP_NUTRIENT_KEYS.indexOf(key) !== -1) return;
    const t = targets[key];
    if (t == null) return;
    const v = micros[key] || 0;
    const pct = Math.round(v / t * 100);
    if (pct < MICRO_ALERT_THRESHOLD) deficient.push({ key, label, unit, pct });
  }));
  if (!deficient.length) {
    return /*#__PURE__*/React.createElement("div", {
      style: { marginTop: 12, fontSize: 12.5, color: cbColors.emerald600, fontWeight: 600 }
    }, "✅ Cubre las metas de vitaminas y minerales para este cliente");
  }
  deficient.sort((a, b) => a.pct - b.pct);
  return /*#__PURE__*/React.createElement("div", {
    style: { marginTop: 12, padding: '10px 13px', borderRadius: 10, background: cbColors.amber100 || '#FEF3C7', border: '1px solid ' + (cbColors.amber200 || '#FDE68A') }
  }, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 12.5, fontWeight: 700, color: cbColors.amber700 || '#B45309', marginBottom: 6 }
  }, "⚠️ Faltan ", deficient.length, " nutriente", deficient.length === 1 ? '' : 's', " importante", deficient.length === 1 ? '' : 's'), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', flexDirection: 'column', gap: 4 }
  }, deficient.map(d => {
    const suggestions = topFoodsFor(d.key, allFoods, 2);
    return /*#__PURE__*/React.createElement("div", {
      key: d.key,
      style: { fontSize: 12, color: cbColors.zinc700 }
    }, /*#__PURE__*/React.createElement("b", null, d.label), " (", d.pct, "% de la meta)", suggestions.length ? [' — agrega: ', suggestions.map((f, i) => (i > 0 ? ', ' : '') + f.name + ' (' + fmtMicroVal(f.micros[d.key]) + ' ' + d.unit + '/100g)').join('')] : null);
  })));
}
function MacroRow({
  label,
  value,
  target,
  color,
  unit = 'g'
}) {
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: 12.5,
      marginBottom: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 600,
      color: cbColors.zinc700
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc500
    }
  }, /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.zinc900
    }
  }, value), " / ", target, " ", unit)), /*#__PURE__*/React.createElement(PBar, {
    value: value,
    max: target,
    color: color
  }));
}


/* ── Mapa muscular: figura anatómica de frente y espalda con los músculos iluminados ──
   Trazos adaptados de react-native-body-highlighter 3.2.0. MIT License, Copyright (c) 2022 ELABBASSI Hicham.
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
   documentation files (the "Software"), to deal in the Software without restriction, including without limitation
   the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
   to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above
   copyright notice and this permission notice shall be included in all copies or substantial portions of the
   Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
   LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT
   SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
   OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
   DEALINGS IN THE SOFTWARE.
   h = hombre, m = mujer; f = frente, b = espalda. Solo se guarda la mitad izquierda (el centro es x = 0) y
   se dibuja en espejo. z = trazo por zona; q = líneas de fibra; y = [arriba, abajo, medio ancho] de cada zona. */
const FIGURA = {h:{f:{z:{oblicuos:"M-100 436c-5-4-6-13-5-18q0 0 0-1 2 0 4 1 10 11 22 17c4 2 6 4 5 8q0 2-3 2-12-3-23-9zM-77 452c-4 5-10 12-16 15a1 1 51.1 0 1-1 0c-6-6-12-19-14-25q-1-4 1-9 0-1 0 0c3 3 5 7 9 9q10 5 21 9a1 1 0 0 1 0 1zM-67 488c-7-4-16-12-20-18q-1 0 0-1 9-9 20-18 1-1 2-1a0 0 0 0 1 1 0c0 10 0 21 1 31q0 3-1 6a2 2 0 0 1-3 1zM-107 456l14 17a2 2 22.9 0 1 0 1c1 5-2 12-3 17q-1 1-1 0-12-15-10-35 0 0 0 0zM-92 494a2 2 28.2 0 1-1-2l4-13a1 1 0 0 1 2-1c3 3 22 14 22 17q1 8 1 17a1 1 0 0 1-2 1q-14-8-26-19zM-65 545c-7-6-16-14-24-22-7-6-6-17-5-26a0 0 0 0 1 1 0q13 12 28 21 1 1 1 1c2 7 1 19 0 25q0 1-1 1zM-65 576c-8-4-27-16-28-27q-1-12 0-24a0 0 0 0 1 1 0q1 1 2 2 11 10 22 19c4 3 4 6 4 11q0 9 0 18 0 1-1 1zM-56 658c-7-1-12-5-17-10q-12-13-24-26 0-1 0-1 0-23 2-46 0-7 2-15a1 1 0 0 1 1 0q12 12 26 21 3 2 4 5 2 24 4 48c0 7 2 13 4 20q0 2-1 3 0 1-1 1z",abdomen:"M-53 532a0 0 0 0 1 0 0q-1-11 2-21c1-6 7-10 13-13 9-5 19-11 28-15a1 1 47.4 0 1 1 0c4 1 5 4 5 8q0 13 0 26c0 4 1 8-1 13q0 1 0 1-3 1-5 2-21 2-43-1zM-43 578c-5-1-9-1-10-7q-3-14-1-27 1-1 1-1c8-1 14-2 23-5q11-2 23-1c4 0 4 3 4 6q0 12 0 27-1 4-2 8-1 0-1 0-1 1-3 1-17 0-34-1zM-16 429c7-3 10 7 11 12 0 5 3 30-3 33q-4 1-7 3-18 12-36 21a2 2 68.1 0 1-2 0c-3-11-11-44 2-51 11-7 23-12 35-18zM-14 713c-29-10-38-101-39-127a1 1 0 0 1 0-1c4-3 28-1 35-1 4 1 15 2 15 8 0 41 1 82-2 123a1 1 0 0 1-2 1c-2-1-4-2-7-3z",tricepsLarga:"M-158 514c-5 0-6-7-4-11 11-25 22-51 30-76 1-4 3-8 4-12q3-13 6-26 0-2 2-4a1 1 0 0 1 0 0q1 2 2 5 5 14 6 25c0 11-6 24-9 35q-8 24-20 46c-3 4-12 19-17 18z",cuello:"M-10 315q-3-4-6-8c-6-12-11-26-16-39-3-8-2-19-2-28q0 0 1 0c9 8 11 18 16 28 5 12 15 33 9 47a1 1 35.5 0 1-2 0zM-18 316c-4-2-13-7-15-11-5-9-3-16-3-26a1 1 0 0 1 2 0c5 13 11 24 16 37q0 0 0 0z",trapAlto:"M-79 307a1 1 0 0 1 0-2q19-9 36-24 1-2 3-1 0 1 0 1 2 13-1 25c-1 4-3 5-6 5q-16 1-32-4z",aductores:"M-84 647c12 11 22 21 31 35 16 23 28 49 34 77 2 6-6 21-12 20q-1 0-1 0-1-2-1-3c-15-42-28-80-47-117-2-4-3-7-4-11a0 0 0 0 1 0-1zM-30 789c2-2 15-20 17-20a2 2 0.8 0 1 1 2q-1 34-7 69c0 2-1 4-2 6q0 0-1 0-3-26-8-51c0-2-1-4 0-6z",cuadRecto:"M-72 936q-1-1-1-2-4-6-7-13-8-21-13-43c-10-35-20-71-25-107-6-34 4-74 20-104q1 0 1 0c14 56 39 108 41 166 1 26 1 53-3 79-1 4-5 28-13 24z",cuadLateral:"M-89 943q-2-2-3-5c-4-11-8-21-13-32-8-15-11-34-13-51-3-15-3-32-4-47-1-2-1-13 0-14q1-1 2 0c2 4 3 7 4 10q8 52 26 102c3 8 10 31 2 37a1 1 47.5 0 1-1 0z",cuadMedial:"M-41 946c-4 6-11-3-13-6-3-5-3-15-2-21 4-28 6-52 4-80q0-1 0-1 16 33 14 69c0 10-3 23-3 34q0 4 0 5z",gastro:"M-112 1033c0-4 2-23 5-25a1 1 72.1 0 1 1 1c0 8-1 16-1 24q-1 19-1 38 0 3 1 6c2 19 5 38 9 56 4 19 9 38 13 57q2 12 2 18c0 5-3 20-8 24a1 1 0 0 1-1 0q-1-2-1-4c1-7 1-14-1-22q-8-34-13-59c-2-8-3-17-4-26q-4-44-1-88zM-49 1025a0 0 0 0 1 0 0c4 26 9 53 9 78q0 12-6 26c-7 19-9 39-16 57q0 1 0 0c-2-34-6-66-8-103q-1-13 4-23 7-15 15-29c1-2 2-4 2-6z",deltAnt:"M-90 312l2 2 2 3 0 2-2 2-2 2-3 1-3 1-3 1-3 2-2 1-3 2-2 1-2 3-2 2-2 3-1 3 0 3 0 3 0 3 0 3 0 3 0 3 0 3-1 3 0 3-2 3-1 2-2 3-2 2-2 3-2 2-1 2-2 3-2 2-2 2-3 2-3 1-3-1-2-2 16-87 3-1 2-1 3-1 3 0 3-1 4 0 3 1 3 0 3 1 2 1 3 1 3 2 3 1z",deltLat:"M-153 390l-1-1-2-2-2-2-2-3-2-2-2-3-1-2-1-3-1-3-1-3-1-3 0-3 0-3 0-3 0-3 1-3 0-3 1-3 2-3 1-2 2-3 1-2 2-3 2-2 2-2 2-2 3-2 2-2 2-2 3-2 2-2 3-2 0 0z",pechoBajo:"M-91 423l-3-3-3-3-2-4-2-3-1-4-2-4-1-3-1-4-1-4-1-4 0-4-1-4 0-2 102-27 0 1 1 4 0 4 0 4 1 4 0 5-1 4 0 4 0 4 0 4-1 4 0 4 0 4-1 4-1 4-1 4-1 3-3 4-2 3-3 3-3 2-4 2-4 2-3 1-4 1-4 1-4 1-4 0-4 0-4 0-4-1-4 0-4-1-4-1-4-1-4-2-4-2-3-2z",pechoAlto:"M-109 370l0-3 1-4 0-4 1-4 1-4 1-4 2-4 2-3 2-4 3-2 3-3 4-2 3-3 4-2 3-1 4-2 4-1 4-1 4-1 4 0 4-1 4 0 4 0 4 0 4 0 4 1 4 0 4 1 4 1 3 2 3 3 2 4 2 3 2 4 1 4 1 3z",bicepsCorta:"M-148 408l1 0 1 2 1 2 1 2 1 2 1 2 0 2 0 3 1 2 0 2 0 2 0 3 0 2-1 2 0 2 0 3-1 2 0 2-1 2 0 3-1 2-1 2 0 2-1 2-1 3-1 2-1 2-1 2-1 2-1 2-1 2-1 2-1 2-1 2-1 2-1 2-2 2-1 1-2 2-2 1-2 1z",bicepsLarga:"M-176 493l-1 0-2 0-2-1-1-2 0-3 0-2 0-2 0-3 0-2 0-2 0-3 0-2 0-2 0-2 0-3 0-2 1-2 0-3 0-2 1-2 0-2 0-3 1-2 1-2 0-2 1-2 1-3 1-2 1-2 1-2 1-2 1-2 1-2 1-2 1-2 1-2 2-2 1-2 1-1 2-2 1-2 2-1 2-2 1 0z"},q:"M-101 424l21 18M-105 442l17 15M-87 488l19 16M-91 510l24 21M-90 542l22 19M-90 565l24 20M-91 580l27 23M-92 595l30 28M-93 612l33 31M-38 528l-1 -25M-25 529l0 -33M-13 528l1 -39M-53 567l-1 -17M-40 573l-1 -27M-27 574l0 -31M-15 574l1 -32M-44 489l-1 -41M-32 482l0 -40M-19 475l1 -40M-6 467l1 -18M-51 608l-1 -18M-36 680l-2 -92M-23 701l0 -112M-12 709l3 -118M-153 508l36 -106M-9 310l-23 -65M-25 309l-9 -22M-24 767l-48 -106M-24 742l-9 -24M-22 839l4 -60M-79 921l-35 -205M-68 930l-35 -247M-61 913l-21 -191M-56 855l-4 -55M-90 938l-32 -132M-46 942l-2 -90M-90 1225l-17 -144M-109 1066l-3 -26M-69 1097l0 -25M-60 1176l8 -139M-45 1122l4 -30M-137 390l-4 -14M-131 385l-4 -43M-124 376l5 -67M-154 382l-12 -30M-150 366l-7 -34M-58 366l47 8M-77 371l65 21M-89 375l74 35M-98 378l71 47M-105 381l58 50M-105 391l35 39M-98 341l58 -21M-101 349l83 -16M-102 356l46 -2M-161 482l16 -63M-180 486l18 -69",base:"M-32 898q-1 1-1 0c-2-25-8-50-14-74q-19-82-42-164-1-2 0 0c20 42 39 86 52 132 9 34 15 72 5 106zM-66 1008c-8 8-17 4-20-5q-6-16-10-30c-2-9-2-20 10-20q13-1 26 2 2 0 4 1a1 1 4.2 0 1 0 0c3 11 3 24 0 34q-2 10-10 18zM-76 1060c-7-6 14-47 17-54q8-16 11-32c1-4 2-7 4-9a1 1 54.7 0 1 3 0c4 9 1 14-2 25q-10 33-27 64-2 3-4 5a1 1 41 0 1-2 1zM-100 974a1 1 0 0 1 1-1q1 3 1 6c8 49 18 99 25 149q5 33 5 68 0 3-2 6-1 0-1-1-2-2-3-5c-12-29-21-58-24-89q-5-40-6-69c0-6 0-13 0-19q2-21 3-42c0-1 0-2 1-3zM-237 683c-4-2 2-27 2-32 5-23 10-46 14-69q2-7 3-15c0-12 0-22 6-31 7-13 13-30 26-37a2 2 62.7 0 1 3 1c2 4 2 8 2 14 0 20-2 41-9 60-11 27-22 55-33 82-4 11-7 21-12 27q-1 0-2 0zM-163 527a1 1 0 0 1 1 1c4 17-3 39-11 54-4 9-13 21-18 32q-13 28-25 56-2 7-6 11a1 1 0 0 1-3 0q0-4 1-8 10-29 22-58c6-16 14-31 20-47 4-10 6-23 8-31 1-6 4-11 12-10zM-157 540a1 1 26.9 0 1 1 0l6 6q0 1 0 1 0 4-1 6-7 16-14 31c-5 13-16 29-23 45-9 19-16 40-27 57a0 0 0 0 1-1 0l0 0q0 0 0-1 10-29 23-58 3-7 5-11c5-9 11-17 15-23q13-25 16-53zM-263 746c-9-7-16-13-13-25 2-12 15-20 25-26 8-4 18-2 26 1 7 2 11 6 11 14q0 18-4 36c-6 21-35 7-45 0zM-310 746a1 1 0 0 1-1-1c0-2 0-6 2-7 5-3 12-6 14-11q7-11 17-20 1-1 1 0c-2 4-3 8-4 12-3 12-15 30-29 27zM-277 745c2 1 8 3 9 5 1 5-5 8-7 12-8 11-15 23-24 33a1 1 0 0 1-3-1c1-4 1-7 3-10q10-18 19-36 1-1 2-3 1 0 1 0zM-256 758a2 2 0 0 1 1 3q-10 23-20 46c-1 3-4 5-8 6a1 1 81.9 0 1-1-1c0-3 0-6 1-9q8-21 15-41c1-1 1-4 2-5a1 1 0 0 1 1-1q5 0 9 2zM-230 800q-1-2-1-4-2-17-1-34 0-1 0-1l7-2q1 0 1 1-1 11-1 22c0 8 0 12-4 18a0 0 0 0 1-1 0zM-256 815a1 1 0 0 1-1-2c-1-3-1-5 0-8q3-18 5-36 1-4 2-8a1 1 0 0 1 1 0l7 1a1 1 0 0 1 1 1q-5 24-9 47-1 4-6 5zM-72 1208c5-1 12 6 13 10q3 8 2 17 0 1-1 0c-4-9-8-17-15-23a2 2 0 0 1 1-4zM-88 1271c-5-4-8-7-5-13q5-12 5-22 1-8 7-13c9-7 20 15 23 23 2 7 5 16 4 24 0 7-2 17-6 23q-1 0-1 0c-5-11-18-14-27-22zM-100 1335c-3-1-18-5-19-10a1 1 0 0 1 1-1c9-13 21-25 28-40q1 0 1 0 10 2 18 8a1 1 43 0 1 0 1c-1 2-2 3-1 5 3 8-1 16-5 25-2 4-2 9-3 14a2 2 0 0 1-2 1q-8-3-18-4zM-72 1340c-2-3-2-6-1-9q3-9 4-19 1-6 1-8 2-5 4-9a1 1 53.7 0 1 1 1q2 9 6 17c3 5-1 11-3 16a2 2 54.2 0 0 0 1q1 4-2 8 0 0 0 0l-9 2a1 1 0 0 1-1 0z",uno:"M-1 291q-1-2-2-4-6-15-12-30c-3-5-1-9-8-11q-1 0 0 0c6-1 15 1 21 2q2 0 5 0 10-2 20-2a0 0 0 0 1 0 0c-6 2-5 6-7 11q-6 13-11 26-1 4-3 7a2 2 0 0 1-3 1zM55 168c4-2 6 0 7 4 1 12-5 27-12 36-2 4-4 1-5-1a0 0 0 0 0 0 0c0 8 1 17-4 24 0 1-4 5-10 10-24 18-42 16-62-1-5-4-6-5-9-8-5-5-5-17-4-24 0-1-1-1-1-1a1 1 0 0 0 0 0c-1 2-3 4-4 2-7-9-17-29-12-39 2-4 4-4 6-1a183 183 0 0 1 4 23 1 1 0 0 0 2 1c3-2 2-19 2-24 0-5 2-9 4-13 5-7 5-12 6-20 0-6 4-8 10-8 6 0 12 0 19-1 4-1 7-2 11-1 7 1 14 2 20 2 5 0 8 0 9 0 6 3 6 10 6 16 1 4 2 8 5 12 7 9 2 25 6 36a1 1 0 0 0 2 0c1-8 2-16 4-24z",pelo:"M55 168q-3 11-4 24a1 1 0 0 1-2 0c-4-11 1-27-6-36q-4-6-5-12c0-6 0-13-6-16q-2 0-9 0-10 0-20-2c-4-1-7 0-11 1-7 1-13 1-19 1-6 0-10 2-10 8-1 8-1 13-6 20-2 4-4 8-4 13 0 5 1 22-2 24a1 1 0 0 1-2-1q-1-12-4-23-1-7-1-10c-3-16 0-40 13-51 10-8 29-12 40-11 5 0 9-1 13 0 14 2 32 6 40 19 9 15 9 35 5 52z",y:{oblicuos:[417,658,108],abdomen:[428,717,58],tricepsLarga:[385,514,163],cuello:[240,316,36],trapAlto:[280,311,80],aductores:[647,846,84],cuadRecto:[667,936,120],cuadLateral:[794,943,123],cuadMedial:[838,948,57],gastro:[1008,1232,113],deltAnt:[303,397,146],deltLat:[311,390,169],pechoBajo:[350,435,109],pechoAlto:[317,370,109],bicepsCorta:[408,490,168],bicepsLarga:[407,493,182]}},b:{z:{trapAlto:"M-61 291a1 1 25.9 0 1-1-1q2-2 4-4c9-4 20-8 24-17q8-20 8-41 0-4 1-6c2-4 9-3 14-3 4 1 4 4 4 8q0 24-1 48c0 4 2 16-5 16-14 1-32 2-48 0zM-13 309l3 4 2 4 1 5 1 4 0 4-63-1-1-2-1-5-2-4-2-4-2-5-3-4 0-3 4-1 5-2 4-1 5 0 5-1 4 0 5 1 5 0 4 1 5 0 5 1 4 1 4 3 4 2z",deltPost:"M-103 320c0 0 0 0 0 0a1 1 0 0 1 0 1c-7 5-15 10-20 16-6 7-9 17-9 27-1 6-2 9-6 13-10 10-19 17-31 21q-1 0-1-1 0-18 0-36 0-10 1-15c4-16 23-33 40-35 10-1 17 2 26 9z",espaldaAlta:"M-97 381c-8-5-14-13-19-22q-5-11-6-15c-2-4 35-19 39-20q3-2 5-1c4 1 6 10 7 13q6 24 15 56 1 3-1 5c-5 5-35-12-40-16zM-66 405c-24 13-55 7-61-23-1-6-2-16 1-21 4-5 7 5 8 7 8 15 32 29 48 31q2 0 6 2 0 0 0 0-1 3-2 4z",dorsal:"M-67 583q-9-9-17-22-2-3-2-7c-4-19-6-38-11-57-3-13-5-25-7-41 0-7-5-13-8-19q-5-10-6-23-1-2 2-1c7 6 16 6 27 8 8 1 23-3 29-11 3-4 4-6 8-9a1 1 63.6 0 1 1 1q10 21 20 43c3 6 12 16 11 22-4 16-10 32-16 47-10 24-19 47-27 71q-1 0-1 0-1 0-3-2z",tricepsLarga:"M-153 442c-2 3-6 10-10 9q-1 0-1 0-1-2-2-4c-2-11-3-23 2-34 5-12 18-24 29-31a0 0 68.7 0 1 1 0l6 39q0 0 0 1c0 0-1 1-2 2q-9 6-18 13-3 2-5 5zM-126 427a0 0 0 0 1 1 0q4 17-3 32-3 8-5 20c-2 7-9 12-12 19-3 5-3 12-4 16-2 8-8 14-14 20a1 1 0 0 1-1 0q-1-1-1-3c-2-17 3-33 6-50 2-11-2-24 9-34q10-9 20-18c1-1 3-1 4-2z",tricepsLateral:"M-180 520a2 2 84.6 0 1-2-1q-3-7-3-15c-1-22 4-43 9-64q1-1 1 0 5 9 9 19c3 7 4 13 2 20q-6 20-14 39-1 2-2 2z",oblicuos:"M-97 627c-3-13-8-50 7-58 2-1 5-1 7 1 6 7 16 19 18 28a1 1 52.6 0 1 0 1c-2 5-10 9-15 12q-6 3-12 10c-1 2-2 5-4 6a1 1 61.8 0 1-1 0z",lumbar:"M-61 608a2 2 15.7 0 1-1-2c0-11 5-24 9-35q16-42 36-83a1 1 27.5 0 1 2-1c1 1 3 13 3 15q7 60 3 117-1 9-3 20 0 0-1 0l-48-31z",gluteoMedio:"M-39 626q1 1 4 5 0 0 0 0c-14 4-26 8-38 16q-16 11-31 21a1 1 74.9 0 1-1 0c2-13 11-35 21-45 9-9 35-1 45 3z",gluteoMayor:"M-76 763c-17-17-29-38-32-61-2-23 16-35 33-46 8-5 46-27 54-18 6 8 13 16 15 26q3 13 3 27-1 23-6 45c-3 10-3 17-3 26 1 15-18 18-29 15-6-2-14-5-21-7q-8-1-14-7z",aductores:"M-14 785c3 2 2 11 2 13q-4 34-15 65a0 0 0 0 1-1 0c1-7 2-15 2-21q0-30-18-55-1 0 0 0c7-2 23-5 30-2z",cuadLateral:"M-121 742a1 1 31.7 0 1 1-1q2 2 3 4c5 12 9 23 11 35 3 19 5 38 3 58q-2 19-3 38c0 7-1 16 0 23q1 9 2 18a1 1 0 0 1-1 0q-1-2-2-5-5-17-7-34-5-42-7-83-1-25 0-50 0-2 0-3z",isquioMedial:"M-54 792q0-1 1-1c5 9 10 17 12 26 3 12 6 24 4 36q0 4-3 14c-11 36-13 75-19 111q-1 6-2 11 0 1-1 0c-5-8-5-25-5-35-1-43 2-88 6-131 2-14 2-21 7-31zM-31 856a0 0 0 0 1 0 0q1 10 2 20 0 3-3 14c-3 15-8 31-9 47 0 22-3 46-9 66q-2 5-1 0 3-25 3-52c0-3 0-10 1-15 2-20 7-39 11-57 2-8 3-16 5-23z",isquioLateral:"M-85 762q14 14 20 34c1 3-1 9-1 12q-1 28-2 56c-1 15-2 30-5 45q-9 36-23 69-4 8-10 17-1 1-1 0c0-2 1-4 1-6q3-23 6-45c3-18 4-36 5-53 0-36-1-73 1-109 0-6 1-16 5-20q0-1 1-1 2 0 3 1z",gastro:"M-101 1149c-3-2-4-6-6-11-7-27-7-53-6-83q1-25 9-47c5-13 15-25 24-36q1-1 1 0c-2 23-3 46-4 69 0 30-1 61 0 91 0 7-3 17-10 19q-4 1-8-2zM-70 1150c-5-2-5-16-5-20 3-37 4-74 1-111-1-15 0-31 1-47q0-1 0 0c3 6 5 13 8 19 5 11 11 23 14 34q3 8 4 17 6 28 6 56c0 18-8 40-23 51q-3 3-6 1z",soleo:"M-100 1164c7-6 16-1 17 8q4 45 5 90c0 8-1 16-2 24q0 2-1 3-1 1-2 0c-5-27-8-53-11-80q-2-13-4-19-2-8-5-18c-1-3 1-7 3-8zM-70 1164c7-1 14 3 14 10q0 29-5 58c-4 19-7 38-9 57a0 0 0 0 1-1 0q-3-43-3-86 0-15 1-29c0-3 0-9 3-10z",trapBajo:"M-5 389l0 3 0 5 0 4-1 5 0 5 0 5 0 4-1 5 0 5 0 4-1 5 0 5 0 4-1 5 0 5 0 4-1 5 0 5-2-2-2-4-1-5-2-4-2-4-2-5-2-4-2-4-3-4-2-4-2-4-3-4-2-4-2-4-2-5-2-4-2-4-2-5-1-4-2-4 0-2z",trapMedio:"M-5 337l0 3 0 5 0 5 0 4 1 5 0 5 0 5-1 4 0 5 0 4-48-1 0 0-1-5-2-4-1-5-2-4-1-5-1-4-2-5-1-4-1-5-1-4z"},q:"M-30 287l11 -63M-19 287l10 -37M-67 324l-4 -20M-56 324l1 -22M-46 325l6 -21M-34 325l10 -17M-167 393l16 -68M-160 390l30 -74M-149 385l16 -27M-115 340l38 -7M-115 349l42 -2M-111 358l42 4M-105 369l41 9M-82 389l19 7M-120 389l27 3M-113 402l27 7M-56 413l13 11M-63 419l36 34M-71 423l45 51M-79 425l47 66M-88 425l49 85M-97 424l50 107M-104 423l47 134M-112 420l39 153M-166 428l8 -22M-162 446l26 -56M-141 429l9 -14M-163 528l32 -94M-179 515l6 -65M-91 577l22 18M-96 589l18 15M-52 609l0 -35M-41 616l2 -76M-31 622l11 -123M-22 628l12 -87M-13 633l4 -20M-90 654l4 -25M-77 646l8 -22M-105 699l26 -38M-102 711l55 -67M-99 720l76 -76M-95 728l83 -68M-91 736l83 -57M-86 743l78 -44M-82 750l72 -32M-76 757l63 -21M-69 764l52 -12M-52 771l35 -5M-23 847l-3 -58M-107 908l-9 -157M-63 982l14 -178M-39 862l2 -18M-50 997l18 -134M-94 970l16 -194M-80 931l13 -105M-109 1126l2 -103M-100 1145l9 -155M-91 1145l7 -63M-67 1145l-5 -52M-58 1139l-7 -144M-49 1125l0 -89M-81 1282l-12 -116M-70 1283l6 -114M-25 393l16 24M-35 393l25 52M-44 393l9 28M-59 346l49 -3M-56 356l47 4M-53 366l43 10",base:"M-206 534a0 0 0 0 1 1 0c0 0 6 16 7 17q6 25 5 51c0 9-3 17-6 25-8 21-18 42-30 60a1 1 35.8 0 1-2 1c0-1 1-2 1-2q6-21 9-42 9-54 15-110zM-191 519a0 0 24.6 0 1 1 0q6 8 13 15c8 8 1 29-6 37a1 1 0 0 1-2 0c-6-8-5-19-5-28 1-9 0-16-1-24zM-215 547c2 1 2 6 2 8q-3 39-9 77c-4 18-9 41-23 54a0 0 0 0 1 0 0c14-41 19-84 27-126q1-5 1-11 0-2 2-2zM-220 683q15-29 25-59c9-25 14-42 21-60q3-9 12-10c2 0 4-1 5 0q1 1 1 3-6 15-12 29c-6 14-15 29-21 41-6 13-28 59-31 56a0 0 0 0 1 0 0q0 0 0 0 0 0 0 0zM-86 1321c-4 0-8-2-9-7-1-14 0-29-2-42q0-4 1-7a1 1 0 0 1 1 0c2 3 4 5 5 9 1 7 2 23 10 24q13 3 16-10c1-5 1-13 5-17q0-1 0 0c0 14 1 31-3 44-1 3-3 4-6 5q-9 0-18 1zM-121 1327q-1 0 0-1l2-2q0 0 1 0 25-1 51 1 1 0 4 1 1 1 1 1 2 4 3 7c2 9-7 7-12 7q-16-2-31-5c-8-1-13-4-19-9zM-295 727c4-7 10-15 17-20a0 0 0 0 1 0 0c-4 11-5 22-14 31-5 6-10 10-19 8q0 0 0 0c0-3 0-8 3-9 5-2 11-5 13-10zM-277 745c18 4 3 14 0 19q-11 16-22 31-2 2-3-1a2 2 34.6 0 1 0-1q0-5 3-10c7-12 13-24 19-36q1-2 3-2zM-265 745c-7-6-14-13-12-24 3-12 15-20 26-26 9-5 37-1 37 14q0 16-4 32c-2 10-4 16-16 16-11 0-22-6-31-12zM-256 758a2 2 26.6 0 1 1 3q-11 22-20 45-2 6-8 7a1 1 84.3 0 1-2-2q0-4 2-8 7-18 14-37c0-2 1-6 3-9q0 0 0 0 6-1 10 1zM-242 762a1 1 10.9 0 1 0 1q-4 23-9 46c-1 4-2 6-6 6q0-1 0-1-1-5-1-7 3-19 6-37 0-3 1-9 1 0 1 0l8 1zM-229 800a1 1 0 0 1-2 0q-1-2-1-5-1-16-1-33a1 1 0 0 1 1-1l7-2q0 0 0 1 0 14-1 29c0 4-1 7-3 11z",uno:"M-56 166c1 6 2 10 7 12 13 5 16 15 23 27 1 3 4 4 8 4a910 910 0 0 1 36 0c7 0 10-8 12-13 4-9 10-15 20-19 1 0 1 0 1 0 2-3 3-5 3-9l3-1a1 1 0 0 1 1 0c12 5-4 35-9 42 0 1-2 1-3 0l-1-2c0 0 0-1 0 0-1 0-1 0-1 1 1 7 1 17-3 23 0 0 1 0-3 5-4 3-75 4-76-2a1 1 0 0 0-1 0c-4-3-6-8-6-13 0-1 1-14 0-14 0-1-1 0-1 0 0 1-1 2-2 3a1 1 0 0 1-1 0c-8-10-13-23-13-34-1-6 2-9 6-10z m30 62c0 14 19 15 19-1 0-4 0-7-4-8-5 0-12-1-14 3-1 1-1 3-1 6z m32-3c0 19 18 15 19 6 0-4 1-10-3-11-4-1-16-3-16 5z",pelo:"M54 168q0 5-3 9 0 0-1 0c-10 4-16 10-20 19-2 5-5 13-12 13q-18-1-36 0-6 0-8-4c-7-12-10-22-23-27-5-2-6-6-7-12q-6-26 5-48c8-17 34-22 51-21 5 0 10-1 15 0 18 4 33 9 39 29q6 21 0 42z",y:{trapAlto:[219,330,80],deltPost:[311,398,170],espaldaAlta:[323,411,128],dorsal:[401,585,118],tricepsLarga:[382,534,168],tricepsLateral:[440,520,185],oblicuos:[568,627,100],lumbar:[486,639,62],gluteoMedio:[619,668,105],gluteoMayor:[636,778,108],aductores:[784,863,44],cuadLateral:[741,917,121],isquioMedial:[791,1006,67],isquioLateral:[761,996,107],gastro:[972,1151,113],soleo:[1161,1290,103],trapBajo:[388,472,50],trapMedio:[336,382,66]}}},m:{f:{z:{cuello:"M-31 291c3 5 6 10 7 15 1 3-1 5-4 5q-6 0-12-2a2 2 14.4 0 1-1-2c1-6 5-12 9-16a1 1 48.7 0 1 1 0zM-20 294c-3-6-6-12-9-19q-2-3-2-7 0-8 1-17a0 0 0 0 1 1-1q0 0 0 1 5 5 8 11c7 12 12 25 19 38a5 5 30.8 0 1 0 2l0 19a1 1 0 0 1 0 1c-2 0-4-1-5-3q-5-12-13-25z",trapAlto:"M-80 294c13-8 25-16 40-21 2-1 6 0 5 3q0 4-1 6c-7 7-13 12-20 19-1 1-2 1-3 1q-8-1-19-3-3-1-2-4 0 0 0-1z",deltLat:"M-105 289c-22 16-36 42-45 67a1 1 0 0 1-1 0c-1 0-3-1-3-3q0-18 5-33c4-15 12-24 25-32 5-3 15-5 19 1a1 1 0 0 1 0 0z",deltAnt:"M-88 327c-6 27-27 45-55 43a1 1 0 0 1-1 0c5-33 28-59 55-77q2-1 5 0a2 2 0 0 1 1 1q-2 18-5 33z",tricepsLarga:"M-117 453c-7 15-19 30-33 39q-2 2-4 1l-1 0q-2-2 0-3c17-15 29-32 37-53q1-2 2-3a1 1 0 0 1 2 0q2 2 1 5-1 7-4 14z",oblicuos:"M-87 447c0-3 0-6-2-9q-4-11-8-22-1-3 1 0c6 6 11 13 16 20a2 2 28.7 0 1 0 2q0 11-1 22-1 3-2 0-2-5-4-13zM-78 457c3 1 7 3 10 6q3 1 2 4l0 8q0 2-1 1-6-4-10-10c-2-3-3-6-3-9a1 1 0 0 1 2 0zM-74 490c-6-4-8-15-8-21a0 0 0 0 1 1-1c5 5 9 10 15 14a2 2 17.7 0 1 0 2l0 12a1 1 0 0 1-1 0q-4-3-7-6zM-69 456c-3-1-7-6-9-9q-1-2-1-4a1 1 1.8 0 1 2-1q2 0 4 1 4 2 9 3 1 0 1 1 0 6-2 11a0 0 0 0 1 0 1q-2-2-4-3zM-63 617c-5-1-11-4-14-7-4-2-4-14-5-18q0-12 0-22 0-25 0-50c0-5 1-9 1-14q0-4 2-7 0-2 2-1c13 4 13 15 13 26q-1 3 0 6 2 20 2 41-1 5 0 10 2 8 2 17 1 9-2 18a1 1 12.3 0 1-1 1zM-61 441c-7-1-16-7-18-13a2 2 43.4 0 1 0-1c0-2 2-2 3-1q9 4 18 6a0 0 0 0 1 0 1q1 5-3 8 0 0 0 0z",abdomen:"M-59 483c0-11-1-23 8-31 10-11 25-13 40-11q0 0 0 0l-1 25a1 1 88.3 0 1-1 1q-8 1-17 2c-11 2-20 5-28 14q-1 1-1 0zM-57 560c18-2 33 1 44 16q1 0 1 2 1 5 1 10 2 49 2 82 0 3-2 5c-3 2-11 6-14 2-6-7-10-16-14-25q-14-38-18-78-1-6-1-13 0-1 1-1zM-37 477q12-6 26-4 0 1 0 1 1 19-1 39a1 1 0 0 1-1 1c-13-2-28-2-41 1q-2 1-2 0c-9-19 3-31 19-38zM-21 557q-4-3-9-3-13-2-27-2a1 1 0 0 1-1 0q-3-11-1-23 0-2 1-3c7-5 15-9 23-9q12-1 23 4a2 2 0 0 1 1 2q0 19-1 36 0 0-1 0c-2 1-5-1-8-2z",aductores:"M-35 732c5-13 11-25 17-37a1 1 0 0 1 2 0q1 0 1 2c-1 12-2 24-3 37-1 10-2 19-4 29 0 4-2 8-4 12a2 2 29.3 0 1-3 0q-1 0-1-2 0-9 0-18 0-1-1-2c-2-5-5-10-5-15q0-3 1-6zM-28 683c-3 14-10 27-19 39q-1 1-1 0c-3-5-4-10-5-15q0-6-1-8-2-7-5-13c-2-7-4-13-7-20-7-16-16-34-22-51q0 0 0-1a0 0 0 0 1 0 0q11 15 22 29 12 14 18 20 7 7 15 13 2 3 5 6a1 1 32.6 0 1 0 1z",cuadRecto:"M-70 888q-17-40-28-78-10-33-15-67c-6-42-6-82 4-121q1 0 1 0 0 1 0 1 23 77 51 156 0 2 1 5 4 32 5 66c0 34-1 66-4 99 0 4-1 8-3 11a2 2 0 0 1-2 1c-3 0-9 0-9-4q1-33 0-64 0-2-1-5z",cuadLateral:"M-83 956c-19-48-34-97-40-147-4-29-4-59 2-87q0-3 0 0 1 9 2 17 4 22 11 48 6 24 13 49 3 10 6 19 4 12 8 25 1 7 2 12 2 29 1 56c0 3-1 6-4 8a1 1 0 0 1-1 0z",cuadMedial:"M-20 919c0 16-1 35-11 48-2 3-7 2-10 1-1 0-1-1-1-2-4-12-3-25-2-37q1-14 3-26 2-10 2-19 0-13-2-24c-1-14-4-28-2-42a0 0 0 0 1 0 0q1 0 1 0c14 32 22 66 22 101z",gastro:"M-47 1100c3-15 7-31 12-45q1-2 2 0 4 13 7 29 3 18 7 45 3 20 3 36 0 6-2 13-3 21-7 38-7 30-13 58 0 2-1 0-3-12-5-24-6-37-5-75c1-19 0-35 0-57q0-10 2-18zM-49 1289q0 2 0 1-2-3-4-5-5-10-8-20-10-27-16-54-1-4-3-8c-8-17-13-36-14-56q-1-26 5-54 0-2 1 0 1 4 2 8c6 22 12 48 17 71q2 11 4 20 2 21 5 39c2 16 4 32 9 47q2 6 2 11z",pechoBajo:"M-106 403l1-4 1-4 1-4 1-4 1-3 1-4 1-4 1-2 92-25 0 1 0 4 0 4 1 4 0 4 0 4 0 4 1 4 0 3 0 4 0 4 0 4 0 4 0 4 0 4 0 4-1 4-1 4-1 3-2 3-3 3-3 3-4 2-3 1-4 1-4 0-4 0-4-1-4 0-4-1-3-1-4-1-4-2-4-1-3-1-4-2-4-1-3-2-4-2-3-1-4-2-3-2-4-2-3-2-4-2-3-2z",pechoAlto:"M-95 366l0-1 2-4 1-3 2-4 2-3 2-3 3-4 2-3 3-3 2-2 3-3 3-2 4-3 3-2 4-1 3-2 4-1 4-1 4-1 4-1 4 0 3 1 4 0 4 0 4 1 4 1 4 0 4 1 2 3 0 4 0 4 0 4 0 4z",bicepsCorta:"M-125 383l2 0 3 0 2 1 2 2 2 2 0 2 1 3-1 3 1 2-1 3 0 2 0 3 0 3 0 2-1 3 0 3-1 2 0 3-1 2-1 3-1 2-1 3-1 2-1 3-1 2-2 2-1 2-1 3-2 2-2 2-1 2-2 2-1 2-2 2-2 2-2 2-2 2-1 2-2 2-2 2-2 2-2 2-1 0z",bicepsLarga:"M-166 437l1-2 0-3 0-3 1-2 0-3 1-3 1-2 0-3 1-2 1-3 1-2 1-2 1-3 2-2 1-3 1-2 2-2 1-2 2-2 3-1 2-2 2-1 3-1 2-1 3-1 0 1-28 92 0 0-3-1-1-2-1-3 0-2 0-3-1-2 1-3 0-3 0-2 0-3 0-3 0-2 0-3 0-3 0-2z"},q:"M-4 316l-24 -59M-131 365l-3 -18M-125 363l1 -34M-118 361l13 -52M-108 357l21 -42M-146 487l30 -43M-78 535l12 11M-78 552l12 12M-78 570l14 14M-78 588l14 16M-48 470l-1 -15M-36 465l0 -18M-23 463l1 -18M-43 637l-1 -72M-30 665l0 -98M-18 673l2 -96M-45 508l0 -21M-32 508l0 -28M-20 508l1 -30M-46 547l-1 -22M-33 549l0 -27M-21 552l1 -29M-29 770l9 -66M-40 704l-36 -73M-34 692l-9 -22M-62 956l-6 -27M-82 855l-34 -168M-56 941l-54 -308M-53 898l-27 -184M-54 804l-2 -19M-105 893l-14 -61M-82 950l-41 -205M-79 916l-8 -53M-41 963l-3 -29M-32 962l-4 -126M-22 941l1 -40M-47 1222l-2 -97M-37 1266l4 -206M-25 1212l5 -83M-56 1275l-34 -165M-55 364l45 8M-73 370l64 20M-86 374l77 35M-94 378l76 47M-96 384l53 45M-99 392l25 26M-72 335l38 -13M-81 347l69 -12M-85 354l28 0M-144 463l26 -72M-164 467l21 -75",base:"M-240 648c14-28 32-54 53-78 6-7 12-13 22-15a0 0 0 0 1 1 1q-34 51-75 92-2 2-1 0zM-235 647q11-11 23-23 7-7 17-19c13-18 26-38 39-56a1 1 0 0 1 2 0q1 1 0 2c-1 8-5 14-10 22q-11 19-26 35-19 20-39 37-3 2-6 4 0 0-1 0-1 1-1 0 0 0 0 0 1-1 2-2zM-163 493c-4 28-19 56-36 78q-11 14-20 29-5 6-8 13c-6 11-11 23-19 32q-2 2-1 0c4-12 9-24 14-35 4-9 8-18 11-27 8-24 17-48 29-69 8-12 17-24 30-31a1 1 75.3 0 1 1 1q0 4-1 9zM-144 537c-6 2-12 4-17 8-6 3-12 7-19 9a1 1 0 0 1-1-1c0-6 5-13 8-17q10-14 23-27c2-1 4-2 6-2a1 1 0 0 1 0 1q2 14 0 28a1 1 0 0 1 0 1zM-244 699c-2 7-5 15-10 20-4 4-10 0-13-4q-5-5-10-10c-2-2-9-6-8-9 2-7 4-11 8-17q6-9 12-17 3-4 6-7 2-1 4 0 8 2 14 4a0 0 0 0 1 0 0q2 21-3 40zM-298 687q-5 2-9 5-2 1-4 1-2-1-4-2a2 2 0 0 1 0-2q1-2 3-3 5-2 10-5a14 14 9.3 0 0 3-2c3-3 7-6 10-8q7-5 14-10c1-1 3-2 4-1 5 3-4 12-6 13-7 5-14 9-21 14zM-288 715q-6 15-12 28-2 4-5 7a2 2 51.8 0 1-3 0c-2-4 1-14 3-17q7-16 14-31 1-2 3 0l2 2q2 2 1 4-2 3-3 7zM-289 751q-3 8-7 14-1 1-2 1a2 2 0 0 1-2-1q-1-2 0-5 1-7 4-15 5-16 13-32a1 1 15.9 0 1 1 0c3 0 6 1 6 4q-1 4-2 7-4 13-11 27zM-266 726c-5 13-11 25-17 37q-2 3-4 1 0 0-1 0-2-3 0-6c5-12 9-24 15-36q1-2 3-1l2 2q2 1 2 3zM-268 752c2-10 4-20 12-28a1 1 0 0 1 1 1q0 0 0 1-3 14-10 27 0 1-2 2a1 1 0 0 1-1-1q0-1 0-2zM-21 837q2 19 2 37 0 3-1 0-2-8-4-17c-4-16-10-32-15-48q-2-8-6-19-14-37-28-75-4-10-7-20-5-16-10-32c-5-17-8-36-8-53q0-3 1 0 9 34 24 65c7 14 14 28 19 41q16 39 25 68 3 7 4 17c1 12 3 24 4 36zM-63 1013q-5-14-7-30 0 0 0-1 11-7 23-4c5 2 4 6 4 10-1 13-3 26-10 36a1 1 0 0 1-2 0q-5-5-8-11zM-62 1031c3 7 8 15 7 23a0 0 0 0 1-1 1l-18-11q-1-1-1-1-1-2-1-5-4-26-5-52 0-2 1 0c3 16 10 30 18 45zM-33 985q2 23 2 42 0 1-1 3-5 10-10 24c-3 6-3 12-6 17q0 1-1 0 0 0 0-1c-2-13 1-27 5-39 4-16 9-34 10-51q0 0 0-1 1 0 1 0 0 0 0 1 0 2 0 5zM-61 1135c5 30 8 59 10 88 0 9 1 17 2 26q2 12 8 33 0 2 1 7 0 5-3 8a1 1 0 0 1-1 0q-1-4-2-7-5-27-8-45-4-27-8-48-1-6-2-12-7-33-15-66-1-5-2-10-2-7-2-9-3-21 1-43 0-2 1 0 7 20 13 44 5 19 7 34zM-42 1326q-2-6-11-17-1-2-1-4c-1-3 1-6 4-7q0 0 1 0 8 5 14 12 2 2 3 4 0 14-2 28a0 0 0 0 1 0 0q0 0-1 0 0 0 0 0-3-8-7-16zM-36 1349q5 12 7 21 3 17-1 33a0 0 0 0 1-1 0c-10-13-21-25-34-35a2 2 16.1 0 1-1-1q0-9 3-15 1-1 1-3 1-13 3-27a1 1 0 0 1 1 0c11 3 17 16 22 27zM-53 1428c-13 1-28 0-41-5a1 1 0 0 1 0-1c9-13 19-26 28-38q0-1 2 0 11 3 18 14c2 2 1 9 0 12q-2 9-6 17a1 1 10.2 0 1-1 1zM-42 1427c-2-4-2-22 3-25q0 0 1 0c4 3 11 10 10 16q0 3 0 7a3 3 0 0 1-4 3l-9 0q-1 0-1-1z",uno:"M11 262c-1 9-6 18-11 27a0 0 0 0 1-1 0q-6-10-9-19-2-4-2-8 0-3 4-4 6 0 14 0c3 0 5 1 5 4zM13 85c18 2 32 8 37 13 5 4 7 45 13 52 2 2 9-2 9 2 1 10-1 23-5 34-3 7-6 2-7 6-5 12-14 38-40 47-18 6-28 5-43 0-10-8-26-16-35-46-2-7-5-3-8-7-9-12-7-25-6-33 1-3 8 0 9-5 2-7 6-22 7-30 43-11 50-35 69-33z",pelo:"M-47 0h8q18 2 32 8c13 5 24 15 28 28a3 2 89.9 0 0 2 2c62 16 60 93 47 140q-3 10-7 18c-2 6-5 8-10 10l-1 0q0 0 0-1 4-8 6-16a1 1 6.7 0 1 1 0c10-1 12-27 12-34q0-2-2-3 0 0-1 0-2 0-4 0c-6 0-9-14-10-18q-2-13-5-29 0-4-2-7a3 3 86.8 0 0-2-2c-9-3-19-6-29-7q-8-1-14 3c-8 5-16 10-24 14q-15 8-32 12a2 2 89.7 0 0-1 2c-2 7-3 14-4 22-1 4-3 10-8 10q-2 0-3 0-1 0-1 0-1 2-1 4 0 13 4 23c1 4 3 9 8 10a1 1 0 0 1 1 0q5 18 15 34 1 1 1 2 1 16 0 32-1 0-1 1-11 9-25 12-4-1-7-1-3-1-6-1-4-1-9-1-19 0-38 1-7 1-14-1a2 2 2.1 0 1-2-1c-1-9 3-18 6-26 8-20 16-39 21-59q4-15 4-30-1-20-5-56-1-8-1-14 2-28 14-49c5-10 14-16 24-22q16-10 35-10z m62 35c-10-7-24-7-33 2q-1 1 0 0c11-2 21-2 32 0q3 0 1-2zM-18 37c9-9 23-9 33-2q2 2-1 2c-11-2-21-2-32 0q-1 1 0 0z",y:{cuello:[250,322,41],trapAlto:[273,302,80],deltLat:[285,356,154],deltAnt:[293,370,144],tricepsLarga:[433,493,156],oblicuos:[415,617,97],abdomen:[440,679,60],aductores:[614,776,88],cuadRecto:[622,961,117],cuadLateral:[721,956,126],cuadMedial:[818,969,45],gastro:[1054,1290,94],pechoBajo:[349,433,106],pechoAlto:[319,366,95],bicepsCorta:[383,474,153],bicepsLarga:[384,477,167]}},b:{z:{trapAlto:"M-10 222l-2 62q0 0 0 0-23-9-46-10a1 1 0 0 1-1-1q1-2 3-2c7-2 13-4 19-9q5-3 7-9c6-10 7-21 8-32q0-1 0-1 0 0 1 0 5 1 11 2zM-72 309l-1-1-2-4-3-3-2-3-3-3-3-3-4-2-4-2-3-2-4-1-5-1 0-2 4-1 4-1 5 0 4 0 4 0 4 0 4 0 5 0 4 1 4 0 4 1 4 1 4 0 4 1 5 1 4 1 4 2 4 1 4 1 3 2 4 2 4 2 3 2 4 2 3 4 0 4 0 1z",deltPost:"M-128 291c14-8 32 1 43 11a1 1 46.2 0 1 0 1c-25 19-48 42-65 68q-1 2-1 0c0-8-1-16-1-24q0-15 4-29 5-17 20-27z",espaldaAlta:"M-67 338q6 14 8 31 0 0 0 0-12 0-24-2-15-3-31-6a1 1 12.9 0 1-1-1c5-19 17-36 34-45a1 1 59.5 0 1 1 0c5 7 10 15 13 23z",dorsal:"M-6 472c-5 17-15 31-27 43q-14 14-30 26 0 0 0-1-6-63-23-123-5-17-10-34a1 1 0 0 1 0-1q9 1 17 1 11 1 20-4 0 0 1 0 1 2 3 3 23 24 31 32 8 8 16 14 1 1 1 2 6 22 1 42z",oblicuos:"M-74 544c8 11 10 25 11 39a1 1 0 0 1-1 1l-18 11a0 0 76.5 0 1-1-1q1-16 3-32 1-7 3-14 0-2 2-4a1 1 44.1 0 1 1 0z",lumbar:"M-10 597c0 6-1 13-2 19q0 1 0 0-4-4-7-8-9-10-18-20-13-14-24-31a1 1 0 0 1 0-1q8-5 15-11c13-12 24-25 36-37q0-1 0 0c1 29 2 59 0 89z",tricepsLarga:"M-115 422c1 26-7 49-23 69q-1 1-1-1 1-3 0-8 0-10-1-22-2-21-3-42-1-11 1-23c1-16 6-31 19-40a0 0 73.8 0 1 1 0q0 8 1 17c3 17 6 33 6 50z",tricepsLateral:"M-166 479q-1-17-1-32c0-24 6-47 19-67q1-1 1 0-10 49-18 99a1 1 86 0 1-1 0l0 0q0 1 0 0zM-153 481c-2-3-3-9-3-13q-1-26 6-50a0 0 0 0 1 1 0q0 0 0 0c2 16 4 31 3 46 0 6-1 13-4 17a2 2 0 0 1-3 0z",gluteoMedio:"M-112 631q9-18 22-30 1 0 2-1c0 0 1 0 2 0 14 1 25 4 35 15q6 8 12 14a0 0 0 0 1 0 1c-34 5-63 20-83 49q-1 1-1-1 2-26 11-47z",gluteoMayor:"M-51 758q-11 4-21 8c-12 5-21 13-25 26a0 0 0 0 1-1 0c-14-18-26-38-29-61-5-35 16-62 45-78q33-18 72-20 1 0 1 1 0 6 0 12 1 27 1 74 0 1-1 2-13 26-42 36z",aductores:"M-38 760c6-5 12-9 19-12a1 1 0 0 1 1 0q6 24 7 49 0 16-1 32 0 6-1 13-4 18-7 34-6 28-8 54 0 0 0 0h0q0 0 0 0 0-11-1-22-4-32-11-68c-3-15-6-30-8-45q-1-11-1-23c1-4 8-10 11-12zM-40 881q0-2 1-4 0-1 0 0 7 34 9 71 2 15 1 30c0 17-2 32-8 46q-1 1-1 0-1-6-2-13c-4-42-3-85 0-130z",cuadLateral:"M-127 760c10 13 17 26 22 40q1 3 1 5 0 12-2 20-3 11-7 23-1 2-1 0-6-26-10-53-3-18-3-34 0-2 0-1z",isquioMedial:"M-45 859c1 28 1 58-1 88q0 6-1 12-3 19 0 39 1 2 0 1c-20-26-31-58-33-90-3-45 7-89 21-132q0-2 1 0 4 12 6 24 6 29 7 58z",isquioLateral:"M-72 797c-12 28-16 61-15 91q1 8 2 19 4 26 7 45c2 16 2 32-2 48q-1 2-1 0-1-19-6-37c-4-21-11-44-16-64-4-15-7-30-6-46q0-31 20-55c2-3 6-6 9-9q5-3 11-2a1 1 19.9 0 1 1 2q-3 4-4 8z",gastro:"M-85 1086c6-37 11-65 14-98a1 1 12.9 0 1 0-1c5 2 10 6 12 10q0 1 0 4c-2 33-2 66-2 98q0 11 1 20 2 25 2 52c1 12 0 25-3 37q0 2-1 3a1 1 41.5 0 1-3 0c-11-15-22-30-27-49-2-8-1-16 0-24q3-29 7-52zM-50 1005c6 15 11 31 15 46q10 37 16 75c2 17 4 34 2 52 0 7-2 16-7 22a1 1 31.3 0 1-1 0q-15-7-22-22 0-1 0-2-8-74-9-147 0-13 1-26 0-2 1-4a0 0 0 0 1 0 0q3 4 4 6z",soleo:"M-77 1206q0-1 0-1 1 1 1 1c8 9 13 22 16 34q5 19 8 39 5 35 6 72 0 5 0 9 0 3-3 3 0 0-1-1-3 0-3-4c-1-33-5-66-14-98q-4-16-9-30c-3-9-4-16-1-24zM-38 1296c0-4 1-8 1-11 0-21-1-43 2-64 1-6 2-14 7-19a0 0 0 0 1 0 0q2 16 1 33-1 19-3 38-1 10-2 20 0 22-2 44-1 10-3 19a1 1 23.5 0 1-1 0q-3-3-4-7 0-7 1-17 2-18 3-36z",trapBajo:"M-8 407l-3-2-4-2-4-2-3-3-3-2-3-3-3-3-3-3-3-3-2-4-3-3-2-4-2-4-2-3-2-4-1-4-2-4-1-3 49 1 0 2 0 4 0 4 0 5 0 4 0 4 0 4 0 4 0 5 0 4 0 4 0 4 0 4z",trapMedio:"M-57 345l-1-3-1-3-2-4-1-4-2-4-1-4-2-4-2-4 63 1 0 0 1 4 0 5 0 4 0 4 0 4 0 4 0 4z"},q:"M-29 273l9 -48M-18 276l6 -19M-70 304l3 -18M-60 304l7 -16M-47 305l9 -13M-149 366l14 -65M-138 352l23 -59M-112 324l15 -25M-98 334l24 0M-104 345l36 4M-108 354l44 12M-61 385l54 60M-68 387l59 80M-75 387l58 99M-81 387l53 116M-88 387l45 131M-93 387l4 19M-70 484l11 48M-36 584l-3 -40M-25 596l0 -68M-15 607l5 -73M-133 479l6 -116M-121 457l5 -41M-166 465l13 -73M-151 477l1 -54M-115 665l1 -24M-104 654l6 -40M-91 644l10 -38M-75 636l10 -26M-124 705l23 -37M-125 722l54 -72M-123 733l83 -93M-120 741l107 -101M-118 749l106 -83M-115 755l103 -67M-112 762l100 -54M-108 768l92 -40M-105 774l63 -21M-41 832l-3 -61M-27 914l-1 -156M-15 848l2 -65M-35 1015l-3 -128M-111 835l-10 -63M-68 958l-7 -113M-57 979l-5 -188M-47 958l1 -109M-101 905l-4 -71M-87 960l-4 -154M-83 1180l-1 -93M-73 1195l4 -201M-64 1206l4 -75M-38 1187l-15 -88M-28 1194l-23 -187M-19 1185l-9 -102M-47 1351l-24 -134M-38 1350l8 -141M-21 356l13 17M-34 356l25 45M-44 356l10 28M-62 319l30 -3M-59 328l49 3M-55 339l28 5",base:"M-212 576q12-35 28-66 0 0 0 1c1 12-1 25-4 38-2 14-8 27-13 41q-2 5-7 12-6 11-14 20-1 1-1-1 0-7 2-14 3-16 9-31zM-201 538c-11 29-20 57-27 87q-3 9-4 19 0 0-1 1-3 0-6-1c-6-2-6-8-4-13q16-42 34-85 5-13 12-26 3-5 6-10 1-2 0 0-5 14-10 28zM-168 499c2-4 6-11 11-12 3 0 9-1 11 1q3 3 2 6-4 7-9 13-8 9-18 19a0 0 55.2 0 1 0 0q-2-3-1-6 0-11 4-21zM-144 525q-18 36-41 68c-8 10-16 21-26 29a0 0 0 0 1-1 0q0 0 0-1 12-29 23-54 6-14 13-27 4-6 8-12c1-2 2-2 4-2q4 0 8 0c4 0 10-4 13-7 1 0 1 0 1 0a0 0 0 0 1 1 1q-2 3-3 5zM-295 759c-5 1-7-1-6-6 6-16 12-31 19-45q1-2 3-1l1 0a4 4 16.7 0 1 2 4c-4 17-11 32-18 47a2 2 5.4 0 1-1 1zM-295 671q10-7 20-15c2-1 4-1 6 0q1 1 0 3-15 17-36 26-3 1-7 0-1 0-1 0-3-2 0-4c6-3 12-6 18-10zM-285 703c-4 14-10 26-17 38q-2 2-4 4a1 1 0 0 1-2-1c-1-16 9-33 17-46q1-1 2-1c3 1 5 3 4 6zM-267 723c-4 11-9 22-15 33q-2 2-4 3 0 0-1 0c-2-2-1-7 0-9q5-13 10-26 2-4 4-8 1-1 2-1c5 0 5 4 4 8zM-255 728q-4 9-10 19-1 1-3 2a1 1 0 0 1-1-1q2-12 9-24 2-3 4-5a1 1 0 0 1 2 0c1 3 0 6-1 9zM-241 655c2 20-1 43-14 59-1 2-4 2-6 1q-7-3-10-10c-1-2-2-3-4-4q-6-4-10-8a2 2 28.4 0 1-1-2q2-9 8-17 7-10 18-23 1-1 1-1 9 0 17 3a2 2 7.5 0 1 1 2zM-64 1372q2-5 5-10 0-1 0 0 0 3 0 6 0 9-1 17c0 7 0 15 1 22q1 3 3 7 3 4 7 3 2-1 3-3c5-19 8-33 10-48q0-2 1 0c5 17 7 34 9 51a3 3 0 0 1 0 3c-5 7-15 8-23 8-9 0-17-1-25-4-3-1-5-5-4-8 4-15 8-30 14-44z",uno:"",pelo:"M-47 0h8c22 2 53 11 60 36q0 2 2 2c64 17 60 100 44 148q-2 8-6 15-1 1-1 1-1 1-2 2-4 1-7 3-14 6-29 11 0 0 0 1-1-1-2-1-4 2-11 3-4 1-6 1-6 1-13 0-6-1-11-2-1 0-1 0 0 0 0 1 0-1-1-2-10-2-19-7a0 0 0 0 0-1 1l1 12q0 16-1 31l-1 9a2 2 0 0 1-2 2q-11 2-23 2-5 1-10-1-5-1-7-1-4 0-8 0-17 0-34 1-8 1-15 0a2 2 0.2 0 1-2-2c-1-7 2-16 4-22q6-16 13-33c8-19 15-41 14-61q-1-23-6-58 0-5 0-10 1-19 8-37 6-16 15-25c8-7 20-14 31-17q9-3 19-3z m41 80c15 3 29-8 30-24q0-2 0 0-7 18-25 18c-6 0-12-2-17-6-1-2-3-3-5-3a1 1 0 0 0-1 1q6 11 18 14zM24 56c-1 16-15 27-30 24q-12-3-18-14a1 1 0 0 1 1-1c2 0 4 1 5 3 5 4 11 6 17 6q18 0 25-18 0-2 0 0z",y:{trapAlto:[220,309,106],deltPost:[288,372,152],espaldaAlta:[315,369,115],dorsal:[379,541,96],oblicuos:[544,595,83],lumbar:[508,617,61],tricepsLarga:[355,491,143],tricepsLateral:[380,482,167],gluteoMedio:[600,679,123],gluteoMayor:[633,792,128],aductores:[748,1025,49],cuadLateral:[760,849,127],isquioMedial:[776,999,81],isquioLateral:[787,1001,109],gastro:[987,1212,93],soleo:[1202,1363,79],trapBajo:[351,407,54],trapMedio:[315,345,69]}}}};
/* La figura distingue las partes que se ven por fuera, para poder iluminar solo una cuando haga falta:
   pecho alto (clavicular) y bajo (esternocostal), cabeza larga y corta del bíceps, larga y lateral del tríceps,
   trapecio alto, medio y bajo, recto femoral y vastos, isquios de adentro y de afuera, gastrocnemio y sóleo. */
const GRUPO_ZONAS = {
  'Pecho': ['pechoAlto', 'pechoBajo'], 'Abdomen': ['abdomen'], 'Core': ['abdomen', 'oblicuos'], 'Espalda': ['dorsal', 'espaldaAlta', 'trapAlto', 'trapMedio', 'trapBajo'],
  'Deltoides': ['deltAnt', 'deltLat', 'deltPost'], 'Deltoide anterior': ['deltAnt'], 'Deltoide lateral': ['deltLat'], 'Deltoide posterior': ['deltPost'],
  'Bíceps': ['bicepsLarga', 'bicepsCorta'], 'Tríceps': ['tricepsLarga', 'tricepsLateral'], 'Cuádriceps': ['cuadRecto', 'cuadLateral', 'cuadMedial'], 'Isquiotibiales': ['isquioMedial', 'isquioLateral'],
  'Glúteo': ['gluteoMayor', 'gluteoMedio'], 'Aductores': ['aductores'], 'Pantorrilla': ['gastro', 'soleo'], 'Cuello': ['cuello']
};
/* Cuando el ejercicio enfatiza una parte que el atleta puede reconocer: [músculo, porciones de PORCIONES, zonas,
   cómo se le dice, resto del músculo]. La parte sale siempre de EJ_PORCION, la lista que ve el coach. Solo están las
   que vale la pena decirle: en bíceps, tríceps, cuádriceps e isquiotibiales se ilumina el músculo completo. */
const PARTES_ATLETA = [
  ['Pecho', 'Clavicular', ['pechoAlto'], 'Pecho, sobre todo la parte de arriba', 'Resto del pecho'],
  ['Pantorrilla', 'Sóleo', ['soleo'], 'Pantorrilla, sobre todo la parte de abajo', 'Resto de la pantorrilla'],
  ['Glúteo', 'Medio y menor|Mayor, fibras superiores', ['gluteoMedio'], 'Glúteo, la parte de arriba y de lado'],
  ['Espalda', 'Dorsal ancho', ['dorsal'], 'Espalda, los lados (dorsales)'],
  ['Espalda', 'Dorsal ancho|Trapecio medio y romboides', ['dorsal', 'espaldaAlta', 'trapMedio'], 'Espalda, los lados y la parte de arriba'],
  ['Espalda', 'Trapecio alto', ['trapAlto'], 'Trapecio, entre cuello y hombros']
];
const parteDe = (id, group) => {
  const oblicuos = { e186: 1, e191: 1 }[id];
  if (group === 'Abdomen' && (oblicuos || id === 'e187')) return { zonas: oblicuos ? ['oblicuos'] : ['abdomen', 'oblicuos'], texto: oblicuos ? 'Abdomen, los lados (oblicuos)' : 'Abdomen, al frente y a los lados' };
  const mias = (EJ_PORCION[id] || []).filter(p => p.musculo === group).map(p => p.porcion).sort().join('|');
  const p = PARTES_ATLETA.find(x => x[0] === group && x[1].split('|').sort().join('|') === mias);
  return p && { zonas: p[2], texto: p[3], resto: p[4] };
};
const zonasDeGrupo = g => GRUPO_ZONAS[g] || (/^Core/.test(g || '') ? GRUPO_ZONAS.Core : []);
/* Qué trabaja un ejercicio. El principal es su grupo del catálogo y los secundarios salen de EJ_CLASE, la
   misma lista con la que el coach cuenta series indirectas: los dos ven lo mismo. */
function musculosDe(exerciseId, group) {
  const parte = parteDe(exerciseId, group);
  const todo = group === 'Cuerpo completo' || group === 'Pliometría';
  const grupos = todo ? [] : ((EJ_CLASE[exerciseId] || {}).indirecto || []).filter(g => g !== group);
  const zonas = todo ? [] : parte ? parte.zonas : zonasDeGrupo(group);
  const resto = parte && parte.resto;
  return { todo, zonas, secundarios: resto ? [resto, ...grupos] : grupos, texto: parte ? parte.texto : null, zonasSec: (resto ? [group, ...grupos] : grupos).flatMap(zonasDeGrupo).filter(z => !zonas.includes(z)) };
}
const VISTA_FRENTE = ['pechoAlto', 'pechoBajo', 'abdomen', 'oblicuos', 'bicepsLarga', 'bicepsCorta', 'cuadRecto', 'cuadLateral', 'cuadMedial', 'aductores', 'deltAnt', 'deltLat', 'cuello'];
function FiguraCuerpo({ m, sex, vista, box, style }) {
  const f = FIGURA[sex === 'Masculino' ? 'h' : 'm'][vista];
  const base = cbColors.zinc200;
  const color = z => m.zonas.includes(z) ? cbColors.emerald600 : m.todo || m.zonasSec.includes(z) ? cbColors.emerald300 : base;
  const mitad = React.createElement(React.Fragment, null, React.createElement("path", { d: f.base, fill: base }), Object.keys(f.z).map(z => React.createElement("path", { key: z, d: f.z[z], fill: color(z) })),
    React.createElement("path", { d: f.q, stroke: cbColors.modalBg, strokeOpacity: 0.5, strokeWidth: 2.6, strokeLinecap: 'round', fill: 'none' }));
  return React.createElement("svg", { viewBox: box, "aria-hidden": true, style: { display: 'block', ...style } },
    React.createElement("path", { d: f.pelo, fill: cbColors.zinc300 }), React.createElement("path", { d: f.uno, fill: base }),
    React.createElement("g", null, mitad), React.createElement("g", { transform: "scale(-1,1)" }, mitad));
}
/* Insignia redonda: acercamiento a la zona principal */
function MuscleBadge({ exerciseId, group, sex, size = 56 }) {
  const m = musculosDe(exerciseId, group);
  if (!m.todo && !m.zonas.length) return null;
  const vista = m.todo || VISTA_FRENTE.includes(m.zonas[0]) ? 'f' : 'b';
  const cajas = FIGURA[sex === 'Masculino' ? 'h' : 'm'][vista].y;
  const b = m.todo ? [[80, 1400, 300]] : m.zonas.filter(z => cajas[z]).map(z => cajas[z]);
  const top = Math.min(...b.map(x => x[0])), bot = Math.max(...b.map(x => x[1])), ancho = 2 * Math.max(...b.map(x => x[2]));
  const lado = Math.max(400, (bot - top) * 1.2, ancho * 1.3);
  return React.createElement("span", {
    style: { width: size, height: size, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, display: 'block', background: cbColors.zinc50, border: '1.5px solid ' + cbColors.emerald300 }
  }, React.createElement(FiguraCuerpo, { m, sex, vista, box: [-lado / 2, (top + bot) / 2 - lado / 2, lado, lado].join(' '), style: { width: '100%', height: '100%' } }));
}
/* Figura completa de frente y espalda, con el principal y los secundarios por su nombre */
function MuscleMap({ group, exerciseId, sex, size = 290 }) {
  const m = musculosDe(exerciseId, group);
  const fila = (color, titulo, texto) => React.createElement("div", { style: { display: 'flex', gap: 10, alignItems: 'flex-start' } },
    React.createElement("span", { style: { width: 14, height: 14, borderRadius: 5, background: color, flexShrink: 0, marginTop: 3 } }),
    React.createElement("div", { style: { fontSize: 15, lineHeight: 1.35, color: cbColors.zinc700 } }, React.createElement("b", { style: { color: cbColors.zinc900 } }, titulo), texto));
  return React.createElement("div", null, React.createElement("div", { style: { display: 'flex', justifyContent: 'center', gap: 10 } },
    [['f', 'Frente'], ['b', 'Espalda']].map(([v, n]) => React.createElement("div", { key: v, style: { textAlign: 'center', fontSize: 13, color: cbColors.zinc600 } },
      React.createElement(FiguraCuerpo, { m, sex, vista: v, box: sex === 'Masculino' ? '-320 85 640 1265' : '-320 -10 640 1450', style: { height: size, maxWidth: '100%', margin: '0 auto 4px' } }), n))),
    React.createElement("div", { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 } },
      m.todo ? fila(cbColors.emerald300, 'Todo el cuerpo', '') : fila(cbColors.emerald600, 'Principal: ', m.texto || group),
      m.secundarios.length ? fila(cbColors.emerald300, 'También ayuda: ', m.secundarios.join(', ')) : null));
}
/* Renglón "Trabajas" de cada ejercicio en la sesión; al tocarlo se abre la figura completa */
function MuscleRow({ dx, sex, open, onToggle }) {
  const m = musculosDe(dx.exerciseId, dx.group);
  const conFigura = m.todo || m.zonas.length > 0;
  const texto = React.createElement("span", { style: { flex: 1, minWidth: 0, display: 'block', textAlign: 'left' } },
    React.createElement("span", { style: { display: 'block', fontSize: 13, color: cbColors.zinc600 } }, conFigura ? 'Trabajas' : 'Tipo de ejercicio'),
    React.createElement("span", { style: { display: 'block', fontSize: 15, fontWeight: 700, lineHeight: 1.3, color: cbColors.emerald700 } }, m.texto || dx.group));
  if (!conFigura) return React.createElement("div", { style: { marginBottom: 8 } }, texto);
  return React.createElement("div", { style: { marginBottom: 8 } }, React.createElement("button", {
    type: "button", onClick: onToggle, "aria-expanded": open,
    style: { width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0', border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit' }
  }, React.createElement(MuscleBadge, { exerciseId: dx.exerciseId, group: dx.group, sex }), texto, React.createElement("span", {
    style: { fontSize: 13, fontWeight: 700, color: cbColors.emerald700, flexShrink: 0 }
  }, open ? 'Ocultar' : 'Ver')), open ? React.createElement("div", {
    style: { marginTop: 8, background: cbColors.zinc50, borderRadius: 16, padding: '16px 14px' }
  }, React.createElement(MuscleMap, { exerciseId: dx.exerciseId, group: dx.group, sex })) : null);
}

/* ── DishIcon: ilustraciones genéricas por tipo de platillo (sin depender de fotos externas) ── */
const DISH_TYPES = [{
  key: 'huevos',
  label: 'Huevos',
  emoji: '🍳'
}, {
  key: 'ensalada',
  label: 'Ensalada',
  emoji: '🥗'
}, {
  key: 'pollo',
  label: 'Pollo/ave',
  emoji: '🍗'
}, {
  key: 'carne',
  label: 'Carne roja',
  emoji: '🥩'
}, {
  key: 'pescado',
  label: 'Pescado/mariscos',
  emoji: '🐟'
}, {
  key: 'cereal',
  label: 'Arroz/cereal',
  emoji: '🍚'
}, {
  key: 'pasta',
  label: 'Pasta',
  emoji: '🍝'
}, {
  key: 'fruta',
  label: 'Fruta',
  emoji: '🍎'
}, {
  key: 'batido',
  label: 'Batido/licuado',
  emoji: '🥤'
}, {
  key: 'sopa',
  label: 'Sopa/caldo',
  emoji: '🍲'
}, {
  key: 'sandwich',
  label: 'Sándwich/wrap',
  emoji: '🥪'
}, {
  key: 'avena',
  label: 'Avena/cereal frío',
  emoji: '🥣'
}];
function dishTypeGuess(name, slot) {
  const n = (name || '').toLowerCase();
  const has = (...words) => words.some(w => n.includes(w));
  if (has('huevo', 'omelette', 'omelet')) return 'huevos';
  if (has('ensalada')) return 'ensalada';
  if (has('pollo', 'pavo', 'pechuga')) return 'pollo';
  if (has('res', 'carne', 'arrachera', 'bistec', 'cerdo')) return 'carne';
  if (has('pescado', 'salmón', 'salmon', 'atún', 'atun', 'camarón', 'camaron', 'tilapia')) return 'pescado';
  if (has('arroz', 'quinoa')) return 'cereal';
  if (has('pasta', 'espagueti', 'spaghetti')) return 'pasta';
  if (has('fruta', 'manzana', 'plátano', 'platano', 'papaya', 'mango')) return 'fruta';
  if (has('batido', 'licuado', 'smoothie', 'shake')) return 'batido';
  if (has('sopa', 'caldo', 'crema de')) return 'sopa';
  if (has('sándwich', 'sandwich', 'wrap', 'torta')) return 'sandwich';
  if (has('avena', 'granola', 'yogurt')) return 'avena';
  if (slot === 'Desayuno') return 'huevos';
  if (slot === 'Colación') return 'fruta';
  return 'pollo';
}
function DishIcon({
  type,
  size = 56
}) {
  const dt = DISH_TYPES.find(d => d.key === type) || DISH_TYPES.find(d => d.key === 'ensalada');
  const bg = {
    huevos: cbColors.amber100,
    ensalada: '#DCFCE7',
    pollo: '#FFEDD5',
    carne: cbColors.red100,
    pescado: cbColors.blue100,
    cereal: '#F5F5F4',
    pasta: '#FEF9C3',
    fruta: '#FCE7F3',
    batido: '#EDE9FE',
    sopa: '#FFE4E6',
    sandwich: '#E0F2FE',
    avena: cbColors.amber100
  }[dt.key] || '#F4F4F5';
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: size,
      height: size,
      borderRadius: size * 0.28,
      background: bg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    },
    title: dt.label
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: size * 0.52,
      lineHeight: 1
    }
  }, dt.emoji));
}

// Traduce gramos a medida casera (ej. "150g" -> "3 tortillas") cuando el alimento la tiene.
// Multiplica el número que YA trae la medida (sea entero o fracción) directamente en el resultado
// final, en vez de anteponer un "N ×" aparte — así "3 × ⅓ taza" se ve como "1 taza", no como una fracción compuesta.
//
// IMPORTANTE: usa household_measure_g (peso REAL del objeto — ej. 1 lata de atún ≈ 100g) y NO
// portion_g (que representa 1 "equivalente" nutricional, ej. 30g de atún = 1 equivalente SMAE).
// Antes esta función usaba portion_g para ambas cosas, lo que hacía que 175g de atún se mostraran
// como "≈6 latas" (175÷30) en vez de "≈1¾ latas" (175÷100) — matemáticamente cierto pero absurdo
// para el paciente. Si un alimento todavía no tiene household_measure_g cargado, cae de vuelta a
// portion_g para no dejar de mostrar nada (mejor una medida aproximada que ninguna).
function foodMeasureText(food, qty) {
  const baseG = food && food.household_measure_g > 0 ? food.household_measure_g : food && food.portion_g;
  if (!food || !food.household_measure || !baseG || baseG <= 0) return null;
  const raw = (parseFloat(qty) || 0) / baseG;
  const roundNice = v => v < 5 ? Math.round(v * 4) / 4 : Math.round(v * 2) / 2; // cuartos si es poco, medios si es mucho
  const fmt = n => {
    const whole = Math.floor(n);
    const frac = Math.round((n - whole) * 4) / 4;
    const fracStr = {
      0.25: '¼',
      0.5: '½',
      0.75: '¾'
    }[frac] || '';
    return whole === 0 ? fracStr || '0' : String(whole) + fracStr;
  };
  const pluralize = phrase => phrase.split(' ').map(w => /[aeiouáéíóú]$/i.test(w) ? w + 's' : w // vocal final -> +s (pieza->piezas, pequeña->pequeñas); consonante se deja igual (más seguro que adivinar mal)
  ).join(' ');
  // El primer "token" de la medida puede ser un número (3), una fracción (⅓, ½) o ambos (1½)
  const GLYPH = {
    '¼': 0.25,
    '½': 0.5,
    '¾': 0.75,
    '⅓': 1 / 3,
    '⅔': 2 / 3,
    '⅛': 0.125,
    '⅜': 0.375,
    '⅝': 0.625,
    '⅞': 0.875
  };
  const parseToken = tok => {
    if (/^\d+$/.test(tok)) return parseInt(tok, 10);
    const gm = tok.match(/^(\d+)?([¼½¾⅓⅔⅛⅜⅝⅞])$/);
    if (gm) return (gm[1] ? parseInt(gm[1], 10) : 0) + GLYPH[gm[2]];
    return null;
  };
  const m = food.household_measure.match(/^(\S+)\s+(.+)$/);
  const baseCount = m ? parseToken(m[1]) : null;
  if (m && baseCount != null) {
    const combined = roundNice(baseCount * raw);
    if (combined <= 0) return null;
    const noun = combined <= 1 ? m[2] : pluralize(m[2]);
    return fmt(combined) + ' ' + noun;
  }
  // No se pudo leer un número al inicio de la medida — usar el multiplicador aparte como respaldo
  const n = roundNice(raw);
  if (n <= 0) return null;
  if (n === 1) return food.household_measure;
  return fmt(n) + ' × ' + food.household_measure;
}
function MenuThumb({
  menu,
  size = 56
}) {
  const [broken, setBroken] = React.useState(false);
  if (menu && menu.image_url && !broken) {
    return /*#__PURE__*/React.createElement("img", {
      src: menu.image_url,
      alt: "",
      style: {
        width: size,
        height: size,
        borderRadius: size * 0.28,
        objectFit: 'cover',
        flexShrink: 0,
        background: '#F4F4F5'
      },
      onError: () => setBroken(true)
    });
  }
  return /*#__PURE__*/React.createElement(DishIcon, {
    type: menu ? menu.dish_type || dishTypeGuess(menu.name, menu.slot) : 'ensalada',
    size: size
  });
}
/* ── Iconos de línea (reemplazan a los emojis en las pantallas del paciente) ── */
const CB_ICONS = {
  hoy: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9a1 1 0 0 0 1 1H9v-6h6v6h2.5a1 1 0 0 0 1-1v-9"/>',
  nutricion: '<path d="M12 21c-4-3-7-6.500-7-10.500A5 5 0 0 1 12 6a5 5 0 0 1 7 4.500C19 14.500 16 18 12 21z"/><path d="M12 6c0-2 1-3.500 2.500-4"/>',
  entreno: '<path d="M3 9.500v5M6 7v10M18 7v10M21 9.500v5M6 12h12"/>',
  habitos: '<path d="m4 12 5 5 11-11"/>',
  progreso: '<path d="M4 19V10M11 19V4M18 19v-7"/>',
  armar: '<path d="M14.700 6.300a4 4 0 0 1-5.500 5.400L4.800 16"/><path d="m4.800 16 3.200 3.200 4.900-4.900"/><path d="M17.700 9.300 19 8l-3-3-1.300 1.300"/>',
  ok: '<path d="m5 12.500 4.500 4.500L19.500 7"/>',
  mensaje: '<path d="M4 5.500h16v11h-9l-4 3.500v-3.500H4z"/>',
  racha: '<path d="M12 21c-3.900 0-6.500-2.600-6.500-6.200 0-4.300 4.500-6 4.500-11.300 3.700 1.700 5.200 4.700 4.900 7.300 1-.4 1.600-1.200 1.900-2.200 1.200 1.700 1.700 3.700 1.700 6.200 0 3.600-2.600 6.200-6.500 6.200z"/>',
  gota: '<path d="M12 3.500c4 4.700 6 7.900 6 10.800a6 6 0 0 1-12 0c0-2.900 2-6.100 6-10.800z"/>',
  peso: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 10.500a5.500 5.500 0 0 1 8 0M12 12.500l1.500-3"/>',
  luna: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z"/>',
  sol: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v2M12 19.500v2M4.200 4.200l1.400 1.400M18.400 18.400l1.400 1.400M2.500 12h2M19.500 12h2M4.200 19.800l1.400-1.400M18.400 5.600l1.400-1.400"/>',
  pasos: '<circle cx="13" cy="4.500" r="1.800"/><path d="M12.500 8.500 11 14l3.500 3 1 4M11 14l-2 7M12.500 8.500 9 10.500 8 13.500M12.500 8.500l2.500 3 3 .8"/>',
  hoja: '<path d="M5 19c0-9 5-14 15-14 0 10-5 14.500-12 13M5 19c2-4.500 5-7 9-8.500"/>',
  celular: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M4 4l16 16"/>',
  checkin: '<rect x="5" y="4" width="14" height="17" rx="2.500"/><path d="M9 3v3M15 3v3M9 11h6M9 15h4"/>',
  pago: '<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="M3 10h18"/>',
  ir: '<path d="m9.500 6 6 6-6 6"/>',
  abajo: '<path d="m6 9.500 6 6 6-6"/>',
  arriba: '<path d="m6 14.500 6-6 6 6"/>',
  camara: '<path d="M3.500 7.500h4L9 5h6l1.500 2.500h4v11.500h-17z"/><circle cx="12" cy="13" r="3.500"/>',
  super: '<path d="M3 4.500h2.500l2.300 10.500h9.700l2-7.500H6.200"/><circle cx="9.500" cy="19" r="1.300"/><circle cx="16" cy="19" r="1.300"/>',
  huevo: '<path d="M12 3.500c3.500 0 6.500 5.500 6.500 9.800a6.500 6.500 0 0 1-13 0c0-4.300 3-9.800 6.500-9.800z"/><circle cx="12" cy="13.500" r="2.600"/>',
  deshacer: '<path d="M5 5v5h5M5.500 10a7.500 7.500 0 1 1-1 5"/>',
  trofeo: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 5.500H4.500c0 3 1.200 4.500 3.700 4.800M16 5.500h3.500c0 3-1.200 4.500-3.700 4.800M12 14v3.500M8.500 20h7M9.500 20c0-1.500 1-2.500 2.500-2.500s2.500 1 2.500 2.500"/>',
  meta: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>',
  campana: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>',
  estilo: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.600-2.200-.5-1.500.3-2.800 1.900-2.800h2.300a2.700 2.700 0 0 0 2.700-2.700C20.500 7.300 16.700 3.500 12 3.500z"/><path d="M8 11h.01M11 7.500h.01M15.500 8.500h.01"/>',
  salir: '<path d="M10 4.500H5.500v15H10M14 8l4 4-4 4M18 12H9.500"/>',
  foto: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="m4 17 5-5 4 4 2.500-2.500 4.500 4"/><circle cx="15.500" cy="9.500" r="1.200"/>',
  play: '<path d="M8.500 6v12l9.500-6z" fill="currentColor"/>',
  reloj: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  // Panel del coach
  clientes: '<circle cx="9" cy="8" r="3.200"/><path d="M3.500 20c0-3.600 2.500-6 5.500-6s5.500 2.400 5.500 6"/><path d="M16 5.200a3 3 0 0 1 0 5.800M20.500 20c0-3-1.700-5.200-4-5.800"/>',
  persona: '<circle cx="12" cy="8" r="3.700"/><path d="M5 20.500c0-4 3-6.500 7-6.500s7 2.500 7 6.500"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  mas: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  alerta: '<path d="M12 4 2.800 19.500h18.400z"/><path d="M12 10v4.500M12 17h.01"/>',
  calendario: '<rect x="3.500" y="5" width="17" height="15.500" rx="2.500"/><path d="M3.500 10h17M8 3v4M16 3v4"/>',
  expediente: '<path d="M6 3.500h8l4.500 4.500v12.500H6z"/><path d="M14 3.500V8h4.500M9 12.500h6M9 16h6"/>',
  rayo: '<path d="M13 3 5.500 13.500H12L11 21l7.500-10.500H12z"/>',
  cambiar: '<path d="M4 9h14l-3.500-3.500M20 15H6l3.500 3.500"/>',
  editar: '<path d="M4.500 19.500l1-4L16 5l3 3L8.500 18.500zM14 7l3 3"/>',
  borrar: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500"/>',
  copiar: '<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500"/><path d="M15.500 5.500v-1h-11v11h1"/>',
  volver: '<path d="M19 12H5.500M11 6l-6 6 6 6"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  campanaOff: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4M4 4l16 16"/>'
};
// Stat y Empty reciben el nombre de un icono de línea; cualquier otro texto se pinta tal cual.
function cbIconOrText(icon, size) {
  return typeof icon === 'string' && CB_ICONS[icon] ? /*#__PURE__*/React.createElement(CbIcon, { name: icon, size: size }) : icon;
}
function CbIcon({ name, size = 22, width = 1.8, color = 'currentColor', style }) {
  return React.createElement("svg", {
    'aria-hidden': true, width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color,
    strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round",
    style: { display: 'block', flexShrink: 0, ...style },
    dangerouslySetInnerHTML: { __html: CB_ICONS[name] || CB_ICONS.meta }
  });
}
// El emoji que el coach eligió para cada hábito se conserva en la base; aquí solo se
// traduce a un icono de línea según el nombre (o el emoji, si el nombre no dice nada).
function habitIconName(habit) {
  const n = ((habit && habit.name || '') + ' ' + (habit && habit.icon || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const rules = [
    [/pantalla|celular|telefono|redes|📱|📵/, 'celular'],
    [/dorm|sueno|descans|acost|😴|🛌|🌙|💤/, 'luna'],
    [/agua|hidrat|💧|🥤|🚰/, 'gota'],
    [/pasos|camin|correr|cardio|🚶|🏃|👟/, 'pasos'],
    [/entren|pesas|gimnasio|gym|fuerza|estir|movilidad|🏋|💪|🧘/, 'entreno'],
    [/verdura|ensalada|fibra|vegetal|🥦|🥗|🥬/, 'hoja'],
    [/fruta|🍎|🍏/, 'nutricion'],
    [/protein|huevo|🥚|🍳|🍗/, 'huevo'],
    [/\bsol\b|☀|🌞/, 'sol'],
    [/pesar|bascula|⚖/, 'peso'],
    [/hora|⏰|🕐/, 'reloj']
  ];
  const hit = rules.find(r => r[0].test(n));
  return hit ? hit[1] : 'meta';
}

/* ── Fotos de los menús ── */
// Imágenes generales por tipo de platillo, hechas con la IA de Canva: uso comercial sin crédito.
// Se presentan como "Imagen de referencia", nunca como foto real del platillo, y sus archivos
// conservan la marca que dice que son generadas.
const MENU_PHOTO_KEYS = ['huevos', 'ensalada', 'pollo', 'carne', 'pescado', 'cereal', 'pasta', 'fruta', 'batido', 'sopa', 'sandwich', 'avena', 'tacos'];
// Qué foto general le toca a un menú: primero el tipo que eligió el coach; si no hay, el
// platillo que se nombra PRIMERO ("Ensalada de atún" es ensalada, "Pollo con ensalada" es pollo).
function menuPhotoKey(menu) {
  if (!menu) return 'ensalada';
  if (menu.dish_type && MENU_PHOTO_KEYS.includes(menu.dish_type)) return menu.dish_type;
  const n = (menu.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const rules = [
    ['tacos', /\b(taco|tostada|quesadilla|burrito|enchilada|fajita|sope|chilaquil|flauta|enfrijolada|tlacoyo|gordita)/],
    ['batido', /\b(licuado|batido|smoothie|shake|malteada)/],
    ['sopa', /\b(sopa|caldo|pozole|menudo|crema de (?!cacahuate|almendra|mani|avellana))/],
    ['ensalada', /\bensalada/],
    ['sandwich', /\b(sandwich|wrap|torta|pan\b|baguette|hamburguesa|molletes?|bagel)/],
    ['huevos', /\b(huevo|omelet|claras?\b)/],
    ['pasta', /\b(pasta|espagueti|spaghetti|fideo|lasana|macarron)/],
    ['avena', /\b(avena|granola|yogur|cereal)/],
    ['cereal', /\b(arroz|quinoa)/],
    ['pollo', /\b(pollo|pavo|pechuga)/],
    ['pescado', /\b(pescado|salmon|atun|camaron|tilapia|ceviche|sardina|mojarra)/],
    ['carne', /\b(res\b|carne|arrachera|bistec|cerdo|lomo|birria|carnitas|milanesa|picadillo)/],
    ['fruta', /\b(fruta|manzana|platano|papaya|mango|pina\b|sandia|melon|fresa|pera\b)/]
  ];
  // La foto de pescado es una tostada: sirve también para tacos y tostadas del mar.
  if (/\b(taco|tostada|ceviche)/.test(n) && /\b(atun|pescado|camaron|salmon|tilapia|ceviche)/.test(n)) return 'pescado';
  let best = null;
  rules.forEach(([key, re]) => {
    const m = re.exec(n);
    if (m && (!best || m.index < best.at)) best = { key, at: m.index };
  });
  if (best) return best.key;
  return menu.slot === 'Desayuno' ? 'huevos' : menu.slot === 'Colación' ? 'fruta' : 'ensalada';
}
// Foto grande (height) o miniatura (size) de un menú: la que subió el coach o, si no hay o no
// carga, la general de su tipo, que se avisa como "Imagen de referencia".
function MenuPhoto({ menu, height, size, style }) {
  const own = menu && menu.image_url;
  const [failed, setFailed] = React.useState(0);
  const step = own ? failed : failed + 1;
  if (step > 1) return null;
  return React.createElement("div", {
    style: { position: 'relative', flexShrink: 0, overflow: 'hidden', background: cbColors.zinc100, width: size || '100%', height: size || height, borderRadius: size ? 16 : 0, ...style }
  }, React.createElement("img", {
    key: step,
    src: step === 0 ? own : 'bundle/fotos/' + menuPhotoKey(menu) + '.webp',
    alt: size ? '' : step === 0 ? 'Foto de ' + menu.name : 'Imagen de referencia',
    loading: 'lazy',
    decoding: 'async',
    onError: () => setFailed(f => f + 1),
    style: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' }
  }), !size && step === 1 ? React.createElement("span", {
    style: { position: 'absolute', right: 10, bottom: 10, background: 'rgba(12,24,18,.72)', color: '#fff', fontSize: 12, fontWeight: 600, borderRadius: 9999, padding: '4px 10px' }
  }, "Imagen de referencia") : null);
}
Object.assign(window, {
  cbColors,
  CbIcon,
  habitIconName,
  MenuPhoto,
  menuPhotoKey,
  cbMenuRowStyle,
  Btn,
  Badge,
  Card,
  SectionTitle,
  Avatar,
  PBar,
  Ring,
  Stat,
  Field,
  TextInput,
  NumInput,
  Select,
  TextArea,
  Modal,
  Tabs,
  Empty,
  LineChart,
  BarChart,
  Spark,
  Delta,
  MACRO_COLORS,
  MacroRow,
  MuscleMap,
  MuscleBadge,
  MuscleRow,
  musculosDe,
  DishIcon,
  DISH_TYPES,
  dishTypeGuess,
  MenuThumb,
  foodMeasureText
});

/* Multiarticular o aislado, por ejercicio del catálogo base (ids e1 a e191). PROPUESTA pendiente de
   validar por el coach. Vive en el código: la base de datos no se toca. Un ejercicio que no aparece
   aquí sale como "sin clasificar" y la receta solo lo usa si no hay otro. */
const rangoIds = txt => txt.split(',').flatMap(x => { const [a, b] = x.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, i) => 'e' + (a + i)); });
const EJ_MULTI = '1-21,25-32,37,38,50-59,71-76,81-97,102,112,118-134,137-139,143-145,165,170,171,175';
// Músculos que también trabajan sin ser el principal
// El empuje de cadera (27-32) no suma a isquiotibiales: casi no crecieron con hip thrust (Plotkin 2023, 10.3389/fphys.2023.1279170)
const EJ_INDIRECTO = [
  ['1-7,20', ['Glúteo', 'Aductores']], ['8-17,21,25,26', ['Glúteo']], ['18,19,137', ['Glúteo', 'Isquiotibiales']], ['37,38', ['Cuádriceps']],
  ['50-59', ['Glúteo']], ['71-76,81-92', ['Tríceps', 'Deltoide anterior']], ['93-97', ['Tríceps', 'Deltoide lateral']], ['102', ['Tríceps', 'Pecho']],
  ['118-134,138,139,143-145', ['Bíceps', 'Deltoide posterior']], ['165,170,171,175', ['Pecho']]
];
const EJ_CLASE = {};
rangoIds('1-191').forEach(id => { EJ_CLASE[id] = { tipo: 'A', indirecto: [] }; });
rangoIds(EJ_MULTI).forEach(id => { EJ_CLASE[id].tipo = 'M'; });
EJ_INDIRECTO.forEach(([ids, gs]) => rangoIds(ids).forEach(id => { EJ_CLASE[id].indirecto = gs; }));

/* Porción del músculo que cada ejercicio enfatiza. PROPUESTA, la corrige Azael.
   Cada renglón: [músculo, porción, ids, respaldo]. Un ejercicio puede salir en varias porciones.
   respaldo: 'crecimiento' = un estudio midió que creció con ese ejercicio o uno equivalente; 'activacion' = solo
   electromiografía (no prueba crecimiento); 'anatomia' = se deduce de por dónde pasa el músculo. */
const PORCIONES = [
  ['Cuádriceps', 'Vastos', '1-7,20,22,23', 'crecimiento'], ['Cuádriceps', 'Vastos', '8-17,21,24-26', 'anatomia'],
  ['Cuádriceps', 'Recto femoral', '22,23', 'crecimiento'], ['Cuádriceps', 'Recto femoral', '24', 'anatomia'],
  ['Isquiotibiales', 'Largos, cruzan cadera y rodilla', '44-47', 'crecimiento'], ['Isquiotibiales', 'Largos, cruzan cadera y rodilla', '43,48-59', 'anatomia'],
  ['Isquiotibiales', 'Cabeza corta del bíceps femoral', '44-47', 'crecimiento'], ['Isquiotibiales', 'Cabeza corta del bíceps femoral', '43,48,49', 'anatomia'],
  ['Glúteo', 'Mayor', '31', 'crecimiento'], ['Glúteo', 'Mayor', '27-30,32,33,36-38,42', 'anatomia'], ['Glúteo', 'Medio y menor', '34,35,39-41', 'anatomia'], ['Glúteo', 'Mayor, fibras superiores', '34,35,39-41', 'anatomia'],
  ['Pantorrilla', 'Gastrocnemio', '61-66', 'crecimiento'], ['Pantorrilla', 'Sóleo', '60-66', 'crecimiento'],
  ['Pecho', 'Clavicular', '72-74', 'activacion'], ['Pecho', 'Clavicular', '79,85,92', 'anatomia'],
  ['Pecho', 'Esternocostal', '71,75,76,81', 'activacion'], ['Pecho', 'Esternocostal', '77,78,80,82-84,86-91', 'anatomia'],
  ['Espalda', 'Dorsal ancho', '145', 'activacion'], ['Espalda', 'Dorsal ancho', '118-136,138,139,143,144', 'anatomia'],
  ['Espalda', 'Trapecio medio y romboides', '145', 'activacion'], ['Espalda', 'Trapecio medio y romboides', '121-126,131-134,138,139,143,144', 'anatomia'], ['Espalda', 'Trapecio alto', '137,140-142', 'anatomia'],
  ['Bíceps', 'Cabeza larga', '146,147,149,151,153,159,161-163', 'anatomia'], ['Bíceps', 'Cabeza corta', '146,147,149,151,154-159,161,164', 'anatomia'], ['Bíceps', 'Braquial', '148,150,152,160', 'anatomia'],
  ['Tríceps', 'Cabeza larga', '168,169,173', 'crecimiento'], ['Tríceps', 'Cabeza larga', '176', 'anatomia'],
  ['Tríceps', 'Lateral y medial', '168,169,172-174', 'crecimiento'], ['Tríceps', 'Lateral y medial', '165-167,170,171,175,176', 'anatomia']
];
const EJ_PORCION = {}; // id -> [{ musculo, porcion, respaldo }]
PORCIONES.forEach(([musculo, porcion, ids, respaldo]) => rangoIds(ids).forEach(id => { (EJ_PORCION[id] = EJ_PORCION[id] || []).push({ musculo, porcion, respaldo }); }));

/* Patrón de movimiento de cada ejercicio (PROPUESTA, la corrige Azael). En una misma sesión no se
   propone dos veces el mismo: abducción en máquina y en polea, o sentadilla Smith y hack, son lo mismo. */
const PATRONES = {
  'Sentadilla': '1-7,20', 'Zancada o subida al banco': '8,10-16,21,25,26,37,38', 'Prensa': '9,17', 'Bisagra de cadera': '18,19,33,50-59,137',
  'Extensión de rodilla': '22-24', 'Empuje de cadera': '27-32', 'Abducción de cadera': '34,35,39-41', 'Patada de glúteo': '36,42',
  'Curl femoral acostado o de pie': '43-45,48,49', 'Curl femoral sentado': '46,47', 'Talones de pie': '61-66', 'Talones sentado': '60', 'Aducción de cadera': '67-70',
  'Press horizontal': '71,75,76,81-84,86-88', 'Press inclinado': '72-74,85,92', 'Aperturas de pecho': '77-80', 'Fondos': '90,91',
  'Press vertical': '93-97,102', 'Elevación frontal': '98-101,103', 'Elevación lateral': '104-109', 'Jalón al mentón': '112', 'Apertura posterior': '110,111,113-117',
  'Jalón o dominada': '118-120,127-130', 'Remo': '121-126,131-134,138,139,143-145', 'Pull over': '135,136', 'Encogimiento de hombros': '140-142',
  'Curl de bíceps': '146,147,149,151,159,161', 'Curl martillo o prono': '148,150,152,160', 'Curl predicador': '154-158,164', 'Curl con brazo atrás': '153,162,163',
  'Extensión sobre la cabeza': '168,169,173,176', 'Extensión acostado': '165-167', 'Extensión en polea': '172,174', 'Press cerrado': '170,171,175',
  'Crunch': '177-179,181,182', 'Oblicuos': '186,187,191', 'Elevación de piernas': '180,185', 'Plancha o rueda': '183,184,188-190'
};
const EJ_PATRON = {};
Object.keys(PATRONES).forEach(k => rangoIds(PATRONES[k]).forEach(id => { EJ_PATRON[id] = k; }));
// Ejercicios que Azael agregó después: se reconoce el patrón por el nombre; si no se reconoce, no se proponen solos.
const PATRON_NOMBRE = [
  [/abducci/, 'Abducción de cadera'], [/aducci/, 'Aducción de cadera'], [/patada/, 'Patada de glúteo'], [/hip thrust|puente/, 'Empuje de cadera'],
  [/desplante|zancada|b[uú]lgar|split|step up/, 'Zancada o subida al banco'], [/prensa/, 'Prensa'], [/sentadilla/, 'Sentadilla'],
  [/peso muerto|buenos d[ií]as|rack pull/, 'Bisagra de cadera'], [/extensi[oó]n de (cu[aá]driceps|rodilla)/, 'Extensión de rodilla'], [/femoral.*sentad|sentad.*femoral/, 'Curl femoral sentado'], [/femoral|n[oó]rdico/, 'Curl femoral acostado o de pie'],
  [/talon/, 'Talones de pie'], [/press (militar|de hombro|unilateral landmine)/, 'Press vertical'], [/inclinado/, 'Press inclinado', 'Pecho'], [/press|lagartija/, 'Press horizontal', 'Pecho'], [/apertura|cross ?over/, 'Aperturas de pecho', 'Pecho'],
  [/frontal/, 'Elevación frontal', 'Deltoide anterior'], [/lateral/, 'Elevación lateral', 'Deltoide lateral'], [/face pull|rostro/, 'Jalón al rostro', 'Deltoide posterior'], [/rotaci[oó]n externa/, 'Rotación externa', 'Deltoide posterior'], [/posterior|apertura/, 'Apertura posterior', 'Deltoide posterior'],
  [/dominada|jal[oó]n/, 'Jalón o dominada', 'Espalda'], [/remo/, 'Remo', 'Espalda'], [/pull ?over/, 'Pull over', 'Espalda'],
  [/martillo/, 'Curl martillo o prono', 'Bíceps'], [/predicador/, 'Curl predicador', 'Bíceps'], [/curl/, 'Curl de bíceps', 'Bíceps'], [/nuca|copa/, 'Extensión sobre la cabeza', 'Tríceps'], [/extensi/, 'Extensión en polea', 'Tríceps'],
  [/oblicuo/, 'Oblicuos', 'Abdomen'], [/crunch/, 'Crunch', 'Abdomen'], [/plancha|rueda/, 'Plancha o rueda', 'Abdomen']
];
const patronDe = x => {
  if (EJ_PATRON[x.id]) return EJ_PATRON[x.id];
  const n = (x.name || '').toLowerCase();
  if (/ \+ |con remo/.test(n)) return null;
  const r = PATRON_NOMBRE.find(([re, , g]) => re.test(n) && (!g || g === (x.muscle_group || x.group)));
  return r ? r[1] : null;
};
// Saltos, lanzamientos y levantamientos de potencia: nunca se proponen para sumar series de hipertrofia
const PILAR_POTENCIA = ['pliometria', 'balisticos', 'potencia', 'velocidad', 'agilidad'];
const esPotencia = x => PILAR_POTENCIA.includes(x.pillar) || /salto|saltar|explosiv|pliom|lanzamiento|aterrizaje|cargada|arranque|envi[oó]n/i.test(x.name || '');

/* Piezas de cada músculo: movimientos distintos que se complementan en la semana. Criterio práctico tomado del
   material de Azael, no un mínimo probado. El generador prefiere completar piezas y el panel dice cuáles faltan. */
const PIEZAS = {
  'Pecho': { 'Press plano o fondos': ['Press horizontal', 'Fondos'], 'Press inclinado': ['Press inclinado'], 'Aperturas': ['Aperturas de pecho'] },
  'Espalda': { 'Jalón o dominada': ['Jalón o dominada'], 'Remo': ['Remo'], 'Pull over': ['Pull over'] },
  'Cuádriceps': { 'Sentadilla o prensa': ['Sentadilla', 'Prensa'], 'A una pierna': ['Zancada o subida al banco'], 'Extensión de rodilla': ['Extensión de rodilla'] },
  'Isquiotibiales': { 'Bisagra de cadera': ['Bisagra de cadera'], 'Curl sentado': ['Curl femoral sentado'], 'Curl acostado o de pie': ['Curl femoral acostado o de pie'] },
  'Glúteo': { 'Empuje de cadera': ['Empuje de cadera'], 'Patada': ['Patada de glúteo'], 'Abducción': ['Abducción de cadera'] },
  'Pantorrilla': { 'De pie': ['Talones de pie'], 'Sentado': ['Talones sentado'] },
  'Tríceps': { 'Press cerrado': ['Press cerrado'], 'Extensión acostado': ['Extensión acostado'], 'Sobre la cabeza': ['Extensión sobre la cabeza'], 'En polea': ['Extensión en polea'] },
  'Bíceps': { 'Curl de pie': ['Curl de bíceps'], 'Predicador': ['Curl predicador'], 'Brazo atrás': ['Curl con brazo atrás'], 'Martillo o prono': ['Curl martillo o prono'] },
  'Deltoide anterior': { 'Press de hombro': ['Press vertical'], 'Elevación frontal': ['Elevación frontal'] },
  'Deltoide lateral': { 'Elevación lateral': ['Elevación lateral'] },
  'Deltoide posterior': { 'Aperturas': ['Apertura posterior'], 'Jalón al rostro': ['Jalón al rostro'], 'Rotación externa': ['Rotación externa'] },
  'Abdomen': { 'Flexión de tronco': ['Crunch'], 'Elevación de piernas': ['Elevación de piernas'] }
};
const piezaDe = (g, patron) => Object.keys(PIEZAS[g] || {}).find(k => PIEZAS[g][k].includes(patron)) || null;

/* Frases que la app guarda dentro de las notas del ejercicio (así no hace falta tocar la base de datos). */
const NOTA_ULTIMA = 'Solo en la última serie.';
const NOTA_PARCIALES = 'Termina con parciales en estiramiento.';
const notaDescarga = pct => 'Descarga: ' + pct + '% menos de peso.';
// En un ejercicio asistido menos kilos es MÁS difícil: ahí no se pide bajar peso
const esAsistido = name => /asistid/i.test(name || '');
const tieneNota = (notes, frase) => (notes || '').toLowerCase().includes(frase.toLowerCase());
const ponerNota = (notes, frase, si) => {
  const n = (notes || '').split(frase).join(' ').replace(/ {2,}/g, ' ').trim();
  return si ? (n ? n + ' ' : '') + frase : n;
};
const pctDescarga = notes => { const m = /descarga: (\d+)% menos de peso/i.exec(notes || ''); return m ? +m[1] : 0; };

/* Catálogo de series no tradicionales. Fase, nivel, ejercicio y tope de 15% son CRITERIO PRÁCTICO (material de
   Azael, con palabras propias); `estudios` dice qué se ha medido. Para el atleta solo se usa `como`. */
const TECNICAS = {
  rest_pause: {
    label: 'Rest-pause', para: 'Poco tiempo, o una semana fuerte corta.', fases: ['acumulacion', 'mantenimiento'], tipo: 'A', cargas: ['moderada', 'ligera'], ultimo: true,
    cuidado: 'Sube la fatiga rápido. En acumulación déjala a 2 o 3 RIR.',
    estudios: ['Crecimiento parecido a series normales; un estudio halló más solo en muslo.', [['Enes 2021', '10.1139/apnm-2021-0278'], ['Prestes 2019', '10.1519/JSC.0000000000001923']]],
    como: d => 'Haz tu serie normal. Suelta el peso, descansa ' + (d.pausa || 15) + ' segundos y sigue con el mismo peso. Repítelo ' + veces(d.rondas || 2) + '. Si ya no te salen 5 repeticiones, ahí termina.'
  },
  myo_reps: {
    label: 'Myo-reps', para: 'Juntar trabajo en poco tiempo con carga ligera o moderada.', fases: ['acumulacion', 'mantenimiento'], tipo: 'A', cargas: ['moderada', 'ligera'], ultimo: true,
    cuidado: 'Sube la fatiga rápido. En acumulación déjala a 2 o 3 RIR.',
    estudios: ['Mismo músculo y fuerza con cerca de 30% menos volumen de carga, en 22 hombres entrenados.', [['Bradshaw 2026', '10.1519/JSC.0000000000005388']]],
    como: d => 'Haz una primera serie larga. Descansa ' + (d.pausa || 20) + ' segundos y haz una serie cortita de unas 5 repeticiones con el mismo peso. Repítelo ' + veces(d.rondas || 3) + '.'
  },
  cluster: {
    label: 'Cluster', para: 'Conservar técnica y peso cuando el rendimiento cae al final de la acumulación.', fases: ['acumulacion'], tipo: 'M', cargas: ['pesada', 'moderada'], ultimo: false,
    cuidado: 'Alarga la sesión. No la uses como estrategia principal.',
    estudios: ['Crecimiento parecido a igual esfuerzo; solo 10 personas.', [['Vargas-Molina 2025', '10.1007/s00421-025-05712-6']]],
    como: d => 'Parte la serie en ' + ((d.rondas || 2) + 1) + ' bloques con el mismo peso. Descansa ' + (d.pausa || 15) + ' segundos entre cada bloque.'
  },
  dropset: {
    label: 'Drop set', para: 'Poco tiempo, músculos secundarios o terciarios, o molestias con peso alto.', fases: ['acumulacion', 'mantenimiento'], tipo: 'A', cargas: ['moderada', 'ligera'], ultimo: true,
    cuidado: 'Se siente más duro que una serie normal. Va junto a series normales, no solo.',
    estudios: ['Crecimiento parecido en menos tiempo, con más esfuerzo percibido.', [['Sødal 2023', '10.1186/s40798-023-00620-5'], ['Havers 2026', '10.1186/s40798-026-01012-1']]],
    como: d => 'Haz tu serie. Al terminar, baja el peso ' + (d.baja || 20) + '% y sigue sin descansar. Repítelo ' + veces(d.rondas || 2) + '.'
  }
};
const veces = n => n + (+n === 1 ? ' vez' : ' veces');
const PARCIALES_INFO = {
  como: 'Al terminar la serie completa, haz unas repeticiones cortas en la parte donde el músculo está más estirado, sin perder la técnica.',
  para: 'Ejercicios con buen estiramiento, cuando la técnica es buena.',
  estudios: ['Resultado parecido al rango completo: no hay una ventaja clara.', [['Wolf 2025', '10.7717/peerj.18904'], ['Plotkin 2026', '10.1249/MSS.0000000000004183']]]
};
const TOPE_NO_TRADICIONALES = 15; // % de las series de la semana; criterio práctico
// Avisos suaves si la técnica se usa fuera de su lugar. No bloquean nada.
const avisosTecnica = ({ technique, fase, nivel, exerciseId, load }) => {
  const t = TECNICAS[technique];
  if (!t) return [];
  const c = EJ_CLASE[exerciseId];
  return [
    fase && !t.fases.includes(fase) ? 'Se suele usar en ' + t.fases.map(f => ({ acumulacion: 'acumulación', mantenimiento: 'mantenimiento' }[f])).join(' o ') + '; esta semana es de ' + ({ introduccion: 'introducción', descarga: 'descarga', base: 'base', competitivo: 'competencia', mantenimiento: 'mantenimiento', acumulacion: 'acumulación' }[fase] || fase) + '.' : '',
    nivel === 'P' ? 'Está en nivel principiante: casi nunca las necesita.' : '',
    c && c.tipo !== t.tipo ? t.tipo === 'A' ? 'Conviene más en un aislado que en un multiarticular.' : 'Conviene más en un multiarticular que en un aislado.' : '',
    load && !t.cargas.includes(load) ? 'Va mejor con carga ' + t.cargas.join(' o ') + '.' : ''
  ].filter(Boolean);
};
