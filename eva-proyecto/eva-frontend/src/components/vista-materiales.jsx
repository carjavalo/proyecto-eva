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
import { Plus, Search, Package, PackageCheck, Eye, Pencil, Trash2, Ellipsis, RotateCw } from "lucide-react";
import UIModalMateriales from "@/components/modals/ui-modal-materiales";
import { STOCK_BAJO, ESTADOS_STOCK as ESTADOS, estadoDe, pesos, numero } from "@/utils/estadoStock";
import { toast } from "sonner";

// La vista ordena y filtra en el navegador, así que trae el catálogo completo por bloques
const POR_PAGINA_API = 500;
// Tarjetas que se muestran de entrada; el resto aparece con "Mostrar más"
const TARJETAS_POR_TANDA = 24;

const SOMBRA_TARJETA = "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)]";
const ENFOQUE = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]";

// Compara sin tildes ni mayúsculas ("tuberia" encuentra "Tubería")
const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const enteros = new Intl.NumberFormat("es-CO");

const FILTROS = [
  { clave: "todos", etiqueta: "Todos" },
  { clave: "disponible", etiqueta: "Disponibles" },
  { clave: "bajo", etiqueta: "Stock bajo" },
  { clave: "agotado", etiqueta: "Agotados" },
];

// Laravel responde 422 con { errors: { campo: ["mensaje"] } }; se muestra el primer mensaje concreto
const mensajeDeError = (error, respaldo) => {
  const errores = error.response?.data?.errors;
  const primero = errores && Object.values(errores).flat()[0];
  return primero || error.response?.data?.message || respaldo;
};

async function cargarCatalogo() {
  const params = { per_page: POR_PAGINA_API, sort_by: "nombre", sort_order: "asc" };
  const primera = await cachedGet("/v1/materiales", { ...params, page: 1 });
  if (!primera?.success) throw new Error(primera?.message || "Respuesta inesperada del servidor");

  let items = primera.data?.data ?? [];
  const paginas = Number(primera.data?.total_pages) || 1;
  if (paginas > 1) {
    const resto = await Promise.all(
      Array.from({ length: paginas - 1 }, (_, i) => cachedGet("/v1/materiales", { ...params, page: i + 2 }))
    );
    resto.forEach((res) => {
      items = items.concat(res?.data?.data ?? []);
    });
  }
  return items;
}

function TarjetaMaterial({ material, onVer, onEditar, onEliminar }) {
  const estado = ESTADOS[material.estado];

  return (
    <article className={`flex flex-col overflow-hidden rounded-[18px] border border-[#E6EAEF] bg-white ${SOMBRA_TARJETA}`}>
      <div className="flex items-start justify-between gap-2 pb-3 pl-4 pr-3.5 pt-3.5" style={{ background: estado.banda }}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="break-words text-base font-bold leading-[1.3] text-[#0F172A]">{material.nombre}</h2>
          <span className="text-[13px] tabular-nums text-[#566375]">{material.codigo || "Sin código"}</span>
        </div>
        {/* modal={false}: al abrir el diálogo de ver/eliminar desde el menú, Radix no deja la página sin clics */}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Más acciones para ${material.nombre}`}
              className={`inline-flex h-8 w-8 flex-none items-center justify-center rounded-[9px] text-[#566375] transition-colors duration-150 hover:bg-[rgba(15,23,42,0.06)] hover:text-[#0F172A] ${ENFOQUE}`}
            >
              <Ellipsis className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[180px] rounded-xl">
            <DropdownMenuItem onSelect={() => onVer(material)} className="gap-2 rounded-lg">
              <Eye className="h-4 w-4" aria-hidden="true" />
              Ver detalle
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onEliminar(material)}
              className="gap-2 rounded-lg text-[#B42318] focus:bg-[#FEF3F2] focus:text-[#B42318]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 px-4 pb-3.5 pt-3">
        <p
          className={`line-clamp-2 min-h-10 text-sm leading-[1.45] ${material.descripcion ? "text-[#566375]" : "text-[#66727F]"}`}
          title={material.descripcion || undefined}
        >
          {material.descripcion || "Sin descripción"}
        </p>

        <div className="mt-auto grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#566375]">Existencia</span>
            <span className="text-2xl font-bold leading-none tabular-nums text-[#0F172A]">
              {enteros.format(material.cantidad)}
            </span>
            <span
              className="inline-flex h-[22px] items-center gap-1.5 self-start whitespace-nowrap rounded-full px-2 text-xs font-semibold"
              style={{ background: estado.fondo, color: estado.color }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: estado.punto }} aria-hidden="true" />
              {estado.etiqueta}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <span className="text-xs font-semibold text-[#566375]">Precio unitario</span>
            {material.precio > 0 ? (
              <>
                <span className="text-[17px] font-semibold leading-[1.2] tabular-nums text-[#0F172A]">
                  {pesos.format(material.precio)}
                </span>
                <span className="text-xs tabular-nums text-[#566375]">Valor {pesos.format(material.valor)}</span>
              </>
            ) : (
              // El formulario guarda 0 cuando no se conoce el precio; "$ 0" se leería como gratis
              <span className="text-[15px] font-semibold leading-[1.35] text-[#66727F]">Sin precio</span>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pb-3.5 pt-2.5">
        <button
          type="button"
          onClick={() => onEditar(material)}
          className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#DCE2E9] bg-white text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:border-[#CBD3DC] hover:bg-[#F1F5F9] ${ENFOQUE}`}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Editar
        </button>
      </div>
    </article>
  );
}

function TarjetaEsqueleto() {
  return (
    <div className={`overflow-hidden rounded-[18px] border border-[#E6EAEF] bg-white ${SOMBRA_TARJETA}`} aria-hidden="true">
      <div className="flex animate-pulse flex-col gap-2 bg-[#F8FAFC] px-4 pb-3 pt-3.5">
        <div className="h-4 w-36 rounded bg-[#E9EDF2]" />
        <div className="h-3 w-16 rounded bg-[#EEF1F4]" />
      </div>
      <div className="flex animate-pulse flex-col gap-4 px-4 py-4">
        <div className="h-3.5 w-full rounded bg-[#F1F5F9]" />
        <div className="flex items-end justify-between">
          <div className="h-7 w-12 rounded bg-[#E9EDF2]" />
          <div className="h-5 w-20 rounded bg-[#F1F5F9]" />
        </div>
      </div>
      <div className="px-4 pb-3.5 pt-1">
        <div className="h-9 rounded-[10px] bg-[#F1F5F9]" />
      </div>
    </div>
  );
}

export default function VistaMateriales() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [visibles, setVisibles] = useState(TARJETAS_POR_TANDA);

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

  const [materialesData, setMaterialesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  // Al cambiar la búsqueda o el filtro se vuelve a la primera tanda de tarjetas
  useEffect(() => {
    setVisibles(TARJETAS_POR_TANDA);
  }, [searchTerm, filtro]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setMaterialesData(await cargarCatalogo());
      setErrorCarga(false);
    } catch (error) {
      console.error("Error al cargar materiales:", error);
      setErrorCarga(true);
      toast.error("No se pudieron cargar los materiales");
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

  const handleSave = async (newData) => {
    const loadingToast = toast.loading(selectedItem ? "Guardando cambios…" : "Registrando material…");
    try {
      const response = selectedItem
        ? await httpService.put(`/v1/materiales/${selectedItem.id}`, newData)
        : await httpService.post("/v1/materiales", newData);

      if (response.data.success) {
        toast.success(selectedItem ? "Cambios guardados" : "Material registrado", { id: loadingToast });
        invalidateConfigCache("/v1/materiales");
        fetchData();
        setIsModalOpen(false);
      } else {
        toast.dismiss(loadingToast);
      }
    } catch (error) {
      console.error("Error al guardar:", error);
      toast.error(mensajeDeError(error, "No se pudo guardar el material"), { id: loadingToast });
    }
  };

  const confirmDelete = async () => {
    const material = itemToDelete;
    const loadingToast = toast.loading("Eliminando material…");
    try {
      const response = await httpService.delete(`/v1/materiales/${material.id}`);
      if (response.data.success) {
        toast.success("Material eliminado", { id: loadingToast });
        invalidateConfigCache("/v1/materiales");
        fetchData();
      } else {
        toast.dismiss(loadingToast);
      }
    } catch (error) {
      console.error("Error al eliminar:", error);
      toast.error(mensajeDeError(error, "No se pudo eliminar el material"), { id: loadingToast });
    } finally {
      setConfirmarAbierto(false);
    }
  };

  const materiales = useMemo(
    () =>
      materialesData.map((m) => {
        const cantidad = numero(m.cantidad);
        const precio = numero(m.precio_unitario);
        return { ...m, cantidad, precio, valor: cantidad * precio, estado: estadoDe(cantidad) };
      }),
    [materialesData]
  );

  const conteos = useMemo(() => {
    const base = { todos: materiales.length, disponible: 0, bajo: 0, agotado: 0 };
    materiales.forEach((m) => {
      base[m.estado] += 1;
    });
    return base;
  }, [materiales]);

  const valorInventario = useMemo(() => materiales.reduce((total, m) => total + m.valor, 0), [materiales]);

  const consulta = normalizar(searchTerm.trim());
  const hayBusqueda = consulta.length > 0;

  const filtrados = useMemo(
    () =>
      materiales
        .filter((m) => filtro === "todos" || m.estado === filtro)
        .filter(
          (m) =>
            !hayBusqueda ||
            normalizar(m.nombre).includes(consulta) ||
            normalizar(m.codigo).includes(consulta) ||
            normalizar(m.descripcion).includes(consulta)
        )
        .sort(
          (a, b) =>
            ESTADOS[a.estado].rank - ESTADOS[b.estado].rank ||
            // numeric: "Tornillo 8" va antes que "Tornillo 10"
            String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es", { numeric: true })
        ),
    [materiales, filtro, consulta, hayBusqueda]
  );

  const enPantalla = filtrados.slice(0, visibles);
  const restantes = filtrados.length - enPantalla.length;

  const cargandoPrimeraVez = loading && materialesData.length === 0;
  const sinResultados = !cargandoPrimeraVez && !errorCarga && filtrados.length === 0;
  const mostrarNuevo = !cargandoPrimeraVez && !hayBusqueda && filtro === "todos" && restantes === 0;

  let VacioIcono = Package;
  let vacioTitulo = "Aún no hay materiales";
  let vacioTexto = "Registra los materiales que usa el equipo de mantenimiento para llevar su existencia y su precio.";
  if (hayBusqueda) {
    VacioIcono = Search;
    vacioTitulo = `Sin resultados para “${searchTerm.trim()}”`;
    const ejemplo = materiales.find((m) => m.codigo)?.codigo;
    vacioTexto = `Ningún material coincide. Prueba con otra palabra${ejemplo ? ` o con el código (por ejemplo ${ejemplo})` : ""}.`;
  } else if (filtro === "agotado") {
    VacioIcono = PackageCheck;
    vacioTitulo = "No hay materiales agotados";
    vacioTexto = "Todos los materiales del catálogo tienen existencia.";
  } else if (filtro === "bajo") {
    VacioIcono = PackageCheck;
    vacioTitulo = "Ningún material tiene stock bajo";
    vacioTexto = `Aquí aparecen los materiales que quedan con ${STOCK_BAJO} unidades o menos.`;
  } else if (filtro === "disponible") {
    vacioTitulo = "No hay materiales disponibles";
    vacioTexto = `Aquí aparecen los materiales con más de ${STOCK_BAJO} unidades.`;
  }

  return (
    <div className="min-h-screen bg-[#F1F4F6] px-4 pb-16 pt-8 text-[#0F172A] md:px-8">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
        {/* ── Encabezado ── */}
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex min-w-0 flex-[1_1_480px] items-start gap-4">
            <div className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] border border-[#E3E8EE] bg-white text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
              <Package className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em]">Materiales</h1>
              <p className="max-w-[64ch] text-[15px] leading-normal text-[#566375]">
                Catálogo de materiales para mantenimiento. Los que se están acabando se ven primero, con la tarjeta
                resaltada.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className={`inline-flex h-11 items-center gap-2 rounded-xl bg-[#2563EB] px-[18px] text-[15px] font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.12),0_4px_12px_rgba(37,99,235,0.18)] transition-colors duration-150 hover:bg-[#1D4ED8] ${ENFOQUE}`}
          >
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
            Nuevo material
          </button>
        </header>

        {/* ── Búsqueda y filtros ── */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative block min-w-0 flex-[1_1_300px]">
            <span className="sr-only">Buscar material</span>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#66727F]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre, código o descripción…"
              className="h-11 rounded-xl border-[#DCE2E9] bg-white pl-[42px] pr-3.5 text-base text-[#0F172A] shadow-none placeholder:text-[#66727F] focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/25 md:text-[15px]"
            />
          </label>

          <div aria-label="Filtrar por existencia" className="inline-flex flex-wrap gap-0.5 rounded-xl bg-[#E9EDF2] p-1">
            {FILTROS.map(({ clave, etiqueta }) => {
              const activo = filtro === clave;
              const estado = ESTADOS[clave];
              return (
                <button
                  key={clave}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => setFiltro(clave)}
                  className={`inline-flex h-9 items-center gap-2 rounded-[9px] px-3 text-sm font-semibold transition-colors duration-150 ${ENFOQUE} ${
                    activo
                      ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_1px_1px_rgba(15,23,42,0.04)]"
                      : "text-[#475467] hover:text-[#0F172A]"
                  }`}
                >
                  {estado && (
                    <span className="h-2 w-2 rounded-full" style={{ background: estado.punto }} aria-hidden="true" />
                  )}
                  {etiqueta}
                  <span className="text-xs font-semibold tabular-nums text-[#566375]">{conteos[clave]}</span>
                </button>
              );
            })}
          </div>

          {materiales.length > 0 && (
            <span className="text-sm tabular-nums text-[#566375]">
              Valor en inventario <span className="font-semibold text-[#0F172A]">{pesos.format(valorInventario)}</span>
            </span>
          )}
        </div>

        {/* ── Tarjetas ── */}
        {errorCarga && materialesData.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 rounded-[18px] border border-[#E6EAEF] bg-white px-6 py-12 text-center">
            <p className="text-base font-semibold">No se pudieron cargar los materiales</p>
            <p className="max-w-[52ch] text-sm leading-normal text-[#566375]">
              Revisa la conexión con el servidor e inténtalo de nuevo.
            </p>
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className={`mt-1.5 inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#DCE2E9] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] disabled:opacity-60 ${ENFOQUE}`}
            >
              <RotateCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Reintentar
            </button>
          </div>
        ) : sinResultados ? (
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
                className={`mt-1.5 inline-flex h-9 items-center rounded-[10px] border border-[#DCE2E9] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] ${ENFOQUE}`}
              >
                Limpiar búsqueda
              </button>
            ) : (
              conteos.todos === 0 && (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className={`mt-1.5 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1D4ED8] ${ENFOQUE}`}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Nuevo material
                </button>
              )
            )}
          </div>
        ) : (
          <>
            <div
              className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,270px),1fr))] items-stretch gap-4 transition-opacity duration-200 ${
                loading && !cargandoPrimeraVez ? "opacity-60" : "opacity-100"
              }`}
              aria-busy={loading}
            >
              {cargandoPrimeraVez
                ? [0, 1, 2, 3].map((i) => <TarjetaEsqueleto key={i} />)
                : enPantalla.map((material) => (
                    <TarjetaMaterial
                      key={material.id}
                      material={material}
                      onVer={handleOpenView}
                      onEditar={handleOpenEdit}
                      onEliminar={pedirEliminar}
                    />
                  ))}

              {mostrarNuevo && (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className={`flex min-h-[250px] flex-col items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-dashed border-[#CBD3DC] bg-transparent p-6 text-[#334155] transition-colors duration-150 hover:border-[#93B4FD] hover:bg-[#F5F8FF] hover:text-[#1E40AF] ${ENFOQUE}`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E3E8EE] bg-white">
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-[15px] font-semibold">Nuevo material</span>
                  <span className="max-w-[24ch] text-center text-[13px] leading-snug text-[#566375]">
                    El código se genera solo
                  </span>
                </button>
              )}
            </div>

            {restantes > 0 && (
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibles((n) => n + TARJETAS_POR_TANDA)}
                  className={`inline-flex h-10 items-center rounded-[10px] border border-[#DCE2E9] bg-white px-4 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:border-[#CBD3DC] hover:bg-[#F1F5F9] ${ENFOQUE}`}
                >
                  Mostrar {Math.min(restantes, TARJETAS_POR_TANDA)} más
                </button>
                <span className="text-[13px] tabular-nums text-[#566375]">
                  Viendo {enPantalla.length} de {filtrados.length}
                </span>
              </div>
            )}
          </>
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
              El material {itemToDelete?.codigo ? `${itemToDelete.codigo} ` : ""}se borra del catálogo de forma
              definitiva, junto con su existencia y su precio. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-2 gap-3">
            <AlertDialogCancel className="h-11 rounded-xl border-[#DCE2E9] text-[#0F172A]">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="h-11 rounded-xl bg-[#D92D20] font-semibold text-white hover:bg-[#B42318]"
            >
              Eliminar material
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal crear / editar / ver */}
      <UIModalMateriales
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
