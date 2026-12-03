"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2, Factory, Ellipsis, ArrowDown, RotateCw, ChevronLeft, ChevronRight, Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cachedGet, invalidateConfigCache } from "@/services/configDataCache";
import httpService from "@/services/httpService";
import UIModalEmpresaMto from "@/components/modals/ui-modal-empresa-mto";
import UIModalEliminarEmpresaMto from "@/components/modals/ui-modal-eliminar-empresa-mto";
import { ENFOQUE } from "@/components/modals/eva-modal";
import { normalizar } from "@/utils/contactos";
import { LINEAS_EMPRESA, estiloLinea, avisosDeLista, tieneAviso, textoAviso, fechaCorta } from "@/utils/empresasMantenimiento";
import { cn } from "@/lib/utils";

/**
 * Empresas de mantenimiento y proveedores de preventivos (propuesta E1): dos listas en pestañas
 * porque se eligen en formularios distintos. Cada fila muestra cuánto se usa y se activa o
 * desactiva en la misma fila; las inactivas no se ofrecen en los formularios.
 */

const FILAS_POR_PAGINA = 25;
// En pantallas de menos de 1280 px la tabla no cabe junto al menú lateral: se muestra como lista
const COLUMNAS = "grid-cols-[minmax(240px,1.7fr)_112px_92px_136px_128px_128px]";
const SOMBRA_TARJETA = "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)]";
const SEGMENTO_ACTIVO = "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_1px_1px_rgba(15,23,42,0.04)]";
const enteros = new Intl.NumberFormat("es-CO");

const num = (v) => Number(v) || 0;
const LISTAS = {
  empresas: {
    tipo: "empresa",
    titulo: "Empresas",
    url: "/v1/empresas",
    nuevo: "Nueva empresa",
    buscar: "Buscar empresa",
    ayuda: "Se eligen al asignar un ticket a un responsable, y cada usuario pertenece a una. Las inactivas no se ofrecen en esos formularios.",
    n1: "Tickets",
    n2: "Usuarios",
    fecha: "Último ticket",
    singular: "empresa",
    plural: "empresas",
    femenino: true,
    normalizar: (e) => ({
      id: e.id,
      name: String(e.name ?? "").trim(),
      area: String(e.area ?? "").trim(),
      activa: String(e.estado) !== "false",
      n1: num(e.total_tickets),
      sub: num(e.tickets_sin_cerrar),
      n2: num(e.total_usuarios),
      fecha: e.ultimo_ticket ?? null,
      usuariosRegistrados: num(e.usuarios_registrados),
    }),
    cuerpoEstado: (activa) => ({ estado: activa ? "true" : "false" }),
    efecto: (activa) =>
      activa
        ? "Vuelve a ofrecerse al asignar tickets y al crear usuarios."
        : "Ya no se ofrece al asignar tickets ni al crear usuarios. Sus tickets y usuarios se conservan.",
  },
  proveedores: {
    tipo: "proveedor",
    titulo: "Proveedores de preventivos",
    // En celulares la pestaña usa el nombre corto para que las dos quepan en una fila
    corto: "Proveedores",
    url: "/v1/proveedores-mantenimiento",
    nuevo: "Nuevo proveedor",
    buscar: "Buscar proveedor",
    ayuda: "Se eligen al registrar un mantenimiento preventivo. Si alguien escribe ahí un nombre que no existe, se agrega a esta lista.",
    n1: "Preventivos",
    n2: "Equipos",
    fecha: "Último preventivo",
    singular: "proveedor",
    plural: "proveedores",
    femenino: false,
    normalizar: (p) => ({
      id: p.id,
      name: String(p.name ?? "").trim(),
      area: null,
      activa: Number(p.status) !== 0,
      n1: num(p.total_preventivos),
      sub: 0,
      n2: num(p.equipos_atendidos),
      fecha: p.ultimo_preventivo ?? null,
      usuariosRegistrados: 0,
    }),
    cuerpoEstado: (activa) => ({ status: activa ? 1 : 0 }),
    efecto: (activa) => (activa ? "Vuelve a ofrecerse al registrar un preventivo." : "Ya no se ofrece al registrar un preventivo. Sus preventivos se conservan."),
  },
};
const CLAVES = Object.keys(LISTAS);
const FILTROS_LINEA = [
  ["todas", "Todas"],
  ...Object.entries(LINEAS_EMPRESA).map(([clave, l]) => [clave, l.corta ?? l.etiqueta]),
  ["", "Sin línea"],
];
const textoEstado = (activa, femenino) => (activa ? (femenino ? "Activa" : "Activo") : femenino ? "Inactiva" : "Inactivo");

function LineaPill({ area }) {
  const estilo = estiloLinea(area);
  return (
    <span
      className="inline-flex h-[22px] flex-none items-center rounded-full px-2 text-xs font-semibold"
      style={{ background: estilo.fondo, color: estilo.color }}
    >
      {estilo.etiqueta}
    </span>
  );
}

function Interruptor({ registro, femenino, ocupado, onCambiar }) {
  const { activa } = registro;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activa}
      aria-label={`${registro.name} ${femenino ? "activa" : "activo"}`}
      onClick={() => onCambiar(registro, !activa)}
      disabled={ocupado}
      className={cn("inline-flex h-8 items-center gap-2.5 rounded-lg pr-1 disabled:cursor-wait disabled:opacity-60", ENFOQUE)}
    >
      <span
        className={cn("relative h-[22px] w-[38px] flex-none rounded-full transition-colors duration-150", activa ? "bg-[#16A34A]" : "bg-[#8B97A7]")}
        aria-hidden="true"
      >
        <span
          className={cn(
            "absolute left-[3px] top-[3px] h-4 w-4 rounded-full bg-white shadow-[0_1px_2px_rgba(15,23,42,0.3)] transition-transform duration-150",
            activa && "translate-x-4"
          )}
        />
      </span>
      <span className={cn("text-sm font-medium", activa ? "text-[#0F172A]" : "text-[#566375]")}>{textoEstado(activa, femenino)}</span>
    </button>
  );
}

function BotonEditar({ registro, onEditar }) {
  return (
    <button
      type="button"
      onClick={() => onEditar(registro)}
      aria-label={`Editar ${registro.name}`}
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

function MenuAcciones({ registro, onEliminar }) {
  return (
    // modal={false}: al abrir un diálogo desde el menú, Radix no deja la página sin clics
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Más acciones para ${registro.name}`}
          className={cn(
            "inline-flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[10px] text-[#566375] transition-colors duration-150 hover:bg-[#EEF2F6] hover:text-[#0F172A]",
            ENFOQUE
          )}
        >
          <Ellipsis className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[170px] rounded-xl">
        <DropdownMenuItem
          onSelect={() => onEliminar(registro)}
          className="gap-2 rounded-lg text-[#B42318] focus:bg-[#FEF3F2] focus:text-[#B42318]"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function VistaEmpresasMantenimiento() {
  const [parametros, setParametros] = useSearchParams();
  const lista = parametros.get("lista") === "proveedores" ? "proveedores" : "empresas";
  const conf = LISTAS[lista];
  const esEmpresas = lista === "empresas";

  const [datos, setDatos] = useState({ empresas: [], proveedores: [] });
  const [cargando, setCargando] = useState(true);
  const [fallo, setFallo] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [linea, setLinea] = useState("todas");
  const [revisar, setRevisar] = useState(false);
  const [orden, setOrden] = useState({ campo: "n1", dir: "desc" });
  const [pagina, setPagina] = useState(1);
  const [cambiando, setCambiando] = useState(() => new Set());

  // El registro se conserva mientras los modales se animan al cerrar
  const [editando, setEditando] = useState(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [eliminando, setEliminando] = useState(null);
  const [confirmarAbierto, setConfirmarAbierto] = useState(false);
  // La pestaña en la que se abrió el modal (por si cambia mientras se anima el cierre)
  const [tipoModal, setTipoModal] = useState("empresas");

  const cargar = async ({ fresco = false } = {}) => {
    if (fresco) CLAVES.forEach((clave) => invalidateConfigCache(LISTAS[clave].url));
    setCargando(true);
    setFallo(false);
    try {
      const respuestas = await Promise.all(CLAVES.map((clave) => cachedGet(LISTAS[clave].url, { resumen: 1 })));
      const nuevos = {};
      respuestas.forEach((res, i) => {
        if (!res?.success) throw new Error(res?.message || "Respuesta sin éxito");
        nuevos[CLAVES[i]] = (res.data || []).map(LISTAS[CLAVES[i]].normalizar);
      });
      setDatos(nuevos);
    } catch (error) {
      console.error("Error cargando empresas y proveedores:", error);
      setFallo(true);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const elegirLista = (clave) => {
    if (clave === lista) return;
    setParametros((prev) => {
      const sig = new URLSearchParams(prev);
      if (clave === "empresas") sig.delete("lista");
      else sig.set("lista", clave);
      return sig;
    }, { replace: true });
    setBusqueda("");
    setLinea("todas");
    setRevisar(false);
    setOrden({ campo: "n1", dir: "desc" });
    setPagina(1);
  };

  const registros = datos[lista];
  const avisos = useMemo(() => avisosDeLista(registros, { conLinea: esEmpresas }), [registros, esEmpresas]);

  const porLinea = useMemo(
    () =>
      registros.filter((x) => {
        if (!esEmpresas || linea === "todas") return true;
        if (linea === "") return !LINEAS_EMPRESA[x.area];
        return x.area === linea;
      }),
    [registros, esEmpresas, linea]
  );

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda.trim());
    // Sin espacios ni signos, "g&c" también encuentra "G&C medical" y "gbarco" encuentra "G-BARCO"
    const compacto = (texto) => normalizar(texto).replace(/[^a-z0-9]/g, "");
    const qCompacto = compacto(q);
    const salida = porLinea
      .filter((x) => !revisar || tieneAviso(avisos.get(x.id)))
      .filter((x) => !q || normalizar(x.name).includes(q) || (qCompacto.length >= 2 && compacto(x.name).includes(qCompacto)));
    const dir = orden.dir === "asc" ? 1 : -1;
    return salida.sort((a, b) => {
      if (orden.campo === "name") return a.name.localeCompare(b.name, "es", { sensitivity: "base", numeric: true }) * dir;
      if (orden.campo === "fecha") return String(a.fecha ?? "").localeCompare(String(b.fecha ?? "")) * dir || a.name.localeCompare(b.name, "es");
      return (a[orden.campo] - b[orden.campo]) * dir || a.name.localeCompare(b.name, "es");
    });
  }, [porLinea, revisar, avisos, busqueda, orden]);

  useEffect(() => setPagina(1), [busqueda, linea, revisar, orden]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / FILAS_POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const inicio = (paginaActual - 1) * FILAS_POR_PAGINA;
  const enPantalla = filtrados.slice(inicio, inicio + FILAS_POR_PAGINA);

  const conteoLinea = (clave) =>
    datos.empresas.filter((x) => clave === "todas" || (clave === "" ? !LINEAS_EMPRESA[x.area] : x.area === clave)).length;
  const conteoRevisar = porLinea.filter((x) => tieneAviso(avisos.get(x.id))).length;

  // Los números y la fecha empiezan de mayor a menor: lo útil es ver primero lo más usado y lo más reciente
  const ordenarPor = (campo) =>
    setOrden((prev) =>
      prev.campo === campo ? { campo, dir: prev.dir === "asc" ? "desc" : "asc" } : { campo, dir: campo === "name" ? "asc" : "desc" }
    );

  const reemplazar = (clave, registro) =>
    setDatos((prev) => ({
      ...prev,
      [clave]: prev[clave].some((x) => x.id === registro.id)
        ? prev[clave].map((x) => (x.id === registro.id ? registro : x))
        : [...prev[clave], registro],
    }));

  const cambiarEstado = async (registro, activa, clave = lista) => {
    const c = LISTAS[clave];
    const llave = `${clave}-${registro.id}`;
    reemplazar(clave, { ...registro, activa });
    setCambiando((prev) => new Set(prev).add(llave));
    try {
      const res = await httpService.put(`${c.url}/${registro.id}`, c.cuerpoEstado(activa));
      if (!res.data?.success) throw new Error(res.data?.message);
      invalidateConfigCache(c.url);
      if (res.data.data) reemplazar(clave, c.normalizar(res.data.data));
      toast.success(`${registro.name} quedó ${textoEstado(activa, c.femenino).toLowerCase()}`, { description: c.efecto(activa) });
    } catch (error) {
      console.error("Error al cambiar el estado:", error);
      reemplazar(clave, registro);
      toast.error(error.response?.data?.message || "No se pudo cambiar el estado");
    } finally {
      setCambiando((prev) => {
        const sig = new Set(prev);
        sig.delete(llave);
        return sig;
      });
    }
  };

  const abrirFormulario = (registro = null) => {
    setTipoModal(lista);
    setEditando(registro);
    setFormAbierto(true);
  };
  const pedirEliminar = (registro) => {
    setTipoModal(lista);
    setEliminando(registro);
    setConfirmarAbierto(true);
  };

  const hayBusqueda = busqueda.trim() !== "";
  const cargandoPrimeraVez = cargando && registros.length === 0;
  const avisoDe = (x) => textoAviso(avisos.get(x.id), { femenino: conf.femenino });

  let vacioTitulo = esEmpresas ? "Aún no hay empresas" : "Aún no hay proveedores";
  let vacioTexto = esEmpresas ? "Crea la primera para poder asignarle tickets." : "Crea el primero para poder elegirlo en los preventivos.";
  if (hayBusqueda) {
    vacioTitulo = `Sin resultados para “${busqueda.trim()}”`;
    vacioTexto = "Prueba con parte del nombre, sin puntos ni “S.A.S”.";
  } else if (registros.length > 0) {
    vacioTitulo = revisar ? "Nada por revisar con este filtro" : `No hay ${conf.plural} con este filtro`;
    vacioTexto = esEmpresas ? "Cambia la línea o quita “Por revisar”." : "Quita “Por revisar” para ver todos.";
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

  // Flechas izquierda y derecha para moverse entre pestañas
  const teclasPestanas = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const sig = CLAVES[(CLAVES.indexOf(lista) + (e.key === "ArrowRight" ? 1 : CLAVES.length - 1)) % CLAVES.length];
    elegirLista(sig);
    document.getElementById(`pestana-${sig}`)?.focus();
  };

  const confModal = LISTAS[tipoModal];

  return (
    <div className="min-h-screen bg-[#F1F4F6] px-4 pb-16 pt-8 text-[#0F172A] md:px-8">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
        {/* ── Encabezado ── */}
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex min-w-0 flex-[1_1_480px] items-start gap-4">
            <div className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] border border-[#E3E8EE] bg-white text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
              <Factory className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em]">Empresas de mantenimiento</h1>
              <p className="max-w-[66ch] text-[15px] leading-normal text-[#566375]">
                Quién atiende los tickets y quién hace los preventivos. Son dos listas porque se eligen en formularios distintos.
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
            {conf.nuevo}
          </button>
        </header>

        {/* ── Pestañas ── */}
        <div className="flex flex-col gap-2.5">
          <div
            role="tablist"
            aria-label="Lista"
            onKeyDown={teclasPestanas}
            className="inline-flex max-w-full flex-wrap gap-0.5 self-start rounded-[14px] bg-[#E9EDF2] p-1"
          >
            {CLAVES.map((clave) => {
              const activa = clave === lista;
              return (
                <button
                  key={clave}
                  id={`pestana-${clave}`}
                  type="button"
                  role="tab"
                  aria-selected={activa}
                  aria-controls="panel-empresas-mto"
                  tabIndex={activa ? 0 : -1}
                  onClick={() => elegirLista(clave)}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-[15px] font-semibold transition-colors duration-150",
                    activa ? SEGMENTO_ACTIVO : "text-[#475467] hover:text-[#0F172A]",
                    ENFOQUE
                  )}
                >
                  {LISTAS[clave].corto ? (
                    <>
                      <span className="sm:hidden">{LISTAS[clave].corto}</span>
                      <span className="hidden sm:inline">{LISTAS[clave].titulo}</span>
                    </>
                  ) : (
                    LISTAS[clave].titulo
                  )}
                  <span className="text-[13px] font-semibold tabular-nums text-[#566375]">
                    {cargandoPrimeraVez && datos[clave].length === 0 ? "…" : datos[clave].length}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="flex max-w-[90ch] items-start gap-2 text-sm leading-normal text-[#475467]">
            <Info className="mt-[3px] h-4 w-4 flex-none text-[#66727F]" aria-hidden="true" />
            {conf.ayuda}
          </p>
        </div>

        <div id="panel-empresas-mto" role="tabpanel" aria-labelledby={`pestana-${lista}`} className="flex flex-col gap-5">
          {/* ── Búsqueda y filtros ── */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative block min-w-0 flex-[1_1_260px]">
              <span className="sr-only">{conf.buscar}</span>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#66727F]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder={`${conf.buscar}…`}
                autoComplete="off"
                className="h-11 rounded-xl border-[#DCE2E9] bg-white pl-[42px] pr-3.5 text-base text-[#0F172A] shadow-none placeholder:text-[#66727F] focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/25 md:text-[15px]"
              />
            </label>

            {esEmpresas && (
              <div role="group" aria-label="Filtrar por línea" className="inline-flex max-w-full flex-wrap gap-0.5 rounded-xl bg-[#E9EDF2] p-1">
                {FILTROS_LINEA.map(([clave, etiqueta]) => {
                  const activo = linea === clave;
                  return (
                    <button
                      key={clave || "sin-linea"}
                      type="button"
                      aria-pressed={activo}
                      onClick={() => setLinea(clave)}
                      className={cn(
                        "inline-flex h-9 items-center gap-2 rounded-[9px] px-3 text-sm font-semibold transition-colors duration-150",
                        activo ? SEGMENTO_ACTIVO : "text-[#475467] hover:text-[#0F172A]",
                        ENFOQUE
                      )}
                    >
                      {etiqueta}
                      <span className="text-xs font-semibold tabular-nums text-[#566375]">{cargandoPrimeraVez ? "…" : conteoLinea(clave)}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              aria-pressed={revisar}
              onClick={() => setRevisar((v) => !v)}
              aria-describedby="empresas-revisar-ayuda"
              className={cn(
                "inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors duration-150",
                revisar ? "border-[#F79009] bg-[#FFFAEB] text-[#93370D]" : "border-[#DCE2E9] bg-white text-[#334155] hover:border-[#CBD3DC]",
                ENFOQUE
              )}
            >
              <span className="h-2 w-2 rounded-full bg-[#F79009]" aria-hidden="true" />
              Por revisar
              <span className={cn("text-xs font-semibold tabular-nums", revisar ? "text-[#93370D]" : "text-[#566375]")}>{cargandoPrimeraVez ? "…" : conteoRevisar}</span>
              <span id="empresas-revisar-ayuda" className="sr-only">
                {esEmpresas ? "Nombres repetidos o parecidos y empresas sin línea" : "Nombres repetidos o parecidos"}
              </span>
            </button>
          </div>

          {/* ── Lista ── */}
          {fallo && registros.length === 0 ? (
            <div className="flex flex-col items-center gap-2.5 rounded-[18px] border border-[#E6EAEF] bg-white px-6 py-12 text-center">
              <p className="text-base font-semibold">No se pudieron cargar las empresas ni los proveedores</p>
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
                <div role="table" aria-label={conf.titulo} className="min-w-[920px]">
                  <div role="rowgroup">
                    <div role="row" className={cn("grid h-[46px] items-center gap-4 border-b border-[#EEF1F4] px-5", COLUMNAS)}>
                      {cabecera("name", esEmpresas ? "Empresa" : "Proveedor")}
                      {cabecera("n1", conf.n1, "right")}
                      {cabecera("n2", conf.n2, "right")}
                      {cabecera("fecha", conf.fecha)}
                      <div role="columnheader" className="text-[13px] font-semibold text-[#566375]">
                        Estado
                      </div>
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
                            <div className="ml-auto h-4 w-12 rounded bg-[#F1F5F9]" />
                            <div className="ml-auto h-4 w-8 rounded bg-[#F1F5F9]" />
                            <div className="h-4 w-24 rounded bg-[#F1F5F9]" />
                            <div className="h-[22px] w-24 rounded-full bg-[#F1F5F9]" />
                            <div className="ml-auto h-[34px] w-24 rounded-[10px] bg-[#F1F5F9]" />
                          </div>
                        ))
                      : enPantalla.map((x) => {
                          const aviso = avisoDe(x);
                          return (
                            <div
                              key={x.id}
                              role="row"
                              className={cn(
                                "grid min-h-[64px] items-center gap-4 border-b border-[#F1F4F7] px-5 py-2.5 transition-colors duration-150 hover:bg-[#F8FAFC]",
                                COLUMNAS
                              )}
                            >
                              <div role="cell" className="flex min-w-0 flex-col gap-1">
                                <span className={cn("break-words text-[15px] font-semibold", !x.activa && "text-[#566375]")}>{x.name}</span>
                                {(esEmpresas || aviso) && (
                                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                    {esEmpresas && <LineaPill area={x.area} />}
                                    {aviso && <span className="text-xs text-[#B54708]">{aviso}</span>}
                                  </span>
                                )}
                              </div>
                              <div role="cell" className="flex flex-col items-end gap-0.5 tabular-nums">
                                <span className={cn("text-[15px] font-semibold", x.n1 ? "text-[#0F172A]" : "text-[#66727F]")}>
                                  {enteros.format(x.n1)}
                                </span>
                                {x.sub > 0 && <span className="text-xs font-medium text-[#B54708]">{enteros.format(x.sub)} sin cerrar</span>}
                              </div>
                              <div
                                role="cell"
                                className={cn("text-right text-[15px] font-semibold tabular-nums", x.n2 ? "text-[#0F172A]" : "text-[#66727F]")}
                              >
                                {enteros.format(x.n2)}
                              </div>
                              <div role="cell" className={cn("text-sm tabular-nums", x.fecha ? "text-[#334155]" : "text-[#66727F]")}>
                                {x.fecha ? fechaCorta(x.fecha) : "Nunca"}
                              </div>
                              <div role="cell">
                                <Interruptor
                                  registro={x}
                                  femenino={conf.femenino}
                                  ocupado={cambiando.has(`${lista}-${x.id}`)}
                                  onCambiar={cambiarEstado}
                                />
                              </div>
                              <div role="cell" className="flex items-center justify-end gap-1.5">
                                <BotonEditar registro={x} onEditar={abrirFormulario} />
                                <MenuAcciones registro={x} onEliminar={pedirEliminar} />
                              </div>
                            </div>
                          );
                        })}
                  </div>
                </div>
              </div>

              {/* Pantallas angostas: lista */}
              <ul className="flex flex-col xl:hidden" aria-label={conf.titulo}>
                {cargandoPrimeraVez
                  ? Array.from({ length: 5 }, (_, i) => (
                      <li key={i} className="flex animate-pulse flex-col gap-2.5 border-b border-[#F1F4F7] p-4" aria-hidden="true">
                        <div className="h-4 w-44 rounded bg-[#E9EDF2]" />
                        <div className="h-5 w-20 rounded-full bg-[#F1F5F9]" />
                        <div className="h-3 w-52 rounded bg-[#F1F5F9]" />
                      </li>
                    ))
                  : enPantalla.map((x) => {
                      const aviso = avisoDe(x);
                      const unidad1 = esEmpresas ? (x.n1 === 1 ? "ticket" : "tickets") : x.n1 === 1 ? "preventivo" : "preventivos";
                      const unidad2 = esEmpresas ? (x.n2 === 1 ? "usuario" : "usuarios") : x.n2 === 1 ? "equipo" : "equipos";
                      return (
                        <li key={x.id} className="flex flex-col gap-2.5 border-b border-[#F1F4F7] p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 flex-col gap-1">
                              <span className={cn("break-words text-[15px] font-semibold", !x.activa && "text-[#566375]")}>{x.name}</span>
                              {esEmpresas && (
                                <span>
                                  <LineaPill area={x.area} />
                                </span>
                              )}
                              {aviso && <span className="text-xs text-[#B54708]">{aviso}</span>}
                            </div>
                            <MenuAcciones registro={x} onEliminar={pedirEliminar} />
                          </div>
                          <p className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] tabular-nums text-[#566375]">
                            <span>
                              <strong className="font-semibold text-[#0F172A]">{enteros.format(x.n1)}</strong> {unidad1}
                              {x.sub > 0 && <span className="text-[#B54708]"> · {enteros.format(x.sub)} sin cerrar</span>}
                            </span>
                            <span>
                              <strong className="font-semibold text-[#0F172A]">{enteros.format(x.n2)}</strong> {unidad2}
                            </span>
                            <span>{x.fecha ? `${conf.fecha}: ${fechaCorta(x.fecha)}` : `${conf.fecha}: nunca`}</span>
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <Interruptor
                              registro={x}
                              femenino={conf.femenino}
                              ocupado={cambiando.has(`${lista}-${x.id}`)}
                              onCambiar={cambiarEstado}
                            />
                            <BotonEditar registro={x} onEditar={abrirFormulario} />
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
                      <Factory className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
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
                    {filtrados.length === 1 ? conf.singular : conf.plural}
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
      </div>

      <UIModalEmpresaMto
        isOpen={formAbierto}
        tipo={confModal.tipo}
        registro={editando}
        lista={datos[tipoModal]}
        onClose={(guardado) => {
          setFormAbierto(false);
          if (!guardado) return;
          invalidateConfigCache(confModal.url);
          if (guardado === true) cargar({ fresco: true });
          else reemplazar(tipoModal, confModal.normalizar(guardado));
        }}
      />
      <UIModalEliminarEmpresaMto
        isOpen={confirmarAbierto}
        tipo={confModal.tipo}
        registro={eliminando}
        onClose={() => setConfirmarAbierto(false)}
        onDesactivar={(registro) => cambiarEstado(registro, false, tipoModal)}
        onSuccess={(borrado) => {
          invalidateConfigCache(confModal.url);
          setDatos((prev) => ({ ...prev, [tipoModal]: prev[tipoModal].filter((x) => x.id !== borrado.id) }));
        }}
      />
    </div>
  );
}
