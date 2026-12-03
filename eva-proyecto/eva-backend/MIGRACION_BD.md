# Base de datos de EVA: cómo pasarla de un equipo a otro sin dañar nada

Comandos pensados para Windows + XAMPP (MariaDB). Todos se corren desde la carpeta `eva-backend`.

## Qué hay

| Archivo | Para qué |
|---|---|
| `database/schema/gestionthuv_base.sql` | Estructura exacta de las 98 tablas reales de `gestionthuv` (tipos, índices, motores y collations), tomada el 2026-11-30. Solo estructura, sin datos. |
| `database/migrations/2026_11_30_000001_esquema_base_gestionthuv.php` | Crea las tablas que falten y agrega las columnas que falten. **Nunca borra ni modifica** nada que exista. |
| `database/migrations/2026_11_30_000002_tablas_complementarias.php` | 8 tablas que usa el código y no venían en la base: `tickets`, `email_verifications`, `notification_preferences`, `notification_logs`, `jobs`, `job_batches`, `failed_jobs`, `password_reset_tokens`. Solo se crean si no existen. |
| `database/migrations_legacy/` | Las 105 migraciones anteriores. **No se ejecutan**: no coincidían con la base real. Quedan solo como referencia. |

Garantías (probadas en una base vacía, en una base vieja con datos y en `gestionthuv`):

- Correr `php artisan migrate` varias veces no hace daño: la segunda vez dice *Nothing to migrate*.
- `php artisan migrate:rollback` sobre estas dos migraciones **no borra nada** (su `down()` está vacío a propósito).
- Una base vacía queda idéntica a la real: 696 columnas, 98 tablas y 241 índices, con 0 diferencias.

---

## Caso 1: pasar la base con sus datos a otro equipo (lo más común)

**En el equipo de origen**, saca un dump completo. Usa `--result-file`: en PowerShell, `>` puede dañar los acentos.

```powershell
C:\xampp\mysql\bin\mysqldump.exe -u root --default-character-set=utf8mb4 --single-transaction --routines --triggers --result-file=gestionthuv_respaldo.sql gestionthuv
```

**En el equipo de destino:**

1. Si ese equipo ya tiene una base `gestionthuv`, **respáldala primero** con el mismo comando de arriba. Importar un dump completo **reemplaza** las tablas que tengan el mismo nombre.
2. Crea la base, si no existe, e importa el dump. En PowerShell no funciona `<`; usa `source`, con barras `/` en la ruta:

   ```powershell
   C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS gestionthuv CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
   ```
   ```powershell
   C:\xampp\mysql\bin\mysql.exe -u root --default-character-set=utf8mb4 gestionthuv -e "source C:/ruta/al/gestionthuv_respaldo.sql"
   ```
3. Configura el `.env` del backend (`DB_DATABASE=gestionthuv`, `DB_USERNAME`, `DB_PASSWORD`) y completa lo que falte:

   ```powershell
   php artisan migrate
   ```

   La salida dice exactamente qué agregó, por ejemplo `+ tabla creada: tickets` o `+ columna agregada: servicios.criticidad`. Si el dump ya estaba completo, no agrega nada.

## Caso 2: equipo nuevo, base vacía (solo la estructura)

```powershell
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS gestionthuv CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
```
```powershell
php artisan migrate
```

Quedan las 106 tablas vacías, más la tabla `migrations`. Para tener usuarios y catálogos (áreas, servicios, estados…) hay que traer los datos como en el Caso 1.

## Caso 3: el equipo ya tiene una base (vieja, o importada de otro dump)

1. Respáldala con el comando `mysqldump` del Caso 1.
2. Corre `php artisan migrate`. Solo **agrega** las tablas y columnas que falten; no toca los datos ni cambia columnas existentes.

## Producción

- Respaldo antes de cualquier cosa.
- Laravel pide `--force` cuando `APP_ENV=production`:

  ```powershell
  php artisan migrate --force
  ```
- En producción están **bloqueados** `migrate:fresh`, `migrate:refresh`, `migrate:reset`, `migrate:rollback` y `db:wipe`, con `DB::prohibitDestructiveCommands()` en `AppServiceProvider`.

## Comandos que NO hay que correr en una base con datos

| Comando | Qué hace |
|---|---|
| `php artisan migrate:fresh` | Borra **todas** las tablas y las vuelve a crear vacías. |
| `php artisan migrate:refresh` / `migrate:reset` | Deshacen las migraciones; con otras migraciones pueden borrar tablas. |
| `php artisan db:wipe` | Borra todo. |

En local no están bloqueados. Úsalos solo en una base de pruebas.

---

## Cambios de estructura de ahora en adelante

No edites `gestionthuv_base.sql` ni las dos migraciones del 2026-11-30. Crea una migración nueva:

```powershell
php artisan make:migration agregar_campo_x_a_equipos
```

Hazla segura para bases donde el cambio ya se aplicó a mano:

```php
public function up(): void
{
    if (! Schema::hasColumn('equipos', 'campo_x')) {
        Schema::table('equipos', function (Blueprint $table) {
            $table->string('campo_x', 100)->nullable();
        });
    }
}
```

No uses `DROP` ni `->change()` sobre columnas con datos sin un respaldo y sin revisarlo antes.

---

## Pendientes conocidos (no se arreglan con migraciones)

**Modelos que apuntan a tablas que no existen.** 44 modelos de `app/Models` buscan una tabla con un nombre distinto al de la tabla real. Por ejemplo:

| Modelo | Tabla que busca | Tabla real |
|---|---|---|
| `Contacto` | `contactos` | `contacto` |
| `Pais` | `pais` | `paises` |
| `CalibracionInd` | `calibracion_inds` | `calibracion_ind` |
| `RepuestoPendiente` | `repuesto_pendientes` | `repuestos_pendientes` |

Cualquier pantalla que use esos modelos da error 500. La solución es corregir `protected $table` en cada modelo, no crear tablas nuevas: eso dejaría una tabla vacía al lado de la que tiene los datos. Para ver la lista completa:

```powershell
php artisan tinker --execute "foreach (glob(app_path('Models/*.php')) as `$f) { `$c = 'App\\Models\\'.basename(`$f, '.php'); if (class_exists(`$c) && is_subclass_of(`$c, Illuminate\Database\Eloquent\Model::class)) { `$t = (new `$c)->getTable(); if (! Schema::hasTable(`$t)) echo basename(`$f, '.php').' -> '.`$t.PHP_EOL; } }"
```

**Otros pendientes:**
- El modelo `Ticket` tiene una relación `comentarios()` hacia `TicketComentario`, y ese modelo no existe.
- Los tests (`php artisan test`) usan SQLite en memoria, donde el esquema base de MariaDB no aplica. Para probar contra la estructura real hace falta una base MySQL/MariaDB de pruebas. Además, `EquipmentServiceTest` tiene un error fatal que ya existía (`EquipmentService::getEquipmentStats()` no coincide con su interfaz).
