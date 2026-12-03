"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Edit, List, AlertCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import SearchableSelect from "@/components/ui/searchable-select";
import Pagination from "../common/Pagination";
import useBajas from "../../hooks/useBajas";
import { useEquipment } from "../../hooks/useEquipment";
import medicalDevicesService from "../../services/medicalDevicesService";

function ModalTablaEquipos({ open, onOpenChange, baja, onSuccess }) {
  const { associateEquipment, loading: bajasLoading, error: bajasError } = useBajas();
  const {
    devices: equipos,
    loading: equiposLoading,
    pagination: equiposPagination,
    search: searchEquipos,
    changePage: changeEquiposPage,
    refresh: fetchEquipos,
    getFilteredIds,
    updateFilters // Agregado para poder filtrar por estado
  } = useEquipment("biomedical");

  const [searchTerm, setSearchTerm] = useState("");
  const [propietarioId, setPropietarioId] = useState("");
  const [propietarios, setPropietarios] = useState([]);
  const [propietariosLoading, setPropietariosLoading] = useState(false);

  // Cargar la lista de propietarios al abrir el modal (solo la primera vez)
  useEffect(() => {
    if (!open || propietarios.length > 0) return;
    let cancelado = false;
    setPropietariosLoading(true);
    medicalDevicesService
      .getFilterOptions()
      .then((resp) => {
        if (!cancelado) setPropietarios(resp?.data?.propietarios || []);
      })
      .catch(() => {
        if (!cancelado) toast.error("No se pudieron cargar los propietarios");
      })
      .finally(() => setPropietariosLoading(false));
    return () => {
      cancelado = true;
    };
  }, [open, propietarios.length]);

  // Propietarios válidos para el filtro (sin el registro 0 ni nombres vacíos o de relleno)
  const propietarioOptions = useMemo(
    () =>
      propietarios.filter(
        (p) => p && p.id && /[a-z0-9]/i.test(p.name || p.nombre || "")
      ),
    [propietarios]
  );

  const handlePropietarioChange = (value) => {
    setPropietarioId(value || "");
    updateFilters({ propietario_id: value || "", page: 1 });
  };
  const [selectedEquipos, setSelectedEquipos] = useState([]);
  const [submitError, setSubmitError] = useState(null);

  // Cargar equipos cuando se abre el modal
  useEffect(() => {
    if (open) {
      updateFilters({ 
        page: 1,
        per_page: 15
      });
      setSelectedEquipos([]);
      setSubmitError(null);
    }
  }, [open, updateFilters]);

  // Usar equipos y paginación del backend
  const currentItems = equipos;
  const currentPage = equiposPagination.current_page || 1;
  const totalPages = equiposPagination.last_page || 1;
  const totalItems = equiposPagination.total || 0;
  const itemsPerPage = equiposPagination.per_page || 10;

  const handleSelectEquipo = (equipoId, checked) => {
    if (checked) {
      setSelectedEquipos(prev => [...prev, equipoId]);
    } else {
      setSelectedEquipos(prev => prev.filter(id => id !== equipoId));
    }
  };

  const handleSelectAll = (checked) => {
    const currentPageIds = currentItems.map(equipo => equipo.id);
    if (checked) {
      // Agregar solo los que no estén ya
      setSelectedEquipos(prev => {
        const newSelection = [...prev];
        currentPageIds.forEach(id => {
          if (!newSelection.includes(id)) {
            newSelection.push(id);
          }
        });
        return newSelection;
      });
    } else {
      // Quitar solo los de la página actual
      setSelectedEquipos(prev => prev.filter(id => !currentPageIds.includes(id)));
    }
  };

  const handleSelectGlobal = async () => {
    try {
      const allIds = await getFilteredIds();
      setSelectedEquipos(allIds);
      toast.success(`Se han seleccionado los ${allIds.length} equipos de la búsqueda`);
    } catch (error) {
      toast.error("Error al seleccionar todos los equipos");
    }
  };

  const handleSubmit = async () => {
    setSubmitError(null);

    if (!baja?.id) {
      const errorMsg = 'No se puede asociar: ID de baja no encontrado';
      setSubmitError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    if (selectedEquipos.length === 0) {
      const errorMsg = 'Debe seleccionar al menos un equipo';
      setSubmitError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    const promise = async () => {
      await associateEquipment(baja.id, selectedEquipos);

      setSelectedEquipos([]);
      setSubmitError(null);

      if (onSuccess) {
        onSuccess();
      }
    };

    toast.promise(promise(), {
      loading: 'Asociando equipos...',
      success: 'Equipos asociados exitosamente',
      error: (err) => err.message || 'Error al asociar equipos'
    });
  };

  const handleClose = () => {
    if (!bajasLoading) {
      setSelectedEquipos([]);
      setSubmitError(null);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="w-full">
      <DialogContent className="sm:max-w-[900px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-blue-600 border-b border-blue-200 pb-2">
            Asociar Equipos a Baja ID: {baja?.id}
          </DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {/* Información y búsqueda */}
          <div className="mb-4 space-y-3">
            <div className="text-sm text-gray-600">
              Seleccione los equipos que desea asociar a esta baja.
              {selectedEquipos.length > 0 && (
                <span className="ml-2 font-medium text-blue-600">
                  {selectedEquipos.length} equipo(s) seleccionado(s)
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <Input
                placeholder="Buscar por nombre, marca, modelo o serie..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  searchEquipos(e.target.value);
                }}
                className="sm:max-w-sm"
              />
              <div className="flex items-center gap-1 sm:w-72">
                <SearchableSelect
                  placeholder={propietariosLoading ? "Cargando propietarios..." : "Filtrar por propietario..."}
                  options={propietarioOptions}
                  value={propietarioId}
                  onChange={handlePropietarioChange}
                  loading={propietariosLoading}
                  className="flex-1"
                />
                {propietarioId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 shrink-0 text-gray-500 hover:text-gray-700"
                    onClick={() => handlePropietarioChange("")}
                    title="Quitar filtro de propietario"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Banner de Selección Global */}
            {currentItems.length > 0 &&
              currentItems.every(item => selectedEquipos.includes(item.id)) &&
              totalItems > currentItems.length &&
              selectedEquipos.length < totalItems && (
                <div className="bg-blue-50 border border-blue-100 p-2 rounded-md text-sm text-blue-800 flex justify-center items-center gap-1 animate-in fade-in slide-in-from-top-1">
                  <span>Has seleccionado los {currentItems.length} equipos de esta página.</span>
                  <button
                    onClick={handleSelectGlobal}
                    className="font-bold underline hover:text-blue-600 transition-colors"
                  >
                    seleccionar los {totalItems} equipos de tu búsqueda
                  </button>
                </div>
              )}
          </div>

          {/* Tabla */}
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="font-medium w-12">
                    <Checkbox
                      checked={currentItems.length > 0 && currentItems.every(equipo => selectedEquipos.includes(equipo.id))}
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="font-medium">Nombre</TableHead>
                  <TableHead className="font-medium">Propietario</TableHead>
                  <TableHead className="font-medium">Modelo</TableHead>
                  <TableHead className="font-medium">Serie</TableHead>
                  <TableHead className="font-medium">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {equiposLoading ? (
                  <TableRow>
                    <TableCell colSpan="6" className="text-center py-8 text-gray-500">
                      Cargando equipos...
                    </TableCell>
                  </TableRow>
                ) : currentItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan="6" className="text-center py-8 text-gray-500">
                      {searchTerm || propietarioId ? 'No se encontraron equipos que coincidan con la búsqueda' : 'No hay equipos disponibles'}
                    </TableCell>
                  </TableRow>
                ) : (
                  currentItems.map((equipo) => (
                    <TableRow key={equipo.id} className="hover:bg-gray-50">
                      <TableCell>
                        <Checkbox
                          checked={selectedEquipos.includes(equipo.id)}
                          onCheckedChange={(checked) => handleSelectEquipo(equipo.id, checked)}
                        />
                      </TableCell>
                      <TableCell className="font-medium text-sm">
                        {equipo.equipo?.name || equipo.name || equipo.nombre || 'Sin nombre'}
                      </TableCell>
                      <TableCell className="text-sm">{(typeof equipo.propietario === 'object' ? equipo.propietario?.nombre : equipo.propietario) || 'N/A'}</TableCell>
                      <TableCell className="text-sm">{equipo.equipo?.model || equipo.model || equipo.modelo || 'N/A'}</TableCell>
                      <TableCell className="text-sm">{equipo.equipo?.series || equipo.serial_number || equipo.serie || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={`${(equipo.data?.status || equipo.status?.name || equipo.estado_equipo?.name || equipo.estado || '').toUpperCase() === 'ACTIVO'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                            } hover:bg-current`}
                        >
                          {equipo.data?.status || equipo.status?.name || equipo.estado_equipo?.name || equipo.estado || 'N/A'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* Paginación global */}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={changeEquiposPage}
              loading={equiposLoading}
              showInfo={true}
            />
          </div>
        </div>

        {/* Error display */}
        {(submitError || bajasError) && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md text-red-700">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{submitError || bajasError}</span>
          </div>
        )}

        {/* Botones de acción */}
        <div className="flex justify-between pt-4 border-t">
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white"
            onClick={handleSubmit}
            disabled={bajasLoading || selectedEquipos.length === 0}
          >
            {bajasLoading ? 'Asociando...' : `Asociar ${selectedEquipos.length} Equipo(s)`}
          </Button>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={bajasLoading}
          >
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ModalTablaEquipos;
