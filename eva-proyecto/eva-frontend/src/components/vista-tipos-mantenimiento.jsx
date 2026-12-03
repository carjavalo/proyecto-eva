"use client";

import { useState, useEffect, useMemo } from "react";
import httpService from "../services/httpService";
import { cachedGet, invalidateConfigCache } from "../services/configDataCache";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Search,
  Wrench,
  Eye,
  Pencil,
  Trash2,
  Ellipsis,
  Hammer,
  Zap,
  BrickWall,
  Cog,
  Snowflake,
  Factory,
  Building2,
  Archive,
} from "lucide-react";
import UIModalMantenimiento from "@/components/modals/ui-modal-mantenimiento";
import { toast } from "sonner";

// Compara sin tildes ni mayúsculas ("electrico" encuentra "ELÉCTRICO")
const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// La API puede mandar booleanos o 1/0; sin dato se asume que aplica / está activa
const verdadero = (valor) => (valor === undefined || valor === null ? true : Boolean(Number(valor)));

// Color e ícono por categoría. Las categorías nuevas toman un tono de la paleta de respaldo.
const TONOS = {
  ebanisteria: { banda: "#FFF7ED", fondo: "#FFEDD5", color: "#C2410C", Icono: Hammer },
  electrico: { banda: "#FFFBEB", fondo: "#FEF3C7", color: "#B45309", Icono: Zap },
  locativo: { banda: "#ECFDF5", fondo: "#D1FAE5", color: "#047857", Icono: BrickWall },
  mecanico: { banda: "#EEF2FF", fondo: "#E0E7FF", color: "#4338CA", Icono: Cog },
  refrigeracion: { banda: "#F0F9FF", fondo: "#E0F2FE", color: "#0369A1", Icono: Snowflake },
};
const TONOS_RESPALDO = [
  { banda: "#F5F3FF", fondo: "#EDE9FE", color: "#6D28D9" },
  { banda: "#F0FDFA", fondo: "#CCFBF1", color: "#0F766E" },
  { banda: "#FFF1F2", fondo: "#FFE4E6", color: "#BE123C" },
  { banda: "#F8FAFC", fondo: "#E2E8F0", color: "#334155" },
];
const tonoDe = (categoria) =>
  TONOS[normalizar(categoria.nombre).replace(/[^a-z]/g, "")] ?? {
    ...TONOS_RESPALDO[(Number(categoria.id) || 0) % TONOS_RESPALDO.length],
    Icono: Wrench,
  };

const FILTROS = [
  { clave: "activas", etiqueta: "Activas" },
  { clave: "retiradas", etiqueta: "Retiradas" },
  { clave: "todas", etiqueta: "Todas" },
];

const SOMBRA_TARJETA = "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)]";

function EstadoCategoria({ activa }) {
  return activa ? (
    <span className="inline-flex h-[26px] flex-none items-center gap-1.5 rounded-full bg-white px-2.5 text-[13px] font-semibold text-[#067647] shadow-[0_0_0_1px_rgba(6,118,71,0.14)]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#12B76A]" aria-hidden="true" />
      Activa
    </span>
  ) : (
    <span className="inline-flex h-[26px] flex-none items-center gap-1.5 rounded-full bg-[#F2F4F7] px-2.5 text-[13px] font-semibold text-[#475467]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#98A2B3]" aria-hidden="true" />
      Retirada
    </span>
  );
}

function TarjetaCategoria({ categoria, onVer, onEditar, onEliminar }) {
  const tono = tonoDe(categoria);
  const { Icono } = tono;
  const activa = verdadero(categoria.activo);
  const industrial = verdadero(categoria.aplica_industrial);
  const infraestructura = verdadero(categoria.aplica_infraestructura);

  return (
    <article className={`flex flex-col overflow-hidden rounded-[18px] border border-[#E6EAEF] bg-white ${SOMBRA_TARJETA}`}>
      <div className="flex items-start justify-between gap-3 px-[18px] pb-4 pt-[18px]" style={{ background: tono.banda }}>
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-11 w-11 flex-none items-center justify-center rounded-xl"
            style={{ background: tono.fondo, color: tono.color }}
          >
            <Icono className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="break-words text-[17px] font-bold leading-tight tracking-[0.01em] text-[#0F172A]">
              {categoria.nombre}
            </h2>
            <p className="text-[13px] tabular-nums text-[#566375]">{categoria.codigo}</p>
          </div>
        </div>
        <EstadoCategoria activa={activa} />
      </div>

      <div className="flex flex-1 flex-col gap-3.5 px-[18px] py-4">
        <div className="flex flex-wrap items-center gap-3.5 text-[13px] font-medium text-[#334155]">
          {industrial && (
            <span className="inline-flex items-center gap-1.5">
              <Factory className="h-[15px] w-[15px] text-[#566375]" aria-hidden="true" />
              Industrial
            </span>
          )}
          {infraestructura && (
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-[15px] w-[15px] text-[#566375]" aria-hidden="true" />
              Infraestructura
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold tabular-nums text-[#566375]">
            {categoria.subs.length === 0
              ? "Sin subcategorías"
              : `${categoria.subs.length} ${categoria.subs.length === 1 ? "subcategoría" : "subcategorías"}`}
          </span>
          {categoria.subs.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label={`Subcategorías de ${categoria.nombre}`}>
              {categoria.subs.map((sub) => {
                const subActiva = verdadero(sub.activo);
                const estilo = sub.coincide
                  ? "bg-[#DBEAFE] text-[#1E40AF]"
                  : subActiva
                    ? "bg-[#F1F5F9] text-[#334155]"
                    : "bg-white text-[#566375] line-through decoration-[#98A2B3] shadow-[inset_0_0_0_1px_#E3E8EE]";
                return (
                  <li
                    key={sub.id ?? sub.nombre}
                    className={`inline-flex h-7 items-center whitespace-nowrap rounded-lg px-2.5 text-[12.5px] font-medium ${estilo}`}
                    title={subActiva ? undefined : "Retirada: ya no se ofrece al crear tickets"}
                  >
                    {sub.nombre}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#EEF1F4] px-[18px] py-3">
        <button
          type="button"
          onClick={() => onEditar(categoria)}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#DCE2E9] bg-white px-3 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:border-[#CBD3DC] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
        >
          <Pencil className="h-[15px] w-[15px]" aria-hidden="true" />
          Editar
        </button>
        {/* modal={false}: al abrir el diálogo de ver/eliminar desde el menú, Radix no deja la página sin clics */}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Más acciones para ${categoria.nombre}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[#566375] transition-colors duration-150 hover:bg-[#EEF2F6] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <Ellipsis className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[180px] rounded-xl">
            <DropdownMenuItem onSelect={() => onVer(categoria)} className="gap-2 rounded-lg">
              <Eye className="h-4 w-4" aria-hidden="true" />
              Ver detalle
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onEliminar(categoria)}
              className="gap-2 rounded-lg text-[#B42318] focus:bg-[#FEF3F2] focus:text-[#B42318]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}

function TarjetaEsqueleto() {
  return (
    <div className={`overflow-hidden rounded-[18px] border border-[#E6EAEF] bg-white ${SOMBRA_TARJETA}`} aria-hidden="true">
      <div className="flex animate-pulse items-center gap-3 bg-[#F8FAFC] px-[18px] pb-4 pt-[18px]">
        <div className="h-11 w-11 rounded-xl bg-[#E9EDF2]" />
        <div className="flex flex-col gap-2">
          <div className="h-4 w-32 rounded bg-[#E9EDF2]" />
          <div className="h-3 w-16 rounded bg-[#EEF1F4]" />
        </div>
      </div>
      <div className="flex animate-pulse flex-wrap gap-1.5 px-[18px] py-5">
        {[72, 96, 64, 110, 80, 58].map((ancho, i) => (
          <div key={i} className="h-7 rounded-lg bg-[#F1F5F9]" style={{ width: ancho }} />
        ))}
      </div>
      <div className="h-[61px] border-t border-[#EEF1F4]" />
    </div>
  );
}

export default function VistaTiposMantenimiento() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filtro, setFiltro] = useState("activas");

  // Estados del Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [selectedItem, setSelectedItem] = useState(null);

  // Estado para confirmar eliminación
  const [itemToDelete, setItemToDelete] = useState(null);
  // Se cierra aparte para que el nombre no desaparezca del diálogo mientras se anima el cierre
  const [confirmarAbierto, setConfirmarAbierto] = useState(false);
  const pedirEliminar = (item) => {
    setItemToDelete(item);
    setConfirmarAbierto(true);
  };

  const [mantenimientosData, setMantenimientosData] = useState([]);
  const [loading, setLoading] = useState(true);

  // La búsqueda se hace en el navegador (también por subcategoría), así que se carga una sola vez
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      // incluir_inactivas: las categorías retiradas siguen existiendo para el historial de
      // tickets y deben verse aquí, aunque ya no se ofrezcan al crear un ticket.
      const res = await cachedGet("/v1/tipos-mantenimiento", { incluir_inactivas: 1 });
      if (res.success) {
        setMantenimientosData(res.data);
      }
    } catch (error) {
      console.error("Error al cargar datos:", error);
      toast.error("No se pudieron cargar las categorías de mantenimiento");
    } finally {
      setLoading(false);
    }
  };

  // Handlers
  const handleOpenAdd = () => {
    setModalMode("add");
    setSelectedItem(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setModalMode("edit");
    setSelectedItem(item);
    setIsModalOpen(true);
  };

  const handleOpenView = (item) => {
    setModalMode("view");
    setSelectedItem(item);
    setIsModalOpen(true);
  };

  // El formulario usa nombres en camelCase; el backend espera aplica_industrial / aplica_infraestructura
  const subcategoriasParaBackend = (subcategorias = []) =>
    subcategorias.map((sub) =>
      typeof sub === "string"
        ? { id: null, nombre: sub }
        : {
            id: sub.id ?? null,
            nombre: sub.nombre,
            activo: sub.activo ?? true,
            aplica_industrial: sub.aplicaIndustrial ?? true,
            aplica_infraestructura: sub.aplicaInfraestructura ?? true,
          }
    );

  const handleSave = async (newData) => {
    const loadingToast = toast.loading(selectedItem ? "Guardando cambios…" : "Creando categoría…");
    try {
      let response;
      if (selectedItem) {
        response = await httpService.put(`/v1/tipos-mantenimiento/${selectedItem.id}`, {
          nombre: newData.nombre,
          activo: newData.activo,
          aplica_industrial: newData.aplicaIndustrial,
          aplica_infraestructura: newData.aplicaInfraestructura,
          subcategories: subcategoriasParaBackend(newData.subcategories),
        });
      } else {
        response = await httpService.post("/v1/tipos-mantenimiento", {
          codigo: newData.codigo,
          nombre: newData.nombre,
          activo: newData.activo,
          aplica_industrial: newData.aplicaIndustrial,
          aplica_infraestructura: newData.aplicaInfraestructura,
          subcategories: subcategoriasParaBackend(newData.subcategories),
        });
      }

      if (response.data.success) {
        toast.success(selectedItem ? "Cambios guardados" : "Categoría creada", { id: loadingToast });
        invalidateConfigCache("/v1/tipos-mantenimiento");
        fetchData();
        setIsModalOpen(false);
      } else {
        toast.dismiss(loadingToast);
      }
    } catch (error) {
      console.error("Error al guardar:", error);
      toast.error(error.response?.data?.message || "No se pudo guardar la categoría", { id: loadingToast });
    }
  };

  const confirmDelete = async () => {
    const categoria = itemToDelete;
    const loadingToast = toast.loading("Procesando…");
    try {
      const response = await httpService.delete(`/v1/tipos-mantenimiento/${categoria.id}`);
      if (response.data.success) {
        // Si algún ticket la usa, el backend la retira en vez de borrarla y lo explica en el mensaje
        toast.success(response.data.message || "Categoría eliminada", { id: loadingToast });
        invalidateConfigCache("/v1/tipos-mantenimiento");
        fetchData();
      } else {
        toast.dismiss(loadingToast);
      }
    } catch (error) {
      console.error("Error al eliminar:", error);
      toast.error(error.response?.data?.message || "No se pudo eliminar la categoría", { id: loadingToast });
    } finally {
      setConfirmarAbierto(false);
    }
  };

  const consulta = normalizar(searchTerm.trim());
  const hayBusqueda = consulta.length > 0;
  const esActiva = (c) => verdadero(c.activo);

  const conteos = useMemo(
    () => ({
      activas: mantenimientosData.filter(esActiva).length,
      retiradas: mantenimientosData.filter((c) => !esActiva(c)).length,
      todas: mantenimientosData.length,
    }),
    [mantenimientosData]
  );

  const totalSubcategorias = useMemo(
    () => mantenimientosData.reduce((total, c) => total + (c.subcategories?.length ?? 0), 0),
    [mantenimientosData]
  );

  const categoriasVisibles = useMemo(
    () =>
      mantenimientosData
        .filter((c) => (filtro === "todas" ? true : filtro === "activas" ? esActiva(c) : !esActiva(c)))
        .map((c) => {
          const subs = (c.subcategories ?? []).map((sub) => ({
            ...sub,
            coincide: hayBusqueda && normalizar(sub.nombre).includes(consulta),
          }));
          const coincideCategoria =
            !hayBusqueda || normalizar(c.nombre).includes(consulta) || normalizar(c.codigo).includes(consulta);
          return { ...c, subs, visible: coincideCategoria || subs.some((s) => s.coincide) };
        })
        .filter((c) => c.visible)
        .sort((a, b) => String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es")),
    [mantenimientosData, filtro, consulta, hayBusqueda]
  );

  const cargandoPrimeraVez = loading && mantenimientosData.length === 0;
  const sinResultados = !cargandoPrimeraVez && categoriasVisibles.length === 0;

  let VacioIcono = Wrench;
  let vacioTitulo = "Aún no hay categorías";
  let vacioTexto = "Crea la primera categoría para poder clasificar los tickets de mantenimiento.";
  if (hayBusqueda) {
    VacioIcono = Search;
    vacioTitulo = `Sin resultados para “${searchTerm.trim()}”`;
    vacioTexto = "Ninguna categoría ni subcategoría coincide. Revisa la ortografía o busca por el código (por ejemplo TM-2374).";
  } else if (filtro === "retiradas") {
    VacioIcono = Archive;
    vacioTitulo = "No hay categorías retiradas";
    vacioTexto =
      "Cuando retiras una categoría deja de ofrecerse al crear tickets, pero sigue aquí para que el historial no pierda su clasificación.";
  }

  return (
    <div className="min-h-screen bg-[#F1F4F6] px-4 pb-16 pt-8 text-[#0F172A] md:px-8">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
        {/* ── Encabezado ── */}
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex min-w-0 flex-[1_1_480px] items-start gap-4">
            <div className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] border border-[#E3E8EE] bg-white text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
              <Wrench className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em]">Categorías de mantenimiento</h1>
              <p className="max-w-[64ch] text-[15px] leading-normal text-[#566375]">
                Clasifican los tickets de mantenimiento industrial y de infraestructura. Cada tarjeta muestra la
                categoría completa con sus subcategorías.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#2563EB] px-[18px] text-[15px] font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.12),0_4px_12px_rgba(37,99,235,0.18)] transition-colors duration-150 hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
            Nueva categoría
          </button>
        </header>

        {/* ── Búsqueda y filtros ── */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative block min-w-0 flex-[1_1_320px]">
            <span className="sr-only">Buscar categoría o subcategoría</span>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#66727F]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar categoría o subcategoría…"
              className="h-11 rounded-xl border-[#DCE2E9] bg-white pl-[42px] pr-3.5 text-base text-[#0F172A] md:text-[15px] shadow-none placeholder:text-[#66727F] focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/25"
            />
          </label>

          <div aria-label="Filtrar categorías" className="inline-flex flex-wrap gap-0.5 rounded-xl bg-[#E9EDF2] p-1">
            {FILTROS.map(({ clave, etiqueta }) => {
              const activo = filtro === clave;
              return (
                <button
                  key={clave}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => setFiltro(clave)}
                  className={`inline-flex h-9 items-center gap-2 rounded-[9px] px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    activo
                      ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_1px_1px_rgba(15,23,42,0.04)]"
                      : "text-[#475467] hover:text-[#0F172A]"
                  }`}
                >
                  {etiqueta}
                  <span className="text-xs font-semibold tabular-nums text-[#566375]">{conteos[clave]}</span>
                </button>
              );
            })}
          </div>

          <span className="text-sm tabular-nums text-[#566375]">{totalSubcategorias} subcategorías en total</span>
        </div>

        {/* ── Tarjetas ── */}
        {sinResultados ? (
          <div className="flex flex-col items-center gap-2.5 rounded-[18px] border border-[#E6EAEF] bg-white px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#F1F5F9] text-[#566375]">
              <VacioIcono className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base font-semibold">{vacioTitulo}</p>
            <p className="max-w-[52ch] text-sm leading-normal text-[#566375]">{vacioTexto}</p>
            {hayBusqueda ? (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="mt-1.5 inline-flex h-9 items-center rounded-[10px] border border-[#DCE2E9] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9]"
              >
                Limpiar búsqueda
              </button>
            ) : (
              conteos.todas === 0 && (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="mt-1.5 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1D4ED8]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Nueva categoría
                </button>
              )
            )}
          </div>
        ) : (
          <div
            className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] items-start gap-5 transition-opacity duration-200 ${
              loading && !cargandoPrimeraVez ? "opacity-60" : "opacity-100"
            }`}
            aria-busy={loading}
          >
            {cargandoPrimeraVez
              ? [0, 1, 2].map((i) => <TarjetaEsqueleto key={i} />)
              : categoriasVisibles.map((categoria) => (
                  <TarjetaCategoria
                    key={categoria.id}
                    categoria={categoria}
                    onVer={handleOpenView}
                    onEditar={handleOpenEdit}
                    onEliminar={pedirEliminar}
                  />
                ))}

            {!cargandoPrimeraVez && !hayBusqueda && filtro !== "retiradas" && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="flex min-h-[240px] flex-col items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-dashed border-[#CBD3DC] bg-transparent p-6 text-[#334155] transition-colors duration-150 hover:border-[#93B4FD] hover:bg-[#F5F8FF] hover:text-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E3E8EE] bg-white">
                  <Plus className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[15px] font-semibold">Nueva categoría</span>
                <span className="max-w-[28ch] text-center text-[13px] leading-snug text-[#566375]">
                  Agrega una categoría con sus subcategorías en un solo paso
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Confirmación de eliminación */}
      <AlertDialog open={confirmarAbierto} onOpenChange={setConfirmarAbierto}>
        <AlertDialogContent className="rounded-[20px] border-none shadow-2xl">
          <AlertDialogHeader>
            <div className="mb-1 flex items-center gap-3">
              <div className="rounded-[14px] bg-[#FEF3F2] p-3 text-[#B42318]">
                <Trash2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <AlertDialogTitle className="text-xl font-bold text-[#0F172A]">
                ¿Eliminar {itemToDelete?.nombre}?
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="leading-relaxed text-[#566375]">
              Si ningún ticket la usa, se elimina de forma definitiva. Si algún ticket ya la tiene registrada, no se
              borra: se retira para conservar el historial y deja de ofrecerse al crear tickets.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-2 gap-3">
            <AlertDialogCancel className="h-11 rounded-xl border-[#DCE2E9] text-[#0F172A]">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="h-11 rounded-xl bg-[#D92D20] font-semibold text-white hover:bg-[#B42318]"
            >
              Eliminar categoría
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal crear / editar / ver */}
      <UIModalMantenimiento
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        mode={modalMode}
        data={selectedItem}
        onSave={handleSave}
        onEdit={handleOpenEdit}
      />
    </div>
  );
}
