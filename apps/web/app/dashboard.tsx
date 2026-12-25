'use client';
import { useState } from 'react';
import { FiHome, FiCheckSquare, FiCalendar, FiUsers, FiMessageCircle, FiUser, FiSettings, FiChevronRight } from 'react-icons/fi';
import AccountForm from './account-form';
import GroupsPanel from './groups-panel';
import Brand from './brand';
import ThemeControl from './theme';
import Logout from './logout';

const sections = [
  { name: 'Meu dia', Icon: FiHome, description: 'Sua rotina em um só lugar.' },
  { name: 'Tarefas', Icon: FiCheckSquare, description: 'Organize suas responsabilidades pessoais e compartilhadas.' },
  { name: 'Agenda', Icon: FiCalendar, description: 'Acompanhe seus compromissos.' },
  { name: 'Grupos', Icon: FiUsers, description: 'Organize a rotina com as pessoas certas.' },
  { name: 'Pensamentos', Icon: FiMessageCircle, description: 'Um espaço para expressar suas ideias.' },
];
export default function Dashboard({name,email,verified}:{name:string;email:string;verified:boolean}) {
  const [active,setActive] = useState(0);
  const [profile,setProfile] = useState(false);
  const current = sections[active];
  function navigate(index:number){setActive(index);setProfile(false);}
  return <div className="shell">
    <a className="skip-link" href="#content">Ir para conteúdo</a>
    <aside className="sidebar">
      <Brand/><span className="nav-label">Organização</span>
      <nav aria-label="Navegação principal">{sections.map(({name:label,Icon},i)=><button key={label} className={active===i&&!profile?'nav-item selected':'nav-item'} aria-current={active===i&&!profile?'page':undefined} onClick={()=>navigate(i)}><Icon aria-hidden/><span>{label}</span></button>)}</nav>
      <button className="nav-item profile-link" onClick={()=>setProfile(true)}><FiSettings aria-hidden/> Configurações</button>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="mobile-brand"><Brand/></div><span className="desktop-label">{profile?'Meu perfil':current.name}</span><div className="topbar-actions"><ThemeControl/><button className="avatar" aria-label="Abrir meu perfil" onClick={()=>setProfile(true)}><FiUser aria-hidden/></button></div></header>
      <main id="content" className="dashboard-content" tabIndex={-1}>
      {profile?<><h1>Configurações</h1><section className="card"><p><strong>Nome:</strong> {name}</p><p><strong>E-mail:</strong> {email}</p><p>{verified?'E-mail confirmado':'E-mail ainda não confirmado'}</p><Logout/></section>{!verified&&<AccountForm mode="resend-verification"/>}<section className="card"><h2>Aparência</h2><p className="muted">Preferência deste navegador.</p><ThemeControl/></section><AccountForm mode="change-password"/></>:active===0?<><div className="page-heading"><h1>Meu dia</h1><p className="muted">Olá, {name.split(" ")[0]}.</p></div><div className="overview"><section className="card"><h2><FiCalendar aria-hidden/> Hoje</h2><p className="muted">Agenda em desenvolvimento.</p><button className="text-button" onClick={()=>navigate(2)}>Abrir agenda</button></section><section className="card"><h2><FiCheckSquare aria-hidden/> Prioridades</h2><p className="muted">Tarefas em desenvolvimento.</p><button className="text-button" onClick={()=>navigate(1)}>Abrir tarefas</button></section></div><h2 className="section-title">Seus espaços</h2><div className="tiles">{sections.slice(1).map(({name:label,Icon,description},i)=><button className="tile" key={label} onClick={()=>navigate(i+1)}><span className="space-icon"><Icon aria-hidden/></span><span className="space-copy"><strong>{label}</strong><small>{description}</small></span>{i!==2&&<small className="coming-soon">Em breve</small>}<FiChevronRight aria-hidden/></button>)}</div></>:active===3?<GroupsPanel/>:<><h1>{current.name}</h1><p className="muted">{current.description}</p><section className="card empty-state"><current.Icon size={38} aria-hidden/><h2>Estamos preparando este espaço</h2><p>Este módulo será disponibilizado nas próximas etapas.</p><button onClick={()=>navigate(0)}>Voltar para Meu dia</button></section></>}
      </main>
    </div>
    <nav className="bottom-nav" aria-label="Navegação mobile">{sections.map(({name:label,Icon},i)=><button key={label} className={active===i&&!profile?'selected':''} aria-current={active===i&&!profile?'page':undefined} onClick={()=>navigate(i)}><Icon aria-hidden/><span>{i===0?'Início':i===4?'Ideias':label}</span></button>)}</nav>
  </div>;
}
