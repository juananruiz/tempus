   ╭──────────────────────────────────────────────────────────────────────────────────────────────────╮
   │ # Consistency Check - Tempus Timesheet System                                                    │
   │                                                                                                  │
   │ ## Issue 1: GEOLOCATION FIELDS - INCONSISTENCIA CRÍTICA                                          │
   │ **Status**: ❌ INCONSISTENTE                                                                     │
   │                                                                                                  │
   │ ### Problema:                                                                                    │
   │ - **Prisma Schema**: Tiene campos `ip_address`, `user_agent`, `location` (JSON)                  │
   │ - **TimesheetService**: NO usa estos campos (los removimos)                                      │
   │ - **API Contract**: Especifica `location` en request/response                                    │
   │ - **User Requirement**: "Sin geolocalización"                                                    │
   │                                                                                                  │
   │ ### Impacto:                                                                                     │
   │ - Schema tiene campos que no se usan                                                             │
   │ - API contract promete datos que no se capturan                                                  │
   │ - Confusión entre specs y implementación                                                         │
   │                                                                                                  │
   │ ### Solución requerida:                                                                          │
   │ **OPCIÓN A (Recomendada)**: Alinear TODO al requerimiento "sin geolocalización"                  │
   │ - Remover campos de Prisma schema                                                                │
   │ - Actualizar API contract para no incluir location                                               │
   │ - Service ya está correcto                                                                       │
   │                                                                                                  │
   │ **OPCIÓN B**: Mantener campos opcionales por si acaso                                            │
   │ - Dejar campos en schema como opcionales                                                         │
   │ - Service no los usa (correcto)                                                                  │
   │ - Documentar que están deprecated                                                                │
   │                                                                                                  │
   │ ---                                                                                              │
   │                                                                                                  │
   │ ## Issue 2: ENUMS - VERIFICAR CONSISTENCIA                                                       │
   │                                                                                                  │
   │ ### TimeEntryType:                                                                               │
   │ **Prisma Schema**: CLOCK_IN, CLOCK_OUT, BREAK_START, BREAK_END ✅                                │
   │ **Service Import**: TimeEntryType from @prisma/client ✅                                         │
   │ **Service Usage**: 'CLOCK_IN', 'CLOCK_OUT' como strings ✅                                       │
   │                                                                                                  │
   │ ### EntryStatus:                                                                                 │
   │ **Prisma Schema**: PENDING, APPROVED, REJECTED, AUTO_APPROVED ✅                                 │
   │ **Service Import**: EntryStatus from @prisma/client ✅                                           │
   │ **Service Usage**: 'AUTO_APPROVED', 'PENDING' como strings ✅                                    │
   │                                                                                                  │
   │ **Status**: ✅ CONSISTENTE                                                                       │
   │                                                                                                  │
   │ ---                                                                                              │
   │                                                                                                  │
   │ ## Issue 3: BUSINESS RULES - VERIFICAR IMPLEMENTACIÓN                                            │
   │                                                                                                  │
   │ ### 3.1 Descanso obligatorio 30 min                                                              │
   │ **Spec**: Obligatorio entre mañana y tarde                                                       │
   │ **Service**: ✅ Implementado en clockIn()                                                        │
   │ ```typescript                                                                                    │
   │ if (minutesSinceClockOut < 30) {                                                                 │
   │   throw new BusinessRuleError(...)                                                               │
   │ }                                                                                                │
   │ ```                                                                                              │
   │ **Status**: ✅ IMPLEMENTADO                                                                      │
   │                                                                                                  │
   │ ### 3.2 Clock-out sin clock-in                                                                   │
   │ **Spec**: Permitido con advertencia                                                              │
   │ **Service**: ✅ Implementado                                                                     │
   │ ```typescript                                                                                    │
   │ if (!currentStatus.is_clocked_in) {                                                              │
   │   missingClockIn = true;                                                                         │
   │   warnings.push('Warning: No clock-in found...')                                                 │
   │ }                                                                                                │
   │ ```                                                                                              │
   │ **Status**: ✅ IMPLEMENTADO                                                                      │
   │                                                                                                  │
   │ ### 3.3 No contar horas de sesiones incompletas                                                  │
   │ **Spec**: Crítico - no contar hasta que estén completos                                          │
   │ **Service**: ✅ Implementado en calculateHoursFromCompletedSessions()                            │
   │ **Status**: ✅ IMPLEMENTADO                                                                      │
   │                                                                                                  │
   │ ### 3.4 Auto-aprobación                                                                          │
   │ **Spec**:                                                                                        │
   │ - Dentro horario → auto-aprobado                                                                 │
   │ - Fuera horario → requiere aprobación                                                            │
   │ - Fines de semana → requiere aprobación                                                          │
   │ **Service**: ✅ Implementado en determineEntryStatus()                                           │
   │ **Horario actual**: 08:00-18:00 flexible con ±15 min tolerancia                                  │
   │ **Status**: ✅ IMPLEMENTADO                                                                      │
   │                                                                                                  │
   │ ### 3.5 Tolerancia ±15 min                                                                       │
   │ **Spec**: Si se cumple horario obligatorio                                                       │
   │ **Service**: ✅ Implementado (7:45-18:15)                                                        │
   │ **Status**: ✅ IMPLEMENTADO                                                                      │
   │                                                                                                  │
   │ ---                                                                                              │
   │                                                                                                  │
   │ ## Issue 4: HORARIO OBLIGATORIO VS FLEXIBLE                                                      │
   │                                                                                                  │
   │ **Spec**: Cada empleado tiene parte obligatoria + parte flexible                                 │
   │ **Service**: Hardcoded con valores default:                                                      │
   │ ```typescript                                                                                    │
   │ flex_start_hour: 8,    // Flexible window                                                        │
   │ flex_end_hour: 18,                                                                               │
   │ core_start_hour: 10,   // Core/mandatory hours                                                   │
   │ core_end_hour: 14,                                                                               │
   │ tolerance_minutes: 15                                                                            │
   │ ```                                                                                              │
   │                                                                                                  │
   │ **Problem**: No se obtiene del WorkSchedule table per usuario/departamento                       │
   │ **Impact**: Todos los usuarios tienen el mismo horario                                           │
   │ **Status**: ⚠️ TODO - Needs WorkSchedule integration                                            │
   │                                                                                                  │
   │ ---                                                                                              │
   │                                                                                                  │
   │ ## Issue 5: TIPOS TYPESCRIPT                                                                     │
   │                                                                                                  │
   │ ### Service Interfaces:                                                                          │
   │ ```typescript                                                                                    │
   │ interface ClockInRequest {                                                                       │
   │   timestamp?: Date;                                                                              │
   │   notes?: string;                                                                                │
   │ }                                                                                                │
   │ ```                                                                                              │
   │                                                                                                  │
   │ ### Prisma Types:                                                                                │
   │ ```typescript                                                                                    │
   │ model TimeEntry {                                                                                │
   │   timestamp: DateTime                                                                            │
   │   notes: String?                                                                                 │
   │ }                                                                                                │
   │ ```                                                                                              │
   │                                                                                                  │
   │ **Status**: ✅ CONSISTENTE                                                                       │
   │                                                                                                  │
   │ ---                                                                                              │
   │                                                                                                  │
   │ ## Issue 6: DATABASE MIGRATIONS                                                                  │
   │                                                                                                  │
   │ **Schema exists**: ✅ Yes (prisma/schema.prisma)                                                 │
   │ **Migrations run**: ❓ Unknown - need to check                                                   │
   │ **Seed data**: ❓ Unknown - need seed script                                                     │
   │                                                                                                  │
   │ **Status**: ⚠️ NEEDS VERIFICATION                                                               │
   │                                                                                                  │
   │ ---                                                                                              │
   │                                                                                                  │
   │ ## SUMMARY                                                                                       │
   │                                                                                                  │
   │ ### ❌ CRÍTICO - Requiere decisión:                                                              │
   │ 1. **Geolocalización**: Schema tiene campos, service no los usa, spec dice "sin geolocalización" │
   │                                                                                                  │
   │ ### ⚠️ MEDIO - Puede implementarse después:                                                     │
   │ 2. **WorkSchedule integration**: Hardcoded, necesita leer de DB                                  │
   │ 3. **Database setup**: Verificar migrations y seed data                                          │
   │                                                                                                  │
   │ ### ✅ CORRECTO:                                                                                 │
   │ 4. Lógica de negocio principal                                                                   │
   │ 5. Manejo de sesiones incompletas                                                                │
   │ 6. Auto-aprobación                                                                               │
   │ 7. Descanso obligatorio                                                                          │
   │ 8. Tolerancia de horarios                                                                        │
   │ <exited with exit code 0>                                                                        │
   ╰──────────────────────────────────────────────────────────────────────────────────────────────────╯

