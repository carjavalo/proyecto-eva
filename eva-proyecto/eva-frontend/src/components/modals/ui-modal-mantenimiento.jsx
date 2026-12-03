import { useState, useEffect } from "react";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { Wrench, Plus, Trash2, Factory, Building2, Check, Pencil } from "lucide-react";
import { ModalEva, Campo, Dato, ESTILO_CAMPO, BOTON_PRIMARIO, BOTON_SECUNDARIO, ENFOQUE } from "./eva-modal";
import { cn } from "@/lib/utils";

// Código provisional TM-XXXX para categorías nuevas
const generarCodigo = () => `TM-${Math.floor(1000 + Math.random() * 9000)}`;

const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

// La API puede mandar booleanos o 1/0; sin dato se asume que aplica / está activa
const verdadero = (valor) => (valor === undefined || valor === null ? true : Boolean(Number(valor)));

const LINEAS = [
  { campo: "aplicaIndustrial", etiqueta: "Industrial", Icono: Factory, texto: "Equipos industriales" },
  { campo: "aplicaInfraestructura", etiqueta: "Infraestructura", Icono: Building2, texto: "Edificio y locativos" },
];

function EstadoActiva({ activa }) {
  return activa ? (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[#ECFDF3] px-2.5 text-[13px] font-semibold text-[#067647]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#12B76A]" aria-hidden="true" />
      Activa
    </span>
  ) : (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[#F2F4F7] px-2.5 text-[13px] font-semibold text-[#475467]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#98A2B3]" aria-hidden="true" />
      Retirada
    </span>
  );
}

export default function UIModalMantenimiento({
  isOpen,
  onClose,
  mode = "add", // "add", "edit", "view"
  data = null,
  onSave,
  onEdit, // opcional: desde "Ver detalle" pasa a editar
}) {
  const [formData, setFormData] = useState({
    nombre: "",
    codigo: "",
    aplicaIndustrial: true,
    aplicaInfraestructura: true,
    activo: true,
    subcategories: [],
  });
  const [nuevaSub, setNuevaSub] = useState("");
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setNuevaSub("");
    setErrores({});
    setEnviando(false);
    if (mode === "add") {
      setFormData({
        nombre: "",
        codigo: generarCodigo(),
        aplicaIndustrial: true,
        aplicaInfraestructura: true,
        activo: true,
        subcategories: [],
      });
    } else if (data) {
      // Se conserva el id de cada subcategoría: si se recrearan, los tickets ya guardados
      // quedarían apuntando a registros que ya no existen.
      setFormData({
        codigo: data.codigo,
        nombre: data.nombre,
        // Las categorías creadas antes de esta opción sirven para las dos líneas
        aplicaIndustrial: verdadero(data.aplica_industrial),
        aplicaInfraestructura: verdadero(data.aplica_infraestructura),
        activo: verdadero(data.activo),
        subcategories: (data.subcategories ?? []).map((sc) => ({
          id: sc.id,
          nombre: sc.nombre,
          activo: verdadero(sc.activo),
          aplicaIndustrial: verdadero(sc.aplica_industrial),
          aplicaInfraestructura: verdadero(sc.aplica_infraestructura),
        })),
      });
    }
  }, [isOpen, mode, data]);

  const cambiar = (campo, valor) => {
    setFormData((prev) => ({ ...prev, [campo]: valor }));
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: undefined }));
  };

  const alternarLinea = (campo) => {
    setFormData((prev) => ({ ...prev, [campo]: !prev[campo] }));
    setErrores((prev) => ({ ...prev, lineas: undefined }));
  };

  const cambiarSub = (index, cambios) =>
    setFormData((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((sub, i) => (i === index ? { ...sub, ...cambios } : sub)),
    }));

  const agregarSub = () => {
    const nombre = nuevaSub.trim();
    if (!nombre) return;
    if (formData.subcategories.some((sub) => normalizar(sub.nombre) === normalizar(nombre))) {
      setErrores((prev) => ({ ...prev, nuevaSub: `Ya hay una subcategoría llamada “${nombre}”.` }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      subcategories: [
        ...prev.subcategories,
        {
          id: null,
          nombre,
          activo: true,
          aplicaIndustrial: prev.aplicaIndustrial,
          aplicaInfraestructura: prev.aplicaInfraestructura,
        },
      ],
    }));
    setNuevaSub("");
    setErrores((prev) => ({ ...prev, nuevaSub: undefined }));
  };

  // Cada subcategoría sirve a una o a las dos líneas; nunca puede quedar sin ninguna
  const alternarLineaSub = (index, campo) => {
    const sub = formData.subcategories[index];
    const otro = campo === "aplicaIndustrial" ? "aplicaInfraestructura" : "aplicaIndustrial";
    if (sub[campo] && !sub[otro]) return;
    cambiarSub(index, { [campo]: !sub[campo] });
  };

  // Quitar de la lista: el backend la borra si ningún ticket la usa; si alguno la usa, la retira
  const quitarSub = (index) =>
    setFormData((prev) => ({ ...prev, subcategories: prev.subcategories.filter((_, i) => i !== index) }));

  const validar = () => {
    const nuevos = {};
    if (!formData.nombre.trim()) nuevos.nombre = "Escribe el nombre de la categoría.";
    if (!formData.aplicaIndustrial && !formData.aplicaInfraestructura) {
      nuevos.lineas = "Marca al menos una línea: industrial o infraestructura.";
    }
    // Una subcategoría guardada con el nombre vacío se tomaría como quitada
    if (formData.subcategories.some((sub) => !String(sub.nombre ?? "").trim())) {
      nuevos.subcategorias = "Hay una subcategoría sin nombre. Escríbelo o quítala de la lista.";
    }
    return nuevos;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === "view") {
      onClose();
      return;
    }
    const nuevos = validar();
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      if (nuevos.nombre) document.getElementById("nombre")?.focus();
      return;
    }
    setEnviando(true);
    try {
      await onSave({
        ...formData,
        nombre: formData.nombre.trim(),
        subcategories: formData.subcategories.map((sub) => ({ ...sub, nombre: sub.nombre.trim() })),
      });
    } finally {
      setEnviando(false);
    }
  };

  const ambasLineas = formData.aplicaIndustrial && formData.aplicaInfraestructura;
  const activas = formData.subcategories.filter((sub) => sub.activo).length;

  if (mode === "view") {
    const subs = formData.subcategories;
    return (
      <ModalEva
        abierto={isOpen}
        onCerrar={onClose}
        Icono={Wrench}
        titulo={formData.nombre || "Categoría"}
        descripcion={`Código ${formData.codigo || "sin asignar"}`}
        onSubmit={handleSubmit}
        pie={
          <>
            <button type="button" onClick={onClose} className={BOTON_SECUNDARIO}>
              Cerrar
            </button>
            {onEdit && data && (
              <button type="button" onClick={() => onEdit(data)} className={BOTON_PRIMARIO}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Editar
              </button>
            )}
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 rounded-2xl bg-[#F8FAFC] p-4 sm:grid-cols-2">
          <Dato etiqueta="Estado">
            <EstadoActiva activa={formData.activo} />
          </Dato>
          <Dato etiqueta="Se ofrece en tickets">
            <div className="flex flex-wrap gap-3 text-sm font-medium text-[#334155]">
              {LINEAS.filter((l) => formData[l.campo]).map(({ campo, etiqueta, Icono }) => (
                <span key={campo} className="inline-flex items-center gap-1.5">
                  <Icono className="h-4 w-4 text-[#566375]" aria-hidden="true" />
                  {etiqueta}
                </span>
              ))}
            </div>
          </Dato>
        </div>
        <Dato etiqueta={subs.length === 0 ? "Sin subcategorías" : `${subs.length} ${subs.length === 1 ? "subcategoría" : "subcategorías"}`}>
          {subs.length > 0 && (
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {subs.map((sub, i) => (
                <li
                  key={sub.id ?? i}
                  className={cn(
                    "inline-flex h-7 items-center whitespace-nowrap rounded-lg px-2.5 text-[13px] font-medium",
                    sub.activo
                      ? "bg-[#F1F5F9] text-[#334155]"
                      : "bg-white text-[#566375] line-through decoration-[#98A2B3] shadow-[inset_0_0_0_1px_#E3E8EE]"
                  )}
                  title={sub.activo ? undefined : "Retirada: ya no se ofrece al crear tickets"}
                >
                  {sub.nombre}
                </li>
              ))}
            </ul>
          )}
        </Dato>
      </ModalEva>
    );
  }

  const esNueva = mode === "add";

  return (
    <ModalEva
      abierto={isOpen}
      onCerrar={onClose}
      Icono={Wrench}
      ancho="sm:max-w-[640px]"
      titulo={esNueva ? "Nueva categoría" : "Editar categoría"}
      descripcion={
        <>
          {esNueva ? "Se registra con el código " : "Código "}
          <span className="font-semibold tabular-nums text-[#0F172A]">{formData.codigo}</span>.
        </>
      }
      onSubmit={handleSubmit}
      pie={
        <>
          <button type="button" onClick={onClose} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>
            {enviando ? "Guardando…" : esNueva ? "Crear categoría" : "Guardar cambios"}
          </button>
        </>
      }
    >
      <Campo id="nombre" etiqueta="Nombre" error={errores.nombre}>
        <Input
          id="nombre"
          value={formData.nombre}
          onChange={(e) => cambiar("nombre", e.target.value)}
          placeholder="Por ejemplo: Eléctrico"
          autoFocus
          autoComplete="off"
          className={ESTILO_CAMPO}
          aria-invalid={errores.nombre ? true : undefined}
          aria-describedby={errores.nombre ? "nombre-nota" : undefined}
        />
      </Campo>

      <fieldset className="flex flex-col gap-2" aria-describedby="lineas-nota">
        <legend className="mb-2 text-sm font-semibold text-[#0F172A]">¿Para qué tickets sirve?</legend>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {LINEAS.map(({ campo, etiqueta, texto, Icono }) => {
            const marcada = formData[campo];
            return (
              <button
                key={campo}
                type="button"
                aria-pressed={marcada}
                onClick={() => alternarLinea(campo)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors duration-150",
                  marcada
                    ? "border-[#93B4FD] bg-[#F5F8FF] shadow-[inset_0_0_0_1px_#93B4FD]"
                    : "border-[#DCE2E9] bg-white hover:border-[#CBD3DC] hover:bg-[#F8FAFC]",
                  ENFOQUE
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 flex-none items-center justify-center rounded-[10px]",
                    marcada ? "bg-white text-[#2563EB]" : "bg-[#F1F5F9] text-[#566375]"
                  )}
                >
                  <Icono className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px] font-semibold text-[#0F172A]">{etiqueta}</span>
                  <span className="text-[13px] text-[#566375]">{texto}</span>
                </span>
                <span
                  className={cn(
                    "flex h-5 w-5 flex-none items-center justify-center rounded-md border",
                    marcada ? "border-[#2563EB] bg-[#2563EB] text-white" : "border-[#CBD3DC] bg-white"
                  )}
                  aria-hidden="true"
                >
                  {marcada && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
        <p id="lineas-nota" className={cn("text-[13px] leading-snug", errores.lineas ? "text-[#B42318]" : "text-[#566375]")}>
          {errores.lineas || "Solo se ofrece al crear tickets de las líneas marcadas."}
        </p>
      </fieldset>

      {!esNueva && (
        <div className="flex items-start justify-between gap-4 rounded-xl border border-[#E6EAEF] p-3.5">
          <div className="flex min-w-0 flex-col gap-0.5">
            <label htmlFor="activo" className="text-sm font-semibold text-[#0F172A]">
              Disponible al crear tickets
            </label>
            <p id="activo-nota" className="text-[13px] leading-snug text-[#566375]">
              Apágalo para retirarla: deja de ofrecerse, pero los tickets que ya la tienen la siguen mostrando.
            </p>
          </div>
          <Switch
            id="activo"
            checked={formData.activo}
            onCheckedChange={(valor) => cambiar("activo", valor)}
            aria-describedby="activo-nota"
            // min-h-0 / min-w-0: el mínimo táctil de 44 px para botones en tablet deformaba el interruptor
            className="mt-0.5 min-h-0 min-w-0 data-[state=checked]:bg-[#2563EB] data-[state=unchecked]:bg-[#CBD3DC]"
          />
        </div>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="subcategorias-titulo">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="subcategorias-titulo" className="text-sm font-semibold text-[#0F172A]">
            Subcategorías <span className="font-normal text-[#566375]">(opcional)</span>
          </h3>
          {formData.subcategories.length > 0 && (
            <span className="text-[13px] tabular-nums text-[#566375]">
              {activas} {activas === 1 ? "activa" : "activas"} de {formData.subcategories.length}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex gap-2">
            <label htmlFor="nueva-subcategoria" className="sr-only">
              Nombre de la nueva subcategoría
            </label>
            <Input
              id="nueva-subcategoria"
              value={nuevaSub}
              onChange={(e) => {
                setNuevaSub(e.target.value);
                if (errores.nuevaSub) setErrores((prev) => ({ ...prev, nuevaSub: undefined }));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  agregarSub();
                }
              }}
              placeholder="Nombre de la nueva subcategoría"
              autoComplete="off"
              className={ESTILO_CAMPO}
              aria-invalid={errores.nuevaSub ? true : undefined}
              aria-describedby={errores.nuevaSub ? "nueva-subcategoria-nota" : undefined}
            />
            <button
              type="button"
              onClick={agregarSub}
              disabled={!nuevaSub.trim()}
              className={cn(BOTON_SECUNDARIO, "flex-none px-3.5 disabled:cursor-not-allowed disabled:opacity-50")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Agregar
            </button>
          </div>
          {errores.nuevaSub && (
            <p id="nueva-subcategoria-nota" className="text-[13px] text-[#B42318]">
              {errores.nuevaSub}
            </p>
          )}
        </div>

        {formData.subcategories.length === 0 ? (
          <p className="rounded-xl bg-[#F8FAFC] px-4 py-3.5 text-[13px] leading-snug text-[#566375]">
            Sin subcategorías. Son opcionales y sirven para clasificar mejor los tickets, por ejemplo “Tomas” o
            “Iluminación” dentro de Eléctrico.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {formData.subcategories.map((sub, idx) => {
              const nombreVacio = !String(sub.nombre ?? "").trim();
              return (
                <li
                  key={sub.id ?? `nueva-${idx}`}
                  className={cn(
                    "flex flex-wrap items-center gap-2 rounded-xl border p-2",
                    sub.activo ? "border-[#E6EAEF] bg-white" : "border-[#EEF1F4] bg-[#F8FAFC]"
                  )}
                >
                  <div className="flex min-w-[180px] flex-1 items-center gap-2">
                    <Input
                      value={sub.nombre}
                      onChange={(e) => cambiarSub(idx, { nombre: e.target.value })}
                      aria-label={`Nombre de la subcategoría ${idx + 1}`}
                      aria-invalid={nombreVacio && errores.subcategorias ? true : undefined}
                      placeholder="Nombre de la subcategoría"
                      className={cn(
                        ESTILO_CAMPO,
                        "h-10",
                        !sub.activo && "text-[#566375] line-through decoration-[#98A2B3]"
                      )}
                    />
                    {!sub.activo && (
                      <span className="inline-flex h-6 flex-none items-center rounded-full bg-[#F2F4F7] px-2 text-xs font-semibold text-[#475467]">
                        Retirada
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {ambasLineas &&
                      LINEAS.map(({ campo, etiqueta }) => {
                        const puesta = sub[campo];
                        // La única línea que le queda no se puede apagar
                        const unica = puesta && !sub[campo === "aplicaIndustrial" ? "aplicaInfraestructura" : "aplicaIndustrial"];
                        return (
                          <button
                            key={campo}
                            type="button"
                            aria-pressed={puesta}
                            aria-disabled={unica || undefined}
                            onClick={() => alternarLineaSub(idx, campo)}
                            title={
                              unica
                                ? "Debe servir al menos a una línea"
                                : puesta
                                  ? `Se ofrece en tickets de ${etiqueta.toLowerCase()}`
                                  : `No se ofrece en tickets de ${etiqueta.toLowerCase()}`
                            }
                            className={cn(
                              "inline-flex h-8 items-center rounded-lg px-2.5 text-[13px] font-semibold transition-colors duration-150",
                              puesta
                                ? "bg-[#EFF4FF] text-[#1D4ED8]"
                                : "bg-white text-[#66727F] shadow-[inset_0_0_0_1px_#DCE2E9] hover:text-[#0F172A]",
                              puesta && (unica ? "cursor-not-allowed" : "hover:bg-[#E0EAFF]"),
                              ENFOQUE
                            )}
                            aria-label={etiqueta}
                          >
                            {/* En pantallas angostas "Infra." deja la fila de acciones en una sola línea */}
                            {campo === "aplicaInfraestructura" ? (
                              <>
                                <span className="sm:hidden">Infra.</span>
                                <span className="hidden sm:inline">{etiqueta}</span>
                              </>
                            ) : (
                              etiqueta
                            )}
                          </button>
                        );
                      })}
                    <button
                      type="button"
                      onClick={() => cambiarSub(idx, { activo: !sub.activo })}
                      title={sub.activo ? "Deja de ofrecerse al crear tickets" : "Vuelve a ofrecerse al crear tickets"}
                      className={cn(
                        "inline-flex h-8 items-center rounded-lg px-2.5 text-[13px] font-semibold text-[#475467] transition-colors duration-150 hover:bg-[#F1F5F9] hover:text-[#0F172A]",
                        ENFOQUE
                      )}
                    >
                      {sub.activo ? "Retirar" : "Reactivar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => quitarSub(idx)}
                      aria-label={`Quitar ${sub.nombre || "subcategoría"} de la lista`}
                      title="Quitar de la lista"
                      className={cn(
                        "inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#98A2B3] transition-colors duration-150 hover:bg-[#FEF3F2] hover:text-[#B42318]",
                        ENFOQUE
                      )}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {errores.subcategorias && <p className="text-[13px] text-[#B42318]">{errores.subcategorias}</p>}
        {!esNueva && formData.subcategories.some((sub) => sub.id) && (
          <p className="text-[13px] leading-snug text-[#566375]">
            Si quitas una subcategoría que ya usan algunos tickets, no se borra: queda retirada para conservar el historial.
          </p>
        )}
      </section>
    </ModalEva>
  );
}
