(async function cargar() {
  const { usuario } = await obtenerSesion();
  if (!usuario) {
    location.href = "login.html?next=mis-cursos.html";
    return;
  }
  const quien = document.getElementById("quien");
  quien.textContent = iniciales(usuario);
  quien.href = "perfil.html";

  const estado = document.getElementById("estado");
  const lista = document.getElementById("lista");

  const { ok, data } = await api("/api/aula/mios");
  if (!ok) {
    estado.textContent = data.error || "No se pudieron cargar tus tutorías.";
    return;
  }
  const cursos = data.cursos || [];
  if (cursos.length) {
    estado.textContent = `${cursos.length} ${cursos.length === 1 ? "tutoría" : "tutorías"}.`;
  } else {
    estado.textContent = "Todavía no tienes tutorías. ";
    const enlace = el("a", "", "Explora el catálogo");
    enlace.href = "cursos.html";
    estado.append(enlace, " y reserva una tutoría.");
  }

  for (const curso of cursos) {
    const fila = el("article", "curso-fila");
    const texto = el("div");
    texto.append(el("h2", "", curso.titulo));
    texto.append(el("p", "", `${curso.es_mio ? "Impartes esta tutoría" : curso.tutor} · ${curso.lecciones} sesiones · ${curso.progreso}%`));
    const entrar = el("a", "primario", "Entrar al aula");
    entrar.href = `aula.html?curso=${curso.id}&leccion=1`;
    const acciones = el("div", "acciones-curso");
    acciones.append(entrar);
    if (curso.es_mio) {
      const eliminar = el("button", "boton-peligro", "Eliminar tutoría");
      eliminar.type = "button";
      eliminar.addEventListener("click", async () => {
        const confirmado = confirm(
          `¿Eliminar "${curso.titulo}"? Se borrarán sus lecciones, actividades, reservas y archivos. Esta acción no se puede deshacer.`
        );
        if (!confirmado) return;
        eliminar.disabled = true;
        estado.textContent = `Eliminando "${curso.titulo}"...`;
        const respuesta = await api(`/api/cursos/${curso.id}`, { method: "DELETE" });
        if (!respuesta.ok) {
          estado.textContent = respuesta.data.error || "No se pudo eliminar la tutoría.";
          eliminar.disabled = false;
          return;
        }
        location.reload();
      });
      acciones.append(eliminar);
    }
    fila.append(texto, acciones);
    lista.append(fila);
  }
})();