# Huellas Locales — Backend API

API REST construida con **Node.js + Express + Prisma ORM + Lakebase Postgres (Neon) + Cloudinary** para la aplicación **Huellas Locales** (Bitácora de Mascotas Perdidas y Adopción).

## Estructura del proyecto

```text
huellas-locales-backend/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── config/
│   │   ├── env.js
│   │   ├── prisma.js
│   │   └── cloudinary.js
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   ├── upload.middleware.js
│   │   └── validation.middleware.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── pet.controller.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── pet.routes.js
│   └── index.js
├── neon.ts
├── prisma.config.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Variables de entorno

Tanto la aplicación (`src/config/env.js`) como Prisma CLI (`prisma.config.js`) cargan primero `.env.local` (archivo donde `neon deploy` y `neon env pull` escriben automáticamente si no existe `.env`) y usan `.env` como respaldo. Las variables ya definidas en el entorno del sistema siempre tienen prioridad.

Crea `.env.local` (o `.env`) a partir de `.env.example` o ejecuta `neon deploy` para obtener las cadenas de conexión de Neon:

```env
PORT=3000
# Conexión pooled (-pooler) usada por Prisma Client en tiempo de ejecución
DATABASE_URL="postgresql://usuario:password@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require"
# Conexión directa (sin -pooler) usada por Prisma Migrate (directUrl)
DATABASE_URL_UNPOOLED="postgresql://usuario:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require"
JWT_SECRET="cambiar_por_una_clave_segura"
CLOUDINARY_CLOUD_NAME="tu_cloud_name"
CLOUDINARY_API_KEY="tu_api_key"
CLOUDINARY_API_SECRET="tu_api_secret"
```

## Instalación y puesta en marcha

```bash
# 1. Instalar dependencias
npm install

# 2. (Con Neon CLI) Iniciar sesión y sincronizar variables del branch en .env.local
neon login
neon deploy

# 3. Completar JWT_SECRET y credenciales de Cloudinary en .env.local (o .env)

# 4. Generar el cliente de Prisma
npm run build

# 5. Aplicar migraciones existentes a Neon Postgres (usa DATABASE_URL_UNPOOLED)
npm run prisma:deploy
# O, en desarrollo al modificar schema.prisma:
# npm run prisma:migrate

# 6. Iniciar en desarrollo
npm run dev

# 7. Iniciar en producción
npm start
```

## Endpoints de la API

| Método | Ruta | Auth | Descripción |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Pública | Verifica que la API esté activa (`200 OK`). |
| `POST` | `/api/auth/register` | Pública | Registra un usuario (`name`, `email`, `password`, `phone`) y devuelve JWT + datos públicos. |
| `POST` | `/api/auth/login` | Pública | Inicia sesión (`email`, `password`) y devuelve JWT + `{ id, name, email, phone }`. |
| `GET` | `/api/pets` | Pública | Lista mascotas ordenadas por fecha reciente. Filtro opcional: `?type=PERDIDO` o `?type=ADOPCION`. |
| `GET` | `/api/pets/:id` | Pública | Detalle de una mascota junto con `name` y `phone` del publicador. |
| `POST` | `/api/pets` | JWT (`Bearer`) | Crea una mascota. Acepta `multipart/form-data` con campo `photo` (subido a Cloudinary desde memoria) o JSON con `photoUrl` (`https://...`). No permite Base64. |
| `PUT` / `PATCH` | `/api/pets/:id` | JWT (`Bearer`) | Edita una mascota (campos parciales o nueva `photo`) si `pet.userId === req.user.id`; de lo contrario responde `403 Forbidden`. |
| `DELETE` | `/api/pets/:id` | JWT (`Bearer`) | Elimina una mascota si `pet.userId === req.user.id`; de lo contrario responde `403 Forbidden`. |
