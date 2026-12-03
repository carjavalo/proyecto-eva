import { useState, useEffect } from "react";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Package, Pencil } from "lucide-react";
import { ModalEva, Campo, Dato, ESTILO_CAMPO, ESTILO_AREA, BOTON_PRIMARIO, BOTON_SECUNDARIO } from "./eva-modal";
import { STOCK_BAJO, ESTADOS_STOCK, estadoDe, pesos, numero } from "@/utils/estadoStock";
import { cn } from "@/lib/utils";

const enteros = new Intl.NumberFormat("es-CO");

// Código provisional MAT-XXXX; el backend valida que no esté repetido
const generarCodigo = () => `MAT-${Math.floor(1000 + Math.random() * 9000)}`;

const FORMULARIO_VACIO = { codigo: "", nombre: "", descripcion: "", cantidad: "0", precio_unitario: "" };

function EstadoStock({ cantidad }) {
  const estado = ESTADOS_STOCK[estadoDe(cantidad)];
  return (
    <span
      className="inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-xs font-semibold"
      style={{ background: estado.fondo, color: estado.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: estado.punto }} aria-hidden="true" />
      {estado.etiqueta}
    </span>
  );
}

export default function UIModalMateriales({
  isOpen,
  onClose,
  mode = "add", // "add", "edit", "view"
  data = null,
  onSave,
  onEdit, // opcional: desde "Ver detalle" pasa a editar
}) {
  // Los números se guardan como texto mientras se escriben, para poder borrar el campo sin que salte a 0
  const [formData, setFormData] = useState(FORMULARIO_VACIO);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrores({});
    setEnviando(false);
    if (mode === "add") {
      setFormData({ ...FORMULARIO_VACIO, codigo: generarCodigo() });
    } else if (data) {
      const precio = numero(data.precio_unitario);
      setFormData({
        codigo: data.codigo || "",
        nombre: data.nombre || "",
        descripcion: data.descripcion || "",
        cantidad: String(numero(data.cantidad)),
        precio_unitario: precio > 0 ? String(precio) : "",
      });
    }
  }, [isOpen, mode, data]);

  const cambiar = (campo, valor) => {
    setFormData((prev) => ({ ...prev, [campo]: valor }));
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: undefined }));
  };

  const cantidad = Math.max(0, Math.trunc(numero(formData.cantidad)));
  const precio = numero(formData.precio_unitario);

  const validar = () => {
    const nuevos = {};
    if (!formData.nombre.trim()) nuevos.nombre = "Escribe el nombre del material.";
    if (formData.cantidad !== "" && (!Number.isInteger(Number(formData.cantidad)) || Number(formData.cantidad) < 0)) {
      nuevos.cantidad = "La existencia debe ser un número entero, 0 o mayor.";
    }
    if (formData.precio_unitario !== "" && !(Number(formData.precio_unitario) >= 0)) {
      nuevos.precio_unitario = "El precio debe ser 0 o mayor.";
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
      document.getElementById(Object.keys(nuevos)[0])?.focus();
      return;
    }

    setEnviando(true);
    try {
      await onSave({
        codigo: formData.codigo,
        nombre: formData.nombre.trim(),
        descripcion: formData.descripcion.trim() || null,
        cantidad,
        // Vacío = aún no se conoce el precio
        precio_unitario: formData.precio_unitario === "" ? null : precio,
      });
    } finally {
      setEnviando(false);
    }
  };

  // Solo se enlaza la nota si existe: los campos con ayuda siempre la tienen, el nombre solo si hay error
  const describir = (campo, tieneAyuda = true) => ({
    "aria-invalid": errores[campo] ? true : undefined,
    "aria-describedby": tieneAyuda || errores[campo] ? `${campo}-nota` : undefined,
  });

  if (mode === "view") {
    const precioVista = numero(data?.precio_unitario);
    const cantidadVista = numero(data?.cantidad);
    return (
      <ModalEva
        abierto={isOpen}
        onCerrar={onClose}
        Icono={Package}
        titulo={data?.nombre || "Material"}
        descripcion={`Código ${data?.codigo || "sin asignar"}`}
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
        <div className="grid grid-cols-1 gap-4 rounded-2xl bg-[#F8FAFC] p-4 sm:grid-cols-3">
          <Dato etiqueta="Existencia">
            <div className="flex flex-col items-start gap-1.5">
              <span className="text-2xl font-bold leading-none tabular-nums">{enteros.format(cantidadVista)}</span>
              <EstadoStock cantidad={cantidadVista} />
            </div>
          </Dato>
          <Dato etiqueta="Precio unitario">
            {precioVista > 0 ? (
              <span className="text-lg font-semibold tabular-nums">{pesos.format(precioVista)}</span>
            ) : (
              <span className="font-semibold text-[#66727F]">Sin precio</span>
            )}
          </Dato>
          <Dato etiqueta="Valor en inventario">
            {precioVista > 0 ? (
              <span className="text-lg font-semibold tabular-nums">{pesos.format(precioVista * cantidadVista)}</span>
            ) : (
              <span className="text-[#66727F]">—</span>
            )}
          </Dato>
        </div>
        <Dato etiqueta="Descripción">
          {data?.descripcion ? (
            <p className="whitespace-pre-line leading-relaxed text-[#334155]">{data.descripcion}</p>
          ) : (
            <p className="text-[#66727F]">Sin descripción</p>
          )}
        </Dato>
      </ModalEva>
    );
  }

  const esNuevo = mode === "add";

  return (
    <ModalEva
      abierto={isOpen}
      onCerrar={onClose}
      Icono={Package}
      titulo={esNuevo ? "Nuevo material" : "Editar material"}
      descripcion={
        esNuevo ? (
          <>
            Se registra con el código <span className="font-semibold tabular-nums text-[#0F172A]">{formData.codigo}</span>.
          </>
        ) : (
          <>
            Código <span className="font-semibold tabular-nums text-[#0F172A]">{formData.codigo}</span>. El código no se
            puede cambiar.
          </>
        )
      }
      onSubmit={handleSubmit}
      pie={
        <>
          <button type="button" onClick={onClose} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>
            {enviando ? "Guardando…" : esNuevo ? "Registrar material" : "Guardar cambios"}
          </button>
        </>
      }
    >
      <Campo id="nombre" etiqueta="Nombre" error={errores.nombre}>
        <Input
          id="nombre"
          value={formData.nombre}
          onChange={(e) => cambiar("nombre", e.target.value)}
          placeholder="Por ejemplo: Cable THHN 12 AWG"
          maxLength={100}
          autoFocus
          autoComplete="off"
          className={ESTILO_CAMPO}
          {...describir("nombre", false)}
        />
      </Campo>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Campo
          id="cantidad"
          etiqueta={esNuevo ? "Existencia inicial" : "Existencia"}
          error={errores.cantidad}
          ayuda={
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <EstadoStock cantidad={cantidad} />
              <span>con {STOCK_BAJO} o menos es stock bajo</span>
            </span>
          }
        >
          <Input
            id="cantidad"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={formData.cantidad}
            onChange={(e) => cambiar("cantidad", e.target.value)}
            className={cn(ESTILO_CAMPO, "tabular-nums")}
            {...describir("cantidad")}
          />
        </Campo>

        <Campo
          id="precio_unitario"
          etiqueta="Precio unitario"
          opcional
          error={errores.precio_unitario}
          ayuda={
            precio > 0
              ? `Valor en inventario: ${pesos.format(precio * cantidad)}`
              : "Déjalo vacío si aún no lo conoces."
          }
        >
          <div className="relative">
            <span
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-[#566375]"
              aria-hidden="true"
            >
              $
            </span>
            <Input
              id="precio_unitario"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={formData.precio_unitario}
              onChange={(e) => cambiar("precio_unitario", e.target.value)}
              placeholder="0"
              className={cn(ESTILO_CAMPO, "pl-7 tabular-nums")}
              {...describir("precio_unitario")}
            />
          </div>
        </Campo>
      </div>

      <Campo id="descripcion" etiqueta="Descripción" opcional>
        <Textarea
          id="descripcion"
          value={formData.descripcion}
          onChange={(e) => cambiar("descripcion", e.target.value)}
          placeholder="Para qué se usa, presentación o marca…"
          rows={3}
          className={ESTILO_AREA}
        />
      </Campo>
    </ModalEva>
  );
}
