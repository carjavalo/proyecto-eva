<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Sede;
use App\Helpers\ResponseFormatter;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Exception;

/**
 * Sedes del hospital.
 *
 * Las áreas, los equipos y los tickets no guardan sede propia: se cuentan por el servicio
 * al que pertenecen (servicios.sede_id).
 */
class SedeController extends Controller
{
    /**
     * @OA\Get(
     *     path="/api/sede",
     *     tags={"Sede"},
     *     summary="Listar sedes con el resumen de lo que depende de cada una",
     *     security={{"sanctum": {}}},
     *     @OA\Response(response=200, description="Lista obtenida exitosamente")
     * )
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = $this->consultaConResumen();

            if ($request->filled('search')) {
                $query->where('sedes.name', 'LIKE', "%{$request->search}%");
            }

            $sortBy = in_array($request->sort_by, ['id', 'name'], true) ? $request->sort_by : 'id';
            $sortOrder = strtolower((string) $request->sort_order) === 'asc' ? 'asc' : 'desc';
            $perPage = min(max((int) ($request->per_page ?? 15), 1), 100);

            $data = $query->orderBy("sedes.{$sortBy}", $sortOrder)->paginate($perPage);

            return response()->json([
                'success' => true,
                'data'    => $data,
                'message' => 'Lista obtenida exitosamente'
            ]);
        } catch (Exception $e) {
            Log::error('🔥 [SEDE] Index: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * @OA\Post(
     *     path="/api/sede",
     *     tags={"Sede"},
     *     summary="Crear sede",
     *     security={{"sanctum": {}}},
     *     @OA\Response(response=201, description="Creado exitosamente")
     * )
     */
    public function store(Request $request): JsonResponse
    {
        try {
            $nombre = $this->validarNombre($request);

            // La tabla no genera el id: se calcula dentro de una transacción para que dos altas
            // simultáneas no tomen el mismo número
            $id = DB::transaction(function () use ($nombre) {
                $siguiente = (int) (DB::table('sedes')->lockForUpdate()->max('id') ?? 0) + 1;
                DB::table('sedes')->insert(['id' => $siguiente, 'name' => $nombre]);
                return $siguiente;
            });

            return response()->json([
                'success' => true,
                'data'    => $this->consultaConResumen()->where('sedes.id', $id)->first(),
                'message' => 'Sede creada exitosamente'
            ], 201);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('🔥 [SEDE] Store: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * @OA\Get(
     *     path="/api/sede/{id}",
     *     tags={"Sede"},
     *     summary="Obtener sede",
     *     security={{"sanctum": {}}},
     *     @OA\Response(response=200, description="Obtenido exitosamente")
     * )
     */
    public function show($id): JsonResponse
    {
        try {
            $item = Sede::findOrFail($id);
            return ResponseFormatter::success($item, 'Obtenido exitosamente');
        } catch (Exception $e) {
            Log::error('Error en SedeController::show', ['error' => $e->getMessage()]);
            return ResponseFormatter::error(null, 'No encontrado', 404);
        }
    }

    /**
     * @OA\Put(
     *     path="/api/sede/{id}",
     *     tags={"Sede"},
     *     summary="Cambiar el nombre de una sede",
     *     security={{"sanctum": {}}},
     *     @OA\Response(response=200, description="Actualizado exitosamente")
     * )
     */
    public function update(Request $request, $id): JsonResponse
    {
        try {
            if (!DB::table('sedes')->where('id', $id)->exists()) {
                return response()->json(['success' => false, 'message' => 'Sede no encontrada'], 404);
            }

            $nombre = $this->validarNombre($request, $id);
            DB::table('sedes')->where('id', $id)->update(['name' => $nombre]);

            return response()->json([
                'success' => true,
                'data'    => $this->consultaConResumen()->where('sedes.id', $id)->first(),
                'message' => 'Sede actualizada exitosamente'
            ]);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('🔥 [SEDE] Update: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * @OA\Delete(
     *     path="/api/sede/{id}",
     *     tags={"Sede"},
     *     summary="Eliminar sede (solo si no tiene servicios)",
     *     security={{"sanctum": {}}},
     *     @OA\Response(response=200, description="Eliminado exitosamente")
     * )
     */
    public function destroy($id): JsonResponse
    {
        try {
            if (!DB::table('sedes')->where('id', $id)->exists()) {
                return response()->json(['success' => false, 'message' => 'Sede no encontrada'], 404);
            }

            $serviciosCount = DB::table('servicios')->where('sede_id', $id)->count();
            if ($serviciosCount > 0) {
                return response()->json([
                    'success' => false,
                    'message' => "No se puede eliminar la sede porque tiene {$serviciosCount} servicios vinculados."
                ], 400);
            }

            DB::table('sedes')->where('id', $id)->delete();

            return response()->json([
                'success' => true,
                'message' => 'Sede eliminada exitosamente'
            ]);
        } catch (Exception $e) {
            Log::error('🔥 [SEDE] Destroy: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * Sedes con lo que depende de cada una: servicios (y cuántos por criticidad), áreas,
     * equipos activos, usuarios activos y tickets que no están cerrados.
     */
    private function consultaConResumen()
    {
        $porServicio = fn ($q) => $q->join('servicios', 'servicios.id', '=', $q->from . '.servicio_id')
            ->whereColumn('servicios.sede_id', 'sedes.id');

        $query = DB::table('sedes')
            ->select('sedes.id', 'sedes.name')
            ->selectSub(fn ($q) => $q->from('servicios')->whereColumn('servicios.sede_id', 'sedes.id')->selectRaw('count(*)'), 'total_servicios')
            ->selectSub(fn ($q) => $porServicio($q->from('areas'))->selectRaw('count(*)'), 'total_areas')
            ->selectSub(fn ($q) => $porServicio($q->from('equipos'))->where('equipos.status', 1)->selectRaw('count(*)'), 'total_equipos')
            ->selectSub(fn ($q) => $q->from('usuarios')->whereColumn('usuarios.sede_id', 'sedes.id')->where('usuarios.estado', 1)->selectRaw('count(*)'), 'total_usuarios')
            ->selectSub(fn ($q) => $porServicio($q->from('ordenes'))
                ->whereNotIn('ordenes.estado_id', fn ($e) => $e->from('estados')->where('descripcion', 'Cerrado')->select('id'))
                ->selectRaw('count(*)'), 'tickets_sin_cerrar');

        foreach ([1, 2, 3, 4] as $nivel) {
            $query->selectSub(
                fn ($q) => $q->from('servicios')->whereColumn('servicios.sede_id', 'sedes.id')->where('servicios.criticidad', $nivel)->selectRaw('count(*)'),
                "servicios_criticidad_{$nivel}"
            );
        }

        return $query;
    }

    /** Nombre obligatorio, sin espacios de sobra y sin repetir otra sede (la colación no distingue mayúsculas ni tildes). */
    private function validarNombre(Request $request, $idActual = null): string
    {
        $request->merge(['name' => preg_replace('/\s+/u', ' ', trim((string) $request->input('name')))]);
        $request->validate(
            ['name' => 'required|string|max:100'],
            [
                'name.required' => 'Escribe el nombre de la sede.',
                'name.max' => 'El nombre admite hasta 100 caracteres.'
            ]
        );

        $repetida = DB::table('sedes')
            ->where('name', $request->name)
            ->when($idActual, fn ($q) => $q->where('id', '!=', $idActual))
            ->exists();
        if ($repetida) {
            throw ValidationException::withMessages(['name' => 'Ya hay una sede con ese nombre.']);
        }

        return $request->name;
    }
}
