"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { MapPin } from "lucide-react";
import httpService from "../../services/httpService";
import { Input } from "../ui/input";
import { ModalEva, Campo, ESTILO_CAMPO, BOTON_PRIMARIO, BOTON_SECUNDARIO } from "./eva-modal";

const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/**
 * Crear una sede. `sedes` sirve para avisar antes de enviar si el nombre ya existe.
 * onClose(sedeCreada) al guardar; onClose(null) al cancelar.
 */
export default function UIModalSedes({ isOpen, onClose, sedes = [] }) {
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setNombre("");
    setError("");
    setEnviando(false);
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const limpio = nombre.trim().replace(/\s+/g, " ");
    if (!limpio) {
      setError("Escribe el nombre de la sede.");
      document.getElementById("sede-nombre")?.focus();
      return;
    }
    if (sedes.some((s) => normalizar(s.name) === normalizar(limpio))) {
      setError("Ya hay una sede con ese nombre.");
      document.getElementById("sede-nombre")?.focus();
      return;
    }

    setEnviando(true);
    try {
      const res = await httpService.post("/v1/sedes", { name: limpio });
      if (res.data.success) {
        toast.success(`${limpio} quedó creada`);
        onClose(res.data.data ?? true);
      } else {
        toast.error(res.data.message || "No se pudo crear la sede");
      }
    } catch (err) {
      console.error("Error al crear sede:", err);
      const mensaje = err.response?.data?.errors?.name?.[0];
      if (mensaje) {
        setError(mensaje);
      } else {
        toast.error(err.response?.data?.message || "No se pudo crear la sede");
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ModalEva
      abierto={isOpen}
      onCerrar={() => onClose(null)}
      Icono={MapPin}
      ancho="sm:max-w-[480px]"
      titulo="Nueva sede"
      descripcion="Después podrás elegirla al crear o editar un servicio."
      onSubmit={handleSubmit}
      pie={
        <>
          <button type="button" onClick={() => onClose(null)} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>
            {enviando ? "Creando…" : "Crear sede"}
          </button>
        </>
      }
    >
      <Campo id="sede-nombre" etiqueta="Nombre de la sede" error={error}>
        <Input
          id="sede-nombre"
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            setError("");
          }}
          placeholder="Por ejemplo: SEDE SUR"
          maxLength={100}
          autoFocus
          autoComplete="off"
          className={ESTILO_CAMPO}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "sede-nombre-nota" : undefined}
        />
      </Campo>
    </ModalEva>
  );
}
