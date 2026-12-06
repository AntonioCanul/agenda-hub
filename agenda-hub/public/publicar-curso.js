function el(etiqueta, clase, contenido) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (contenido !== undefined) nodo.textContent = contenido;
  return nodo;
}

const mensaje = document.getElementById("mensaje");

(async function inicio() {
  const sesion = await api("/api/auth/me");
  if (!sesion.ok || !sesion.data.usuario) {
    location.href = "login.html";
    return;
  }
  const { ok, data } = await api("/api/cursos/filtros");
  if (!ok) return;
  const select = document.getElementById("materia");
  for (const m of data.materias) {
    const opcion = el("option", "", `${m.clave} · ${m.nombre}`);
    opcion.value = m.id;
    select.append(opcion);
  }
})();

document.getElementById("formCurso").addEventListener("submit", async (event) => {
  event.preventDefault();
  const datos = new FormData(event.currentTarget);
  const cuerpo = {
    titulo: datos.get("titulo"),
    descripcion: datos.get("descripcion"),
    modalidad: datos.get("modalidad"),
    cupo_maximo: Number(datos.get("cupo_maximo")),
    fecha_inicio: datos.get("fecha_inicio") || null
  };
  const materia = datos.get("id_materia");
  if (materia) cuerpo.id_materia = Number(materia);

  mensaje.textContent = "Publicando...";
  const { ok, data } = await api("/api/cursos", { method: "POST", body: cuerpo });
  if (!ok) {
    mensaje.textContent = data.error || "No se pudo publicar.";
    return;
  }
  location.href = `aula.html?curso=${data.id}`;
});
