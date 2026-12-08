// Navegación del administrador: si la sesión es de un admin, TODAS las páginas
// muestran las mismas pestañas para poder regresar siempre al panel.
(async function navegacionAdmin() {
  const { ok, data } = await api("/api/auth/me");
  const usuario = ok && data.usuario;
  if (!usuario || usuario.rol !== "admin") return;

  const pagina = location.pathname.split("/").pop() || "index.html";
  const pestanas = [
    ["admin.html", "Solicitudes", ["admin.html"]],
    ["cuentas.html", "Cuentas", ["cuentas.html"]],
    ["cursos.html", "Catálogo", ["cursos.html", "curso.html", "tutor.html"]]
  ];

  // Cada diseño de encabezado usa su propio contenedor y clase de pestaña activa.
  let nav = document.querySelector(".top-nav, .main-nav");
  let claseActiva = nav && nav.classList.contains("top-nav") ? "pill" : "active";
  const encabezadoSimple = document.querySelector(".simple-header, .navbar-perfil");

  if (!nav && encabezadoSimple) {
    nav = document.createElement("nav");
    nav.className = "admin-nav";
    claseActiva = "active";
    encabezadoSimple.insertBefore(nav, encabezadoSimple.querySelector(".back-link"));
    const estilo = document.createElement("style");
    estilo.textContent = `
      .admin-nav { display: flex; flex-wrap: wrap; gap: 8px; }
      .admin-nav a { padding: 8px 14px; border-radius: 999px; color: #64748b; font-size: 14px; font-weight: 600; text-decoration: none; }
      .admin-nav a.active { background: #2f6bff; color: white; }`;
    document.head.append(estilo);
  }
  if (!nav) return;

  nav.replaceChildren(...pestanas.map(([href, texto, paginas]) => {
    const enlace = document.createElement("a");
    enlace.href = href;
    enlace.textContent = texto;
    if (paginas.includes(pagina)) {
      enlace.className = claseActiva;
      enlace.setAttribute("aria-current", "page");
    }
    return enlace;
  }));

  // El logo y el enlace "Volver" llevan al panel.
  const logo = document.querySelector("a.logo, a.brand");
  if (logo) logo.href = "admin.html";
  const volver = encabezadoSimple && encabezadoSimple.querySelector(".back-link");
  if (volver) {
    volver.href = "admin.html";
    volver.textContent = "Volver a mi panel";
  }

  // Páginas sin botón para salir: se agrega "Cerrar sesión".
  if (!document.querySelector("#cerrarSesion, .create-account")) {
    const salir = document.createElement("button");
    salir.type = "button";
    salir.textContent = "Cerrar sesión";
    salir.style.cssText = "border:1px solid #fecaca;border-radius:8px;background:#fff;color:#b91c1c;padding:7px 10px;font-weight:700;font-size:13px;cursor:pointer";
    salir.addEventListener("click", async () => {
      await api("/api/auth/logout", { method: "POST" });
      location.href = "index.html";
    });
    nav.append(salir);
  }

  // Un administrador no puede publicar cursos (el servidor solo lo permite a tutores).
  const publicar = document.querySelector(".btn-publicar");
  if (publicar) publicar.hidden = true;
})();
