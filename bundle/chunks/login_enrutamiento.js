/* CORBELLA BALANCE — Login y enrutamiento por rol (Supabase) */

function LoginScreen({
  onLogin
}) {
  const [mode, setMode] = React.useState('login'); // 'login' | 'signup' | 'signup_sent'
  const [signupIntent, setSignupIntent] = React.useState('self_managed'); // 'self_managed' | 'coached_pending'
  const [email, setEmail] = React.useState('');
  const [pass, setPass] = React.useState('');
  const [err, setErr] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const tryLogin = async () => {
    setErr('');
    setLoading(true);
    const {
      error
    } = await window.CB_SUPA.auth.signInWithPassword({
      email: email.trim(),
      password: pass
    });
    setLoading(false);
    if (error) {
      // signInWithPassword mete en el mismo "error" tanto credenciales
      // inválidas como fallas de red (sin señal, tiempo de espera agotado) --
      // mostrar siempre "contraseña incorrecta" confunde a quien SÍ tiene la
      // contraseña correcta pero está en una zona con mala señal.
      const isNetworkIssue = window.supabase && window.supabase.isAuthRetryableFetchError && window.supabase.isAuthRetryableFetchError(error);
      setErr(isNetworkIssue ? 'No se pudo conectar -- revisa tu señal e intenta de nuevo.' : 'Correo o contraseña incorrectos');
    } else onLogin();
  };
  const trySignup = async () => {
    if (!email.trim()) return setErr('Escribe tu correo');
    setErr('');
    setLoading(true);
    try {
      localStorage.setItem('cb_signup_intent', signupIntent);
    } catch (e) {}
    const baseUrl = window.location.href.split('#')[0].split('?')[0];
    const redirectFlag = signupIntent === 'coached_pending' ? 'coached' : 'self';
    const { error } = await window.CB_SUPA.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: baseUrl + '?signup=' + redirectFlag
      }
    });
    setLoading(false);
    if (error) {
      setErr('No se pudo enviar el correo: ' + error.message);
      return;
    }
    setMode('signup_sent');
  };
  if (mode === 'signup_sent') {
    return /*#__PURE__*/React.createElement("div", {
      "data-screen-label": "Registro enviado",
      style: {
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: cbColors.emerald900,
        padding: 20
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: '100%',
        maxWidth: 400,
        background: '#fff',
        borderRadius: 22,
        padding: 32,
        textAlign: 'center',
        boxShadow: '0 24px 64px rgba(0,0,0,0.3)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 40,
        marginBottom: 10
      }
    }, "\uD83D\uDCE9"), /*#__PURE__*/React.createElement("h2", {
      style: {
        margin: '0 0 8px',
        fontSize: 18
      }
    }, "Revisa tu correo"), /*#__PURE__*/React.createElement("p", {
      style: {
        color: cbColors.zinc500,
        fontSize: 13.5,
        lineHeight: 1.5
      }
    }, "Te mandamos un enlace a ", /*#__PURE__*/React.createElement("b", null, email), " para confirmar tu cuenta y entrar — no necesitas contraseña.")));
  }
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Login",
    style: {
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: cbColors.emerald900,
      padding: 20
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: '100%',
      maxWidth: 400
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginBottom: 28
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 56,
      height: 56,
      borderRadius: 18,
      background: cbColors.emerald500,
      color: '#fff',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 800,
      fontSize: 26,
      marginBottom: 14
    }
  }, "C"), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: 0,
      fontSize: 24,
      fontWeight: 800,
      color: '#fff',
      letterSpacing: '-0.02em'
    }
  }, "Corbella Balance"), /*#__PURE__*/React.createElement("div", {
    style: {
      color: cbColors.emerald300,
      fontSize: 13.5,
      marginTop: 4
    }
  }, "Coaching de nutrici\xF3n y entrenamiento")), /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#fff',
      borderRadius: 22,
      padding: 28,
      boxShadow: '0 24px 64px rgba(0,0,0,0.3)'
    }
  }, mode === 'login' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Field, {
    label: "Correo electr\xF3nico"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: email,
    onChange: e => setEmail(e.target.value),
    placeholder: "tu@correo.com",
    autoComplete: "username"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 14
    }
  }), /*#__PURE__*/React.createElement(Field, {
    label: "Contrase\xF1a"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "password",
    value: pass,
    onChange: e => setPass(e.target.value),
    placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",
    autoComplete: "current-password",
    onKeyDown: e => e.key === 'Enter' && tryLogin()
  })), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 18
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    size: "lg",
    onClick: tryLogin,
    disabled: loading,
    style: {
      width: '100%',
      justifyContent: 'center',
      opacity: loading ? 0.7 : 1
    }
  }, loading ? 'Entrando…' : 'Iniciar sesión'))) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Field, {
    label: "Correo electr\xF3nico"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: email,
    onChange: e => setEmail(e.target.value),
    placeholder: "tu@correo.com",
    autoComplete: "username",
    onKeyDown: e => e.key === 'Enter' && trySignup()
  })), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 18
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    size: "lg",
    onClick: trySignup,
    disabled: loading,
    style: {
      width: '100%',
      justifyContent: 'center',
      opacity: loading ? 0.7 : 1
    }
  }, loading ? 'Enviando…' : 'Enviarme mi enlace de acceso')))), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginTop: 16,
      fontSize: 12.5,
      color: cbColors.emerald300
    }
  }, mode === 'login' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setSignupIntent('coached_pending');
      setMode('signup');
      setErr('');
    },
    style: {
      background: 'none',
      border: 'none',
      color: 'inherit',
      cursor: 'pointer',
      fontSize: 'inherit',
      textDecoration: 'underline',
      fontFamily: 'inherit'
    }
  }, "\xBFEres nuevo y quieres coaching personalizado? Reg\xEDstrate aqu\xED")), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setSignupIntent('self_managed');
      setMode('signup');
      setErr('');
    },
    style: {
      background: 'none',
      border: 'none',
      color: 'inherit',
      cursor: 'pointer',
      fontSize: 'inherit',
      textDecoration: 'underline',
      fontFamily: 'inherit'
    }
  }, "\xBFPrefieres armar tu plan sin coach? Reg\xEDstrate aqu\xED")) : /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setMode('login');
      setErr('');
    },
    style: {
      background: 'none',
      border: 'none',
      color: 'inherit',
      cursor: 'pointer',
      fontSize: 'inherit',
      textDecoration: 'underline',
      fontFamily: 'inherit'
    }
  }, "\u2190 Ya tengo cuenta, iniciar sesi\xF3n"))));
}
function LoadingScreen({
  label
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: cbColors.emerald900,
      color: '#fff',
      fontSize: 14
    }
  }, label || 'Cargando…');
}
// ¿El error de una consulta vino de la SESIÓN (token vencido/inválido) o de la RED?
// Solo en el primer caso tiene sentido cerrar sesión. Con mala señal (sobre todo en
// iPhone: "Load failed" / "Failed to fetch") la sesión sigue siendo válida y borrarla
// manda al paciente al login justo cuando no puede conectarse para volver a entrar.
function cbIsAuthError(err) {
  if (!err) return false;
  const status = err.status || err.statusCode;
  const code = String(err.code || '');
  const msg = String(err.message || '').toLowerCase();
  return status === 401 || status === 403 || code === 'PGRST301' || code === 'PGRST303' || msg.includes('jwt') || msg.includes('invalid refresh token') || msg.includes('refresh token not found');
}
// Última red de seguridad: si una pantalla truena al dibujarse, React quita TODA la app y
// queda en blanco. Con esto se ve un mensaje con botón para volver a abrirla.
class CbErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      failed: false
    };
  }
  static getDerivedStateFromError() {
    return {
      failed: true
    };
  }
  componentDidCatch(error) {
    // Se relanza fuera de React para que lo vea el manejador global de errores (caja del coach).
    setTimeout(() => {
      throw error;
    }, 0);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        maxWidth: 320,
        margin: '0 auto',
        paddingTop: 120,
        textAlign: 'center',
        fontSize: 15,
        lineHeight: 1.5
      }
    }, "Algo sali\xF3 mal en esta pantalla. Lo que ya guardaste no se pierde.", /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 18
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        window.location.hash = '';
        window.location.reload();
      },
      style: {
        background: '#10B981',
        color: '#fff',
        border: 'none',
        borderRadius: 12,
        padding: '12px 22px',
        fontSize: 15,
        fontWeight: 600
      }
    }, "Volver al inicio")));
  }
}
function App() {
  const [session, setSession] = React.useState(undefined); // undefined = todavía no se sabe
  const [profile, setProfile] = React.useState(null);
  const [profileLoading, setProfileLoading] = React.useState(false);
  // true = la consulta del perfil falló por mala señal (NO por sesión inválida): se
  // conserva la sesión y se ofrece reintentar, en vez de mandar al login.
  const [profileNetErr, setProfileNetErr] = React.useState(false);
  // El chunk del panel de coach puede haberse saltado en el arranque (ver
  // window.__cbLoadAdminChunks / ADMIN_ONLY_UUIDS en el bootstrap) si la última vez
  // este dispositivo era de un paciente. AdminApp ya existe como global si SÍ se
  // cargó de entrada -- por eso el estado inicial revisa typeof en vez de asumir false.
  const [adminReady, setAdminReady] = React.useState(typeof AdminApp !== 'undefined');
  const [adminFailed, setAdminFailed] = React.useState(false);
  // true = hay una sesión guardada en el teléfono pero venció y no se pudo renovar por falta
  // de señal. No es un cierre de sesión: se ofrece reintentar en vez de pedir contraseña.
  const [sessionNetErr, setSessionNetErr] = React.useState(false);
  // Para qué user.id ya tenemos perfil cargado -- evita que un simple refresh
  // de token (Supabase revalida la sesión SOLO cada vez que la pestaña vuelve
  // a estar visible/en foco, no solo al iniciar sesión real) tire toda la app
  // a "Cargando…" y la vuelva a montar desde cero cada vez que el paciente
  // sale y entra. Solo se recarga el perfil si de verdad cambia el usuario.
  const profileUserIdRef = React.useRef(null);
  const loadProfile = async sess => {
    if (!sess) {
      profileUserIdRef.current = null;
      setProfile(null);
      return;
    }
    setProfileLoading(true);
    setProfileNetErr(false);
    // maybeSingle() en vez de single(): así "no existe perfil todavía" (alguien
    // completando su registro autogestionado por primera vez) no se ve igual que
    // "la consulta falló".
    const fetchProfile = () => window.CB_SUPA.from('profiles').select('full_name, role').eq('id', sess.user.id).maybeSingle();
    let { data, error } = await fetchProfile();
    // true = Supabase confirmó que la sesión ya no existe. Que una consulta sea rechazada no basta:
    // si no se pudo renovar por mala señal, o ya se renovó bien, la sesión sigue siendo válida.
    let sessionGone = false;
    if (error && !cbIsAuthError(error)) {
      // Probable falla de red: un par de reintentos con espera antes de rendirse.
      for (let i = 0; i < 2 && error && !cbIsAuthError(error); i++) {
        await new Promise(r => setTimeout(r, 1500 * (i + 1)));
        ({ data, error } = await fetchProfile());
      }
    }
    if (error && cbIsAuthError(error)) {
      // La sesión de verdad venció: intentamos refrescarla una vez y reintentar.
      const { data: refreshed, error: refreshErr } = await window.CB_SUPA.auth.refreshSession();
      if (refreshed && refreshed.session) {
        const retry = await fetchProfile();
        data = retry.data;
        error = retry.error;
      } else {
        sessionGone = !!refreshErr && cbIsAuthError(refreshErr);
      }
    }
    if (error) {
      setProfileLoading(false);
      setProfile(null);
      if (sessionGone) {
        // Sesión inválida de verdad: ahora sí, de vuelta al login (solo en este celular).
        await window.CB_SUPA.auth.signOut({ scope: 'local' });
      } else {
        // Mala señal o falla pasajera: NO se cierra la sesión. Se muestra pantalla con "Reintentar".
        setProfileNetErr(true);
      }
      return;
    }
    if (!data) {
      // La sesión es válida, pero no existe fila de perfil -- es alguien nuevo
      // completando su registro autogestionado, no un error de conexión.
      profileUserIdRef.current = sess.user.id;
      setProfile({ needsOnboarding: true });
      setProfileLoading(false);
      return;
    }
    // Pista para la PRÓXIMA apertura de este dispositivo: si es paciente, el
    // arranque puede saltarse el panel de coach (ver bootstrap). Nunca afecta esta
    // sesión, solo la velocidad de la siguiente -- si se pierde o queda desfasada
    // (cuenta compartida, cambio de rol) no rompe nada, solo tarda un poco más.
    try { localStorage.setItem('cb_last_role', data.role === 'coach' ? 'coach' : 'patient'); } catch (e) {}
    profileUserIdRef.current = sess.user.id;
    setProfile(data);
    setProfileLoading(false);
  };
  const loadSession = () => window.CB_SUPA.auth.getSession().then(({
    data,
    error
  }) => {
    setSessionNetErr(!data.session && !!error && !!(window.supabase && window.supabase.isAuthRetryableFetchError && window.supabase.isAuthRetryableFetchError(error)));
    setSession(data.session);
    loadProfile(data.session);
  });
  React.useEffect(() => {
    loadSession();
    const {
      data: sub
    } = window.CB_SUPA.auth.onAuthStateChange((_event, sess) => {
      // INITIAL_SESSION sin sesión: lo resuelve loadSession, que sí distingue "no hay sesión"
      // de "no hay señal" (si no, aparecía el login un instante o de plano se quedaba ahí).
      if (_event === 'INITIAL_SESSION' && !sess) return;
      if (sess || _event === 'SIGNED_OUT') setSessionNetErr(false);
      setSession(sess);
      if (!sess) {
        profileUserIdRef.current = null;
        setProfile(null);
        return;
      }
      // Mismo usuario del que ya tenemos perfil: no es un login real, es
      // Supabase revalidando el token (pasa cada vez que la pestaña recupera
      // el foco) -- ignorar, para no tirar la app entera a "Cargando…" de nuevo.
      if (profileUserIdRef.current === sess.user.id) return;
      loadProfile(sess);
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  React.useEffect(() => {
    if (!sessionNetErr && (!profileNetErr || !session)) return;
    // Con la sesión vencida se recarga la página: supabase-js recuerda un rato la renovación que
    // falló y, sin recargar, seguiría contestando "sin conexión" aunque ya haya señal.
    const onBack = () => sessionNetErr ? window.location.reload() : loadProfile(session);
    window.addEventListener('online', onBack);
    return () => window.removeEventListener('online', onBack);
  }, [profileNetErr, sessionNetErr, session]);
  React.useEffect(() => {
    if (profile && profile.role === 'coach' && typeof AdminApp === 'undefined' && !adminReady && !adminFailed) {
      window.__cbLoadAdminChunks().then(() => typeof AdminApp !== 'undefined' ? setAdminReady(true) : setAdminFailed(true));
    }
  }, [profile, adminReady, adminFailed]);
  const logout = () => {
    if (!window.confirm('\u00bfCerrar sesi\u00f3n? Para volver a usar la app tendr\u00e1s que entrar otra vez con tu correo.')) return;
    // 'local' = solo este celular. Sin eso, Supabase cierra la sesión en TODOS los dispositivos.
    window.CB_SUPA.auth.signOut({ scope: 'local' });
  };
  if (session === undefined) return /*#__PURE__*/React.createElement(LoadingScreen, null);
  if (!session && !sessionNetErr) return /*#__PURE__*/React.createElement(LoginScreen, {
    onLogin: () => {}
  });
  if (sessionNetErr && !session || adminFailed || profileNetErr && !profileLoading && !profile) return /*#__PURE__*/React.createElement("div", {
    style: {
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
      padding: 24,
      textAlign: 'center',
      background: cbColors.emerald900,
      color: '#fff',
      fontSize: 14
    }
  }, /*#__PURE__*/React.createElement("div", null, "No se pudo conectar \u2014 revisa tu se\u00f1al. Tu sesi\u00f3n sigue guardada."), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      if (adminFailed) setAdminFailed(false);else if (sessionNetErr) window.location.reload();else loadProfile(session);
    },
    style: {
      padding: '12px 22px',
      borderRadius: 12,
      border: 'none',
      background: '#12b57c',
      color: '#fff',
      fontSize: 15,
      fontWeight: 600
    }
  }, "Reintentar"), sessionNetErr && !session ? null : /*#__PURE__*/React.createElement("button", {
    onClick: logout,
    style: {
      background: 'none',
      border: 'none',
      color: '#9fe3c8',
      textDecoration: 'underline',
      fontSize: 13
    }
  }, "Cerrar sesi\u00f3n"));
  if (profileLoading || !profile) return /*#__PURE__*/React.createElement(LoadingScreen, {
    label: "Cargando tu perfil\u2026"
  });
  if (profile.needsOnboarding) return /*#__PURE__*/React.createElement(SelfSignupOnboarding, {
    authUser: session.user,
    onDone: () => loadProfile(session),
    onLogout: logout
  });
  const user = {
    id: session.user.id,
    name: profile.full_name || session.user.email,
    email: session.user.email,
    avatar: null
  };
  if (profile.role === 'coach') {
    if (!adminReady) return /*#__PURE__*/React.createElement(LoadingScreen, {
      label: "Cargando panel de coach…"
    });
    return /*#__PURE__*/React.createElement(AdminApp, {
      user: user,
      onLogout: logout
    });
  }
  return /*#__PURE__*/React.createElement(ClientApp, {
    user: user,
    onLogout: logout
  });
}
ReactDOM.createRoot(document.getElementById('root')).render(/*#__PURE__*/React.createElement(CbErrorBoundary, null, /*#__PURE__*/React.createElement(App, null)));