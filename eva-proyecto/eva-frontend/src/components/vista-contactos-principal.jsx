"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2, Contact, Ellipsis, ArrowDown, RotateCw, Copy, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cachedGet, invalidateConfigCache } from "@/services/configDataCache";
import UIModalContacto from "@/components/modals/ui-modal-contacto";
import UIModalEliminarContacto from "@/components/modals/ui-modal-eliminar-contacto";
import { ENFOQUE } from "@/components/modals/eva-modal";
import {
  TIPOS_CONTACTO,
  estiloTipo,
  normalizar,
  correoValido,
  telefonoParaLlamar,
  mapaParecidos,
  textoParecidos,
} from "@/utils/contactos";
import { cn } from "@/lib/utils";

/**
 * Directorio de contactos (propuesta C1): tabla con filtro por tipo, "Por revisar"
 * (correos mal escritos y nombres que podrían ser la misma empresa) y número de equipos.
 */

const FILAS_POR_PAGINA = 25;
// En pantallas de menos de 1280 px la tabla no cabe junto al menú lateral: se muestra como lista
const COLUMNAS = "grid-cols-[minmax(220px,1.4fr)_minmax(190px,1.2fr)_160px_76px_140px]";
const SOMBRA_TARJETA = "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)]";
const enteros = new Intl.NumberFormat("es-CO");

const copiar = async (texto, que) => {
  try {
    await navigator.clipboard.writeText(texto);
    toast.success(`${que} copiado`);
  } catch {
    toast.error(`No se pudo copiar el ${que.toLowerCase()}`);
  }
};

function TipoPill({ tipo }) {
  const estilo = estiloTipo(tipo);
  return (
    <span
      className="inline-flex h-[22px] flex-none items-center rounded-full px-2 text-xs font-semibold"
      style={{ background: estilo.fondo, color: estilo.color }}
    >
      {estilo.etiqueta}
    </span>
  );
}

function Correo({ correo }) {
  if (!correo) return <span className="text-sm text-[#66727F]">Sin correo</span>;
  if (!correoValido(correo)) {
    return (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="break-all text-sm text-[#475467]">{correo}</span>
        <span className="text-xs text-[#B54708]">Correo no válido</span>
      </span>
    );
  }
  return (
    <a
      href={`mailto:${correo}`}
      className={cn("break-all rounded text-sm text-[#1D4ED8] underline-offset-[3px] hover:underline", ENFOQUE)}
    >
      {correo}
    </a>
  );
}

function Telefono({ telefono }) {
  if (!telefono) return <span className="text-sm text-[#66727F]">Sin teléfono</span>;
  return (
    <a
      href={`tel:${telefonoParaLlamar(telefono)}`}
      className={cn("break-words rounded text-sm tabular-nums text-[#0F172A] underline-offset-[3px] hover:underline", ENFOQUE)}
    >
      {telefono}
    </a>
  );
}

function BotonEditar({ contacto, onEditar }) {
  return (
    <button
      type="button"
      onClick={() => onEditar(contacto)}
      aria-label={`Editar ${contacto.name}`}
      className={cn(
        "inline-flex h-[34px] items-center gap-1.5 rounded-[10px] border border-[#DCE2E9] bg-white px-3 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:border-[#CBD3DC] hover:bg-[#F1F5F9]",
        ENFOQUE
      )}
    >
      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
      Editar
    </button>
  );
}

function MenuAcciones({ contacto, onEliminar }) {
  const correoUtil = contacto.email && correoValido(contacto.email);
  return (
    // modal={false}: al abrir un diálogo desde el menú, Radix no deja la página sin clics
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Más acciones para ${contacto.name}`}
          className={cn(
            "inline-flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[10px] text-[#566375] transition-colors duration-150 hover:bg-[#EEF2F6] hover:text-[#0F172A]",
            ENFOQUE
          )}
        >
          <Ellipsis className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[190px] rounded-xl">
        <DropdownMenuItem disabled={!correoUtil} onSelect={() => copiar(contacto.email, "Correo")} className="gap-2 rounded-lg">
          <Copy className="h-4 w-4" aria-hidden="true" />
          Copiar correo
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={!contacto.telefono}
          onSelect={() => copiar(contacto.telefono, "Teléfono")}
          className="gap-2 rounded-lg"
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
          Copiar teléfono
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => onEliminar(contacto)}
          className="gap-2 rounded-lg text-[#B42318] focus:bg-[#FEF3F2] focus:text-[#B42318]"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function ContactsView() {
  const [contactos, setContactos] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [fallo, setFallo] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [revisar, setRevisar] = useState(false);
  const [orden, setOrden] = useState({ campo: "name", dir: "asc" });
  const [pagina, setPagina] = useState(1);

  // El contacto se conserva mientras los modales se animan al cerrar
  const [editando, setEditando] = useState(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [eliminando, setEliminando] = useState(null);
  const [confirmarAbierto, setConfirmarAbierto] = useState(false);

  const cargar = async ({ fresco = false } = {}) => {
    if (fresco) {
      invalidateConfigCache("/v1/contactos/list");
      invalidateConfigCache("/v1/tcontacto");
    }
    setCargando(true);
    setFallo(false);
    try {
      const [lista, tiposRes] = await Promise.all([
        cachedGet("/v1/contactos/list", { per_page: 1000, sort_by: "name", sort_direction: "asc" }),
        cachedGet("/v1/tcontacto", {}),
      ]);
      if (!lista?.success) throw new Error(lista?.message || "Respuesta sin éxito");
      setContactos(lista.data || []);
      setTipos(tiposRes?.data || []);
    } catch (error) {
      console.error("Error cargando contactos:", error);
      setFallo(true);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  // Lo que conviene revisar de cada contacto: correo mal escrito o un nombre parecido a otro
  const parecidos = useMemo(() => mapaParecidos(contactos), [contactos]);
  const porRevisar = (c) => (c.email && !correoValido(c.email)) || parecidos.has(c.id);

  const porTipo = useMemo(
    () => contactos.filter((c) => tipo === "todos" || String(c.tipo_nombre).toUpperCase() === tipo),
    [contactos, tipo]
  );

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const digitos = busqueda.replace(/\D/g, "");
    // Sin espacios ni signos, "tecnica electromedica" también encuentra "TÉCNICA ELECTRO MÉDICA"
    const compacto = (texto) => normalizar(texto).replace(/[^a-z0-9]/g, "");
    const qCompacto = compacto(q);
    const lista = porTipo
      .filter((c) => !revisar || porRevisar(c))
      .filter(
        (c) =>
          !q ||
          normalizar(c.name).includes(q) ||
          (qCompacto.length >= 3 && compacto(c.name).includes(qCompacto)) ||
          normalizar(c.email).includes(q) ||
          (digitos.length >= 3 && String(c.telefono ?? "").replace(/\D/g, "").includes(digitos))
      );
    const dir = orden.dir === "asc" ? 1 : -1;
    return lista.sort((a, b) => {
      if (orden.campo === "equipos") {
        return ((Number(a.total_equipos) || 0) - (Number(b.total_equipos) || 0)) * dir || a.name.localeCompare(b.name, "es");
      }
      return a.name.localeCompare(b.name, "es", { sensitivity: "base", numeric: true }) * dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [porTipo, revisar, busqueda, orden, parecidos]);

  useEffect(() => setPagina(1), [busqueda, tipo, revisar, orden]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / FILAS_POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const inicio = (paginaActual - 1) * FILAS_POR_PAGINA;
  const enPantalla = filtrados.slice(inicio, inicio + FILAS_POR_PAGINA);

  const conteoTipo = (clave) =>
    clave === "todos" ? contactos.length : contactos.filter((c) => String(c.tipo_nombre).toUpperCase() === clave).length;
  const conteoRevisar = porTipo.filter(porRevisar).length;

  // Equipos empieza de mayor a menor: lo útil es ver primero con quién se trabaja más
  const ordenarPor = (campo) =>
    setOrden((prev) =>
      prev.campo === campo ? { campo, dir: prev.dir === "asc" ? "desc" : "asc" } : { campo, dir: campo === "equipos" ? "desc" : "asc" }
    );

  const abrirFormulario = (contacto = null) => {
    setEditando(contacto);
    setFormAbierto(true);
  };
  const pedirEliminar = (contacto) => {
    setEliminando(contacto);
    setConfirmarAbierto(true);
  };

  const alGuardar = (guardado) => {
    invalidateConfigCache("/v1/contactos/list");
    if (!guardado || guardado === true) return cargar({ fresco: true });
    setContactos((prev) =>
      prev.some((c) => c.id === guardado.id) ? prev.map((c) => (c.id === guardado.id ? guardado : c)) : [...prev, guardado]
    );
  };

  const hayBusqueda = busqueda.trim() !== "";
  const cargandoPrimeraVez = cargando && contactos.length === 0;

  let vacioTitulo = "Aún no hay contactos";
  let vacioTexto = "Crea el primero para poder vincularlo a los equipos.";
  if (hayBusqueda) {
    vacioTitulo = `Sin resultados para “${busqueda.trim()}”`;
    vacioTexto = "Prueba con parte del nombre, el dominio del correo o los últimos dígitos del teléfono.";
  } else if (contactos.length > 0) {
    vacioTitulo = revisar ? "Nada por revisar con este filtro" : "No hay contactos con este filtro";
    vacioTexto = revisar ? "Ningún correo mal escrito ni nombre parecido en este tipo." : "Cambia el tipo para ver otros contactos.";
  }

  const cabecera = (campo, etiqueta, alinear = "left") => {
    const activo = orden.campo === campo;
    return (
      <div
        role="columnheader"
        aria-sort={activo ? (orden.dir === "asc" ? "ascending" : "descending") : "none"}
        className={cn("flex", alinear === "right" && "justify-end")}
      >
        <button
          type="button"
          onClick={() => ordenarPor(campo)}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md text-[13px] font-semibold transition-colors duration-150 hover:text-[#0F172A]",
            activo ? "text-[#0F172A]" : "text-[#566375]",
            ENFOQUE
          )}
        >
          {etiqueta}
          <ArrowDown
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-150",
              activo ? "opacity-100" : "opacity-35",
              activo && orden.dir === "asc" && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>
      </div>
    );
  };

  const aviso = (c) => textoParecidos(parecidos.get(c.id));

  return (
    <div className="min-h-screen bg-[#F1F4F6] px-4 pb-16 pt-8 text-[#0F172A] md:px-8">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
        {/* ── Encabezado ── */}
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex min-w-0 flex-[1_1_480px] items-start gap-4">
            <div className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] border border-[#E3E8EE] bg-white text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
              <Contact className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em]">Contactos</h1>
              <p className="max-w-[66ch] text-[15px] leading-normal text-[#566375]">
                Proveedores, fabricantes y representantes de los equipos. La columna Equipos muestra con quién trabaja más
                el hospital.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => abrirFormulario(null)}
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-xl bg-[#2563EB] px-[18px] text-[15px] font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.12),0_4px_12px_rgba(37,99,235,0.18)] transition-colors duration-150 hover:bg-[#1D4ED8]",
              ENFOQUE
            )}
          >
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
            Nuevo contacto
          </button>
        </header>

        {/* ── Búsqueda y filtros ── */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative block min-w-0 flex-[1_1_280px]">
            <span className="sr-only">Buscar contacto</span>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#66727F]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, correo o teléfono…"
              autoComplete="off"
              className="h-11 rounded-xl border-[#DCE2E9] bg-white pl-[42px] pr-3.5 text-base text-[#0F172A] shadow-none placeholder:text-[#66727F] focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/25 md:text-[15px]"
            />
          </label>

          <div role="group" aria-label="Filtrar por tipo" className="inline-flex max-w-full flex-wrap gap-0.5 rounded-xl bg-[#E9EDF2] p-1">
            {[["todos", "Todos"], ...Object.entries(TIPOS_CONTACTO).map(([clave, t]) => [clave, t.plural])].map(
              ([clave, etiqueta]) => {
                const activo = tipo === clave;
                return (
                  <button
                    key={clave}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => setTipo(clave)}
                    className={cn(
                      "inline-flex h-9 items-center gap-2 rounded-[9px] px-3 text-sm font-semibold transition-colors duration-150",
                      activo
                        ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_1px_1px_rgba(15,23,42,0.04)]"
                        : "text-[#475467] hover:text-[#0F172A]",
                      ENFOQUE
                    )}
                  >
                    {etiqueta}
                    <span className="text-xs font-semibold tabular-nums text-[#566375]">{conteoTipo(clave)}</span>
                  </button>
                );
              }
            )}
          </div>

          <button
            type="button"
            aria-pressed={revisar}
            onClick={() => setRevisar((v) => !v)}
            aria-describedby="contactos-revisar-ayuda"
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors duration-150",
              revisar
                ? "border-[#F79009] bg-[#FFFAEB] text-[#93370D]"
                : "border-[#DCE2E9] bg-white text-[#334155] hover:border-[#CBD3DC]",
              ENFOQUE
            )}
          >
            <span className="h-2 w-2 rounded-full bg-[#F79009]" aria-hidden="true" />
            Por revisar
            <span className={cn("text-xs font-semibold tabular-nums", revisar ? "text-[#93370D]" : "text-[#566375]")}>
              {conteoRevisar}
            </span>
            <span id="contactos-revisar-ayuda" className="sr-only">
              Correos mal escritos y nombres que podrían ser la misma empresa
            </span>
          </button>
        </div>

        {/* ── Lista ── */}
        {fallo && contactos.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 rounded-[18px] border border-[#E6EAEF] bg-white px-6 py-12 text-center">
            <p className="text-base font-semibold">No se pudieron cargar los contactos</p>
            <p className="max-w-[52ch] text-sm leading-normal text-[#566375]">Revisa la conexión con el servidor e inténtalo de nuevo.</p>
            <button
              type="button"
              onClick={() => cargar({ fresco: true })}
              disabled={cargando}
              className={cn(
                "mt-1.5 inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#DCE2E9] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] disabled:opacity-60",
                ENFOQUE
              )}
            >
              <RotateCw className={cn("h-4 w-4", cargando && "animate-spin")} aria-hidden="true" />
              Reintentar
            </button>
          </div>
        ) : (
          <section className={cn("overflow-hidden rounded-2xl border border-[#E6EAEF] bg-white", SOMBRA_TARJETA)} aria-busy={cargando}>
            {/* Escritorio: tabla */}
            <div className="hidden overflow-x-auto xl:block">
              <div role="table" aria-label="Contactos" className="min-w-[880px]">
                <div role="rowgroup">
                  <div role="row" className={cn("grid h-[46px] items-center gap-4 border-b border-[#EEF1F4] px-5", COLUMNAS)}>
                    {cabecera("name", "Contacto")}
                    <div role="columnheader" className="text-[13px] font-semibold text-[#566375]">
                      Correo
                    </div>
                    <div role="columnheader" className="text-[13px] font-semibold text-[#566375]">
                      Teléfono
                    </div>
                    {cabecera("equipos", "Equipos", "right")}
                    <div role="columnheader" className="text-right text-[13px] font-semibold text-[#566375]">
                      Acciones
                    </div>
                  </div>
                </div>
                <div role="rowgroup">
                  {cargandoPrimeraVez
                    ? Array.from({ length: 8 }, (_, i) => (
                        <div
                          key={i}
                          role="row"
                          aria-hidden="true"
                          className={cn("grid min-h-[64px] animate-pulse items-center gap-4 border-b border-[#F1F4F7] px-5", COLUMNAS)}
                        >
                          <div className="flex flex-col gap-2">
                            <div className="h-4 w-44 rounded bg-[#E9EDF2]" />
                            <div className="h-5 w-20 rounded-full bg-[#F1F5F9]" />
                          </div>
                          <div className="h-4 w-40 rounded bg-[#F1F5F9]" />
                          <div className="h-4 w-28 rounded bg-[#F1F5F9]" />
                          <div className="ml-auto h-4 w-10 rounded bg-[#F1F5F9]" />
                          <div className="ml-auto h-[34px] w-24 rounded-[10px] bg-[#F1F5F9]" />
                        </div>
                      ))
                    : enPantalla.map((c) => {
                        const equipos = Number(c.total_equipos) || 0;
                        const textoAviso = aviso(c);
                        return (
                          <div
                            key={c.id}
                            role="row"
                            className={cn(
                              "grid min-h-[64px] items-center gap-4 border-b border-[#F1F4F7] px-5 py-2.5 transition-colors duration-150 hover:bg-[#F8FAFC]",
                              COLUMNAS
                            )}
                          >
                            <div role="cell" className="flex min-w-0 flex-col gap-1">
                              <span className="break-words text-[15px] font-semibold">{c.name}</span>
                              <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <TipoPill tipo={c.tipo_nombre} />
                                {textoAviso && <span className="text-xs text-[#B54708]">{textoAviso}</span>}
                              </span>
                            </div>
                            <div role="cell" className="min-w-0">
                              <Correo correo={c.email} />
                            </div>
                            <div role="cell" className="min-w-0">
                              <Telefono telefono={c.telefono} />
                            </div>
                            <div
                              role="cell"
                              className={cn("text-right text-[15px] font-semibold tabular-nums", equipos ? "text-[#0F172A]" : "text-[#66727F]")}
                            >
                              {enteros.format(equipos)}
                            </div>
                            <div role="cell" className="flex items-center justify-end gap-1.5">
                              <BotonEditar contacto={c} onEditar={abrirFormulario} />
                              <MenuAcciones contacto={c} onEliminar={pedirEliminar} />
                            </div>
                          </div>
                        );
                      })}
                </div>
              </div>
            </div>

            {/* Pantallas angostas: lista */}
            <ul className="flex flex-col xl:hidden" aria-label="Contactos">
              {cargandoPrimeraVez
                ? Array.from({ length: 5 }, (_, i) => (
                    <li key={i} className="flex animate-pulse flex-col gap-2.5 border-b border-[#F1F4F7] p-4" aria-hidden="true">
                      <div className="h-4 w-44 rounded bg-[#E9EDF2]" />
                      <div className="h-5 w-20 rounded-full bg-[#F1F5F9]" />
                      <div className="h-3 w-40 rounded bg-[#F1F5F9]" />
                    </li>
                  ))
                : enPantalla.map((c) => {
                    const equipos = Number(c.total_equipos) || 0;
                    const textoAviso = aviso(c);
                    return (
                      <li key={c.id} className="flex flex-col gap-2.5 border-b border-[#F1F4F7] p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-col gap-1">
                            <span className="break-words text-[15px] font-semibold">{c.name}</span>
                            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                              <TipoPill tipo={c.tipo_nombre} />
                              <span className="text-[13px] tabular-nums text-[#566375]">
                                <strong className="font-semibold text-[#0F172A]">{enteros.format(equipos)}</strong>{" "}
                                {equipos === 1 ? "equipo" : "equipos"}
                              </span>
                            </span>
                            {textoAviso && <span className="text-xs text-[#B54708]">{textoAviso}</span>}
                          </div>
                          <MenuAcciones contacto={c} onEliminar={pedirEliminar} />
                        </div>
                        <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:gap-x-6">
                          <Correo correo={c.email} />
                          <Telefono telefono={c.telefono} />
                        </div>
                        <div>
                          <BotonEditar contacto={c} onEditar={abrirFormulario} />
                        </div>
                      </li>
                    );
                  })}
            </ul>

            {!cargandoPrimeraVez && filtrados.length === 0 && (
              <div className="flex flex-col items-center gap-2.5 px-6 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#F1F5F9] text-[#566375]">
                  {hayBusqueda ? (
                    <Search className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Contact className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </div>
                <p className="text-base font-semibold">{vacioTitulo}</p>
                <p className="max-w-[52ch] text-sm leading-normal text-[#566375]">{vacioTexto}</p>
                {hayBusqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda("")}
                    className={cn(
                      "mt-1.5 inline-flex h-9 items-center rounded-[10px] border border-[#DCE2E9] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9]",
                      ENFOQUE
                    )}
                  >
                    Limpiar búsqueda
                  </button>
                )}
              </div>
            )}

            {/* Pie: rango y páginas */}
            {!cargandoPrimeraVez && filtrados.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF1F4] bg-[#FAFBFC] px-5 py-3 text-[13px] tabular-nums text-[#566375]">
                <span>
                  Mostrando {inicio + 1}–{inicio + enPantalla.length} de {filtrados.length}{" "}
                  {filtrados.length === 1 ? "contacto" : "contactos"}
                </span>
                {paginas > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPagina(paginaActual - 1)}
                      disabled={paginaActual <= 1}
                      aria-label="Página anterior"
                      className={cn(
                        "inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-[#DCE2E9] bg-white text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-45",
                        ENFOQUE
                      )}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[88px] text-center font-semibold text-[#334155]">
                      Página {paginaActual} de {paginas}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPagina(paginaActual + 1)}
                      disabled={paginaActual >= paginas}
                      aria-label="Página siguiente"
                      className={cn(
                        "inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-[#DCE2E9] bg-white text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-45",
                        ENFOQUE
                      )}
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      <UIModalContacto
        isOpen={formAbierto}
        contacto={editando}
        tipos={tipos}
        contactos={contactos}
        onClose={(guardado) => {
          setFormAbierto(false);
          if (guardado) alGuardar(guardado);
        }}
      />
      <UIModalEliminarContacto
        isOpen={confirmarAbierto}
        contacto={eliminando}
        onClose={() => setConfirmarAbierto(false)}
        onSuccess={(borrado) => {
          invalidateConfigCache("/v1/contactos/list");
          setContactos((prev) => prev.filter((c) => c.id !== borrado.id));
        }}
      />
    </div>
  );
}
