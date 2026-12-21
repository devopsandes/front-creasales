// cartilla.api.ts — llamadas a emisivos para la pestaña Cartilla: mensajes que la App de Andes muestra al pedir la
// cartilla de ciertas especialidades (Karen 14/12/2026). Contrato: rutas /mensajes-cartilla de emisivos
// (emisivos/docs/mensajes-cartilla.md). Todo va en JSON. Reutiliza el fetch de la pestaña Banner.

import { JSON_HEADERS, pedir } from '../banner.api';

export type TipoMensaje = 'drOnline' | 'recomendacion';

export interface SedeMensaje {
  direccion: string;
  /** Solo los dígitos, tal cual lo cargaron (puede empezar con 0). null = sin teléfono. */
  telefono: string | null;
  soloWhatsapp: boolean;
}

/** Mensaje tal como lo devuelve GET /mensajes-cartilla. */
export interface MensajeCartilla {
  id: number;
  tipo: TipoMensaje;
  especialidad: string;
  /** true = la app compara el nombre entero, no por "contiene" (ej. Traumatología sin la pediátrica). */
  coincidenciaExacta: boolean;
  /** true = la tarjeta también sale en Estudios médicos de la app (Karen 21/12). Solo en recomendación. */
  mostrarEnEstudios: boolean;
  /** Vacía = todas las provincias. */
  provincias: string[];
  titulo: string | null;
  texto: string;
  sedes: SedeMensaje[];
  /** Prioridad (1 = primero). */
  orden: number;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Una sede en el formulario: el teléfono como texto (la operadora lo escribe con espacios o guiones). */
export interface SedeFormulario {
  direccion: string;
  telefono: string;
  soloWhatsapp: boolean;
}

export interface DatosFormularioMensaje {
  tipo: TipoMensaje;
  especialidad: string;
  coincidenciaExacta: boolean;
  mostrarEnEstudios: boolean;
  provincias: string[];
  titulo: string;
  texto: string;
  sedes: SedeFormulario[];
  /** Prioridad. Vacía: al crear va al final, al editar no cambia. */
  orden: string;
}

/** Tope de mensajes que acepta emisivos (409 al pasarlo). */
export const TOPE_MENSAJES = 40;

/** Lo que espera emisivos. Un mensaje de Dr. Online no lleva sedes (emisivos devuelve 400). */
const cuerpo = (datos: DatosFormularioMensaje) =>
  JSON.stringify({
    tipo: datos.tipo,
    especialidad: datos.especialidad.trim(),
    coincidenciaExacta: datos.coincidenciaExacta,
    // Dr. Online no va en estudios (emisivos devuelve 400): si cambiaron el tipo con la casilla marcada, sale false.
    mostrarEnEstudios: datos.tipo === 'recomendacion' && datos.mostrarEnEstudios,
    provincias: datos.provincias,
    titulo: datos.titulo.trim(),
    texto: datos.texto.trim(),
    sedes:
      datos.tipo === 'drOnline'
        ? []
        : datos.sedes.map((sede) => ({
          direccion: sede.direccion.trim(),
          telefono: sede.telefono.replace(/\D/g, ''),
          soloWhatsapp: sede.soloWhatsapp,
        })),
    orden: datos.orden.trim(),
  });

export const listarMensajes = async (): Promise<MensajeCartilla[]> =>
  (await pedir<MensajeCartilla[]>('/mensajes-cartilla')).data ?? [];

export const crearMensaje = (datos: DatosFormularioMensaje) =>
  pedir<MensajeCartilla>('/mensajes-cartilla', { method: 'POST', headers: JSON_HEADERS, body: cuerpo(datos) });

export const editarMensaje = (id: number, datos: DatosFormularioMensaje) =>
  pedir<MensajeCartilla>(`/mensajes-cartilla/${id}`, { method: 'PUT', headers: JSON_HEADERS, body: cuerpo(datos) });

export const cambiarActivoMensaje = (id: number, activo: boolean) =>
  pedir<MensajeCartilla>(`/mensajes-cartilla/${id}/activo`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify({ activo }),
  });

export const borrarMensaje = (id: number) => pedir<never>(`/mensajes-cartilla/${id}`, { method: 'DELETE' });
