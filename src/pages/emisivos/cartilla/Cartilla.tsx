// Cartilla.tsx — pestaña "Cartilla" de Emisivos: mensajes que la App de Andes muestra al pedir la cartilla de ciertas
// especialidades (Karen 14/12/2026): recomendar Dr. Online o un prestador. Backend: rutas /mensajes-cartilla de
// emisivos (tope de 40). Usa los estilos de la pestaña Beneficios.

import { useCallback, useEffect, useState } from 'react';
import { FaCheckCircle, FaEdit, FaPause, FaPlay, FaPlus, FaSync, FaTimesCircle, FaTrash } from 'react-icons/fa';
import { useConfirmacion } from '../useConfirmacion';
import MensajeCartillaForm from './MensajeCartillaForm';
import MensajeCartillaPreview from './MensajeCartillaPreview';
import { TOPE_MENSAJES, borrarMensaje, cambiarActivoMensaje, listarMensajes } from './cartilla.api';
import type { MensajeCartilla } from './cartilla.api';
import { nombreTipo, textoProvincias } from './cartillaOpciones';
import '../beneficios/Beneficios.css';
import './Cartilla.css';

interface EstadoFormulario {
  abierto: boolean;
  /** null = mensaje nuevo */
  mensaje: MensajeCartilla | null;
}

/** Las sedes que devuelve emisivos, como las usa la vista previa (teléfono como texto). */
const sedesParaPreview = (mensaje: MensajeCartilla) =>
  mensaje.sedes.map((sede) => ({ direccion: sede.direccion, telefono: sede.telefono ?? '', soloWhatsapp: sede.soloWhatsapp }));

const Cartilla = () => {
  const [mensajes, setMensajes] = useState<MensajeCartilla[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [formulario, setFormulario] = useState<EstadoFormulario>({ abierto: false, mensaje: null });
  const { confirmar, ventanaConfirmacion } = useConfirmacion();

  const [showToast, setShowToast] = useState(false);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [toastMessage, setToastMessage] = useState('');

  const showToastMessage = (type: 'success' | 'error', message: string) => {
    setToastType(type);
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 4000);
  };

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setMensajes(await listarMensajes());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  /** Corre una acción sobre emisivos, avisa el resultado y vuelve a cargar el listado (también si falló). */
  const ejecutar = async (accion: () => Promise<unknown>, mensajeOk: string) => {
    setOcupado(true);
    try {
      await accion();
      showToastMessage('success', mensajeOk);
      await cargar();
    } catch (err) {
      showToastMessage('error', err instanceof Error ? err.message : 'Error de conexión');
      await cargar();
    } finally {
      setOcupado(false);
    }
  };

  const alternarActivo = (mensaje: MensajeCartilla) => {
    void ejecutar(() => cambiarActivoMensaje(mensaje.id, !mensaje.activo), mensaje.activo ? 'Mensaje pausado' : 'Mensaje activado');
  };

  const borrar = async (mensaje: MensajeCartilla) => {
    const confirmado = await confirmar({
      titulo: `Borrar el mensaje #${mensaje.id}`,
      mensaje: 'Deja de verse en la app y no se puede recuperar. Si es por un tiempo, mejor pausalo.',
      textoConfirmar: 'Borrar',
    });
    if (!confirmado) return;
    void ejecutar(() => borrarMensaje(mensaje.id), 'Mensaje borrado');
  };

  const alGuardar = (texto: string) => {
    setFormulario({ abierto: false, mensaje: null });
    showToastMessage('success', texto);
    void cargar();
  };

  const enElTope = mensajes.length >= TOPE_MENSAJES;

  return (
    <div className="beneficio-container">
      <div className="beneficio-header">
        <div>
          <h1 className="beneficio-title">Mensajes de cartilla</h1>
          <p className="beneficio-subtitle">
            Lo que ve el afiliado en la app al pedir la cartilla de una especialidad: una recomendación de Dr. Online o de un
            prestador. Desde la app 7.2.1; las anteriores no lo muestran. Se pueden cargar hasta {TOPE_MENSAJES} (hay{' '}
            {mensajes.length}).
          </p>
        </div>
        <div className="beneficio-header-acciones">
          <button className="beneficio-btn beneficio-btn-secundario" onClick={() => void cargar()} disabled={cargando || ocupado}>
            <FaSync /> Actualizar
          </button>
          <button
            className="beneficio-btn beneficio-btn-primario"
            onClick={() => setFormulario({ abierto: true, mensaje: null })}
            disabled={enElTope}
            title={enElTope ? `Ya hay ${TOPE_MENSAJES} mensajes (el tope)` : undefined}
          >
            <FaPlus /> Nuevo mensaje
          </button>
        </div>
      </div>

      {enElTope && (
        <p className="beneficio-aviso beneficio-aviso-tope">
          Llegaste al tope de {TOPE_MENSAJES} mensajes. Para cargar uno nuevo, borrá alguno que ya no se use.
        </p>
      )}

      {error && <div className="beneficio-error">{error}</div>}
      {cargando && mensajes.length === 0 && <p className="beneficio-estado">Cargando mensajes...</p>}
      {!cargando && !error && mensajes.length === 0 && (
        <p className="beneficio-estado">Todavía no hay mensajes. Creá el primero con "Nuevo mensaje".</p>
      )}

      <ul className="beneficio-lista">
        {mensajes.map((mensaje) => (
          <li key={mensaje.id} className={`beneficio-item ${mensaje.activo ? '' : 'beneficio-item-pausado'}`}>
            <MensajeCartillaPreview
              tipo={mensaje.tipo}
              titulo={mensaje.titulo}
              texto={mensaje.texto}
              sedes={sedesParaPreview(mensaje)}
            />

            <div className="beneficio-info">
              <div className="beneficio-info-titulo">
                <span>
                  #{mensaje.id} {mensaje.especialidad}
                </span>
                <span className={`beneficio-badge ${mensaje.activo ? 'beneficio-badge-activo' : 'beneficio-badge-pausado'}`}>
                  {mensaje.activo ? 'Activo' : 'Pausado'}
                </span>
              </div>
              <div className="beneficio-info-linea">{nombreTipo(mensaje.tipo)}</div>
              {mensaje.coincidenciaExacta && <div className="beneficio-info-linea">Solo esa especialidad (nombre completo)</div>}
              {mensaje.mostrarEnEstudios && <div className="beneficio-info-linea">También en estudios médicos</div>}
              <div className="beneficio-info-linea">{textoProvincias(mensaje.provincias)}</div>
              <div className="beneficio-info-linea">Prioridad: {mensaje.orden}</div>
              {mensaje.tipo === 'recomendacion' && (
                <div className="beneficio-info-linea">
                  {mensaje.sedes.length === 0 ? 'Sin sedes' : `${mensaje.sedes.length} ${mensaje.sedes.length === 1 ? 'sede' : 'sedes'}`}
                </div>
              )}
            </div>

            <div className="beneficio-acciones">
              <button
                className="beneficio-btn beneficio-btn-secundario beneficio-btn-chico"
                onClick={() => setFormulario({ abierto: true, mensaje })}
                disabled={ocupado}
              >
                <FaEdit /> Editar
              </button>
              <button
                className="beneficio-btn beneficio-btn-secundario beneficio-btn-chico"
                onClick={() => alternarActivo(mensaje)}
                disabled={ocupado}
              >
                {mensaje.activo ? (
                  <>
                    <FaPause /> Pausar
                  </>
                ) : (
                  <>
                    <FaPlay /> Activar
                  </>
                )}
              </button>
              <button
                className="beneficio-btn beneficio-btn-peligro beneficio-btn-chico"
                onClick={() => void borrar(mensaje)}
                disabled={ocupado}
              >
                <FaTrash /> Borrar
              </button>
            </div>
          </li>
        ))}
      </ul>

      {formulario.abierto && (
        <MensajeCartillaForm
          mensaje={formulario.mensaje}
          onCerrar={() => setFormulario({ abierto: false, mensaje: null })}
          onGuardado={alGuardar}
        />
      )}

      {ventanaConfirmacion}

      {showToast && (
        <div className={`emisivos-toast ${toastType === 'success' ? 'emisivos-toast-success' : 'emisivos-toast-error'}`}>
          <div className="emisivos-toast-content">
            {toastType === 'success' ? <FaCheckCircle className="emisivos-toast-icon" /> : <FaTimesCircle className="emisivos-toast-icon" />}
            <span className="emisivos-toast-message">{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cartilla;
