// Ayudas para mostrar y revisar contactos (proveedores, fabricantes y representantes).

// Colores de cada tipo; la clave es la descripción guardada en tcontacto
export const TIPOS_CONTACTO = {
  PROVEEDOR: { etiqueta: "Proveedor", plural: "Proveedores", color: "#2A377E", fondo: "#EEF3FF" },
  FABRICANTE: { etiqueta: "Fabricante", plural: "Fabricantes", color: "#7A3E00", fondo: "#FFF4E0" },
  REPRESENTANTE: { etiqueta: "Representante", plural: "Representantes", color: "#155E52", fondo: "#E8F7F3" },
};
const SIN_TIPO = { etiqueta: "Sin tipo", plural: "Sin tipo", color: "#475467", fondo: "#F2F4F7" };

export const estiloTipo = (tipo) => TIPOS_CONTACTO[String(tipo ?? "").toUpperCase()] ?? SIN_TIPO;

export const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// Mismo criterio que el backend: hace falta un dominio completo ("empresa.com")
export const correoValido = (correo) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(correo ?? "").trim());

// Para enlaces tel: solo dígitos y el "+" inicial
export const telefonoParaLlamar = (telefono) => String(telefono ?? "").replace(/[^\d+]/g, "");

// Palabras que no distinguen a una empresa de otra
const SUFIJOS = new Set([
  "sas", "s", "a", "sa", "ltda", "ltd", "tld", "inc", "co", "corp", "corporation", "llc",
  "gmbh", "kg", "nv", "colombia", "colombiana", "de", "y", "the",
]);
const palabras = (nombre) =>
  normalizar(nombre)
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((p) => p && !SUFIJOS.has(p));

const unaLetraDistinta = (a, b) => {
  if (a.length !== b.length || a.length < 5) return false;
  let distintas = 0;
  for (let i = 0; i < a.length && distintas < 2; i++) if (a[i] !== b[i]) distintas++;
  return distintas === 1;
};

/** Nombre sin tildes, signos ni razón social: "G-BARCO S.A.S" → "gbarco". Si coincide, es el mismo nombre. */
export const claveNombre = (nombre) => palabras(nombre).join("");

/**
 * ¿Pueden ser la misma empresa? "BAXTER" / "LABORATORIOS BAXTER", "G BARCO" / "G-BARCO", "SUZIKI" / "SUZUKI".
 * `minimoContenido`: letras que debe tener el nombre corto para contar como contenido en el largo
 * (con 4, "HUV" no se marca como parecido a "HUV MANTENIMIENTO BIOMEDICO").
 */
export function sonParecidos(nombreA, nombreB, { minimoContenido = 3 } = {}) {
  const a = palabras(nombreA);
  const b = palabras(nombreB);
  const compactoA = a.join("");
  const compactoB = b.join("");
  if (!compactoA || !compactoB) return false;
  if (compactoA === compactoB) return true;
  const [corto, largo] = a.length <= b.length ? [a, b] : [b, a];
  if (corto.join("").length >= minimoContenido && corto.every((p) => largo.includes(p))) return true;
  return unaLetraDistinta(compactoA, compactoB);
}

/** Mapa id → nombres de los otros contactos que se parecen. */
export function mapaParecidos(contactos) {
  const mapa = new Map();
  for (let i = 0; i < contactos.length; i++) {
    for (let j = i + 1; j < contactos.length; j++) {
      const a = contactos[i];
      const b = contactos[j];
      if (!sonParecidos(a.name, b.name)) continue;
      if (!mapa.has(a.id)) mapa.set(a.id, []);
      if (!mapa.has(b.id)) mapa.set(b.id, []);
      mapa.get(a.id).push(b.name);
      mapa.get(b.id).push(a.name);
    }
  }
  return mapa;
}

/** "Parecido a BAXTER" / "Parecido a AGFA, AGFA HEALTHCARE y 1 más" */
export const textoParecidos = (nombres = []) =>
  nombres.length === 0
    ? ""
    : `Parecido a ${nombres.slice(0, 2).join(", ")}${nombres.length > 2 ? ` y ${nombres.length - 2} más` : ""}`;
