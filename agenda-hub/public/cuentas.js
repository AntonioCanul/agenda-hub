function celda(valor) {
  const nodo = document.createElement("td");
  nodo.textContent = valor || "—";
  return nodo;
}

function fechaRegistro(valor) {
  if (!valor) return "—";
  const fecha = new Date(String(valor).replace(" ", "T"));
  return Number.isNaN(fecha.getTime()) ? "—" : fecha.toLocaleDateString("es-MX");
}

const panelCuentas = document.getElementById("cuentasRegistradas");
const listaCuentas = document.getElementById("listaCuentas");
const estadoCuentas = document.getElementById("estadoCuentas");
let cargandoCuentas = false;

async function actualizarCuentas() {
  if (cargandoCuentas) return;
  cargandoCuentas = true;
  estadoCuentas.textContent = "Actualizando cuentas...";
  const respuesta = await api("/api/admin/usuarios");
  cargandoCuentas = false;
  if (!respuesta.ok) {
    estadoCuentas.textContent = respuesta.data.error || "No se pudieron cargar las cuentas.";
    return;
  }

  const usuarios = respuesta.data.usuarios || [];
  listaCuentas.replaceChildren();
  for (const usuario of usuarios) {
    const fila = document.createElement("tr");
    const solicitud = usuario.estado_solicitud
      ? usuario.estado_solicitud.charAt(0).toUpperCase() + usuario.estado_solicitud.slice(1)
      : "—";
    const rol = usuario.rol === "admin" ? "Administrador"
      : usuario.rol === "tutor" ? "Maestro"
      : "Alumno";
    fila.append(
      celda(`${usuario.nombre} ${usuario.apellido}`),
      celda(usuario.email),
      celda(rol),
      celda(solicitud),
      celda(usuario.estado === "activo" ? "Activa" : "Inactiva"),
      celda(fechaRegistro(usuario.fecha_registro))
    );
    listaCuentas.append(fila);
  }
  estadoCuentas.textContent = usuarios.length
    ? `${usuarios.length} ${usuarios.length === 1 ? "cuenta registrada." : "cuentas registradas."}`
    : "Todavía no hay cuentas registradas.";
}

async function iniciarCuentas() {
  const respuesta = await api("/api/auth/me");
  const usuario = respuesta.data && respuesta.data.usuario;
  if (!respuesta.ok || !usuario) {
    location.href = "login.html?next=cuentas.html";
    return;
  }
  if (usuario.rol !== "admin") {
    location.href = "mis-cursos.html";
    return;
  }
  document.getElementById("quien").textContent = `${usuario.nombre[0]}${usuario.apellido[0]}`.toUpperCase();
  panelCuentas.hidden = false;
  await actualizarCuentas();
  setInterval(actualizarCuentas, 15000);
}

document.getElementById("cerrarSesion").addEventListener("click", async () => {
  await api("/api/auth/logout", { method: "POST" });
  location.href = "index.html";
});
document.getElementById("actualizarCuentas").addEventListener("click", actualizarCuentas);
iniciarCuentas();