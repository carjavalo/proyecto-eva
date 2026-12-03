"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { LayoutPanelTop } from "lucide-react";
import httpService from "../../services/httpService";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import SearchableSelect from "../ui/searchable-select";
import { ModalEva, Campo, ESTILO_CAMPO, BOTON_PRIMARIO, BOTON_SECUNDARIO } from "./eva-modal";
import { formatoSede, formatoPiso, nivelDe, estiloNivel } from "@/utils/servicios";
import { cn } from "@/lib/utils";

const SIN_PISO = "ninguno";
const enteros = new Intl.NumberFormat("es-CO");

const ESTILO_SELECTOR = cn(
  ESTILO_CAMPO,
  "w-full justify-between data-[size=default]:h-11 data-[placeholder]:text-[#66727F] [&_svg]:text-[#566375]"
);

// El buscador de servicios trae su propio <input>; se le da el mismo aspecto desde afuera
const ESTILO_BUSCADOR = cn(
  "w-full [&_input]:h-11 [&_input]:rounded-xl [&_input]:border-[#DCE2E9] [&_input]:px-3.5 [&_input]:text-base [&_input]:shadow-none md:[&_input]:text-[15px]",
  "[&_input]:placeholder:text-[#66727F] [&_input:focus-visible]:border-[#2563EB] [&_input:focus-visible]:ring-2 [&_input:focus-visible]:ring-[#2563EB]/25"
);

const numeroDe = (nombre) => Number(/\d+/.exec(nombre ?? "")?.[0] ?? 0);

// "N/R" y 0 son "sin piso" en la base
const pisoInicial = (area, pisos) => {
  const piso = pisos.find((p) => String(p.id) === String(area?.piso_id));
  return piso && formatoPiso(piso.name) ? String(piso.id) : SIN_PISO;
};

// Los 422 de Laravel vienen en inglés salvo el de nombre repetido, que ya viene explicado
const traducirErrores = (errores = {}) => {
  const salida = {};
  if (errores.name) {
    const mensaje = errores.name[0] || "";
    salida.name = mensaje.startsWith("Ya existe") ? mensaje : "Revisa el nombre: es obligatorio y admite hasta 100 caracteres.";
  }
  if (errores.servicio_id) salida.servicio_id = "Elige un servicio de la lista.";
  if (errores.piso_id) salida.piso_id = "Elige un piso de la lista.";
  return salida;
};

/** Lo que el área hereda del servicio elegido: sede y criticidad (plazo de los tickets). */
function HerenciaDelServicio({ servicio }) {
  if (!servicio) return null;
  const estilo = estiloNivel(nivelDe(servicio));
  const sede = formatoSede(servicio.sede_nombre);
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-[#334155]">
      <span
        className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold"
        style={{ background: estilo.fondo, color: estilo.color }}
      >
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: estilo.punto }} aria-hidden="true" />
        Criticidad {estilo.nombre.toLowerCase()}
      </span>
      <span>
        Responder en {estilo.plazo}
        {sede && ` · ${sede}`}
      </span>
    </p>
  );
}

/**
 * Crear (sin `area`) o editar (con `area`). En crear, `servicioInicial` deja elegido el servicio que se estaba viendo.
 * onClose(areaGuardada) al guardar; onClose(null) al cancelar.
 */
export default function UIModalArea({ isOpen, onClose, area = null, servicios = [], pisos = [], servicioInicial = null }) {
  const esNueva = !area;
  const p = esNueva ? "area-" : "edit-area-";
  const [nombre, setNombre] = useState("");
  const [servicioId, setServicioId] = useState("");
  const [pisoId, setPisoId] = useState(SIN_PISO);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrores({});
    setEnviando(false);
    setNombre(area?.name ?? "");
    setServicioId(String(area?.servicio_id ?? servicioInicial ?? ""));
    setPisoId(pisoInicial(area, pisos));
    // pisos se carga junto con la lista; no hace falta reiniciar si cambia mientras está abierto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, area, servicioInicial]);

  const opcionesServicio = useMemo(
    () =>
      servicios.map((s) => {
        const sede = formatoSede(s.sede_nombre);
        return { id: s.id, label: sede ? `${s.name} · ${sede}` : s.name };
      }),
    [servicios]
  );
  const pisosConNumero = useMemo(
    () => pisos.filter((pi) => formatoPiso(pi.name)).sort((a, b) => numeroDe(a.name) - numeroDe(b.name)),
    [pisos]
  );

  const servicioElegido = servicios.find((s) => String(s.id) === servicioId);
  const equipos = Number(area?.total_equipos) || 0;
  const cambiaDeServicio = !esNueva && servicioId && servicioId !== String(area.servicio_id);

  const limpiarError = (campo) => errores[campo] && setErrores((prev) => ({ ...prev, [campo]: undefined }));
  const nota = (campo) => (errores[campo] ? { "aria-invalid": true, "aria-describedby": `${p}${campo}-nota` } : {});

  const handleSubmit = async (e) => {
    e.preventDefault();
    const limpio = nombre.trim().replace(/\s+/g, " ");
    const faltan = {};
    if (!limpio) faltan.name = "Escribe el nombre del área.";
    if (!servicioId) faltan.servicio_id = "Elige el servicio al que pertenece.";
    if (Object.keys(faltan).length > 0) {
      setErrores(faltan);
      document.getElementById(`${p}${faltan.name ? "name" : "servicio_id"}`)?.focus();
      return;
    }

    const datos = {
      name: limpio,
      servicio_id: Number(servicioId),
      piso_id: pisoId === SIN_PISO ? null : Number(pisoId),
      centro_id: area?.centro_id ?? null,
    };

    setEnviando(true);
    try {
      const res = esNueva
        ? await httpService.post("/v1/areas", datos)
        : await httpService.put(`/v1/areas/${area.id}`, datos);
      if (res.data.success) {
        toast.success(esNueva ? `Área creada en ${res.data.data?.servicio_nombre ?? "el servicio"}` : "Cambios guardados");
        onClose(res.data.data ?? true);
      } else {
        toast.error(res.data.message || "No se pudo guardar el área");
      }
    } catch (err) {
      console.error("Error al guardar área:", err);
      const deCampo = traducirErrores(err.response?.data?.errors);
      if (Object.keys(deCampo).length > 0) {
        setErrores(deCampo);
        if (deCampo.name) document.getElementById(`${p}name`)?.focus();
      } else {
        toast.error(err.response?.data?.message || "No se pudo guardar el área");
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ModalEva
      abierto={isOpen}
      onCerrar={() => onClose(null)}
      Icono={LayoutPanelTop}
      titulo={esNueva ? "Nueva área" : "Editar área"}
      descripcion={
        esNueva ? "El área queda dentro de un servicio y hereda su sede y su criticidad." : `${area?.name} · ${area?.servicio_nombre ?? "sin servicio"}`
      }
      onSubmit={handleSubmit}
      pie={
        <>
          <button type="button" onClick={() => onClose(null)} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>
            {enviando ? "Guardando…" : esNueva ? "Crear área" : "Guardar cambios"}
          </button>
        </>
      }
    >
      <Campo id={`${p}name`} etiqueta="Nombre del área" error={errores.name}>
        <Input
          id={`${p}name`}
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            limpiarError("name");
          }}
          placeholder="Por ejemplo: TRIAGE"
          maxLength={100}
          autoFocus
          autoComplete="off"
          className={ESTILO_CAMPO}
          {...nota("name")}
        />
      </Campo>

      <Campo
        id={`${p}servicio_id`}
        etiqueta="Servicio"
        error={errores.servicio_id}
        ayuda={servicioElegido && <HerenciaDelServicio servicio={servicioElegido} />}
      >
        {/* El buscador no expone el id en su <input>; el wrapper con id permite enfocarlo al validar */}
        <div id={`${p}servicio_id`} tabIndex={-1} className="outline-none" {...nota("servicio_id")}>
          <SearchableSelect
            placeholder="Buscar servicio…"
            options={opcionesServicio}
            value={servicioId}
            onValueChange={(valor) => {
              setServicioId(valor ? String(valor) : "");
              limpiarError("servicio_id");
            }}
            className={ESTILO_BUSCADOR}
          />
        </div>
      </Campo>

      {cambiaDeServicio && equipos > 0 && (
        <p className="rounded-xl bg-[#FFFAEB] px-3.5 py-3 text-[13px] leading-snug text-[#93370D]">
          Sus {enteros.format(equipos)} {equipos === 1 ? "equipo sigue registrado" : "equipos siguen registrados"} en{" "}
          <strong className="font-semibold">{area.servicio_nombre}</strong>. Si también cambiaron de servicio, actualízalos
          desde Equipos.
        </p>
      )}

      <Campo id={`${p}piso_id`} etiqueta="Piso" error={errores.piso_id} className="sm:max-w-[240px]">
        <Select value={pisoId} onValueChange={setPisoId}>
          <SelectTrigger id={`${p}piso_id`} className={ESTILO_SELECTOR} {...nota("piso_id")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-xl">
            <SelectItem value={SIN_PISO} className="rounded-lg">
              Sin piso
            </SelectItem>
            {pisosConNumero.map((pi) => (
              <SelectItem key={pi.id} value={String(pi.id)} className="rounded-lg">
                {formatoPiso(pi.name)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Campo>
    </ModalEva>
  );
}
