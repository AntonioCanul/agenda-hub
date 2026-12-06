function el(etiqueta, clase, contenido) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (contenido !== undefined) nodo.textContent = contenido;
  return nodo;
}

const params = new URLSearchParams(location.search);
const cursoId = params.get("curso");
let vista = "contenido";
let pestana = "contenido";
let chatTab = "chat";
let recursoActivo = 0;
let datos = null;
let segundos = 0;
let reproduciendo = false;
let reloj = null;

function hora(valor) {
  if (!valor) return "";
  const fecha = new Date(String(valor).replace(" ", "T"));
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
}

function aSegundos(texto) {
  const partes = String(texto || "0:00").split(":").map(Number);
  return (partes[0] || 0) * 60 + (partes[1] || 0);
}

function formato(total) {
  const seguro = Math.max(0, total);
  return `${Math.floor(seguro / 60)}:${String(seguro % 60).padStart(2, "0")}`;
}

function leccionActual() {
  return datos.lecciones.find((l) => l.numero === datos.leccionNumero) || datos.lecciones[0];
}

function ir(numero, mantenerVista) {
  if (!numero) return;
  const url = new URL(location.href);
  url.searchParams.set("leccion", numero);
  history.pushState({}, "", url);
  if (mantenerVista) vista = mantenerVista;
  recursoActivo = 0;
  segundos = 0;
  detener();
  cargar();
}

function idYoutube(valor) {
  try {
    const url = new URL(valor);
    if (!["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be"].includes(url.hostname)) return null;
    const rutaVideo = url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})$/);
    const id = url.hostname.endsWith("youtu.be")
      ? url.pathname.slice(1)
      : url.pathname === "/watch" ? url.searchParams.get("v")
      : rutaVideo ? rutaVideo[1]
      : null;
    return url.protocol === "https:" && id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function detener() {
  reproduciendo = false;
  if (reloj) clearInterval(reloj);
  reloj = null;
}

function pintarMenu() {
  const lado = document.getElementById("lado");
  lado.replaceChildren();
  const cabecera = el("div", "lado-curso");
  cabecera.append(el("span", "grafica", "▤"));
  cabecera.append(el("strong", "", datos.curso.titulo));
  lado.append(cabecera);
  const etiqueta = el("div", "progreso-etiqueta");
  etiqueta.append(el("span", "", "Progreso del curso"), el("span", "", `${datos.progreso}%`));
  const barra = el("div", "barra");
  const relleno = document.createElement("span");
  relleno.style.width = `${datos.progreso}%`;
  barra.append(relleno);
  lado.append(etiqueta, barra);

  const menu = el("nav", "menu");
  const opciones = [
    ["contenido", "Contenido del curso"],
    ["foro", "Foro del curso"],
    ["chat", "Chat del curso"],
    ["recursos", "Recursos"],
    ["actividades", "Actividades"],
    ["evaluaciones", "Evaluaciones"],
    ["calificaciones", "Calificaciones"]
  ];
  if (datos.rol === "tutor") opciones.push(["lecciones", "Administrar lecciones"]);
  for (const [id, nombre] of opciones) {
    const boton = el("button", vista === id ? "activo" : "", nombre);
    boton.type = "button";
    boton.addEventListener("click", () => {
      if (id === "chat") {
        vista = "contenido";
        document.getElementById("textoChat")?.focus();
        return;
      }
      vista = id;
      if (id === "evaluaciones") pestana = "contenido";
      pintarMenu();
      pintarCentro();
    });
    menu.append(boton);
  }
  lado.append(menu);
}

function bloquePizarra(leccion) {
  const caja = el("div", "pizarra");
  if ((leccion.puntos || "").includes("Mediana")) {
    const curva = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    curva.setAttribute("viewBox", "0 0 200 80");
    curva.setAttribute("class", "curva");
    const camino = document.createElementNS("http://www.w3.org/2000/svg", "path");
    camino.setAttribute("d", "M10 70 C40 70 60 20 100 18 C140 16 155 70 190 70");
    camino.setAttribute("fill", "none");
    camino.setAttribute("stroke", "#d7fff0");
    camino.setAttribute("stroke-width", "2");
    curva.append(camino);
    caja.append(curva);
  }
  caja.append(el("p", "formula", leccion.formula || leccion.titulo));
  const lista = el("ul", "puntos");
  for (const punto of String(leccion.puntos || "").split("|").filter(Boolean)) lista.append(el("li", "", punto));
  const play = el("button", "play-grande");
  play.type = "button";
  play.setAttribute("aria-label", reproduciendo ? "Pausar" : "Reproducir");
  play.addEventListener("click", alternarPlay);
  caja.append(lista, play);
  return caja;
}

function alternarPlay() {
  const leccion = leccionActual();
  const duracion = aSegundos(leccion.duracion);
  reproduciendo = !reproduciendo;
  if (!reproduciendo) {
    detener();
    pintarCentro();
    return;
  }
  if (reloj) clearInterval(reloj);
  reloj = setInterval(() => {
    segundos += 1;
    const pista = document.querySelector(".pista span");
    const marca = document.getElementById("tiempo");
    if (pista) pista.style.width = `${Math.min(100, (segundos / duracion) * 100)}%`;
    if (marca) marca.textContent = `${formato(segundos)} / ${leccion.duracion}`;
    if (segundos >= duracion) detener();
  }, 1000);
  pintarCentro();
}

function vistaContenido(leccion) {
  const caja = document.createDocumentFragment();
  const recurso = leccion.recursos[recursoActivo] || leccion.recursos[0];
  const youtubeId = recurso && recurso.tipo === "video" ? idYoutube(recurso.detalle) : null;
  if (youtubeId) {
    const video = document.createElement("iframe");
    video.className = "video-embed";
    video.src = `https://www.youtube-nocookie.com/embed/${youtubeId}`;
    video.title = recurso.titulo;
    video.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    video.allowFullscreen = true;
    video.referrerPolicy = "strict-origin-when-cross-origin";
    caja.append(video);
  } else if (recurso && recurso.archivoUrl) {
    const enlace = el("a", "primario", "Abrir apuntes PDF");
    enlace.href = recurso.archivoUrl;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    caja.append(enlace);
  } else if (!recurso || recurso.tipo === "video") {
    caja.append(bloquePizarra(leccion));
    const barra = el("div", "reproductor");
    const boton = el("button", "", reproduciendo ? "❚❚" : "▶");
    boton.type = "button";
    boton.addEventListener("click", alternarPlay);
    const pista = el("div", "pista");
    const avance = document.createElement("span");
    const duracion = aSegundos(leccion.duracion) || 1;
    avance.style.width = `${Math.min(100, (segundos / duracion) * 100)}%`;
    pista.append(avance);
    barra.append(boton, pista, el("span", "", ""));
    barra.lastChild.id = "tiempo";
    barra.lastChild.textContent = `${formato(segundos)} / ${leccion.duracion}`;
    caja.append(barra);
  } else if (recurso.detalle) {
    caja.append(el("p", "detalle-recurso", recurso.detalle));
  }

  const pestanas = el("div", "pestanas");
  for (const [id, nombre] of [["contenido", "Contenido"], ["recursos", "Recursos"], ["notas", "Notas"], ["actividad", "Actividad"]]) {
    const boton = el("button", pestana === id ? "activo" : "", nombre);
    boton.type = "button";
    boton.addEventListener("click", () => { pestana = id; pintarCentro(); });
    pestanas.append(boton);
  }
  caja.append(pestanas);

  if (pestana === "contenido") {
    leccion.recursos.forEach((item, indice) => {
      const fila = el("button", indice === recursoActivo ? "recurso activo" : "recurso");
      fila.type = "button";
      fila.append(el("span", "", item.tipo === "video" ? "▶" : item.tipo === "pdf" ? "▤" : item.tipo === "ejercicio" ? "</>" : "☑"));
      fila.append(el("strong", "", item.titulo));
      fila.append(el("small", "", item.extra || (item.tipo === "pdf" ? "↓" : "›")));
      fila.addEventListener("click", () => {
        recursoActivo = indice;
        if (item.tipo === "cuestionario") vista = "evaluaciones";
        pintarMenu();
        pintarCentro();
      });
      caja.append(fila);
    });
    if (!leccion.completada) {
      const completar = el("button", "primario", "Marcar clase como completada");
      completar.type = "button";
      completar.style.marginTop = "8px";
      completar.addEventListener("click", async () => {
        const respuesta = await api(`/api/aula/${cursoId}/progreso`, { method: "POST", body: { leccionId: leccion.id } });
        document.getElementById("estadoCentro").textContent = respuesta.ok ? respuesta.data.mensaje : (respuesta.data.error || "No se pudo guardar.");
        if (respuesta.ok) cargar();
      });
      caja.append(completar, el("p", "estado", ""));
      caja.lastChild.id = "estadoCentro";
    }
  } else if (pestana === "recursos") {
    caja.append(listaRecursos(true));
  } else if (pestana === "notas") {
    caja.append(bloqueNotas(leccion));
  } else {
    caja.append(bloqueActividades(true));
  }
  return caja;
}

function listaRecursos(soloActual) {
  const caja = document.createDocumentFragment();
  const origen = soloActual ? [leccionActual()] : datos.lecciones;
  for (const leccion of origen) {
    if (!soloActual) caja.append(el("h3", "", `Lección ${leccion.numero}. ${leccion.titulo}`));
    for (const item of leccion.recursos) {
      const fila = el("div", "recurso");
      fila.append(el("strong", "", item.titulo));
      if (item.archivoUrl) {
        const enlace = el("a", "", "Abrir PDF");
        enlace.href = item.archivoUrl;
        enlace.target = "_blank";
        enlace.rel = "noopener noreferrer";
        enlace.addEventListener("click", (event) => event.stopPropagation());
        fila.append(enlace);
      } else if (item.detalle) fila.append(el("small", "", item.tipo === "video" ? "Video" : "Ver"));
      fila.addEventListener("click", () => {
        ir(leccion.numero, "contenido");
      });
      caja.append(fila);
    }
  }
  return caja;
}

function bloqueNotas(leccion) {
  const caja = el("form", "nota-box");
  const area = document.createElement("textarea");
  area.maxLength = 2000;
  area.value = datos.nota || "";
  area.placeholder = "Escribe tus apuntes de esta clase";
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", "Guardar nota");
  boton.type = "submit";
  caja.append(el("strong", "", "Notas de la clase"), area, estado, boton);
  caja.addEventListener("submit", async (event) => {
    event.preventDefault();
    estado.textContent = "Guardando...";
    const respuesta = await api(`/api/aula/${cursoId}/nota`, {
      method: "PUT",
      body: { leccionId: leccion.id, texto: area.value }
    });
    estado.textContent = respuesta.ok ? respuesta.data.mensaje : (respuesta.data.error || "No se guardó.");
  });
  return caja;
}

function campoTexto(placeholder, requerido) {
  const input = document.createElement("input");
  input.className = "campo";
  input.placeholder = placeholder;
  input.required = Boolean(requerido);
  return input;
}

function formularioLeccion() {
  const form = el("form", "nota-box");
  form.append(el("strong", "", "Crear una lección"));
  const titulo = campoTexto("Título de la lección", true);
  titulo.maxLength = 150;
  const resumen = document.createElement("textarea");
  resumen.maxLength = 500;
  resumen.placeholder = "Descripción breve de la lección";
  const duracion = campoTexto("Duración (minutos:segundos)", false);
  duracion.value = "08:00";
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", "Crear lección");
  boton.type = "submit";
  form.append(titulo, resumen, duracion, estado, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    estado.textContent = "Creando...";
    const respuesta = await api(`/api/aula/${cursoId}/lecciones`, {
      method: "POST",
      body: { titulo: titulo.value, resumen: resumen.value, duracion: duracion.value || "08:00" }
    });
    if (!respuesta.ok) {
      estado.textContent = respuesta.data.error || "No se pudo crear la lección.";
      return;
    }
    ir(respuesta.data.numero, "lecciones");
  });
  return form;
}

function formularioVideo(leccion) {
  const form = el("form", "nota-box");
  form.append(el("strong", "", "Agregar video de YouTube"));
  const titulo = campoTexto("Título del video", true);
  titulo.maxLength = 150;
  const url = campoTexto("Enlace de YouTube", true);
  url.type = "url";
  url.placeholder = "https://www.youtube.com/watch?v=...";
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", "Agregar video");
  boton.type = "submit";
  form.append(titulo, url, estado, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    estado.textContent = "Guardando...";
    const respuesta = await api(`/api/aula/${cursoId}/lecciones/${leccion.id}/recursos/video`, {
      method: "POST",
      body: { titulo: titulo.value, url: url.value }
    });
    if (!respuesta.ok) {
      estado.textContent = respuesta.data.error || "No se pudo agregar el video.";
      return;
    }
    cargar();
  });
  return form;
}

function formularioPdf(leccion) {
  const form = el("form", "nota-box");
  form.append(el("strong", "", "Subir apuntes PDF"));
  const titulo = campoTexto("Título de los apuntes", true);
  titulo.maxLength = 150;
  const archivo = document.createElement("input");
  archivo.type = "file";
  archivo.accept = ".pdf,application/pdf";
  archivo.required = true;
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", "Subir PDF");
  boton.type = "submit";
  form.append(titulo, archivo, estado, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!archivo.files[0]) {
      estado.textContent = "Selecciona un archivo PDF.";
      return;
    }
    const cuerpo = new FormData();
    cuerpo.append("titulo", titulo.value);
    cuerpo.append("archivo", archivo.files[0]);
    estado.textContent = "Subiendo...";
    const respuesta = await enviarArchivo(
      `/api/aula/${cursoId}/lecciones/${leccion.id}/recursos/pdf`,
      cuerpo
    );
    if (!respuesta.ok) {
      estado.textContent = respuesta.data.error || "No se pudo subir el PDF.";
      return;
    }
    cargar();
  });
  return form;
}

function bloqueGestionLecciones(leccion) {
  const caja = el("section", "gestion-curso");
  caja.append(el("h2", "", "Administrar lecciones"));
  caja.append(formularioLeccion());

  if (!datos.lecciones.length) {
    caja.append(el("p", "aviso", "Este curso todavía no tiene lecciones. Crea la primera para empezar a preparar el aula."));
    return caja;
  }

  const lista = el("div", "gestion-lecciones");
  for (const item of datos.lecciones) {
    const fila = el("div", "gestion-leccion");
    const enlace = el("a", "", `${item.numero}. ${item.titulo}`);
    enlace.href = `aula.html?curso=${cursoId}&leccion=${item.numero}`;
    enlace.addEventListener("click", (event) => {
      event.preventDefault();
      ir(item.numero, "lecciones");
    });
    const eliminar = el("button", "boton-peligro", "Eliminar");
    eliminar.type = "button";
    eliminar.addEventListener("click", async () => {
      if (!confirm(`¿Eliminar la lección "${item.titulo}"? Sus actividades y evaluaciones quedarán desvinculadas del curso.`)) return;
      const respuesta = await api(`/api/aula/${cursoId}/lecciones/${item.id}`, { method: "DELETE" });
      if (!respuesta.ok) {
        alert(respuesta.data.error || "No se pudo eliminar la lección.");
        return;
      }
      cargar();
    });
    fila.append(enlace, eliminar);
    lista.append(fila);
  }
  caja.append(lista);

  if (leccion) {
    const recursos = el("section", "gestion-recursos");
    recursos.append(el("h3", "", `Recursos de la lección ${leccion.numero}: ${leccion.titulo}`));
    recursos.append(formularioVideo(leccion), formularioPdf(leccion));
    for (const recurso of leccion.recursos) {
      const fila = el("div", "gestion-leccion");
      fila.append(el("span", "", `${recurso.tipo === "video" ? "Video" : "PDF"} · ${recurso.titulo}`));
      const eliminar = el("button", "boton-peligro", "Eliminar");
      eliminar.type = "button";
      eliminar.addEventListener("click", async () => {
        if (!confirm(`¿Eliminar el recurso "${recurso.titulo}"?`)) return;
        const respuesta = await api(`/api/aula/${cursoId}/recursos/${recurso.id}`, { method: "DELETE" });
        if (!respuesta.ok) {
          alert(respuesta.data.error || "No se pudo eliminar el recurso.");
          return;
        }
        cargar();
      });
      fila.append(eliminar);
      recursos.append(fila);
    }
    caja.append(recursos);
  }
  return caja;
}

function actividadesDe(soloLeccion) {
  const lista = datos.actividades || [];
  if (!soloLeccion) return lista;
  const id = leccionActual().id;
  return lista.filter((a) => a.leccionId === id);
}

function formularioActividad() {
  const form = el("form", "nota-box");
  form.append(el("strong", "", "Nueva actividad"));
  const titulo = campoTexto("Título de la actividad", true);
  titulo.maxLength = 150;
  const instrucciones = document.createElement("textarea");
  instrucciones.maxLength = 2000;
  instrucciones.required = true;
  instrucciones.placeholder = "Instrucciones para el alumno";
  const fecha = document.createElement("input");
  fecha.type = "date";
  fecha.className = "campo";
  const vincular = el("label", "");
  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = true;
  vincular.append(check, document.createTextNode(" Vincular a esta clase"));
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", "Publicar actividad");
  boton.type = "submit";
  form.append(titulo, instrucciones, fecha, vincular, estado, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    estado.textContent = "Publicando...";
    const respuesta = await api(`/api/aula/${cursoId}/actividades`, {
      method: "POST",
      body: {
        titulo: titulo.value,
        descripcion: instrucciones.value,
        fecha_entrega: fecha.value || null,
        leccionId: check.checked ? leccionActual().id : null
      }
    });
    estado.textContent = respuesta.ok ? respuesta.data.mensaje : (respuesta.data.error || "No se publicó.");
    if (respuesta.ok) cargar();
  });
  return form;
}

async function enviarArchivo(ruta, formData) {
  try {
    const respuesta = await fetch(ruta, { method: "POST", body: formData, credentials: "same-origin" });
    const data = await respuesta.json().catch(() => ({}));
    return { ok: respuesta.ok, data };
  } catch {
    return { ok: false, data: { error: "No se pudo conectar con el servidor." } };
  }
}

function tarjetaActividad(actividad) {
  const tarjeta = el("article", "tarjeta");
  tarjeta.append(el("h3", "", actividad.titulo));
  tarjeta.append(el("p", "", actividad.descripcion));
  const meta = [actividad.numero ? `Lección ${actividad.numero}` : "Todo el curso"];
  if (actividad.fecha_entrega) meta.push(`Entrega: ${actividad.fecha_entrega}`);
  tarjeta.append(el("p", "aviso", meta.join(" · ")));

  if (datos.rol === "tutor") {
    if (!actividad.entregas.length) tarjeta.append(el("p", "aviso", "Nadie ha entregado todavía."));
    for (const entrega of actividad.entregas) {
      const fila = el("p", "");
      fila.append(document.createTextNode(`${entrega.alumno}: ${entrega.nombre} `));
      const enlace = el("a", "", "Descargar");
      enlace.href = `/api/aula/${cursoId}/entregas/${entrega.id}/archivo`;
      fila.append(enlace);
      if (entrega.comentario) fila.append(document.createTextNode(` — ${entrega.comentario}`));
      tarjeta.append(fila);
    }
    return tarjeta;
  }

  const mia = actividad.entregas.find((e) => e.mia);
  if (mia) {
    const fila = el("p", "");
    fila.append(document.createTextNode(`Ya enviaste ${mia.nombre}. `));
    const enlace = el("a", "", "Ver archivo");
    enlace.href = `/api/aula/${cursoId}/entregas/${mia.id}/archivo`;
    fila.append(enlace);
    tarjeta.append(fila);
  }
  const form = el("form", "fila-form");
  const archivo = document.createElement("input");
  archivo.type = "file";
  archivo.required = !mia;
  archivo.accept = ".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt,.zip";
  const comentario = campoTexto(mia ? "Puedes reemplazar el archivo" : "Comentario opcional", false);
  comentario.maxLength = 1000;
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", mia ? "Reemplazar entrega" : "Subir actividad");
  boton.type = "submit";
  form.append(archivo, comentario, estado, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!archivo.files[0]) {
      estado.textContent = "Elige un archivo.";
      return;
    }
    const cuerpo = new FormData();
    cuerpo.append("archivo", archivo.files[0]);
    cuerpo.append("comentario", comentario.value);
    estado.textContent = "Subiendo...";
    const respuesta = await enviarArchivo(`/api/aula/${cursoId}/actividades/${actividad.id}/entrega`, cuerpo);
    estado.textContent = respuesta.ok ? respuesta.data.mensaje : (respuesta.data.error || "No se envió.");
    if (respuesta.ok) cargar();
  });
  tarjeta.append(form);
  return tarjeta;
}

function bloqueActividades(soloLeccion) {
  const caja = document.createDocumentFragment();
  if (datos.rol === "tutor") caja.append(formularioActividad());
  const lista = actividadesDe(soloLeccion);
  if (!lista.length) caja.append(el("p", "aviso", "Todavía no hay actividades publicadas."));
  for (const actividad of lista) caja.append(tarjetaActividad(actividad));
  return caja;
}

function preguntaNueva() {
  const bloque = el("div", "pregunta-nueva");
  const enunciado = campoTexto("Pregunta", true);
  enunciado.maxLength = 300;
  const a = campoTexto("Opción A", true);
  const b = campoTexto("Opción B", true);
  const c = campoTexto("Opción C", true);
  for (const input of [a, b, c]) input.maxLength = 200;
  const correcta = document.createElement("select");
  correcta.className = "campo";
  for (const [valor, nombre] of [["a", "Correcta: A"], ["b", "Correcta: B"], ["c", "Correcta: C"]]) {
    const opcion = el("option", "", nombre);
    opcion.value = valor;
    correcta.append(opcion);
  }
  bloque.append(enunciado, a, b, c, correcta);
  bloque.datos = () => ({
    enunciado: enunciado.value,
    opcion_a: a.value,
    opcion_b: b.value,
    opcion_c: c.value,
    correcta: correcta.value
  });
  return bloque;
}

function formularioEvaluacion() {
  const form = el("form", "nota-box");
  form.append(el("strong", "", "Nueva evaluación"));
  const titulo = campoTexto("Título de la evaluación", true);
  titulo.maxLength = 150;
  const descripcion = campoTexto("Indicaciones", false);
  descripcion.maxLength = 1000;
  const preguntas = el("div", "");
  const primera = preguntaNueva();
  preguntas.append(primera);
  const agregar = el("button", "", "Agregar pregunta");
  agregar.type = "button";
  agregar.addEventListener("click", () => {
    if (preguntas.children.length >= 8) return;
    preguntas.append(preguntaNueva());
  });
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", "Publicar evaluación");
  boton.type = "submit";
  form.append(titulo, descripcion, preguntas, agregar, estado, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    estado.textContent = "Publicando...";
    const respuesta = await api(`/api/aula/${cursoId}/evaluaciones`, {
      method: "POST",
      body: {
        titulo: titulo.value,
        descripcion: descripcion.value,
        leccionId: leccionActual().id,
        preguntas: [...preguntas.children].map((nodo) => nodo.datos())
      }
    });
    estado.textContent = respuesta.ok ? respuesta.data.mensaje : (respuesta.data.error || "No se publicó.");
    if (respuesta.ok) cargar();
  });
  return form;
}

function tarjetaEvaluacion(evaluacion) {
  const tarjeta = el("article", "tarjeta");
  tarjeta.append(el("h3", "", evaluacion.titulo));
  if (evaluacion.descripcion) tarjeta.append(el("p", "", evaluacion.descripcion));
  if (evaluacion.numero) tarjeta.append(el("p", "aviso", `Lección ${evaluacion.numero}`));
  const mio = (evaluacion.intentos || []).find((i) => i.mio);

  if (datos.rol === "tutor") {
    if (evaluacion.preguntas[0] && evaluacion.preguntas[0].correcta) {
      tarjeta.append(el("p", "aviso", `${evaluacion.preguntas.length} preguntas.`));
    }
    if (!evaluacion.intentos.length) tarjeta.append(el("p", "aviso", "Nadie la ha contestado."));
    for (const intento of evaluacion.intentos) {
      tarjeta.append(el("p", "", `${intento.alumno}: ${intento.puntaje} puntos`));
    }
    return tarjeta;
  }

  if (mio) {
    tarjeta.append(el("p", "", `Tu puntaje: ${mio.puntaje}.`));
    return tarjeta;
  }

  const form = el("form", "");
  for (const pregunta of evaluacion.preguntas) {
    const bloque = el("fieldset", "preg");
    bloque.append(el("p", "", pregunta.enunciado));
    for (const opcion of ["a", "b", "c"]) {
      const label = el("label", "");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `e${evaluacion.id}p${pregunta.id}`;
      radio.value = opcion;
      radio.required = true;
      label.append(radio, document.createTextNode(` ${pregunta[`opcion_${opcion}`]}`));
      bloque.append(label);
    }
    form.append(bloque);
  }
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", "Enviar evaluación");
  boton.type = "submit";
  form.append(estado, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const respuestas = {};
    for (const pregunta of evaluacion.preguntas) {
      const elegido = form.querySelector(`input[name="e${evaluacion.id}p${pregunta.id}"]:checked`);
      respuestas[pregunta.id] = elegido ? elegido.value : "";
    }
    estado.textContent = "Calificando...";
    const respuesta = await api(`/api/aula/${cursoId}/evaluaciones/${evaluacion.id}/responder`, {
      method: "POST",
      body: { respuestas }
    });
    if (!respuesta.ok) {
      estado.textContent = respuesta.data.error || "No se pudo enviar.";
      return;
    }
    estado.textContent = `Puntaje: ${respuesta.data.puntaje}.`;
    cargar();
  });
  tarjeta.append(form);
  return tarjeta;
}

function bloqueEvaluacionesNuevas() {
  const caja = document.createDocumentFragment();
  if (datos.rol === "tutor") caja.append(formularioEvaluacion());
  const lista = datos.evaluaciones || [];
  if (!lista.length) caja.append(el("p", "aviso", "El maestro todavía no publica evaluaciones."));
  for (const evaluacion of lista) caja.append(tarjetaEvaluacion(evaluacion));
  caja.append(el("h3", "", `Cuestionario de la lección ${leccionActual().numero}`));
  return caja;
}

function bloqueEvaluacion(leccion) {
  const caja = el("form", "");
  caja.append(el("p", "detalle-recurso", `Cuestionario de la lección ${leccion.numero}.`));
  if (datos.resultado !== null) {
    caja.append(el("p", "", `Ya enviaste este cuestionario. Tu puntaje: ${datos.resultado}.`));
    return caja;
  }
  if (!datos.preguntas.length) {
    caja.append(el("p", "aviso", "Esta clase no tiene preguntas."));
    return caja;
  }
  for (const pregunta of datos.preguntas) {
    const bloque = el("fieldset", "preg");
    bloque.append(el("p", "", pregunta.enunciado));
    for (const opcion of ["a", "b", "c"]) {
      const label = el("label", "");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `p${pregunta.id}`;
      radio.value = opcion;
      radio.required = true;
      label.append(radio, document.createTextNode(` ${pregunta[`opcion_${opcion}`]}`));
      bloque.append(label);
    }
    caja.append(bloque);
  }
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", "Enviar cuestionario");
  boton.type = "submit";
  caja.append(estado, boton);
  caja.addEventListener("submit", async (event) => {
    event.preventDefault();
    const respuestas = {};
    for (const pregunta of datos.preguntas) {
      const elegido = caja.querySelector(`input[name="p${pregunta.id}"]:checked`);
      respuestas[pregunta.id] = elegido ? elegido.value : "";
    }
    estado.textContent = "Calificando...";
    const respuesta = await api(`/api/aula/${cursoId}/evaluacion`, {
      method: "POST",
      body: { leccionId: leccion.id, respuestas }
    });
    if (!respuesta.ok) {
      estado.textContent = respuesta.data.error || "No se pudo enviar.";
      return;
    }
    estado.textContent = `Puntaje: ${respuesta.data.puntaje}.`;
    cargar();
  });
  return caja;
}

function bloqueForo() {
  const caja = document.createDocumentFragment();
  const form = el("form", "nota-box");
  const titulo = document.createElement("input");
  titulo.className = "campo";
  titulo.maxLength = 120;
  titulo.placeholder = "Título";
  titulo.required = true;
  const texto = document.createElement("textarea");
  texto.maxLength = 2000;
  texto.required = true;
  texto.placeholder = "Escribe en el foro";
  const estado = el("p", "estado", "");
  const boton = el("button", "primario", "Publicar");
  boton.type = "submit";
  form.append(titulo, texto, estado, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    estado.textContent = "Publicando...";
    const respuesta = await api(`/api/aula/${cursoId}/foro`, {
      method: "POST",
      body: { titulo: titulo.value, contenido: texto.value }
    });
    estado.textContent = respuesta.ok ? respuesta.data.mensaje : (respuesta.data.error || "No se publicó.");
    if (respuesta.ok) cargar();
  });
  caja.append(form);
  if (!datos.foro.length) caja.append(el("p", "aviso", "Todavía no hay temas."));
  for (const tema of datos.foro) {
    const item = el("article", "foro-item");
    item.append(el("h3", "", tema.titulo), el("p", "", tema.contenido), el("small", "", `${tema.autor} · ${hora(tema.fecha_envio)}`));
    caja.append(item);
  }
  return caja;
}

function bloqueCalificaciones() {
  const tabla = document.createElement("table");
  const cabeza = document.createElement("thead");
  const fila = document.createElement("tr");
  for (const nombre of ["Alumno", "Clase", "Puntaje"]) fila.append(el("th", "", nombre));
  cabeza.append(fila);
  const cuerpo = document.createElement("tbody");
  if (!datos.calificaciones.length) cuerpo.append(el("tr", ""));
  for (const nota of datos.calificaciones) {
    const tr = document.createElement("tr");
    tr.append(
      el("td", "", nota.alumno),
      el("td", "", `${nota.numero}. ${nota.leccion}`),
      el("td", "", nota.puntaje === null ? "Sin presentar" : String(nota.puntaje))
    );
    cuerpo.append(tr);
  }
  tabla.append(cabeza, cuerpo);
  const caja = document.createDocumentFragment();
  caja.append(el("p", "detalle-recurso", datos.rol === "tutor" ? "Ves las calificaciones de todos los alumnos." : "Estas son tus calificaciones."));
  caja.append(el("h3", "", "Cuestionarios de clase"));
  caja.append(tabla);
  caja.append(el("h3", "", "Evaluaciones"));
  const evals = document.createElement("table");
  const cabezaEval = document.createElement("thead");
  const filaEval = document.createElement("tr");
  for (const nombre of ["Alumno", "Evaluación", "Puntaje"]) filaEval.append(el("th", "", nombre));
  cabezaEval.append(filaEval);
  const cuerpoEval = document.createElement("tbody");
  let hayIntentos = false;
  for (const evaluacion of datos.evaluaciones || []) {
    for (const intento of evaluacion.intentos || []) {
      hayIntentos = true;
      const tr = document.createElement("tr");
      tr.append(el("td", "", intento.alumno), el("td", "", evaluacion.titulo), el("td", "", String(intento.puntaje)));
      cuerpoEval.append(tr);
    }
  }
  if (!hayIntentos) {
    const tr = document.createElement("tr");
    tr.append(el("td", "", "Sin intentos"));
    cuerpoEval.append(tr);
  }
  evals.append(cabezaEval, cuerpoEval);
  caja.append(evals);
  return caja;
}

function pintarCentro() {
  const centro = document.getElementById("centro");
  const leccion = leccionActual();
  centro.replaceChildren();
  if (!leccion) {
    centro.append(el("div", "centro-head", ""));
    centro.lastChild.append(el("h1", "", datos.curso.titulo));
    if (datos.rol === "tutor") {
      centro.append(bloqueGestionLecciones(null));
    } else {
      centro.append(el("p", "aviso", "El maestro todavía no ha creado lecciones para este curso."));
    }
    return;
  }
  const cabeza = el("div", "centro-head");
  const titulo = vista === "foro" ? "Foro del curso"
    : vista === "recursos" ? "Recursos"
    : vista === "actividades" ? "Actividades"
    : vista === "evaluaciones" ? "Evaluaciones"
    : vista === "calificaciones" ? "Calificaciones"
    : vista === "lecciones" ? "Administrar lecciones"
    : `Lección ${leccion.numero}: ${leccion.titulo}`;
  cabeza.append(el("h1", "", titulo));
  const flechas = el("div", "flechas");
  if (datos.anterior) {
    const atras = el("a", "", "‹");
    atras.href = `aula.html?curso=${cursoId}&leccion=${datos.anterior}`;
    atras.addEventListener("click", (event) => { event.preventDefault(); ir(datos.anterior, vista); });
    flechas.append(atras);
  } else flechas.append(el("span", "", "‹"));
  if (datos.siguiente) {
    const adelante = el("a", "", "›");
    adelante.href = `aula.html?curso=${cursoId}&leccion=${datos.siguiente}`;
    adelante.addEventListener("click", (event) => { event.preventDefault(); ir(datos.siguiente, vista); });
    flechas.append(adelante);
  } else flechas.append(el("span", "", "›"));
  cabeza.append(flechas);
  centro.append(cabeza);

  if (vista === "foro") centro.append(bloqueForo());
  else if (vista === "recursos") centro.append(listaRecursos(false));
  else if (vista === "actividades") centro.append(bloqueActividades(false));
  else if (vista === "lecciones") centro.append(bloqueGestionLecciones(leccion));
  else if (vista === "evaluaciones") {
    centro.append(bloqueEvaluacionesNuevas());
    centro.append(bloqueEvaluacion(leccion));
  } else if (vista === "calificaciones") centro.append(bloqueCalificaciones());
  else centro.append(vistaContenido(leccion));
}

function pintarMensajes(mensajes) {
  const caja = document.getElementById("mensajes");
  if (!caja) return;
  caja.replaceChildren();
  if (!mensajes.length) caja.append(el("p", "aviso", "El chat del curso está vacío."));
  let dia = "";
  for (const mensaje of mensajes) {
    const fecha = hora(mensaje.fecha_envio);
    if (!dia) {
      dia = "hoy";
      caja.append(el("p", "aviso", "Hoy"));
    }
    const item = el("article", "msg");
    const iniciales = mensaje.autor.split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase();
    item.append(el("span", "iniciales", iniciales));
    const cuerpo = el("div");
    const cabecera = document.createElement("header");
    cabecera.append(el("strong", "", mensaje.autor));
    if (mensaje.es_tutor) cabecera.append(el("span", "etiqueta", "Tutor"));
    cabecera.append(el("time", "", fecha));
    const globo = el("p", mensaje.es_tutor ? "globo tutor" : "globo", mensaje.contenido);
    cuerpo.append(cabecera, globo);
    item.append(cuerpo);
    caja.append(item);
  }
  caja.scrollTop = caja.scrollHeight;
}

async function cargarMensajes() {
  const { ok, data } = await api(`/api/cursos/${cursoId}/mensajes`);
  if (!ok) return;
  pintarMensajes(data.mensajes || []);
}

function pintarChat() {
  const chat = document.getElementById("chat");
  const activo = document.activeElement && document.activeElement.id === "textoChat";
  if (chat.dataset.listo === "1" && chatTab === "chat" && !activo) {
    cargarMensajes();
    return;
  }
  chat.replaceChildren();
  chat.dataset.listo = "1";
  const cabeza = el("div", "chat-head");
  cabeza.append(el("span", "burbuja-icono", "💬"));
  const textos = el("div");
  textos.append(el("h2", "", "Chat del curso"));
  textos.append(el("p", "", datos.curso.titulo));
  cabeza.append(textos, el("span", "chip", `${datos.participantes.length} participantes`));
  const tabs = el("div", "chat-tabs");
  for (const [id, nombre] of [["chat", "Chat"], ["participantes", "Participantes"], ["archivos", "Archivos"]]) {
    const boton = el("button", chatTab === id ? "activo" : "", nombre);
    boton.type = "button";
    boton.addEventListener("click", () => { chatTab = id; chat.dataset.listo = ""; pintarChat(); });
    tabs.append(boton);
  }
  chat.append(cabeza, tabs);
  if (chatTab === "participantes") {
    const lista = el("div", "mensajes");
    for (const persona of datos.participantes) {
      const fila = el("div", "persona");
      fila.append(el("strong", "", persona.nombre), el("p", "", persona.rol === "tutor" ? "Tutor" : "Alumno"));
      lista.append(fila);
    }
    chat.append(lista);
    return;
  }
  if (chatTab === "archivos") {
    const lista = el("div", "mensajes");
    for (const leccion of datos.lecciones) {
      for (const recurso of leccion.recursos.filter((r) => r.tipo === "pdf" || r.tipo === "ejercicio")) {
        lista.append(el("div", "persona", `${leccion.numero}. ${recurso.titulo}`));
      }
    }
    chat.append(lista);
    return;
  }
  const mensajes = el("div", "mensajes");
  mensajes.id = "mensajes";
  const form = el("form", "chat-form");
  const input = document.createElement("input");
  input.id = "textoChat";
  input.maxLength = 2000;
  input.placeholder = "Escribe un mensaje...";
  input.setAttribute("aria-label", "Mensaje");
  const boton = el("button", "", "➤");
  boton.type = "submit";
  form.append(input, boton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const contenido = input.value.trim();
    if (!contenido) return;
    const respuesta = await api(`/api/cursos/${cursoId}/mensajes`, { method: "POST", body: { contenido } });
    if (respuesta.ok) {
      input.value = "";
      cargarMensajes();
    }
  });
  chat.append(mensajes, form);
  cargarMensajes();
}

async function cargar() {
  if (!cursoId) {
    document.getElementById("centro").replaceChildren(el("p", "aviso", "Falta el curso."));
    return;
  }
  const leccion = new URLSearchParams(location.search).get("leccion") || "";
  const { ok, status, data } = await api(`/api/aula/${cursoId}?leccion=${leccion}`);
  if (status === 401) {
    location.href = `login.html?next=${encodeURIComponent(location.pathname.split("/").pop() + location.search)}`;
    return;
  }
  if (!ok) {
    document.getElementById("centro").replaceChildren(el("p", "aviso", data.error || "No se pudo abrir el aula."));
    return;
  }
  datos = data;
  document.title = `${data.curso.titulo} | Agenda-hub`;
  const miga = document.getElementById("crumb");
  miga.replaceChildren(el("a", "", "Mis cursos"), el("span", "", "›"), el("strong", "", data.curso.titulo));
  miga.firstChild.href = "mis-cursos.html";
  pintarMenu();
  pintarCentro();
  pintarChat();
}

window.addEventListener("popstate", cargar);
cargar();
api("/api/auth/me").then(({ ok, data }) => {
  if (ok && data.usuario) {
    const quien = document.getElementById("quien");
    quien.textContent = (data.usuario.nombre[0] + data.usuario.apellido[0]).toUpperCase();
  }
});
setInterval(() => { if (chatTab === "chat") cargarMensajes(); }, 5000);
