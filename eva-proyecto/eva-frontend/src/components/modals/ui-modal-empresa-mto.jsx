"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { Factory, Wrench } from "lucide-react";
import httpService from "../../services/httpService";
import { Input } from "../ui/input";
import { ModalEva, Campo, ESTILO_CAMPO, BOTON_PRIMARIO, BOTON_SECUNDARIO } from "./eva-modal";
import { normalizar } from "@/utils/contactos";
import { LINEAS_EMPRESA, nombresParecidos } from "@/utils/empresasMantenimiento";
import { cn } from "@/lib/utils";

const mismoNombre = (a, b) => normalizar(a).replace(/\s+/g, " ").trim() === normalizar(b).replace(/\s+/g, " ").trim();

const TEXTOS = {
  empresa: {
    Icono: Factory,
    nuevo: "Nueva empresa",
    editar: "Editar empresa",
    ayuda: "Se podrá elegir al asignar un ticket a un responsable y al crear usuarios.",
    vacio: "Escribe el nombre de la empresa.",
    repetido: "Ya existe una empresa con ese nombre.",
    parecidos: "Ya hay empresas parecidas",
    crear: "Crear empresa",
    creada: (n) => `${n} quedó en empresas`,
    maximo: 200,
    ejemplo: "Por ejemplo: MEDTRONIC",
    url: "/v1/empresas",
  },
  proveedor: {
    Icono: Wrench,
    nuevo: "Nuevo proveedor de preventivos",
    editar: "Editar proveedor",
    ayuda: "Se podrá elegir al registrar un mantenimiento preventivo.",
    vacio: "Escribe el nombre del proveedor.",
    repetido: "Ya existe un proveedor con ese nombre.",
    parecidos: "Ya hay proveedores parecidos",
    crear: "Crear proveedor",
    creada: (n) => `${n} quedó en proveedores`,
    maximo: 100,
    ejemplo: "Por ejemplo: KAESER COMPRESORES",
    url: "/v1/proveedores-mantenimiento",
  },
};
const ELEGIR_LINEA = "Elige la línea: biomédico, industrial o ambas.";

/**
 * Crear (sin `registro`) o editar (con `registro`) una empresa o un proveedor de preventivos.
 * `tipo`: "empresa" | "proveedor". `lista` sirve para avisar de nombres repetidos o parecidos.
 * onClose(guardado) al guardar; onClose(null) al cancelar.
 */
export default function UIModalEmpresaMto({ isOpen, onClose, tipo = "empresa", registro = null, lista = [] }) {
  const t = TEXTOS[tipo] ?? TEXTOS.empresa;
  const esEmpresa = tipo === "empresa";
  const esNuevo = !registro;
  const p = `${tipo}-mto-`;
  const [nombre, setNombre] = useState("");
  const [area, setArea] = useState("");
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrores({});
    setEnviando(false);
    setNombre(registro?.name?.trim() ?? "");
    const actual = String(registro?.area ?? "").trim();
    setArea(LINEAS_EMPRESA[actual] ? actual : "");
  }, [isOpen, registro]);

  const otros = useMemo(() => lista.filter((x) => x.id !== registro?.id), [lista, registro]);
  const limpio = nombre.trim().replace(/\s+/g, " ");
  // Si el nombre no cambió no se revisa: hay repetidos de antes que deben poder editarse
  const nombreCambio = esNuevo || !mismoNombre(registro?.name ?? "", limpio);
  const parecidos = useMemo(
    () => (limpio.length >= 3 && nombreCambio ? otros.filter((x) => nombresParecidos(x.name, limpio)).map((x) => x.name) : []),
    [otros, limpio, nombreCambio]
  );

  const nota = (campo) => (errores[campo] ? { "aria-invalid": true, "aria-describedby": `${p}${campo}-nota` } : {});

  const handleSubmit = async (e) => {
    e.preventDefault();
    const faltan = {};
    if (!limpio) faltan.name = t.vacio;
    else if (nombreCambio && otros.some((x) => mismoNombre(x.name, limpio))) faltan.name = t.repetido;
    if (esEmpresa && !area) faltan.area = ELEGIR_LINEA;
    if (Object.keys(faltan).length > 0) {
      setErrores(faltan);
      document.getElementById(`${p}${faltan.name ? "name" : "area"}`)?.focus();
      return;
    }

    const datos = esEmpresa ? { name: limpio, area } : { name: limpio };
    setEnviando(true);
    try {
      const res = esNuevo ? await httpService.post(t.url, datos) : await httpService.put(`${t.url}/${registro.id}`, datos);
      if (res.data.success) {
        toast.success(esNuevo ? t.creada(limpio) : "Cambios guardados");
        onClose(res.data.data ?? true);
      } else {
        toast.error(res.data.message || "No se pudo guardar");
      }
    } catch (err) {
      console.error(`Error al guardar ${tipo}:`, err);
      const deCampo = err.response?.data?.errors ?? {};
      if (deCampo.name || deCampo.area) {
        setErrores({ name: deCampo.name?.[0], area: deCampo.area?.[0] });
      } else {
        toast.error(err.response?.data?.message || "No se pudo guardar");
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ModalEva
      abierto={isOpen}
      onCerrar={() => onClose(null)}
      Icono={t.Icono}
      titulo={esNuevo ? t.nuevo : t.editar}
      descripcion={esNuevo ? t.ayuda : registro?.name}
      onSubmit={handleSubmit}
      pie={
        <>
          <button type="button" onClick={() => onClose(null)} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>
            {enviando ? "Guardando…" : esNuevo ? t.crear : "Guardar cambios"}
          </button>
        </>
      }
    >
      <Campo
        id={`${p}name`}
        etiqueta="Nombre"
        error={errores.name}
        ayuda={
          parecidos.length > 0 && (
            <span className="mt-0.5 block rounded-lg bg-[#FFFAEB] px-3 py-2 text-[#93370D]">
              {t.parecidos}: {parecidos.slice(0, 3).join(", ")}
              {parecidos.length > 3 && ` y ${parecidos.length - 3} más`}. Revisa que no sea {esEmpresa ? "la misma" : "el mismo"}.
            </span>
          )
        }
      >
        <Input
          id={`${p}name`}
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            if (errores.name) setErrores((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder={t.ejemplo}
          maxLength={t.maximo}
          autoFocus
          autoComplete="off"
          className={ESTILO_CAMPO}
          {...nota("name")}
          {...(parecidos.length > 0 && !errores.name ? { "aria-describedby": `${p}name-nota` } : {})}
        />
      </Campo>

      {esEmpresa && (
        <fieldset className="flex min-w-0 flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-semibold text-[#0F172A]">Línea</legend>
          <div
            id={`${p}area`}
            tabIndex={-1}
            className="grid grid-cols-1 gap-2.5 outline-none sm:grid-cols-3"
            {...(errores.area ? { "aria-describedby": `${p}area-nota` } : {})}
          >
            {Object.entries(LINEAS_EMPRESA).map(([clave, linea]) => {
              const elegida = area === clave;
              return (
                <label
                  key={clave}
                  className={cn(
                    "relative flex cursor-pointer flex-col gap-1 rounded-xl border px-3.5 py-3 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#2563EB]",
                    elegida ? "border-[#2563EB] bg-[#EFF4FF]" : "border-[#DCE2E9] bg-white hover:border-[#CBD3DC] hover:bg-[#F8FAFC]",
                    errores.area && !elegida && "border-[#F04438]/60"
                  )}
                >
                  <input
                    type="radio"
                    name={`${p}linea`}
                    value={clave}
                    checked={elegida}
                    onChange={() => {
                      setArea(clave);
                      if (errores.area) setErrores((prev) => ({ ...prev, area: undefined }));
                    }}
                    className="sr-only"
                  />
                  <span className="flex items-center gap-2 text-[15px] font-semibold text-[#0F172A]">
                    <span className="h-2 w-2 flex-none rounded-full" style={{ background: linea.color }} aria-hidden="true" />
                    {linea.corta ?? linea.etiqueta}
                  </span>
                  <span className="text-[13px] leading-snug text-[#566375]">{linea.ayuda}</span>
                </label>
              );
            })}
          </div>
          {errores.area && (
            <p id={`${p}area-nota`} className="text-[13px] leading-snug text-[#B42318]">
              {errores.area}
            </p>
          )}
        </fieldset>
      )}
    </ModalEva>
  );
}
