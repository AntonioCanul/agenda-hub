# Agenda-hub

Plataforma de asesorías y tutorías. Front-end en HTML/CSS/JavaScript puro, backend en **Node.js + Express** y base de datos **MySQL**.

## Estructura

```
agenda-hub/
├── public/            Front-end (lo único que ve el navegador)
├── server/            Backend (API)
│   ├── server.js
│   ├── db.js
│   ├── middleware/
│   └── routes/        auth.js, tutores.js, cursos.js
├── database/
│   ├── agenda_hub.sql     Estructura + datos semilla
│   └── datos_prueba.sql   Tutores y estudiante de ejemplo (solo desarrollo)
├── .env.example       Plantilla de configuración
└── BD.md              Diagrama ER (Mermaid)
```

## Puesta en marcha

1. Instala **Node.js 18+** y **MySQL 8** (o MariaDB 10.5+).
2. Crea la base de datos:
   ```bash
   mysql -u root -p < database/agenda_hub.sql
   mysql -u root -p < database/cursos.sql         # si la base ya existía antes de los cursos
   mysql -u root -p < database/datos_prueba.sql   # opcional, solo desarrollo
   ```
3. Crea un usuario de MySQL para la aplicación (no uses `root`):
   ```sql
   CREATE USER 'agenda_user'@'localhost' IDENTIFIED BY 'tu_contraseña_segura';
   GRANT SELECT, INSERT, UPDATE, DELETE ON agenda_hub.* TO 'agenda_user'@'localhost';
   ```
4. Copia `.env.example` a `.env` y llena tus datos (incluye un `JWT_SECRET` largo y aleatorio).
5. Aplica las tablas del aula y las actividades con una cuenta de MySQL con permisos para crear y modificar tablas. Después, configura `.env` con el usuario limitado de la aplicación:
   ```bash
   node database/_aplicar.js
   ```
6. Instala y ejecuta:
   ```bash
   npm install
   npm start
   ```
7. Abre http://localhost:3000

Usuarios de prueba (si importaste `datos_prueba.sql`), contraseña `Demo12345`:
`laura.tutor@demo.com`, `carlos.tutor@demo.com`, `ana.estudiante@demo.com`.

## API

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/registro` | Crea cuenta de estudiante e inicia sesión |
| POST | `/api/auth/login` | Inicia sesión |
| POST | `/api/auth/logout` | Cierra sesión |
| GET | `/api/auth/me` | Usuario con sesión activa |
| POST | `/api/tutores/solicitud` | Envía solicitud para ser tutor (requiere sesión) |
| GET | `/api/tutores?q=&fecha=` | Busca tutores aprobados por texto y/o fecha |
| GET | `/api/tutores/:id` | Perfil público de quien publica cursos |
| GET | `/api/tutores/solicitudes` | Solicitudes pendientes (solo administrador) |
| PATCH | `/api/tutores/solicitudes/:id` | Aprobar o rechazar una solicitud (solo administrador) |
| GET | `/api/cursos?q=&materia=&modalidad=&destacados=1&con_cupo=1` | Catálogo con filtros |
| POST | `/api/cursos` | Publica un curso (tutor aprobado). Incluye `cupo_maximo` |
| DELETE | `/api/cursos/:id` | Elimina el curso propio y su contenido asociado |
| POST | `/api/cursos/:id/inscripcion` | Inscribe al alumno si queda cupo |
| GET/POST | `/api/cursos/:id/mensajes` | Chat interno del curso (tutor e inscritos) |
| GET | `/api/aula/mios` | Cursos del maestro o del alumno con sesión |
| GET | `/api/aula/:id?leccion=` | Aula: clases, recursos, foro y calificaciones |
| POST | `/api/aula/:cursoId/lecciones` | Crear una lección (solo el maestro) |
| DELETE | `/api/aula/:cursoId/lecciones/:leccionId` | Eliminar una lección (solo el maestro) |
| POST | `/api/aula/:cursoId/lecciones/:leccionId/recursos/video` | Agregar un video de YouTube |
| POST | `/api/aula/:cursoId/lecciones/:leccionId/recursos/pdf` | Subir apuntes PDF (máximo 15 MB) |

Al publicar un curso, se abre su aula para crear lecciones. Desde «Administrar lecciones», el maestro puede agregar o eliminar lecciones, vincular actividades, insertar videos de YouTube y subir apuntes PDF (hasta 15 MB). Los alumnos inscritos pueden ver los recursos de sus lecciones.

El aula está en `aula.html`. Las cuentas de maestro y alumno están en [cuentas.html](public/cuentas.html). Para crear las clases y los usuarios de demostración:

```bash
node database/sembrar-aula.js
```

Un tutor se marca como destacado desde SQL (no desde el formulario, para que no se autodesigne):

```sql
UPDATE tutores_perfiles SET destacado = 1 WHERE id_usuario = ID;
```

## Aprobar una solicitud de tutor

Para crear la cuenta administradora, usa el correo y la contraseña que quieras desde PowerShell:

```powershell
$env:ADMIN_EMAIL = Read-Host "Correo del administrador"
$segura = Read-Host "Contraseña (mínimo 12 caracteres)" -AsSecureString
$env:ADMIN_PASSWORD = (New-Object System.Net.NetworkCredential("", $segura)).Password
node database\crear-admin.js
Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

El script usa las credenciales de base de datos de `.env`. Si el correo ya pertenece a una cuenta, la convierte en administradora y reemplaza su contraseña. Inicia sesión con esa cuenta; se abrirá `admin.html`, donde podrás revisar, aprobar o rechazar las solicitudes pendientes.

Desde el enlace «Cuentas» del panel también se pueden consultar las cuentas registradas. Esa lista solo es visible para administradores y, por seguridad, no muestra contraseñas.

## Seguridad

- Contraseñas con **bcrypt**; nunca se guardan en texto plano.
- Sesión en cookie **httpOnly** (JavaScript no puede leerla); con `NODE_ENV=production` solo viaja por HTTPS.
- Todas las consultas SQL son **parametrizadas**.
- Límite de intentos en login y registro.
- **Nunca subas `.env` a GitHub** (ya está en `.gitignore`).
