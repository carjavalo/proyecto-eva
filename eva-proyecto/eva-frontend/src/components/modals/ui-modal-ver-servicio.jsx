"use client";

import { Building2, Pencil } from "lucide-react";
import { ModalEva, Dato, BOTON_PRIMARIO, BOTON_SECUNDARIO } from "./eva-modal";
import {
  formatoSede,
  formatoPiso,
  formatoZona,
  nombreGrupo,
  nivelDe,
  estiloNivel,
  esActivo,
} from "@/utils/servicios";

const enteros = new Intl.NumberFormat("es-CO");

function Vacio({ children = "No registra" }) {
  return <span className="text-[#66727F]">{children}</span>;
}

export default function UIModalVerServicio({ isOpen, onClose, servicio, onEdit }) {
  if (!servicio) return null;

  const nivel = nivelDe(servicio);
  const estilo = estiloNivel(nivel);
  const activo = esActivo(servicio);
  const grupo = nombreGrupo(servicio.grupo_habilitacion);
  const { zona, responsable } = formatoZona(servicio.zona_nombre);
  const equipos = Number(servicio.total_equipos) || 0;
  const usuarios = Number(servicio.total_usuarios) || 0;

  return (
    <ModalEva
      abierto={isOpen}
      onCerrar={onClose}
      Icono={Building2}
      ancho="sm:max-w-[620px]"
      titulo={servicio.name || "Servicio"}
      descripcion={
        <span className="inline-flex flex-wrap items-center gap-2">
          <span className="tabular-nums">{servicio.code ? `Código ${servicio.code}` : "Sin código"}</span>
          <span
            className={`inline-flex h-[22px] items-center rounded-full px-2 text-xs font-semibold ${
              activo ? "bg-[#ECFDF3] text-[#067647]" : "bg-[#F2F4F7] text-[#475467]"
            }`}
          >
            {activo ? "Activo" : "Inactivo"}
          </span>
        </span>
      }
      onSubmit={(e) => {
        e.preventDefault();
        onClose();
      }}
      pie={
        <>
          <button type="button" onClick={onClose} className={BOTON_SECUNDARIO}>
            Cerrar
          </button>
          {onEdit && (
            <button type="button" onClick={() => onEdit(servicio)} className={BOTON_PRIMARIO}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Editar
            </button>
          )}
        </>
      }
    >
      {/* La criticidad va primero: decide el plazo de los tickets del servicio */}
      <div className="flex flex-col gap-2 rounded-2xl bg-[#F8FAFC] p-4">
        <span className="flex flex-wrap items-center gap-2 text-sm text-[#334155]">
          <span
            className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold"
            style={{ background: estilo.fondo, color: estilo.color }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: estilo.punto }} aria-hidden="true" />
            Criticidad {estilo.nombre.toLowerCase()}
          </span>
          Primera respuesta en menos de {estilo.plazo}.
        </span>
        <span className={`text-[13px] ${grupo ? "text-[#566375]" : "text-[#B54708]"}`}>
          {grupo ? `Grupo de habilitación: ${grupo}` : "Sin grupo de habilitación: edítalo para asignarle uno."}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
        <Dato etiqueta="Sede">{formatoSede(servicio.sede_nombre) ?? <Vacio />}</Dato>
        <Dato etiqueta="Piso">{formatoPiso(servicio.piso_nombre) ?? <Vacio />}</Dato>
        <Dato etiqueta="Zona">
          {zona ? (
            <>
              {zona}
              {responsable && <span className="block text-[13px] text-[#566375]">{responsable}</span>}
            </>
          ) : (
            <Vacio />
          )}
        </Dato>
        <Dato etiqueta="Centro de costo" className="col-span-2 sm:col-span-3">
          {servicio.centro_nombre || <Vacio />}
        </Dato>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[#E6EAEF] px-4 py-3">
          <p className="text-2xl font-bold leading-none tabular-nums">{enteros.format(equipos)}</p>
          <p className="mt-1.5 text-[13px] text-[#566375]">{equipos === 1 ? "equipo registrado" : "equipos registrados"}</p>
        </div>
        <div className="rounded-2xl border border-[#E6EAEF] px-4 py-3">
          <p className="text-2xl font-bold leading-none tabular-nums">{enteros.format(usuarios)}</p>
          <p className="mt-1.5 text-[13px] text-[#566375]">{usuarios === 1 ? "usuario vinculado" : "usuarios vinculados"}</p>
        </div>
      </div>

      {servicio.description && (
        <Dato etiqueta="Descripción">
          <p className="whitespace-pre-line leading-relaxed text-[#334155]">{servicio.description}</p>
        </Dato>
      )}
    </ModalEva>
  );
}
