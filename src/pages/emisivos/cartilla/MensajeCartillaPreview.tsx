// MensajeCartillaPreview.tsx — cómo ve el afiliado el mensaje en la App de Andes (7.2.1 en adelante).
//   - Dr. Online: ventana al tocar la especialidad, con "Ir a Dr. Online" y "Ver cartilla".
//   - Recomendación: tarjeta arriba de la lista de prestadores, con cada sede (dirección y teléfono).
// Usa los estilos de la vista previa de Beneficios (misma tarjeta de 312 px = celu de 360 dp).

import { FaMapMarkerAlt, FaPhoneAlt, FaWhatsapp } from 'react-icons/fa';
import type { SedeFormulario, TipoMensaje } from './cartilla.api';
import { telefonoLindo } from './cartillaOpciones';

interface MensajeCartillaPreviewProps {
  tipo: TipoMensaje;
  titulo: string | null;
  texto: string;
  sedes: SedeFormulario[];
}

const MensajeCartillaPreview = ({ tipo, titulo, texto, sedes }: MensajeCartillaPreviewProps) => {
  const tituloLimpio = (titulo ?? '').trim();
  const textoLimpio = texto.trim();
  const sedesConDireccion = sedes.filter((sede) => sede.direccion.trim() !== '');

  return (
    <div className="beneficio-preview cartilla-preview" title="Vista previa en la app">
      <div className="beneficio-preview-cuerpo">
        {tituloLimpio && <strong className="beneficio-preview-titulo">{tituloLimpio}</strong>}
        <span className={`beneficio-preview-descripcion ${textoLimpio ? '' : 'beneficio-preview-vacio'}`}>
          {textoLimpio || 'Texto del mensaje'}
        </span>

        {tipo === 'recomendacion' &&
          sedesConDireccion.map((sede, indice) => (
            <div key={indice} className="cartilla-preview-sede">
              <span className="beneficio-preview-direccion">
                <FaMapMarkerAlt aria-hidden="true" /> {sede.direccion.trim()}
              </span>
              {sede.telefono.replace(/\D/g, '') !== '' && (
                <span className="cartilla-preview-telefono">
                  {sede.soloWhatsapp ? <FaWhatsapp aria-hidden="true" /> : <FaPhoneAlt aria-hidden="true" />}{' '}
                  {telefonoLindo(sede.telefono)}
                  {sede.soloWhatsapp ? ' (solo WhatsApp)' : ''}
                </span>
              )}
            </div>
          ))}

        {tipo === 'drOnline' && (
          <div className="beneficio-preview-botones">
            <span className="beneficio-preview-boton beneficio-preview-boton-primario">Ir a Dr. Online</span>
            <span className="beneficio-preview-boton beneficio-preview-boton-secundario">Ver cartilla</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default MensajeCartillaPreview;
