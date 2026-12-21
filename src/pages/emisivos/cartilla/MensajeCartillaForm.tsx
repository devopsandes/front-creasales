// MensajeCartillaForm.tsx — modal para crear o editar un mensaje de cartilla, con vista previa en vivo.

import { useState } from 'react';
import type { FormEvent } from 'react';
import { FaPlus, FaSave, FaTimes, FaTrash } from 'react-icons/fa';
import { PROVINCIAS } from '../bannerOpciones';
import MensajeCartillaPreview from './MensajeCartillaPreview';
import { crearMensaje, editarMensaje } from './cartilla.api';
import type { DatosFormularioMensaje, MensajeCartilla, SedeFormulario, TipoMensaje } from './cartilla.api';
import {
  LARGOS_MENSAJE,
  MAX_SEDES,
  PRIORIDAD_MAX,
  PRIORIDAD_MIN,
  SEDE_VACIA,
  TIPOS,
  errorDeMensaje,
  errorDePrioridad,
} from './cartillaOpciones';

interface MensajeCartillaFormProps {
  /** null = mensaje nuevo */
  mensaje: MensajeCartilla | null;
  onCerrar: () => void;
  onGuardado: (texto: string) => void;
}

const datosIniciales = (mensaje: MensajeCartilla | null): DatosFormularioMensaje => ({
  tipo: mensaje?.tipo ?? 'drOnline',
  especialidad: mensaje?.especialidad ?? '',
  coincidenciaExacta: mensaje?.coincidenciaExacta ?? false,
  mostrarEnEstudios: mensaje?.mostrarEnEstudios ?? false,
  provincias: mensaje?.provincias ?? [],
  titulo: mensaje?.titulo ?? '',
  texto: mensaje?.texto ?? '',
  sedes: (mensaje?.sedes ?? []).map((sede) => ({
    direccion: sede.direccion,
    telefono: sede.telefono ?? '',
    soloWhatsapp: sede.soloWhatsapp,
  })),
  orden: mensaje ? String(mensaje.orden) : '',
});

const MensajeCartillaForm = ({ mensaje, onCerrar, onGuardado }: MensajeCartillaFormProps) => {
  const [datos, setDatos] = useState<DatosFormularioMensaje>(() => datosIniciales(mensaje));
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cambiar = <K extends keyof DatosFormularioMensaje>(campo: K, valor: DatosFormularioMensaje[K]) =>
    setDatos((prev) => ({ ...prev, [campo]: valor }));

  const elegirTipo = (tipo: TipoMensaje) => {
    // Al pasar a "Recomendar un prestador" arranca con una sede vacía para que se vea dónde cargarla.
    setDatos((prev) => ({
      ...prev,
      tipo,
      sedes: tipo === 'recomendacion' && prev.sedes.length === 0 ? [{ ...SEDE_VACIA }] : prev.sedes,
    }));
  };

  const alternarProvincia = (valor: string) =>
    setDatos((prev) => ({
      ...prev,
      provincias: prev.provincias.includes(valor) ? prev.provincias.filter((p) => p !== valor) : [...prev.provincias, valor],
    }));

  const cambiarSede = (indice: number, cambios: Partial<SedeFormulario>) =>
    setDatos((prev) => ({
      ...prev,
      sedes: prev.sedes.map((sede, i) => (i === indice ? { ...sede, ...cambios } : sede)),
    }));

  const agregarSede = () => setDatos((prev) => ({ ...prev, sedes: [...prev.sedes, { ...SEDE_VACIA }] }));
  const quitarSede = (indice: number) => setDatos((prev) => ({ ...prev, sedes: prev.sedes.filter((_, i) => i !== indice) }));

  const problemaPrioridad = errorDePrioridad(datos.orden);
  const ayudaTipo = TIPOS.find((opcion) => opcion.valor === datos.tipo)?.ayuda;

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const problema = errorDeMensaje(datos);
    if (problema) {
      setError(problema);
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      const respuesta = mensaje ? await editarMensaje(mensaje.id, datos) : await crearMensaje(datos);
      onGuardado(respuesta.meta?.message || (mensaje ? 'Mensaje actualizado' : 'Mensaje creado'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión');
      setGuardando(false);
    }
  };

  return (
    <div className="beneficio-modal-overlay">
      <div className="beneficio-modal" role="dialog" aria-modal="true" aria-labelledby="cartilla-modal-titulo">
        <div className="beneficio-modal-header">
          <h2 id="cartilla-modal-titulo">{mensaje ? `Editar mensaje #${mensaje.id}` : 'Nuevo mensaje de cartilla'}</h2>
          <button type="button" className="beneficio-icon-btn" onClick={onCerrar} aria-label="Cerrar" disabled={guardando}>
            <FaTimes />
          </button>
        </div>

        <form className="beneficio-form" onSubmit={guardar}>
          <div className="beneficio-form-columnas">
            <div className="beneficio-form-campos">
              <div className="beneficio-label">
                Qué recomienda
                <div className="beneficio-modo" role="group" aria-label="Tipo de mensaje">
                  {TIPOS.map((opcion) => (
                    <button
                      type="button"
                      key={opcion.valor}
                      className={`beneficio-modo-opcion ${datos.tipo === opcion.valor ? 'beneficio-modo-opcion-activa' : ''}`}
                      onClick={() => elegirTipo(opcion.valor)}
                      aria-pressed={datos.tipo === opcion.valor}
                    >
                      {opcion.etiqueta}
                    </button>
                  ))}
                </div>
                {ayudaTipo && <span className="beneficio-ayuda">{ayudaTipo}</span>}
              </div>

              <label className="beneficio-label">
                Especialidad{' '}
                <span className="beneficio-ayuda">
                  (escribila como aparece en la app, ej. Pediatría. No importan los acentos ni las mayúsculas, y alcanza con
                  una parte: "Ginecología" también toma "Ginecología y obstetricia")
                </span>
                <input
                  className="beneficio-input"
                  maxLength={LARGOS_MENSAJE.especialidad}
                  value={datos.especialidad}
                  onChange={(e) => cambiar('especialidad', e.target.value)}
                />
              </label>

              <label className="beneficio-check">
                <input
                  type="checkbox"
                  checked={datos.coincidenciaExacta}
                  onChange={(e) => cambiar('coincidenciaExacta', e.target.checked)}
                />
                Solo esa especialidad, con el nombre completo{' '}
                <span className="beneficio-ayuda">
                  (para cuando otra la contiene: "Traumatología" marcado no sale en "Traumatología pediátrica". Escribila
                  entera, como en la app)
                </span>
              </label>

              <label className="beneficio-label">
                Título <span className="beneficio-ayuda">(opcional)</span>
                <input
                  className="beneficio-input"
                  maxLength={LARGOS_MENSAJE.titulo}
                  value={datos.titulo}
                  onChange={(e) => cambiar('titulo', e.target.value)}
                />
              </label>

              <label className="beneficio-label">
                Texto <span className="beneficio-ayuda">(los saltos de línea se respetan)</span>
                <textarea
                  className="beneficio-input beneficio-textarea"
                  rows={6}
                  maxLength={LARGOS_MENSAJE.texto}
                  value={datos.texto}
                  onChange={(e) => cambiar('texto', e.target.value)}
                />
                <span className="beneficio-contador">
                  {datos.texto.length}/{LARGOS_MENSAJE.texto}
                </span>
              </label>

              {datos.tipo === 'recomendacion' && (
                <label className="beneficio-check">
                  <input
                    type="checkbox"
                    checked={datos.mostrarEnEstudios}
                    onChange={(e) => cambiar('mostrarEnEstudios', e.target.checked)}
                  />
                  Mostrar también en estudios médicos{' '}
                  <span className="beneficio-ayuda">
                    (la tarjeta sale arriba del buscador de Estudios médicos a los afiliados de las provincias elegidas. Ahí
                    no se elige especialidad, así que aparece siempre: marcalo solo si el prestador hace estudios)
                  </span>
                </label>
              )}

              {datos.tipo === 'recomendacion' && (
                <fieldset className="beneficio-fieldset">
                  <legend>Sedes</legend>
                  <p className="beneficio-ayuda">
                    En la app, la dirección abre Google Maps y el teléfono llama (o abre WhatsApp si es "solo WhatsApp").
                  </p>
                  {datos.sedes.map((sede, indice) => (
                    <div key={indice} className="cartilla-sede">
                      <div className="cartilla-sede-encabezado">
                        <span>Sede {indice + 1}</span>
                        <button
                          type="button"
                          className="beneficio-btn beneficio-btn-peligro beneficio-btn-chico"
                          onClick={() => quitarSede(indice)}
                        >
                          <FaTrash /> Quitar
                        </button>
                      </div>
                      <label className="beneficio-label">
                        Dirección
                        <input
                          className="beneficio-input"
                          maxLength={LARGOS_MENSAJE.direccion}
                          placeholder="Gutiérrez 744, Mendoza"
                          value={sede.direccion}
                          onChange={(e) => cambiarSede(indice, { direccion: e.target.value })}
                        />
                      </label>
                      <label className="beneficio-label">
                        Teléfono{' '}
                        <span className="beneficio-ayuda">
                          (opcional; con característica, con espacios o guiones. Si es solo WhatsApp, sin 0 ni 15)
                        </span>
                        <input
                          className="beneficio-input"
                          inputMode="tel"
                          placeholder="261 270-1576"
                          value={sede.telefono}
                          onChange={(e) => cambiarSede(indice, { telefono: e.target.value })}
                        />
                      </label>
                      <label className="beneficio-check">
                        <input
                          type="checkbox"
                          checked={sede.soloWhatsapp}
                          onChange={(e) => cambiarSede(indice, { soloWhatsapp: e.target.checked })}
                        />
                        Solo WhatsApp
                      </label>
                    </div>
                  ))}
                  {datos.sedes.length < MAX_SEDES && (
                    <button type="button" className="beneficio-btn beneficio-btn-secundario beneficio-btn-chico" onClick={agregarSede}>
                      <FaPlus /> Agregar sede
                    </button>
                  )}
                </fieldset>
              )}

              <fieldset className="beneficio-fieldset">
                <legend>¿En qué provincias?</legend>
                <p className="beneficio-ayuda">La que el afiliado eligió en "Elegí tu zona". Con "Todas" marcado, sale en todas.</p>
                <div className="beneficio-checks">
                  <label className="beneficio-check beneficio-check-todos">
                    <input type="checkbox" checked={datos.provincias.length === 0} onChange={() => cambiar('provincias', [])} />
                    Todas
                  </label>
                  {PROVINCIAS.map((provincia) => (
                    <label key={provincia.valor} className="beneficio-check">
                      <input
                        type="checkbox"
                        checked={datos.provincias.includes(provincia.valor)}
                        onChange={() => alternarProvincia(provincia.valor)}
                      />
                      {provincia.etiqueta}
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="beneficio-label">
                Prioridad{' '}
                <span className="beneficio-ayuda">
                  ({PRIORIDAD_MIN} = primero, si hay más de un mensaje para la misma especialidad; vacío = al final al crear, no
                  cambia al editar)
                </span>
                <input
                  className="beneficio-input beneficio-input-corto"
                  type="number"
                  min={PRIORIDAD_MIN}
                  max={PRIORIDAD_MAX}
                  step={1}
                  value={datos.orden}
                  onChange={(e) => cambiar('orden', e.target.value)}
                />
              </label>
              {problemaPrioridad && <p className="beneficio-aviso">{problemaPrioridad}</p>}
            </div>

            <div className="beneficio-form-preview">
              <span className="beneficio-sublabel">Vista previa en la app</span>
              <MensajeCartillaPreview tipo={datos.tipo} titulo={datos.titulo} texto={datos.texto} sedes={datos.sedes} />
            </div>
          </div>

          {error && <p className="beneficio-error">{error}</p>}

          <div className="beneficio-modal-acciones">
            <button type="button" className="beneficio-btn beneficio-btn-secundario" onClick={onCerrar} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" className="beneficio-btn beneficio-btn-primario" disabled={guardando}>
              <FaSave /> {guardando ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MensajeCartillaForm;
