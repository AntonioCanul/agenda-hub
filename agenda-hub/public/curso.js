function el(etiqueta, clase, contenido) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (contenido !== undefined) nodo.textContent = contenido;
  return nodo;
}

const MODALIDAD = { presencial: "Presencial", online: "En línea", hibrida: "Híbrida" };
const params = new URLSearchParams(location.search);
const id = params.get("id");
const detalle = document.getElementById("detalle");
let temporizador = null;

function hora(valor) {
  if (!valor) return "";
  const fecha = new Date(String(valor).replace(" ", "T"));
  if (Number.isNaN(fecha.getTime())) return valor;
  return fecha.toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function pintarMensajes(mensajes) {
  const caja = document.getElementById("mensajes");
  if (!caja) return;
  const alFondo = caja.scrollHeight - caja.scrollTop - caja.clientHeight < 40;
  caja.replaceChildren();
  if (!mensajes.length) caja.append(el("p", "aviso", "Todavía no hay mensajes. Escribe el primero."));
  for (const m of mensajes) {
    const burbuja = el("div", m.es_mio ? "burbuja mio" : "burbuja");
    const quien = m.es_tutor ? `${m.autor} · tutor` : m.autor;
    burbuja.append(el("strong", "", quien), el("p", "", m.contenido), el("small", "", hora(m.fecha_envio)));
    caja.append(burbuja);
  }
  if (alFondo) caja.scrollTop = caja.scrollHeight;
}

async function cargarMensajes() {
  const { ok, data } = await api(`/api/cursos/${id}/mensajes`);
  const nota = document.getElementById("chatNota");
  if (!ok) {
    if (nota) nota.textContent = data.error || "No se pudo abrir el chat.";
    return;
  }
  if (nota) nota.textContent = "";
  pintarMensajes(data.mensajes || []);
}

function panelChat(curso) {
  const panel = el("section", "panel chat");
  panel.append(el("h2", "", "Chat del curso"));
  panel.append(el("p", "meta", "Solo lo ven el tutor y quienes están inscritos."));
  if (!curso.puede_chatear) {
    panel.append(el("p", "aviso", "Inscríbete para leer y escribir en el chat."));
    return panel;
  }
  panel.append(el("div", "mensajes", ""));
  panel.lastChild.id = "mensajes";
  const nota = el("p", "estado", "");
  nota.id = "chatNota";
  const form = el("form", "chat-form");
  const input = document.createElement("input");
  input.maxLength = 2000;
  input.placeholder = "Escribe al grupo";
  input.setAttribute("aria-label", "Mensaje");
  const boton = el("button", "", "Enviar");
  boton.type = "submit";
  form.append(input, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const contenido = input.value.trim();
    if (!contenido) return;
    nota.textContent = "Enviando...";
    const { ok, data } = await api(`/api/cursos/${id}/mensajes`, { method: "POST", body: { contenido } });
    nota.textContent = ok ? "" : (data.error || "No se envió el mensaje.");
    if (ok) {
      input.value = "";
      cargarMensajes();
    }
  });
  panel.append(nota, form);
  return panel;
}

async function cargar() {
  if (temporizador) clearInterval(temporizador);
  if (!id) {
    detalle.replaceChildren(el("p", "aviso", "Falta el identificador del curso."));
    return;
  }
  const { ok, data } = await api(`/api/cursos/${id}`);
  if (!ok) {
    detalle.replaceChildren(el("p", "aviso", data.error || "No se pudo abrir el curso."));
    return;
  }
  const curso = data.curso;
  const info = el("section", "panel");
  const badges = el("div", "badges");
  if (curso.destacado) badges.append(el("span", "badge destacado", "Tutor destacado"));
  badges.append(el("span", "badge", MODALIDAD[curso.modalidad] || curso.modalidad));
  if (curso.materia) badges.append(el("span", "badge", curso.materia.nombre));
  info.append(badges);
  info.append(el("h1", "", curso.titulo));
  if (curso.descripcion) info.append(el("p", "", curso.descripcion));
  if (curso.fecha_inicio) info.append(el("p", "meta", `Inicia el ${curso.fecha_inicio}`));

  const ocupado = curso.cupo.maximo ? Math.min(100, Math.round((curso.cupo.inscritos / curso.cupo.maximo) * 100)) : 0;
  const barra = el("div", "cupo-barra");
  const relleno = document.createElement("span");
  relleno.style.width = `${ocupado}%`;
  barra.append(relleno);
  info.append(barra);
  info.append(el("p", "meta", `${curso.cupo.inscritos} de ${curso.cupo.maximo} alumnos · ${curso.cupo.disponibles} lugares libres`));

  const nota = el("p", "estado", "");
  const acciones = el("div", "acciones");
  const entrar = el("a", "ver", "Entrar a la clase");
  entrar.href = `aula.html?curso=${id}&leccion=1`;
  acciones.append(entrar);
  if (!curso.es_mio) {
    const boton = el("button", curso.inscrito ? "secundario" : "", curso.inscrito ? "Cancelar inscripción" : "Inscribirme");
    boton.addEventListener("click", async () => {
      nota.textContent = "Guardando...";
      const respuesta = curso.inscrito
        ? await api(`/api/cursos/${id}/inscripcion`, { method: "DELETE" })
        : await api(`/api/cursos/${id}/inscripcion`, { method: "POST" });
      nota.textContent = respuesta.ok
        ? (respuesta.data.mensaje || "Listo.")
        : (respuesta.data.error || "No se pudo completar.");
      if (respuesta.ok) cargar();
    });
    acciones.append(boton);
  }
  info.append(acciones, nota);

  const tutor = el("a", "tutor-mini");
  tutor.href = `tutor.html?id=${curso.tutor.id}`;
  tutor.append(el("span", "tutor-avatar", (curso.tutor.nombre[0] + curso.tutor.apellido[0]).toUpperCase()));
  const textos = el("div");
  textos.append(el("strong", "", `${curso.tutor.nombre} ${curso.tutor.apellido}`));
  textos.append(el("span", "meta", "Ver perfil de quien publica el curso"));
  tutor.append(textos);
  info.append(tutor);

  detalle.replaceChildren(info, panelChat(curso));
  if (curso.puede_chatear) {
    cargarMensajes();
    temporizador = setInterval(cargarMensajes, 5000);
  }
}

mostrarSesion();
cargar();
