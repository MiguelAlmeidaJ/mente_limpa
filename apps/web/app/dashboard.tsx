'use client';
import {useEffect,useState,useCallback} from 'react';
import dynamic from 'next/dynamic';
import {Skeleton} from './ui/feedback';
import {FiHome,FiCheckSquare,FiCalendar,FiUsers,FiMessageCircle,FiSettings,FiSearch,FiPlus,FiChevronRight} from 'react-icons/fi';
const AdminPanel=dynamic(()=>import('./admin-panel'),{loading:()=> <Skeleton/>});
const SecurityPanel=dynamic(()=>import('./security-panel'),{loading:()=> <Skeleton/>});
import AccountForm from './account-form';
const TasksPanel=dynamic(()=>import('./tasks-panel'),{loading:()=> <Skeleton/>});
const CalendarPanel=dynamic(()=>import('./calendar-panel'),{loading:()=> <Skeleton/>});
import Notifications from './notifications';
const SocialPanel=dynamic(()=>import('./social-panel'),{loading:()=> <Skeleton/>});
const GroupsPanel=dynamic(()=>import('./groups-panel'),{loading:()=> <Skeleton/>});
import Brand from './brand';
import ThemeControl from './theme';
import Logout from './logout';
import ProfileMenu from './profile-menu';
import GlobalSearch from './global-search';
import WorkspaceHome from './workspace-home';
const sections=[{name:'Meu dia',Icon:FiHome},{name:'Tarefas',Icon:FiCheckSquare},{name:'Agenda',Icon:FiCalendar},{name:'Grupos',Icon:FiUsers},{name:'Pensamentos',Icon:FiMessageCircle}];
function readSection(){const s=new URLSearchParams(window.location.search).get('view');return s==='admin'?6:s==='settings'?5:s&&/^[0-4]$/.test(s)?Number(s):0;}
export default function Dashboard({name,email,verified,role='USER'}:{name:string;email:string;verified:boolean;role?:string}){
 const [active,setActive]=useState(0),[intent,setIntent]=useState<'create'|'social-profile'|null>(null),[revision,setRevision]=useState(0),[command,setCommand]=useState(false);
 const navigate=useCallback((index:number,next:'create'|'social-profile'|null=null)=>{setActive(index);setIntent(next);setRevision(v=>v+1);const url=new URL(window.location.href);url.searchParams.set('view',index===6?'admin':index===5?'settings':String(index));window.history.replaceState(null,'',url);window.scrollTo(0,0);},[]);
 useEffect(()=>{setActive(readSection());const pop=()=>{setActive(readSection());setIntent(null);};window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);},[]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('.ui-modal[open]')){e.preventDefault();setCommand(v=>!v);}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[]);
 const actions=[...sections.map((s,i)=>({label:s.name,Icon:s.Icon,run:()=>navigate(i)})),{label:'Nova tarefa',Icon:FiPlus,run:()=>navigate(1,'create')},{label:'Novo compromisso',Icon:FiCalendar,run:()=>navigate(2,'create')},{label:'Configurações',Icon:FiSettings,run:()=>navigate(5)}];
 const staff=role==='ADMIN'||role==='MODERATOR';
 const title=active===6?'Administração':active===5?'Configurações':sections[active]?.name||'Meu dia';
 return <div className="shell"><a className="skip-link" href="#content">Ir para conteúdo</a><aside className="sidebar"><Brand/><span className="nav-label">Organização</span><nav aria-label="Navegação principal">{sections.map(({name:label,Icon},i)=><button key={label} className={'nav-item'+(active===i?' selected':'')} aria-current={active===i?'page':undefined} onClick={()=>navigate(i)}><Icon aria-hidden/><span>{label}</span></button>)}</nav><div className="sidebar-bottom"><span className="nav-label">Preferências</span><button className={'nav-item'+(active===5?' selected':'')} aria-current={active===5?'page':undefined} onClick={()=>navigate(5)}><FiSettings aria-hidden/> Configurações</button>{staff&&<button className="nav-item" onClick={()=>navigate(6)}>Administração</button>}<div className="sidebar-footnote">Mente Limpa · Workspace pessoal</div></div></aside>
 <div className="workspace"><header className="topbar"><div className="mobile-brand"><Brand/></div><div className="desktop-label breadcrumb"><span>Workspace</span><FiChevronRight aria-hidden/><strong>{title}</strong></div><div className="topbar-actions"><button className="secondary-button command-trigger" aria-label="Abrir busca global" onClick={()=>setCommand(true)}><FiSearch aria-hidden/><span>Buscar</span><kbd>Ctrl K</kbd></button><Notifications navigate={navigate}/><ProfileMenu name={name} email={email} verified={verified} onSettings={()=>navigate(5)} onSocial={()=>navigate(4,'social-profile')}/></div></header>
 <main id="content" className="dashboard-content" tabIndex={-1}>{active===6?<>{staff?<AdminPanel role={role}/>:<p role="alert">Acesso restrito.</p>}<button className="secondary-button" onClick={()=>navigate(0)}>Voltar</button></>:active===5?<><div className="page-heading"><h1>Configurações</h1><p className="muted">Gerencie sua conta e aparência.</p></div><section className="card"><h2>Minha conta</h2><dl className="account-details"><dt>Nome</dt><dd>{name}</dd><dt>E-mail</dt><dd>{email}</dd><dt>Verificação</dt><dd>{verified?'Confirmada':'Pendente'}</dd></dl><Logout/></section>{!verified&&<AccountForm mode="resend-verification"/>}<section className="card"><h2>Aparência</h2><p className="muted">Preferência deste navegador.</p><ThemeControl/></section>{staff&&<button className="secondary-button" onClick={()=>navigate(6)}>Abrir administração</button>}<SecurityPanel/><AccountForm mode="change-password"/></>:active===0?<WorkspaceHome name={name} navigate={navigate} create={i=>navigate(i,'create')}/>:active===1?<TasksPanel key={revision} initialCreate={intent==='create'}/>:active===2?<CalendarPanel key={revision} initialCreate={intent==='create'} openTasks={()=>navigate(1)}/>:active===3?<GroupsPanel/>:<SocialPanel key={revision} initialProfile={intent==='social-profile'}/>}</main></div>
 <nav className="bottom-nav" aria-label="Navegação mobile">{sections.map(({name:label,Icon},i)=><button key={label} className={active===i?'selected':''} aria-current={active===i?'page':undefined} onClick={()=>navigate(i)}><Icon aria-hidden/><span>{i===0?'Início':i===4?'Ideias':label}</span></button>)}</nav>
 <GlobalSearch open={command} close={()=>setCommand(false)} actions={actions} navigate={navigate}/></div>;
}
