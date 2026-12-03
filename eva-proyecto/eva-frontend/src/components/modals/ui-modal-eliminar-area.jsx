"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Trash2, Boxes } from "lucide-react";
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

const enteros = new Intl.NumberFormat("es-CO");

/**
 * El backend no deja borrar un área con equipos. Si ya se sabe que los tiene, se dice antes de intentarlo.
 * onSuccess() se llama después de eliminarla.
 */
export default function UIModalEliminarArea({ isOpen, onClose, area, onSuccess }) {
  const [enviando, setEnviando] = useState(false);
  // Se conserva la última área para que el texto no desaparezca mientras se anima el cierre
  const [mostrada, setMostrada] = useState(area);
  useEffect(() => {
    if (area) setMostrada(area);
  }, [area]);

  const a = mostrada;
  const equipos = Number(a?.total_equipos) || 0;
  const bloqueada = equipos > 0;

  const eliminar = async () => {
    if (!a?.id) return;
    setEnviando(true);
    try {
      const res = await httpService.delete(`/v1/areas/${a.id}`);
      if (res.data.success) {
        toast.success(`Área ${a.name} eliminada`);
        onSuccess?.(a);
        onClose();
      } else {
        toast.error(res.data.message || "No se pudo eliminar el área");
      }
    } catch (err) {
      console.error("Error al eliminar área:", err);
      toast.error(err.response?.data?.message || "No se pudo eliminar el área");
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
                <Boxes className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Trash2 className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <AlertDialogTitle className="text-xl font-bold text-[#0F172A]">
              {bloqueada ? `${a?.name} no se puede eliminar` : `¿Eliminar ${a?.name}?`}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="leading-relaxed text-[#566375]">
            {bloqueada
              ? `Tiene ${enteros.format(equipos)} ${equipos === 1 ? "equipo" : "equipos"}. Pásalos a otra área desde Equipos y después podrás eliminarla.`
              : `Se borra de ${a?.servicio_nombre ?? "su servicio"} de forma definitiva. Esta acción no se puede deshacer.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2 gap-3">
          <AlertDialogCancel className="h-11 rounded-xl border-[#DCE2E9] text-[#0F172A]">
            {bloqueada ? "Entendido" : "Cancelar"}
          </AlertDialogCancel>
          {!bloqueada && (
            <button
              type="button"
              onClick={eliminar}
              disabled={enviando}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#D92D20] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B42318] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              {enviando ? "Eliminando…" : "Eliminar área"}
            </button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
