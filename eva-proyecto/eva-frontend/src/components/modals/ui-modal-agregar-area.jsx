import UIModalArea from "./ui-modal-area";

/** Crear área. Mantiene las props de las vistas anteriores; el formulario vive en ui-modal-area.jsx. */
export default function UIModalAgregarArea({ isOpen, onClose, servicios = [], pisos = [], servicioInicial = null, onSuccess }) {
  return (
    <UIModalArea
      isOpen={isOpen}
      servicios={servicios}
      pisos={pisos}
      servicioInicial={servicioInicial}
      onClose={(guardada) => {
        if (guardada) onSuccess?.(guardada);
        onClose();
      }}
    />
  );
}
