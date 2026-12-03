// Ayudas para Empresas de mantenimiento y Proveedores de preventivos.
import { claveNombre, sonParecidos } from "@/utils/contactos";

// La línea se guarda en empresas.area
export const LINEAS_EMPRESA = {
  mantenimiento_biomedico: { etiqueta: "Biomédico", ayuda: "Mantenimiento biomédico", color: "#2A377E", fondo: "#EEF3FF" },
  mantenimiento_ind: { etiqueta: "Industrial", ayuda: "Mantenimiento industrial", color: "#7A3E00", fondo: "#FFF4E0" },
  both: { etiqueta: "Biomédico e industrial", corta: "Ambas", ayuda: "Atiende las dos líneas", color: "#155E52", fondo: "#E8F7F3" },
};
export const SIN_LINEA = { etiqueta: "Sin línea", corta: "Sin línea", color: "#93370D", fondo: "#FFFAEB" };
export const estiloLinea = (area) => LINEAS_EMPRESA[String(area ?? "").trim()] ?? SIN_LINEA;

// Con 3 letras o menos ("HUV", "ASP") solo cuenta si el nombre es idéntico
const OPCIONES_PARECIDO = { minimoContenido: 4 };
export const nombresParecidos = (a, b) => sonParecidos(a, b, OPCIONES_PARECIDO);

/**
 * Lo que conviene revisar de cada registro: otro con el mismo nombre, nombres parecidos
 * y (en empresas) la falta de línea. Devuelve un mapa id → { repetidos, parecidos, sinLinea }.
 */
export function avisosDeLista(lista, { conLinea = false } = {}) {
  const mapa = new Map(lista.map((x) => [x.id, { repetidos: [], parecidos: [], sinLinea: conLinea && !LINEAS_EMPRESA[String(x.area ?? "").trim()] }]));
  const claves = lista.map((x) => claveNombre(x.name));
  for (let i = 0; i < lista.length; i++) {
    for (let j = i + 1; j < lista.length; j++) {
      const a = lista[i];
      const b = lista[j];
      if (claves[i] && claves[i] === claves[j]) {
        mapa.get(a.id).repetidos.push(b);
        mapa.get(b.id).repetidos.push(a);
      } else if (nombresParecidos(a.name, b.name)) {
        mapa.get(a.id).parecidos.push(b);
        mapa.get(b.id).parecidos.push(a);
      }
    }
  }
  return mapa;
}

export const tieneAviso = (aviso) => !!aviso && (aviso.sinLinea || aviso.repetidos.length > 0 || aviso.parecidos.length > 0);

/** "Hay otra BAXTER (#30) · Parecido a ARBOLEDA EQUIPOS". La falta de línea se ve en su etiqueta. */
export function textoAviso(aviso, { femenino = true } = {}) {
  if (!aviso) return "";
  const partes = [];
  if (aviso.repetidos.length) {
    const otro = aviso.repetidos[0];
    partes.push(`Hay ${femenino ? "otra" : "otro"} ${otro.name} (#${otro.id})`);
  }
  if (aviso.parecidos.length) {
    const nombres = aviso.parecidos.map((x) => x.name);
    partes.push(`Parecido a ${nombres.slice(0, 2).join(", ")}${nombres.length > 2 ? ` y ${nombres.length - 2} más` : ""}`);
  }
  return partes.join(" · ");
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
/** "2025-06-10" → "10 jun 2025" */
export function fechaCorta(iso) {
  const [y, m, d] = String(iso ?? "").slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "";
  return `${d} ${MESES[m - 1]} ${y}`;
}
