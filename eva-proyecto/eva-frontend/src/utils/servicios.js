// Formato de los datos de servicios para mostrarlos en pantalla.
// En la base vienen en mayúsculas y con códigos internos ("SEDE PRINCIPAL", "PISO4",
// "ZONA4(SEBASTIAN)", "N/R"); aquí se convierten a texto legible sin tocar lo guardado.
import { NIVELES } from "@/utils/criticidad";

// "N/R" (no registra) y vacío significan que el dato no está
const sinDato = (valor) => {
  const texto = String(valor ?? "").trim();
  return texto === "" || /^n\/?r$/i.test(texto);
};

// "SEDE PRINCIPAL" → "Sede principal"
export const formatoFrase = (valor) => {
  const texto = String(valor ?? "").trim().toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

export const formatoSede = (valor) => (sinDato(valor) ? null : formatoFrase(valor));

// "PISO4" → "Piso 4"
export const formatoPiso = (valor) => {
  if (sinDato(valor)) return null;
  const numero = /^piso\s*(\d+)$/i.exec(String(valor).trim());
  return numero ? `Piso ${numero[1]}` : formatoFrase(valor);
};

// "ZONA4(SEBASTIAN)" → { zona: "Zona 4", responsable: "Sebastian" }
export const formatoZona = (valor) => {
  if (sinDato(valor)) return { zona: null, responsable: null };
  const partes = /^zona\s*(\d+)\s*(?:\((.*)\))?$/i.exec(String(valor).trim());
  if (!partes) return { zona: formatoFrase(valor), responsable: null };
  const responsable = partes[2]
    ? // "ANDRES-NATALIA" → "Andres-Natalia"
      partes[2].toLowerCase().replace(/(^|[\s-])\S/g, (letra) => letra.toUpperCase())
    : null;
  return { zona: `Zona ${partes[1]}`, responsable };
};

// Nombre legible de cada grupo de habilitación (los valores guardados no se cambian)
export const NOMBRE_GRUPO = {
  Quirurgico: "Quirúrgico",
  "Internación Cuidado Intensivo": "Internación · Cuidado intensivo",
  "Atención Inmediata Urgencias": "Atención inmediata · Urgencias",
  "Atención Inmediata Obstetricia": "Atención inmediata · Obstetricia",
  "Internación Hospitalización": "Internación · Hospitalización",
  "Apoyo diagnóstico y complementación terapeutica": "Apoyo diagnóstico y terapéutico",
  "Consulta Externa": "Consulta externa",
  "Procesos Administrativos y apoyo": "Procesos administrativos y apoyo",
};

export const nombreGrupo = (grupo) => (grupo ? NOMBRE_GRUPO[grupo] ?? grupo : null);

// Punto de color de cada nivel; nombre, plazo y colores salen de NIVELES (los mismos de los tickets)
const PUNTO = { 1: "#F04438", 2: "#F79009", 3: "#6172F3", 4: "#98A2B3" };

// Sin nivel guardado se trata como 4: es lo que aplica el backend a un servicio sin grupo
export const nivelDe = (servicio) => {
  const nivel = Number(servicio?.criticidad);
  return NIVELES[nivel] ? nivel : 4;
};

export const estiloNivel = (nivel) => ({ ...NIVELES[nivel], punto: PUNTO[nivel] });

export const esActivo = (servicio) =>
  servicio?.is_active === undefined || servicio?.is_active === null
    ? true
    : Boolean(Number(servicio.is_active));
