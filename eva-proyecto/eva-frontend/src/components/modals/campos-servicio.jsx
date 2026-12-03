"use client";

import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import SearchableSelect from "../ui/searchable-select";
import { Campo, ESTILO_CAMPO, ESTILO_AREA } from "./eva-modal";
import { formatoSede, formatoPiso, formatoZona, nombreGrupo, estiloNivel } from "@/utils/servicios";
import { cn } from "@/lib/utils";

/**
 * Campos del formulario de servicio, compartidos por el modal de crear y el de editar.
 * `prefijo` evita que los id de los <label> choquen cuando ambos modales existen a la vez.
 */

const ESTILO_SELECTOR = cn(
  ESTILO_CAMPO,
  "w-full justify-between data-[size=default]:h-11 data-[placeholder]:text-[#66727F] [&_svg]:text-[#566375]"
);

// El buscador de centros de costo trae su propio <input>; se le da el mismo aspecto desde afuera
const ESTILO_BUSCADOR = cn(
  "w-full [&_input]:h-11 [&_input]:rounded-xl [&_input]:border-[#DCE2E9] [&_input]:px-3.5 [&_input]:text-base [&_input]:shadow-none md:[&_input]:text-[15px]",
  "[&_input]:placeholder:text-[#66727F] [&_input:focus-visible]:border-[#2563EB] [&_input:focus-visible]:ring-2 [&_input:focus-visible]:ring-[#2563EB]/25"
);

// "N/R" en las listas de piso y zona significa "no registra"
const etiquetaPiso = (nombre) => formatoPiso(nombre) ?? "No registra";
const etiquetaZona = (nombre) => {
  const { zona, responsable } = formatoZona(nombre);
  if (!zona) return "No registra";
  return responsable ? `${zona} · ${responsable}` : zona;
};
const numeroDe = (nombre) => Number(/\d+/.exec(nombre ?? "")?.[0] ?? -1);

function Titulo({ children }) {
  return <h3 className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[#566375]">{children}</h3>;
}

/** Lo que implica el grupo elegido: es el porqué del plazo de los tickets. */
function EfectoDelGrupo({ grupo }) {
  if (!grupo) {
    return (
      <p className="rounded-xl bg-[#FFFAEB] px-3.5 py-3 text-[13px] leading-snug text-[#93370D]">
        Sin grupo, el servicio queda en criticidad <strong className="font-semibold">baja</strong>: sus tickets tienen
        24 horas para la primera respuesta.
      </p>
    );
  }
  const estilo = estiloNivel(grupo.criticidad);
  return (
    <div className="flex flex-col gap-1.5 rounded-xl bg-[#F8FAFC] px-3.5 py-3">
      <span className="flex flex-wrap items-center gap-2 text-[13px] text-[#334155]">
        <span
          className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold"
          style={{ background: estilo.fondo, color: estilo.color }}
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: estilo.punto }} aria-hidden="true" />
          Criticidad {estilo.nombre.toLowerCase()}
        </span>
        Primera respuesta en menos de {estilo.plazo}.
      </span>
      {grupo.ejemplos && <span className="text-[13px] text-[#566375]">Incluye: {grupo.ejemplos}.</span>}
    </div>
  );
}

export default function CamposServicio({ prefijo = "", formData, options, onChange, errores = {} }) {
  const p = (campo) => `${prefijo}${campo}`;
  const grupos = options.grupos_habilitacion || [];
  const grupoElegido = grupos.find((g) => g.grupo === formData.grupo_habilitacion);
  const pisos = [...(options.pisos || [])].sort((a, b) => numeroDe(a.name) - numeroDe(b.name));
  const zonas = [...(options.zonas || [])].sort((a, b) => numeroDe(a.name) - numeroDe(b.name));
  const nota = (campo) => (errores[campo] ? { "aria-invalid": true, "aria-describedby": `${p(campo)}-nota` } : {});

  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_180px]">
        <Campo id={p("name")} etiqueta="Nombre del servicio" error={errores.name}>
          <Input
            id={p("name")}
            value={formData.name}
            onChange={(e) => onChange("name", e.target.value)}
            placeholder="Por ejemplo: URGENCIAS ADULTOS"
            maxLength={255}
            autoFocus
            autoComplete="off"
            className={ESTILO_CAMPO}
            {...nota("name")}
          />
        </Campo>
        <Campo id={p("code")} etiqueta="Código" opcional error={errores.code}>
          <Input
            id={p("code")}
            value={formData.code}
            onChange={(e) => onChange("code", e.target.value)}
            placeholder="SERV-001"
            maxLength={50}
            autoComplete="off"
            className={ESTILO_CAMPO}
            {...nota("code")}
          />
        </Campo>
      </div>

      <section className="flex flex-col gap-3" aria-labelledby={p("titulo-clasificacion")}>
        <span id={p("titulo-clasificacion")}>
          <Titulo>Clasificación</Titulo>
        </span>
        <Campo id={p("grupo_habilitacion")} etiqueta="Grupo de habilitación" error={errores.grupo_habilitacion}>
          <Select
            value={formData.grupo_habilitacion || ""}
            onValueChange={(valor) => onChange("grupo_habilitacion", valor)}
          >
            <SelectTrigger id={p("grupo_habilitacion")} className={ESTILO_SELECTOR}>
              <SelectValue placeholder="Elige el grupo según la Resolución 3100" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {grupos.map((g) => (
                <SelectItem key={g.grupo} value={g.grupo} className="rounded-lg">
                  {nombreGrupo(g.grupo)}
                  <span className="text-xs text-[#566375]">· {estiloNivel(g.criticidad).nombre}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Campo>
        <EfectoDelGrupo grupo={grupoElegido} />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby={p("titulo-ubicacion")}>
        <span id={p("titulo-ubicacion")}>
          <Titulo>Ubicación</Titulo>
        </span>
        <div className="grid grid-cols-1 gap-x-4 gap-y-5 pb-2 sm:grid-cols-3">
          <Campo id={p("sede_id")} etiqueta="Sede">
            <Select value={formData.sede_id?.toString() || ""} onValueChange={(valor) => onChange("sede_id", valor)}>
              <SelectTrigger id={p("sede_id")} className={ESTILO_SELECTOR}>
                <SelectValue placeholder="Elegir sede" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {(options.sedes || []).map((s) => (
                  <SelectItem key={s.id} value={s.id.toString()} className="rounded-lg">
                    {formatoSede(s.name) ?? "No registra"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
          <Campo id={p("piso_id")} etiqueta="Piso">
            <Select value={formData.piso_id?.toString() || ""} onValueChange={(valor) => onChange("piso_id", valor)}>
              <SelectTrigger id={p("piso_id")} className={ESTILO_SELECTOR}>
                <SelectValue placeholder="Elegir piso" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {pisos.map((pi) => (
                  <SelectItem key={pi.id} value={pi.id.toString()} className="rounded-lg">
                    {etiquetaPiso(pi.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
          <Campo id={p("zona_id")} etiqueta="Zona">
            <Select value={formData.zona_id?.toString() || ""} onValueChange={(valor) => onChange("zona_id", valor)}>
              <SelectTrigger id={p("zona_id")} className={ESTILO_SELECTOR}>
                <SelectValue placeholder="Elegir zona" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {zonas.map((z) => (
                  <SelectItem key={z.id} value={z.id.toString()} className="rounded-lg">
                    {etiquetaZona(z.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        </div>
        <Campo id={p("centro_id")} etiqueta="Centro de costo" opcional>
          <SearchableSelect
            placeholder="Buscar por nombre o código…"
            options={options.centros || []}
            value={formData.centro_id}
            onValueChange={(valor) => onChange("centro_id", valor)}
            className={ESTILO_BUSCADOR}
          />
        </Campo>
      </section>

      <Campo id={p("description")} etiqueta="Descripción" opcional>
        <Textarea
          id={p("description")}
          value={formData.description}
          onChange={(e) => onChange("description", e.target.value)}
          placeholder="Qué atiende el servicio o cómo ubicarlo…"
          rows={3}
          className={ESTILO_AREA}
        />
      </Campo>
    </>
  );
}
