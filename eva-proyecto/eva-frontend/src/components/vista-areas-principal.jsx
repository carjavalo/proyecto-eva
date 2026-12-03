"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2, LayoutPanelTop, RotateCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cachedGet, invalidateConfigCache } from "@/services/configDataCache";
import httpService from "@/services/httpService";
import UIModalArea from "@/components/modals/ui-modal-area";
import UIModalEliminarArea from "@/components/modals/ui-modal-eliminar-area";
import ConfigPageSkeleton from "@/components/skeletons/ConfigPageSkeleton";
import { ESTILO_CAMPO, BOTON_PRIMARIO, BOTON_SECUNDARIO, ENFOQUE } from "@/components/modals/eva-modal";
import { formatoSede, formatoPiso, nivelDe, estiloNivel } from "@/utils/servicios";
import { cn } from "@/lib/utils";

/**
 * Áreas agrupadas por servicio (propuesta A2): a la izquierda los servicios que tienen áreas,
 * a la derecha las áreas del servicio elegido, de más a menos equipos, con alta en línea.
 */

const SIN_PISO = "ninguno";
const enteros = new Intl.NumberFormat("es-CO");
const plural = (n, uno, varios) => `${enteros.format(n)} ${n === 1 ? uno : varios}`;
const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
const numeroDe = (nombre) => Number(/\d+/.exec(nombre ?? "")?.[0] ?? 0);
const porNombre = (a, b) => String(a.name).localeCompare(String(b.name), "es", { numeric: true });

const ESTILO_SELECTOR = cn(
  ESTILO_CAMPO,
  "w-full justify-between data-[size=default]:h-11 data-[placeholder]:text-[#66727F] [&_svg]:text-[#566375]"
);
const BOTON_ICONO = cn(
  "inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[#566375] transition-colors duration-150 hover:bg-[#EEF2F6] hover:text-[#0F172A]",
  ENFOQUE
);
const PANEL = "rounded-2xl border border-[#E6EAEF] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)]";
// En escritorio los dos paneles ocupan el alto de la ventana y cada uno tiene su propio scroll
const ALTO_PANEL = "lg:h-[calc(100dvh-18rem)] lg:min-h-[520px] lg:max-h-[860px]";

export default function VistaAreasPrincipal() {
  const [areas, setAreas] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [pisos, setPisos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [fallo, setFallo] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [sede, setSede] = useState("todas");
  const [seleccionado, setSeleccionado] = useState(null);
  // Ids de las áreas creadas en esta visita: se marcan como "Nueva" y van arriba
  const [recientes, setRecientes] = useState([]);

  const [modalNueva, setModalNueva] = useState(false);
  // El área se conserva mientras el modal se anima al cerrar; si no, el título cambiaría a "Nueva área"
  const [editando, setEditando] = useState(null);
  const [edicionAbierta, setEdicionAbierta] = useState(false);
  const [eliminando, setEliminando] = useState(null);
  const [confirmarAbierto, setConfirmarAbierto] = useState(false);

  const cargar = async ({ fresco = false } = {}) => {
    if (fresco) invalidateConfigCache("/v1/areas");
    setFallo(false);
    try {
      const data = await cachedGet("/v1/areas", {});
      if (!data?.success) throw new Error(data?.message || "Respuesta sin éxito");
      setAreas(data.data || []);
      setServicios(data.servicios || []);
      setPisos(data.pisos || []);
    } catch (error) {
      console.error("Error cargando áreas:", error);
      setFallo(true);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  // Sedes presentes en los datos, de la que tiene más áreas a la que menos
  const sedes = useMemo(() => {
    const conteo = new Map();
    areas.forEach((a) => a.sede_nombre && conteo.set(a.sede_nombre, (conteo.get(a.sede_nombre) || 0) + 1));
    return [...conteo.entries()].sort((a, b) => b[1] - a[1]);
  }, [areas]);

  // Servicios con áreas. Si la búsqueda coincide con el servicio se ven todas sus áreas;
  // si solo coincide con algunas áreas (o con un piso), se ven esas.
  const grupos = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const mapa = new Map();
    areas.forEach((a) => {
      if (sede !== "todas" && a.sede_nombre !== sede) return;
      if (!mapa.has(a.servicio_id)) {
        mapa.set(a.servicio_id, {
          id: a.servicio_id,
          nombre: a.servicio_nombre ?? "Sin servicio",
          sede: a.sede_nombre,
          criticidad: a.criticidad,
          areas: [],
        });
      }
      mapa.get(a.servicio_id).areas.push(a);
    });
    const coincide = (a) => normalizar(a.name).includes(q) || normalizar(formatoPiso(a.piso_nombre)).includes(q);
    return [...mapa.values()]
      .map((g) => {
        const completo = !q || normalizar(g.nombre).includes(q);
        return {
          ...g,
          visibles: completo ? g.areas : g.areas.filter(coincide),
          parcial: !completo,
          equipos: g.areas.reduce((suma, a) => suma + (Number(a.total_equipos) || 0), 0),
        };
      })
      .filter((g) => g.visibles.length > 0)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [areas, sede, busqueda]);

  const actual = grupos.find((g) => g.id === seleccionado) ?? grupos[0] ?? null;

  const elegirServicio = (id) => setSeleccionado(Number(id));

  // Lo creado o editado se refleja de inmediato; la caché se invalida para la próxima visita
  const alGuardar = (guardada, { nueva }) => {
    invalidateConfigCache("/v1/areas");
    if (!guardada || guardada === true) return cargar({ fresco: true });
    setAreas((prev) => (nueva ? [...prev, guardada] : prev.map((a) => (a.id === guardada.id ? guardada : a))));
    if (nueva) {
      setRecientes((prev) => [guardada.id, ...prev]);
      setSeleccionado(guardada.servicio_id);
      // Si los filtros la dejarían oculta, se quitan para que se vea dónde quedó
      if (sede !== "todas" && guardada.sede_nombre !== sede) setSede("todas");
      setBusqueda("");
    }
  };

  const pedirEditar = (area) => {
    setEditando(area);
    setEdicionAbierta(true);
  };

  const pedirEliminar = (area) => {
    setEliminando(area);
    setConfirmarAbierto(true);
  };

  if (cargando && areas.length === 0) {
    return <ConfigPageSkeleton columns={4} rows={6} accentColor="blue" />;
  }

  return (
    <div className="min-h-screen bg-[#F1F4F6] px-4 py-6 text-[#0F172A] md:px-8 md:py-8">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex min-w-0 flex-[1_1_480px] items-start gap-4">
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] border border-[#E3E8EE] bg-white text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
              <LayoutPanelTop className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em]">Áreas</h1>
              <p className="max-w-[66ch] text-[15px] leading-normal text-[#566375]">
                Elige un servicio para ver y ordenar sus áreas. Cada área hereda la sede y la criticidad de su servicio.
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setModalNueva(true)} className={BOTON_PRIMARIO}>
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
            Nueva área
          </button>
        </header>

        <div className="flex flex-wrap items-center gap-3">
          <label className="relative block min-w-0 flex-[1_1_280px]">
            <span className="sr-only">Buscar servicio o área</span>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#66727F]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar un servicio, un área o un piso…"
              autoComplete="off"
              className={cn(ESTILO_CAMPO, "pl-11")}
            />
          </label>
          <div
            role="group"
            aria-label="Filtrar por sede"
            className="inline-flex max-w-full flex-wrap gap-0.5 rounded-xl bg-[#E9EDF2] p-1"
          >
            {[["todas", "Todas", areas.length], ...sedes.map(([nombre, n]) => [nombre, formatoSede(nombre), n])].map(
              ([clave, etiqueta, n]) => {
                const activo = sede === clave;
                return (
                  <button
                    key={clave}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => setSede(clave)}
                    className={cn(
                      "inline-flex h-9 items-center gap-2 rounded-[9px] px-3 text-sm font-semibold transition-colors duration-150",
                      activo
                        ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_1px_1px_rgba(15,23,42,0.04)]"
                        : "text-[#475467] hover:text-[#0F172A]",
                      ENFOQUE
                    )}
                  >
                    {etiqueta}
                    <span className="text-xs font-semibold tabular-nums text-[#566375]">{n}</span>
                  </button>
                );
              }
            )}
          </div>
        </div>

        {fallo ? (
          <section className={cn(PANEL, "flex flex-col items-center gap-3 px-6 py-14 text-center")}>
            <p className="text-base font-semibold">No se pudieron cargar las áreas</p>
            <p className="max-w-[52ch] text-sm text-[#566375]">Revisa la conexión con el servidor e inténtalo de nuevo.</p>
            <button type="button" onClick={() => cargar({ fresco: true })} className={BOTON_SECUNDARIO}>
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              Reintentar
            </button>
          </section>
        ) : grupos.length === 0 ? (
          <section className={cn(PANEL, "flex flex-col items-center gap-2.5 px-6 py-14 text-center")}>
            <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#F1F5F9] text-[#566375]">
              <Search className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <p className="text-base font-semibold">
              {busqueda.trim() ? `Sin resultados para “${busqueda.trim()}”` : "No hay áreas en esta sede"}
            </p>
            <p className="max-w-[52ch] text-sm leading-normal text-[#566375]">
              {busqueda.trim()
                ? "Ningún servicio ni área coincide. Prueba con otra palabra o con un piso (“piso 2”)."
                : "Cambia de sede o crea una área nueva."}
            </p>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
            <ListaServicios grupos={grupos} actual={actual} onElegir={elegirServicio} />
            <SelectorServicioMovil grupos={grupos} actual={actual} onElegir={elegirServicio} />
            <PanelServicio
              key={actual.id}
              grupo={actual}
              pisos={pisos}
              recientes={recientes}
              busqueda={busqueda.trim()}
              onCreada={(area) => alGuardar(area, { nueva: true })}
              onEditar={pedirEditar}
              onEliminar={pedirEliminar}
            />
          </div>
        )}
      </div>

      <UIModalArea
        isOpen={modalNueva}
        servicios={servicios}
        pisos={pisos}
        servicioInicial={actual?.id ?? null}
        onClose={(guardada) => {
          setModalNueva(false);
          if (guardada) alGuardar(guardada, { nueva: true });
        }}
      />
      <UIModalArea
        isOpen={edicionAbierta}
        area={editando}
        servicios={servicios}
        pisos={pisos}
        onClose={(guardada) => {
          setEdicionAbierta(false);
          if (guardada) alGuardar(guardada, { nueva: false });
        }}
      />
      <UIModalEliminarArea
        isOpen={confirmarAbierto}
        area={eliminando}
        onClose={() => setConfirmarAbierto(false)}
        onSuccess={(borrada) => {
          invalidateConfigCache("/v1/areas");
          setAreas((prev) => prev.filter((a) => a.id !== borrada.id));
        }}
      />
    </div>
  );
}

function PuntoNivel({ criticidad, className }) {
  return (
    <span
      className={cn("h-2 w-2 flex-none rounded-full", className)}
      style={{ background: estiloNivel(nivelDe({ criticidad })).punto }}
      aria-hidden="true"
    />
  );
}

/** Columna izquierda (escritorio): servicios con su número de áreas. */
function ListaServicios({ grupos, actual, onElegir }) {
  const lista = useRef(null);

  // Si el servicio elegido queda fuera de la parte visible (p. ej. tras crear un área en él), se trae a la vista
  useEffect(() => {
    const contenedor = lista.current;
    const activo = contenedor?.querySelector('[aria-current="true"]');
    if (!contenedor || !activo) return;
    // La lista es `relative`, así que offsetTop ya se mide desde su borde
    const arriba = activo.offsetTop;
    const abajo = arriba + activo.offsetHeight;
    if (arriba < contenedor.scrollTop || abajo > contenedor.scrollTop + contenedor.clientHeight) {
      contenedor.scrollTop = arriba - (contenedor.clientHeight - activo.offsetHeight) / 2;
    }
  }, [actual?.id]);

  return (
    <nav aria-label="Servicios" className={cn(PANEL, ALTO_PANEL, "hidden flex-col overflow-hidden lg:flex")}>
      <div className="flex items-baseline justify-between border-b border-[#EEF1F4] px-[18px] pb-3 pt-4 text-[13px] font-semibold text-[#566375]">
        <span>Servicios con áreas</span>
        <span className="tabular-nums">{grupos.length}</span>
      </div>
      <ul
        ref={lista}
        className="relative min-h-0 flex-1 overflow-y-auto p-1.5 [scrollbar-color:#CBD3DC_transparent] [scrollbar-width:thin]"
      >
        {grupos.map((g) => {
          const activo = g.id === actual?.id;
          const cantidad = g.visibles.length;
          return (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => onElegir(g.id)}
                aria-current={activo ? "true" : undefined}
                className={cn(
                  "grid w-full grid-cols-[8px_minmax(0,1fr)_auto] items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors duration-150",
                  activo ? "bg-[#EEF4FF]" : "hover:bg-[#F4F6F9]",
                  ENFOQUE
                )}
              >
                <PuntoNivel criticidad={g.criticidad} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold text-[#0F172A]" title={g.nombre}>
                    {g.nombre}
                  </span>
                  <span className={cn("text-xs", g.parcial ? "text-[#1D4ED8]" : "text-[#566375]")}>
                    {g.parcial
                      ? cantidad === g.areas.length
                        ? plural(cantidad, "área coincide", "áreas coinciden")
                        : `${cantidad} de ${plural(g.areas.length, "área", "áreas")} ${cantidad === 1 ? "coincide" : "coinciden"}`
                      : `${formatoSede(g.sede) ?? "Sin sede"} · ${plural(g.equipos, "equipo", "equipos")}`}
                  </span>
                </span>
                <span
                  className={cn(
                    "inline-flex h-[22px] min-w-7 items-center justify-center rounded-full px-[7px] text-xs font-bold tabular-nums",
                    activo ? "bg-[#DCE7FE] text-[#1D4ED8]" : "bg-[#F1F4F7] text-[#475467]"
                  )}
                >
                  <span className="sr-only">{plural(cantidad, "área", "áreas")}: </span>
                  {cantidad}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** En pantallas angostas la lista de servicios se vuelve un selector. */
function SelectorServicioMovil({ grupos, actual, onElegir }) {
  return (
    <div className="flex flex-col gap-1.5 lg:hidden">
      <label htmlFor="area-servicio-movil" className="text-sm font-semibold text-[#0F172A]">
        Servicio
      </label>
      <Select value={actual ? String(actual.id) : ""} onValueChange={onElegir}>
        <SelectTrigger id="area-servicio-movil" className={cn(ESTILO_SELECTOR, "bg-white")}>
          <SelectValue placeholder="Elegir servicio" />
        </SelectTrigger>
        <SelectContent className="max-h-[60vh] rounded-xl">
          {grupos.map((g) => (
            <SelectItem key={g.id} value={String(g.id)} className="rounded-lg">
              <PuntoNivel criticidad={g.criticidad} />
              {g.nombre}
              <span className="text-xs tabular-nums text-[#566375]">· {g.visibles.length}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Columna derecha: encabezado del servicio, alta en línea y sus áreas. */
function PanelServicio({ grupo, pisos, recientes, busqueda, onCreada, onEditar, onEliminar }) {
  const [agregando, setAgregando] = useState(false);
  const estilo = estiloNivel(nivelDe(grupo));
  const sede = formatoSede(grupo.sede);

  const ordenadas = useMemo(
    () =>
      grupo.visibles.slice().sort((a, b) => {
        const ra = recientes.indexOf(a.id);
        const rb = recientes.indexOf(b.id);
        if (ra !== -1 || rb !== -1) return (ra === -1 ? Infinity : ra) - (rb === -1 ? Infinity : rb);
        return (Number(b.total_equipos) || 0) - (Number(a.total_equipos) || 0) || porNombre(a, b);
      }),
    [grupo.visibles, recientes]
  );
  const maximo = Math.max(1, ...grupo.visibles.map((a) => Number(a.total_equipos) || 0));
  const vacias = grupo.areas.filter((a) => !Number(a.total_equipos)).length;

  let pie;
  if (grupo.parcial) {
    pie =
      grupo.visibles.length === grupo.areas.length
        ? `Todas sus áreas coinciden con “${busqueda}”.`
        : `Mostrando ${grupo.visibles.length} de ${plural(grupo.areas.length, "área", "áreas")}: las que coinciden con “${busqueda}”.`;
  } else if (vacias) {
    pie = `${plural(vacias, "área no tiene", "áreas no tienen")} equipos: se pueden eliminar.`;
  } else {
    pie = "Todas las áreas tienen al menos un equipo.";
  }

  return (
    <section aria-labelledby="area-servicio-titulo" className={cn(PANEL, ALTO_PANEL, "flex flex-col overflow-hidden")}>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EEF1F4] px-5 pb-[18px] pt-5 sm:px-6">
        <div className="flex min-w-0 flex-col gap-2">
          <h2 id="area-servicio-titulo" className="break-words text-xl font-bold leading-tight tracking-[-0.01em]">
            {grupo.nombre}
          </h2>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[13px] text-[#566375]">
            <span
              className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold"
              style={{ background: estilo.fondo, color: estilo.color }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: estilo.punto }} aria-hidden="true" />
              Criticidad {estilo.nombre.toLowerCase()}
            </span>
            <span>Responder en {estilo.plazo}</span>
            {sede && <span>{sede}</span>}
            <span className="tabular-nums">
              {plural(grupo.areas.length, "área", "áreas")} · {plural(grupo.equipos, "equipo", "equipos")}
            </span>
          </div>
        </div>
        {!agregando && (
          <button type="button" onClick={() => setAgregando(true)} className={cn(BOTON_SECUNDARIO, "h-10 px-3.5 text-sm")}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Agregar área aquí
          </button>
        )}
      </div>

      {agregando && (
        <AltaEnLinea grupo={grupo} pisos={pisos} onCreada={onCreada} onCerrar={() => setAgregando(false)} />
      )}

      <div
        aria-hidden="true"
        className="hidden h-[42px] grid-cols-[minmax(0,1fr)_110px_180px_76px] items-center gap-4 border-b border-[#EEF1F4] px-6 text-[13px] font-semibold text-[#566375] sm:grid"
      >
        <span>Área</span>
        <span>Piso</span>
        <span>Equipos</span>
        <span className="text-right">Acciones</span>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto [scrollbar-color:#CBD3DC_transparent] [scrollbar-width:thin]">
        {ordenadas.map((a) => {
          const equipos = Number(a.total_equipos) || 0;
          const piso = formatoPiso(a.piso_nombre);
          const nueva = recientes.includes(a.id);
          return (
            <li
              key={a.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-[#F1F4F7] px-5 py-2.5 transition-colors duration-150 hover:bg-[#F8FAFC] sm:min-h-[52px] sm:grid-cols-[minmax(0,1fr)_110px_180px_76px] sm:px-6"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="break-words text-[15px] font-semibold text-[#0F172A]">{a.name}</span>
                  {nueva && (
                    <span className="inline-flex h-5 items-center rounded-full bg-[#ECFDF3] px-[7px] text-[11px] font-bold text-[#067647]">
                      Nueva
                    </span>
                  )}
                </span>
                <span className="text-[13px] text-[#566375] sm:hidden">
                  {piso ?? "Sin piso"} · {plural(equipos, "equipo", "equipos")}
                </span>
              </div>
              <span className={cn("hidden text-sm sm:block", piso ? "text-[#0F172A]" : "text-[#66727F]")}>
                {piso ?? "Sin piso"}
              </span>
              <span className="hidden items-center gap-2.5 sm:flex">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1F4]" aria-hidden="true">
                  <span
                    className="block h-full rounded-full bg-[#2563EB]"
                    style={{ width: `${Math.round((equipos / maximo) * 100)}%` }}
                  />
                </span>
                <span
                  className={cn(
                    "w-9 text-right text-sm font-semibold tabular-nums",
                    equipos ? "text-[#0F172A]" : "text-[#66727F]"
                  )}
                >
                  {enteros.format(equipos)}
                  <span className="sr-only"> {equipos === 1 ? "equipo" : "equipos"}</span>
                </span>
              </span>
              <span className="flex justify-end gap-0.5">
                <button
                  type="button"
                  onClick={() => onEditar(a)}
                  className={BOTON_ICONO}
                  aria-label={`Editar ${a.name}`}
                  title="Editar"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onEliminar(a)}
                  className={cn(BOTON_ICONO, "hover:bg-[#FEF3F2] hover:text-[#B42318]")}
                  aria-label={`Eliminar ${a.name}`}
                  title={equipos ? "Tiene equipos: no se puede eliminar" : "Eliminar"}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </span>
            </li>
          );
        })}
      </ul>

      <p className="border-t border-[#EEF1F4] bg-[#FAFBFC] px-5 py-3 text-[13px] text-[#566375] sm:px-6">{pie}</p>
    </section>
  );
}

/**
 * Alta rápida dentro del servicio que se está viendo. Queda abierta después de guardar
 * para poder agregar varias seguidas (por ejemplo, cubículos).
 */
function AltaEnLinea({ grupo, pisos, onCreada, onCerrar }) {
  const [nombre, setNombre] = useState("");
  const [pisoId, setPisoId] = useState(SIN_PISO);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const campo = useRef(null);

  const pisosConNumero = useMemo(
    () => pisos.filter((pi) => formatoPiso(pi.name)).sort((a, b) => numeroDe(a.name) - numeroDe(b.name)),
    [pisos]
  );
  const sede = formatoSede(grupo.sede);

  const guardar = async (e) => {
    e.preventDefault();
    const limpio = nombre.trim().replace(/\s+/g, " ");
    if (!limpio) {
      setError("Escribe el nombre del área.");
      campo.current?.focus();
      return;
    }
    if (grupo.areas.some((a) => normalizar(a.name).trim() === normalizar(limpio))) {
      setError(`Ya existe un área con ese nombre en ${grupo.nombre}.`);
      campo.current?.focus();
      return;
    }
    setEnviando(true);
    try {
      const res = await httpService.post("/v1/areas", {
        name: limpio,
        servicio_id: grupo.id,
        piso_id: pisoId === SIN_PISO ? null : Number(pisoId),
      });
      if (!res.data.success) throw new Error(res.data.message);
      onCreada(res.data.data);
      setNombre("");
      setAviso(`${limpio} quedó creada. Escribe la siguiente o cierra con Cancelar.`);
      campo.current?.focus();
    } catch (err) {
      console.error("Error al crear área:", err);
      const mensaje = err.response?.data?.errors?.name?.[0];
      if (mensaje?.startsWith("Ya existe")) {
        setError(mensaje);
      } else {
        toast.error(err.response?.data?.message || "No se pudo crear el área");
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form
      onSubmit={guardar}
      onKeyDown={(e) => e.key === "Escape" && onCerrar()}
      noValidate
      className="flex flex-col gap-2 border-b border-[#EEF1F4] bg-[#F8FAFC] px-5 py-3.5 sm:px-6"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <label htmlFor="area-nueva-nombre" className="sr-only">
          Nombre del área
        </label>
        <Input
          ref={campo}
          id="area-nueva-nombre"
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            setError("");
            setAviso("");
          }}
          placeholder="Nombre de la nueva área"
          maxLength={100}
          autoFocus
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby="area-nueva-nota"
          className={cn(ESTILO_CAMPO, "h-10 min-w-0 flex-1")}
        />
        <label htmlFor="area-nueva-piso" className="sr-only">
          Piso
        </label>
        <Select value={pisoId} onValueChange={setPisoId}>
          <SelectTrigger id="area-nueva-piso" className={cn(ESTILO_SELECTOR, "data-[size=default]:h-10 sm:w-[140px]")}>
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
        <div className="flex gap-2">
          <button type="submit" disabled={enviando} className={cn(BOTON_PRIMARIO, "h-10 flex-1 px-4 text-sm sm:flex-none")}>
            {enviando ? "Guardando…" : "Guardar"}
          </button>
          <button type="button" onClick={onCerrar} className={cn(BOTON_SECUNDARIO, "h-10 flex-1 px-3.5 text-sm sm:flex-none")}>
            Cancelar
          </button>
        </div>
      </div>
      <p
        id="area-nueva-nota"
        aria-live="polite"
        className={cn("text-[13px]", error ? "text-[#B42318]" : aviso ? "text-[#067647]" : "text-[#566375]")}
      >
        {error || aviso || `Se crea dentro de ${grupo.nombre}${sede ? ` (${sede})` : ""}.`}
      </p>
    </form>
  );
}
