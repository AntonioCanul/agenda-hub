function el(etiqueta, clase, contenido) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (contenido !== undefined) nodo.textContent = contenido;
  return nodo;
}

const MODALIDAD = { presencial: "Presencial", online: "En línea", hibrida: "Híbrida" };

function tarjetaCurso(curso) {
  const tarjeta = el("article", "curso-card");
  const badges = el("div", "badges");
  if (curso.destacado) badges.append(el("span", "badge destacado", "Tutor destacado"));
  badges.append(el("span", "badge", MODALIDAD[curso.modalidad] || curso.modalidad));
  if (curso.materia) badges.append(el("span", "badge", curso.materia.nombre));
  if (curso.cupo.lleno) badges.append(el("span", "badge lleno", "Cupo lleno"));
  else badges.append(el("span", "badge", `${curso.cupo.disponibles} lugares`));
  tarjeta.append(badges);
  tarjeta.append(el("h3", "", curso.titulo));
  tarjeta.append(el("p", "", `${curso.tutor.nombre} ${curso.tutor.apellido} · ${curso.tutor.especialidad}`));
  const lugares = el("p", "", `${curso.cupo.inscritos} de ${curso.cupo.maximo} alumnos`);
  tarjeta.append(lugares);
  const ver = el("a", "ver", "Ver curso");
  ver.href = `curso.html?id=${curso.id}`;
  const entrar = el("a", "ver", "Entrar a la clase");
  entrar.href = `aula.html?curso=${curso.id}&leccion=1`;
  tarjeta.append(ver, entrar);
  return tarjeta;
}

const form = document.getElementById("filtros");
const estado = document.getElementById("estado");
const lista = document.getElementById("lista");
const destacadosLista = document.getElementById("destacadosLista");

async function cargarMaterias() {
  const { ok, data } = await api("/api/cursos/filtros");
  if (!ok) return;
  const select = document.getElementById("materia");
  for (const m of data.materias) {
    const opcion = el("option", "", `${m.clave} · ${m.nombre}`);
    opcion.value = m.id;
    select.append(opcion);
  }
}

async function cargar() {
  const params = new URLSearchParams();
  const q = document.getElementById("q").value.trim();
  const materia = document.getElementById("materia").value;
  const modalidad = document.getElementById("modalidad").value;
  if (q) params.set("q", q);
  if (materia) params.set("materia", materia);
  if (modalidad) params.set("modalidad", modalidad);
  if (document.getElementById("destacados").checked) params.set("destacados", "1");
  if (document.getElementById("conCupo").checked) params.set("con_cupo", "1");

  estado.textContent = "Cargando cursos...";
  const { ok, data } = await api(`/api/cursos?${params}`);
  lista.replaceChildren();
  destacadosLista.replaceChildren();
  if (!ok) {
    estado.textContent = data.error || "No se pudo cargar el catálogo.";
    return;
  }
  const cursos = data.cursos || [];
  const destacados = cursos.filter((c) => c.destacado);
  estado.textContent = cursos.length
    ? `${cursos.length} ${cursos.length === 1 ? "curso" : "cursos"}.`
    : "No hay cursos con esos filtros.";
  if (!destacados.length) destacadosLista.append(el("p", "aviso", "Ningún tutor destacado coincide con el filtro."));
  for (const curso of destacados) destacadosLista.append(tarjetaCurso(curso));
  if (!cursos.length) lista.append(el("p", "aviso", "Prueba otra materia o quita un filtro."));
  for (const curso of cursos) lista.append(tarjetaCurso(curso));
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  cargar();
});

cargarMaterias().then(cargar);
mostrarSesion();
