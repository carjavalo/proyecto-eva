"use client";

import UIModalServicio from "./ui-modal-servicio";

// Crear y editar comparten formulario (ui-modal-servicio); este archivo mantiene el nombre que ya importan las vistas.
export default function UIModalAgregarServicio({ isOpen, onClose }) {
  return <UIModalServicio isOpen={isOpen} onClose={onClose} />;
}
