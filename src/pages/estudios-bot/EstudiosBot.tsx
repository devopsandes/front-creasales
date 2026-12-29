// src/pages/estudios-bot/EstudiosBot.tsx
import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { FaSearch, FaSync, FaTimesCircle, FaCheck, FaComments, FaUserClock } from "react-icons/fa"
import { listarEstudios } from "../../services/estudios-bot/estudiosBot.api"
import { EstudioListaItem, ResumenChat, Veredicto } from "../../interfaces/estudios-bot.interface"
import ChatAfiliado from "./ChatAfiliado"
import './estudios-bot.css'

/** Ícono del chat con el afiliado: cuántos mensajes hay y si el último es del afiliado (hay algo para leer). */
export const IconoChat = ({ chat, onClick, grande = false }: { chat?: ResumenChat | null; onClick: () => void; grande?: boolean }) => {
  const total = chat?.total ?? 0
  const titulo = total
    ? `${total} mensaje${total === 1 ? '' : 's'} con el afiliado${chat?.ultimoDeAfiliado ? ' · el último es del afiliado' : ''}${chat?.ultimoTexto ? `\nÚltimo: ${chat.ultimoTexto}` : ''}`
    : 'Mensajes con el afiliado (todavía no hay)'
  return (
    <button
      type="button"
      className={`eb-chat-icono ${total ? 'eb-chat-icono-con' : ''} ${chat?.ultimoDeAfiliado ? 'eb-chat-icono-nuevo' : ''} ${grande ? 'eb-chat-icono-grande' : ''}`}
      title={titulo}
      onClick={(e) => { e.stopPropagation(); onClick() }}
    >
      <FaComments />{total > 0 && <span className="eb-chat-contador">{total}</span>}
    </button>
  )
}

/** En condicional: es lo que el bot haría, no lo que pasó. */
export const VEREDICTO_CFG: Record<Veredicto, { label: string; cls: string }> = {
  CODIFICAR: { label: 'Codificaría', cls: 'eb-badge-verde' },
  RECHAZAR: { label: 'Rechazaría', cls: 'eb-badge-rojo' },
  DERIVAR: { label: 'Derivaría', cls: 'eb-badge-amarillo' },
}

/**
 * Derivaciones donde el bot leyó bien pero no consiguió el ID de algo en el
 * catálogo. Se muestran distinto: son los casos "casi listos".
 */
export const MOTIVOS_SIN_MATCH = new Set([
  'DIAGNOSTICO_SIN_MATCH',
  'PRESTACION_SIN_MATCH',
  'EFECTOR_AMBIGUO',
  'SOLICITANTE_SIN_MATCH',
])

/** Modo real: lo que el bot HIZO, no lo que hubiera hecho. */
export const ACCION_CFG: Record<string, { label: string; cls: string; row: string }> = {
  CODIFICADA: { label: 'CODIFICADO', cls: 'eb-badge-verde', row: 'eb-row-codificar' },
  RECHAZADA: { label: 'RECHAZADO', cls: 'eb-badge-rojo', row: 'eb-row-rechazar' },
  DERIVADA: { label: 'DERIVADO', cls: 'eb-badge-amarillo', row: 'eb-row-derivar' },
  ERROR: { label: 'ERROR', cls: 'eb-badge-rojo', row: 'eb-row-rechazar' },
}

/** Columna Estado: lo que hizo la operadora. */
const RESULTADO_CFG: Record<string, { label: string; color: string }> = {
  CODIFICADA: { label: 'Codificado', color: '#065f46' },
  RECHAZADA: { label: 'Rechazado', color: '#991b1b' },
  DERIVADA: { label: 'Derivado', color: '#92400e' },
}

/**
 * Etiqueta del origen con el que el pedido entró a Expendio. Por chat según el
 * canal (WhatsApp, web, app Android, app iPhone); por la pantalla de estudios
 * de la app (Android, iPhone, o versión vieja sin canal). Sin origen guardado
 * es un pedido viejo del chat de WhatsApp. Fede, 05/11/2026.
 */
export const ORIGEN_CFG: Record<string, { label: string; cls: string }> = {
  'WSP-CREASALES': { label: 'CHAT WHATSAPP', cls: 'eb-tag-origen-chat' },
  'WEB-ANDES': { label: 'CHAT WEB', cls: 'eb-tag-origen-web' },
  'CHAT-ANDROID': { label: 'CHAT ANDROID', cls: 'eb-tag-origen-chat-android' },
  'CHAT-IOS': { label: 'CHAT IOS', cls: 'eb-tag-origen-chat-ios' },
  'CHAT-FACEBOOK': { label: 'CHAT MESSENGER', cls: 'eb-tag-origen-chat-facebook' },
  'CHAT-INSTAGRAM': { label: 'CHAT INSTAGRAM', cls: 'eb-tag-origen-chat-instagram' },
  APPANDROID: { label: 'APP ANDROID', cls: 'eb-tag-origen-android' },
  APPIOS: { label: 'APP IOS', cls: 'eb-tag-origen-ios' },
  APP: { label: 'APP (VERSIÓN VIEJA)', cls: 'eb-tag-origen-app-vieja' },
}
export const TagOrigen = ({ origen }: { origen?: string | null }) => {
  const key = String(origen ?? 'WSP-CREASALES').toUpperCase()
  const cfg = ORIGEN_CFG[key] ?? { label: key, cls: 'eb-tag-origen-otro' }
  return <span className={`eb-tag-prueba eb-tag-origen ${cfg.cls}`} title={`Origen: ${key}`}>{cfg.label}</span>
}

export const badgeBot = (veredicto: Veredicto, motivo?: string | null, real?: boolean, accion?: string | null): { label: string; cls: string; row: string } => {
  if (real && accion && ACCION_CFG[accion]) return ACCION_CFG[accion]
  if (veredicto === 'DERIVAR' && motivo && MOTIVOS_SIN_MATCH.has(motivo)) {
    return { label: 'Derivaría (sin match)', cls: 'eb-badge-violeta', row: 'eb-row-sinmatch' }
  }
  const cfg = VEREDICTO_CFG[veredicto] ?? { label: veredicto, cls: '' }
  return { ...cfg, row: `eb-row-${String(veredicto).toLowerCase()}` }
}

export const formatFecha = (s: string | null | undefined) => {
  if (!s) return '—'
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(s))
}

/**
 * Todas las prestaciones con código son de laboratorio (capítulo 66). Sin
 * tope de monto. Misma regla que el back. Fede, 28/10/2026.
 */
export const esTodoLaboratorio = (prestaciones: { idCodigo?: string | null; codigo?: string | null }[]): boolean => {
  const conId = prestaciones.filter((p) => p.idCodigo)
  const capitulo = (codigo?: string | null) => {
    const grupos = String(codigo ?? '').match(/\d{4,}/g)
    return grupos?.length ? grupos[grupos.length - 1] : String(codigo ?? '').replace(/\D/g, '')
  }
  return conId.length > 0 && conId.every((p) => capitulo(p.codigo).startsWith('66'))
}

const EstudiosBot = () => {
  const navigate = useNavigate()
  const [items, setItems] = useState<EstudioListaItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [q, setQ] = useState('')
  const [veredicto, setVeredicto] = useState('')
  const [revision, setRevision] = useState<'' | 'pendiente' | 'completa'>('')
  const [incluirPruebas, setIncluirPruebas] = useState(false)
  const [incluirReanalisis, setIncluirReanalisis] = useState(false)
  const [soloReales, setSoloReales] = useState(false)
  // Las operadoras arrancan viendo lo que tienen que resolver.
  const [estado, setEstado] = useState('PENDIENTE')
  // Solo en "Resueltos": ordenar por fecha de resolución en vez de fecha de ingreso (Fede, 01/12/2026).
  const [ordenResuelto, setOrdenResuelto] = useState(false)
  const cambiarEstado = (nuevo: string) => {
    setEstado(nuevo)
    if (nuevo !== 'RESUELTO') setOrdenResuelto(false)
  }
  // Chat con el afiliado abierto desde la lista.
  const [chatDe, setChatDe] = useState<EstudioListaItem | null>(null)
  const [toast, setToast] = useState<{ tipo: 'ok' | 'err'; msg: string } | null>(null)
  const avisar = (tipo: 'ok' | 'err', msg: string) => { setToast({ tipo, msg }); setTimeout(() => setToast(null), 4000) }

  const cargar = useCallback(async (p = 1, silencioso = false) => {
    if (!silencioso) { setCargando(true); setError(null) }
    try {
      const r = await listarEstudios({ page: p, limit, q, veredicto, revision, incluirPruebas, incluirReanalisis, soloReales, estado, ordenResuelto })
      if (!Array.isArray(r.items)) throw new Error(r.message ?? 'No se pudo obtener el listado')
      setItems(r.items)
      setTotal(r.total ?? 0)
      setPage(p)
    } catch (e) {
      // Un refresco automático que falla no tapa la lista con un error.
      if (!silencioso) setError(e instanceof Error ? e.message : 'Error de conexión')
    } finally {
      if (!silencioso) setCargando(false)
    }
  }, [q, veredicto, revision, incluirPruebas, incluirReanalisis, soloReales, estado, ordenResuelto, limit])

  useEffect(() => { cargar(1) }, [veredicto, revision, incluirPruebas, incluirReanalisis, soloReales, estado, ordenResuelto]) // eslint-disable-line react-hooks/exhaustive-deps

  // Refresco automático cada minuto, sin parpadeo y sin perder página ni filtros,
  // para que el ícono del chat se ponga rojo solo cuando responde el afiliado
  // (Fede, 16/11/2026). Con la pestaña del navegador oculta no se consulta.
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) cargar(page, true) }, 60000)
    return () => clearInterval(t)
  }, [cargar, page])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  return (
    <div className="eb-wrapper">
      <div className="eb-header">
        <h2 className="eb-header-title">Estudios médicos analizados por el bot</h2>
        <p className="eb-header-description">
          Los pedidos que entran por WhatsApp. El bot los lee y propone qué hacer; abrí uno, corregí lo que haga falta y confirmá.
          Lo que confirmás se manda a Andes y el pedido sale de la lista de Expendio.
        </p>
      </div>

      <div className="eb-container">
        <div className="eb-filters">
          <div className="eb-filter-group">
            <label className="eb-filter-label"><FaSearch className="eb-filter-icon" /> Afiliado, DNI, N° afiliado o prestador</label>
            <input
              className="eb-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && cargar(1)}
              placeholder="Buscar..."
            />
          </div>
          <div className="eb-filter-group eb-filter-sm">
            <label className="eb-filter-label">Estado</label>
            <select className="eb-input" value={estado} onChange={(e) => cambiarEstado(e.target.value)}>
              <option value="PENDIENTE">Pendientes de resolver</option>
              <option value="RESUELTO">Resueltos</option>
              <option value="SOMBRA">Sombra (histórico)</option>
              <option value="">Todos</option>
            </select>
          </div>
          <div className="eb-filter-group eb-filter-sm">
            <label className="eb-filter-label">Propuesta del bot</label>
            <select className="eb-input" value={veredicto} onChange={(e) => setVeredicto(e.target.value)}>
              <option value="">Todas</option>
              <option value="CODIFICAR">Codificaría</option>
              <option value="RECHAZAR">Rechazaría</option>
              <option value="DERIVAR">Derivaría</option>
            </select>
          </div>
          <div className="eb-filter-group eb-filter-sm">
            <label className="eb-filter-label">Revisión</label>
            <select className="eb-input" value={revision} onChange={(e) => setRevision(e.target.value as any)}>
              <option value="">Todas</option>
              <option value="pendiente">Sin revisar</option>
              <option value="completa">Revisadas</option>
            </select>
          </div>
          <div className="eb-filter-group eb-filter-sm">
            <label className="eb-filter-label eb-check">
              <input type="checkbox" checked={incluirPruebas} onChange={(e) => setIncluirPruebas(e.target.checked)} />
              Incluir pruebas
            </label>
          </div>
          <div className="eb-filter-group eb-filter-sm">
            <label className="eb-filter-label eb-check">
              <input type="checkbox" checked={incluirReanalisis} onChange={(e) => setIncluirReanalisis(e.target.checked)} />
              Incluir reanálisis
            </label>
          </div>
          <div className="eb-filter-group eb-filter-sm">
            <label className="eb-filter-label eb-check">
              <input type="checkbox" checked={soloReales} onChange={(e) => setSoloReales(e.target.checked)} />
              Solo reales
            </label>
          </div>
          {estado === 'RESUELTO' && (
            <div className="eb-filter-group eb-filter-sm">
              <label className="eb-filter-label eb-check">
                <input type="checkbox" checked={ordenResuelto} onChange={(e) => setOrdenResuelto(e.target.checked)} />
                Ordenar por fecha de resolución
              </label>
            </div>
          )}
          <div className="eb-filter-actions">
            <button className="eb-btn-primary" onClick={() => cargar(page)} disabled={cargando}>
              <FaSync className={cargando ? 'spinning' : ''} /> {cargando ? 'Cargando...' : 'Actualizar'}
            </button>
          </div>
        </div>

        {error && (
          <div className="eb-error-banner"><FaTimesCircle /> <span>{error}</span></div>
        )}

        <div className="eb-table-wrapper">
          <table className="eb-table">
            <thead className="eb-table-header">
              <tr>
                <th className="eb-th">Fecha</th>
                <th className="eb-th">N° Afiliado</th>
                <th className="eb-th">Afiliado</th>
                <th className="eb-th">Provincia</th>
                <th className="eb-th">Prestador</th>
                <th className="eb-th">Propuesta del bot</th>
                <th className="eb-th">Motivo</th>
                <th className="eb-th eb-th-center">Estado</th>
              </tr>
            </thead>
            <tbody>
              {!cargando && items.length === 0 && (
                <tr><td colSpan={8} className="eb-empty">No hay estudios para mostrar</td></tr>
              )}
              {items.map((it) => {
                // La acción final la pisa la operadora o Expendio: en la columna "Bot" va solo lo del bot.
                const accionBot = it.resuelto_por === 'OPERADORA' || it.resuelto_por === 'EXPENDIO' ? null : it.accion
                const cfg = badgeBot(it.bot_veredicto, it.bot_motivo, it.modo_sombra === false, accionBot)
                // El color de la fila dice lo que pasó; sin resultado todavía, la propuesta del bot.
                const rowCls = it.estado === 'RESUELTO' && it.accion && ACCION_CFG[it.accion] ? ACCION_CFG[it.accion].row : cfg.row
                return (
                  <tr
                    key={it.id}
                    className={`eb-row ${rowCls}`}
                    onClick={() => navigate(`/dashboard/estudios-bot/${it.id}`)}
                  >
                    <td className="eb-td eb-td-fecha">{formatFecha(it.created_at)}</td>
                    <td className="eb-td eb-td-mono">{it.nro_afiliado ?? it.dni ?? '—'}</td>
                    <td className="eb-td">
                      <span className="eb-afiliado">{it.afiliado_nombre ?? '—'}</span>
                      {it.es_prueba && <span className="eb-tag-prueba">PRUEBA</span>}
                      {it.modo_sombra === false && <span className="eb-tag-prueba" style={{ background: '#1b7f4b', color: '#fff' }}>REAL</span>}
                      {it.reanalisis_de && <span className="eb-tag-prueba" title={`modo ${it.modo_reanalisis ?? ''}`}>REANÁLISIS</span>}
                      <TagOrigen origen={it.origen} />
                      {(it.cantidadImagenes ?? 1) > 1 && <span className="eb-tag-prueba eb-tag-imagenes" title="El pedido tiene varias fotos">{it.cantidadImagenes} FOTOS</span>}
                      {(it.cantidadPedidos ?? 0) > 1 && <span className="eb-tag-prueba eb-tag-pedidos" title="El bot armó más de un pedido médico con las fotos">{it.cantidadPedidos} PEDIDOS</span>}
                      <IconoChat chat={it.chat} onClick={() => setChatDe(it)} />
                    </td>
                    <td className="eb-td">{it.provincia ?? '—'}</td>
                    <td className="eb-td eb-td-prestador" title={it.bot_prestador_nombre ?? ''}>{it.bot_prestador_nombre ?? '—'}</td>
                    <td className="eb-td"><span className={`eb-badge ${cfg.cls}`}>{cfg.label}</span></td>
                    <td className="eb-td eb-td-motivo">{it.bot_veredicto === 'CODIFICAR' ? '' : (it.bot_motivo ?? '—')}</td>
                    <td className="eb-td eb-td-center">
                      {it.estado === 'PENDIENTE' && <span className="eb-badge eb-badge-violeta">Pendiente</span>}
                      {it.estado === 'PENDIENTE' && it.enTrabajo && (
                        <span className="eb-en-trabajo" title={`${it.enTrabajo.usuarioNombre} lo está gestionando desde ${formatFecha(it.enTrabajo.desde)}`}>
                          <FaUserClock /> {it.enTrabajo.usuarioNombre.split(' ')[0]}
                        </span>
                      )}
                      {it.estado === 'RECIBIDO' && <span className="eb-pendiente">Analizando...</span>}
                      {it.estado === 'RESUELTO' && it.resuelto_por === 'OPERADORA' && (
                        <span className="eb-revisada" style={{ color: RESULTADO_CFG[it.accion ?? '']?.color ?? '#374151' }} title={`${it.op_usuario_nombre ?? ''} · ${formatFecha(it.op_fecha)}${it.campos_modificados?.length ? ` · corrigió ${it.campos_modificados.join(', ')}` : ''}`}>
                          {RESULTADO_CFG[it.accion ?? '']?.label ?? 'Resuelto'} por {it.op_usuario_nombre?.split(' ')[0] ?? 'operadora'}{it.campos_modificados?.length ? ' ✎' : ''}
                        </span>
                      )}
                      {it.estado === 'RESUELTO' && it.resuelto_por === 'BOT' && <span className="eb-hint" style={{ margin: 0 }}>Bot solo</span>}
                      {it.estado === 'RESUELTO' && it.resuelto_por === 'EXPENDIO' && <span className="eb-hint" style={{ margin: 0 }}>{it.accion === 'CODIFICADA' ? 'Codificado' : it.accion === 'RECHAZADA' ? 'Rechazado' : 'Resuelto'} en Expendio</span>}
                      {(!it.estado || it.estado === 'SOMBRA') && (it.op_fecha
                        ? <span className="eb-revisada" title={`${it.op_usuario_nombre ?? ''} · ${formatFecha(it.op_fecha)}`}><FaCheck /> {it.op_usuario_nombre?.split(' ')[0] ?? 'Sí'}</span>
                        : <span className="eb-pendiente">Sin revisar</span>)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {chatDe && (
          <ChatAfiliado
            id={chatDe.id}
            titulo={chatDe.afiliado_nombre ?? chatDe.nro_afiliado ?? ''}
            onClose={() => setChatDe(null)}
            onCambio={(r) => setItems((prev) => prev.map((x) => x.id === chatDe.id ? { ...x, chat: r ? { ...(x.chat ?? { delAfiliado: 0, ultimoFecha: null, ultimoTexto: null, leidoEn: null }), ...r } : x.chat } : x))}
            avisar={avisar}
          />
        )}
        {toast && (
          <div className={`eb-toast ${toast.tipo === 'ok' ? 'eb-toast-ok' : 'eb-toast-err'}`}>
            {toast.tipo === 'ok' ? <FaCheck /> : <FaTimesCircle />} <span>{toast.msg}</span>
          </div>
        )}

        <div className="eb-pagination">
          <div className="eb-total">Total: <b>{total}</b></div>
          <div className="eb-pagination-right">
            <button className="eb-btn-page" disabled={page <= 1 || cargando} onClick={() => cargar(page - 1)}>Anterior</button>
            <span className="eb-page-info">{page} / {totalPages}</span>
            <button className="eb-btn-page" disabled={page >= totalPages || cargando} onClick={() => cargar(page + 1)}>Siguiente</button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default EstudiosBot
