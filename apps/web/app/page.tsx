import { cookies } from 'next/headers';
import { FiCheckSquare,FiCalendar,FiUsers,FiMessageCircle,FiFeather } from 'react-icons/fi';
import AuthForm from './auth-form';
import Logout from './logout';
export default async function Home(){
 const token=(await cookies()).get('mente_session')?.value;
 if(!token)return <main><AuthForm/></main>;
 const res=await fetch((process.env.API_URL||'http://localhost:3001/api/v1')+'/auth/me',{headers:{Authorization:'Bearer '+token},cache:'no-store'}).catch(()=>null);
 if(!res||(!res.ok&&res.status!==401))return <main>Serviço temporariamente indisponível. Tente novamente.</main>;
 if(res.status===401) return <main><AuthForm/></main>;
 const user=await res.json();
 return <main><header className="brand"><FiFeather/> Mente Limpa</header><h1>Olá, {user.name}!</h1><p>Sua vida em ordem. Sua mente mais leve.</p><section className="card"><h2>Meu dia</h2><p>Seu espaço de organização está pronto para crescer.</p><div className="tiles">{[{Icon:FiCheckSquare,name:'Tarefas'},{Icon:FiCalendar,name:'Agenda'},{Icon:FiUsers,name:'Grupos'},{Icon:FiMessageCircle,name:'Pensamentos'}].map(({Icon,name})=><div className="card" key={name}><Icon size={24}/><h3>{name}</h3><small>Em desenvolvimento</small></div>)}</div></section><Logout/></main>;
}
