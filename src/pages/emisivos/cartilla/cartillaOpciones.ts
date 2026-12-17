// cartillaOpciones.ts — reglas del formulario de mensajes de cartilla. Son las mismas que valida emisivos
// (src/services/mensajesCartilla.helpers.js): acá se avisan antes de guardar, para no esperar el 400.

import { PROVINCIAS } from '../bannerOpciones';
import type { DatosFormularioMensaje, SedeFormulario, TipoMensaje } from './cartilla.api';

export const LARGOS_MENSAJE = { especialidad: 60, titulo: 80, texto: 700, direccion: 150 };
export const MAX_SEDES = 5;
/** Con menos letras, el "contiene" de la app engancharía la especialidad en casi todas (ej. "ia"). */
export const MIN_LARGO_ESPECIALIDAD = 3; // 3 y no más: existe la cartilla "ORL"
/** Un WhatsApp argentino con característica y sin 0 ni 15 (ej. 2612696701). */
const DIGITOS_WHATSAPP = 10;
export const PRIORIDAD_MIN = 1;
export const PRIORIDAD_MAX = 999;

export const TIPOS: { valor: TipoMensaje; etiqueta: string; ayuda: string }[] = [
  {
    valor: 'drOnline',
    etiqueta: 'Recomendar Dr. Online',
    ayuda:
      'Al tocar la especialidad aparece una ventana con "Ir a Dr. Online" y "Ver cartilla". No le aparece a quien no puede usar Dr. Online.',
  },
  {
    valor: 'recomendacion',
    etiqueta: 'Recomendar un prestador',
    ayuda: 'Aparece una tarjeta arriba de la lista de prestadores, con las sedes y sus teléfonos.',
  },
];

export const nombreTipo = (tipo: TipoMensaje) => TIPOS.find((opcion) => opcion.valor === tipo)?.etiqueta ?? tipo;

export const SEDE_VACIA: SedeFormulario = { direccion: '', telefono: '', soloWhatsapp: false };

/** "Para todas las provincias" o la lista con los nombres lindos. */
export const textoProvincias = (provincias: string[]) =>
  provincias.length === 0
    ? 'Todas las provincias'
    : provincias.map((valor) => PROVINCIAS.find((opcion) => opcion.valor === valor)?.etiqueta ?? valor).join(', ');

const digitos = (telefono: string) => telefono.replace(/\D/g, '');

/** Misma regla que la app y que emisivos: sin el 0 de adelante y sin 549 o 54, lo que queda para WhatsApp. */
const numeroNacionalWhatsapp = (numeros: string) => {
  const sinCero = numeros.replace(/^0/, '');
  if (sinCero.startsWith('549')) return sinCero.slice(3);
  if (sinCero.startsWith('54')) return sinCero.slice(2);
  return sinCero;
};

const errorDeSede = (sede: SedeFormulario, numero: number): string | null => {
  if (!sede.direccion.trim()) return `La sede ${numero} necesita una dirección.`;
  if (sede.direccion.trim().length > LARGOS_MENSAJE.direccion) {
    return `La dirección de la sede ${numero} puede tener hasta ${LARGOS_MENSAJE.direccion} caracteres.`;
  }
  const numeros = digitos(sede.telefono);
  if (sede.telefono.trim() && !numeros) return `El teléfono de la sede ${numero} no tiene números.`;
  if (numeros && (numeros.length < 8 || numeros.length > 13)) {
    return `El teléfono de la sede ${numero} tiene que tener entre 8 y 13 números.`;
  }
  if (sede.soloWhatsapp && !numeros) return `La sede ${numero} está marcada "solo WhatsApp" pero no tiene teléfono.`;
  if (sede.soloWhatsapp && numeroNacionalWhatsapp(numeros).length !== DIGITOS_WHATSAPP) {
    return `El WhatsApp de la sede ${numero} tiene que ir con característica y sin 0 ni 15 (ej. 261 269-6701).`;
  }
  return null;
};

export const errorDePrioridad = (orden: string): string | null => {
  if (orden.trim() === '') return null;
  const numero = Number(orden);
  return Number.isInteger(numero) && numero >= PRIORIDAD_MIN && numero <= PRIORIDAD_MAX
    ? null
    : `La prioridad tiene que ser un número entero de ${PRIORIDAD_MIN} a ${PRIORIDAD_MAX}.`;
};

/** El primer problema del formulario, o null si se puede guardar. */
export const errorDeMensaje = (datos: DatosFormularioMensaje): string | null => {
  if (!datos.especialidad.trim()) return 'Falta la especialidad (ej. Pediatría).';
  if (datos.especialidad.trim().length < MIN_LARGO_ESPECIALIDAD) {
    return `La especialidad tiene que tener al menos ${MIN_LARGO_ESPECIALIDAD} letras (ej. Pediatría): con menos aparecería en casi todas.`;
  }
  if (!datos.texto.trim()) return 'Falta el texto del mensaje.';
  const prioridad = errorDePrioridad(datos.orden);
  if (prioridad) return prioridad;
  if (datos.tipo === 'recomendacion') {
    if (datos.sedes.length > MAX_SEDES) return `Puede haber hasta ${MAX_SEDES} sedes.`;
    for (const [indice, sede] of datos.sedes.entries()) {
      const problema = errorDeSede(sede, indice + 1);
      if (problema) return problema;
    }
  }
  return null;
};

/** Teléfono para mostrar: 2617255927 → 261 725-5927 (con 0 adelante, igual). Si no tiene 10 u 11 dígitos, tal cual. */
export const telefonoLindo = (telefono: string) => {
  const numeros = digitos(telefono);
  const sinCero = numeros.startsWith('0') ? numeros.slice(1) : numeros;
  if (sinCero.length !== 10) return numeros;
  const prefijo = numeros.startsWith('0') ? '0' : '';
  return `${prefijo}${sinCero.slice(0, 3)} ${sinCero.slice(3, 6)}-${sinCero.slice(6)}`;
};
