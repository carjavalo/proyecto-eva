// Estado de existencia de un material. Lo usan la vista de Materiales y su formulario,
// así el umbral de "Stock bajo" está en un solo lugar.

// Con esta existencia o menos el material se marca como "Stock bajo"
export const STOCK_BAJO = 5;

export const estadoDe = (cantidad) => (cantidad <= 0 ? "agotado" : cantidad <= STOCK_BAJO ? "bajo" : "disponible");

// rank: los agotados primero, luego los de stock bajo
export const ESTADOS_STOCK = {
  agotado: { etiqueta: "Agotado", banda: "#FEF3F2", fondo: "#FEF3F2", color: "#B42318", punto: "#F04438", rank: 0 },
  bajo: { etiqueta: "Stock bajo", banda: "#FFFAEB", fondo: "#FFFAEB", color: "#B54708", punto: "#F79009", rank: 1 },
  disponible: { etiqueta: "Disponible", banda: "#F8FAFC", fondo: "#ECFDF3", color: "#067647", punto: "#12B76A", rank: 2 },
};

export const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

// La API devuelve el decimal como texto ("14900.00")
export const numero = (valor) => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
};
