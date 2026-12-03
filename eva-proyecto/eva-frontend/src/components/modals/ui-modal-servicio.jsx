"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Building2 } from "lucide-react";
import httpService from "../../services/httpService";
import { ModalEva, BOTON_PRIMARIO, BOTON_SECUNDARIO } from "./eva-modal";
import CamposServicio from "./campos-servicio";

const VACIO = {
  name: "",
  code: "",
  description: "",
  piso_id: "",
  zona_id: "",
  centro_id: "",
  sede_id: "",
  grupo_habilitacion: "",
};

const OPCIONES_VACIAS = { sedes: [], zonas: [], pisos: [], centros: [], grupos_habilitacion: [] };

// Los 422 de Laravel vienen en inglés; los que el usuario puede corregir se explican aquí
const traducirErrores = (errores = {}) => {
  const salida = {};
  if (errores.name) salida.name = "Revisa el nombre: es obligatorio y admite hasta 255 caracteres.";
  if (errores.code) salida.code = "Ese código ya lo usa otro servicio.";
  if (errores.grupo_habilitacion) salida.grupo_habilitacion = "Elige un grupo de la lista.";
  return salida;
};

/** Formulario de crear (sin `servicio`) o editar (con `servicio`). onClose(true) pide recargar la lista. */
export default function UIModalServicio({ isOpen, onClose, servicio = null }) {
  const esNuevo = !servicio;
  const [formData, setFormData] = useState(VACIO);
  const [options, setOptions] = useState(OPCIONES_VACIAS);
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errores, setErrores] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    let vivo = true;
    setErrores({});
    setEnviando(false);
    setCargando(true);
    setFormData(
      servicio
        ? {
            name: servicio.name || "",
            code: servicio.code || "",
            description: servicio.description || "",
            piso_id: servicio.piso_id?.toString() || "",
            zona_id: servicio.zona_id?.toString() || "",
            centro_id: servicio.centro_id?.toString() || "",
            sede_id: servicio.sede_id?.toString() || "",
            grupo_habilitacion: servicio.grupo_habilitacion || "",
          }
        : VACIO
    );

    httpService
      .get("/v1/servicios/options")
      .then((res) => {
        if (vivo && res.data.success) setOptions({ ...OPCIONES_VACIAS, ...res.data.data });
      })
      .catch((err) => {
        console.error("Error al cargar opciones:", err);
        toast.error("No se pudieron cargar las sedes, pisos y zonas");
      })
      .finally(() => vivo && setCargando(false));

    return () => {
      vivo = false;
    };
  }, [isOpen, servicio]);

  const cambiar = (campo, valor) => {
    setFormData((prev) => ({ ...prev, [campo]: valor }));
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrores({ name: "Escribe el nombre del servicio." });
      document.getElementById(`${esNuevo ? "" : "edit-"}name`)?.focus();
      return;
    }

    // Vacío se manda como null: "sin dato", no un texto en blanco
    const datos = Object.fromEntries(
      Object.entries({ ...formData, name: formData.name.trim(), code: formData.code.trim() }).map(([campo, valor]) => [
        campo,
        valor === "" ? null : valor,
      ])
    );

    setEnviando(true);
    try {
      const res = esNuevo
        ? await httpService.post("/v1/servicios", { ...datos, is_active: true })
        : await httpService.put(`/v1/servicios/${servicio.id}`, datos);
      if (res.data.success) {
        toast.success(esNuevo ? "Servicio creado" : "Cambios guardados");
        onClose(true);
      } else {
        toast.error(res.data.message || "No se pudo guardar el servicio");
      }
    } catch (err) {
      console.error("Error al guardar servicio:", err);
      const deCampo = traducirErrores(err.response?.data?.errors);
      if (Object.keys(deCampo).length > 0) {
        setErrores(deCampo);
      } else {
        toast.error(err.response?.data?.message || "No se pudo guardar el servicio");
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ModalEva
      abierto={isOpen}
      onCerrar={() => onClose(false)}
      Icono={Building2}
      ancho="sm:max-w-[680px]"
      titulo={esNuevo ? "Nuevo servicio" : "Editar servicio"}
      descripcion={
        esNuevo
          ? "El grupo de habilitación define la prioridad de los tickets que se reporten aquí."
          : servicio?.name
      }
      onSubmit={handleSubmit}
      pie={
        <>
          <button type="button" onClick={() => onClose(false)} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={enviando || cargando} className={BOTON_PRIMARIO}>
            {enviando ? "Guardando…" : esNuevo ? "Crear servicio" : "Guardar cambios"}
          </button>
        </>
      }
    >
      {cargando ? (
        <div className="flex flex-col gap-4" aria-hidden="true">
          <div className="h-11 animate-pulse rounded-xl bg-[#F1F5F9]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#F1F5F9]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#F1F5F9]" />
        </div>
      ) : (
        <CamposServicio
          prefijo={esNuevo ? "" : "edit-"}
          formData={formData}
          options={options}
          onChange={cambiar}
          errores={errores}
        />
      )}
    </ModalEva>
  );
}
