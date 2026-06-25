---
codigo: SPEC-APP-01
titulo: "Especificación Técnica: Gestión de Permisos, Licencias y Vacaciones PTGAS"
version: "1.0"
fecha: 2026-06-18
procedimiento_origen: PNT-GES-02
estado: Borrador
---

# Especificación Técnica — Gestión de Permisos, Licencias y Vacaciones PTGAS

**Procedimiento origen:** [PNT-GES-02](../../procedimientos/gestion-permisos-licencias-vacaciones-ptgas.md)
**Stack:** Symfony 6.4 LTS · PHP 8.1+ · MySQL 8.0+ · Doctrine ORM 2.x

---

## 1. Visión General

Aplicación web interna para digitalizar el procedimiento PNT-GES-02 de la Universidad de Sevilla. Permite al personal PTGAS solicitar permisos, licencias y vacaciones; a los jefes de unidad resolverlas; y a RRHH registrar, contabilizar saldos y generar informes.

**Tipos de solicitud cubiertos:**
| Código | Tipo | Flujo |
|--------|------|-------|
| VAC | Vacaciones anuales | Solicitud → Jefe → RRHH → Disfrute |
| PER | Permisos (asuntos propios) | Solicitud → Jefe → RRHH |
| LIC-MAT | Licencia maternidad/paternidad | Comunicación → RRHH |
| LIC-ENF | Licencia por enfermedad | Comunicación → RRHH → Seguimiento |
| LIC-EST | Licencia para estudios | Solicitud → Dirección → RRHH |

---

## 2. Stack y Dependencias

```
symfony/framework-bundle:      ^6.4
symfony/security-bundle:       ^6.4
symfony/workflow:              ^6.4
symfony/mailer:                ^6.4
symfony/form:                  ^6.4
symfony/validator:             ^6.4
symfony/twig-bundle:           ^6.4
doctrine/orm:                  ^2.15
doctrine/doctrine-bundle:      ^2.11
doctrine/doctrine-migrations-bundle: ^3.3
knplabs/knp-paginator-bundle:  ^6.0
vich/uploader-bundle:          ^2.0      # gestión de documentos adjuntos
```

**Base de datos:** MySQL 8.0+ (charset `utf8mb4`, collation `utf8mb4_unicode_ci`)

---

## 3. Modelo de Dominio

### 3.1 Entidades

#### `Empleado`

| Campo | Tipo SQL | Tipo PHP | Descripción |
|-------|----------|----------|-------------|
| `id` | INT PK AI | int | Identificador interno |
| `nombre` | VARCHAR(100) | string | Nombre de pila |
| `apellidos` | VARCHAR(200) | string | Apellidos |
| `email` | VARCHAR(180) UNIQUE | string | Email institucional (login) |
| `nif` | VARCHAR(20) UNIQUE | string | DNI/NIE |
| `tipo_personal` | ENUM('funcionario','laboral') | string | Régimen jurídico |
| `categoria` | VARCHAR(100) | string | Categoría laboral |
| `unidad_id` | INT FK | int\|null | Unidad organizativa |
| `fecha_ingreso` | DATE | \DateTimeImmutable | Fecha de incorporación |
| `activo` | TINYINT(1) | bool | Baja lógica |
| `roles` | JSON | array | Roles Symfony (p.ej. `["ROLE_PTGAS"]`) |
| `password` | VARCHAR(255) | string | Hash bcrypt |

#### `Unidad`

| Campo | Tipo SQL | Tipo PHP | Descripción |
|-------|----------|----------|-------------|
| `id` | INT PK AI | int | Identificador |
| `nombre` | VARCHAR(200) | string | Nombre de la unidad |
| `codigo` | VARCHAR(20) UNIQUE | string | Código interno |
| `jefe_id` | INT FK NULL | int\|null | Empleado responsable |
| `activa` | TINYINT(1) | bool | Baja lógica |

#### `TipoPermiso`

| Campo | Tipo SQL | Tipo PHP | Descripción |
|-------|----------|----------|-------------|
| `id` | INT PK AI | int | Identificador |
| `codigo` | VARCHAR(20) UNIQUE | string | Código (VAC, PER, LIC-MAT…) |
| `nombre` | VARCHAR(100) | string | Nombre legible |
| `categoria` | ENUM('vacaciones','permiso','licencia') | string | Categoría general |
| `dias_maximos` | INT NULL | int\|null | `null` = sin límite fijo o por normativa |
| `requiere_justificacion` | TINYINT(1) | bool | Exige texto de motivo |
| `requiere_documento` | TINYINT(1) | bool | Exige documento adjunto |
| `descripcion` | TEXT NULL | string\|null | Texto informativo |

#### `Solicitud`

| Campo | Tipo SQL | Tipo PHP | Descripción |
|-------|----------|----------|-------------|
| `id` | INT PK AI | int | Identificador |
| `tipo` | VARCHAR(50) | string | Discriminador STI (`vacaciones`, `permiso`, `licencia`) |
| `empleado_id` | INT FK | int | Solicitante |
| `tipo_permiso_id` | INT FK | int | Tipo concreto |
| `jefe_unidad_id` | INT FK NULL | int\|null | Jefe asignado en el momento de la solicitud |
| `fecha_inicio` | DATE | \DateTimeImmutable | Primer día |
| `fecha_fin` | DATE NULL | \DateTimeImmutable\|null | Último día (`null` para licencias abiertas) |
| `dias_calculados` | DECIMAL(5,1) | float | Días hábiles resultantes |
| `estado` | VARCHAR(30) | string | Estado del workflow |
| `comentario_solicitante` | TEXT NULL | string\|null | Observaciones del empleado |
| `comentario_jefe` | TEXT NULL | string\|null | Respuesta del jefe |
| `comentario_rrhh` | TEXT NULL | string\|null | Notas de RRHH |
| `fecha_solicitud` | DATETIME | \DateTimeImmutable | Timestamp de envío |
| `fecha_resolucion` | DATETIME NULL | \DateTimeImmutable\|null | Timestamp de aprobación/denegación |
| `created_at` | DATETIME | \DateTimeImmutable | Creación del registro |
| `updated_at` | DATETIME | \DateTime | Última modificación |

#### `SaldoPermiso`

| Campo | Tipo SQL | Tipo PHP | Descripción |
|-------|----------|----------|-------------|
| `id` | INT PK AI | int | Identificador |
| `empleado_id` | INT FK | int | Empleado titular |
| `tipo_permiso_id` | INT FK | int | Tipo de permiso |
| `anio` | YEAR | int | Año de referencia |
| `dias_totales` | DECIMAL(5,1) | float | Días reconocidos ese año |
| `dias_consumidos` | DECIMAL(5,1) | float | Días ya disfrutados |

`dias_disponibles` = `dias_totales - dias_consumidos` (calculado en servicio, no almacenado).

UNIQUE KEY `uk_saldo (empleado_id, tipo_permiso_id, anio)`.

#### `DocumentoAdjunto`

| Campo | Tipo SQL | Tipo PHP | Descripción |
|-------|----------|----------|-------------|
| `id` | INT PK AI | int | Identificador |
| `solicitud_id` | INT FK | int | Solicitud asociada |
| `nombre_original` | VARCHAR(255) | string | Nombre del fichero subido |
| `ruta_almacenamiento` | VARCHAR(500) | string | Ruta relativa en `var/uploads/` |
| `tipo_mime` | VARCHAR(100) | string | MIME type (PDF, JPEG…) |
| `tamano_bytes` | INT | int | Peso del fichero |
| `fecha_subida` | DATETIME | \DateTimeImmutable | Timestamp de subida |

ON DELETE CASCADE con Solicitud.

### 3.2 Relaciones Doctrine

```
Empleado ─── ManyToOne ──► Unidad          (Empleado.unidad)
Unidad   ─── ManyToOne ──► Empleado        (Unidad.jefe)    [nullable]
Solicitud ── ManyToOne ──► Empleado        (Solicitud.empleado)
Solicitud ── ManyToOne ──► TipoPermiso     (Solicitud.tipoPermiso)
Solicitud ── ManyToOne ──► Empleado        (Solicitud.jefeUnidad) [nullable]
Solicitud ── OneToMany ──► DocumentoAdjunto (Solicitud.documentos, cascade=["persist","remove"])
Empleado  ── OneToMany ──► Solicitud        (Empleado.solicitudes)
Empleado  ── OneToMany ──► SaldoPermiso     (Empleado.saldos)
TipoPermiso ─ OneToMany ─► SaldoPermiso    (TipoPermiso.saldos)
```

---

## 4. Esquema MySQL

```sql
CREATE TABLE unidad (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    nombre   VARCHAR(200) NOT NULL,
    codigo   VARCHAR(20)  NOT NULL,
    jefe_id  INT          NULL,
    activa   TINYINT(1)   NOT NULL DEFAULT 1,
    UNIQUE KEY uk_unidad_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE empleado (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    nombre        VARCHAR(100)  NOT NULL,
    apellidos     VARCHAR(200)  NOT NULL,
    email         VARCHAR(180)  NOT NULL,
    nif           VARCHAR(20)   NOT NULL,
    tipo_personal ENUM('funcionario','laboral') NOT NULL,
    categoria     VARCHAR(100)  NOT NULL,
    unidad_id     INT           NULL,
    fecha_ingreso DATE          NOT NULL,
    activo        TINYINT(1)    NOT NULL DEFAULT 1,
    roles         JSON          NOT NULL,
    password      VARCHAR(255)  NOT NULL,
    UNIQUE KEY uk_empleado_email (email),
    UNIQUE KEY uk_empleado_nif   (nif),
    INDEX idx_empleado_unidad (unidad_id),
    CONSTRAINT fk_empleado_unidad FOREIGN KEY (unidad_id) REFERENCES unidad(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE unidad
    ADD CONSTRAINT fk_unidad_jefe
    FOREIGN KEY (jefe_id) REFERENCES empleado(id) ON DELETE SET NULL;

CREATE TABLE tipo_permiso (
    id                    INT AUTO_INCREMENT PRIMARY KEY,
    codigo                VARCHAR(20)  NOT NULL,
    nombre                VARCHAR(100) NOT NULL,
    categoria             ENUM('vacaciones','permiso','licencia') NOT NULL,
    dias_maximos          INT          NULL,
    requiere_justificacion TINYINT(1)  NOT NULL DEFAULT 0,
    requiere_documento    TINYINT(1)   NOT NULL DEFAULT 0,
    descripcion           TEXT         NULL,
    UNIQUE KEY uk_tipo_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE solicitud (
    id                    INT AUTO_INCREMENT PRIMARY KEY,
    tipo                  VARCHAR(50)    NOT NULL,
    empleado_id           INT            NOT NULL,
    tipo_permiso_id       INT            NOT NULL,
    jefe_unidad_id        INT            NULL,
    fecha_inicio          DATE           NOT NULL,
    fecha_fin             DATE           NULL,
    dias_calculados       DECIMAL(5,1)   NOT NULL DEFAULT 0.0,
    estado                VARCHAR(30)    NOT NULL DEFAULT 'borrador',
    comentario_solicitante TEXT          NULL,
    comentario_jefe       TEXT           NULL,
    comentario_rrhh       TEXT           NULL,
    fecha_solicitud       DATETIME       NULL,
    fecha_resolucion      DATETIME       NULL,
    created_at            DATETIME       NOT NULL,
    updated_at            DATETIME       NOT NULL,
    INDEX idx_solicitud_empleado    (empleado_id),
    INDEX idx_solicitud_estado      (estado),
    INDEX idx_solicitud_fecha       (fecha_inicio),
    INDEX idx_solicitud_jefe        (jefe_unidad_id),
    CONSTRAINT fk_solicitud_empleado FOREIGN KEY (empleado_id)     REFERENCES empleado(id),
    CONSTRAINT fk_solicitud_tipo     FOREIGN KEY (tipo_permiso_id) REFERENCES tipo_permiso(id),
    CONSTRAINT fk_solicitud_jefe     FOREIGN KEY (jefe_unidad_id)  REFERENCES empleado(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE saldo_permiso (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    empleado_id     INT           NOT NULL,
    tipo_permiso_id INT           NOT NULL,
    anio            YEAR          NOT NULL,
    dias_totales    DECIMAL(5,1)  NOT NULL,
    dias_consumidos DECIMAL(5,1)  NOT NULL DEFAULT 0.0,
    UNIQUE KEY uk_saldo (empleado_id, tipo_permiso_id, anio),
    INDEX idx_saldo_anio (anio),
    CONSTRAINT fk_saldo_empleado FOREIGN KEY (empleado_id)     REFERENCES empleado(id),
    CONSTRAINT fk_saldo_tipo     FOREIGN KEY (tipo_permiso_id) REFERENCES tipo_permiso(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE documento_adjunto (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    solicitud_id        INT           NOT NULL,
    nombre_original     VARCHAR(255)  NOT NULL,
    ruta_almacenamiento VARCHAR(500)  NOT NULL,
    tipo_mime           VARCHAR(100)  NOT NULL,
    tamano_bytes        INT           NOT NULL,
    fecha_subida        DATETIME      NOT NULL,
    INDEX idx_doc_solicitud (solicitud_id),
    CONSTRAINT fk_doc_solicitud FOREIGN KEY (solicitud_id) REFERENCES solicitud(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 5. Arquitectura Symfony 6.4

### 5.1 Estructura de directorios

```
src/
├── Controller/
│   ├── SolicitudController.php        # Empleado PTGAS
│   ├── JefeUnidadController.php       # Jefe de Unidad
│   ├── RRHHController.php             # Personal RRHH
│   └── SaldoController.php            # Consulta de saldos
├── Entity/
│   ├── Empleado.php
│   ├── Unidad.php
│   ├── TipoPermiso.php
│   ├── Solicitud.php
│   ├── SaldoPermiso.php
│   └── DocumentoAdjunto.php
├── Form/
│   ├── VacacionesType.php
│   ├── PermisoType.php
│   ├── LicenciaType.php
│   └── ResolucionType.php             # Aprobar/Denegar por jefe
├── Repository/
│   ├── SolicitudRepository.php
│   ├── EmpleadoRepository.php
│   └── SaldoPermisoRepository.php
├── Service/
│   ├── SolicitudService.php
│   ├── SaldoService.php
│   └── NotificacionService.php
├── Security/
│   └── AppAuthenticator.php
└── EventListener/
    └── SolicitudWorkflowListener.php  # Reacciona a transiciones del workflow
config/
├── packages/
│   ├── security.yaml
│   ├── workflow.yaml
│   └── doctrine.yaml
└── routes/
    └── app.yaml
templates/
├── solicitud/
├── jefe/
├── rrhh/
└── saldo/
```

### 5.2 Controladores y Rutas

#### `SolicitudController` (prefijo `/solicitudes`, `ROLE_PTGAS`)

| Método | Ruta | Acción | Descripción |
|--------|------|--------|-------------|
| GET | `/solicitudes` | `index()` | Lista mis solicitudes con filtros y paginación |
| GET | `/solicitudes/nueva` | `new()` | Formulario de nueva solicitud |
| POST | `/solicitudes/nueva` | `create()` | Persiste el borrador |
| GET | `/solicitudes/{id}` | `show()` | Detalle de la solicitud |
| GET | `/solicitudes/{id}/editar` | `edit()` | Formulario de edición (solo estado `borrador`) |
| POST | `/solicitudes/{id}/editar` | `update()` | Actualiza el borrador |
| POST | `/solicitudes/{id}/enviar` | `submit()` | Transición `enviar` → estado `pendiente_jefe` |
| POST | `/solicitudes/{id}/cancelar` | `cancel()` | Transición `cancelar` → estado `cancelada` |

#### `JefeUnidadController` (prefijo `/jefe`, `ROLE_JEFE_UNIDAD`)

| Método | Ruta | Acción | Descripción |
|--------|------|--------|-------------|
| GET | `/jefe/pendientes` | `pendientes()` | Solicitudes de su unidad en estado `pendiente_jefe` |
| GET | `/jefe/solicitudes/{id}` | `show()` | Detalle con formulario de resolución |
| POST | `/jefe/solicitudes/{id}/aprobar` | `aprobar()` | Transición `aprobar_jefe` |
| POST | `/jefe/solicitudes/{id}/denegar` | `denegar()` | Transición `denegar_jefe` |
| GET | `/jefe/calendario` | `calendario()` | Vista mensual de ausencias de su unidad |
| GET | `/jefe/historial` | `historial()` | Historial completo de solicitudes resueltas |

#### `RRHHController` (prefijo `/rrhh`, `ROLE_RRHH`)

| Método | Ruta | Acción | Descripción |
|--------|------|--------|-------------|
| GET | `/rrhh/solicitudes` | `index()` | Todas las solicitudes con filtros avanzados |
| GET | `/rrhh/solicitudes/{id}` | `show()` | Detalle completo |
| POST | `/rrhh/solicitudes/{id}/registrar` | `registrar()` | Transición `registrar` → registrada en sistema |
| POST | `/rrhh/solicitudes/{id}/finalizar` | `finalizar()` | Transición `finalizar` → contabilización cerrada |
| GET | `/rrhh/saldos` | `saldos()` | Tabla de saldos por empleado y tipo |
| GET | `/rrhh/saldos/{empleadoId}/editar` | `editarSaldo()` | Ajuste manual de saldo |
| POST | `/rrhh/saldos/{empleadoId}/editar` | `guardarSaldo()` | Persiste ajuste |
| GET | `/rrhh/informes` | `informes()` | Listados y estadísticas |
| GET | `/rrhh/informes/exportar` | `exportar()` | Exporta CSV/XLSX |

#### `SaldoController` (prefijo `/saldo`)

| Método | Ruta | Rol mínimo | Acción |
|--------|------|-----------|--------|
| GET | `/saldo` | `ROLE_PTGAS` | `miSaldo()` — saldo propio del empleado autenticado |
| GET | `/saldo/{empleadoId}` | `ROLE_RRHH` | `saldoEmpleado()` — saldo de cualquier empleado |

---

## 6. Seguridad y Roles

### 6.1 Roles y jerarquía

| Rol | Hereda de | Acciones permitidas |
|-----|-----------|---------------------|
| `ROLE_PTGAS` | — | Crear/enviar/cancelar solicitudes propias; consultar saldo propio |
| `ROLE_JEFE_UNIDAD` | `ROLE_PTGAS` | Aprobar/denegar solicitudes de su unidad; ver calendario de la unidad |
| `ROLE_RRHH` | `ROLE_JEFE_UNIDAD` | Registrar/finalizar solicitudes; gestionar saldos; informes |
| `ROLE_ADMIN` | `ROLE_RRHH` | Gestión de usuarios, unidades, tipos de permiso y configuración |

### 6.2 `config/packages/security.yaml`

```yaml
security:
    password_hashers:
        App\Entity\Empleado:
            algorithm: auto

    providers:
        empleado_provider:
            entity:
                class: App\Entity\Empleado
                property: email

    firewalls:
        dev:
            pattern: ^/(_(profiler|wdt)|css|images|js)/
            security: false
        main:
            lazy: true
            provider: empleado_provider
            custom_authenticator: App\Security\AppAuthenticator
            logout:
                path: app_logout
                target: app_login

    access_control:
        - { path: ^/login,  roles: PUBLIC_ACCESS }
        - { path: ^/admin,  roles: ROLE_ADMIN }
        - { path: ^/rrhh,   roles: ROLE_RRHH }
        - { path: ^/jefe,   roles: ROLE_JEFE_UNIDAD }
        - { path: ^/,       roles: ROLE_PTGAS }

    role_hierarchy:
        ROLE_JEFE_UNIDAD: [ROLE_PTGAS]
        ROLE_RRHH:        [ROLE_JEFE_UNIDAD]
        ROLE_ADMIN:       [ROLE_RRHH]
```

---

## 7. Flujo de Trabajo — Symfony Workflow Component

### 7.1 Estados (`places`)

| Estado | Descripción |
|--------|-------------|
| `borrador` | Creada pero no enviada; editable por el empleado |
| `pendiente_jefe` | Enviada; esperando resolución del jefe de unidad |
| `aprobada_jefe` | Aprobada por jefe; pendiente de registro por RRHH |
| `denegada_jefe` | Rechazada por jefe; proceso cerrado |
| `registrada` | Registrada por RRHH en el sistema de control |
| `en_disfrute` | Período de ausencia activo |
| `finalizada` | Completada y contabilizada en nómina/saldos |
| `cancelada` | Anulada por el empleado antes de resolución |

### 7.2 Transiciones (`transitions`)

| Transición | Desde | Hacia | Actor |
|------------|-------|-------|-------|
| `enviar` | `borrador` | `pendiente_jefe` | ROLE_PTGAS |
| `aprobar_jefe` | `pendiente_jefe` | `aprobada_jefe` | ROLE_JEFE_UNIDAD |
| `denegar_jefe` | `pendiente_jefe` | `denegada_jefe` | ROLE_JEFE_UNIDAD |
| `registrar` | `aprobada_jefe` | `registrada` | ROLE_RRHH |
| `iniciar_disfrute` | `registrada` | `en_disfrute` | ROLE_RRHH (o automático por fecha) |
| `finalizar` | `en_disfrute` | `finalizada` | ROLE_RRHH |
| `cancelar` | `borrador`, `pendiente_jefe` | `cancelada` | ROLE_PTGAS |

### 7.3 Guards de transición

```yaml
# config/packages/workflow.yaml
framework:
    workflows:
        solicitud:
            type: state_machine
            marking_store:
                type: method
                property: estado
            supports:
                - App\Entity\Solicitud
            initial_marking: borrador
            places:
                - borrador
                - pendiente_jefe
                - aprobada_jefe
                - denegada_jefe
                - registrada
                - en_disfrute
                - finalizada
                - cancelada
            transitions:
                enviar:
                    from: borrador
                    to:   pendiente_jefe
                aprobar_jefe:
                    from: pendiente_jefe
                    to:   aprobada_jefe
                denegar_jefe:
                    from: pendiente_jefe
                    to:   denegada_jefe
                registrar:
                    from: aprobada_jefe
                    to:   registrada
                iniciar_disfrute:
                    from: registrada
                    to:   en_disfrute
                finalizar:
                    from: en_disfrute
                    to:   finalizada
                cancelar:
                    from: [borrador, pendiente_jefe]
                    to:   cancelada
```

La autorización por rol se implementa en `SolicitudWorkflowListener` mediante el evento `workflow.solicitud.guard.<transicion>`, verificando que el usuario autenticado tenga el rol requerido.

---

## 8. Formularios (FormTypes)

### 8.1 `VacacionesType`

| Campo | Widget | Validaciones |
|-------|--------|--------------|
| `fecha_inicio` | `DateType` | `NotBlank`, `GreaterThanOrEqual(today)` |
| `fecha_fin` | `DateType` | `NotBlank`, `GreaterThan(fecha_inicio)` |
| `comentario_solicitante` | `TextareaType` | `Length(max=500)`, opcional |

Validación adicional (custom): días hábiles resultantes ≤ `SaldoPermiso.dias_disponibles`.

### 8.2 `PermisoType`

| Campo | Widget | Validaciones |
|-------|--------|--------------|
| `tipo_permiso_id` | `EntityType` (filtrado: `categoria=permiso`) | `NotNull` |
| `fecha_inicio` | `DateType` | `NotBlank`, `GreaterThanOrEqual(today)` |
| `fecha_fin` | `DateType` | opcional; si presente: `GreaterThanOrEqual(fecha_inicio)` |
| `comentario_solicitante` | `TextareaType` | `NotBlank` si `tipo.requiere_justificacion`; `Length(max=500)` |
| `documento` | `FileType` | `NotNull` si `tipo.requiere_documento`; `File(maxSize='5M', mimeTypes=['application/pdf','image/jpeg'])` |

### 8.3 `LicenciaType`

| Campo | Widget | Validaciones |
|-------|--------|--------------|
| `tipo_permiso_id` | `EntityType` (filtrado: `categoria=licencia`) | `NotNull` |
| `fecha_inicio` | `DateType` | `NotBlank`, `GreaterThanOrEqual(today)` |
| `fecha_fin` | `DateType` | opcional (puede ser abierta: LIC-ENF) |
| `documento` | `FileType` | `NotNull` si `tipo.requiere_documento`; `File(maxSize='10M', mimeTypes=['application/pdf'])` |
| `comentario_solicitante` | `TextareaType` | `Length(max=1000)`, opcional |

### 8.4 `ResolucionType` (uso exclusivo del Jefe de Unidad)

| Campo | Widget | Validaciones |
|-------|--------|--------------|
| `comentario_jefe` | `TextareaType` | `NotBlank` si denegación; `Length(max=500)` |
| `decision` | `ChoiceType` (hidden) | Valor: `aprobar` \| `denegar` |

---

## 9. Capa de Servicios

### 9.1 `SolicitudService`

```
crear(Empleado $emp, TipoPermiso $tipo, array $datos): Solicitud
    → Instancia Solicitud, asigna jefe de la unidad del empleado, persiste borrador

enviar(Solicitud $s): void
    → Aplica transición 'enviar'; asigna fecha_solicitud; notifica al jefe

aprobar(Solicitud $s, Empleado $jefe, string $comentario): void
    → Aplica transición 'aprobar_jefe'; registra fecha_resolucion; notifica al empleado y a RRHH

denegar(Solicitud $s, Empleado $jefe, string $motivo): void
    → Aplica transición 'denegar_jefe'; registra fecha_resolucion; notifica al empleado

registrar(Solicitud $s, Empleado $rrhh): void
    → Aplica transición 'registrar'; consume saldo via SaldoService; notifica al empleado

finalizar(Solicitud $s): void
    → Aplica transición 'finalizar'; confirma consumo de saldo

cancelar(Solicitud $s): void
    → Aplica transición 'cancelar'; libera saldo si estaba consumido

calcularDiasHabiles(Solicitud $s): float
    → Cuenta días entre fecha_inicio y fecha_fin excluyendo sábados, domingos y festivos nacionales/autonómicos
```

### 9.2 `SaldoService`

```
getSaldoDisponible(Empleado $emp, TipoPermiso $tipo, int $anio): float
    → Retorna dias_totales - dias_consumidos del registro SaldoPermiso

consumir(Empleado $emp, TipoPermiso $tipo, float $dias, int $anio): void
    → Incrementa dias_consumidos; lanza excepción si saldo insuficiente

liberar(Empleado $emp, TipoPermiso $tipo, float $dias, int $anio): void
    → Decrementa dias_consumidos (para cancelaciones)

inicializarSaldosAnuales(int $anio): void
    → Genera o actualiza SaldoPermiso para todos los empleados activos y tipos que apliquen

calcularDiasVacaciones(Empleado $emp, int $anio): float
    → Calcula días según antigüedad y convenio (base 22 días hábiles + tramos por antigüedad)
```

### 9.3 `NotificacionService`

Implementado sobre `symfony/mailer`. Todas las notificaciones usan plantillas Twig en `templates/email/`.

```
notificarNuevaSolicitudJefe(Solicitud $s): void
    → Al jefe de unidad: nueva solicitud pendiente de resolución

notificarAprobacion(Solicitud $s): void
    → Al empleado: solicitud aprobada con fechas confirmadas

notificarDenegacion(Solicitud $s): void
    → Al empleado: solicitud denegada con motivo

notificarRegistroRRHH(Solicitud $s): void
    → A RRHH: nueva solicitud aprobada pendiente de registro

notificarRegistrado(Solicitud $s): void
    → Al empleado: solicitud registrada oficialmente

notificarFinalizacion(Solicitud $s): void
    → Al empleado: período finalizado y contabilizado
```

---

## 10. Flujos Detallados por Tipo de Solicitud

### 10.1 Vacaciones Anuales (VAC)

```
Empleado
  1. Accede a /solicitudes/nueva → selecciona tipo VAC
  2. Rellena VacacionesType: fecha_inicio, fecha_fin
  3. Sistema valida saldo disponible (SaldoService)
  4. POST /solicitudes/nueva → estado: borrador
  5. POST /solicitudes/{id}/enviar → estado: pendiente_jefe
     → Email al jefe de unidad

Jefe de Unidad
  6. Revisa compatibilidad con necesidades operativas en /jefe/pendientes
  7. POST /jefe/solicitudes/{id}/aprobar | denegar → estado: aprobada_jefe | denegada_jefe
     → Email al empleado y (si aprobada) a RRHH

RRHH
  8. POST /rrhh/solicitudes/{id}/registrar → estado: registrada
     → SaldoService.consumir() descuenta días del saldo anual
     → Email al empleado con confirmación oficial
  9. En fecha de inicio: POST /rrhh/solicitudes/{id}/iniciar_disfrute → estado: en_disfrute
 10. POST /rrhh/solicitudes/{id}/finalizar → estado: finalizada
     → Verificación de descuento correcto en nómina
```

### 10.2 Permisos — Asuntos Propios (PER)

```
Empleado
  1. Nueva solicitud → tipo PER (asuntos propios, sindical, etc.)
  2. Rellena PermisoType; adjunta documento si requiere_documento
  3. Envía → estado: pendiente_jefe
     → Validación: máx. días según TipoPermiso.dias_maximos

Jefe de Unidad
  4. Revisa que no afecte servicio esencial
  5. Aprueba / Deniega

RRHH
  6. Registra → contabiliza como descuento o compensación posterior
  7. Finaliza → confirma compensación según convenio
```

### 10.3 Licencia Maternidad / Paternidad (LIC-MAT)

```
Empleado
  1. Nueva solicitud → tipo LIC-MAT
  2. Rellena LicenciaType; adjunta certificado (DNI hijo, certificado embarazo…)
  3. Envía → estado: pendiente_jefe
     (flujo simplificado: jefe solo registra, no puede denegar una licencia legal)

Jefe de Unidad
  4. Toma conocimiento; aprueba (obligatorio por ley)

RRHH
  5. Calcula período: hasta 16 semanas (maternidad) o el período legal vigente (paternidad)
     → fecha_fin calculada automáticamente si no se introduce
  6. Registra; mantiene cotizaciones y derechos durante la licencia
  7. Gestiona reincorporación en fecha prevista
```

### 10.4 Licencia por Enfermedad / Incapacidad (LIC-ENF)

```
Empleado (o RRHH en su nombre)
  1. Nueva solicitud → tipo LIC-ENF; fecha_fin NULL (período abierto)
  2. Adjunta parte de baja médica

RRHH / Prevención
  3. Registra baja; inicia seguimiento
  4. Duración: según prescripción médica (máx. 1 año general; prórroga posible)
  5. Si prórroga: edita fecha_fin y añade nuevo documento justificativo
  6. Cierre: médico de empresa autoriza retorno
  7. Finaliza → reincorporación registrada
```

*Nota: La LIC-ENF no consume saldo de vacaciones. Su TipoPermiso tendrá `dias_maximos = null`.*

### 10.5 Licencia para Estudios (LIC-EST)

```
Empleado
  1. Nueva solicitud → tipo LIC-EST
  2. Adjunta proyecto de formación / estudio
  3. Envía → estado: pendiente_jefe

Jefe de Unidad / Dirección
  4. RRHH evalúa interés para la US (puede requerir aprobación de Dirección fuera del workflow)
  5. Si aprobada: duración máx. 3-6 meses según norma aplicable

RRHH
  6. Registra; garantiza retención del puesto de trabajo
  7. Al retorno: finaliza y registra reincorporación
```

---

## 11. Datos de Configuración Iniciales

Al ejecutar las migraciones de Doctrine, se poblarán los tipos de permiso base:

| Código | Nombre | Categoría | Días máx. | Doc. |
|--------|--------|-----------|-----------|------|
| VAC | Vacaciones anuales | vacaciones | 22 | No |
| PER-AP | Asuntos propios | permiso | 3 | No |
| PER-SIN | Permiso sindical | permiso | null | Sí |
| LIC-MAT | Licencia maternidad | licencia | 112 | Sí |
| LIC-PAT | Licencia paternidad | licencia | null | Sí |
| LIC-ENF | Baja por enfermedad | licencia | null | Sí |
| LIC-EST | Licencia estudios | licencia | 180 | Sí |

---

## 12. Consideraciones Técnicas Adicionales

- **Festivos:** Mantener tabla `festivo (fecha DATE, descripcion VARCHAR, ambito ENUM('nacional','autonomico','local'))` para el cálculo de días hábiles.
- **Concurrencia:** `SaldoService.consumir()` debe ejecutarse dentro de una transacción con `SELECT ... FOR UPDATE` para evitar race conditions.
- **Auditoría:** Considerar `stof/doctrine-extensions-bundle` con `Loggable` para registrar cambios de estado en `Solicitud`.
- **Paginación:** Usar `knplabs/knp-paginator-bundle` en listados de RRHH.
- **Exportación:** Usar `phpoffice/phpspreadsheet` para exportar saldos e informes a XLSX.
- **Integración SSO:** Si la US dispone de LDAP/CAS, sustituir `AppAuthenticator` por `symfony/ldap` o un bundle CAS; la estructura de roles y entidades no varía.

---

## 13. Normativa Referenciada

- Estatutos de la Universidad de Sevilla — Régimen de personal
- Convenio Colectivo PTGAS — Derechos y deberes laborales (base para cálculo de saldos)
- Real Decreto Legislativo 5/2015 — Estatuto Básico del Empleado Público
- Real Decreto Legislativo 2/2015 — Estatuto de los Trabajadores
- LOSU (Ley Orgánica 2/2023) — Denominación PTGAS

---

**Documento derivado de:** PNT-GES-02 (2007-05-22)
**Mantenido por:** Área de Desarrollo — Dirección de Recursos Humanos
