// Si hay sesión, el encabezado muestra el nombre y "Cerrar sesión".
async function mostrarSesion() {
  const perfil = document.getElementById("link-perfil");
  const cuenta = document.querySelector(".create-account");
  if (!perfil && !cuenta) return;
  const { usuario } = await obtenerSesion();
  if (!usuario) return;
  if (perfil) perfil.textContent = `Hola, ${usuario.nombre}`;
  if (cuenta) {
    cuenta.textContent = "Cerrar sesión";
    cuenta.href = "#";
    cuenta.addEventListener("click", async (event) => {
      event.preventDefault();
      await api("/api/auth/logout", { method: "POST" });
      window.location.reload();
    });
  }
  return usuario;
}
