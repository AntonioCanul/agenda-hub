function el(etiqueta, clase, contenido) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (contenido !== undefined) nodo.textContent = contenido;
  return nodo;
}

const MODALIDAD = { presencial: "Presencial", online: "En línea", hibrida: "Híbrida" };
const raiz = document.getElementById("perfil");
const id = new URLSearchParams(location.search).get("id");

function tarjeta(curso) {
  const card = el("article", "curso-card");
  const badges = el("div", "badges");
  badges.append(el("span", "badge", MODALIDAD[curso.modalidad] || curso.modalidad));
  if (curso.materia) badges.append(el("span", "badge", curso.materia));
  badges.append(el("span", "badge", `${curso.cupo.inscritos}/${curso.cupo.maximo} alumnos`));
  card.append(badges, el("h3", "", curso.titulo));
  const ver = el("a", "ver", "Ver curso");
  ver.href = `curso.html?id=${curso.id}`;
  card.append(ver);
  return card;
}

(async function cargar() {
  mostrarSesion();
  if (!id) {
    raiz.replaceChildren(el("p", "aviso", "Falta el identificador del tutor."));
    return;
  }
  const { ok, data } = await api(`/api/tutores/${id}`);
  if (!ok) {
    raiz.replaceChildren(el("p", "aviso", data.error || "No se pudo abrir el perfil."));
    return;
  }
  const t = data.tutor;
  document.title = `${t.nombre} ${t.apellido} | Agenda-hub`;
  const cabecera = el("section", "panel");
  const badges = el("div", "badges");
  if (t.destacado) badges.append(el("span", "badge destacado", "Tutor destacado"));
  cabecera.append(badges);
  cabecera.append(el("h1", "", `${t.nombre} ${t.apellido}`));
  cabecera.append(el("p", "tutor-specialty", t.especialidad));
  const datos = [t.departamento, t.ubicacion].filter(Boolean).join(" · ");
  if (datos) cabecera.append(el("p", "meta", datos));
  const valoracion = t.total_valoraciones > 0
    ? `★ ${t.promedio} · ${t.total_valoraciones} valoraciones`
    : "Sin valoraciones aún";
  cabecera.append(el("p", "tutor-rating", valoracion));
  if (t.biografia) cabecera.append(el("p", "", t.biografia));

  const titulo = el("h2", "seccion-titulo", "Cursos que publica");
  const grid = el("div", "curso-grid");
  if (!t.cursos.length) grid.append(el("p", "aviso", "Todavía no tiene cursos publicados."));
  for (const curso of t.cursos) grid.append(tarjeta(curso));
  raiz.replaceChildren(cabecera, titulo, grid);
})();
