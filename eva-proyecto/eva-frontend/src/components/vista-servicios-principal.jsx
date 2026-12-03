"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import httpService from "@/services/httpService";
import { cachedGet, invalidateConfigCache } from "@/services/configDataCache";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  Search,
  Building2,
  Eye,
  Pencil,
  Trash2,
  Ellipsis,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Power,
  PowerOff,
} from "lucide-react";
import {
  formatoSede,
  formatoPiso,
  formatoZona,
  nombreGrupo,
  nivelDe,
  estiloNivel,
  esActivo,
} from "@/utils/servicios";

import UIModalAgregarServicio from "@/components/modals/ui-modal-agregar-servicio";
import UIModalEditarServicio from "@/components/modals/ui-modal-editar-servicio";
import UIModalEliminarServicio from "@/components/modals/ui-modal-eliminar-servicio";
import UIModalVerServicio from "@/components/modals/ui-modal-ver-servicio";

// La vista filtra, cuenta y ordena en el navegador, así que trae todos los servicios por bloques
const POR_PAGINA_API = 500;
const FILAS_POR_PAGINA = 25;

const SOMBRA_TARJETA = "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)]";
const ENFOQUE = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]";
// Zona va dentro de Ubicación: con el menú lateral abierto, en una pantalla de 1280 px no caben 6 columnas
const COLUMNAS = "grid-cols-[minmax(220px,1.6fr)_150px_minmax(200px,1.2fr)_84px_150px]";

const FILTROS_NIVEL = [
  { clave: "todas", etiqueta: "Todas" },
  { clave: 1, etiqueta: "Muy alta" },
  { clave: 2, etiqueta: "Alta" },
  { clave: 3, etiqueta: "Media" },
  { clave: 4, etiqueta: "Baja" },
];

const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const enteros = new Intl.NumberFormat("es-CO");

const mensajeDeError = (error, respaldo) => {
  const errores = error.response?.data?.errors;
  const primero = errores && Object.values(errores).flat()[0];
  return primero || error.response?.data?.message || respaldo;
};

async function cargarServicios() {
  const params = { per_page: POR_PAGINA_API, order_by: "s.name", order_direction: "asc" };
  const primera = await cachedGet("/v1/servicios", { ...params, page: 1 });
  if (!primera?.success) throw new Error(primera?.message || "Respuesta inesperada del servidor");

  let items = primera.data?.data ?? [];
  const paginas = Number(primera.data?.last_page) || 1;
  if (paginas > 1) {
    const resto = await Promise.all(
      Array.from({ length: paginas - 1 }, (_, i) => cachedGet("/v1/servicios", { ...params, page: i + 2 }))
    );
    resto.forEach((res) => {
      items = items.concat(res?.data?.data ?? []);
    });
  }
  return items;
}

function NivelPill({ nivel }) {
  const estilo = estiloNivel(nivel);
  return (
    <span
      className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold"
      style={{ background: estilo.fondo, color: estilo.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: estilo.punto }} aria-hidden="true" />
      {estilo.nombre}
    </span>
  );
}

function Inactivo() {
  return (
    <span className="inline-flex h-[22px] flex-none items-center rounded-full bg-[#F2F4F7] px-2 text-xs font-semibold text-[#475467]">
      Inactivo
    </span>
  );
}

function MenuAcciones({ servicio, onVer, onCambiarEstado, onEliminar }) {
  return (
    // modal={false}: al abrir un diálogo desde el menú, Radix no deja la página sin clics
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Más acciones para ${servicio.name}`}
          className={`inline-flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[10px] text-[#566375] transition-colors duration-150 hover:bg-[#EEF2F6] hover:text-[#0F172A] ${ENFOQUE}`}
        >
          <Ellipsis className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[190px] rounded-xl">
        <DropdownMenuItem onSelect={() => onVer(servicio)} className="gap-2 rounded-lg">
          <Eye className="h-4 w-4" aria-hidden="true" />
          Ver detalle
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onCambiarEstado(servicio)} className="gap-2 rounded-lg">
          {servicio.activo ? (
            <PowerOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Power className="h-4 w-4" aria-hidden="true" />
          )}
          {servicio.activo ? "Desactivar" : "Activar"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => onEliminar(servicio)}
          className="gap-2 rounded-lg text-[#B42318] focus:bg-[#FEF3F2] focus:text-[#B42318]"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function BotonEditar({ servicio, onEditar }) {
  return (
    <button
      type="button"
      onClick={() => onEditar(servicio)}
      aria-label={`Editar ${servicio.name}`}
      className={`inline-flex h-[34px] items-center gap-1.5 rounded-[10px] border border-[#DCE2E9] bg-white px-3 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:border-[#CBD3DC] hover:bg-[#F1F5F9] ${ENFOQUE}`}
    >
      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
      Editar
    </button>
  );
}

export default function VistaServiciosPrincipal() {
  // ── Modales ──
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);

  // ── Datos ──
  const [servicios, setServicios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);

  // ── Filtros y orden ──
  const [busqueda, setBusqueda] = useState("");
  const [nivel, setNivel] = useState("todas");
  // Desde Sedes se llega con ?sede=NOMBRE para ver solo los servicios de esa sede
  const [parametros] = useSearchParams();
  const [sede, setSede] = useState(() => parametros.get("sede") || "todas");
  const [orden, setOrden] = useState({ campo: "nivel", dir: "asc" });
  const [pagina, setPagina] = useState(1);

  const fetchServicios = async () => {
    setLoading(true);
    try {
      setServicios(await cargarServicios());
      setErrorCarga(false);
    } catch (error) {
      console.error("Error al cargar servicios:", error);
      setErrorCarga(true);
      toast.error("No se pudieron cargar los servicios");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServicios();
  }, []);

  // Cualquier cambio de filtro u orden vuelve a la primera página
  useEffect(() => {
    setPagina(1);
  }, [busqueda, nivel, sede, orden]);

  const items = useMemo(
    () =>
      servicios.map((s) => {
        const { zona, responsable } = formatoZona(s.zona_nombre);
        return {
          ...s,
          nivel: nivelDe(s),
          activo: esActivo(s),
          grupoTxt: nombreGrupo(s.grupo_habilitacion),
          sedeTxt: formatoSede(s.sede_nombre),
          pisoTxt: formatoPiso(s.piso_nombre),
          zonaTxt: zona,
          responsable,
          equipos: Number(s.total_equipos) || 0,
        };
      }),
    [servicios]
  );

  // Sedes que existen en los datos, de la que tiene más servicios a la que tiene menos
  const sedes = useMemo(() => {
    const conteo = new Map();
    items.forEach((s) => {
      if (s.sede_nombre) conteo.set(s.sede_nombre, (conteo.get(s.sede_nombre) ?? 0) + 1);
    });
    return [...conteo.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([valor, cantidad]) => ({ valor, etiqueta: formatoSede(valor), cantidad }));
  }, [items]);

  // Si la sede que vino en la dirección no tiene servicios (o ya no existe), se muestran todas
  useEffect(() => {
    if (sede !== "todas" && sedes.length > 0 && !sedes.some((s) => s.valor === sede)) setSede("todas");
  }, [sedes, sede]);

  const porSede = useMemo(() => items.filter((s) => sede === "todas" || s.sede_nombre === sede), [items, sede]);

  const conteos = useMemo(() => {
    const base = { todas: porSede.length, 1: 0, 2: 0, 3: 0, 4: 0 };
    porSede.forEach((s) => {
      base[s.nivel] += 1;
    });
    return base;
  }, [porSede]);

  const consulta = normalizar(busqueda.trim());
  const hayBusqueda = consulta.length > 0;

  const filtrados = useMemo(() => {
    const lista = porSede
      .filter((s) => nivel === "todas" || s.nivel === nivel)
      .filter(
        (s) =>
          !hayBusqueda ||
          [s.name, s.code, s.grupoTxt, s.sedeTxt, s.pisoTxt, s.zonaTxt, s.responsable].some((campo) =>
            normalizar(campo).includes(consulta)
          )
      );
    const dir = orden.dir === "asc" ? 1 : -1;
    const porNombre = (a, b) => String(a.name ?? "").localeCompare(String(b.name ?? ""), "es", { numeric: true });
    return lista.sort((a, b) => {
      if (orden.campo === "name") return porNombre(a, b) * dir;
      if (orden.campo === "equipos") return (a.equipos - b.equipos) * dir || porNombre(a, b);
      // Criticidad: a igual nivel, primero los servicios con más equipos
      return (a.nivel - b.nivel) * dir || b.equipos - a.equipos || porNombre(a, b);
    });
  }, [porSede, nivel, consulta, hayBusqueda, orden]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / FILAS_POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const inicio = (paginaActual - 1) * FILAS_POR_PAGINA;
  const enPantalla = filtrados.slice(inicio, inicio + FILAS_POR_PAGINA);

  const ordenarPor = (campo) =>
    setOrden((prev) =>
      prev.campo === campo
        ? { campo, dir: prev.dir === "asc" ? "desc" : "asc" }
        : // Equipos empieza de mayor a menor: lo útil es ver primero los que más tienen
          { campo, dir: campo === "equipos" ? "desc" : "asc" }
    );

  // ── Acciones ──
  const handleView = (s) => {
    setSelectedService(s);
    setIsViewModalOpen(true);
  };
  const handleEdit = (s) => {
    setSelectedService(s);
    setIsViewModalOpen(false);
    setIsEditModalOpen(true);
  };
  const handleDelete = (s) => {
    setSelectedService(s);
    setIsDeleteModalOpen(true);
  };

  const handleModalClose = (refresh = false) => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    if (refresh) {
      invalidateConfigCache("/v1/servicios");
      fetchServicios();
    }
  };

  // El backend exige el nombre en cada PUT; sin los demás campos no toca la ubicación ni el grupo
  const cambiarEstado = async (s) => {
    const nuevo = s.activo ? 0 : 1;
    const marcar = (valor) =>
      setServicios((prev) => prev.map((item) => (item.id === s.id ? { ...item, is_active: valor } : item)));
    marcar(nuevo);
    try {
      await httpService.put(`/v1/servicios/${s.id}`, { name: s.name, is_active: nuevo });
      invalidateConfigCache("/v1/servicios");
      toast.success(nuevo ? `${s.name} quedó activo` : `${s.name} quedó inactivo`, {
        description: nuevo ? undefined : "Ya no se ofrece al registrar equipos ni tickets nuevos.",
        action: { label: "Deshacer", onClick: () => cambiarEstado({ ...s, activo: Boolean(nuevo) }) },
      });
    } catch (error) {
      marcar(s.activo ? 1 : 0);
      toast.error(mensajeDeError(error, "No se pudo cambiar el estado del servicio"));
    }
  };

  const cargandoPrimeraVez = loading && servicios.length === 0;

  let vacioTitulo = "Aún no hay servicios";
  let vacioTexto = "Crea el primer servicio para poder ubicar equipos y priorizar tickets.";
  if (hayBusqueda) {
    vacioTitulo = `Sin resultados para “${busqueda.trim()}”`;
    vacioTexto = "Ningún servicio coincide. Prueba con otra palabra, un piso (“piso 4”) o una zona (“zona 7”).";
  } else if (servicios.length > 0) {
    vacioTitulo = "No hay servicios con este filtro";
    vacioTexto = "Cambia la criticidad o la sede para ver otros servicios.";
  }

  const accionesFila = {
    onVer: handleView,
    onCambiarEstado: cambiarEstado,
    onEliminar: handleDelete,
  };

  const cabecera = (campo, etiqueta, alinear = "left") => {
    const activo = orden.campo === campo;
    return (
      <div
        role="columnheader"
        aria-sort={activo ? (orden.dir === "asc" ? "ascending" : "descending") : "none"}
        className={`flex ${alinear === "right" ? "justify-end" : ""}`}
      >
        <button
          type="button"
          onClick={() => ordenarPor(campo)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-md text-[13px] font-semibold transition-colors duration-150 hover:text-[#0F172A] ${
            activo ? "text-[#0F172A]" : "text-[#566375]"
          } ${ENFOQUE}`}
        >
          {etiqueta}
          <ArrowDown
            className={`h-3.5 w-3.5 transition-transform duration-150 ${activo ? "opacity-100" : "opacity-35"} ${
              activo && orden.dir === "asc" ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F1F4F6] px-4 pb-16 pt-8 text-[#0F172A] md:px-8">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
        {/* ── Encabezado ── */}
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex min-w-0 flex-[1_1_480px] items-start gap-4">
            <div className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] border border-[#E3E8EE] bg-white text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
              <Building2 className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em]">Servicios</h1>
              <p className="max-w-[66ch] text-[15px] leading-normal text-[#566375]">
                Servicios del hospital y su criticidad. La criticidad sale del grupo de habilitación y fija el plazo de
                primera respuesta de los tickets.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className={`inline-flex h-11 items-center gap-2 rounded-xl bg-[#2563EB] px-[18px] text-[15px] font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.12),0_4px_12px_rgba(37,99,235,0.18)] transition-colors duration-150 hover:bg-[#1D4ED8] ${ENFOQUE}`}
          >
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
            Nuevo servicio
          </button>
        </header>

        {/* ── Búsqueda y filtros ── */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative block min-w-0 flex-[1_1_280px]">
            <span className="sr-only">Buscar servicio</span>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#66727F]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por servicio, piso o zona…"
              className="h-11 rounded-xl border-[#DCE2E9] bg-white pl-[42px] pr-3.5 text-base text-[#0F172A] shadow-none placeholder:text-[#66727F] focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/25 md:text-[15px]"
            />
          </label>

          <div aria-label="Filtrar por criticidad" className="inline-flex flex-wrap gap-0.5 rounded-xl bg-[#E9EDF2] p-1">
            {FILTROS_NIVEL.map(({ clave, etiqueta }) => {
              const activo = nivel === clave;
              const estilo = clave === "todas" ? null : estiloNivel(clave);
              return (
                <button
                  key={clave}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => setNivel(clave)}
                  className={`inline-flex h-9 items-center gap-2 rounded-[9px] px-3 text-sm font-semibold transition-colors duration-150 ${ENFOQUE} ${
                    activo
                      ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_1px_1px_rgba(15,23,42,0.04)]"
                      : "text-[#475467] hover:text-[#0F172A]"
                  }`}
                >
                  {estilo && (
                    <span className="h-2 w-2 rounded-full" style={{ background: estilo.punto }} aria-hidden="true" />
                  )}
                  {etiqueta}
                  <span className="text-xs font-semibold tabular-nums text-[#566375]">{conteos[clave]}</span>
                </button>
              );
            })}
          </div>

          <Select value={String(sede)} onValueChange={setSede}>
            <SelectTrigger
              aria-label="Filtrar por sede"
              className="h-11 min-w-[176px] rounded-xl border-[#DCE2E9] bg-white px-3.5 text-[15px] font-medium text-[#0F172A] shadow-none data-[size=default]:h-11 focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/25"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="todas" className="rounded-lg">
                Todas las sedes
              </SelectItem>
              {sedes.map(({ valor, etiqueta, cantidad }) => (
                <SelectItem key={valor} value={valor} className="rounded-lg">
                  {etiqueta}
                  <span className="ml-1 text-xs tabular-nums text-[#566375]">{cantidad}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* ── Lista ── */}
        {errorCarga && servicios.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 rounded-[18px] border border-[#E6EAEF] bg-white px-6 py-12 text-center">
            <p className="text-base font-semibold">No se pudieron cargar los servicios</p>
            <p className="max-w-[52ch] text-sm leading-normal text-[#566375]">
              Revisa la conexión con el servidor e inténtalo de nuevo.
            </p>
            <button
              type="button"
              onClick={fetchServicios}
              disabled={loading}
              className={`mt-1.5 inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#DCE2E9] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] disabled:opacity-60 ${ENFOQUE}`}
            >
              <RotateCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Reintentar
            </button>
          </div>
        ) : (
          <section
            className={`overflow-hidden rounded-2xl border border-[#E6EAEF] bg-white ${SOMBRA_TARJETA}`}
            aria-busy={loading}
          >
            {/* Escritorio: tabla */}
            <div className="hidden overflow-x-auto lg:block">
              <div role="table" aria-label="Servicios" className="min-w-[840px]">
                <div role="rowgroup">
                  <div
                    role="row"
                    className={`grid ${COLUMNAS} h-[46px] items-center gap-4 border-b border-[#EEF1F4] px-5`}
                  >
                    {cabecera("name", "Servicio")}
                    {cabecera("nivel", "Criticidad")}
                    <div role="columnheader" className="text-[13px] font-semibold text-[#566375]">
                      Ubicación
                    </div>
                    {cabecera("equipos", "Equipos", "right")}
                    <div role="columnheader" className="text-right text-[13px] font-semibold text-[#566375]">
                      Acciones
                    </div>
                  </div>
                </div>
                <div
                  role="rowgroup"
                  className={`transition-opacity duration-200 ${loading && !cargandoPrimeraVez ? "opacity-60" : ""}`}
                >
                  {cargandoPrimeraVez
                    ? Array.from({ length: 8 }, (_, i) => (
                        <div
                          key={i}
                          role="row"
                          className={`grid ${COLUMNAS} min-h-[64px] animate-pulse items-center gap-4 border-b border-[#F1F4F7] px-5`}
                          aria-hidden="true"
                        >
                          <div className="flex flex-col gap-2">
                            <div className="h-4 w-44 rounded bg-[#E9EDF2]" />
                            <div className="h-3 w-28 rounded bg-[#F1F5F9]" />
                          </div>
                          <div className="h-6 w-20 rounded-full bg-[#F1F5F9]" />
                          <div className="flex flex-col gap-2">
                            <div className="h-4 w-36 rounded bg-[#F1F5F9]" />
                            <div className="h-3 w-24 rounded bg-[#F1F5F9]" />
                          </div>
                          <div className="ml-auto h-4 w-10 rounded bg-[#F1F5F9]" />
                          <div className="ml-auto h-[34px] w-24 rounded-[10px] bg-[#F1F5F9]" />
                        </div>
                      ))
                    : enPantalla.map((s) => {
                        const estilo = estiloNivel(s.nivel);
                        return (
                          <div
                            key={s.id}
                            role="row"
                            className={`grid ${COLUMNAS} min-h-[64px] items-center gap-4 border-b border-[#F1F4F7] px-5 py-2.5 transition-colors duration-150 hover:bg-[#F8FAFC]`}
                          >
                            <div role="cell" className="flex min-w-0 flex-col gap-0.5">
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`break-words text-[15px] font-semibold ${s.activo ? "text-[#0F172A]" : "text-[#566375]"}`}
                                >
                                  {s.name}
                                </span>
                                {!s.activo && <Inactivo />}
                              </span>
                              <span className={`text-[13px] ${s.grupoTxt ? "text-[#566375]" : "text-[#B54708]"}`}>
                                {s.grupoTxt ?? "Sin grupo de habilitación"}
                              </span>
                            </div>
                            <div role="cell" className="flex flex-col items-start gap-1">
                              <NivelPill nivel={s.nivel} />
                              <span className="text-xs tabular-nums text-[#566375]">Responder en {estilo.plazo}</span>
                            </div>
                            <div role="cell" className="flex min-w-0 flex-col gap-0.5">
                              <span className={`text-sm ${s.sedeTxt ? "text-[#0F172A]" : "text-[#66727F]"}`}>
                                {[s.sedeTxt ?? "Sin sede", s.pisoTxt].filter(Boolean).join(" · ")}
                              </span>
                              <span className={`truncate text-[13px] ${s.zonaTxt ? "text-[#566375]" : "text-[#66727F]"}`}>
                                {s.zonaTxt ? [s.zonaTxt, s.responsable].filter(Boolean).join(" · ") : "Sin zona"}
                              </span>
                            </div>
                            <div
                              role="cell"
                              className={`text-right text-[15px] font-semibold tabular-nums ${s.equipos ? "text-[#0F172A]" : "text-[#66727F]"}`}
                            >
                              {s.equipos ? enteros.format(s.equipos) : "—"}
                            </div>
                            <div role="cell" className="flex items-center justify-end gap-1.5">
                              <BotonEditar servicio={s} onEditar={handleEdit} />
                              <MenuAcciones servicio={s} {...accionesFila} />
                            </div>
                          </div>
                        );
                      })}
                </div>
              </div>
            </div>

            {/* Móvil: lista */}
            <ul
              className={`flex flex-col lg:hidden ${loading && !cargandoPrimeraVez ? "opacity-60" : ""}`}
              aria-label="Servicios"
            >
              {cargandoPrimeraVez
                ? Array.from({ length: 5 }, (_, i) => (
                    <li key={i} className="flex animate-pulse flex-col gap-2.5 border-b border-[#F1F4F7] p-4" aria-hidden="true">
                      <div className="h-4 w-44 rounded bg-[#E9EDF2]" />
                      <div className="h-3 w-32 rounded bg-[#F1F5F9]" />
                      <div className="h-6 w-24 rounded-full bg-[#F1F5F9]" />
                    </li>
                  ))
                : enPantalla.map((s) => (
                    <li key={s.id} className="flex flex-col gap-2.5 border-b border-[#F1F4F7] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className={`text-[15px] font-semibold ${s.activo ? "" : "text-[#566375]"}`}>{s.name}</span>
                            {!s.activo && <Inactivo />}
                          </span>
                          <span className={`text-[13px] ${s.grupoTxt ? "text-[#566375]" : "text-[#B54708]"}`}>
                            {s.grupoTxt ?? "Sin grupo de habilitación"}
                          </span>
                        </div>
                        <MenuAcciones servicio={s} {...accionesFila} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-[#566375]">
                        <NivelPill nivel={s.nivel} />
                        <span className="tabular-nums">Responder en {estiloNivel(s.nivel).plazo}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#566375]">
                        <span>
                          {[s.sedeTxt, s.pisoTxt, s.zonaTxt].filter(Boolean).join(" · ") || "Sin ubicación"}
                        </span>
                        <span className="tabular-nums">
                          <strong className="font-semibold text-[#0F172A]">{enteros.format(s.equipos)}</strong>{" "}
                          {s.equipos === 1 ? "equipo" : "equipos"}
                        </span>
                      </div>
                      <BotonEditar servicio={s} onEditar={handleEdit} />
                    </li>
                  ))}
            </ul>

            {!cargandoPrimeraVez && filtrados.length === 0 && (
              <div className="flex flex-col items-center gap-2.5 px-6 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#F1F5F9] text-[#566375]">
                  {hayBusqueda ? (
                    <Search className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Building2 className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </div>
                <p className="text-base font-semibold">{vacioTitulo}</p>
                <p className="max-w-[52ch] text-sm leading-normal text-[#566375]">{vacioTexto}</p>
                {hayBusqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda("")}
                    className={`mt-1.5 inline-flex h-9 items-center rounded-[10px] border border-[#DCE2E9] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] ${ENFOQUE}`}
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
                  {filtrados.length === 1 ? "servicio" : "servicios"}
                </span>
                {paginas > 1 && (
                  <nav aria-label="Páginas" className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPagina(paginaActual - 1)}
                      disabled={paginaActual <= 1}
                      aria-label="Página anterior"
                      className={`inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-[#DCE2E9] bg-white text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-45 ${ENFOQUE}`}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[96px] text-center font-semibold text-[#334155]" aria-live="polite">
                      Página {paginaActual} de {paginas}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPagina(paginaActual + 1)}
                      disabled={paginaActual >= paginas}
                      aria-label="Página siguiente"
                      className={`inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-[#DCE2E9] bg-white text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-45 ${ENFOQUE}`}
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </nav>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      {/* ── Modales ── */}
      <UIModalAgregarServicio isOpen={isAddModalOpen} onClose={(refresh) => handleModalClose(refresh)} />
      <UIModalEditarServicio
        isOpen={isEditModalOpen}
        onClose={(refresh) => handleModalClose(refresh)}
        servicio={selectedService}
      />
      <UIModalEliminarServicio
        isOpen={isDeleteModalOpen}
        onClose={(refresh) => handleModalClose(refresh)}
        servicio={selectedService}
        onDesactivar={(s) => {
          setIsDeleteModalOpen(false);
          cambiarEstado(s);
        }}
      />
      <UIModalVerServicio
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        servicio={selectedService}
        onEdit={handleEdit}
      />
    </div>
  );
}
