"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Trash2, PowerOff } from "lucide-react";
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
import { esActivo } from "@/utils/servicios";

const enteros = new Intl.NumberFormat("es-CO");
const plural = (n, uno, varios) => `${enteros.format(n)} ${n === 1 ? uno : varios}`;

/**
 * El backend no deja borrar un servicio con equipos, usuarios o áreas activas.
 * Si ya se sabe que tiene equipos o usuarios, se dice antes de intentarlo y se ofrece desactivarlo.
 */
export default function UIModalEliminarServicio({ isOpen, onClose, servicio, onDesactivar }) {
  const [enviando, setEnviando] = useState(false);
  // Se conserva el último servicio para que el texto no desaparezca mientras se anima el cierre
  const [mostrado, setMostrado] = useState(servicio);
  useEffect(() => {
    if (servicio) setMostrado(servicio);
  }, [servicio]);

  const s = mostrado;
  const equipos = Number(s?.total_equipos) || 0;
  const usuarios = Number(s?.total_usuarios) || 0;
  const bloqueado = equipos > 0 || usuarios > 0;
  const vinculos = [
    equipos && plural(equipos, "equipo vinculado", "equipos vinculados"),
    usuarios && plural(usuarios, "usuario vinculado", "usuarios vinculados"),
  ]
    .filter(Boolean)
    .join(" y ");

  const eliminar = async () => {
    if (!s?.id) return;
    setEnviando(true);
    try {
      const res = await httpService.delete(`/v1/servicios/${s.id}`);
      if (res.data.success) {
        toast.success("Servicio eliminado");
        onClose(true);
      } else {
        toast.error(res.data.message || "No se pudo eliminar el servicio");
      }
    } catch (err) {
      console.error("Error al eliminar servicio:", err);
      toast.error(err.response?.data?.message || "No se pudo eliminar el servicio");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(abierto) => !abierto && onClose(false)}>
      <AlertDialogContent className="rounded-[20px] border-none shadow-2xl">
        <AlertDialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <div
              className={`rounded-[14px] p-3 ${bloqueado ? "bg-[#F1F5F9] text-[#334155]" : "bg-[#FEF3F2] text-[#B42318]"}`}
            >
              {bloqueado ? (
                <PowerOff className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Trash2 className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <AlertDialogTitle className="text-xl font-bold text-[#0F172A]">
              {bloqueado ? `${s?.name} no se puede eliminar` : `¿Eliminar ${s?.name}?`}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="leading-relaxed text-[#566375]">
            {bloqueado
              ? `Tiene ${vinculos}. Muévelos a otro servicio antes de eliminarlo, o desactívalo: deja de ofrecerse en registros nuevos y el historial se conserva.`
              : "Se borra de forma definitiva. Esta acción no se puede deshacer."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2 gap-3">
          <AlertDialogCancel className="h-11 rounded-xl border-[#DCE2E9] text-[#0F172A]">
            {bloqueado ? "Cerrar" : "Cancelar"}
          </AlertDialogCancel>
          {bloqueado
            ? onDesactivar &&
              esActivo(s) && (
                <button
                  type="button"
                  onClick={() => onDesactivar(s)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  <PowerOff className="h-4 w-4" aria-hidden="true" />
                  Desactivar servicio
                </button>
              )
            : (
              <button
                type="button"
                onClick={eliminar}
                disabled={enviando}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-[#D92D20] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B42318] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                {enviando ? "Eliminando…" : "Eliminar servicio"}
              </button>
            )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
