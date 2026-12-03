# Migraciones anteriores (archivadas el 2026-11-30)

Estas 105 migraciones **no se ejecutan**: Laravel solo lee `database/migrations/`.

Se archivaron porque no coincidían con la base real `gestionthuv`:

- 19 tablas reales no tenían migración (`materiales`, `permisos`, `procesos`, `paises`…).
- 18 tablas de estas migraciones no existen en la base real.
- Algunas tablas se creaban dos veces (`cache`, `jobs`, `personal_access_tokens`, `planes_mantenimientos`).

Por eso, en un equipo nuevo, `php artisan migrate` fallaba o creaba una base distinta a la real.

Las reemplazan:

- `database/migrations/2026_11_30_000001_esquema_base_gestionthuv.php`, que usa `database/schema/gestionthuv_base.sql`.
- `database/migrations/2026_11_30_000002_tablas_complementarias.php`.

Ver `MIGRACION_BD.md` en la raíz del backend. Se dejan aquí solo como referencia histórica.
