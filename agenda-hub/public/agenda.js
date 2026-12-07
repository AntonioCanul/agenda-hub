function el(etiqueta, clase, contenido) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (contenido !== undefined) nodo.textContent = contenido;
  return nodo;
}

// ---------- Fechas (las fechas llegan como "YYYY-MM-DD") ----------
function aFecha(texto) {
  const [a, m, d] = String(texto).slice(0, 10).split("-").map(Number);
  return new Date(a, m - 1, d);
}

function hoyLocal() {
  const ahora = new Date();
  return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
}

function diasHasta(texto) {
  return Math.round((aFecha(texto) - hoyLocal()) / 86400000);
}

function titularDia(texto) {
  const dias = diasHasta(texto);
  let fecha = aFecha(texto).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
  fecha = fecha.charAt(0).toUpperCase() + fecha.slice(1);
  let relativo = "";
  if (dias === 0) relativo = "Hoy";
  else if (dias === 1) relativo = "Mañana";
  else if (dias === -1) relativo = "Ayer";
  else if (dias > 1 && dias <= 7) relativo = `En ${dias} días`;
  else if (dias < -1) relativo = `Hace ${-dias} días`;
  return { fecha, relativo };
}

// ---------- Agenda ----------
function estadoDeEvento(evento) {
  const dias = diasHasta(evento.fecha);
  if (evento.tipo === "curso") {
    return { clase: dias < 0 ? "neutra" : dias === 0 ? "hoy" : "", texto: dias < 0 ? "Iniciado" : dias === 0 ? "Empieza hoy" : "Próximo inicio", pendiente: false };
  }
  if (evento.es_mio) {
    const n = evento.total_entregas;
    return { clase: dias === 0 ? "hoy" : dias < 0 ? "neutra" : "", texto: `${n} ${n === 1 ? "entrega" : "entregas"}`, pendiente: false };
  }
  if (evento.entregada) return { clase: "hecha", texto: "Entregada", pendiente: false };
  if (dias < 0) return { clase: "vencida", texto: "Vencida", pendiente: true };
  if (dias === 0) return { clase: "hoy", texto: "Vence hoy", pendiente: true };
  return { clase: "", texto: "Pendiente", pendiente: true };
}

function filaAgenda(evento) {
  const estado = estadoDeEvento(evento);
  const dias = diasHasta(evento.fecha);
  const clases = ["curso-fila", "agenda-item"];
  if (estado.clase === "vencida" || estado.clase === "hoy" || estado.clase === "hecha") clases.push(estado.clase);
  if (dias < 0 && estado.clase !== "vencida") clases.push("pasada");

  const fila = el("article", clases.join(" "));
  const texto = el("div");
  texto.append(
    el("h2", "", evento.titulo),
    el("p", "", `${evento.tipo === "actividad" ? "Actividad" : "Curso"} · ${evento.curso}`)
  );

  const acciones = el("div", "acciones-curso");
  acciones.append(el("span", `etiqueta ${estado.clase}`.trim(), estado.texto));
  const enlace = el("a", "", "Abrir");
  enlace.href = `aula.html?curso=${evento.id_curso}&leccion=1`;
  acciones.append(enlace);

  fila.append(texto, acciones);
  return fila;
}

function pintarGrupo(contenedor, eventos) {
  let ultimaFecha = null;
  for (const evento of eventos) {
    if (evento.fecha !== ultimaFecha) {
      ultimaFecha = evento.fecha;
      const { fecha, relativo } = titularDia(evento.fecha);
      const titulo = el("h3", "agenda-dia", fecha);
      if (relativo) titulo.append(el("small", "", relativo));
      contenedor.append(titulo);
    }
    contenedor.append(filaAgenda(evento));
  }
}

async function cargarAgenda() {
  const estado = document.getElementById("estado");
  const agenda = document.getElementById("agendaLista");

  const { ok, data } = await api("/api/agenda");
  if (!ok) {
    estado.textContent = data.error || "No se pudo cargar la agenda.";
    return;
  }

  const eventos = data.eventos || [];
  if (!eventos.length) {
    estado.textContent = "Todavía no hay fechas en tu agenda. Aquí aparecerán el inicio de tus cursos y las entregas de tus actividades.";
    return;
  }

  const proximos = eventos.filter((e) => diasHasta(e.fecha) >= 0);
  // Lo vencido sin entregar se queda a la vista; lo demás pasado va en "Anteriores"
  const vencidos = eventos.filter((e) => diasHasta(e.fecha) < 0 && estadoDeEvento(e).pendiente);
  const anteriores = eventos
    .filter((e) => diasHasta(e.fecha) < 0 && !estadoDeEvento(e).pendiente)
    .reverse();

  const pendientes = proximos.filter((e) => estadoDeEvento(e).pendiente).length;
  const partes = [];
  if (vencidos.length) partes.push(`${vencidos.length} ${vencidos.length === 1 ? "vencida" : "vencidas"}`);
  if (pendientes) partes.push(`${pendientes} ${pendientes === 1 ? "pendiente" : "pendientes"}`);
  estado.textContent = partes.length ? partes.join(" · ") : "Estás al día.";

  if (vencidos.length) {
    agenda.append(el("h3", "agenda-dia", "Vencidas sin entregar"));
    for (const evento of vencidos) agenda.append(filaAgenda(evento));
  }
  if (proximos.length) {
    pintarGrupo(agenda, proximos);
  } else if (!vencidos.length) {
    agenda.append(el("p", "aviso", "No tienes fechas próximas."));
  }
  if (anteriores.length) {
    const detalle = el("details", "agenda-anteriores");
    detalle.append(el("summary", "", `Anteriores (${anteriores.length})`));
    const caja = el("div");
    pintarGrupo(caja, anteriores);
    detalle.append(caja);
    agenda.append(detalle);
  }
}

(async function iniciar() {
  const sesion = await api("/api/auth/me");
  if (!sesion.ok || !sesion.data.usuario) {
    location.href = "login.html?next=agenda.html";
    return;
  }
  const usuario = sesion.data.usuario;
  const quien = document.getElementById("quien");
  quien.textContent = (usuario.nombre[0] + usuario.apellido[0]).toUpperCase();
  quien.href = "perfil.html";
  await cargarAgenda();
})();