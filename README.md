[readme_del_proyecto_agenda_hub.txt](https://github.com/user-attachments/files/36189804/readme_del_proyecto_agenda_hub.txt)
================================================================================
📚 AGENDA-HUB
================================================================================

Plataforma web de gestión de asesorías, tutorías y aulas virtuales académicas.
Permite a estudiantes explorar un catálogo de cursos y tutorías, inscribirse,
revisar su agenda de entregas, tomar lecciones con recursos multimedia,
presentar evaluaciones y participar en foros; mientras que los tutores pueden
gestionar sus grupos, subir material y evaluar actividades, todo bajo
supervisión de un panel de administración.

--------------------------------------------------------------------------------
🛠️ TECNOLOGÍAS UTILIZADAS
--------------------------------------------------------------------------------
* Frontend: HTML5, CSS3 y JavaScript Vanilla (sin frameworks externos).
* Backend: Node.js y Express.js.
* Base de Datos: MySQL / MariaDB (mysql2/promise).
* Seguridad y Utilidades: jsonwebtoken (cookies httpOnly), bcryptjs,
  express-rate-limit, multer (carga de PDFs y entregas) y dotenv.

--------------------------------------------------------------------------------
📋 REQUISITOS PREVIOS
--------------------------------------------------------------------------------
Para ejecutar este proyecto en una computadora local necesitas tener instalado:

1. Node.js: Versión 18.0 o superior (incluye npm).
   - Verificar instalación en terminal: node -v

2. Servidor de Base de Datos: MySQL 8.0+ o MariaDB 10.5+
   - Puedes usar XAMPP, Laragon o una instalación nativa.

3. Git (opcional, para clonar el repositorio).

--------------------------------------------------------------------------------
📂 ESTRUCTURA DEL PROYECTO
--------------------------------------------------------------------------------
agenda-hub/
├── database/                  # Scripts SQL y utilidades de inicialización
│   ├── agenda_hub.sql         # Esquema principal de la BD y datos semilla
│   ├── cursos.sql             # Tablas de cursos, inscripciones y chat interno
│   ├── aula.sql               # Tablas de lecciones, recursos, notas y foro
│   ├── actividades.sql        # Tablas de tareas, entregas y evaluaciones
│   ├── datos_prueba.sql       # Usuarios y cursos de ejemplo (desarrollo)
│   ├── _aplicar.js            # Script para ejecutar aula.sql y actividades.sql
│   ├── crear-admin.js         # Script para crear el usuario administrador
│   ├── sembrar-aula.js        # Pobla lecciones, preguntas y usuarios demo
│   └── diagnostico.js         # Herramienta CLI para verificar conexión a BD
├── public/                    # Archivos estáticos del Frontend (HTML, CSS, JS)
├── server/                    # Código fuente del Backend
│   ├── middleware/            # Autenticación JWT y manejo seguro de rutas
│   ├── routes/                # Endpoints: auth, admin, tutores, cursos, aula, agenda
│   ├── db.js                  # Pool de conexiones a MySQL
│   └── server.js              # Punto de entrada del servidor Express
├── uploads/                   # Almacenamiento local de archivos subidos (PDFs)
├── .env                       # Variables de entorno (NO subir a Git)
└── package.json               # Dependencias y scripts de ejecución

--------------------------------------------------------------------------------
🚀 GUÍA DE INSTALACIÓN PASO A PASO
--------------------------------------------------------------------------------

PASO 1: Clonar o descargar el repositorio
Descarga el código fuente y entra a la carpeta principal del proyecto:
  git clone https://github.com/antoniocanul/agenda-hub.git
  cd agenda-hub/agenda-hub

PASO 2: Instalar dependencias de Node.js
Ejecuta el siguiente comando en la raíz donde se encuentra package.json:
  npm install

PASO 3: Configurar variables de entorno (.env)
Crea un archivo llamado ".env" en la raíz del proyecto (junto a package.json)
con la siguiente estructura:

  PORT=3000

  # Clave secreta para firmar tokens JWT (OBLIGATORIO: mínimo 32 caracteres)
  JWT_SECRET=cambia_esto_por_una_clave_secreta_muy_larga_y_aleatoria_de_32_caracteres

  # Configuración de MySQL / MariaDB
  DB_HOST=127.0.0.1
  DB_PORT=3306
  DB_USER=root
  DB_PASSWORD=
  DB_NAME=agenda_hub

  # Credenciales para generar el administrador inicial
  ADMIN_EMAIL=admin@agendahub.com
  ADMIN_PASSWORD=Administrador2026*

Nota: Si utilizas XAMPP, asegúrate de tener iniciado el módulo MySQL antes de
continuar.

PASO 4: Crear e importar la base de datos

  A) Crear la base de datos en phpMyAdmin o terminal MySQL:
     Crea una base de datos llamada agenda_hub con cotejamiento utf8mb4_unicode_ci:
       CREATE DATABASE IF NOT EXISTS agenda_hub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
       
  **Si no quieres usar la terminar o crear la base de datos por miedo a no saber que estas modificando, solamente entra a phpmyadmin y busca al apartado de importar e importas la base de datos agenda_hub.sql**

  B) Importar el respaldo completo (database/agenda_hub.sql):
     Abre phpMyAdmin (pestaña Importar y ahi solo buscas el archivo .sql que descargaste desde el repo e importas) o tu terminal de MySQL e importa el archivo
     principal database/agenda_hub.sql:
       mysql -u root -p agenda_hub < database/agenda_hub.sql

     Nota: Este archivo ya incluye las 25 tablas completas del sistema (usuarios,
     perfiles de tutores, materias, tutorías, lecciones, recursos, actividades,
     entregas, evaluaciones, foro y chat en tiempo real), además de las cuentas de
     demostración y el usuario administrador inicial (admin@agendahub.com) mas abajo se indica su contraseña.
     

  C) (Opcional) Crear una cuenta de Administrador adicional:
     Si deseas registrar un administrador distinto con ADMIN_EMAIL y ADMIN_PASSWORD
     definidos en tu .env (la contraseña debe tener al menos 12 caracteres), ejecuta:
       node database/crear-admin.js

PASO 5: Iniciar el servidor
  - Modo normal:
      npm start
  - Modo desarrollo (reinicio automático al guardar cambios):
      npm run dev

Abre tu navegador en: http://localhost:3000

--------------------------------------------------------------------------------
🧪 CUENTAS DE PRUEBA (SI CARGASTE LOS DATOS SEMILLA)
--------------------------------------------------------------------------------
* Administrador: El configurado en .env (admin@agendahub.com / Administrador2026*)
* Tutor 1: laura.tutor@demo.com / Demo12345 (datos_prueba.sql)
* Tutor 2: carlos.tutor@demo.com / Demo12345 (datos_prueba.sql)
* Estudiante: ana.estudiante@demo.com / Demo12345 (datos_prueba.sql)
* Maestro (Aula): carlos.mendez@demo.com / Maestro123 (sembrar-aula.js)
* Alumno (Aula): lucia.martinez@demo.com / Alumno123 (sembrar-aula.js)

--------------------------------------------------------------------------------
✨ FUNCIONALIDADES PRINCIPALES
--------------------------------------------------------------------------------
* Gestión de Roles y Autenticación: Registro de estudiantes, inicio/cierre de
  sesión con cookies httpOnly, edición de perfil y protección contra fuerza
  bruta (express-rate-limit).
* Flujo de Tutores y Administración: Postulación como tutor (ser-tutor.html),
  revisión y aprobación de solicitudes en admin.html y directorio en cuentas.html.
* Catálogo e Inscripciones: Búsqueda y filtrado de cursos por materia,
  modalidad (presencial, online, hibrida), tutores destacados y chat interno.
* Aula Virtual (aula.html):
  - Administración de lecciones (crear, editar, eliminar y reordenar).
  - Recursos multimedia: videos de YouTube y subida/descarga de apuntes PDF.
  - Tareas y entregas de archivos por parte de los alumnos.
  - Cuestionarios y evaluaciones con calificación automática.
  - Notas personales por lección, seguimiento de progreso y foro de dudas.
* Agenda Académica (agenda.html): Vista consolidada de fechas de inicio de
  cursos y fechas límite de entrega de actividades.

--------------------------------------------------------------------------------
🔧 DIAGNÓSTICO Y SOLUCIÓN DE PROBLEMAS
--------------------------------------------------------------------------------
Errores comunes:
* "Falta JWT_SECRET en el archivo .env (mínimo 32 caracteres)":
  Asegúrate de que JWT_SECRET en tu .env tenga al menos 32 caracteres.
    GENERACION DE JWT SECRET:
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  
* "ECONNREFUSED" / "ETIMEDOUT":
  Verifica que el servicio de MySQL esté encendido y que DB_HOST sea 127.0.0.1
  en lugar de localhost (especialmente en Windows con XAMPP).

--------------------------------------------------------------------------------
📡 RESUMEN DE ENDPOINTS DE LA API
--------------------------------------------------------------------------------
* Autenticación (/api/auth):
  POST /registro, POST /login, POST /logout, GET /me, PUT /perfil
* Administración (/api/admin):
  GET /usuarios (listado de cuentas para administradores)
* Tutores (/api/tutores):
  POST /solicitud, GET /solicitudes, PATCH /solicitudes/:id, GET /, GET /:id
* Cursos (/api/cursos):
  GET /, GET /filtros, GET /mios, POST /, PUT /:id, DELETE /:id,
  POST/DELETE /:id/inscripcion, GET/POST /:id/mensajes
* Aula Virtual (/api/aula):
  GET /:cursoId, CRUD de lecciones, subida de PDFs/videos, reordenamiento,
  actividades, entregas, evaluaciones, progreso y foro
* Agenda (/api/agenda):
  GET / (eventos de inicio de curso y entregas próximas del usuario)

================================================================================
