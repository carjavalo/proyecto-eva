"use client";

import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, MapPin, Ellipsis, ArrowRight, RotateCw } from "lucide-react";
import httpService from "../services/httpService";
import { cachedGet, invalidateConfigCache } from "../services/configDataCache";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import UIModalSedes from "@/components/modals/ui-modal-sedes";
import UIModalEliminarSede from "@/components/modals/ui-modal-eliminar-sede";
import { ESTILO_CAMPO, BOTON_PRIMARIO, BOTON_SECUNDARIO, ENFOQUE } from "@/components/modals/eva-modal";
import { formatoSede, estiloNivel } from "@/utils/servicios";
import { cn } from "@/lib/utils";

/**
 * Sedes (propuesta SE1): una tarjeta por sede con lo que depende de ella —servicios, áreas,
 * equipos, usuarios, tickets sin cerrar y servicios por criticidad—. El nombre se cambia en la tarjeta.
 */

const enteros = new Intl.NumberFormat("es-CO");
const plural = (n, uno, varios) => `${enteros.format(n)} ${n === 1 ? uno : varios}`;
const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
const num = (valor) => Number(valor) || 0;
const nombreDe = (sede) => formatoSede(sede.name) ?? sede.name;

function Dato({ etiqueta, valor, borde }) {
  return (
    // justify-between: si la etiqueta ocupa dos líneas, las cifras siguen alineadas abajo
    <div className={cn("flex min-w-0 flex-col justify-between gap-0.5 px-5 py-3.5", borde && "border-l border-[#EEF1F4]")}>
      <dt className="text-xs font-semibold text-[#566375]">{etiqueta}</dt>
      <dd className={cn("text-[22px] font-bold tabular-nums tracking-[-0.01em]", valor ? "text-[#0F172A]" : "text-[#66727F]")}>
        {enteros.format(valor)}
      </dd>
    </div>
  );
}

/** Barra y leyenda de servicios por criticidad, con los colores de la prioridad de tickets. */
function Criticidad({ sede }) {
  const niveles = [1, 2, 3, 4].map((n) => ({ ...estiloNivel(n), cantidad: num(sede[`servicios_criticidad_${n}`]) }));
  const total = niveles.reduce((suma, n) => suma + n.cantidad, 0);
  if (!total) return <p className="text-[13px] text-[#66727F]">Aún no tiene servicios.</p>;
  return (
    <>
      <div
        role="img"
        aria-label={niveles.map((n) => `Criticidad ${n.nombre.toLowerCase()}: ${n.cantidad}`).join(", ")}
        className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-[#EEF1F4]"
      >
        {niveles.map(
          (n) =>
            n.cantidad > 0 && (
              <span key={n.nombre} className="block h-full" style={{ width: `${(n.cantidad / total) * 100}%`, background: n.punto }} />
            )
        )}
      </div>
      <div className="flex flex-wrap gap-x-3.5 gap-y-1.5" aria-hidden="true">
        {niveles.map((n) => (
          <span key={n.nombre} className="inline-flex items-center gap-1.5 text-[13px] text-[#475467]">
            <span className="h-2 w-2 rounded-full" style={{ background: n.punto }} />
            {n.nombre}
            <strong className="font-bold tabular-nums text-[#0F172A]">{n.cantidad}</strong>
          </span>
        ))}
      </div>
    </>
  );
}

/** Cambio de nombre dentro de la tarjeta. Enter guarda y Escape cancela. */
function Renombrar({ sede, sedes, onGuardada, onCancelar }) {
  const [nombre, setNombre] = useState(sede.name ?? "");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const campo = useRef(null);
  const servicios = num(sede.total_servicios);
  const idCampo = `sede-${sede.id}-nombre`;

  const guardar = async (e) => {
    e.preventDefault();
    const limpio = nombre.trim().replace(/\s+/g, " ");
    if (!limpio) {
      setError("Escribe el nombre de la sede.");
      return campo.current?.focus();
    }
    if (limpio === sede.name) return onCancelar();
    if (sedes.some((s) => s.id !== sede.id && normalizar(s.name) === normalizar(limpio))) {
      setError("Ya hay una sede con ese nombre.");
      return campo.current?.focus();
    }
    setEnviando(true);
    try {
      const res = await httpService.put(`/v1/sedes/${sede.id}`, { name: limpio });
      if (!res.data.success) throw new Error(res.data.message);
      toast.success("Nombre actualizado");
      onGuardada(res.data.data ?? { ...sede, name: limpio });
    } catch (err) {
      console.error("Error al cambiar el nombre de la sede:", err);
      const mensaje = err.response?.data?.errors?.name?.[0];
      if (mensaje) {
        setError(mensaje);
        campo.current?.focus();
      } else {
        toast.error(err.response?.data?.message || "No se pudo cambiar el nombre");
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={guardar} onKeyDown={(e) => e.key === "Escape" && onCancelar()} noValidate className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-[13px] font-semibold text-[#0F172A]">
        Nombre de la sede
      </label>
      <Input
        ref={campo}
        id={idCampo}
        value={nombre}
        onChange={(e) => {
          setNombre(e.target.value);
          setError("");
        }}
        maxLength={100}
        autoFocus
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={`${idCampo}-nota`}
        className={cn(ESTILO_CAMPO, "h-[42px]")}
      />
      <p id={`${idCampo}-nota`} className={cn("text-[13px]", error ? "text-[#B42318]" : "text-[#566375]")}>
        {error || (servicios ? `Lo usan ${plural(servicios, "servicio", "servicios")}; el cambio se ve en todos.` : "Aún no la usa ningún servicio.")}
      </p>
      <div className="mt-1 flex gap-2">
        <button type="submit" disabled={enviando} className={cn(BOTON_PRIMARIO, "h-[38px] px-3.5 text-sm")}>
          {enviando ? "Guardando…" : "Guardar"}
        </button>
        <button type="button" onClick={onCancelar} className={cn(BOTON_SECUNDARIO, "h-[38px] px-3 text-sm")}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function TarjetaSede({ sede, sedes, editando, onEditar, onCancelar, onGuardada, onEliminar }) {
  const nombre = nombreDe(sede);
  const servicios = num(sede.total_servicios);
  return (
    <article className="flex flex-col overflow-hidden rounded-[18px] border border-[#E6EAEF] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)] transition-colors duration-150 hover:border-[#D5DCE4]">
      <div className="flex flex-col gap-1.5 px-5 pb-4 pt-5">
        {editando ? (
          <Renombrar sede={sede} sedes={sedes} onGuardada={onGuardada} onCancelar={onCancelar} />
        ) : (
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="break-words text-xl font-bold leading-tight tracking-[-0.01em]">{nombre}</h2>
              <span className="text-sm tabular-nums text-[#566375]">
                {plural(servicios, "servicio", "servicios")} · {plural(num(sede.total_areas), "área", "áreas")}
              </span>
            </div>
            <div className="flex flex-none gap-0.5">
              <button
                type="button"
                onClick={onEditar}
                aria-label={`Cambiar el nombre de ${nombre}`}
                title="Cambiar nombre"
                className={cn(
                  "inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] text-[#566375] transition-colors duration-150 hover:bg-[#EEF2F6] hover:text-[#0F172A]",
                  ENFOQUE
                )}
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
              {/* modal={false}: al abrir un diálogo desde el menú, Radix no deja la página sin clics */}
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Más acciones para ${nombre}`}
                    className={cn(
                      "inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] text-[#566375] transition-colors duration-150 hover:bg-[#EEF2F6] hover:text-[#0F172A]",
                      ENFOQUE
                    )}
                  >
                    <Ellipsis className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-[180px] rounded-xl">
                  <DropdownMenuItem onSelect={onEditar} className="gap-2 rounded-lg">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Cambiar nombre
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={onEliminar}
                    className="gap-2 rounded-lg text-[#B42318] focus:bg-[#FEF3F2] focus:text-[#B42318]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Eliminar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        )}
      </div>

      <dl className="grid grid-cols-3 border-y border-[#EEF1F4]">
        <Dato etiqueta="Equipos" valor={num(sede.total_equipos)} />
        <Dato etiqueta="Usuarios" valor={num(sede.total_usuarios)} borde />
        <Dato etiqueta="Tickets sin cerrar" valor={num(sede.tickets_sin_cerrar)} borde />
      </dl>

      <div className="flex flex-col gap-2.5 px-5 py-4">
        <span className="text-[13px] font-semibold text-[#334155]">Servicios por criticidad</span>
        <Criticidad sede={sede} />
      </div>

      <div className="mt-auto flex items-center border-t border-[#EEF1F4] bg-[#FAFBFC] px-5 py-3">
        {servicios > 0 ? (
          <Link
            to={`/config/servicios?sede=${encodeURIComponent(sede.name)}`}
            className={cn("inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-[#1D4ED8] transition-colors duration-150 hover:text-[#1E40AF]", ENFOQUE)}
          >
            Ver sus {enteros.format(servicios)} servicios
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <span className="text-sm text-[#66727F]">Elígela al crear o editar un servicio.</span>
        )}
      </div>
    </article>
  );
}

export default function VistaSedes() {
  const [sedes, setSedes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [fallo, setFallo] = useState(false);
  const [editando, setEditando] = useState(null);
  const [modalNueva, setModalNueva] = useState(false);
  // La sede se conserva mientras el diálogo se anima al cerrar
  const [eliminando, setEliminando] = useState(null);
  const [confirmarAbierto, setConfirmarAbierto] = useState(false);

  const cargar = async ({ fresco = false } = {}) => {
    if (fresco) invalidateConfigCache("/v1/sedes");
    setCargando(true);
    setFallo(false);
    try {
      const res = await cachedGet("/v1/sedes", { per_page: 100, sort_by: "id", sort_order: "asc" });
      if (!res?.success) throw new Error(res?.message || "Respuesta sin éxito");
      setSedes(res.data?.data ?? res.data ?? []);
    } catch (error) {
      console.error("Error al cargar sedes:", error);
      setFallo(true);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const reemplazar = (sede) => {
    invalidateConfigCache("/v1/sedes");
    setSedes((prev) => (prev.some((s) => s.id === sede.id) ? prev.map((s) => (s.id === sede.id ? sede : s)) : [...prev, sede]));
  };

  return (
    <div className="min-h-screen bg-[#F1F4F6] px-4 pb-16 pt-8 text-[#0F172A] md:px-8">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex min-w-0 flex-[1_1_480px] items-start gap-4">
            <div className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] border border-[#E3E8EE] bg-white text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
              <MapPin className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em]">Sedes</h1>
              <p className="max-w-[66ch] text-[15px] leading-normal text-[#566375]">
                Cada sede agrupa servicios, áreas y equipos. Los servicios eligen su sede; aquí ves cuánto depende de cada una.
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setModalNueva(true)} className={BOTON_PRIMARIO}>
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
            Nueva sede
          </button>
        </header>

        {fallo && sedes.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 rounded-[18px] border border-[#E6EAEF] bg-white px-6 py-12 text-center">
            <p className="text-base font-semibold">No se pudieron cargar las sedes</p>
            <p className="max-w-[52ch] text-sm leading-normal text-[#566375]">Revisa la conexión con el servidor e inténtalo de nuevo.</p>
            <button type="button" onClick={() => cargar({ fresco: true })} disabled={cargando} className={cn(BOTON_SECUNDARIO, "mt-1.5 h-9 px-3.5 text-sm")}>
              <RotateCw className={cn("h-4 w-4", cargando && "animate-spin")} aria-hidden="true" />
              Reintentar
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy={cargando}>
            {cargando && sedes.length === 0
              ? Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="flex animate-pulse flex-col gap-4 rounded-[18px] border border-[#E6EAEF] bg-white p-5" aria-hidden="true">
                    <div className="h-5 w-40 rounded bg-[#E9EDF2]" />
                    <div className="h-4 w-32 rounded bg-[#F1F5F9]" />
                    <div className="h-14 rounded-xl bg-[#F1F5F9]" />
                    <div className="h-2.5 rounded-full bg-[#F1F5F9]" />
                  </div>
                ))
              : sedes.map((sede) => (
                  <TarjetaSede
                    key={sede.id}
                    sede={sede}
                    sedes={sedes}
                    editando={editando === sede.id}
                    onEditar={() => setEditando(sede.id)}
                    onCancelar={() => setEditando(null)}
                    onGuardada={(guardada) => {
                      reemplazar(guardada);
                      setEditando(null);
                    }}
                    onEliminar={() => {
                      setEliminando(sede);
                      setConfirmarAbierto(true);
                    }}
                  />
                ))}
          </div>
        )}
      </div>

      <UIModalSedes
        isOpen={modalNueva}
        sedes={sedes}
        onClose={(creada) => {
          setModalNueva(false);
          if (creada === true) cargar({ fresco: true });
          else if (creada) reemplazar(creada);
        }}
      />
      <UIModalEliminarSede
        isOpen={confirmarAbierto}
        sede={eliminando}
        onClose={() => setConfirmarAbierto(false)}
        onSuccess={(borrada) => {
          invalidateConfigCache("/v1/sedes");
          setSedes((prev) => prev.filter((s) => s.id !== borrada.id));
        }}
      />
    </div>
  );
}
