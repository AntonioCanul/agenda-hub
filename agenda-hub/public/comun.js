// Código compartido por todas las páginas del frontend.
// Se carga después de api.js:  <script src="api.js"></script> <script src="comun.js"></script>

// Crea un elemento de forma segura (textContent, nunca innerHTML).
function el(etiqueta, clase, contenido) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (contenido !== undefined) nodo.textContent = contenido;
  return nodo;
}

// Sesión: se consulta /api/auth/me UNA sola vez por carga de página.
// Todas las llamadas comparten la misma promesa, así que nav-admin.js, sesion.js
// y el script de cada página no repiten la petición.
// Devuelve { ok, data, usuario } (usuario es null si no hay sesión).
let promesaSesion = null;
function obtenerSesion() {
  if (!promesaSesion) {
    promesaSesion = api("/api/auth/me").then((respuesta) => ({
      ...respuesta,
      usuario: (respuesta.ok && respuesta.data && respuesta.data.usuario) || null
    }));
  }
  return promesaSesion;
}

// Iniciales para el avatar del encabezado (ej. "Nathan Fernandez" -> "NF").
function iniciales(usuario) {
  return `${usuario.nombre[0]}${usuario.apellido[0]}`.toUpperCase();
}
