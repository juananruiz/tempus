# Docker Configuration for Tempus

Este directorio contiene la configuración de Docker para el proyecto Tempus.

## 📦 Servicios incluidos

### 1. PostgreSQL 15
- **Puerto**: 5432
- **Usuario**: postgres
- **Password**: postgres
- **Base de datos**: tempus
- **Base de datos de pruebas**: tempus_test

### 2. Redis 7
- **Puerto**: 6379
- **Persistencia**: Activada con AOF (Append Only File)

### 3. pgAdmin 4 (Opcional)
- **Puerto**: 5050
- **Email**: admin@tempus.com
- **Password**: admin
- **URL**: http://localhost:5050

## 🚀 Comandos rápidos

### Levantar todos los servicios
```bash
docker compose up -d
```

### Ver logs
```bash
# Todos los servicios
docker compose logs -f

# Solo PostgreSQL
docker compose logs -f postgres

# Solo Redis
docker compose logs -f redis
```

### Detener servicios
```bash
docker compose stop
```

### Detener y eliminar contenedores
```bash
docker compose down
```

### Detener y eliminar contenedores + volúmenes (⚠️ BORRA DATOS)
```bash
docker compose down -v
```

### Ver estado de los servicios
```bash
docker compose ps
```

## 🔧 Configuración

### Conectar a PostgreSQL desde el backend
La URL de conexión está en `backend/.env`:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tempus"
```

### Conectar a Redis (para futura implementación de caché)
```
REDIS_URL="redis://localhost:6379"
```

## 🗄️ Gestión de base de datos con pgAdmin

1. Acceder a http://localhost:5050
2. Login con:
   - Email: `admin@tempus.com`
   - Password: `admin`
3. Agregar servidor:
   - Name: `Tempus`
   - Host: `postgres` (nombre del servicio en Docker)
   - Port: `5432`
   - Username: `postgres`
   - Password: `postgres`

## 🔍 Acceso directo a PostgreSQL

```bash
# Desde tu terminal local
docker compose exec postgres psql -U postgres -d tempus

# O usando psql local
psql -h localhost -U postgres -d tempus
```

## 🧹 Limpieza y reset

### Reset completo de base de datos
```bash
# Detener y eliminar todo
docker compose down -v

# Levantar de nuevo (se inicializa desde cero)
docker compose up -d

# Aplicar migraciones
cd backend
npm run prisma:migrate
npm run prisma:seed
```

## 📊 Volúmenes persistentes

Los datos se guardan en volúmenes Docker:
- `postgres_data`: Datos de PostgreSQL
- `redis_data`: Datos de Redis
- `pgadmin_data`: Configuración de pgAdmin

Para ver los volúmenes:
```bash
docker volume ls | grep tempus
```

## ⚡ Health checks

Todos los servicios tienen health checks configurados:
- PostgreSQL: `pg_isready`
- Redis: `redis-cli ping`

Puedes verificar el estado:
```bash
docker compose ps
```

## 🐛 Troubleshooting

### Puerto ya en uso
Si recibes error de puerto ocupado:
```bash
# Ver qué proceso usa el puerto 5432
lsof -i :5432

# Cambiar el puerto en docker-compose.yml
# De: "5432:5432"
# A: "5433:5432"
# Y actualizar DATABASE_URL en .env
```

### Contenedor no inicia
```bash
# Ver logs detallados
docker compose logs postgres

# Verificar que no hay instancia local corriendo
ps aux | grep postgres
```

### Reset de password de PostgreSQL
```bash
docker compose down
docker volume rm tempus_postgres_data
docker compose up -d
```
PRISMA
📝 Test credentials:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Admin:      admin@tempus.com      / Admin123!
Supervisor: supervisor@tempus.com / Super123!
Employee:   employee@tempus.com   / Employee123!