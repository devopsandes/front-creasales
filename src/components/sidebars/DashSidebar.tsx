import {
  Settings,
  Bot,
  BotMessageSquare,
  Building2,
  MessageCircle,
  TicketCheck,
  UserCircle2,
  UsersRound,
  ListChecks,
  Boxes,
  Grid3x3,
  CheckSquare,
  Tag,
  Plug2,
  LogOut,
  MailCheckIcon,
  CalendarClock,
  History,
  Stethoscope,
  LifeBuoy
} from "lucide-react";
import { FaMeta } from "react-icons/fa6";
import QuickReplies from "../icons/QuickReplies";
import DashItem from '../items/DashItem'
import LogoutModal from '../modal/LogoutModal'
import './dashsidebar.css'
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { isLightFeatureDisabled } from "../../config/runtimeConfig";
import { limpiarSesion } from '../../utils/dispositivoConfiable'
import { puedeVerEmisivos } from '../../utils/emisivosBloqueados'

type Props = {
  role: string
}



const DashSidebar = ({ role }: Props) => {
  const ticketsDisabled = isLightFeatureDisabled('tickets')
  const tagsDisabled = isLightFeatureDisabled('tags')
  const quickResponsesDisabled = isLightFeatureDisabled('quickResponses')

  const navigate = useNavigate();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  }

  const handleLogoutConfirm = () => {
    limpiarSesion();
    navigate('/auth/signin');
    setIsLogoutModalOpen(false);
  }

  const handleLogoutCancel = () => {
    setIsLogoutModalOpen(false);
  }
  return (
    <div className='dashsidebar-container'>
      {(role === 'ROOT' || role === 'ADMIN') && (
        <>
          {/* Configuración del sistema: solo ROOT */}
          {role === 'ROOT' && <DashItem icon={Building2} path='/dashboard/empresa' titulo="Empresa" />}
          <DashItem icon={MessageCircle} path='/dashboard/chats' titulo="Chats" />
          <DashItem icon={History} path='/dashboard/conversaciones' titulo="Conversaciones" />
          {puedeVerEmisivos() && <DashItem icon={MailCheckIcon} path='/dashboard/emisivos' titulo="Emisivos" />}
          {!ticketsDisabled && <DashItem icon={TicketCheck} path='/dashboard/tickets' titulo="Tickets" />}
          {role === 'ROOT' && <DashItem icon={UserCircle2} path='/dashboard/clientes' titulo="Clientes" />}
          <DashItem icon={Stethoscope} path='/dashboard/estudios-bot' titulo="Estudios (bot)" />
          {!quickResponsesDisabled && <DashItem icon={QuickReplies} path='/dashboard/respuestas-rapidas' titulo="Respuestas rápidas" />}
          {role === 'ROOT' && <DashItem icon={FaMeta} path='/dashboard/meta' titulo="Meta" />}
          <DashItem icon={UsersRound} path='/dashboard/usuarios' titulo="Usuarios" />
          {role === 'ROOT' && (
            <>
              <DashItem icon={Bot} path='/dashboard/bot' titulo="BOT/IA" />
              <DashItem icon={BotMessageSquare} path='/dashboard/pixi' titulo="Config. Pixi" />
              <DashItem icon={ListChecks} path='/dashboard/estados' titulo="Estados" />
              <DashItem icon={Boxes} path='/dashboard/modulos' titulo="Modulos" />
              <DashItem icon={Grid3x3} path='/dashboard/categorias' titulo="Categorias" />
              <DashItem icon={CheckSquare} path='/dashboard/acciones' titulo="Acciones" />
            </>
          )}
          {!tagsDisabled && <DashItem icon={Tag} path='/dashboard/tags' titulo="Etiquetas" />}
          <DashItem icon={CalendarClock} path='/dashboard/dias-especiales' titulo="Días especiales" />
          {role === 'ROOT' && (
            <>
              <DashItem icon={Settings} path='/dashboard/configuracion' titulo="Configuración" />
              <DashItem icon={Plug2} path='/dashboard/integraciones' titulo="Integraciones" />
            </>
          )}
          <DashItem icon={LifeBuoy} path='/dashboard/soporte' titulo="Mesa de ayuda" />

          <div className="dashsidebar-logout" onClick={handleLogoutClick}>
            <LogOut size={25} strokeWidth={1.5} />
          </div>
        </>
      )}
      {role === 'USER' && (
        <>
          <DashItem icon={MessageCircle} path='/dashboard/chats' titulo="Chats" />
          <DashItem icon={History} path='/dashboard/conversaciones' titulo="Conversaciones" />
          {!ticketsDisabled && <DashItem icon={TicketCheck} path='/dashboard/tickets' titulo="Tickets" />}
          <DashItem icon={Stethoscope} path='/dashboard/estudios-bot' titulo="Estudios (bot)" />
          {!quickResponsesDisabled && <DashItem icon={QuickReplies} path='/dashboard/respuestas-rapidas' titulo="Respuestas rápidas" />}
          <DashItem icon={LifeBuoy} path='/dashboard/soporte' titulo="Mesa de ayuda" />

          <div className="dashsidebar-logout" onClick={handleLogoutClick}>
            <LogOut size={25} strokeWidth={1.5} />
          </div>
        </>
      )}

      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={handleLogoutCancel}
        onConfirm={handleLogoutConfirm}
      />
    </div>
  )
}

export default DashSidebar