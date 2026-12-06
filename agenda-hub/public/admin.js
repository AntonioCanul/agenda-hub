function el(etiqueta, clase, contenido) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (contenido !== undefined) nodo.textContent = contenido;
  return nodo;
}

const contenedor = document.getElementById("solicitudes");
const estado = document.getElementById("estado");

function mostrarCampo(caja, etiqueta, valor) {
  if (!valor) return;
  const item = el("p", "", "");
  item.append(el("strong", "", `${etiqueta}: `), document.createTextNode(valor));
  caja.append(item);
}

function fechaSolicitud(valor) {
  if (!valor) return "";
  const fecha = new Date(String(valor).replace(" ", "T"));
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
}

function tarjetaSolicitud(solicitud) {
  const tarjeta = el("article", "tarjeta solicitud-admin");
  tarjeta.append(el("h2", "", `${solicitud.nombre} ${solicitud.apellido}`));
  const correo = el("a", "solicitud-email", solicitud.email);
  correo.href = `mailto:${solicitud.email}`;
  tarjeta.append(correo);

  const campos = el("div", "admin-campos");
  mostrarCampo(campos, "Especialidad", solicitud.especialidad);
  mostrarCampo(campos, "Departamento", solicitud.departamento);
  mostrarCampo(campos, "Número de empleado o cédula", solicitud.num_empleado_cedula);
  mostrarCampo(campos, "Cubículo o ubicación", solicitud.cubiculo_ubicacion);
  mostrarCampo(campos, "Experiencia y forma de enseñar", solicitud.biografia);
  const fecha = fechaSolicitud(solicitud.fecha_solicitud);
  if (fecha) mostrarCampo(campos, "Fecha de solicitud", fecha);
  tarjeta.append(campos);

  const acciones = el("div", "admin-acciones");
  for (const [accion, etiqueta, clase] of [
    ["aprobar", "Aprobar solicitud", "primario"],
    ["rechazar", "Rechazar", "boton-peligro admin-rechazar"]
  ]) {
    const boton = el("button", clase, etiqueta);
    boton.type = "button";
    boton.addEventListener("click", async () => {
      if (accion === "rechazar" && !confirm(`¿Rechazar la solicitud de ${solicitud.nombre} ${solicitud.apellido}?`)) return;
      boton.disabled = true;
      estado.textContent = accion === "aprobar" ? "Aprobando..." : "Rechazando...";
      const respuesta = await api(`/api/tutores/solicitudes/${solicitud.id}`, {
        method: "PATCH",
        body: { accion }
      });
      if (!respuesta.ok) {
        estado.textContent = respuesta.data.error || "No se pudo actualizar la solicitud.";
        boton.disabled = false;
        return;
      }
      await cargarSolicitudes();
    });
    acciones.append(boton);
  }
  tarjeta.append(acciones);
  return tarjeta;
}

async function cargarSolicitudes() {
  estado.textContent = "Cargando solicitudes...";
  const respuesta = await api("/api/tutores/solicitudes");
  if (!respuesta.ok) {
    estado.textContent = respuesta.data.error || "No se pudieron cargar las solicitudes.";
    return;
  }
  const solicitudes = respuesta.data.solicitudes || [];
  contenedor.replaceChildren();
  estado.textContent = solicitudes.length
    ? `${solicitudes.length} ${solicitudes.length === 1 ? "solicitud pendiente." : "solicitudes pendientes."}`
    : "No hay solicitudes pendientes.";
  for (const solicitud of solicitudes) contenedor.append(tarjetaSolicitud(solicitud));
}

async function iniciar() {
  const respuesta = await api("/api/auth/me");
  const usuario = respuesta.data && respuesta.data.usuario;
  if (!respuesta.ok || !usuario) {
    location.href = "login.html?next=admin.html";
    return;
  }
  if (usuario.rol !== "admin") {
    location.href = "mis-cursos.html";
    return;
  }
  document.getElementById("quien").textContent = `${usuario.nombre[0]}${usuario.apellido[0]}`.toUpperCase();
  await cargarSolicitudes();
}

document.getElementById("cerrarSesion").addEventListener("click", async () => {
  await api("/api/auth/logout", { method: "POST" });
  location.href = "index.html";
});

iniciar();
