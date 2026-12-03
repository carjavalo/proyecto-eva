<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tablas que el código usa y que no vienen en la base gestionthuv.
 *
 * Cada tabla se crea solo si no existe, así que es segura en cualquier equipo:
 * si la tabla ya está (con o sin datos) no se toca.
 *
 * Sin llaves foráneas, igual que el resto de la base (que mezcla MyISAM e InnoDB).
 *
 * Qué hay aquí y por qué:
 *  - tickets ......................... modelo Ticket / TicketController (columnas según el modelo)
 *  - email_verifications ............. confirmación de cuenta (AuthController); basada en producción
 *  - notification_preferences/logs ... NotificationController y comandos de notificaciones
 *  - jobs, job_batches, failed_jobs .. colas estándar de Laravel (config/queue.php)
 *  - password_reset_tokens ........... estándar de Laravel (config/auth.php)
 */
return new class extends Migration
{
    public function up(): void
    {
        $this->crearSiNoExiste('tickets', function (Blueprint $table) {
            $table->id();
            $table->string('numero_ticket', 50)->nullable()->index();
            $table->string('titulo', 255);
            $table->text('descripcion')->nullable();
            $table->string('categoria', 50)->nullable()->index();
            $table->string('prioridad', 20)->default('media')->index();
            $table->string('estado', 20)->default('abierto')->index();
            $table->unsignedBigInteger('equipo_id')->nullable()->index();
            $table->unsignedBigInteger('usuario_creador')->nullable()->index();
            $table->unsignedBigInteger('usuario_asignado')->nullable()->index();
            $table->dateTime('fecha_creacion')->nullable()->useCurrent()->index();
            $table->date('fecha_limite')->nullable();
            $table->dateTime('fecha_asignacion')->nullable();
            $table->dateTime('fecha_cierre')->nullable();
            $table->text('solucion')->nullable();
            $table->text('comentarios_cierre')->nullable();
            $table->unsignedTinyInteger('satisfaccion')->nullable();
            $table->string('archivo_adjunto', 255)->nullable();
            $table->timestamps();
        });

        // Basada en la tabla de producción (dump gestionthuv_eva2.sql). Diferencia a propósito:
        // allá expires_at quedó con ON UPDATE current_timestamp() (MariaDB lo pone solo), lo que
        // reinicia el vencimiento cada vez que se actualiza la fila. Aquí es nullable y sin auto-update.
        $this->crearSiNoExiste('email_verifications', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('usuario_id')->index();
            $table->string('token', 64)->unique();
            $table->string('email');
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
            $table->index('token');
        });

        $this->crearSiNoExiste('notification_preferences', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->unique();
            $table->boolean('maintenance_reminders')->default(true);
            $table->boolean('calibration_reminders')->default(true);
            $table->boolean('contingency_alerts')->default(true);
            $table->boolean('equipment_status_changes')->default(true);
            $table->boolean('export_notifications')->default(true);
            $table->enum('reminder_frequency', ['daily', 'weekly', 'monthly'])->default('daily');
            $table->enum('email_format', ['html', 'text'])->default('html');
            $table->time('send_time')->default('08:00');
            $table->timestamps();
        });

        $this->crearSiNoExiste('notification_logs', function (Blueprint $table) {
            $table->id();
            $table->string('type');
            $table->string('recipient_email');
            $table->unsignedBigInteger('user_id')->nullable()->index();
            $table->string('subject');
            $table->enum('status', ['sent', 'delivered', 'failed', 'bounced'])->default('sent');
            $table->json('metadata')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamps();
            $table->index(['type', 'sent_at']);
            $table->index(['recipient_email', 'sent_at']);
        });

        $this->crearSiNoExiste('jobs', function (Blueprint $table) {
            $table->id();
            $table->string('queue')->index();
            $table->longText('payload');
            $table->unsignedTinyInteger('attempts');
            $table->unsignedInteger('reserved_at')->nullable();
            $table->unsignedInteger('available_at');
            $table->unsignedInteger('created_at');
        });

        $this->crearSiNoExiste('job_batches', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('name');
            $table->integer('total_jobs');
            $table->integer('pending_jobs');
            $table->integer('failed_jobs');
            $table->longText('failed_job_ids');
            $table->mediumText('options')->nullable();
            $table->integer('cancelled_at')->nullable();
            $table->integer('created_at');
            $table->integer('finished_at')->nullable();
        });

        // Misma definición que la tabla de producción (dump gestionthuv_eva2.sql)
        $this->crearSiNoExiste('failed_jobs', function (Blueprint $table) {
            $table->id();
            $table->string('uuid')->unique();
            $table->text('connection');
            $table->text('queue');
            $table->longText('payload');
            $table->longText('exception');
            $table->timestamp('failed_at')->useCurrent();
        });

        $this->crearSiNoExiste('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        // Intencionalmente vacío: estas tablas pueden tener datos (tickets, verificaciones de correo...).
        // Para quitar una tabla, hazlo con una migración nueva y explícita.
    }

    private function crearSiNoExiste(string $tabla, Closure $definicion): void
    {
        if (Schema::hasTable($tabla)) {
            $this->aviso("= ya existe, no se toca: {$tabla}");

            return;
        }

        Schema::create($tabla, $definicion);
        $this->aviso("+ tabla creada: {$tabla}");
    }

    private function aviso(string $mensaje): void
    {
        if (app()->runningInConsole()) {
            echo '  ' . $mensaje . PHP_EOL;
        }
    }
};
