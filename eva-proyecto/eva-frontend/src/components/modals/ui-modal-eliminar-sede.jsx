"use client";

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Trash2, Building2 } from "lucide-react";
import httpService from "../../services/httpService";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { formatoSede } from "@/utils/servicios";

const enteros = new Intl.NumberFormat("es-CO");
const BOTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors duration-150 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]";

/**
 * El backend no deja borrar una sede con servicios. Si los tiene, se dice antes de intentarlo
 * y se ofrece ir a sus servicios. onSuccess(sede) se llama después de eliminarla.
 */
export default function UIModalEliminarSede({ isOpen, onClose, sede, onSuccess }) {
  const [enviando, setEnviando] = useState(false);
  // Se conserva la última sede para que el texto no desaparezca mientras se anima el cierre
  const [mostrada, setMostrada] = useState(sede);
  useEffect(() => {
    if (sede) setMostrada(sede);
  }, [sede]);

  const s = mostrada;
  const nombre = formatoSede(s?.name) ?? s?.name;
  const servicios = Number(s?.total_servicios) || 0;
  const bloqueada = servicios > 0;

  const eliminar = async () => {
    if (!s?.id) return;
    setEnviando(true);
    try {
      const res = await httpService.delete(`/v1/sedes/${s.id}`);
      if (res.data.success) {
        toast.success(`Se eliminó ${nombre}`);
        onSuccess?.(s);
        onClose();
      } else {
        toast.error(res.data.message || "No se pudo eliminar la sede");
      }
    } catch (err) {
      console.error("Error al eliminar sede:", err);
      toast.error(err.response?.data?.message || "No se pudo eliminar la sede");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(abierto) => !abierto && onClose()}>
      <AlertDialogContent className="rounded-[20px] border-none shadow-2xl">
        <AlertDialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <div
              className={`rounded-[14px] p-3 ${bloqueada ? "bg-[#F1F5F9] text-[#334155]" : "bg-[#FEF3F2] text-[#B42318]"}`}
            >
              {bloqueada ? (
                <Building2 className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Trash2 className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <AlertDialogTitle className="text-xl font-bold text-[#0F172A]">
              {bloqueada ? `${nombre} no se puede eliminar` : `¿Eliminar ${nombre}?`}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="leading-relaxed text-[#566375]">
            {bloqueada
              ? `Tiene ${enteros.format(servicios)} ${servicios === 1 ? "servicio" : "servicios"}. Pásalos a otra sede desde Servicios y después podrás eliminarla.`
              : "No tiene servicios. Se borra de forma definitiva y deja de aparecer al crear o editar un servicio."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2 gap-3">
          <AlertDialogCancel className="h-11 rounded-xl border-[#DCE2E9] text-[#0F172A]">
            {bloqueada ? "Cerrar" : "Cancelar"}
          </AlertDialogCancel>
          {bloqueada ? (
            <Link
              to={`/config/servicios?sede=${encodeURIComponent(s?.name ?? "")}`}
              onClick={onClose}
              className={`${BOTON} bg-[#0F172A] text-white hover:bg-[#1E293B]`}
            >
              Ver sus servicios
            </Link>
          ) : (
            <button
              type="button"
              onClick={eliminar}
              disabled={enviando}
              className={`${BOTON} bg-[#D92D20] text-white hover:bg-[#B42318]`}
            >
              {enviando ? "Eliminando…" : "Eliminar sede"}
            </button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
