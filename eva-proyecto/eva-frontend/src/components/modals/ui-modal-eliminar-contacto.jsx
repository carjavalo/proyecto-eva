"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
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
 * Eliminar es lógico en el backend (status 0): deja de ofrecerse para elegir, pero los vínculos
 * con equipos no se borran. onSuccess(contacto) se llama después de eliminarlo.
 */
export default function UIModalEliminarContacto({ isOpen, onClose, contacto, onSuccess }) {
  const [enviando, setEnviando] = useState(false);
  // Se conserva el último contacto para que el texto no desaparezca mientras se anima el cierre
  const [mostrado, setMostrado] = useState(contacto);
  useEffect(() => {
    if (contacto) setMostrado(contacto);
  }, [contacto]);

  const c = mostrado;
  const equipos = Number(c?.total_equipos) || 0;

  const eliminar = async () => {
    if (!c?.id) return;
    setEnviando(true);
    try {
      const res = await httpService.delete(`/v1/contactos/${c.id}`);
      if (res.data.success) {
        toast.success(`${c.name} ya no aparece en contactos`);
        onSuccess?.(c);
        onClose();
      } else {
        toast.error(res.data.message || "No se pudo eliminar el contacto");
      }
    } catch (err) {
      console.error("Error al eliminar contacto:", err);
      toast.error(err.response?.data?.message || "No se pudo eliminar el contacto");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(abierto) => !abierto && onClose()}>
      <AlertDialogContent className="rounded-[20px] border-none shadow-2xl">
        <AlertDialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <div className="rounded-[14px] bg-[#FEF3F2] p-3 text-[#B42318]">
              <Trash2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <AlertDialogTitle className="break-words text-xl font-bold text-[#0F172A]">¿Eliminar {c?.name}?</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="leading-relaxed text-[#566375]">
            {equipos > 0
              ? `Tiene ${enteros.format(equipos)} ${equipos === 1 ? "equipo vinculado" : "equipos vinculados"}. Dejará de aparecer al elegir un contacto, pero esos vínculos no se borran.`
              : "Dejará de aparecer en la lista y al elegir un contacto."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2 gap-3">
          <AlertDialogCancel className="h-11 rounded-xl border-[#DCE2E9] text-[#0F172A]">Cancelar</AlertDialogCancel>
          <button
            type="button"
            onClick={eliminar}
            disabled={enviando}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#D92D20] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B42318] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            {enviando ? "Eliminando…" : "Eliminar contacto"}
          </button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
