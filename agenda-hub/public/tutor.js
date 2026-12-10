const MODALIDAD = { presencial: "Presencial", online: "En línea", hibrida: "Híbrida" };
const raiz = document.getElementById("perfil");
const id = new URLSearchParams(location.search).get("id");

function tarjeta(curso, esPropio) {
  const card = el("article", "curso-card");
  const badges = el("div", "badges");
  badges.append(el("span", "badge", MODALIDAD[curso.modalidad] || curso.modalidad));
  if (curso.materia) badges.append(el("span", "badge", curso.materia));
  badges.append(el("span", "badge", `${curso.cupo.inscritos}/${curso.cupo.maximo} alumnos`));
  card.append(badges, el("h3", "", curso.titulo));

  const acciones = el("div", "badges");
  acciones.style.marginTop = "10px";

  const ver = el("a", "ver", esPropio ? "Entrar al aula" : "Ver tutoría");
  ver.href = esPropio ? `aula.html?curso=${curso.id}` : `curso.html?id=${curso.id}`;
  acciones.append(ver);

  if (esPropio) {
    const editar = el("a", "ver", "Editar");
    editar.href = `publicar-curso.html?editar=${curso.id}`;
    acciones.append(editar);
  }

  card.append(acciones);
  return card;
}

(async function cargar() {
  mostrarSesion();
  const sesion = await obtenerSesion();
  const usuarioActual = sesion?.usuario || null;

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
  const esPropio = usuarioActual && Number(usuarioActual.id) === Number(t.id);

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

  if (esPropio) {
    const nueva = el("a", "primario", "+ Publicar nueva tutoría");
    nueva.href = "publicar-curso.html";
    nueva.style.display = "inline-block";
    nueva.style.marginTop = "12px";
    cabecera.append(nueva);
  }

  const titulo = el("h2", "seccion-titulo", esPropio ? "Mis tutorías publicadas" : "Tutorías que publica");
  const grid = el("div", "curso-grid");
  if (!t.cursos.length) grid.append(el("p", "aviso", "Todavía no tiene tutorías publicadas."));
  for (const curso of t.cursos) grid.append(tarjeta(curso, esPropio));
  raiz.replaceChildren(cabecera, titulo, grid);
})();