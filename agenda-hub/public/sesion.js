// Si hay sesión, el encabezado muestra el nombre y "Cerrar sesión".
async function mostrarSesion() {
  const perfil = document.getElementById("link-perfil");
  const cuenta = document.querySelector(".create-account");
  if (!perfil && !cuenta) return;
  const { ok, data } = await api("/api/auth/me");
  if (!ok || !data.usuario) return;
  if (perfil) perfil.textContent = `Hola, ${data.usuario.nombre}`;
  if (cuenta) {
    cuenta.textContent = "Cerrar sesión";
    cuenta.href = "#";
    cuenta.addEventListener("click", async (event) => {
      event.preventDefault();
      await api("/api/auth/logout", { method: "POST" });
      window.location.reload();
    });
  }
  return data.usuario;
}
