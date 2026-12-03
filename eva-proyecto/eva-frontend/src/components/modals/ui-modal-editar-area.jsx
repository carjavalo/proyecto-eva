import UIModalArea from "./ui-modal-area";

/** Editar área. Mantiene las props de las vistas anteriores; el formulario vive en ui-modal-area.jsx. */
export default function UIModalEditarArea({ isOpen, onClose, area, servicios = [], pisos = [], onSuccess }) {
  return (
    <UIModalArea
      isOpen={isOpen}
      area={area}
      servicios={servicios}
      pisos={pisos}
      onClose={(guardada) => {
        if (guardada) onSuccess?.(guardada);
        onClose();
      }}
    />
  );
}
