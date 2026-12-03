"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { Contact, Mail, Phone } from "lucide-react";
import httpService from "../../services/httpService";
import { Input } from "../ui/input";
import { ModalEva, Campo, ESTILO_CAMPO, BOTON_PRIMARIO, BOTON_SECUNDARIO } from "./eva-modal";
import { estiloTipo, correoValido, normalizar, sonParecidos } from "@/utils/contactos";
import { cn } from "@/lib/utils";

// Para qué sirve cada tipo, en una línea
const AYUDA_TIPO = {
  PROVEEDOR: "Vende equipos o presta servicios",
  FABRICANTE: "Fabrica el equipo o la marca",
  REPRESENTANTE: "Representa a una marca en el país",
};

const VACIO = { name: "", email: "", telefono: "", tcontacto_id: "" };
const mismoNombre = (a, b) => normalizar(a).replace(/\s+/g, " ").trim() === normalizar(b).replace(/\s+/g, " ").trim();

// Los mensajes del backend para nombre repetido, correo y tipo ya vienen en español
const traducirErrores = (errores = {}) => {
  const salida = {};
  if (errores.name) {
    const mensaje = errores.name[0] || "";
    salida.name = /^(Ya existe|Ese nombre)/.test(mensaje) ? mensaje : "Revisa el nombre: es obligatorio y admite hasta 100 caracteres.";
  }
  if (errores.email) salida.email = errores.email[0]?.startsWith("Revisa") ? errores.email[0] : "Revisa el correo: debe ser como nombre@empresa.com.";
  if (errores.telefono) salida.telefono = "El teléfono admite hasta 100 caracteres.";
  if (errores.tcontacto_id) salida.tcontacto_id = "Elige si es proveedor, fabricante o representante.";
  return salida;
};

/**
 * Crear (sin `contacto`) o editar (con `contacto`). `contactos` sirve para avisar si el nombre
 * se parece a uno que ya existe. onClose(guardado) al guardar; onClose(null) al cancelar.
 */
export default function UIModalContacto({ isOpen, onClose, contacto = null, tipos = [], contactos = [] }) {
  const esNuevo = !contacto;
  const p = esNuevo ? "contacto-" : "edit-contacto-";
  const [formData, setFormData] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrores({});
    setEnviando(false);
    setFormData(
      contacto
        ? {
            name: contacto.name ?? "",
            email: contacto.email ?? "",
            telefono: contacto.telefono ?? "",
            tcontacto_id: contacto.tcontacto_id ? String(contacto.tcontacto_id) : "",
          }
        : VACIO
    );
  }, [isOpen, contacto]);

  // "N/R" no se ofrece para contactos nuevos; si uno ya lo tiene, se muestra para no perderlo
  const opcionesTipo = tipos.filter(
    (t) => normalizar(t.name) !== "n/r" || String(t.id) === String(contacto?.tcontacto_id ?? "")
  );

  const otros = useMemo(() => contactos.filter((c) => c.id !== contacto?.id), [contactos, contacto]);
  const nombreLimpio = formData.name.trim();
  const parecidos = useMemo(
    () => (nombreLimpio.length >= 3 ? otros.filter((c) => sonParecidos(c.name, nombreLimpio)).map((c) => c.name) : []),
    [otros, nombreLimpio]
  );

  const cambiar = (campo, valor) => {
    setFormData((prev) => ({ ...prev, [campo]: valor }));
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: undefined }));
  };
  const nota = (campo) => (errores[campo] ? { "aria-invalid": true, "aria-describedby": `${p}${campo}-nota` } : {});

  const validar = () => {
    const faltan = {};
    if (!nombreLimpio) faltan.name = "Escribe el nombre del contacto o de la empresa.";
    else if (otros.some((c) => mismoNombre(c.name, nombreLimpio))) faltan.name = "Ya existe un contacto con ese nombre.";
    if (!formData.tcontacto_id) faltan.tcontacto_id = "Elige si es proveedor, fabricante o representante.";
    if (formData.email.trim() && !correoValido(formData.email)) faltan.email = "Revisa el correo: debe ser como nombre@empresa.com.";
    return faltan;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const faltan = validar();
    if (Object.keys(faltan).length > 0) {
      setErrores(faltan);
      const primero = ["name", "tcontacto_id", "email"].find((campo) => faltan[campo]);
      document.getElementById(`${p}${primero}`)?.focus();
      return;
    }

    const datos = {
      name: nombreLimpio.replace(/\s+/g, " "),
      email: formData.email.trim() || null,
      telefono: formData.telefono.trim() || null,
      tcontacto_id: Number(formData.tcontacto_id),
    };

    setEnviando(true);
    try {
      const res = esNuevo
        ? await httpService.post("/v1/contactos/create", datos)
        : await httpService.put(`/v1/contactos/${contacto.id}`, datos);
      if (res.data.success) {
        toast.success(esNuevo ? `${datos.name} quedó en contactos` : "Cambios guardados");
        onClose(res.data.data ?? true);
      } else {
        toast.error(res.data.message || "No se pudo guardar el contacto");
      }
    } catch (err) {
      console.error("Error al guardar contacto:", err);
      const deCampo = traducirErrores(err.response?.data?.errors);
      if (Object.keys(deCampo).length > 0) {
        setErrores(deCampo);
      } else {
        toast.error(err.response?.data?.message || "No se pudo guardar el contacto");
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ModalEva
      abierto={isOpen}
      onCerrar={() => onClose(null)}
      Icono={Contact}
      titulo={esNuevo ? "Nuevo contacto" : "Editar contacto"}
      descripcion={esNuevo ? "Proveedor, fabricante o representante de los equipos." : contacto?.name}
      onSubmit={handleSubmit}
      pie={
        <>
          <button type="button" onClick={() => onClose(null)} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>
            {enviando ? "Guardando…" : esNuevo ? "Crear contacto" : "Guardar cambios"}
          </button>
        </>
      }
    >
      <Campo
        id={`${p}name`}
        etiqueta="Nombre o razón social"
        error={errores.name}
        ayuda={
          parecidos.length > 0 && (
            <span className="mt-0.5 block rounded-lg bg-[#FFFAEB] px-3 py-2 text-[#93370D]">
              Ya hay contactos parecidos: {parecidos.slice(0, 3).join(", ")}
              {parecidos.length > 3 && ` y ${parecidos.length - 3} más`}. Revisa que no sea el mismo.
            </span>
          )
        }
      >
        <Input
          id={`${p}name`}
          value={formData.name}
          onChange={(e) => cambiar("name", e.target.value)}
          placeholder="Por ejemplo: MEDTRONIC COLOMBIA S.A"
          maxLength={100}
          autoFocus
          autoComplete="off"
          className={ESTILO_CAMPO}
          {...nota("name")}
          {...(parecidos.length > 0 && !errores.name ? { "aria-describedby": `${p}name-nota` } : {})}
        />
      </Campo>

      <fieldset className="flex min-w-0 flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-semibold text-[#0F172A]">Tipo</legend>
        <div
          id={`${p}tcontacto_id`}
          tabIndex={-1}
          className="grid grid-cols-1 gap-2.5 outline-none sm:grid-cols-3"
          {...(errores.tcontacto_id ? { "aria-describedby": `${p}tcontacto_id-nota` } : {})}
        >
          {opcionesTipo.map((t) => {
            const estilo = estiloTipo(t.name);
            const elegido = formData.tcontacto_id === String(t.id);
            return (
              <label
                key={t.id}
                className={cn(
                  "relative flex cursor-pointer flex-col gap-1 rounded-xl border px-3.5 py-3 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#2563EB]",
                  elegido ? "border-[#2563EB] bg-[#EFF4FF]" : "border-[#DCE2E9] bg-white hover:border-[#CBD3DC] hover:bg-[#F8FAFC]",
                  errores.tcontacto_id && !elegido && "border-[#F04438]/60"
                )}
              >
                <input
                  type="radio"
                  name={`${p}tipo`}
                  value={t.id}
                  checked={elegido}
                  onChange={() => cambiar("tcontacto_id", String(t.id))}
                  className="sr-only"
                />
                <span className="flex items-center gap-2 text-[15px] font-semibold text-[#0F172A]">
                  <span className="h-2 w-2 rounded-full" style={{ background: estilo.color }} aria-hidden="true" />
                  {estilo.etiqueta === "Sin tipo" ? t.name : estilo.etiqueta}
                </span>
                {AYUDA_TIPO[String(t.name).toUpperCase()] && (
                  <span className="text-[13px] leading-snug text-[#566375]">{AYUDA_TIPO[String(t.name).toUpperCase()]}</span>
                )}
              </label>
            );
          })}
        </div>
        {errores.tcontacto_id && (
          <p id={`${p}tcontacto_id-nota`} className="text-[13px] leading-snug text-[#B42318]">
            {errores.tcontacto_id}
          </p>
        )}
      </fieldset>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Campo id={`${p}email`} etiqueta="Correo" opcional error={errores.email}>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66727F]" aria-hidden="true" />
            <Input
              id={`${p}email`}
              type="email"
              inputMode="email"
              value={formData.email}
              onChange={(e) => cambiar("email", e.target.value)}
              onBlur={() =>
                formData.email.trim() &&
                !correoValido(formData.email) &&
                setErrores((prev) => ({ ...prev, email: "Revisa el correo: debe ser como nombre@empresa.com." }))
              }
              placeholder="ventas@empresa.com"
              maxLength={100}
              autoComplete="off"
              className={cn(ESTILO_CAMPO, "pl-10")}
              {...nota("email")}
            />
          </div>
        </Campo>
        <Campo id={`${p}telefono`} etiqueta="Teléfono" opcional error={errores.telefono}>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66727F]" aria-hidden="true" />
            <Input
              id={`${p}telefono`}
              type="tel"
              inputMode="tel"
              value={formData.telefono}
              onChange={(e) => cambiar("telefono", e.target.value)}
              placeholder="602 555 0000"
              maxLength={100}
              autoComplete="off"
              className={cn(ESTILO_CAMPO, "pl-10 tabular-nums")}
              {...nota("telefono")}
            />
          </div>
        </Campo>
      </div>
    </ModalEva>
  );
}

