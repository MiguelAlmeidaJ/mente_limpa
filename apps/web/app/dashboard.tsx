'use client';
import { useState } from 'react';
import { FiHome, FiCheckSquare, FiCalendar, FiUsers, FiMessageCircle, FiFeather, FiUser } from 'react-icons/fi';
import AccountForm from './account-form';
import GroupsPanel from './groups-panel';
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
      <div className="brand"><FiFeather aria-hidden/> Mente Limpa</div>
      <nav aria-label="Navegação principal">{sections.map(({name:label,Icon},i)=><button key={label} className={active===i&&!profile?'nav-item selected':'nav-item'} aria-current={active===i&&!profile?'page':undefined} onClick={()=>navigate(i)}><Icon aria-hidden/><span>{label}</span></button>)}</nav>
      <button className="nav-item profile-link" onClick={()=>setProfile(true)}><FiUser aria-hidden/> Meu perfil</button>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="brand mobile-brand"><FiFeather aria-hidden/> Mente Limpa</div><span className="desktop-label">{profile?'Meu perfil':current.name}</span><button className="avatar" aria-label="Abrir meu perfil" onClick={()=>setProfile(true)}><FiUser aria-hidden/></button></header>
      <main id="content" className="dashboard-content" tabIndex={-1}>
      {profile?<><h1>Meu perfil</h1><section className="card"><p><strong>Nome:</strong> {name}</p><p><strong>E-mail:</strong> {email}</p><p>{verified?'E-mail confirmado':'E-mail ainda não confirmado'}</p><Logout/></section>{!verified&&<AccountForm mode="resend-verification"/>}<AccountForm mode="change-password"/></>:active===0?<><p className="eyebrow">Seu espaço pessoal</p><h1>Olá, {name}!</h1><p className="muted">Sua vida em ordem. Sua mente mais leve.</p><section className="hero"><FiFeather size={32} aria-hidden/><h2>Um dia de cada vez.</h2><p>Encontre suas prioridades e organize sua rotina com tranquilidade.</p></section><h2>Seus espaços</h2><div className="tiles">{sections.slice(1).map(({name:label,Icon,description},i)=><button className="tile" key={label} onClick={()=>navigate(i+1)}><Icon size={24} aria-hidden/><strong>{label}</strong><span>{description}</span><small>{i===2?'Disponível':'Em desenvolvimento'}</small></button>)}</div></>:active===3?<GroupsPanel/>:<><h1>{current.name}</h1><p className="muted">{current.description}</p><section className="card empty-state"><current.Icon size={38} aria-hidden/><h2>Estamos preparando este espaço</h2><p>Este módulo será disponibilizado nas próximas etapas.</p><button onClick={()=>navigate(0)}>Voltar para Meu dia</button></section></>}
      </main>
    </div>
    <nav className="bottom-nav" aria-label="Navegação mobile">{sections.map(({name:label,Icon},i)=><button key={label} className={active===i&&!profile?'selected':''} aria-current={active===i&&!profile?'page':undefined} onClick={()=>navigate(i)}><Icon aria-hidden/><span>{i===0?'Início':label}</span></button>)}</nav>
  </div>;
}
