# Huellas Locales — Backend API

API REST construida con **Node.js + Express + Prisma ORM (PostgreSQL) + Cloudinary** para la aplicación **Huellas Locales** (Bitácora de Mascotas Perdidas y Adopción).

## Estructura del proyecto

```text
huellas-locales-backend/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── config/
│   │   ├── prisma.js
│   │   └── cloudinary.js
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   └── upload.middleware.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── pet.controller.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── pet.routes.js
│   └── index.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Variables de entorno

Copia `.env.example` a `.env` y completa tus credenciales reales:

```env
PORT=3000
DATABASE_URL="postgresql://usuario:password@host:5432/huellas_locales"
JWT_SECRET="cambiar_por_una_clave_segura"
CLOUDINARY_CLOUD_NAME="tu_cloud_name"
CLOUDINARY_API_KEY="tu_api_key"
CLOUDINARY_API_SECRET="tu_api_secret"
```

## Instalación y puesta en marcha

```bash
# 1. Instalar dependencias
npm install

# 2. Generar el cliente de Prisma
npm run build

# 3. Aplicar migraciones a PostgreSQL (una vez configurado DATABASE_URL en .env)
npx prisma migrate dev --name init

# 4. Iniciar en desarrollo
npm run dev

# 5. Iniciar en producción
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
| `DELETE` | `/api/pets/:id` | JWT (`Bearer`) | Elimina una mascota si `pet.userId === req.user.id`; de lo contrario responde `403 Forbidden`. |
