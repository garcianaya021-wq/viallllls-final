
(function () {
  function startCECyTOVial() {

    /* CECyTO Vial — frontend conectado a Supabase.
       Sustituye únicamente URL y anon/publishable key.
       NUNCA uses service_role en el navegador. */

    const SUPABASE_URL = "https://swyeampzvecgnrcsajup.supabase.co";
    const SUPABASE_ANON_KEY = "sb_publishable_y90cEoX2PEokH09TvVd2yw_DQvLETEW";

    const SUPABASE_READY =
      SUPABASE_URL.startsWith("https://") &&
      SUPABASE_ANON_KEY.length > 20 &&
      !SUPABASE_URL.includes("PEGA_AQUI") &&
      !SUPABASE_ANON_KEY.includes("PEGA_AQUI");

    const db = SUPABASE_READY && window.supabase?.createClient
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false
          }
        })
      : null;

    let currentUser = null;
    let currentProfile = null;
    let quizIndex = 0;
    let quizAnswers = {};
    let customSafetyTopics = [];

    const titles = {
      dashboard: "Inicio",
      reglamento: "Reglamento vial",
      infracciones: "Infracciones",
      seguridad: "Seguridad vial",
      vehiculos: "Mis vehículos",
      evaluacion: "Academia vial",
      historial: "Mi historial",
      reportes: "Reportar situación",
      estadisticas: "Estadísticas",
      administracion: "Panel administrador"
    };

    const questions = [
      {
        q: "¿Qué debes hacer ante una luz roja del semáforo?",
        a: ["Acelerar para pasar rápido", "Detenerte y respetar la señal", "Tocar el claxon y continuar", "Cambiar de carril"],
        correct: 1,
        why: "La luz roja indica detenerse. Continúa solo cuando la señal lo permita y sea seguro."
      },
      {
        q: "¿Qué debes revisar antes de iniciar un viaje?",
        a: ["Que el vehículo esté en condiciones seguras", "Leer mensajes mientras avanzas", "Ignorar los espejos", "Conducir sin cinturón"],
        correct: 0,
        why: "Una revisión preventiva ayuda a detectar fallas antes de circular."
      },
      {
        q: "¿Qué debes hacer si consumiste alcohol?",
        a: ["Conducir despacio", "Tomar café y conducir", "No conducir y elegir una alternativa segura", "Abrir las ventanas"],
        correct: 2,
        why: "El café y las ventanas abiertas no eliminan los efectos del alcohol."
      },
      {
        q: "¿Qué debes hacer si necesitas usar el teléfono?",
        a: ["Leer mensajes al conducir", "Sostenerlo con una mano", "Grabar videos breves", "Detenerte en un lugar seguro"],
        correct: 3,
        why: "Manipular el teléfono desvía la atención. Detente en un lugar seguro."
      },
      {
        q: "¿Qué debes hacer al acercarte a un cruce peatonal?",
        a: ["Acelerar", "Reducir la velocidad y permitir el paso cuando corresponda", "Usar el claxon para apurar", "No observar los lados"],
        correct: 1,
        why: "Debes proteger a los peatones y respetar la prioridad aplicable."
      },
      {
        q: "¿Para qué sirve el cinturón de seguridad?",
        a: ["Evitar cualquier multa únicamente", "Reducir el riesgo de lesiones en un choque", "Aumentar la velocidad", "Sustituir las bolsas de aire"],
        correct: 1,
        why: "El cinturón ayuda a sujetar a los ocupantes y reduce el riesgo de lesiones."
      },
      {
        q: "¿Qué debes hacer antes de cambiar de carril?",
        a: ["Girar sin avisar", "Revisar espejos, punto ciego y señalizar", "Frenar bruscamente", "Tocar el claxon y moverte"],
        correct: 1,
        why: "Verifica que el espacio esté libre y señaliza con anticipación."
      },
      {
        q: "¿Qué indica una señal preventiva?",
        a: ["Una advertencia sobre un peligro o condición del camino", "Una orden de estacionamiento siempre", "El nombre de una localidad", "El fin de todas las restricciones"],
        correct: 0,
        why: "Las señales preventivas advierten riesgos para que ajustes tu conducción."
      },
      {
        q: "¿Cómo debes conducir cuando llueve?",
        a: ["Aumentar la velocidad", "Mantener la misma distancia corta", "Reducir la velocidad y aumentar la distancia", "Frenar de golpe en cada charco"],
        correct: 2,
        why: "El pavimento mojado reduce la adherencia y aumenta la distancia de frenado."
      },
      {
        q: "¿Qué debes hacer si se aproxima una ambulancia con sirena y luces?",
        a: ["Competir para pasar primero", "Facilitar el paso con precaución", "Seguirla de cerca", "Detenerte en medio del cruce"],
        correct: 1,
        why: "Debes facilitar el paso de los vehículos de emergencia sin generar otro riesgo."
      },
      {
        q: "¿Qué significa conducir a velocidad segura?",
        a: ["Ir siempre al máximo permitido", "Adaptar la velocidad al límite y a las condiciones del entorno", "Circular más rápido de noche", "Conducir igual con lluvia o neblina"],
        correct: 1,
        why: "La velocidad debe considerar señalización, tránsito, clima y visibilidad."
      },
      {
        q: "¿Qué debe hacer un motociclista y su acompañante?",
        a: ["Usar casco de protección adecuado y abrochado", "Usar gorra", "Llevar el casco en el brazo", "Circular sin equipo en trayectos cortos"],
        correct: 0,
        why: "El casco correctamente colocado ayuda a proteger la cabeza."
      },
      {
        q: "¿Qué es un punto ciego?",
        a: ["Una zona que no se observa directamente con los espejos", "Una señal luminosa", "Un espacio exclusivo para peatones", "Una falla del semáforo"],
        correct: 0,
        why: "Antes de maniobrar, revisa los espejos y gira brevemente la cabeza para verificar el punto ciego."
      },
      {
        q: "¿Qué debes hacer al estacionarte?",
        a: ["Obstruir rampas peatonales", "Elegir un lugar permitido sin bloquear accesos ni visibilidad", "Estacionarte en un cruce", "Dejar el vehículo sobre la banqueta"],
        correct: 1,
        why: "Estaciona en lugares permitidos y respeta los espacios peatonales y de emergencia."
      },
      {
        q: "¿Cuál es una conducta responsable como peatón?",
        a: ["Cruzar entre vehículos detenidos sin mirar", "Usar cruces señalizados y observar ambos sentidos", "Caminar por el arroyo vehicular sin necesidad", "Suponer que todos los vehículos se detendrán"],
        correct: 1,
        why: "Utiliza cruces seguros, respeta las señales y verifica que los vehículos se hayan detenido."
      }
    ];

    const demoFaults = [
      {
        nombre: "No respetar el semáforo",
        categoria: "Señalización",
        descripcion: "Ignorar una luz roja puede provocar colisiones y poner en riesgo a peatones y conductores.",
        recomendacion: "Detente ante la luz roja y continúa únicamente cuando la señal lo permita y sea seguro.",
        icon: "🚦"
      },
      {
        nombre: "Usar el teléfono al conducir",
        categoria: "Conducta",
        descripcion: "Manipular el teléfono desvía la atención del camino y aumenta el riesgo de un siniestro.",
        recomendacion: "Si necesitas utilizar el teléfono, detente en un lugar seguro.",
        icon: "📱"
      },
      {
        nombre: "No usar cinturón de seguridad",
        categoria: "Seguridad",
        descripcion: "Viajar sin cinturón aumenta el riesgo de lesiones durante una frenada brusca o colisión.",
        recomendacion: "Colócate el cinturón antes de iniciar el recorrido y verifica que los pasajeros también lo usen.",
        icon: "🦺"
      },
      {
        nombre: "Velocidad inadecuada",
        categoria: "Conducta",
        descripcion: "Circular demasiado rápido para las condiciones del camino reduce el tiempo de reacción.",
        recomendacion: "Respeta los límites y adapta la velocidad al clima, tránsito y visibilidad.",
        icon: "⚠️"
      },
      {
        nombre: "No ceder el paso al peatón",
        categoria: "Seguridad",
        descripcion: "No permitir un cruce seguro puede ocasionar lesiones graves.",
        recomendacion: "Reduce la velocidad en los cruces y permite el paso cuando corresponda.",
        icon: "🚶"
      },
      {
        nombre: "Conducir después de consumir alcohol",
        categoria: "Seguridad",
        descripcion: "El alcohol afecta los reflejos, la coordinación y la capacidad de tomar decisiones.",
        recomendacion: "Si consumes alcohol, no conduzcas. Elige un conductor sobrio o transporte alternativo.",
        icon: "🚫"
      }
    ];

    const $ = id => document.getElementById(id);

    const on = (id, event, handler) => {
      const element = $(id);
      if (element) element.addEventListener(event, handler);
    };

    const show = (element, visible) => {
      if (element) element.classList.toggle("hidden", !visible);
    };

    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));

    const dateText = value => new Date(value).toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    function toast(message, type = "success") {
      const box = $("toast");
      if (!box) return;

      box.textContent = message;
      box.style.background =
        type === "error" ? "#a82e38" :
        type === "warning" ? "#805b00" : "#123e2b";

      box.classList.add("show");
      clearTimeout(window.__toastTimer);

      window.__toastTimer = setTimeout(() => {
        box.classList.remove("show");
      }, 3500);
    }

    function message(id, text, type = "success") {
      const element = $(id);
      if (!element) return;

      element.textContent = text;
      element.className = `form-message ${type === "error" ? "error" : ""}`;
    }

    function showScreen(id) {
      document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.remove("active");
      });

      $(id)?.classList.add("active");
    }

    function clearAuthInputs() {
      ["login-email", "login-password", "register-name", "register-email", "register-password", "register-confirm", "admin-login-email", "admin-login-password"]
        .forEach(id => {
          const field = $(id);
          if (field) {
            field.value = "";
            if (id === "login-email" || id === "login-password") {
              field.setAttribute("readonly", "readonly");
            }
          }
        });
      message("auth-message", "");
    }

    // Evita que el navegador rellene automáticamente las credenciales al abrir.
    ["login-email", "login-password"].forEach(id => {
      const field = $(id);
      if (field) field.addEventListener("focus", () => field.removeAttribute("readonly"));
    });

    function setAuthMode(mode) {
      const register = mode === "register";
      const admin = mode === "admin";
      show($("form-login"), !register && !admin);
      show($("form-register"), register);
      show($("form-admin-login"), admin);
      show($("user-auth-tabs"), !admin);

      document.querySelectorAll("[data-auth-tab]").forEach(button => {
        button.classList.toggle("active", button.dataset.authTab === mode);
      });

      if ($("auth-heading")) {
        $("auth-heading").textContent = admin ? "Acceso administrador" : (register ? "Crear una cuenta" : "Bienvenido");
      }
      if ($("auth-subtitle")) {
        $("auth-subtitle").textContent = admin
          ? "Ingresa con el Gmail autorizado para administrar CECyTO Vial."
          : (register ? "Regístrate para guardar tus vehículos y evaluaciones." : "Inicia sesión para continuar.");
      }
      message("auth-message", "");
    }

    function openView(name) {
      if (!titles[name]) return;

      if (name === "administracion" && currentProfile?.role !== "admin") {
        toast("No tienes permiso para acceder.", "error");
        return;
      }

      document.querySelectorAll(".app-view").forEach(view => {
        view.classList.remove("active");
      });

      const view = $("view-" + name);
      if (!view) return;

      view.classList.add("active");
      view.scrollTop = 0;

      if ($("current-view-title")) {
        $("current-view-title").textContent = titles[name];
      }

      document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle("active", button.dataset.view === name);
      });

      $("sidebar")?.classList.remove("open");
      $("sidebar-backdrop")?.classList.remove("show");

      if (name === "reglamento") loadRules();
      if (name === "infracciones") loadFaults();
      if (name === "seguridad") { renderSafetyCatalog(); loadPublishedSafetyTopics(); }
      if (name === "vehiculos") loadVehicles();
      if (name === "evaluacion") renderQuiz();
      if (name === "historial") loadHistory();
      if (name === "reportes") loadMyReports();
      if (name === "estadisticas") loadStats();
      if (name === "administracion") loadAdmin();
    }

    function enterApplication() {
      const full = currentProfile?.full_name || currentUser?.email || "Usuario";

      if ($("top-user-name")) $("top-user-name").textContent = full;
      if ($("welcome-name")) $("welcome-name").textContent = full.trim().split(/\s+/)[0];
      if ($("sidebar-user-name")) $("sidebar-user-name").textContent = full;
      if ($("user-avatar")) $("user-avatar").textContent = (full.trim()[0] || "U").toUpperCase();

      const admin = currentProfile?.role === "admin";

      if ($("top-user-role")) {
        $("top-user-role").textContent = admin ? "ADMINISTRADOR" : "USUARIO";
      }

      if ($("sidebar-user-role")) {
        $("sidebar-user-role").textContent = admin ? "ADMINISTRADOR" : "USUARIO";
      }

      show($("admin-nav"), admin);
      showScreen("screen-app");
      openView("dashboard");
      loadDashboard();
    }

    async function loadProfile() {
      if (!db || !currentUser) {
        throw new Error("No hay sesión activa.");
      }

      const { data, error } = await db
        .from("profiles")
        .select("id,full_name,role")
        .eq("id", currentUser.id)
        .single();

      if (error) throw error;
      currentProfile = data;
    }

    
/* NAVEGACIÓN Y ACCESO */

  // Botón COMENZAR
  on("btn-start", "click", () => {
    clearAuthInputs();
    showScreen("screen-auth");
    setAuthMode("login");
  });

  on("btn-admin-access", "click", () => {
    clearAuthInputs();
    showScreen("screen-auth");
    setAuthMode("admin");
  });
  on("btn-back-user-login", "click", () => {
    $("form-admin-login")?.reset();
    setAuthMode("login");
  });

  // Volver a portada
  on("btn-back-cover", "click", () => {
    clearAuthInputs();
    showScreen("screen-cover");
  });

  // Cambiar entre iniciar sesión y crear cuenta
  document.querySelectorAll("[data-auth-tab]").forEach(button => {
    button.addEventListener("click", () => {
      setAuthMode(button.dataset.authTab);
    });
  });

  // CREAR CUENTA SIN CONFIRMACIÓN DE CORREO
  on("form-register", "submit", async event => {
    event.preventDefault();

    if (!db) {
      return message(
        "auth-message",
        "Configura Supabase en app.js antes de registrar usuarios.",
        "error"
      );
    }

    const name = $("register-name")?.value.trim() || "";
    const email = $("register-email")?.value.trim().toLowerCase() || "";
    const password = $("register-password")?.value || "";
    const confirm = $("register-confirm")?.value || "";

    if (!name) {
      return message("auth-message", "Escribe tu nombre completo.", "error");
    }

    if (!email) {
      return message("auth-message", "Escribe tu correo electrónico.", "error");
    }

    if (password !== confirm) {
      return message("auth-message", "Las contraseñas no coinciden.", "error");
    }

    if (password.length < 8) {
      return message("auth-message", "La contraseña debe tener al menos 8 caracteres.", "error");
    }

    try {
      const { data, error } = await db.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name
          }
        }
      });

      if (error) throw error;

      // Si Supabase no devuelve sesión, no continuar como si hubiera iniciado sesión.
      if (!data.session || !data.user) {
        return message(
          "auth-message",
          "La cuenta se creó, pero Supabase no inició sesión. Verifica que Confirm email esté desactivado en Supabase.",
          "error"
        );
      }

      currentUser = data.user;

      // Cargar perfil guardado en la base de datos
      await loadProfile();
      if (currentProfile?.role === "admin") {
        await db.auth.signOut();
        currentUser = null;
        currentProfile = null;
        return message("auth-message", "Esta cuenta está reservada para administración. Entra desde el acceso de administrador.", "error");
      }

      // Entrar directamente a la aplicación
      enterApplication();

      $("form-register")?.reset();

      toast("¡Cuenta creada correctamente!");

    } catch (err) {
      console.error("Error al crear cuenta:", err);

      message(
        "auth-message",
        err.message || "No fue posible crear la cuenta.",
        "error"
      );
    }
  });

  
  // INICIAR SESIÓN
  on("form-login", "submit", async event => {
    event.preventDefault();

    const email = $("login-email")?.value.trim().toLowerCase() || "";
    const password = $("login-password")?.value || "";

    // Validar campos vacíos
    if (!email) {
      return message(
        "auth-message",
        "Por favor, ingresa tu correo electrónico.",
        "error"
      );
    }

    // Validar formato del correo
    const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formatoCorreo.test(email)) {
      return message(
        "auth-message",
        "El correo electrónico no tiene un formato válido.",
        "error"
      );
    }

    if (!password) {
      return message(
        "auth-message",
        "Por favor, ingresa tu contraseña.",
        "error"
      );
    }

    if (!db) {
      return message(
        "auth-message",
        "No se pudo conectar con el sistema. Contacta al administrador.",
        "error"
      );
    }

    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: email,
        password: password
      });

      if (error) throw error;

      currentUser = data.user;

      await loadProfile();
      if (currentProfile?.role === "admin") {
        await db.auth.signOut();
        currentUser = null;
        currentProfile = null;
        return message("auth-message", "Esta cuenta tiene permisos administrativos. Utiliza el acceso de administrador.", "error");
      }

      enterApplication();

      $("form-login")?.reset();

    } catch (err) {
      console.error("Error al iniciar sesión:", err);

      let mensajeError = "No fue posible iniciar sesión. Inténtalo nuevamente.";

      const codigo = err.code || "";
      const texto = (err.message || "").toLowerCase();

      if (
        codigo === "invalid_credentials" ||
        texto.includes("invalid login credentials")
      ) {
        mensajeError = "El correo electrónico o la contraseña son incorrectos. Verifica tus datos.";
      }

      else if (
        codigo === "email_not_confirmed" ||
        texto.includes("email not confirmed")
      ) {
        mensajeError = "Tu correo electrónico aún no está confirmado. Revisa tu bandeja de entrada.";
      }

      else if (
        err.status === 429 ||
        texto.includes("rate limit") ||
        texto.includes("too many requests")
      ) {
        mensajeError = "Has realizado demasiados intentos. Espera unos minutos antes de volver a intentarlo.";
      }

      else if (
        texto.includes("failed to fetch") ||
        texto.includes("network") ||
        texto.includes("fetch failed")
      ) {
        mensajeError = "No se pudo conectar con el servidor. Revisa tu conexión a internet.";
      }

      message(
        "auth-message",
        mensajeError,
        "error"
      );
    }
  });


  // ACCESO EXCLUSIVO DE ADMINISTRADOR
  on("form-admin-login", "submit", async event => {
    event.preventDefault();
    const email = $("admin-login-email")?.value.trim().toLowerCase() || "";
    const password = $("admin-login-password")?.value || "";
    if (!email || !/^[^\s@]+@gmail\.com$/i.test(email)) {
      return message("auth-message", "Ingresa el Gmail autorizado (debe terminar en @gmail.com).", "error");
    }
    if (!password) return message("auth-message", "Escribe la contraseña de administrador.", "error");
    if (!db) return message("auth-message", "No se pudo conectar con Supabase. Revisa la configuración.", "error");
    try {
      const { data, error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      currentUser = data.user;
      await loadProfile();
      if (currentProfile?.role !== "admin") {
        await db.auth.signOut();
        currentUser = null;
        currentProfile = null;
        return message("auth-message", "Este Gmail no está autorizado como administrador. Solicita que se agregue a admin_allowlist en Supabase.", "error");
      }
      $("form-admin-login")?.reset();
      enterApplication();
      openView("administracion");
      toast("Acceso administrativo autorizado.");
    } catch (err) {
      console.error("Error de acceso administrativo:", err);
      message("auth-message", "No fue posible entrar. Verifica el Gmail y la contraseña.", "error");
    }
  });

  // CERRAR SESIÓN
  on("btn-logout", "click", async () => {
    if (!confirm("¿Deseas cerrar tu sesión?")) return;

    if (db) {
      const { error } = await db.auth.signOut();

      if (error) {
        toast(error.message, "error");
        return;
      }
    }

    currentUser = null;
    currentProfile = null;

    $("form-login")?.reset();
    $("form-register")?.reset();
    clearAuthInputs();

    showScreen("screen-cover");

    toast("Sesión cerrada.");
  });

  // NAVEGACIÓN ENTRE MÓDULOS
  document.querySelectorAll("[data-view]").forEach(button => {
    button.addEventListener("click", () => {
      openView(button.dataset.view);
    });
  });

  document.querySelectorAll("[data-open-view]").forEach(button => {
    button.addEventListener("click", () => {
      openView(button.dataset.openView);
    });
  });

  // MENÚ PARA CELULARES
  on("mobile-menu", "click", () => {
    $("sidebar")?.classList.toggle("open");
    $("sidebar-backdrop")?.classList.toggle("show");
  });

  on("sidebar-backdrop", "click", () => {
    $("sidebar")?.classList.remove("open");
    $("sidebar-backdrop")?.classList.remove("show");
  });


    /* PANEL PRINCIPAL */

    async function loadDashboard() {
      if (!db || !currentUser) return;

      const [vehicles, results] = await Promise.all([
        db.from("vehiculos").select("id", { count: "exact", head: true }).eq("user_id", currentUser.id),
        db.from("resultados").select("porcentaje", { count: "exact" }).eq("user_id", currentUser.id)
      ]);

      if ($("dash-vehicles")) {
        $("dash-vehicles").textContent = vehicles.error ? "—" : vehicles.count ?? 0;
      }

      if ($("dash-quizzes")) {
        $("dash-quizzes").textContent = results.error ? "—" : results.count ?? 0;
      }

      const best = (results.data || []).reduce((max, result) => {
        return Math.max(max, result.porcentaje || 0);
      }, 0);

      if ($("dash-best-score")) {
        $("dash-best-score").textContent = results.error
          ? "—"
          : (results.data?.length ? best + "%" : "—");
      }
    }

    /* REGLAMENTO VIAL */

    let allRules = [];

    async function loadRules() {
      const list = $("rules-list");
      if (!list) return;

      const localRules = window.CECYTO_VIAL_DATA?.reglamento || [];
      let databaseRules = [];

      if (db && currentUser) {
        const { data, error } = await db
          .from("reglamento")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200);

        if (error) {
          console.error("No se pudieron cargar artículos adicionales:", error);
          message("rules-status", "Se muestra el catálogo educativo. No se pudieron cargar artículos adicionales: " + error.message, "warning");
        } else {
          databaseRules = data || [];
          message("rules-status", "Catálogo educativo disponible. Los artículos administrativos se agregan al final.", "success");
        }
      }

      allRules = [...localRules, ...databaseRules];
      populateCategories("rule-category", allRules);
      filterRules();

      const count = $("rules-count");
      if (count) count.textContent = `${allRules.length} temas disponibles`;
    }

    function populateCategories(id, rows) {
      const select = $(id);
      if (!select) return;

      const current = select.value;
      const categories = [...new Set(rows.map(row => row.categoria).filter(Boolean))];

      select.innerHTML =
        '<option value="">Todas las categorías</option>' +
        categories.map(category => {
          return `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`;
        }).join("");

      select.value = current;
    }

    function filterRules() {
      const search = $("rule-search");
      const category = $("rule-category");
      const list = $("rules-list");
      if (!search || !category || !list) return;

      const q = search.value.trim().toLowerCase();
      const cat = category.value;

      const rows = allRules.filter(rule => {
        const searchable = [
          rule.titulo, rule.articulo, rule.contenido, rule.explicacion,
          rule.aplicacion, rule.como_aplicarlo, rule.error_comun,
          rule.texto_referencia, rule.palabras_clave
        ].join(" ").toLowerCase();
        return (!cat || rule.categoria === cat) && (!q || searchable.includes(q));
      });

      list.innerHTML = rows.length
        ? rows.map(rule => `
          <article class="record-card law-card">
            <div class="catalog-image-wrap">
              <img class="catalog-image" src="${escapeHTML(rule.imagen || "imagenes/reglamento/pendiente.jpg")}"
                   alt="${escapeHTML(rule.titulo)}"
                   loading="lazy"
                   onerror="this.hidden=true;this.nextElementSibling.hidden=false">
              <div class="image-placeholder" hidden>
                <span>IMAGEN PENDIENTE</span>
                <small>${escapeHTML(rule.archivo_imagen || "Agrega la imagen JPG indicada en INSTRUCCIONES_IMAGENES.txt")}</small>
              </div>
            </div>
            <div class="law-card-top">
              <small>${escapeHTML(rule.categoria || "General")} · ${escapeHTML(rule.articulo || "Referencia educativa")}</small>
              <span class="law-tag">Material educativo</span>
            </div>
            <h3>${escapeHTML(rule.titulo)}</h3>
            <p>${escapeHTML(rule.contenido)}</p>
            <details class="law-details law-details-expanded">
              <summary>Leer explicación completa, ejemplo y fundamento</summary>
              <div class="law-explanation-content">
                <section><h4>¿Qué significa esta regla?</h4><p>${escapeHTML(rule.explicacion || rule.contenido)}</p></section>
                <section><h4>¿Cómo aplicarla?</h4><p>${escapeHTML(rule.como_aplicarlo || rule.aplicacion)}</p></section>
                <section><h4>Ejemplo cotidiano</h4><p>${escapeHTML(rule.aplicacion || "Actúa con precaución y respeta las señales del lugar.")}</p></section>
                <section class="law-common-error"><h4>Error que debes evitar</h4><p>${escapeHTML(rule.error_comun || "No confundas una recomendación preventiva con una obligación legal.")}</p></section>
                ${rule.texto_referencia ? `<section class="law-source-text"><h4>Texto relacionado del documento</h4><p>${escapeHTML(rule.texto_referencia)}</p></section>` : ""}
                <p class="law-legal-note">${escapeHTML(rule.nota_legal || "Consulta siempre el documento oficial vigente.")}</p>
              </div>
            </details>
            ${rule.fuente ? `<p class="record-source">Fundamento: ${escapeHTML(rule.fuente)}</p>` : ""}
            ${rule.fuente_url ? `<a href="${escapeHTML(rule.fuente_url)}" target="_blank" rel="noopener noreferrer">Consultar documento oficial ↗</a>` : ""}
          </article>
        `).join("")
        : '<div class="empty-state">No encontramos temas con esos filtros. Prueba otra palabra o selecciona “Todas las categorías”.</div>';

      const count = $("rules-count");
      if (count) count.textContent = `${rows.length} de ${allRules.length} temas`;
    }

    on("rule-search", "input", filterRules);
    on("rule-category", "change", filterRules);

    /* INFRACCIONES */

    let allFaults = [];

    async function loadFaults() {
      const localFaults = window.CECYTO_CATALOGOS?.infracciones || demoFaults;
      let databaseFaults = [];

      if (db && currentUser) {
        const { data, error } = await db
          .from("faltas_viales")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200);

        if (error) {
          console.error("No se pudieron consultar infracciones adicionales:", error);
        } else {
          databaseFaults = data || [];
        }
      }

      allFaults = [...localFaults, ...databaseFaults];
      populateCategories("fault-category", allFaults);
      renderFaults();
    }

    function renderFaults() {
      const search = $("fault-search");
      const category = $("fault-category");
      const list = $("faults-list");

      if (!search || !category || !list) return;

      const q = search.value.trim().toLowerCase();
      const cat = category.value;

      const rows = allFaults.filter(fault => {
        return (!cat || fault.categoria === cat) &&
          (!q || `${fault.nombre} ${fault.descripcion} ${fault.categoria} ${fault.recomendacion}`.toLowerCase().includes(q));
      });

      const count = $("fault-count");
      if (count) count.textContent = `${rows.length} de ${allFaults.length} infracciones`;

      list.innerHTML = rows.length
        ? rows.map(fault => `
          <article class="record-card image-catalog-card">
            <div class="catalog-image-wrap">
              <img class="catalog-image" src="${escapeHTML(fault.imagen || "imagenes/infracciones/pendiente.jpg")}"
                   alt="${escapeHTML(fault.nombre)}" loading="lazy"
                   onerror="this.hidden=true;this.nextElementSibling.hidden=false">
              <div class="image-placeholder" hidden>
                <span>IMAGEN PENDIENTE</span>
                <small>${escapeHTML(fault.archivo_imagen || "Agrega el JPG indicado en INSTRUCCIONES_IMAGENES.txt")}</small>
              </div>
            </div>
            <small>${escapeHTML(fault.categoria || "GENERAL")}</small>
            <h3>${escapeHTML(fault.nombre)}</h3>
            <p>${escapeHTML(fault.descripcion)}</p>
            <details class="law-details">
              <summary>Ver explicación completa, fundamento y prevención</summary>
              <p><b>¿En qué consiste?</b> ${escapeHTML(fault.explicacion || fault.descripcion)}</p>
              <p><b>Ejemplo:</b> ${escapeHTML(fault.ejemplo || fault.contexto || "")}</p>
              <p><b>Riesgos y consecuencias:</b> ${escapeHTML(fault.consecuencias || "Puede poner en riesgo a las personas usuarias de la vía.")}</p>
              <p><b>Error frecuente:</b> ${escapeHTML(fault.error_comun || "Minimizar el riesgo o no revisar las condiciones de circulación.")}</p>
              <p><b>Cómo prevenirlo:</b> ${escapeHTML(fault.como_prevenir || fault.recomendacion)}</p>
              <p><b>Tipo de ficha:</b> ${escapeHTML(fault.tipo_ficha || "Material educativo")}</p>
              <p><b>Fundamento o referencia:</b> ${escapeHTML(fault.fundamento || "Consultar la normativa vigente aplicable.")}</p>
              <p><b>Nota:</b> ${escapeHTML(fault.nota_legal || "Verifica la disposición oficial vigente.")}</p>
              ${fault.fuente_url ? `<a href="${escapeHTML(fault.fuente_url)}" target="_blank" rel="noopener noreferrer">Consultar fuente oficial ↗</a>` : ""}
            </details>
          </article>
        `).join("")
        : '<div class="empty-state">No se encontraron infracciones. Prueba con otra palabra o categoría.</div>';
    }

    on("fault-search", "input", renderFaults);
    on("fault-category", "change", renderFaults);

    function renderSafetyCatalog() {
      const host = $("safety-catalog");
      if (!host) return;

      const baseItems = window.CECYTO_CATALOGOS?.seguridad || [];
      const items = [...baseItems, ...customSafetyTopics];
      if ($("safety-category") && !$("safety-category").dataset.ready) {
        populateCategories("safety-category", items.map(item => ({categoria:item.categoria})));
        $("safety-category").dataset.ready = "true";
      }
      const search = $("safety-search");
      const category = $("safety-category");
      const q = (search?.value || "").trim().toLowerCase();
      const cat = category?.value || "";

      const rows = items.filter(item =>
        (!cat || item.categoria === cat) &&
        (!q || `${item.titulo} ${item.categoria} ${item.descripcion} ${item.recomendacion}`.toLowerCase().includes(q))
      );

      host.innerHTML = rows.map(item => `
        <article class="record-card image-catalog-card">
          <div class="catalog-image-wrap">
            <img class="catalog-image" src="${escapeHTML(item.imagen || "")}" alt="${escapeHTML(item.titulo)}"
                 loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false">
            <div class="image-placeholder" hidden>
              <span>IMAGEN PENDIENTE</span><small>${escapeHTML(item.archivo_imagen)}</small>
            </div>
          </div>
          <small>${escapeHTML(item.categoria)}</small>
          <h3>${escapeHTML(item.titulo)}</h3>
          <p>${escapeHTML(item.descripcion)}</p>
          <details class="law-details"><summary>Ver explicación completa y recomendaciones</summary>
            <p><b>¿En qué consiste?</b> ${escapeHTML(item.explicacion || item.descripcion)}</p>
            <p><b>Ejemplo práctico:</b> ${escapeHTML(item.ejemplo || item.contexto || "")}</p>
            <p><b>¿Por qué es importante?</b> ${escapeHTML(item.beneficios || "Contribuye a prevenir riesgos y proteger a las personas usuarias de la vía.")}</p>
            <p><b>Error frecuente:</b> ${escapeHTML(item.error_comun || "Descuidar esta medida por considerar que el trayecto es corto o sencillo.")}</p>
            <p><b>Qué puedes hacer:</b> ${escapeHTML(item.pasos_practicos || item.recomendacion)}</p>
            <p><b>Fundamento o referencia:</b> ${escapeHTML(item.fundamento || "Orientación preventiva.")}</p>
            <p><b>Nota:</b> ${escapeHTML(item.nota_legal || "Material educativo de prevención.")}</p>
            ${item.fuente_url ? `<a href="${escapeHTML(item.fuente_url)}" target="_blank" rel="noopener noreferrer">Consultar fuente oficial ↗</a>` : ""}
          </details>
        </article>
      `).join("") || '<div class="empty-state">No se encontraron temas. Cambia la búsqueda o la categoría.</div>';

      const count = $("safety-count");
      if (count) count.textContent = `${rows.length} de ${items.length} temas`;
    }

    on("safety-search", "input", renderSafetyCatalog);
    on("safety-category", "change", renderSafetyCatalog);

    /* VEHÍCULOS */

    
    on("vehicle-form", "submit", async event => {
      event.preventDefault();

      // Guardar referencias ANTES de ejecutar cualquier await.
      const form = event.currentTarget;

      if (!db || !currentUser) {
        return message(
          "vehicle-message",
          "Necesitas iniciar sesión y conectarte a Supabase.",
          "error"
        );
      }

      const values = Object.fromEntries(new FormData(form).entries());

      values.user_id = currentUser.id;
      values.anio = Number(values.anio);
      values.placas = (values.placas || "").trim().toUpperCase();

      const submitButton = form.querySelector('button[type="submit"]');

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "GUARDANDO...";
      }

      try {
        // Guardar el vehículo en Supabase.
        const { data: savedVehicle, error } = await db
          .from("vehiculos")
          .insert(values)
          .select("*")
          .single();

        if (error) throw error;

        // El formulario se conserva mediante la referencia guardada.
        form.reset();

        // Confirmación visible.
        message(
          "vehicle-message",
          "¡Vehículo registrado correctamente! Ya aparece en tu lista.",
          "success"
        );

        toast("Vehículo guardado correctamente.");

        // Actualizar inmediatamente la lista.
        await loadVehicles();

        // Actualizar los indicadores sin recargar la página.
        loadDashboard().catch(console.error);
        loadStats().catch(console.error);

      } catch (error) {
        console.error("Error al guardar vehículo:", error);

        message(
          "vehicle-message",
          "No se pudo guardar el vehículo: " + error.message,
          "error"
        );

      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = "GUARDAR VEHÍCULO →";
        }
      }
    });


    function prependVehicleToList(vehicle) {
      const list = $("vehicles-list");
      if (!list || !vehicle) return;
      const row = document.createElement("div");
      row.className = "vehicle-record";
      row.innerHTML = `
        <span>🚘</span>
        <div>
          <b>${escapeHTML(vehicle.marca)} ${escapeHTML(vehicle.modelo)} · ${vehicle.anio}</b>
          <small>Placas: ${escapeHTML(vehicle.placas)} · ${escapeHTML(vehicle.color || "Color no indicado")} · ${escapeHTML(vehicle.tipo)}</small>
        </div>
        <button class="mini-delete" data-delete-vehicle="${escapeHTML(vehicle.id)}" type="button">Eliminar</button>
      `;
      list.prepend(row);
    }

    async function loadVehicles() {
      const list = $("vehicles-list");
      if (!list) return;

      if (!db || !currentUser) {
        list.innerHTML = '<div class="empty-state">Conecta Supabase para consultar tus vehículos.</div>';
        return;
      }

      const { data, error } = await db
        .from("vehiculos")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false });

      if (error) {
        list.innerHTML = `<div class="empty-state">${escapeHTML(error.message)}</div>`;
        return;
      }

      list.innerHTML = data.length
        ? data.map(vehicle => `
          <div class="vehicle-record">
            <span>🚘</span>
            <div>
              <b>${escapeHTML(vehicle.marca)} ${escapeHTML(vehicle.modelo)} · ${vehicle.anio}</b>
              <small>Placas: ${escapeHTML(vehicle.placas)} · ${escapeHTML(vehicle.color || "Color no indicado")} · ${escapeHTML(vehicle.tipo)}</small>
            </div>
            <button class="mini-delete" data-delete-vehicle="${vehicle.id}" type="button">Eliminar</button>
          </div>
        `).join("")
        : '<div class="empty-state">Todavía no tienes vehículos registrados.</div>';
    }

    on("vehicles-list", "click", async event => {
      const button = event.target.closest("[data-delete-vehicle]");
      if (!button || !db || !currentUser) return;

      if (!confirm("¿Eliminar este vehículo?")) return;

      const { error } = await db
        .from("vehiculos")
        .delete()
        .eq("id", button.dataset.deleteVehicle)
        .eq("user_id", currentUser.id);

      if (error) {
        toast(error.message, "error");
      } else {
        toast("Vehículo eliminado.");
        loadVehicles();
        loadDashboard();
        loadStats();
      }
    });

    /* ACADEMIA VIAL */

    function renderQuiz() {
      const content = $("quiz-content");
      if (!content) return;

      const q = questions[quizIndex];
      const completed = Object.keys(quizAnswers).length;

      if ($("quiz-counter")) $("quiz-counter").textContent = `${quizIndex + 1}/${questions.length}`;
      if ($("quiz-step")) $("quiz-step").textContent = `PREGUNTA ${quizIndex + 1} DE ${questions.length}`;
      if ($("quiz-progress-text")) $("quiz-progress-text").textContent = `${Math.round(completed / questions.length * 100)}% CONTESTADO`;
      if ($("quiz-progress")) $("quiz-progress").style.width = `${completed / questions.length * 100}%`;

      content.innerHTML =
        `<h3 class="question-title">${quizIndex + 1}. ${escapeHTML(q.q)}</h3>` +
        q.a.map((answer, index) => `
          <label class="answer-option">
            <input type="radio" name="quiz-answer" value="${index}" ${quizAnswers[quizIndex] === index ? "checked" : ""}>
            ${escapeHTML(answer)}
          </label>
        `).join("");

      if ($("quiz-prev")) $("quiz-prev").disabled = quizIndex === 0;
      if ($("quiz-next")) {
        $("quiz-next").disabled = false;
        $("quiz-next").textContent = quizIndex === questions.length - 1
          ? "Finalizar evaluación"
          : "Siguiente →";
      }

      message("quiz-feedback", "");
    }

    on("quiz-content", "change", event => {
      if (event.target.name !== "quiz-answer") return;

      quizAnswers[quizIndex] = Number(event.target.value);
      const q = questions[quizIndex];

      message(
        "quiz-feedback",
        quizAnswers[quizIndex] === q.correct
          ? "¡Correcto! " + q.why
          : "Respuesta registrada. " + q.why
      );
    });

    on("quiz-prev", "click", () => {
      quizIndex = Math.max(0, quizIndex - 1);
      renderQuiz();
    });

    on("quiz-next", "click", async () => {
      if (quizAnswers[quizIndex] === undefined) {
        return message("quiz-feedback", "Selecciona una respuesta para continuar.", "error");
      }

      if (quizIndex < questions.length - 1) {
        quizIndex++;
        renderQuiz();
        return;
      }

      const score = questions.reduce((sum, question, index) => {
        return sum + (quizAnswers[index] === question.correct ? 1 : 0);
      }, 0);

      const percent = Math.round(score / questions.length * 100);

      $("quiz-content").innerHTML = `
        <div class="quiz-result">
          <div style="font-size:48px">🏁</div>
          <h3>¡Evaluación terminada!</h3>
          <p>Obtuviste ${score} de ${questions.length} respuestas correctas.</p>
          <h2>${percent}%</h2>
          <p>${percent >= 80 ? "¡Excelente trabajo!" : percent >= 60 ? "¡Buen esfuerzo! Sigue practicando." : "Repasa los temas y vuelve a intentarlo."}</p>
          <button id="quiz-retry" class="btn-secondary" type="button">Volver a intentar</button>
        </div>
      `;

      if ($("quiz-next")) $("quiz-next").disabled = true;
      if ($("quiz-prev")) $("quiz-prev").disabled = true;

      if (db && currentUser) {
        const { error } = await db.from("resultados").insert({
          user_id: currentUser.id,
          aciertos: score,
          total_preguntas: questions.length,
          porcentaje: percent
        });

        if (error) {
          toast("No se guardó el resultado: " + error.message, "error");
        } else {
          toast("Resultado guardado en tu historial.");
        }
      }

      on("quiz-retry", "click", () => {
        quizIndex = 0;
        quizAnswers = {};
        renderQuiz();
      });

      await loadDashboard();
      await loadHistory();
      await loadStats();
    });

    /* HISTORIAL */

    async function loadHistory() {
      if (!db || !currentUser) return;

      const [results, reports] = await Promise.all([
        db.from("resultados").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }).limit(50),
        db.from("reportes").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }).limit(50)
      ]);

      if ($("history-quizzes")) {
        $("history-quizzes").innerHTML = results.error
          ? '<div class="empty-state">No se pudo consultar el historial.</div>'
          : (results.data.length
            ? results.data.map(result => `
              <div class="history-record">
                <div>
                  <b>Evaluación de seguridad vial</b>
                  <small>${dateText(result.created_at)} · ${result.aciertos}/${result.total_preguntas} aciertos</small>
                </div>
                <strong>${result.porcentaje}%</strong>
              </div>
            `).join("")
            : '<div class="empty-state">Todavía no has realizado evaluaciones.</div>');
      }

      if ($("history-reports")) {
        $("history-reports").innerHTML = reports.error
          ? '<div class="empty-state">No se pudo consultar el historial.</div>'
          : (reports.data.length
            ? reports.data.map(report => `
              <div class="history-record">
                <div>
                  <b>${escapeHTML(report.tipo)}</b>
                  <small>${escapeHTML(report.localidad)} · ${dateText(report.created_at)}</small>
                </div>
                <strong>${escapeHTML(report.estado)}</strong>
              </div>
            `).join("")
            : '<div class="empty-state">Todavía no has enviado reportes.</div>');
      }
    }

    /* REPORTES */

    async function loadMyReports() {
      const list = $("my-reports-list");
      if (!list) return;
      if (!db || !currentUser) {
        list.innerHTML = '<div class="empty-state">Inicia sesión para consultar tus reportes.</div>';
        return;
      }

      const { data, error } = await db
        .from("reportes")
        .select("id,tipo,localidad,descripcion,fecha_evento,estado,created_at")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) {
        list.innerHTML = `<div class="empty-state">No se pudieron cargar tus reportes: ${escapeHTML(error.message)}</div>`;
        return;
      }

      list.innerHTML = data?.length ? data.map(report => `
        <article class="my-report-card">
          <div><b>${escapeHTML(report.tipo)}</b><span class="report-status">${escapeHTML(report.estado || "Recibido")}</span></div>
          <p>${escapeHTML(report.descripcion)}</p>
          <small>${escapeHTML(report.localidad)} · ${dateText(report.created_at)}</small>
        </article>
      `).join("") : '<div class="empty-state">Todavía no has enviado reportes. Puedes crear el primero con el formulario.</div>';
    }

    on("report-form", "submit", async event => {
      event.preventDefault();

      if (!db || !currentUser) {
        return message("report-message", "Inicia sesión y conecta Supabase para enviar el reporte.", "error");
      }

      const form = event.currentTarget;
      const button = form.querySelector('button[type="submit"]');
      const values = Object.fromEntries(new FormData(form).entries());
      values.user_id = currentUser.id;
      if (!values.fecha_evento) delete values.fecha_evento;

      if (button) { button.disabled = true; button.textContent = "ENVIANDO..."; }

      try {
        const { data: savedReport, error } = await db
          .from("reportes")
          .insert(values)
          .select("*")
          .single();

        if (error) throw error;

        form.reset();
        message("report-message", "¡Reporte registrado correctamente! Gracias por ayudar a mejorar la seguridad vial de tu comunidad.", "success");
        show($("btn-new-report"), true);
        toast("Tu reporte fue registrado.");

        await Promise.all([loadMyReports(), loadHistory(), loadStats()]);
      } catch (error) {
        console.error("Error al enviar reporte:", error);
        message("report-message", "No se pudo enviar el reporte: " + error.message, "error");
      } finally {
        if (button) { button.disabled = false; button.textContent = "ENVIAR REPORTE →"; }
      }
    });

    on("btn-new-report", "click", () => {
      $("report-form")?.reset();
      message("report-message", "");
      show($("btn-new-report"), false);
      $("report-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    /* ESTADÍSTICAS */

    let accidentCarouselReady = false;
    function initAccidentCarousel() {
      if (accidentCarouselReady) return;
      const slides = Array.from(document.querySelectorAll("#accident-carousel .accident-slide"));
      const dots = Array.from(document.querySelectorAll("[data-accident-slide]"));
      if (!slides.length) return;
      let active = 0;
      const showAccidentSlide = index => {
        active = (index + slides.length) % slides.length;
        slides.forEach((slide, i) => slide.classList.toggle("active", i === active));
        dots.forEach((dot, i) => dot.classList.toggle("active", i === active));
        const counter = $("accident-gallery-counter");
        if (counter) counter.textContent = `${active + 1} / ${slides.length}`;
      };
      on("accident-prev", "click", () => showAccidentSlide(active - 1));
      on("accident-next", "click", () => showAccidentSlide(active + 1));
      dots.forEach(dot => dot.addEventListener("click", () => showAccidentSlide(Number(dot.dataset.accidentSlide))));
      showAccidentSlide(0);
      accidentCarouselReady = true;
    }

    async function loadStats() {
      initAccidentCarousel();
      const statsMessage = $("stats-message");

      if (!db) {
        if (statsMessage) statsMessage.textContent = "Configura Supabase para consultar estadísticas reales.";
        return;
      }

      const own = currentProfile?.role !== "admin";

      const queries = [
        db.from("profiles").select("id", { count: "exact", head: true }),
        db.from("vehiculos").select("id", { count: "exact", head: true }),
        db.from("resultados").select("id", { count: "exact", head: true }),
        db.from("reportes").select("id", { count: "exact", head: true })
      ];

      if (own && currentUser) {
        queries[1] = queries[1].eq("user_id", currentUser.id);
        queries[2] = queries[2].eq("user_id", currentUser.id);
        queries[3] = queries[3].eq("user_id", currentUser.id);
      }

      const [users, vehicles, results, reports] = await Promise.all(queries);

      if ($("stat-users")) {
        $("stat-users").textContent = own ? "Solo administración" : (users.error ? "—" : users.count ?? 0);
      }

      if ($("stat-vehicles")) $("stat-vehicles").textContent = vehicles.error ? "—" : vehicles.count ?? 0;
      if ($("stat-results")) $("stat-results").textContent = results.error ? "—" : results.count ?? 0;
      if ($("stat-reports")) $("stat-reports").textContent = reports.error ? "—" : reports.count ?? 0;

      if (statsMessage) {
        statsMessage.textContent = own
          ? "Se muestran tus registros personales. El total de usuarios está disponible para administración."
          : "Indicadores obtenidos de los registros reales de Supabase.";
      }
    }

    /* ADMINISTRACIÓN */

    async function loadAdmin() {
      const allowed = currentProfile?.role === "admin";
      show($("admin-denied"), !allowed);
      show($("admin-content"), allowed);
      if (!allowed || !db) return;

      const [users, reports, rules, faults, vehicles, results, safety] = await Promise.all([
        db.from("profiles").select("id,email,full_name,role,created_at").order("created_at", { ascending: false }).limit(1000),
        db.from("reportes").select("*").order("created_at", { ascending: false }).limit(500),
        db.from("reglamento").select("*").order("created_at", { ascending: false }).limit(500),
        db.from("faltas_viales").select("*").order("created_at", { ascending: false }).limit(500),
        db.from("vehiculos").select("*").order("created_at", { ascending: false }).limit(500),
        db.from("resultados").select("*").order("created_at", { ascending: false }).limit(500),
        db.from("temas_seguridad").select("*").order("created_at", { ascending: false }).limit(500)
      ]);

      const setKpi = (id, response) => { const el = $(id); if (el) el.textContent = response.error ? "—" : (response.data || []).length; };
      const usersCount = $("admin-users-count");
      if (usersCount) usersCount.textContent = users.error
        ? "No se pudieron cargar los usuarios. Ejecuta database/REPARAR_USUARIOS_ADMIN.sql en Supabase."
        : `${(users.data || []).length} cuenta(s) registrada(s)`;
      renderAdminList("admin-users-list", users, row => `
        <b>${escapeHTML(row.full_name || "Sin nombre")}</b>
        <small>${escapeHTML(row.email || "Correo no disponible")} · Rol: ${escapeHTML(row.role || "usuario")} · Registro: ${dateText(row.created_at)}</small>
      `, "user");
      setKpi("admin-kpi-rules", rules);
      setKpi("admin-kpi-reports", reports); setKpi("admin-kpi-vehicles", vehicles);
      renderAdminList("admin-vehicles-list", vehicles, row => `<b>${escapeHTML(row.marca)} ${escapeHTML(row.modelo)} · ${escapeHTML(row.placas)}</b><small>${escapeHTML(row.tipo)} · ${escapeHTML(row.anio)} · Usuario: ${escapeHTML(row.user_id)}</small>`, "vehicle");
      renderAdminList("admin-results-list", results, row => `<b>Evaluación: ${escapeHTML(row.porcentaje)}%</b><small>${escapeHTML(row.aciertos)} de ${escapeHTML(row.total_preguntas)} aciertos · Usuario: ${escapeHTML(row.user_id)} · ${dateText(row.created_at)}</small>`, "result");
      renderAdminList("admin-reports-list", reports, row => `<b>${escapeHTML(row.tipo)} · ${escapeHTML(row.localidad)}</b><small>${escapeHTML(row.descripcion)} · ${dateText(row.created_at)} · Estado: ${escapeHTML(row.estado)}</small>`, "report", true);
      const search = $("admin-search"); if (search && !search.dataset.bound) { search.dataset.bound = "true"; search.addEventListener("input", filterAdminRecords); }
    }

    async function loadPublishedSafetyTopics() {
      if (!db || !currentUser) return;
      const { data, error } = await db.from("temas_seguridad").select("*").eq("publicado", true).order("created_at", { ascending: false });
      if (error) { console.warn("No se pudieron cargar temas adicionales:", error.message); return; }
      customSafetyTopics = (data || []).map(row => ({
        ...row, imagen: row.imagen || "", explicacion: row.explicacion || row.descripcion,
        recomendacion: row.pasos_practicos || "Consulta las recomendaciones de prevención.",
        beneficios: "Material educativo de prevención.", archivo_imagen: "Imagen no disponible"
      }));
      renderSafetyCatalog();
    }

    function filterAdminRecords() {
      const q = ($( "admin-search")?.value || "").trim().toLowerCase();
      document.querySelectorAll("#admin-content .admin-record").forEach(record => {
        record.hidden = !!q && !record.textContent.toLowerCase().includes(q);
      });
    }

    function exportAdminData(kind) {
      if (currentProfile?.role !== "admin" || !db) return;
      const config = {
        vehicles: ["vehiculos", "id,user_id,tipo,marca,modelo,anio,placas,color,created_at"],
        results: ["resultados", "id,user_id,aciertos,total_preguntas,porcentaje,created_at"],
        reports: ["reportes", "id,user_id,tipo,localidad,descripcion,fecha_evento,estado,created_at"]
      };
      const selected = config[kind];
      const request = kind === "users" ? db.from("profiles").select("id,email,full_name,role,created_at").order("created_at", { ascending: false }) : selected ? db.from(selected[0]).select(selected[1]) : null;
      if (!request) return;
      request.then(({ data, error }) => {
        if (error) return toast("No se pudo exportar: " + error.message, "error");
        const rows = (data || []).map(row => kind === "users" ? ({ id: row.id, email: row.email, full_name: row.full_name, role: row.role, created_at: row.created_at }) : row); if (!rows.length) return toast("No hay registros para exportar.", "warning");
        const keys = Object.keys(rows[0]);
        const csv = [keys.join(","), ...rows.map(row => keys.map(key => `"${String(row[key] ?? "").replace(/"/g, '""')}"`).join(","))].join("\r\n");
        const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob); const a = document.createElement("a");
        a.href = url; a.download = `cecyto-vial-${kind}-${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
        toast("Archivo CSV preparado correctamente.");
      });
    }

    on("admin-refresh", "click", () => loadAdmin());
    on("admin-users-refresh", "click", () => loadAdmin());
    on("admin-export-all", "click", () => exportAdminData("reports"));
    on("admin-content", "click", event => {
      const jump = event.target.closest("[data-admin-scroll]");
      const exportButton = event.target.closest("[data-export-table]");
      if (jump) $(jump.dataset.adminScroll)?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (exportButton) exportAdminData(exportButton.dataset.exportTable);
    });

    function renderAdminList(elementId, response, content, kind = "", reportActions = false) {
      const host = $(elementId);
      if (!host) return;
      if (response.error) { host.innerHTML = `<div class="empty-state">No se pudo consultar esta sección: ${escapeHTML(response.error.message)}</div>`; return; }
      const rows = response.data || [];
      if (!rows.length) { host.innerHTML = '<div class="empty-state">Todavía no hay registros guardados en esta sección.</div>'; return; }
      host.innerHTML = rows.map(row => `
        <div class="admin-record">
          <div>${content(row)}</div>
          ${kind === "user" ? `<div class="admin-record-actions"><button type="button" data-user-rename="${row.user_id || row.id}" data-user-current-name="${escapeHTML(row.full_name || "")}">Editar datos</button>${row.role !== "admin" ? `<button type="button" class="danger" data-user-delete="${row.user_id || row.id}">Eliminar cuenta</button>` : ""}</div>` : ""}
          ${kind === "report" ? `<div class="admin-record-actions"><button type="button" data-report-review="${row.id}">En revisión</button><button type="button" data-report-done="${row.id}">Atendido</button><button type="button" class="danger" data-admin-delete="${kind}" data-id="${row.id}">Eliminar</button></div>` : ""}
          ${kind === "rule" || kind === "fault" || kind === "safety" ? `<div class="admin-record-actions"><button type="button" data-admin-edit="${kind}" data-id="${row.id}">Editar</button><button type="button" class="danger" data-admin-delete="${kind}" data-id="${row.id}">Eliminar</button></div>` : ""}
          ${kind === "vehicle" ? `<div class="admin-record-actions"><button type="button" data-admin-edit="vehicle" data-id="${row.id}">Editar</button><button type="button" class="danger" data-admin-delete="${kind}" data-id="${row.id}">Eliminar</button></div>` : ""}
          ${kind === "result" ? `<div class="admin-record-actions"><button type="button" class="danger" data-admin-delete="${kind}" data-id="${row.id}">Eliminar</button></div>` : ""}
        </div>`).join("");
    }

    async function editAdminRecord(kind, id) {
      if (currentProfile?.role !== "admin" || !db) return;
      if (kind === "vehicle") {
        const { data, error } = await db.from("vehiculos").select("*").eq("id", id).single();
        if (error) return toast(error.message, "error");
        const marca = prompt("Marca del vehículo:", data.marca); if (marca === null) return;
        const modelo = prompt("Modelo:", data.modelo); if (modelo === null) return;
        const placas = prompt("Placas:", data.placas); if (placas === null) return;
        const { error: updateError } = await db.from("vehiculos").update({ marca: marca.trim(), modelo: modelo.trim(), placas: placas.trim() }).eq("id", id);
        if (updateError) return toast(updateError.message, "error");
        toast("Vehículo actualizado."); await loadAdmin(); return;
      }
      const table = kind === "rule" ? "reglamento" : kind === "safety" ? "temas_seguridad" : "faltas_viales";
      const { data, error } = await db.from(table).select("*").eq("id", id).single();
      if (error) return toast(error.message, "error");
      const form = $(kind === "rule" ? "admin-rule-form" : kind === "safety" ? "admin-safety-form" : "admin-fault-form");
      if (!form) return;
      Object.entries(data).forEach(([key, value]) => {
        const field = form.elements.namedItem(key);
        if (field && value !== null) { if (field.type === "checkbox") field.checked = Boolean(value); else field.value = value; }
      });
      const title = $(kind === "rule" ? "admin-rule-form-title" : kind === "safety" ? "admin-safety-form-title" : "admin-fault-form-title");
      if (title) title.textContent = kind === "rule" ? "Editar artículo del reglamento" : kind === "safety" ? "Editar tema de seguridad vial" : "Editar infracción";
      show($(kind === "rule" ? "admin-rule-cancel" : kind === "safety" ? "admin-safety-cancel" : "admin-fault-cancel"), true);
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    async function deleteAdminRecord(kind, id) {
      if (currentProfile?.role !== "admin" || !db) return;
      const tables = { rule: "reglamento", fault: "faltas_viales", safety: "temas_seguridad", vehicle: "vehiculos", result: "resultados", report: "reportes" };
      const table = tables[kind];
      if (!table) return;
      if (!confirm("¿Seguro que deseas eliminar este registro? Esta acción no se puede deshacer.")) return;
      const { error } = await db.from(table).delete().eq("id", id);
      if (error) return toast(error.message, "error");
      toast("Registro eliminado correctamente.");
      await loadAdmin();
      if (kind === "rule") await loadRules();
      if (kind === "fault") await loadFaults();
      if (kind === "safety") { await loadPublishedSafetyTopics(); }
    }

    function resetAdminForm(kind) {
      const form = $(kind === "rule" ? "admin-rule-form" : kind === "safety" ? "admin-safety-form" : "admin-fault-form");
      if (!form) return;
      form.reset();
      form.elements.namedItem("id").value = "";
      const title = $(kind === "rule" ? "admin-rule-form-title" : kind === "safety" ? "admin-safety-form-title" : "admin-fault-form-title");
      if (title) title.textContent = kind === "rule" ? "Agregar artículo del reglamento" : kind === "safety" ? "Agregar tema de seguridad vial" : "Agregar infracción";
      show($(kind === "rule" ? "admin-rule-cancel" : kind === "safety" ? "admin-safety-cancel" : "admin-fault-cancel"), false);
    }

    on("admin-rule-cancel", "click", () => resetAdminForm("rule"));
    on("admin-fault-cancel", "click", () => resetAdminForm("fault"));
    on("admin-safety-cancel", "click", () => resetAdminForm("safety"));
    on("admin-content", "click", async event => {
      const edit = event.target.closest("[data-admin-edit]");
      const del = event.target.closest("[data-admin-delete]");
      const userDelete = event.target.closest("[data-user-delete]");
      if (userDelete) {
        if (!confirm("¿Eliminar definitivamente esta cuenta de usuario y sus registros asociados? Esta acción no se puede deshacer.")) return;
        const { error } = await db.rpc("admin_delete_user", { target_user_id: userDelete.dataset.userDelete });
        if (error) return toast(error.message, "error");
        toast("Cuenta de usuario eliminada correctamente."); await loadAdmin(); return;
      }
      const rename = event.target.closest("[data-user-rename]");
      if (rename) {
        const name = prompt("Edita el nombre completo del usuario:", rename.dataset.userCurrentName || "");
        if (name === null) return;
        if (name.trim().length < 2 || name.trim().length > 100) {
          toast("El nombre debe tener entre 2 y 100 caracteres.", "error"); return;
        }
        const { error } = await db.rpc("admin_update_profile_name", { target_user_id: rename.dataset.userRename, new_full_name: name.trim() });
        if (error) return toast(error.message, "error");
        toast("Nombre del perfil actualizado."); await loadAdmin(); return;
      }
      if (edit) return editAdminRecord(edit.dataset.adminEdit, edit.dataset.id);
      if (del) return deleteAdminRecord(del.dataset.adminDelete, del.dataset.id);
    });

    on("admin-reports-list", "click", async event => {
      const button = event.target.closest("[data-report-done], [data-report-review]");
      if (!button || currentProfile?.role !== "admin" || !db) return;
      const state = button.hasAttribute("data-report-done") ? "Atendido" : "En revisión";
      const id = button.dataset.reportDone || button.dataset.reportReview;
      const { error } = await db.from("reportes").update({ estado: state }).eq("id", id);
      if (error) return toast(error.message, "error");
      toast("Estado del reporte actualizado.");
      await loadAdmin();
    });

    on("admin-rule-form", "submit", async event => {
      event.preventDefault();

      if (currentProfile?.role !== "admin" || !db) return;

      const values = Object.fromEntries(new FormData(event.currentTarget).entries());
      const id = values.id;
      delete values.id;
      if (!values.fuente_url) delete values.fuente_url;
      const query = id
        ? db.from("reglamento").update(values).eq("id", id)
        : db.from("reglamento").insert(values);
      const { error } = await query;

      if (error) {
        message("admin-rule-message", error.message, "error");
      } else {
        resetAdminForm("rule");
        message("admin-rule-message", "Artículo guardado correctamente.");
        toast("Artículo guardado.");
        await loadRules();
        await loadAdmin();
      }
    });

    on("admin-fault-form", "submit", async event => {
      event.preventDefault();

      if (currentProfile?.role !== "admin" || !db) return;

      const values = Object.fromEntries(new FormData(event.currentTarget).entries());
      const id = values.id;
      delete values.id;
      const query = id
        ? db.from("faltas_viales").update(values).eq("id", id)
        : db.from("faltas_viales").insert(values);
      const { error } = await query;

      if (error) {
        message("admin-fault-message", error.message, "error");
      } else {
        resetAdminForm("fault");
        message("admin-fault-message", "Infracción guardada correctamente.");
        toast("Infracción guardada.");
        await loadFaults();
        await loadAdmin();
      }
    });

    on("admin-safety-form", "submit", async event => {
      event.preventDefault();
      if (currentProfile?.role !== "admin" || !db) return;
      const form = event.currentTarget;
      const values = Object.fromEntries(new FormData(form).entries());
      const id = values.id; delete values.id;
      values.publicado = form.elements.namedItem("publicado").checked;
      for (const key of ["imagen", "fuente_url"]) if (!values[key]) values[key] = null;
      const query = id ? db.from("temas_seguridad").update(values).eq("id", id) : db.from("temas_seguridad").insert(values);
      const { error } = await query;
      if (error) return message("admin-safety-message", error.message, "error");
      resetAdminForm("safety"); message("admin-safety-message", "Tema guardado correctamente.");
      toast("Tema de seguridad vial guardado."); await loadAdmin(); await loadPublishedSafetyTopics();
    });

    /* CONTENIDO EDUCATIVO COMPLEMENTARIO */

    function renderLocalLearningContent() {
      const data = window.CECYTO_VIAL_DATA;
      const host = $("view-seguridad");

      if (!data || !host || host.querySelector("[data-local-learning]")) return;

      const sections = [];

      if (data.historiaSemaforo) sections.push(["Historia del semáforo", data.historiaSemaforo]);
      if (data.movilidadEstatal) sections.push(["Movilidad y seguridad vial", data.movilidadEstatal]);
      if (data.historiaMexico) sections.push(["Contexto histórico", data.historiaMexico]);
      if (data.conclusion) sections.push(["Para recordar", data.conclusion]);

      if (!sections.length) return;

      const wrap = document.createElement("div");
      wrap.dataset.localLearning = "true";
      wrap.className = "educational-section";

      wrap.innerHTML =
        '<div class="section-heading"><div><h2>Aprende y conoce más</h2><p>Contenido educativo complementario de CECyTO Vial.</p></div></div>' +
        sections.map(([title, body]) => {
          const content = Array.isArray(body)
            ? body.map(item => `<li>${escapeHTML(typeof item === "string" ? item : (item.texto || item.descripcion || item.titulo || JSON.stringify(item)))}</li>`).join("")
            : `<p>${escapeHTML(typeof body === "string" ? body : (body.descripcion || body.contenido || JSON.stringify(body)))}</p>`;

          return `<article class="record-card"><h3>${escapeHTML(title)}</h3>${Array.isArray(body) ? `<ul>${content}</ul>` : content}</article>`;
        }).join("");

      host.appendChild(wrap);
    }

    /* INICIALIZACIÓN */

    async function initialize() {
      renderLocalLearningContent();
      clearAuthInputs();
      // Algunos navegadores aplican autocompletado después de cargar el HTML.
      window.setTimeout(clearAuthInputs, 300);
      window.setTimeout(clearAuthInputs, 1000);

      // Cada apertura comienza en portada y exige iniciar sesión de nuevo.
      showScreen("screen-cover");

      if (!db) {
        console.warn("Configura Supabase URL y anon/publishable key en app.js.");
        return;
      }

      try {
        const { data, error } = await db.auth.getSession();
        if (error) throw error;

        // Conservamos la sesión para que el inicio de sesión pueda recuperarla,
        // pero no saltamos automáticamente la portada.
        currentUser = data.session?.user || null;

        db.auth.onAuthStateChange((_event, session) => {
          currentUser = session?.user || null;

          if (!session) {
            currentProfile = null;
            if ($("screen-app")?.classList.contains("active")) {
              showScreen("screen-cover");
            }
          }
        });
      } catch (error) {
        console.error("Error al iniciar CECyTO Vial:", error);
        showScreen("screen-cover");
        toast("No se pudo conectar con Supabase. Revisa la configuración.", "error");
      }
    }

    initialize();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startCECyTOVial, { once: true });
  } else {
    startCECyTOVial();
  }
})();
