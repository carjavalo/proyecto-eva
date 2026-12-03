"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Trash2, Archive } from "lucide-react";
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
const BOTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors duration-150 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]";
const contar = (n, uno, varios) => `${enteros.format(n)} ${n === 1 ? uno : varios}`;

/**
 * Eliminar una empresa (`tipo` "empresa") o un proveedor de preventivos ("proveedor").
 * `registro`: { id, name, activa, n1 (tickets o preventivos), usuariosRegistrados }.
 * Si tiene historial no se puede eliminar: se ofrece desactivarlo con onDesactivar(registro).
 * onSuccess(registro) se llama después de eliminarlo.
 */
export default function UIModalEliminarEmpresaMto({ isOpen, onClose, tipo = "empresa", registro, onSuccess, onDesactivar }) {
  const [enviando, setEnviando] = useState(false);
  // Se conserva el último registro para que el texto no cambie mientras se anima el cierre
  const [mostrado, setMostrado] = useState(registro);
  useEffect(() => {
    if (registro) setMostrado(registro);
  }, [registro]);

  const r = mostrado;
  const esEmpresa = tipo === "empresa";
  const n1 = Number(r?.n1) || 0;
  const usuarios = esEmpresa ? Number(r?.usuariosRegistrados) || 0 : 0;
  const bloqueado = n1 > 0 || usuarios > 0;
  const la = esEmpresa ? "la" : "lo";

  const historial = esEmpresa
    ? [n1 > 0 && contar(n1, "ticket", "tickets"), usuarios > 0 && contar(usuarios, "usuario", "usuarios")].filter(Boolean).join(" y ")
    : contar(n1, "preventivo registrado", "preventivos registrados");

  let descripcion;
  if (!bloqueado) {
    descripcion = esEmpresa
      ? "No tiene tickets ni usuarios. Se borra de forma definitiva y deja de ofrecerse en los formularios."
      : "No tiene preventivos registrados. Se borra de forma definitiva y deja de ofrecerse al registrar un preventivo.";
  } else if (r?.activa) {
    descripcion = `Tiene ${historial}. Si ya no trabaja con el hospital, desactíva${la}: deja de ofrecerse en los formularios y su historial se conserva.`;
  } else {
    descripcion = `Tiene ${historial}. Ya está ${esEmpresa ? "inactiva" : "inactivo"}, así que no se ofrece en los formularios y su historial se conserva.`;
  }

  const eliminar = async () => {
    if (!r?.id) return;
    setEnviando(true);
    try {
      const url = esEmpresa ? `/v1/empresas/${r.id}` : `/v1/proveedores-mantenimiento/${r.id}`;
      const res = await httpService.delete(url);
      if (res.data.success) {
        toast.success(`Se eliminó ${r.name}`);
        onSuccess?.(r);
        onClose();
      } else {
        toast.error(res.data.message || "No se pudo eliminar");
      }
    } catch (err) {
      console.error(`Error al eliminar ${tipo}:`, err);
      toast.error(err.response?.data?.message || "No se pudo eliminar");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(abierto) => !abierto && onClose()}>
      <AlertDialogContent className="rounded-[20px] border-none shadow-2xl">
        <AlertDialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <div className={`rounded-[14px] p-3 ${bloqueado ? "bg-[#F1F5F9] text-[#334155]" : "bg-[#FEF3F2] text-[#B42318]"}`}>
              {bloqueado ? <Archive className="h-6 w-6" aria-hidden="true" /> : <Trash2 className="h-6 w-6" aria-hidden="true" />}
            </div>
            <AlertDialogTitle className="text-xl font-bold text-[#0F172A]">
              {bloqueado ? `${r?.name} no se puede eliminar` : `¿Eliminar ${r?.name}?`}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="leading-relaxed text-[#566375]">{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2 gap-3">
          <AlertDialogCancel className="h-11 rounded-xl border-[#DCE2E9] text-[#0F172A]">
            {bloqueado ? "Cerrar" : "Cancelar"}
          </AlertDialogCancel>
          {bloqueado ? (
            r?.activa && (
              <button
                type="button"
                onClick={() => {
                  onDesactivar?.(r);
                  onClose();
                }}
                className={`${BOTON} bg-[#0F172A] text-white hover:bg-[#1E293B]`}
              >
                {esEmpresa ? "Desactivarla" : "Desactivarlo"}
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={eliminar}
              disabled={enviando}
              className={`${BOTON} bg-[#D92D20] text-white hover:bg-[#B42318]`}
            >
              {enviando ? "Eliminando…" : esEmpresa ? "Eliminar empresa" : "Eliminar proveedor"}
            </button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
