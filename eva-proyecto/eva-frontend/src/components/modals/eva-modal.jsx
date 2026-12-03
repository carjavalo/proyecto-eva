// Piezas comunes de los formularios de Configuración (Materiales, Categorías, …):
// mismo encabezado, mismos campos y mismo pie para que todos los módulos se vean igual.
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const ENFOQUE = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]";

export const ESTILO_CAMPO = cn(
  "h-11 rounded-xl border-[#DCE2E9] bg-white px-3.5 text-base text-[#0F172A] shadow-none md:text-[15px]",
  "placeholder:text-[#66727F] focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/25",
  "aria-invalid:border-[#F04438] aria-invalid:ring-2 aria-invalid:ring-[#F04438]/15"
);

export const ESTILO_AREA = cn(
  ESTILO_CAMPO,
  "h-auto min-h-[96px] resize-none py-2.5 leading-normal [field-sizing:content]"
);

export const BOTON_PRIMARIO = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-[18px] text-[15px] font-semibold text-white",
  "shadow-[0_1px_2px_rgba(15,23,42,0.12),0_4px_12px_rgba(37,99,235,0.18)] transition-colors duration-150 hover:bg-[#1D4ED8]",
  "disabled:cursor-not-allowed disabled:opacity-60",
  ENFOQUE
);

export const BOTON_SECUNDARIO = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#DCE2E9] bg-white px-4 text-[15px] font-semibold text-[#0F172A]",
  "transition-colors duration-150 hover:border-[#CBD3DC] hover:bg-[#F1F5F9]",
  ENFOQUE
);

/**
 * Marco del formulario: encabezado con ícono, cuerpo con scroll propio y pie fijo con las acciones.
 * Se envía con Enter desde cualquier campo porque todo va dentro de un <form>.
 */
export function ModalEva({ abierto, onCerrar, Icono, titulo, descripcion, onSubmit, pie, children, ancho = "sm:max-w-[560px]" }) {
  return (
    <Dialog open={abierto} onOpenChange={(valor) => !valor && onCerrar()}>
      {/* data-eva-modal: lo deja fuera de los ajustes viejos para tablet (styles/tablet-optimizations.css) */}
      <DialogContent
        data-eva-modal=""
        showCloseButton={false}
        className={cn(
          "flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-[20px] border-none bg-white p-0 text-[#0F172A] shadow-[0_24px_64px_rgba(15,23,42,0.18)]",
          ancho
        )}
      >
        <div className="flex items-start gap-4 px-6 pb-5 pt-6">
          {Icono && (
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-[14px] bg-[#F1F5F9] text-[#334155]">
              <Icono className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
            <DialogTitle className="break-words text-xl font-bold leading-tight tracking-[-0.01em] text-[#0F172A]">
              {titulo}
            </DialogTitle>
            <DialogDescription className="text-sm leading-normal text-[#566375]">{descripcion}</DialogDescription>
          </div>
          <DialogClose
            className={cn(
              "inline-flex h-9 w-9 flex-none items-center justify-center rounded-[10px] text-[#566375] transition-colors duration-150 hover:bg-[#F1F5F9] hover:text-[#0F172A]",
              ENFOQUE
            )}
          >
            <X className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="sr-only">Cerrar</span>
          </DialogClose>
        </div>

        <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 pb-6 pt-1">{children}</div>
          <div className="flex flex-col-reverse gap-3 border-t border-[#EEF1F4] bg-[#F8FAFC] px-6 py-4 sm:flex-row sm:justify-end">
            {pie}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Etiqueta + control + ayuda o error. El control recibe aria-describedby con el id del texto de abajo. */
export function Campo({ id, etiqueta, opcional, ayuda, error, children, className }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-[#0F172A]">
        {etiqueta}
        {opcional && <span className="font-normal text-[#566375]"> (opcional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-nota`} className="text-[13px] leading-snug text-[#B42318]">
          {error}
        </p>
      ) : (
        ayuda && (
          <div id={`${id}-nota`} className="text-[13px] leading-snug text-[#566375]">
            {ayuda}
          </div>
        )
      )}
    </div>
  );
}

/** Dato de solo lectura para el modo "Ver detalle". */
export function Dato({ etiqueta, children, className }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-xs font-semibold text-[#566375]">{etiqueta}</span>
      <div className="text-[15px] text-[#0F172A]">{children}</div>
    </div>
  );
}
