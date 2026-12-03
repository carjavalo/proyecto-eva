"use client";

import UIModalEmpresaMto from "./ui-modal-empresa-mto";

/** Crear empresa de mantenimiento. Se conserva por compatibilidad: usa el formulario nuevo. */
export default function UIModalAgregarEmpresaMto({ isOpen, onClose, empresas = [] }) {
  return <UIModalEmpresaMto isOpen={isOpen} tipo="empresa" lista={empresas} onClose={(guardada) => onClose?.(guardada)} />;
}
