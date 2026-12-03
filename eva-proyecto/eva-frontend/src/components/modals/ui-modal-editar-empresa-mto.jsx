"use client";

import UIModalEmpresaMto from "./ui-modal-empresa-mto";

/** Editar empresa de mantenimiento. Se conserva por compatibilidad: usa el formulario nuevo. */
export default function UIModalEditarEmpresaMto({ isOpen, onClose, empresa, empresas = [] }) {
  return (
    <UIModalEmpresaMto isOpen={isOpen} tipo="empresa" registro={empresa} lista={empresas} onClose={(guardada) => onClose?.(guardada)} />
  );
}
