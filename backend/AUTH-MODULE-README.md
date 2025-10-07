# 🔐 Módulo AUTH - Tempus Time Tracking System

## 📋 Resumen

Módulo de autenticación y autorización completo para el sistema Tempus. Implementa:

- ✅ Registro de usuarios con validación
- ✅ Login con JWT tokens (24h)
- ✅ Autenticación con Bearer tokens
- ✅ Autorización basada en roles (RBAC)
- ✅ Refresh de tokens
- ✅ Cambio de contraseña
- ✅ Audit trail completo
- ✅ Manejo de errores centralizado
- ✅ Rate limiting
- ✅ Tests completos (TDD)

## 🚀 Instalación y Configuración

### 1. Instalar Dependencias

```bash
cd /Users/juananruiz/dev/tempus/backend
pnpm install
```

### 2. Configurar Variables de Entorno

```bash
# Copiar el archivo de ejemplo
cp .env.example .env

# Editar .env con tus valores (o usar los valores por defecto para desarrollo)
```

### 3. Configurar Base de Datos

```bash
# Iniciar PostgreSQL con Docker
cd /Users/juananruiz/dev/tempus
docker-compose up -d

# Esperar a que PostgreSQL esté listo
docker-compose logs -f postgres

# Generar cliente Prisma
cd backend
pnpm prisma:generate

# Aplicar el schema a la base de datos
pnpm prisma:migrate

# Ejecutar seed (crea usuarios de prueba)
pnpm prisma:seed
```

### 4. Iniciar Servidor

```bash
# Modo desarrollo (con hot reload)
pnpm dev

# Modo producción
pnpm build
pnpm start
```

El servidor estará disponible en:
- 🌐 API: http://localhost:3001
- 📝 Documentación: http://localhost:3001/docs
- 💚 Health check: http://localhost:3001/health

## 🧪 Ejecutar Tests

```bash
# Ejecutar todos los tests
pnpm test

# Ejecutar tests en modo watch
pnpm test:watch

# Ver cobertura
pnpm test:coverage

# Ejecutar solo tests de auth
pnpm test tests/integration/auth.test.ts
```

## 📡 Endpoints Disponibles

### POST /auth/register
Registrar un nuevo usuario

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "first_name": "John",
  "last_name": "Doe",
  "employee_id": "EMP-001",
  "department": "Engineering"
}
```

**Response (201):**
```json
{
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "role": "EMPLOYEE"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### POST /auth/login
Autenticar usuario

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "role": "EMPLOYEE"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### GET /auth/me
Obtener usuario actual (requiere autenticación)

**Headers:**
```
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "id": "clx...",
  "email": "user@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "role": "EMPLOYEE",
  "employee_id": "EMP-001",
  "department": "Engineering",
  "is_active": true
}
```

### POST /auth/refresh
Refrescar JWT token (requiere autenticación)

**Headers:**
```
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### POST /auth/change-password
Cambiar contraseña (requiere autenticación)

**Headers:**
```
Authorization: Bearer {token}
```

**Request:**
```json
{
  "current_password": "OldPass123!",
  "new_password": "NewPass123!"
}
```

**Response (200):**
```json
{
  "message": "Password changed successfully"
}
```

## 🧪 Probar con cURL

### 1. Registrar Usuario

```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@tempus.com",
    "password": "TestPass123!",
    "first_name": "Test",
    "last_name": "User"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@tempus.com",
    "password": "TestPass123!"
  }'

# Guardar el token de la respuesta
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 3. Obtener Usuario Actual

```bash
curl http://localhost:3001/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Refrescar Token

```bash
curl -X POST http://localhost:3001/auth/refresh \
  -H "Authorization: Bearer $TOKEN"
```

### 5. Cambiar Contraseña

```bash
curl -X POST http://localhost:3001/auth/change-password \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "current_password": "TestPass123!",
    "new_password": "NewPass123!"
  }'
```

## 👥 Usuarios de Prueba (Seed Data)

Después de ejecutar `pnpm prisma:seed`, tendrás estos usuarios disponibles:

| Email                  | Password      | Role       | Employee ID |
|------------------------|---------------|------------|-------------|
| admin@tempus.com       | Admin123!     | ADMIN      | EMP-0001    |
| supervisor@tempus.com  | Super123!     | SUPERVISOR | EMP-0002    |
| employee@tempus.com    | Employee123!  | EMPLOYEE   | EMP-0003    |

## 🔐 Seguridad Implementada

- ✅ **Bcrypt** para hash de passwords (10 rounds)
- ✅ **JWT** con expiración de 24h
- ✅ **Validación** de tokens en middleware
- ✅ **RBAC** con permisos granulares
- ✅ **Rate limiting** (100 req/15min)
- ✅ **CORS** configurado
- ✅ **Audit logging** de acciones críticas
- ✅ **Password strength** validation (min 8 chars, uppercase, lowercase, number)

## 🏗️ Arquitectura

```
backend/
├── src/
│   ├── models/
│   │   ├── schemas.ts         # Zod validation schemas
│   │   ├── errors.ts          # Custom error classes
│   │   └── constants.ts       # RBAC permissions & constants
│   ├── services/
│   │   └── auth.service.ts    # Business logic
│   ├── controllers/
│   │   └── auth.controller.ts # HTTP routes
│   ├── middleware/
│   │   ├── authenticate.ts    # JWT verification
│   │   ├── authorize.ts       # RBAC checks
│   │   └── error-handler.ts   # Centralized error handling
│   └── app.ts                 # Fastify server
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Seed data
└── tests/
    └── integration/
        └── auth.test.ts       # Contract tests
```

## 📝 Próximos Pasos

Con el módulo AUTH completo, puedes:

1. ✅ **Usar los endpoints** para autenticar usuarios
2. ✅ **Proteger rutas** con el middleware `authenticate`
3. ✅ **Implementar el módulo TIMESHEET** (marcajes de entrada/salida)
4. ✅ **Implementar el módulo APPROVALS** (cadena de aprobación)
5. ✅ **Implementar el módulo LEAVE** (solicitudes de vacaciones)
6. ✅ **Implementar el módulo ADMIN** (gestión y reportes)

## 🐛 Troubleshooting

### Error: "Cannot find module '@prisma/client'"

```bash
pnpm prisma:generate
```

### Error: "Database 'tempus' does not exist"

```bash
# Verificar que PostgreSQL está corriendo
docker-compose ps

# Aplicar migraciones
pnpm prisma:migrate
```

### Error: "Invalid or expired token"

El token JWT expira en 24 horas. Usa el endpoint `/auth/refresh` para obtener un nuevo token.

### Error: "Email already registered"

El email debe ser único. Usa otro email o elimina el usuario existente de la base de datos.

## 📚 Referencias

- **Especificación**: `specs/001-desarrollo-de-una/spec.md`
- **Plan de Implementación**: `specs/001-desarrollo-de-una/plan.md`
- **Contratos API**: `specs/001-desarrollo-de-una/contracts/auth-api.md`
- **Modelo de Datos**: `specs/001-desarrollo-de-una/data-model.md`
- **Research**: `specs/001-desarrollo-de-una/research.md`

## ✅ Checklist de Tareas Completadas

- [X] T008: Tests de contrato para Auth API
- [X] T018: Modelo User con Prisma
- [X] T025: AuthService implementado
- [X] T031: AuthController con 5 endpoints
- [X] T036: Middleware de autenticación/autorización

**Estado**: ✅ MÓDULO AUTH COMPLETO Y FUNCIONANDO
