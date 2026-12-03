<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

/**
 * Esquema base de EVA (gestionthuv).
 *
 * La estructura de las 98 tablas reales está en database/schema/gestionthuv_base.sql,
 * sacada de la base en uso el 2026-11-30 (mismos tipos, índices, motores y collations).
 *
 * Es segura en cualquier equipo:
 *  - Base vacía: crea todas las tablas tal como están en la base real.
 *  - Base con datos (importada de un dump, de otro equipo, de producción...):
 *      * crea solo las tablas que falten
 *      * en tablas que ya existen, agrega solo las columnas que falten
 *      * NUNCA borra tablas, NUNCA borra filas, NUNCA modifica columnas existentes
 *
 * Las migraciones viejas quedaron archivadas en database/migrations_legacy/ (no se ejecutan).
 */
return new class extends Migration
{
    public function up(): void
    {
        // El esquema usa sintaxis de MySQL/MariaDB. En SQLite (tests) no aplica.
        if (! in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            $this->aviso('Esquema base omitido: requiere MySQL o MariaDB (driver actual: ' . DB::getDriverName() . ').');

            return;
        }

        $archivo = database_path('schema/gestionthuv_base.sql');
        if (! is_file($archivo)) {
            throw new RuntimeException("No se encontró el esquema base: {$archivo}");
        }

        // Normalizar saltos de línea (git en Windows puede convertirlos a CRLF)
        $sql = str_replace("\r\n", "\n", file_get_contents($archivo));

        preg_match_all(
            '/^CREATE TABLE IF NOT EXISTS `([^`]+)` \((.*?)\n\)[^;]*;/ms',
            $sql,
            $tablas,
            PREG_SET_ORDER
        );

        if (count($tablas) === 0) {
            throw new RuntimeException("El esquema base no tiene sentencias CREATE TABLE: {$archivo}");
        }

        $creadas = 0;
        $columnasAgregadas = 0;

        foreach ($tablas as [$sentencia, $tabla, $cuerpo]) {
            if (! Schema::hasTable($tabla)) {
                // unprepared: el SQL puede traer "?" en comentarios o defaults
                DB::unprepared($sentencia);
                $creadas++;
                $this->aviso("+ tabla creada: {$tabla}");

                continue;
            }

            // La tabla ya existe: solo agregar columnas que falten (nunca modificar ni borrar)
            $existentes = array_map('strtolower', Schema::getColumnListing($tabla));

            // Líneas de columna: empiezan con `nombre` (las de índices empiezan con KEY/PRIMARY/UNIQUE...)
            preg_match_all('/^\s+`([^`]+)` (.+?),?$/m', $cuerpo, $columnas, PREG_SET_ORDER);

            foreach ($columnas as [, $columna, $definicion]) {
                if (in_array(strtolower($columna), $existentes, true)) {
                    continue;
                }

                DB::unprepared("ALTER TABLE `{$tabla}` ADD COLUMN `{$columna}` {$definicion}");
                $columnasAgregadas++;
                $this->aviso("+ columna agregada: {$tabla}.{$columna}");
            }
        }

        $this->aviso(sprintf(
            'Esquema base: %d tablas revisadas, %d creadas, %d columnas agregadas. Nada fue borrado ni modificado.',
            count($tablas),
            $creadas,
            $columnasAgregadas
        ));
    }

    public function down(): void
    {
        // Intencionalmente vacío.
        // Deshacer esta migración significaría borrar toda la base de datos con sus datos.
        // Si de verdad necesitas una base limpia, hazlo a mano y con un respaldo.
    }

    private function aviso(string $mensaje): void
    {
        Log::info('[migracion esquema base] ' . $mensaje);

        if (app()->runningInConsole()) {
            echo '  ' . $mensaje . PHP_EOL;
        }
    }
};
