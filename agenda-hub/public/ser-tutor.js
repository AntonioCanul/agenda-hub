const tutorForm = document.getElementById("tutorForm");
const tutorMessage = document.getElementById("tutorMessage");
const bloqueCuenta = document.getElementById("datosCuentaTutor");
let tieneSesion = false;

function obtenerCampoCuenta(ids, names) {
  for (const id of ids) {
    const el = document.getElementById(id);
    if (el) return el;
  }
  for (const name of names) {
    if (tutorForm.elements[name]) return tutorForm.elements[name];
  }
  return null;
}

const inputNombre = obtenerCampoCuenta(["tutorNombre"], ["nombre"]);
const inputApellido = obtenerCampoCuenta(["tutorApellido"], ["apellido"]);
const inputEmail = obtenerCampoCuenta(["tutorEmail", "tutorCorreo"], ["email", "correo"]);
const inputPassword = obtenerCampoCuenta(["tutorPassword", "tutorContrasena"], ["password", "contrasena"]);

(async () => {
  try {
    const sesion = await obtenerSesion();
    tieneSesion = Boolean(sesion && sesion.usuario);
  } catch {
    tieneSesion = false;
  }

  if (bloqueCuenta) {
    bloqueCuenta.hidden = tieneSesion;
    for (const campo of [inputNombre, inputApellido, inputEmail, inputPassword]) {
      if (campo) campo.required = !tieneSesion;
    }
  }
})();

tutorForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!tutorForm.reportValidity()) return;

  const boton = tutorForm.querySelector("button[type=submit]");
  boton.disabled = true;
  tutorMessage.textContent = "Enviando solicitud...";

  const cuerpo = {
    especialidad: tutorForm.elements.especialidad.value,
    departamento: tutorForm.elements.departamento.value,
    num_empleado_cedula: tutorForm.elements.num_empleado_cedula.value,
    cubiculo_ubicacion: tutorForm.elements.cubiculo_ubicacion.value,
    biografia: tutorForm.elements.biografia.value
  };

  if (!tieneSesion) {
    cuerpo.nombre = inputNombre ? inputNombre.value : "";
    cuerpo.apellido = inputApellido ? inputApellido.value : "";
    cuerpo.email = inputEmail ? inputEmail.value : "";
    cuerpo.password = inputPassword ? inputPassword.value : "";
  }

  const { ok, data } = await api("/api/tutores/solicitud", {
    method: "POST",
    body: cuerpo
  });

  boton.disabled = false;

  if (ok) {
    tutorMessage.textContent = data.mensaje;
    tutorForm.reset();
    if (!tieneSesion && bloqueCuenta) {
      tieneSesion = true;
      bloqueCuenta.hidden = true;
    }
    return;
  }

  tutorMessage.textContent = data.error || "No se pudo enviar la solicitud.";
});