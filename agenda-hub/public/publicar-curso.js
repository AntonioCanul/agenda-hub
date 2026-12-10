const mensaje = document.getElementById("mensaje");
const editarId = new URLSearchParams(location.search).get("editar");

(async function inicio() {
  // Al inicio de public/publicar-curso.js, al verificar la sesión:
const me = await api("/api/auth/me");
const usuario = me.ok ? me.data.usuario : null;

if (!usuario) {
  location.href = "login.html";
  return;
}

if (usuario.rol !== "tutor" && usuario.rol !== "admin" && !usuario.es_tutor) {
  alert("Activa primero tu perfil de tutor en tu configuración para publicar tutorías.");
  location.href = "perfil.html";
  return;
}

  const { ok, data } = await api("/api/cursos/filtros");
  if (ok) {
    const select = document.getElementById("materia");
    for (const m of data.materias) {
      const opcion = el("option", "", `${m.clave} · ${m.nombre}`);
      opcion.value = m.id;
      select.append(opcion);
    }
  }

  // Modo edición: precarga los datos actuales de la tutoría
  if (editarId) {
    document.title = "Editar tutoría | Agenda-hub";
    const h1 = document.querySelector("h1");
    if (h1) h1.textContent = "Editar tutoría";
    const btnSubmit = document.querySelector("#formCurso button[type='submit']");
    if (btnSubmit) btnSubmit.textContent = "Guardar cambios";

    const resCurso = await api(`/api/cursos/${editarId}`);
    if (!resCurso.ok || !resCurso.data.curso?.es_mio) {
      mensaje.textContent = "No puedes editar esta tutoría o no existe.";
      return;
    }

    const c = resCurso.data.curso;
    const form = document.getElementById("formCurso");
    if (form.titulo) form.titulo.value = c.titulo || "";
    if (form.descripcion) form.descripcion.value = c.descripcion || "";
    if (form.modalidad) form.modalidad.value = c.modalidad || "presencial";
    if (form.cupo_maximo) form.cupo_maximo.value = c.cupo?.maximo || 20;
    if (form.fecha_inicio && c.fecha_inicio) {
      form.fecha_inicio.value = String(c.fecha_inicio).slice(0, 10);
    }
    if (form.id_materia && c.materia?.id) {
      form.id_materia.value = c.materia.id;
    }
  }
})();

document.getElementById("formCurso").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const boton = form.querySelector("button[type='submit']");
  const datos = new FormData(form);

  const cuerpo = {
    titulo: datos.get("titulo"),
    descripcion: datos.get("descripcion"),
    modalidad: datos.get("modalidad"),
    cupo_maximo: Number(datos.get("cupo_maximo")),
    fecha_inicio: datos.get("fecha_inicio") || null
  };
  const materia = datos.get("id_materia");
  if (materia) cuerpo.id_materia = Number(materia);

  if (boton) boton.disabled = true;
  mensaje.textContent = editarId ? "Guardando cambios..." : "Publicando...";

  const ruta = editarId ? `/api/cursos/${editarId}` : "/api/cursos";
  const metodo = editarId ? "PUT" : "POST";

  const { ok, data } = await api(ruta, { method: metodo, body: cuerpo });
  if (!ok) {
    if (boton) boton.disabled = false;
    mensaje.textContent = data.error || "No se pudo guardar la tutoría.";
    return;
  }

  location.href = `aula.html?curso=${editarId || data.id}`;
});