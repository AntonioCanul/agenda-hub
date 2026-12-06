function el(etiqueta, clase, contenido) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (contenido !== undefined) nodo.textContent = contenido;
  return nodo;
}

(async function cargar() {
  const sesion = await api("/api/auth/me");
  if (!sesion.ok || !sesion.data.usuario) {
    location.href = "login.html?next=mis-cursos.html";
    return;
  }
  const quien = document.getElementById("quien");
  const usuario = sesion.data.usuario;
  quien.textContent = (usuario.nombre[0] + usuario.apellido[0]).toUpperCase();
  quien.href = "perfil.html";

  const { ok, data } = await api("/api/aula/mios");
  const estado = document.getElementById("estado");
  const lista = document.getElementById("lista");
  const agenda = document.getElementById("agendaLista");
  if (!ok) {
    estado.textContent = data.error || "No se pudieron cargar tus cursos.";
    return;
  }
  const cursos = data.cursos || [];
  estado.textContent = cursos.length ? `${cursos.length} ${cursos.length === 1 ? "curso" : "cursos"}.` : "Todavía no tienes cursos. Revisa las cuentas de prueba.";
  for (const curso of cursos) {
    const fila = el("article", "curso-fila");
    const texto = el("div");
    texto.append(el("h2", "", curso.titulo));
    texto.append(el("p", "", `${curso.es_mio ? "Impartes este curso" : curso.tutor} · ${curso.lecciones} clases · ${curso.progreso}%`));
    const entrar = el("a", "primario", "Entrar a la clase");
    entrar.href = `aula.html?curso=${curso.id}&leccion=1`;
    const acciones = el("div", "acciones-curso");
    acciones.append(entrar);
    if (curso.es_mio) {
      const eliminar = el("button", "boton-peligro", "Eliminar curso");
      eliminar.type = "button";
      eliminar.addEventListener("click", async () => {
        const confirmado = confirm(
          `¿Eliminar "${curso.titulo}"? Se borrarán sus lecciones, actividades, inscripciones y archivos. Esta acción no se puede deshacer.`
        );
        if (!confirmado) return;
        eliminar.disabled = true;
        estado.textContent = `Eliminando "${curso.titulo}"...`;
        const respuesta = await api(`/api/cursos/${curso.id}`, { method: "DELETE" });
        if (!respuesta.ok) {
          estado.textContent = respuesta.data.error || "No se pudo eliminar el curso.";
          eliminar.disabled = false;
          return;
        }
        location.reload();
      });
      acciones.append(eliminar);
    }
    fila.append(texto, acciones);
    lista.append(fila);

    const cita = el("article", "curso-fila");
    cita.append(el("div", "", ""));
    cita.firstChild.append(el("h2", "", curso.titulo), el("p", "", curso.fecha_inicio ? `Inicia el ${curso.fecha_inicio}` : "Sin fecha de inicio"));
    agenda.append(cita);
  }
})();
