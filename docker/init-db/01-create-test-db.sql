-- Script de inicialización para crear base de datos de pruebas
-- Se ejecuta automáticamente al levantar el contenedor por primera vez

-- Crear base de datos de pruebas si no existe
SELECT 'CREATE DATABASE tempus_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'tempus_test')\gexec

-- Otorgar permisos
GRANT ALL PRIVILEGES ON DATABASE tempus TO postgres;
GRANT ALL PRIVILEGES ON DATABASE tempus_test TO postgres;
